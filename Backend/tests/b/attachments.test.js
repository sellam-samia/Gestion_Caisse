'use strict';
// M8 · Justificatifs — dossier temporaire isolé
const fs = require('fs');
const os = require('os');
const path = require('path');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'caisse-b-att-'));
process.env.ATTACHMENTS_DIR = path.join(tmp, 'attachments');
const test = require('node:test');
const assert = require('node:assert/strict');
const { setup } = require('../helpers/testDb');
const db = setup({ seed: true });
const svc = require('../../src/services/attachments.service');

const ATT = process.env.ATTACHMENTS_DIR;
const make = (name, content = 'contenu') => { const p = path.join(tmp, name); fs.writeFileSync(p, content); return p; };
const opId = (reason) => db.prepare('SELECT id FROM operations WHERE reason = ?').get(reason).id;

test.after(() => fs.rmSync(tmp, { recursive: true, force: true }));

test('attachFile : copie le fichier et insère la ligne (chemin relatif)', () => {
  const id = opId('Dotation mensuelle');
  const r = svc.attachFile(id, make('facture.JPG', 'abc'));
  assert.equal(r.ok, true);
  assert.equal(r.data.operation_id, id);
  assert.equal(r.data.mime, 'image/jpeg');
  assert.equal(r.data.size_bytes, 3);
  assert.match(r.data.stored_path, new RegExp(`^op_${id}/\\d+_facture\\.JPG$`));
  assert.equal(fs.readFileSync(path.join(ATT, r.data.stored_path), 'utf8'), 'abc');
});

test('attachFile : PNG et PDF acceptés', () => {
  const id = opId('Collecte travaux');
  assert.equal(svc.attachFile(id, make('scan.png')).data.mime, 'image/png');
  assert.equal(svc.attachFile(id, make('recu.pdf')).data.mime, 'application/pdf');
});

test('attachFile : refus (format, fichier absent ou vide, opération inconnue, id invalide)', () => {
  const id = opId('Dotation mensuelle');
  assert.equal(svc.attachFile(id, make('virus.exe')).code, 'VALIDATION');
  assert.equal(svc.attachFile(id, make('notes.txt')).code, 'VALIDATION');
  assert.equal(svc.attachFile(id, path.join(tmp, 'absent.jpg')).code, 'FILE_ERROR');
  assert.equal(svc.attachFile(id, tmp).code, 'FILE_ERROR'); // un dossier n'est pas un fichier
  assert.equal(svc.attachFile(id, make('vide.jpg', '')).code, 'FILE_ERROR');
  assert.equal(svc.attachFile(99999, make('ok.jpg')).code, 'NOT_FOUND');
  assert.equal(svc.attachFile('abc', make('ok.jpg')).code, 'VALIDATION');
  assert.equal(svc.attachFile(-1, make('ok.jpg')).code, 'VALIDATION');
  // un refus ne laisse rien sur le disque pour l'opération 99999
  assert.equal(fs.existsSync(path.join(ATT, 'op_99999')), false);
});

test('nom de fichier dangereux : nettoyé, reste dans le dossier des justificatifs', () => {
  const id = opId('Dotation mensuelle');
  const r = svc.attachFile(id, make('x.pdf'), '../../evil name!.pdf');
  assert.equal(r.ok, true);
  assert.equal(r.data.original_name, 'evil name!.pdf');
  assert.ok(!r.data.stored_path.includes('..'));
  assert.ok(path.resolve(ATT, r.data.stored_path).startsWith(path.resolve(ATT) + path.sep));
});

test('listAttachments et openAttachment', () => {
  const id = opId('Collecte travaux');
  const list = svc.listAttachments(id);
  assert.equal(list.data.length, 2);
  const o = svc.openAttachment(list.data[0].id);
  assert.equal(o.ok, true);
  assert.ok(fs.existsSync(o.data.path));
  assert.equal(o.data.original_name, 'scan.png');
  assert.equal(svc.listAttachments(opId('Salaire imam')).data.length, 0);
  assert.equal(svc.openAttachment(99999).code, 'NOT_FOUND');
});

test('openAttachment : refuse un chemin qui sort du dossier ; signale un fichier disparu', () => {
  const id = opId('Salaire imam');
  const evil = db.prepare("INSERT INTO attachments (operation_id, original_name, stored_path) VALUES (?, 'x', '../../secret.txt')").run(id).lastInsertRowid;
  assert.equal(svc.openAttachment(evil).code, 'FILE_ERROR');
  const gone = db.prepare("INSERT INTO attachments (operation_id, original_name, stored_path) VALUES (?, 'y', 'op_1/disparu.pdf')").run(id).lastInsertRowid;
  assert.equal(svc.openAttachment(gone).code, 'FILE_ERROR');
  db.prepare('DELETE FROM attachments WHERE id IN (?, ?)').run(evil, gone);
});

test('removeAttachment : supprime la ligne et le fichier', () => {
  const id = opId('Salaire imam');
  const a = svc.attachFile(id, make('a-supprimer.png')).data;
  const file = path.join(ATT, a.stored_path);
  assert.ok(fs.existsSync(file));
  assert.equal(svc.removeAttachment(a.id).ok, true);
  assert.equal(fs.existsSync(file), false);
  assert.equal(svc.removeAttachment(a.id).code, 'NOT_FOUND');
});

test('US-18 : supprimer une opération (par A) emporte les lignes ; la purge nettoie les fichiers', () => {
  const id = opId('Dotation mensuelle');
  const before = svc.listAttachments(id).data;
  assert.ok(before.length >= 2);
  db.prepare('DELETE FROM operations WHERE id = ?').run(id); // ce que fait deleteOperation de A
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM attachments WHERE operation_id = ?').get(id).n, 0); // cascade
  assert.ok(fs.existsSync(path.join(ATT, before[0].stored_path))); // les fichiers sont encore là
  const r = svc.purgeOrphanAttachmentFiles();
  assert.equal(r.ok, true);
  assert.equal(r.data.deleted, before.length);
  assert.equal(fs.existsSync(path.join(ATT, `op_${id}`)), false); // dossier vide supprimé
});

test('purge : ne touche pas aux fichiers référencés, nettoie un fichier orphelin isolé', () => {
  const kept = svc.attachFile(opId('Collecte travaux'), make('garde.pdf')).data;
  fs.writeFileSync(path.join(ATT, 'perdu.pdf'), 'orphelin');
  fs.mkdirSync(path.join(ATT, 'op_777'), { recursive: true });
  fs.writeFileSync(path.join(ATT, 'op_777', 'perdu.jpg'), 'orphelin');
  const r = svc.purgeOrphanAttachmentFiles();
  assert.equal(r.data.deleted, 2);
  assert.ok(fs.existsSync(path.join(ATT, kept.stored_path)));
  assert.equal(svc.purgeOrphanAttachmentFiles().data.deleted, 0);
});

test('purge : dossier inexistant = rien à faire', () => {
  fs.rmSync(ATT, { recursive: true, force: true });
  assert.deepEqual(svc.purgeOrphanAttachmentFiles().data, { deleted: 0 });
});

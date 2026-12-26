'use strict';
// M11 · Sauvegarde et restauration + M12 · Cycle de vie — vraie base fichier dans un dossier temporaire
const fs = require('fs');
const os = require('os');
const path = require('path');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'caisse-b-bak-'));
process.env.DB_PATH = path.join(tmp, 'data', 'caisse.db');
process.env.ATTACHMENTS_DIR = path.join(tmp, 'data', 'attachments');
process.env.BACKUPS_DIR = path.join(tmp, 'data', 'backups');
const test = require('node:test');
const assert = require('node:assert/strict');
const Database = require('better-sqlite3');
const { initDatabase } = require('../../src/database/init');
const { seedDemo } = require('../../src/database/seed');
const { getDb, closeDb } = require('../../src/config/database');
const svc = require('../../src/services/backup.service');
const att = require('../../src/services/attachments.service');
const settings = require('../../src/services/settings.service');
const life = require('../../src/services/lifecycle.service');

const ATT = process.env.ATTACHMENTS_DIR;
const DEST = path.join(tmp, 'usb');
const count = (t) => getDb().prepare(`SELECT COUNT(*) AS n FROM ${t}`).get().n;
const make = (name, content = 'recu') => { const p = path.join(tmp, name); fs.writeFileSync(p, content); return p; };

initDatabase();
seedDemo(getDb());

test.after(() => { closeDb(); fs.rmSync(tmp, { recursive: true, force: true }); });

test('backupManual : fichier caisse_AAAA-MM-JJ_HHMM.db, ligne backup_log, dossiers copiés', () => {
  const opId = getDb().prepare("SELECT id FROM operations WHERE reason = 'Salaire imam'").get().id;
  const logo = make('logo.png', 'png');
  assert.equal(settings.setLogo(logo).ok, true);
  const a = att.attachFile(opId, make('justif.pdf', 'pdf-content')).data;

  const r = svc.backupManual(DEST);
  assert.equal(r.ok, true);
  assert.match(r.data.file_name, /^caisse_\d{4}-\d{2}-\d{2}_\d{4}(\d{2})?(_\d+)?\.db$/);
  assert.ok(fs.existsSync(r.data.file) && r.data.size_bytes > 0);
  assert.equal(r.data.attachments_copied, true);
  const base = r.data.file.replace(/\.db$/, '');
  assert.equal(fs.readFileSync(path.join(`${base}_justificatifs`, a.stored_path), 'utf8'), 'pdf-content');
  assert.equal(fs.readdirSync(`${base}_logo`).length, 1);

  const last = svc.getLastBackup().data;
  assert.equal(last.kind, 'MANUAL');
  assert.equal(last.status, 'OK');
  assert.equal(last.target_path, r.data.file);
  assert.equal(svc.listBackupLog().data[0].id, last.id);
});

test('backupManual : sans dossier précisé, utilise BACKUPS_DIR', () => {
  const r = svc.backupManual();
  assert.equal(r.ok, true);
  assert.equal(path.dirname(r.data.file), path.resolve(process.env.BACKUPS_DIR));
});

test('backupManual : la copie est cohérente et lisible séparément de la base courante', () => {
  const r = svc.backupManual(DEST);
  const c = new Database(r.data.file, { readonly: true });
  assert.equal(c.pragma('integrity_check', { simple: true }), 'ok');
  assert.equal(c.prepare('SELECT SUM(balance_cents) AS t FROM v_envelope_balances').get().t, 348200);
  c.close();
});

test('backupManual : destination impossible -> FILE_ERROR et ligne ERROR dans le journal', () => {
  const blocker = make('bloque.txt', 'je suis un fichier');
  const before = count('backup_log');
  const r = svc.backupManual(path.join(blocker, 'sous-dossier'));
  assert.equal(r.ok, false);
  assert.equal(r.code, 'FILE_ERROR');
  assert.equal(count('backup_log'), before + 1);
  assert.equal(svc.listBackupLog().data[0].status, 'ERROR');
  assert.ok(svc.listBackupLog().data[0].error_message);
  assert.equal(svc.getLastBackup().data.status, 'OK'); // la dernière réussie reste une réussite
});

test('validateBackupFile : résumé d\'une bonne sauvegarde', () => {
  const file = svc.backupManual(DEST).data.file;
  const r = svc.validateBackupFile(file);
  assert.equal(r.ok, true);
  assert.equal(r.data.envelopes_count, 7);
  assert.equal(r.data.operations_count, 21);
  assert.equal(r.data.schema_version, 3);
  assert.equal(r.data.has_attachments_folder, true);
});

test('validateBackupFile : fichiers invalides refusés (FILE_ERROR)', () => {
  assert.equal(svc.validateBackupFile(path.join(tmp, 'absent.db')).code, 'FILE_ERROR');
  assert.equal(svc.validateBackupFile(undefined).code, 'FILE_ERROR');
  assert.equal(svc.validateBackupFile(tmp).code, 'FILE_ERROR'); // un dossier
  const text = svc.validateBackupFile(make('faux.db', 'ceci nest pas une base sqlite du tout'));
  assert.equal(text.code, 'FILE_ERROR');
  assert.match(text.message, /SQLite/);
  const other = path.join(tmp, 'autre.db');
  const o = new Database(other); o.exec('CREATE TABLE machin (id INTEGER)'); o.close();
  const bad = svc.validateBackupFile(other);
  assert.equal(bad.code, 'FILE_ERROR');
  assert.match(bad.message, /tables manquantes/);
  const trunc = path.join(tmp, 'tronque.db');
  fs.writeFileSync(trunc, fs.readFileSync(svc.backupManual(DEST).data.file).subarray(0, 5000));
  assert.equal(svc.validateBackupFile(trunc).ok, false);
});

test('restoreBackup : refuse sans confirmed === true, et ne touche à rien', () => {
  const file = svc.backupManual(DEST).data.file;
  for (const c of [undefined, false, 'true', 1]) assert.equal(svc.restoreBackup(file, c).code, 'VALIDATION');
  assert.equal(count('envelopes'), 7);
});

test('restoreBackup : refuse un fichier invalide et garde les données actuelles', () => {
  getDb().prepare("INSERT INTO envelopes (name) VALUES ('Marqueur')").run();
  const r = svc.restoreBackup(make('pourri.db', 'pas une base'), true);
  assert.equal(r.code, 'FILE_ERROR');
  assert.equal(getDb().prepare("SELECT COUNT(*) AS n FROM envelopes WHERE name = 'Marqueur'").get().n, 1);
  getDb().prepare("DELETE FROM envelopes WHERE name = 'Marqueur'").run();
});

test('restoreBackup : refuse de restaurer la base en cours d\'utilisation', () => {
  assert.equal(svc.restoreBackup(process.env.DB_PATH, true).code, 'VALIDATION');
});

test('restoreBackup : remet données, justificatifs et logo ; garde une copie de l\'état avant', () => {
  const good = svc.backupManual(DEST).data.file; // état de référence : 7 enveloppes, 21 opérations, 1 justificatif
  const attBefore = fs.readdirSync(ATT);

  // on abîme tout
  getDb().prepare("INSERT INTO envelopes (name, initial_cents) VALUES ('Apres sauvegarde', 999)").run();
  getDb().prepare("INSERT INTO operations (type, op_date, amount_cents, envelope_id) VALUES ('IN','2026-12-18',500,1)").run();
  getDb().prepare("DELETE FROM attachments").run();
  fs.rmSync(ATT, { recursive: true, force: true });
  fs.mkdirSync(ATT, { recursive: true });
  fs.writeFileSync(path.join(ATT, 'intrus.pdf'), 'pas dans la sauvegarde');
  fs.rmSync(path.join(tmp, 'data', 'logo'), { recursive: true, force: true });
  assert.equal(count('envelopes'), 8);

  const r = svc.restoreBackup(good, true);
  assert.equal(r.ok, true, r.message);
  assert.equal(r.data.summary.envelopes_count, 7);
  assert.ok(fs.existsSync(r.data.pre_restore_backup));
  assert.match(path.basename(r.data.pre_restore_backup), /^avant_restauration_/);

  // la base est rouverte et correcte
  assert.equal(count('envelopes'), 7);
  assert.equal(count('operations'), 21);
  assert.equal(getDb().prepare("SELECT COUNT(*) AS n FROM envelopes WHERE name = 'Apres sauvegarde'").get().n, 0);
  assert.equal(getDb().prepare('SELECT SUM(balance_cents) AS t FROM v_envelope_balances').get().t, 348200);
  assert.equal(getDb().pragma('foreign_keys', { simple: true }), 1);
  // justificatifs revenus, fichier intrus parti, logo revenu
  assert.deepEqual(fs.readdirSync(ATT).sort(), attBefore.sort());
  assert.equal(fs.existsSync(path.join(ATT, 'intrus.pdf')), false);
  assert.equal(count('attachments'), 1);
  assert.ok(settings.getLogoAbsolutePath());
  // et on peut continuer à travailler dessus
  assert.equal(svc.backupManual(DEST).ok, true);
});

test('la copie « avant restauration » permet de revenir en arrière', () => {
  const state = svc.backupManual(DEST).data.file;
  getDb().prepare("INSERT INTO envelopes (name) VALUES ('Nouvelle')").run();
  const r = svc.restoreBackup(state, true);
  assert.equal(count('envelopes'), 7);
  const undo = svc.restoreBackup(r.data.pre_restore_backup, true);
  assert.equal(undo.ok, true);
  assert.equal(count('envelopes'), 8);
  getDb().prepare("DELETE FROM envelopes WHERE name = 'Nouvelle'").run();
});

test('backupOnClose : respecte auto_backup_enabled et auto_backup_dir', () => {
  const dir = path.join(tmp, 'auto');
  settings.updateBackupSettings({ auto_backup_enabled: false });
  assert.deepEqual(svc.backupOnClose().data, { skipped: true });
  assert.equal(fs.existsSync(dir), false);

  settings.updateBackupSettings({ auto_backup_enabled: true, auto_backup_dir: dir });
  const r = svc.backupOnClose();
  assert.equal(r.ok, true);
  assert.equal(path.dirname(r.data.file), path.resolve(dir));
  assert.equal(svc.getLastBackup().data.kind, 'AUTO');
});

test('backupOnClose : une erreur est remontée sans exception et journalisée', () => {
  settings.updateBackupSettings({ auto_backup_dir: path.join(tmp, 'bloque.txt', 'x') });
  let r;
  assert.doesNotThrow(() => { r = svc.backupOnClose(); });
  assert.equal(r.ok, false);
  const row = svc.listBackupLog().data[0];
  assert.deepEqual([row.kind, row.status], ['AUTO', 'ERROR']);
  settings.updateBackupSettings({ auto_backup_dir: path.join(tmp, 'auto') });
});

test('getBackupFile : retrouve le .db d\'une sauvegarde journalisée', () => {
  const last = svc.getLastBackup().data;
  const r = svc.getBackupFile(last.id);
  assert.equal(r.ok, true);
  assert.equal(r.data.path, last.target_path);
  assert.equal(svc.getBackupFile(99999).code, 'NOT_FOUND');
  const errRow = svc.listBackupLog().data.find((l) => l.status === 'ERROR');
  assert.equal(svc.getBackupFile(errRow.id).code, 'NOT_FOUND');
});

test('M12 initAppDataDir : crée les dossiers, relançable sans erreur', () => {
  fs.rmSync(path.join(tmp, 'data', 'exports'), { recursive: true, force: true });
  const a = life.initAppDataDir();
  assert.equal(a.ok, true);
  for (const d of a.data.folders) assert.ok(fs.existsSync(d), d);
  assert.equal(life.initAppDataDir().ok, true);
});

test('M12 onAppStart : nettoie les orphelins et dit si le PIN est demandé', () => {
  fs.writeFileSync(path.join(ATT, 'orphelin.jpg'), 'x');
  let r = life.onAppStart();
  assert.equal(r.ok, true);
  assert.equal(r.data.orphan_files_deleted, 1);
  assert.equal(r.data.pin_required, false);
  settings.setPin('4321', '4321');
  assert.equal(life.onAppStart().data.pin_required, true);
  settings.resetPinGuard();
  settings.disablePin('4321');
});

test('M12 onAppClose : lance la sauvegarde automatique', () => {
  const before = svc.listBackupLog().data.length;
  const r = life.onAppClose();
  assert.equal(r.ok, true);
  assert.equal(svc.listBackupLog().data.length, before + 1);
  assert.equal(svc.getLastBackup().data.kind, 'AUTO');
  settings.updateBackupSettings({ auto_backup_dir: path.join(tmp, 'bloque.txt', 'x') });
  assert.equal(life.onAppClose().ok, false); // l'erreur remonte, server.js la journalise sans bloquer l'arrêt
});

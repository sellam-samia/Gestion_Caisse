'use strict';
// M10 · Rapports et exports — chiffres de seed_demo.sql (solde total 3 482,00 €)
const fs = require('fs');
const os = require('os');
const path = require('path');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'caisse-b-rep-'));
process.env.ATTACHMENTS_DIR = path.join(tmp, 'attachments');
const test = require('node:test');
const assert = require('node:assert/strict');
const ExcelJS = require('exceljs');
const { setup } = require('../helpers/testDb');
const db = setup({ seed: true });
const svc = require('../../src/services/reports.service');

const ALL = { start: '2000-01-01', end: '2100-01-01' };
const DEC = { start: '2026-12-01', end: '2026-12-31' };
const head = (file, n) => fs.readFileSync(file).subarray(0, n).toString('latin1');

test.after(() => fs.rmSync(tmp, { recursive: true, force: true }));

test('generateGlobalPdf : un vrai PDF dans le dossier des exports', async () => {
  const r = await svc.generateGlobalPdf(DEC);
  assert.equal(r.ok, true);
  assert.ok(fs.existsSync(r.data.file));
  assert.equal(head(r.data.file, 5), '%PDF-');
  assert.ok(r.data.size_bytes > 1000);
  assert.match(r.data.file_name, /^releve_global_.*\.pdf$/);
  assert.equal(r.data.url, `/api/reports/files/${r.data.file_name}`);
  assert.deepEqual(r.data.period, DEC);
});

test('generateGlobalPdf : sans période, prend celle des réglages ; avec logo et identité', async () => {
  const r = await svc.generateGlobalPdf();
  assert.equal(r.ok, true);
  assert.match(r.data.period.start, /^\d{4}-\d{2}-01$/);
  const png = path.join(tmp, 'logo.png');
  // PNG 1x1 valide
  fs.writeFileSync(png, Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64'));
  require('../../src/services/settings.service').setLogo(png);
  const withLogo = await svc.generateGlobalPdf(DEC);
  assert.equal(withLogo.ok, true);
  assert.equal(head(withLogo.data.file, 5), '%PDF-');
});

test('generateGlobalPdf : période invalide refusée', async () => {
  assert.equal((await svc.generateGlobalPdf({ start: '2026-13-01' })).code, 'VALIDATION');
  assert.equal((await svc.generateGlobalPdf({ start: '2026-12-31', end: '2026-12-01' })).code, 'VALIDATION');
});

test('generateEnvelopePdf : enveloppe connue / inconnue / id invalide', async () => {
  const r = await svc.generateEnvelopePdf(1, DEC);
  assert.equal(r.ok, true);
  assert.match(r.data.file_name, /^releve_enveloppe_1_/);
  assert.equal(head(r.data.file, 5), '%PDF-');
  assert.equal((await svc.generateEnvelopePdf(7, ALL)).ok, true); // archivée : possible aussi
  assert.equal((await svc.generateEnvelopePdf(9999, DEC)).code, 'NOT_FOUND');
  assert.equal((await svc.generateEnvelopePdf('abc', DEC)).code, 'VALIDATION');
});

test('generateEnvelopePdf : un historique long passe sur plusieurs pages sans erreur', async () => {
  const ins = db.prepare("INSERT INTO operations (type, op_date, amount_cents, envelope_id, reason) VALUES ('IN','2026-12-10',100,3,?)");
  db.transaction(() => { for (let i = 0; i < 120; i += 1) ins.run(`Don n°${i}`); })();
  const r = await svc.generateEnvelopePdf(3, DEC);
  assert.equal(r.ok, true);
  assert.ok(r.data.size_bytes > 5000);
  db.prepare("DELETE FROM operations WHERE reason LIKE 'Don n°%'").run();
});

test('generateLoansPdf : avec et sans historique', async () => {
  const a = await svc.generateLoansPdf(false);
  const b = await svc.generateLoansPdf(true);
  assert.equal(a.ok && b.ok, true);
  assert.equal(head(a.data.file, 5), '%PDF-');
  assert.ok(b.data.size_bytes > 0);
  assert.equal((await svc.generateLoansPdf('1')).ok, true);
});

test('exportXlsx : une feuille par jeu de données, chiffres exacts', async () => {
  const r = await svc.exportXlsx(['operations', 'envelopes', 'loans', 'verifications'], ALL);
  assert.equal(r.ok, true);
  assert.match(r.data.file_name, /\.xlsx$/);
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(r.data.file);
  assert.deepEqual(wb.worksheets.map((w) => w.name), ['Opérations', 'Enveloppes', 'Emprunts', 'Vérifications']);
  assert.equal(wb.getWorksheet('Opérations').rowCount, 1 + 21);
  assert.equal(wb.getWorksheet('Emprunts').rowCount, 1 + 4);
  assert.equal(wb.getWorksheet('Vérifications').rowCount, 1 + 1);
  const env = wb.getWorksheet('Enveloppes');
  let total = 0;
  const balances = {};
  env.eachRow((row, i) => { if (i > 1) { balances[row.getCell(1).value] = row.getCell(3).value; total += row.getCell(3).value; } });
  assert.equal(Math.round(total * 100), 348200);
  assert.equal(balances['Salaires imam'], 1840);
  assert.equal(balances['Ramadan 2025'], 120); // archivée incluse
});

test('exportXlsx : la période filtre les opérations', async () => {
  const r = await svc.exportXlsx(['operations'], DEC);
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(r.data.file);
  assert.equal(wb.getWorksheet('Opérations').rowCount, 1 + 15);
});

test('exportCsv : un fichier par jeu, séparateur ; BOM UTF-8, montants décimaux', () => {
  const r = svc.exportCsv(['operations', 'loans'], ALL);
  assert.equal(r.ok, true);
  assert.equal(r.data.files.length, 2);
  const ops = fs.readFileSync(r.data.files[0].file, 'utf8');
  assert.equal(ops.charCodeAt(0), 0xFEFF);
  const lines = ops.slice(1).trim().split('\r\n');
  assert.equal(lines[0], 'Date;Type;Enveloppe / flux;Montant;Motif;Référence');
  assert.equal(lines.length, 1 + 21);
  assert.ok(lines.some((l) => l === '2026-12-01;Entrée;Salaires imam;1500.00;Dotation mensuelle;DOT-12'));
  assert.ok(lines.some((l) => l.includes('Charges (eau, électricité)') && l.includes(';320.00;')));
  const loans = fs.readFileSync(r.data.files[1].file, 'utf8').slice(1).trim().split('\r\n');
  assert.equal(loans.length, 1 + 4);
});

test('exportCsv : une formule dans un motif est neutralisée ; guillemets et ; protégés', () => {
  db.prepare("INSERT INTO operations (type, op_date, amount_cents, envelope_id, reason) VALUES ('OUT','2026-12-17',100,1,?)").run('=1+1');
  db.prepare("INSERT INTO operations (type, op_date, amount_cents, envelope_id, reason) VALUES ('OUT','2026-12-17',100,1,?)").run('A; "B"');
  const r = svc.exportCsv(['operations'], DEC);
  const txt = fs.readFileSync(r.data.files[0].file, 'utf8');
  assert.ok(txt.includes(";'=1+1;") || txt.includes(";'=1+1\r\n"));
  assert.ok(txt.includes('"A; ""B"""'));
  db.prepare("DELETE FROM operations WHERE reason IN ('=1+1', 'A; \"B\"')").run();
});

test('exports : jeu de données inconnu ou absent refusé', async () => {
  assert.equal(svc.exportCsv(['n_importe_quoi'], ALL).code, 'VALIDATION');
  assert.equal(svc.exportCsv([], ALL).code, 'VALIDATION');
  assert.equal(svc.exportCsv(undefined, ALL).code, 'VALIDATION');
  assert.equal((await svc.exportXlsx(['operations', 'bidon'], ALL)).code, 'VALIDATION');
});

test('deux exports dans la même seconde ne s\'écrasent pas', () => {
  const a = svc.exportCsv(['envelopes'], ALL).data.files[0].file_name;
  const b = svc.exportCsv(['envelopes'], ALL).data.files[0].file_name;
  assert.notEqual(a, b);
});

test('getExportFile et printDocument : noms contrôlés', async () => {
  const pdf = (await svc.generateLoansPdf(false)).data;
  assert.equal(svc.getExportFile(pdf.file_name).ok, true);
  assert.equal(svc.getExportFile('../../../etc/passwd').code, 'NOT_FOUND');
  assert.equal(svc.getExportFile('').code, 'NOT_FOUND');
  assert.equal((await svc.printDocument('absent.pdf')).code, 'NOT_FOUND');
  const csv = svc.exportCsv(['envelopes'], ALL).data.files[0].file_name;
  assert.equal((await svc.printDocument(csv)).code, 'VALIDATION'); // seuls les PDF s'impriment
});

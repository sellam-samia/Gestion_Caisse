'use strict';
// Routes HTTP de B : contrat de docs/API_CONTRACT.md + codes HTTP
const fs = require('fs');
const os = require('os');
const path = require('path');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'caisse-b-http-'));
process.env.ATTACHMENTS_DIR = path.join(tmp, 'attachments');
process.env.BACKUPS_DIR = path.join(tmp, 'backups');
const test = require('node:test');
const assert = require('node:assert/strict');
const { setup } = require('../helpers/testDb');
setup({ seed: true });
const app = require('../../src/app');

let server; let base;
test.before(async () => { await new Promise((r) => { server = app.listen(0, r); }); base = `http://127.0.0.1:${server.address().port}`; });
test.after(() => { server.close(); fs.rmSync(tmp, { recursive: true, force: true }); });

const call = async (method, url, body) => {
  const res = await fetch(base + url, { method, headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const type = res.headers.get('content-type') || '';
  return { status: res.status, type, json: type.includes('json') ? await res.json() : null, res };
};

test('M6 : réglages, devise, formatMoney, PIN complet par HTTP', async () => {
  assert.equal((await call('GET', '/api/settings')).status, 200);
  assert.equal((await call('PUT', '/api/settings/currency', { currency_symbol: '$' })).json.data.currency_symbol, '$');
  assert.equal((await call('GET', '/api/settings/format-money?cents=348200')).json.data, '3 482,00 $');
  assert.equal((await call('GET', '/api/settings/format-money?cents=abc')).status, 400);
  assert.equal((await call('POST', '/api/settings/pin', { pin: '1234', confirm: '1234' })).json.data.pin_enabled, 1);
  const bad = await call('POST', '/api/settings/pin/verify', { pin: '0000' });
  assert.equal(bad.status, 401);
  assert.equal(bad.json.code, 'PIN_INVALID');
  assert.equal((await call('POST', '/api/settings/pin/verify', { pin: '1234' })).json.data.unlocked, true);
  const s = (await call('GET', '/api/settings')).json.data;
  assert.equal('pin_hash' in s, false);
  assert.equal((await call('DELETE', '/api/settings/pin', { currentPin: '1234' })).status, 200);
  assert.equal((await call('PUT', '/api/settings/period', { period_mode: 'NOPE' })).status, 400);
  assert.equal((await call('PUT', '/api/settings/backup', { auto_backup_enabled: false })).json.data.auto_backup_enabled, 0);
});

test('M7 : journal, totaux, filtres (paramètres d\'URL)', async () => {
  assert.equal((await call('GET', '/api/journal?type=OUT')).json.data.total, 8);
  assert.equal((await call('GET', '/api/journal?type=OUT&pageSize=3&page=2')).json.data.items.length, 3);
  assert.equal((await call('GET', '/api/journal?q=peinture&start=2026-12-01&end=2026-12-31')).json.data.total, 2);
  const t = (await call('GET', '/api/journal/totals?start=2026-12-01&end=2026-12-31')).json.data;
  assert.deepEqual([t.total_in_cents, t.total_out_cents], [425000, 278000]);
  assert.equal((await call('GET', '/api/journal/filters')).json.data.envelopes.length, 7);
  assert.equal((await call('GET', '/api/journal?type=XX')).status, 400);
});

test('M9 : inventaire par HTTP', async () => {
  const p = await call('POST', '/api/inventory/preview', { physicalCents: 340000 });
  assert.equal(p.json.data.verdict, 'MANQUANT');
  assert.equal((await call('POST', '/api/inventory/preview', { physicalCents: -5 })).status, 400);
  assert.equal((await call('POST', '/api/inventory', { physicalCents: 348200, comment: 'ok' })).json.data.verdict, 'NUL');
  assert.equal((await call('GET', '/api/inventory')).json.data.length, 2);
});

test('M8 : justificatifs par HTTP (envoi, liste, téléchargement, suppression)', async () => {
  const file = path.join(tmp, 'recu.pdf');
  fs.writeFileSync(file, '%PDF-1.4 recu');
  const a = await call('POST', '/api/attachments/operation/3', { sourcePath: file });
  assert.equal(a.status, 200);
  const id = a.json.data.id;
  assert.equal((await call('GET', '/api/attachments/operation/3')).json.data.length, 1);
  const form = new FormData();
  form.append('file', new Blob(['png-content'], { type: 'image/png' }), 'preuve.png');
  const uploadResponse = await fetch(`${base}/api/attachments/operation/3/upload`, { method: 'POST', body: form });
  const upload = await uploadResponse.json();
  assert.equal(uploadResponse.status, 200);
  assert.equal(upload.data.mime, 'image/png');
  const uploadedId = upload.data.id;
  assert.equal((await call('GET', '/api/attachments/operation/3')).json.data.length, 2);
  assert.equal((await call('GET', `/api/attachments/${id}/file`)).json.data.mime, 'application/pdf');
  const uploadedDownload = await call('GET', `/api/attachments/${uploadedId}/download`);
  assert.equal(uploadedDownload.status, 200);
  assert.equal(await uploadedDownload.res.text(), 'png-content');
  assert.equal((await call('DELETE', `/api/attachments/${uploadedId}`)).status, 200);
  const dl = await call('GET', `/api/attachments/${id}/download`);
  assert.equal(dl.status, 200);
  assert.equal(await dl.res.text(), '%PDF-1.4 recu');
  assert.equal((await call('POST', '/api/attachments/operation/9999', { sourcePath: file })).status, 404);
  assert.equal((await call('DELETE', `/api/attachments/${id}`)).status, 200);
  assert.equal((await call('GET', `/api/attachments/${id}/download`)).status, 404);
});

test('M10 : génération puis téléchargement d\'un PDF, export CSV, erreurs', async () => {
  const g = await call('GET', '/api/reports/global?start=2026-12-01&end=2026-12-31');
  assert.equal(g.status, 200);
  const dl = await call('GET', g.json.data.url);
  assert.equal(dl.status, 200);
  assert.match(dl.type, /pdf/);
  assert.equal(Buffer.from(await dl.res.arrayBuffer()).subarray(0, 5).toString(), '%PDF-');
  assert.equal((await call('GET', '/api/reports/envelope/1')).status, 200);
  assert.equal((await call('GET', '/api/reports/envelope/999')).status, 404);
  assert.equal((await call('GET', '/api/reports/loans?history=1')).status, 200);
  assert.equal((await call('GET', '/api/reports/export.xlsx?datasets=operations,loans')).json.data.file_name.endsWith('.xlsx'), true);
  const csv = await call('GET', '/api/reports/export.csv?datasets=envelopes');
  assert.equal(csv.json.data.files.length, 1);
  assert.equal((await call('GET', '/api/reports/export.csv?datasets=zzz')).status, 400);
  assert.equal((await call('GET', '/api/reports/files/inconnu.pdf')).status, 404);
  assert.equal((await call('POST', '/api/reports/print', { file: 'inconnu.pdf' })).status, 404);
});

test('M11 : sauvegarde, validation, journal, téléchargement par HTTP', async () => {
  const dest = path.join(tmp, 'usb');
  const b = await call('POST', '/api/backup/manual', { destDir: dest });
  assert.equal(b.status, 200);
  assert.equal((await call('GET', '/api/backup/last')).json.data.target_path, b.json.data.file);
  assert.equal((await call('GET', '/api/backup/log')).json.data.length >= 2, true);
  const v = await call('POST', '/api/backup/validate', { path: b.json.data.file });
  assert.equal(v.json.data.operations_count, 21);
  assert.equal((await call('POST', '/api/backup/validate', { path: path.join(tmp, 'rien.db') })).status, 500); // FILE_ERROR
  assert.equal((await call('POST', '/api/backup/restore', { path: b.json.data.file })).status, 400); // pas de confirmed
  const last = (await call('GET', '/api/backup/last')).json.data;
  const dl = await call('GET', `/api/backup/${last.id}/download`);
  assert.equal(dl.status, 200);
  assert.equal(Buffer.from(await dl.res.arrayBuffer()).subarray(0, 15).toString(), 'SQLite format 3');
  assert.equal((await call('GET', '/api/backup/9999/download')).status, 404);
});

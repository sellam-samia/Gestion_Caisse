'use strict';
// M9 · Inventaire du coffre — solde théorique de seed_demo.sql : 348200 centimes
const test = require('node:test');
const assert = require('node:assert/strict');
const { setup } = require('../helpers/testDb');
const db = setup({ seed: true });
const svc = require('../../src/services/inventory.service');

test('previewCashGap : écart nul, excédent, manquant (RM-10 : physique − théorique)', () => {
  assert.deepEqual(svc.previewCashGap(348200).data,
    { theoretical_cents: 348200, physical_cents: 348200, gap_cents: 0, verdict: 'NUL' });
  assert.deepEqual(svc.previewCashGap(350000).data,
    { theoretical_cents: 348200, physical_cents: 350000, gap_cents: 1800, verdict: 'EXCEDENT' });
  assert.deepEqual(svc.previewCashGap(340000).data,
    { theoretical_cents: 348200, physical_cents: 340000, gap_cents: -8200, verdict: 'MANQUANT' });
  assert.equal(svc.previewCashGap(0).data.verdict, 'MANQUANT');
});

test('previewCashGap n\'écrit rien', () => {
  const before = db.prepare('SELECT COUNT(*) AS n FROM cash_counts').get().n;
  svc.previewCashGap(100);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM cash_counts').get().n, before);
});

test('montant physique invalide : VALIDATION', () => {
  for (const bad of [-1, 12.5, 'abc', '', null, undefined, true, NaN]) {
    assert.equal(svc.previewCashGap(bad).code, 'VALIDATION', String(bad));
    assert.equal(svc.createCashCount(bad, 'x').code, 'VALIDATION', String(bad));
  }
  assert.equal(svc.previewCashGap('350000').ok, true); // une chaîne de chiffres entiers passe
});

test('createCashCount : fige le théorique et l\'écart', () => {
  const r = svc.createCashCount(350000, '  Inventaire de fin décembre ');
  assert.equal(r.ok, true);
  assert.equal(r.data.theoretical_cents, 348200);
  assert.equal(r.data.physical_cents, 350000);
  assert.equal(r.data.gap_cents, 1800);
  assert.equal(r.data.verdict, 'EXCEDENT');
  assert.equal(r.data.comment, 'Inventaire de fin décembre');
  // le solde change ensuite : la ligne enregistrée ne bouge pas
  db.prepare("INSERT INTO operations (type, op_date, amount_cents, envelope_id) VALUES ('IN','2026-12-18',5000,1)").run();
  const stored = db.prepare('SELECT * FROM cash_counts WHERE id = ?').get(r.data.id);
  assert.equal(stored.theoretical_cents, 348200);
  assert.equal(stored.gap_cents, 1800);
  assert.equal(svc.previewCashGap(353200).data.verdict, 'NUL'); // nouveau théorique : 353200
});

test('createCashCount : commentaire facultatif, trop long refusé, enregistré en base respectant le CHECK de A', () => {
  assert.equal(svc.createCashCount(353200).data.comment, null);
  assert.equal(svc.createCashCount(353200, 'x'.repeat(501)).code, 'VALIDATION');
  assert.equal(svc.createCashCount(353200, 42).code, 'VALIDATION');
  const gapOk = db.prepare('SELECT COUNT(*) AS n FROM cash_counts WHERE gap_cents <> physical_cents - theoretical_cents').get().n;
  assert.equal(gapOk, 0);
});

test('listCashCounts : historique, du plus récent au plus ancien, avec verdict', () => {
  const r = svc.listCashCounts();
  assert.equal(r.ok, true);
  assert.ok(r.data.length >= 3);
  const last = r.data[0];
  assert.ok(['NUL', 'EXCEDENT', 'MANQUANT'].includes(last.verdict));
  const seedRow = r.data.find((c) => c.comment === 'Inventaire de fin novembre');
  assert.equal(seedRow.verdict, 'NUL');
  const dates = r.data.map((c) => c.counted_at);
  assert.deepEqual(dates, [...dates].sort().reverse());
});

test('le solde théorique inclut les enveloppes archivées', () => {
  const archived = db.prepare('SELECT balance_cents FROM v_envelope_balances WHERE is_archived = 1').get().balance_cents;
  assert.equal(archived, 12000);
  db.prepare("INSERT INTO operations (type, op_date, amount_cents, envelope_id) VALUES ('IN','2026-12-18',1000,7)").run();
  assert.equal(svc.previewCashGap(0).data.theoretical_cents, 353200 + 1000);
});

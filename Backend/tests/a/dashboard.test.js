'use strict';
// Tests M5 · Tableau de bord et periodes (Personne A).
const test = require('node:test');
const assert = require('node:assert/strict');
const { setup } = require('../helpers/testDb');
const db = setup({ seed: true });
const dash = require('../../src/services/dashboard.service');

const okData = (r) => { assert.equal(r.ok, true, JSON.stringify(r)); return r.data; };
const failCode = (r, code) => { assert.equal(r.ok, false, 'devait echouer'); assert.equal(r.code, code, r.message); };
const DEC = { start: '2026-12-01', end: '2026-12-31' };

test('getPeriodTotals : decembre 2026 (hors mouvements entre enveloppes)', () => {
  const t = okData(dash.getPeriodTotals(DEC));
  assert.deepEqual([t.totalInCents, t.totalOutCents], [425000, 278000]);
  assert.deepEqual([t.incomeCount, t.expenseCount], [6, 6]);
  assert.deepEqual(t.period, DEC);
});

test('getPeriodTotals : novembre, jour unique, periode vide', () => {
  const nov = okData(dash.getPeriodTotals({ start: '2026-11-01', end: '2026-11-30' }));
  assert.deepEqual([nov.totalInCents, nov.totalOutCents], [0, 38500]);
  const day = okData(dash.getPeriodTotals({ start: '2026-12-05', end: '2026-12-05' }));
  assert.deepEqual([day.totalInCents, day.totalOutCents], [0, 110000]);
  const none = okData(dash.getPeriodTotals({ start: '2020-01-01', end: '2020-12-31' }));
  assert.deepEqual([none.totalInCents, none.totalOutCents], [0, 0]);
});

test('getPeriodTotals : periode par defaut (reglages) et erreurs', () => {
  const d = okData(dash.getPeriodTotals({}));
  assert.match(d.period.start, /^\d{4}-\d{2}-01$/, 'mode MONTHLY : premier du mois');
  assert.ok(d.period.start <= d.period.end);
  failCode(dash.getPeriodTotals({ start: '2026-12-01' }), 'VALIDATION');
  failCode(dash.getPeriodTotals({ start: '2026-12-31', end: '2026-12-01' }), 'VALIDATION');
  failCode(dash.getPeriodTotals({ start: 'abc', end: '2026-12-01' }), 'VALIDATION');
  assert.ok(okData(dash.getPeriodTotals()).period);
});

test('getPeriodTotals : mode libre des reglages', () => {
  db.prepare("UPDATE app_settings SET period_mode = 'CUSTOM', period_start = '2026-12-01', period_end = '2026-12-31' WHERE id = 1").run();
  assert.equal(okData(dash.getPeriodTotals({})).totalInCents, 425000);
  db.prepare("UPDATE app_settings SET period_mode = 'MONTHLY', period_start = NULL, period_end = NULL WHERE id = 1").run();
});

test('getDashboard : solde total (archivees incluses), totaux, cartes', () => {
  const d = okData(dash.getDashboard(DEC));
  assert.equal(d.totalBalanceCents, 348200);
  assert.deepEqual([d.totalInCents, d.totalOutCents], [425000, 278000]);
  assert.equal(d.envelopes.length, 6, 'actives seulement');
  assert.equal(d.archivedCount, 1);
  assert.equal(d.envelopes.find((e) => e.id === 4).lowBalance, true);
  failCode(dash.getDashboard({ start: '2026-12-01' }), 'VALIDATION');
});

test('getLowBalanceAlerts : sous le seuil, desactivables, archivees ignorees', () => {
  const a = okData(dash.getLowBalanceAlerts());
  assert.equal(a.length, 1);
  assert.deepEqual([a[0].envelopeId, a[0].balanceCents, a[0].alertThresholdCents, a[0].belowByCents], [4, 8500, 10000, 1500]);
  db.prepare('UPDATE envelopes SET alert_threshold_cents = 99999999 WHERE id = 7').run();
  assert.equal(okData(dash.getLowBalanceAlerts()).some((x) => x.envelopeId === 7), false, 'archivee ignoree');
  db.prepare('UPDATE app_settings SET alerts_enabled = 0 WHERE id = 1').run();
  assert.deepEqual(okData(dash.getLowBalanceAlerts()), []);
  db.prepare('UPDATE app_settings SET alerts_enabled = 1 WHERE id = 1').run();
});
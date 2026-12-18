'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { setup } = require('./helpers/testDb');
const { getSettings, getTotalBalance, resolvePeriod } = require('../src/services/core.service');
const { runMigrations } = require('../src/database/migrate');

const db = setup({ seed: true });

test('migration 001 : 7 tables + 1 vue, user_version = 1', () => {
  const names = db.prepare("SELECT name FROM sqlite_master WHERE type IN ('table','view') AND name NOT LIKE 'sqlite_%'").all().map((r) => r.name).sort();
  assert.deepEqual(names, ['app_settings', 'attachments', 'backup_log', 'cash_counts', 'envelopes', 'loans', 'operations', 'v_envelope_balances']);
  assert.equal(db.pragma('user_version', { simple: true }), 1);
  assert.equal(runMigrations(db).applied.length, 0, 'relancer les migrations ne fait rien');
});

test('seed : solde total 3 482,00 € (RM-01, RM-02, RM-03)', () => {
  assert.equal(getTotalBalance(), 348200);
});

test('seed : soldes par enveloppe', () => {
  const rows = db.prepare('SELECT envelope_id, balance_cents FROM v_envelope_balances ORDER BY envelope_id').all();
  assert.deepEqual(rows.map((r) => r.balance_cents), [184000, 41200, -15000, 8500, 96000, 21500, 12000]);
});

test('seed : totaux de décembre 2026', () => {
  const { start, end } = resolvePeriod('MONTHLY', '2026-12-18');
  const t = db.prepare(`SELECT
      COALESCE(SUM(CASE WHEN type='IN'  THEN amount_cents END),0) AS i,
      COALESCE(SUM(CASE WHEN type='OUT' THEN amount_cents END),0) AS o
    FROM operations WHERE op_date BETWEEN ? AND ?`).get(start, end);
  assert.deepEqual(t, { i: 425000, o: 278000 });
});

test('contraintes : montant > 0, source <> destination, type cohérent', () => {
  const ins = (sql, ...p) => () => db.prepare(sql).run(...p);
  assert.throws(ins("INSERT INTO operations (type, amount_cents, envelope_id) VALUES ('IN', 0, 1)"), /CHECK/);
  assert.throws(ins("INSERT INTO operations (type, amount_cents, from_envelope_id, to_envelope_id) VALUES ('TRANSFER', 100, 1, 1)"), /CHECK/);
  assert.throws(ins("INSERT INTO operations (type, amount_cents, envelope_id) VALUES ('TRANSFER', 100, 1)"), /CHECK/);
  assert.throws(ins("INSERT INTO operations (type, amount_cents, envelope_id) VALUES ('IN', 100, 999)"), /FOREIGN KEY/);
  assert.throws(ins("INSERT INTO cash_counts (theoretical_cents, physical_cents, gap_cents) VALUES (100, 90, 5)"), /CHECK/);
});

test('suppression d\'une opération : ses justificatifs partent en cascade, le solde se recalcule', () => {
  const op = db.prepare("INSERT INTO operations (type, amount_cents, envelope_id) VALUES ('IN', 1000, 6)").run().lastInsertRowid;
  db.prepare("INSERT INTO attachments (operation_id, original_name, stored_path) VALUES (?, 'a.pdf', 'x/a.pdf')").run(op);
  assert.equal(getTotalBalance(), 349200);
  db.prepare('DELETE FROM operations WHERE id = ?').run(op);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM attachments').get().n, 0);
  assert.equal(getTotalBalance(), 348200);
});

test('getSettings : le hachage du PIN n\'est pas exposé par défaut', () => {
  const s = getSettings();
  assert.equal('pin_hash' in s, false);
  assert.equal(s.currency_symbol, '€');
  assert.equal('pin_hash' in getSettings({ includeSecrets: true }), true);
});

test('resolvePeriod', () => {
  assert.deepEqual(resolvePeriod('MONTHLY', '2028-02-10'), { start: '2028-02-01', end: '2028-02-29' });
  assert.deepEqual(resolvePeriod('YEARLY', '2026-12-18'), { start: '2026-01-01', end: '2026-12-31' });
  assert.deepEqual(resolvePeriod('CUSTOM', { start: '2026-03-01', end: '2026-05-31' }), { start: '2026-03-01', end: '2026-05-31' });
  assert.throws(() => resolvePeriod('CUSTOM', { start: '2026-06-01', end: '2026-05-31' }));
});

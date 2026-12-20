'use strict';
// M7 · Journal général — chiffres de seed_demo.sql
const test = require('node:test');
const assert = require('node:assert/strict');
const { setup } = require('../helpers/testDb');
const db = setup({ seed: true });
const svc = require('../../src/services/journal.service');
const settings = require('../../src/services/settings.service');

const DEC = { start: '2026-12-01', end: '2026-12-31' };

test('sans filtre : les 21 opérations, de la plus récente à la plus ancienne', () => {
  const r = svc.listOperations({}, { pageSize: 100 });
  assert.equal(r.ok, true);
  assert.equal(r.data.total, 21);
  assert.equal(r.data.items.length, 21);
  assert.equal(r.data.items[0].op_date, '2026-12-16');
  const dates = r.data.items.map((o) => o.op_date);
  assert.deepEqual(dates, [...dates].sort().reverse());
});

test('chaque ligne a date, type, enveloppe, montant', () => {
  const r = svc.listOperations({ type: 'IN' }, {});
  const row = r.data.items[0];
  for (const k of ['op_date', 'type', 'envelope_name', 'amount_cents']) assert.ok(row[k] !== undefined && row[k] !== null, k);
  const mv = svc.listOperations({ type: 'LOAN' }, {}).data.items[0];
  assert.ok(mv.from_envelope_name && mv.to_envelope_name);
});

test('filtre par type', () => {
  const counts = { IN: 6, OUT: 8, LOAN: 4, REPAYMENT: 3, TRANSFER: 0 };
  for (const [type, n] of Object.entries(counts)) assert.equal(svc.listOperations({ type }, {}).data.total, n, type);
  assert.equal(svc.listOperations({ type: 'BIDON' }, {}).code, 'VALIDATION');
});

test('filtre par période : totaux de décembre = 425000 entrées / 278000 sorties', () => {
  const t = svc.getJournalTotals(DEC).data;
  assert.equal(t.total_in_cents, 425000);
  assert.equal(t.total_out_cents, 278000);
  assert.equal(svc.listOperations(DEC, {}).data.total, 15); // 12 entrées/sorties + 3 mouvements
  // période ouverte d'un seul côté
  assert.equal(svc.listOperations({ end: '2026-11-30' }, {}).data.total, 6);
  assert.equal(svc.listOperations({ start: '2026-12-15' }, {}).data.total, 2);
});

test('période par mode (MONTHLY + ref) et période des réglages', () => {
  const m = svc.getJournalTotals({ mode: 'MONTHLY', ref: '2026-12-20' }).data;
  assert.equal(m.total_in_cents, 425000);
  assert.equal(svc.getJournalTotals({ mode: 'YEARLY', ref: '2026-06-01' }).data.count, 21);
  settings.updatePeriodMode({ period_mode: 'CUSTOM', period_start: '2026-11-01', period_end: '2026-11-30' });
  assert.equal(svc.listOperations({ period: 'settings' }, {}).data.total, 6);
  settings.updatePeriodMode({ period_mode: 'MONTHLY' });
});

test('dates invalides ou inversées : VALIDATION', () => {
  assert.equal(svc.listOperations({ start: '12/2026' }, {}).code, 'VALIDATION');
  assert.equal(svc.listOperations({ start: '2026-12-31', end: '2026-12-01' }, {}).code, 'VALIDATION');
  assert.equal(svc.listOperations({ mode: 'WEEKLY' }, {}).code, 'VALIDATION');
});

test('filtre par enveloppe : opérations propres et mouvements reçus ou émis', () => {
  assert.equal(svc.listOperations({ envelope_id: 4 }, {}).data.total, 7);
  assert.equal(svc.listOperations({ envelopeId: '4' }, {}).data.total, 7);
  assert.equal(svc.listOperations({ envelope_id: 'x' }, {}).code, 'VALIDATION');
  assert.equal(svc.listOperations({ envelope_id: 999 }, {}).data.total, 0);
});

test('recherche par mot-clé : motif, référence, nom d\'enveloppe ; insensible à la casse', () => {
  assert.equal(svc.listOperations({ q: 'Peinture' }, {}).data.total, 2); // la sortie + l'emprunt « Manque pour la peinture »
  assert.equal(svc.listOperations({ q: 'peinture' }, {}).data.total, 2);
  assert.equal(svc.listOperations({ q: 'Peinture de la salle' }, {}).data.total, 1);
  assert.equal(svc.listOperations({ q: 'FAC-EDF' }, {}).data.total, 1);
  assert.equal(svc.listOperations({ q: 'Travaux' }, {}).data.total, 4);
  assert.equal(svc.listOperations({ q: 'introuvable' }, {}).data.total, 0);
  assert.equal(svc.listOperations({ q: '   ' }, {}).data.total, 21); // recherche vide = pas de filtre
});

test('recherche : % et _ sont des caractères ordinaires, pas des jokers', () => {
  assert.equal(svc.listOperations({ q: '%' }, {}).data.total, 0);
  assert.equal(svc.listOperations({ q: '_' }, {}).data.total, 0);
  db.prepare("INSERT INTO operations (type, op_date, amount_cents, envelope_id, reason) VALUES ('OUT','2026-12-17',100,1,'Remise 10% sur facture')").run();
  assert.equal(svc.listOperations({ q: '10%' }, {}).data.total, 1);
  db.prepare("DELETE FROM operations WHERE reason = 'Remise 10% sur facture'").run();
});

test('filtres combinés', () => {
  const r = svc.listOperations({ ...DEC, envelope_id: 2, type: 'OUT' }, {});
  assert.equal(r.data.total, 2); // Électricité + Eau
  const t = svc.getJournalTotals({ ...DEC, envelope_id: 2, type: 'OUT' }).data;
  assert.deepEqual([t.total_in_cents, t.total_out_cents, t.count], [0, 52000, 2]);
  assert.equal(svc.listOperations({ ...DEC, envelope_id: 2, type: 'OUT', q: 'FAC-EAU' }, {}).data.total, 1);
});

test('les permutations et emprunts ne comptent pas dans les totaux entrées/sorties', () => {
  const t = svc.getJournalTotals({ type: 'LOAN' }).data;
  assert.deepEqual([t.total_in_cents, t.total_out_cents, t.count], [0, 0, 4]);
});

test('pagination', () => {
  const p1 = svc.listOperations({}, { page: 1, pageSize: 10 }).data;
  const p3 = svc.listOperations({}, { page: 3, pageSize: 10 }).data;
  assert.equal(p1.items.length, 10);
  assert.equal(p1.totalPages, 3);
  assert.equal(p3.items.length, 1);
  const ids = new Set([...p1.items, ...svc.listOperations({}, { page: 2, pageSize: 10 }).data.items, ...p3.items].map((o) => o.id));
  assert.equal(ids.size, 21); // aucune ligne perdue ni doublon
  assert.equal(svc.listOperations({}, { page: '-4', pageSize: '1000' }).data.pageSize, 200);
  assert.equal(svc.listOperations({}, { page: '-4' }).data.page, 1);
});

test('le compteur de justificatifs suit la table attachments', () => {
  const id = db.prepare("SELECT id FROM operations WHERE reason = 'Collecte travaux'").get().id;
  db.prepare("INSERT INTO attachments (operation_id, original_name, stored_path) VALUES (?, 'a.pdf', 'op_x/a.pdf')").run(id);
  const row = svc.listOperations({ q: 'Collecte' }, {}).data.items.find((o) => o.id === id);
  assert.equal(row.attachments_count, 1);
  db.prepare('DELETE FROM attachments').run();
});

test('getFilterOptions : enveloppes (archivée incluse) et types', () => {
  const r = svc.getFilterOptions().data;
  assert.equal(r.envelopes.length, 7);
  assert.equal(r.envelopes[r.envelopes.length - 1].is_archived, 1); // archivées à la fin
  assert.deepEqual(r.types.map((t) => t.value), ['IN', 'OUT', 'TRANSFER', 'LOAN', 'REPAYMENT']);
});

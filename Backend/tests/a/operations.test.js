'use strict';
// Tests M2 · Operations (Personne A). Base en memoire + donnees de demo.
const test = require('node:test');
const assert = require('node:assert/strict');
const { setup } = require('../helpers/testDb');
const db = setup({ seed: true });
const ops = require('../../src/services/operations.service');
const env = require('../../src/services/envelopes.service');
const { getTotalBalance } = require('../../src/services/core.service');

const okData = (r) => { assert.equal(r.ok, true, JSON.stringify(r)); return r.data; };
const failCode = (r, code) => { assert.equal(r.ok, false, 'devait echouer'); assert.equal(r.code, code, r.message); return r; };
const bal = (id) => okData(env.getEnvelopeBalance(id)).balanceCents;
const nOps = () => db.prepare('SELECT COUNT(*) AS n FROM operations').get().n;

test('addIncome : le solde et le total augmentent, la date vaut aujourd\'hui par defaut', () => {
  const before = bal(6); const total = getTotalBalance();
  const op = okData(ops.addIncome({ envelopeId: 6, amountCents: 5000, reason: 'Don', reference: 'REC-1' }));
  assert.equal(op.type, 'IN');
  assert.match(op.opDate, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(op.reason, 'Don');
  assert.equal(op.envelopeBalanceCents, before + 5000);
  assert.equal(getTotalBalance(), total + 5000);
});

test('addIncome : date saisie conservee ; refus (montant, enveloppe, date)', () => {
  assert.equal(okData(ops.addIncome({ envelopeId: 6, amountCents: 100, opDate: '2026-01-05' })).opDate, '2026-01-05');
  const n = nOps();
  failCode(ops.addIncome({ envelopeId: 6, amountCents: 0 }), 'VALIDATION');
  failCode(ops.addIncome({ envelopeId: 6, amountCents: 12.5 }), 'VALIDATION');
  failCode(ops.addIncome({ envelopeId: 6, amountCents: 100, opDate: '2026-13-45' }), 'VALIDATION');
  failCode(ops.addIncome({ amountCents: 100 }), 'VALIDATION');
  failCode(ops.addIncome({ envelopeId: 999, amountCents: 100 }), 'NOT_FOUND');
  failCode(ops.addIncome({ envelopeId: 7, amountCents: 100 }), 'ENVELOPE_ARCHIVED');
  assert.equal(nOps(), n, 'aucun echec n\'ecrit quoi que ce soit');
});

test('addExpense : solde suffisant, y compris le solde exact', () => {
  const before = bal(1);
  const op = okData(ops.addExpense({ envelopeId: 1, amountCents: 10000, reason: 'Achat', opDate: '2026-12-19' }));
  assert.equal(op.type, 'OUT');
  assert.equal(op.envelopeBalanceCents, before - 10000);
  okData(ops.addExpense({ envelopeId: 1, amountCents: bal(1) })); // depenser tout
  assert.equal(bal(1), 0);
});

test('addExpense : solde insuffisant = INSUFFICIENT_FUNDS avec le manque, rien d\'ecrit', () => {
  const n = nOps(); const b = bal(4);
  const r = failCode(ops.addExpense({ envelopeId: 4, amountCents: b + 1500 }), 'INSUFFICIENT_FUNDS');
  assert.equal(r.details.missingCents, 1500);
  assert.equal(r.details.balanceCents, b);
  assert.equal(r.details.allowNegative, true);
  assert.equal(r.details.negativeMode, 'WARN');
  assert.equal(nOps(), n);
  failCode(ops.addExpense({ envelopeId: 7, amountCents: 1 }), 'ENVELOPE_ARCHIVED');
});

test('updateOperation : montant, date, motif ; les soldes se recalculent seuls (RM-09)', () => {
  const op = okData(ops.addIncome({ envelopeId: 2, amountCents: 1000, reason: 'avant' }));
  const base = bal(2) - 1000;
  const u = okData(ops.updateOperation(op.id, { amountCents: 4000, opDate: '2026-12-02', reason: 'apres', reference: 'R2' }));
  assert.deepEqual([u.amountCents, u.opDate, u.reason, u.reference], [4000, '2026-12-02', 'apres', 'R2']);
  assert.equal(bal(2), base + 4000);
});

test('updateOperation : changer d\'enveloppe deplace le montant', () => {
  const op = okData(ops.addIncome({ envelopeId: 2, amountCents: 700 }));
  const b2 = bal(2); const b5 = bal(5);
  const u = okData(ops.updateOperation(op.id, { envelopeId: 5 }));
  assert.equal(u.envelopeId, 5);
  assert.equal(bal(2), b2 - 700);
  assert.equal(bal(5), b5 + 700);
  failCode(ops.updateOperation(op.id, { envelopeId: 7 }), 'ENVELOPE_ARCHIVED');
  failCode(ops.updateOperation(op.id, { envelopeId: 999 }), 'NOT_FOUND');
});

test('updateOperation : erreurs, et motif vide avec null', () => {
  const op = okData(ops.addIncome({ envelopeId: 2, amountCents: 300, reason: 'x' }));
  assert.equal(okData(ops.updateOperation(op.id, { reason: null })).reason, null);
  failCode(ops.updateOperation(op.id, { amountCents: -5 }), 'VALIDATION');
  failCode(ops.updateOperation(op.id, { opDate: 'hier' }), 'VALIDATION');
  failCode(ops.updateOperation(op.id, {}), 'VALIDATION');
  failCode(ops.updateOperation(999999, { reason: 'a' }), 'NOT_FOUND');
});

test('updateOperation : un emprunt ou une permutation n\'accepte que date, motif, reference', () => {
  const loan = db.prepare("SELECT id, amount_cents FROM operations WHERE type = 'LOAN' LIMIT 1").get();
  failCode(ops.updateOperation(loan.id, { amountCents: loan.amount_cents + 1 }), 'VALIDATION');
  failCode(ops.updateOperation(loan.id, { envelopeId: 2 }), 'VALIDATION');
  assert.equal(okData(ops.updateOperation(loan.id, { reason: 'Corrige', amountCents: loan.amount_cents })).reason, 'Corrige');
});

test('deleteOperation : solde recalcule, justificatifs supprimes en cascade', () => {
  const op = okData(ops.addIncome({ envelopeId: 6, amountCents: 2500 }));
  db.prepare("INSERT INTO attachments (operation_id, original_name, stored_path) VALUES (?, 'f.pdf', 'x/f.pdf')").run(op.id);
  const withAtt = okData(ops.getOperation(op.id));
  assert.equal(withAtt.attachments.length, 1);
  assert.equal(withAtt.attachments[0].originalName, 'f.pdf');
  const b = bal(6); const total = getTotalBalance();
  const d = okData(ops.deleteOperation(op.id));
  assert.deepEqual(d, { id: op.id, deleted: true, attachmentsRemoved: 1 });
  assert.equal(bal(6), b - 2500);
  assert.equal(getTotalBalance(), total - 2500);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM attachments WHERE operation_id = ?').get(op.id).n, 0);
  failCode(ops.getOperation(op.id), 'NOT_FOUND');
  failCode(ops.deleteOperation(op.id), 'NOT_FOUND');
});

test('deleteOperation : un emprunt ou un remboursement ne se supprime pas', () => {
  const loan = db.prepare("SELECT id FROM operations WHERE type = 'LOAN' LIMIT 1").get().id;
  const rep = db.prepare("SELECT id FROM operations WHERE type = 'REPAYMENT' LIMIT 1").get().id;
  failCode(ops.deleteOperation(loan), 'VALIDATION');
  failCode(ops.deleteOperation(rep), 'VALIDATION');
});

test('getOperation : noms d\'enveloppes et identifiant invalide', () => {
  const op = db.prepare("SELECT id FROM operations WHERE type = 'IN' LIMIT 1").get().id;
  assert.ok(okData(ops.getOperation(op)).envelopeName);
  failCode(ops.getOperation('abc'), 'VALIDATION');
});
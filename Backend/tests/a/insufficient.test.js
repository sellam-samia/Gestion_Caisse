'use strict';
// Tests M4 · Solde insuffisant (Personne A).
const test = require('node:test');
const assert = require('node:assert/strict');
const { setup } = require('../helpers/testDb');
const db = setup({ seed: true });
const ins = require('../../src/services/insufficient.service');
const env = require('../../src/services/envelopes.service');
const { getTotalBalance } = require('../../src/services/core.service');

const okData = (r) => { assert.equal(r.ok, true, JSON.stringify(r)); return r.data; };
const failCode = (r, code) => { assert.equal(r.ok, false, 'devait echouer'); assert.equal(r.code, code, r.message); return r; };
const bal = (id) => okData(env.getEnvelopeBalance(id)).balanceCents;
const count = (t) => db.prepare(`SELECT COUNT(*) AS n FROM ${t}`).get().n;

test('checkSufficientFunds : manque, reglages et preteuses possibles', () => {
  const c = okData(ins.checkSufficientFunds(4, 10000)); // Jeunesse : 85,00
  assert.equal(c.sufficient, false);
  assert.equal(c.balanceCents, 8500);
  assert.equal(c.missingCents, 1500);
  assert.equal(c.allowNegative, true);
  assert.equal(c.negativeMode, 'WARN');
  const ids = c.possibleLenders.map((l) => l.envelopeId);
  assert.ok(ids.includes(1) && ids.includes(6));
  assert.equal(ids.includes(4), false, 'pas elle-meme');
  assert.equal(ids.includes(7), false, 'pas une archivee');
  assert.equal(ids.includes(3), false, 'pas un solde negatif');
  const ok = okData(ins.checkSufficientFunds(4, 5000));
  assert.deepEqual([ok.sufficient, ok.missingCents, ok.possibleLenders.length], [true, 0, 0]);
  failCode(ins.checkSufficientFunds(999, 100), 'NOT_FOUND');
  failCode(ins.checkSufficientFunds(4, 0), 'VALIDATION');
});

test('resolveWithNegative : la sortie passe, le solde devient negatif', () => {
  const r = okData(ins.resolveWithNegative({ envelopeId: 4, amountCents: 10000, reason: 'Sortie' }));
  assert.equal(r.operation.type, 'OUT');
  assert.equal(r.balanceCents, -1500);
  assert.equal(r.isNegative, true);
});

test('resolveWithNegative : refuse si allow_negative = 0, accepte si le solde suffit', () => {
  db.prepare('UPDATE app_settings SET allow_negative = 0 WHERE id = 1').run();
  const n = count('operations');
  const r = failCode(ins.resolveWithNegative({ envelopeId: 4, amountCents: 5000 }), 'INSUFFICIENT_FUNDS');
  assert.equal(r.details.allowNegative, false);
  assert.equal(count('operations'), n);
  assert.equal(okData(ins.resolveWithNegative({ envelopeId: 1, amountCents: 100 })).isNegative, false);
  db.prepare('UPDATE app_settings SET allow_negative = 1 WHERE id = 1').run();
});

test('resolveWithLoan : emprunt du manque puis sortie, solde a zero, total = - depense', () => {
  const total = getTotalBalance(); const b1 = bal(1);
  const r = okData(ins.resolveWithLoan({ envelopeId: 6, amountCents: 30000, reason: 'Gros achat' }, 1)); // 6 : 215,00 -> manque 85,00
  assert.equal(r.loan.initialCents, 8500);
  assert.equal(r.loan.origin, 'INSUFFICIENT_FUNDS');
  assert.equal(r.loan.lenderEnvelopeId, 1);
  assert.equal(r.loanOperation.type, 'LOAN');
  assert.equal(r.operation.type, 'OUT');
  assert.equal(r.balanceCents, 0);
  assert.equal(bal(1), b1 - 8500);
  assert.equal(getTotalBalance(), total - 30000);
});

test('resolveWithLoan : refus atomiques (rien d\'ecrit) et solde suffisant = pas d\'emprunt', () => {
  const nl = count('loans'); const no = count('operations');
  failCode(ins.resolveWithLoan({ envelopeId: 6, amountCents: 5000 }, 6), 'SAME_ENVELOPE');
  failCode(ins.resolveWithLoan({ envelopeId: 6, amountCents: 5000 }, 7), 'ENVELOPE_ARCHIVED');
  failCode(ins.resolveWithLoan({ envelopeId: 6, amountCents: 5000 }, 3), 'INSUFFICIENT_FUNDS'); // Travaux est negatif
  failCode(ins.resolveWithLoan({ envelopeId: 6, amountCents: 5000 }, undefined), 'VALIDATION');
  assert.equal(count('loans'), nl);
  assert.equal(count('operations'), no);
  const ok = okData(ins.resolveWithLoan({ envelopeId: 1, amountCents: 100 }, 2));
  assert.equal(ok.loan, null);
  assert.equal(count('loans'), nl);
});

test('resolveWithSplit : plusieurs sorties liees par split_group', () => {
  const total = getTotalBalance(); const b1 = bal(1); const b2 = bal(2);
  const r = okData(ins.resolveWithSplit({ envelopeId: 4, amountCents: 10000, reason: 'Repas', opDate: '2026-12-19' }, [
    { envelopeId: 1, amountCents: 6000 }, { envelopeId: 2, amountCents: 4000 },
  ]));
  assert.equal(r.operations.length, 2);
  assert.ok(r.splitGroup.startsWith('SPLIT-'));
  assert.ok(r.operations.every((o) => o.type === 'OUT' && o.splitGroup === r.splitGroup && o.reason === 'Repas'));
  assert.equal(bal(1), b1 - 6000);
  assert.equal(bal(2), b2 - 4000);
  assert.equal(getTotalBalance(), total - 10000);
});

test('resolveWithSplit : refus (somme, doublon, une part, solde, archivee) sans rien ecrire', () => {
  const no = count('operations');
  const e = { envelopeId: 4, amountCents: 10000 };
  failCode(ins.resolveWithSplit(e, [{ envelopeId: 1, amountCents: 6000 }, { envelopeId: 2, amountCents: 3000 }]), 'VALIDATION');
  failCode(ins.resolveWithSplit(e, [{ envelopeId: 1, amountCents: 5000 }, { envelopeId: 1, amountCents: 5000 }]), 'VALIDATION');
  failCode(ins.resolveWithSplit(e, [{ envelopeId: 1, amountCents: 10000 }]), 'VALIDATION');
  failCode(ins.resolveWithSplit(e, 'x'), 'VALIDATION');
  failCode(ins.resolveWithSplit(e, [{ envelopeId: 1, amountCents: 9000 }, { envelopeId: 3, amountCents: 1000 }]), 'INSUFFICIENT_FUNDS');
  failCode(ins.resolveWithSplit(e, [{ envelopeId: 1, amountCents: 9000 }, { envelopeId: 7, amountCents: 1000 }]), 'ENVELOPE_ARCHIVED');
  assert.equal(count('operations'), no);
});
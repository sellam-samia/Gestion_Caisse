'use strict';
// Tests M3 · Permutations et emprunts (Personne A).
const test = require('node:test');
const assert = require('node:assert/strict');
const { setup } = require('../helpers/testDb');
const db = setup({ seed: true });
const loans = require('../../src/services/loans.service');
const env = require('../../src/services/envelopes.service');
const { getTotalBalance } = require('../../src/services/core.service');

const okData = (r) => { assert.equal(r.ok, true, JSON.stringify(r)); return r.data; };
const failCode = (r, code) => { assert.equal(r.ok, false, 'devait echouer'); assert.equal(r.code, code, r.message); return r; };
const bal = (id) => okData(env.getEnvelopeBalance(id)).balanceCents;
let loanId; // emprunt cree par le test createLoan, repris par les tests suivants
const nLoans = () => db.prepare('SELECT COUNT(*) AS n FROM loans').get().n;
const nOps = () => db.prepare('SELECT COUNT(*) AS n FROM operations').get().n;

test('listActiveLoans : ACTIVE et PARTIAL avec le restant', () => {
  const l = okData(loans.listActiveLoans());
  assert.deepEqual(l.map((x) => [x.id, x.status, x.remainingCents]).sort(), [[1, 'ACTIVE', 30000], [2, 'PARTIAL', 10000]]);
  const one = l.find((x) => x.id === 2);
  assert.equal(one.lenderName, 'Salaires imam');
  assert.equal(one.borrowerName, 'Activités jeunesse');
  assert.equal(one.repaidCents, 5000);
});

test('listLoanHistory et getLoan : emprunts rembourses avec leurs remboursements', () => {
  const h = okData(loans.listLoanHistory());
  assert.deepEqual(h.map((x) => x.id).sort(), [3, 4]);
  assert.equal(h[0].repayments.length, 1);
  assert.equal(h[0].repayments[0].amountCents, h[0].initialCents);
  const g = okData(loans.getLoan(2));
  assert.equal(g.loanDate, '2026-12-10');
  assert.equal(g.repayments.length, 1);
  assert.equal(g.repayments[0].amountCents, 5000);
  failCode(loans.getLoan(999), 'NOT_FOUND');
});

test('createLoan : emprunt + operation LOAN, total du coffre inchange (RM-03, RM-04)', () => {
  const total = getTotalBalance(); const l1 = bal(1); const b6 = bal(6);
  const r = okData(loans.createLoan({ lenderEnvelopeId: 1, borrowerEnvelopeId: 6, amountCents: 20000, opDate: '2026-12-19' }));
  assert.equal(r.loan.status, 'ACTIVE');
  assert.equal(r.loan.remainingCents, 20000);
  assert.equal(r.loan.origin, 'MANUAL');
  assert.equal(r.operation.type, 'LOAN');
  assert.equal(r.operation.loanId, r.loan.id);
  assert.equal(bal(1), l1 - 20000);
  assert.equal(bal(6), b6 + 20000);
  assert.equal(getTotalBalance(), total);
  loanId = r.loan.id;
});

test('createLoan : refus et rien d\'ecrit', () => {
  const nl = nLoans(); const no = nOps();
  failCode(loans.createLoan({ lenderEnvelopeId: 1, borrowerEnvelopeId: 1, amountCents: 100 }), 'SAME_ENVELOPE');
  failCode(loans.createLoan({ lenderEnvelopeId: 1, borrowerEnvelopeId: 7, amountCents: 100 }), 'ENVELOPE_ARCHIVED');
  failCode(loans.createLoan({ lenderEnvelopeId: 7, borrowerEnvelopeId: 1, amountCents: 100 }), 'ENVELOPE_ARCHIVED');
  failCode(loans.createLoan({ lenderEnvelopeId: 999, borrowerEnvelopeId: 1, amountCents: 100 }), 'NOT_FOUND');
  failCode(loans.createLoan({ lenderEnvelopeId: 1, borrowerEnvelopeId: 6, amountCents: 0 }), 'VALIDATION');
  const r = failCode(loans.createLoan({ lenderEnvelopeId: 4, borrowerEnvelopeId: 6, amountCents: 99999 }), 'INSUFFICIENT_FUNDS');
  assert.ok(r.details.missingCents > 0);
  assert.equal(nLoans(), nl);
  assert.equal(nOps(), no);
});

test('createTransfer : permutation sans dette (RM-05), total inchange', () => {
  const total = getTotalBalance(); const nl = nLoans(); const b5 = bal(5); const b2 = bal(2);
  const r = okData(loans.createTransfer({ fromEnvelopeId: 5, toEnvelopeId: 2, amountCents: 1000, reason: 'Reequilibrage' }));
  assert.equal(r.operation.type, 'TRANSFER');
  assert.equal(r.operation.loanId, null);
  assert.equal(r.fromBalanceCents, b5 - 1000);
  assert.equal(r.toBalanceCents, b2 + 1000);
  assert.equal(nLoans(), nl, 'aucune ligne loans');
  assert.equal(getTotalBalance(), total);
  failCode(loans.createTransfer({ fromEnvelopeId: 2, toEnvelopeId: 2, amountCents: 100 }), 'SAME_ENVELOPE');
  failCode(loans.createTransfer({ fromEnvelopeId: 4, toEnvelopeId: 2, amountCents: 99999 }), 'INSUFFICIENT_FUNDS');
  failCode(loans.createTransfer({ fromEnvelopeId: 2, toEnvelopeId: 7, amountCents: 100 }), 'ENVELOPE_ARCHIVED');
});

test('repayLoan : partiel puis total, statut et dates mis a jour (RM-06)', () => {
  const id = loanId; const total = getTotalBalance();
  const b1 = bal(1); const b6 = bal(6);
  const p = okData(loans.repayLoan(id, 5000));
  assert.equal(p.loan.status, 'PARTIAL');
  assert.equal(p.loan.repaidCents, 5000);
  assert.equal(p.loan.remainingCents, 15000);
  assert.equal(p.operation.type, 'REPAYMENT');
  assert.equal(bal(6), b6 - 5000);
  assert.equal(bal(1), b1 + 5000);
  const f = okData(loans.repayLoan(id, 15000));
  assert.equal(f.loan.status, 'REPAID');
  assert.equal(f.loan.remainingCents, 0);
  assert.ok(f.loan.closedAt);
  assert.equal(getTotalBalance(), total);
  assert.ok(okData(loans.listLoanHistory()).some((x) => x.id === id && x.repayments.length === 2));
  assert.equal(okData(loans.listActiveLoans()).some((x) => x.id === id), false);
});

test('repayLoan : refus (trop eleve, deja rembourse, inconnu, montant, solde)', () => {
  const r = failCode(loans.repayLoan(2, 999999), 'AMOUNT_EXCEEDS_REMAINING');
  assert.equal(r.details.remainingCents, 10000);
  failCode(loans.repayLoan(loanId, 1), 'AMOUNT_EXCEEDS_REMAINING');
  failCode(loans.repayLoan(999, 100), 'NOT_FOUND');
  failCode(loans.repayLoan(2, 0), 'VALIDATION');
  // l'emprunteuse (Jeunesse, 85,00) ne peut pas rembourser plus que son solde
  failCode(loans.repayLoan(2, 10000), 'INSUFFICIENT_FUNDS');
  assert.equal(okData(loans.getLoan(2)).repaidCents, 5000, 'inchange');
});

test('cancelLoan : annule une dette sans remboursement ni mouvement d\'argent', () => {
  const total = getTotalBalance();
  const nl = nLoans();
  const no = nOps();
  const created = okData(loans.createLoan({
    lenderEnvelopeId: 1,
    borrowerEnvelopeId: 6,
    amountCents: 3000,
    opDate: '2026-12-26',
  }));
  const cancelled = okData(loans.cancelLoan(created.loan.id, 'Budget cible de la preteuse deja depasse'));

  assert.equal(cancelled.loan.status, 'CANCELLED');
  assert.equal(cancelled.loan.cancellationReason, 'Budget cible de la preteuse deja depasse');
  assert.equal(getTotalBalance(), total);
  assert.equal(nLoans(), nl + 1);
  assert.equal(nOps(), no + 1, 'une dette est creee sans operation de remboursement');
  assert.equal(okData(loans.listActiveLoans()).some((loan) => loan.id === created.loan.id), false);
});
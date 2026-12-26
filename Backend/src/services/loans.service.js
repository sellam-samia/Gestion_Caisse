'use strict';
// M3 · Permutations et emprunts
// PROPRIETAIRE : Personne A — seul(e) a modifier ce fichier.
// Tables ECRITES : loans, operations
// Tables LUES    : envelopes
// Contrat : chaque fonction renvoie { ok: true, data } ou { ok: false, code, message } (voir utils/result.js).
// Montants en centimes (entiers), dates AAAA-MM-JJ. Erreur metier : throw new AppError(ERR.xxx, 'message') dans run()/runTx().
const { ERR, AppError, run, runTx } = require('../utils/result');
const { positiveCents, isoDate, nowIso, today } = require('../utils/validate');
const L = require('../utils/ledger');

/** Verifie preteuse / emprunteuse : existent, actives, differentes. */
function pickPair(db, firstId, secondId, firstLabel, secondLabel) {
  const first = L.getActiveEnvelope(db, firstId, firstLabel);
  const second = L.getActiveEnvelope(db, secondId, secondLabel);
  if (first.id === second.id) throw new AppError(ERR.SAME_ENVELOPE, 'Les deux enveloppes doivent etre differentes');
  return [first, second];
}

/** US-22 — lenderEnvelopeId, borrowerEnvelopeId, amountCents, opDate -> emprunt + operation LOAN (une transaction, RM-04) */
function createLoan(input) {
  return runTx((db) => {
    const src = L.obj(input);
    const [lender, borrower] = pickPair(db, src.lenderEnvelopeId, src.borrowerEnvelopeId, 'Enveloppe preteuse', 'Enveloppe emprunteuse');
    const o = L.parseOpInput(src);
    L.assertFunds(db, lender, o.amountCents); // la preteuse doit avoir l'argent
    const { loanId, operationId } = L.createLoanRows(db, {
      lender, borrower, amountCents: o.amountCents, opDate: o.opDate, reason: o.reason,
    });
    return { loan: L.loadLoan(db, loanId), operation: L.loadOperation(db, operationId) };
  });
}

/** US-23 — fromEnvelopeId, toEnvelopeId, amountCents -> operation TRANSFER, sans dette (RM-05) */
function createTransfer(input) {
  return runTx((db) => {
    const src = L.obj(input);
    const [from, to] = pickPair(db, src.fromEnvelopeId, src.toEnvelopeId, 'Enveloppe source', 'Enveloppe destination');
    const o = L.parseOpInput(src);
    L.assertFunds(db, from, o.amountCents);
    const id = L.insertOperation(db, {
      type: 'TRANSFER',
      opDate: o.opDate,
      amountCents: o.amountCents,
      fromEnvelopeId: from.id,
      toEnvelopeId: to.id,
      reason: o.reason || `Transfert ${from.name} -> ${to.name}`,
      reference: o.reference,
    });
    return {
      operation: L.loadOperation(db, id),
      fromBalanceCents: L.balanceOf(db, from.id),
      toBalanceCents: L.balanceOf(db, to.id),
    };
  });
}

/** US-24 — -> emprunts ACTIVE et PARTIAL avec restant */
function listActiveLoans() {
  return run((db) => db.prepare(
    `${L.SELECT_LOAN} WHERE l.status IN ('ACTIVE','PARTIAL') AND l.cancellation_reason IS NULL ORDER BY l.created_at DESC, l.id DESC`,
  ).all().map(L.toLoan));
}

/** Annule une dette sans creer une operation ni modifier les soldes. */
function cancelLoan(loanId, reason) {
  return runTx((db) => {
    const loan = db.prepare('SELECT * FROM loans WHERE id = ?').get(L.checkId(loanId, 'Emprunt'));
    if (!loan) throw new AppError(ERR.NOT_FOUND, `Emprunt ${loanId} introuvable`);
    if (loan.status === 'REPAID' || loan.cancellation_reason) {
      throw new AppError(ERR.AMOUNT_EXCEEDS_REMAINING, 'Cette dette ne peut plus etre annulee');
    }
    const src = L.obj({ reason });
    const cancellationReason = L.optText(src.reason, 'Le motif', 300) || 'Dette annulee sur recommandation';
    db.prepare(
      'UPDATE loans SET status = ?, closed_at = ?, cancellation_reason = ? WHERE id = ?',
    ).run('REPAID', nowIso(), cancellationReason, loan.id);
    return { loan: L.loadLoan(db, loan.id) };
  });
}

/** US-25 — montant <= restant -> operation REPAYMENT, statut mis a jour (RM-06). opts facultatif : { opDate, reason } */
function repayLoan(loanId, amountCents, opts = {}) {
  return runTx((db) => {
    const loan = db.prepare('SELECT * FROM loans WHERE id = ?').get(L.checkId(loanId, 'Emprunt'));
    if (!loan) throw new AppError(ERR.NOT_FOUND, `Emprunt ${loanId} introuvable`);
    const amount = positiveCents(amountCents, 'Le montant');
    const remaining = loan.initial_cents - loan.repaid_cents;
    if (amount > remaining) {
      throw new AppError(
        ERR.AMOUNT_EXCEEDS_REMAINING,
        loan.status === 'REPAID' ? 'Cet emprunt est deja rembourse' : `Le montant depasse le restant du (${L.money(remaining)})`,
        { remainingCents: remaining },
      );
    }
    const lender = L.getActiveEnvelope(db, loan.lender_envelope_id, 'Enveloppe preteuse');
    const borrower = L.getActiveEnvelope(db, loan.borrower_envelope_id, 'Enveloppe emprunteuse');
    L.assertFunds(db, borrower, amount); // l'emprunteuse rembourse avec son propre solde

    const repaid = loan.repaid_cents + amount;
    const done = repaid === loan.initial_cents;
    const o = L.obj(opts);
    const opId = L.insertOperation(db, {
      type: 'REPAYMENT',
      opDate: L.isEmpty(o.opDate) ? today() : isoDate(o.opDate, 'La date'),
      amountCents: amount,
      fromEnvelopeId: borrower.id,
      toEnvelopeId: lender.id,
      loanId: loan.id,
      reason: L.optText(o.reason, 'Le motif', 300) || (done ? 'Remboursement complet' : 'Remboursement partiel'),
    });
    db.prepare('UPDATE loans SET repaid_cents = ?, status = ?, closed_at = ? WHERE id = ?')
      .run(repaid, done ? 'REPAID' : 'PARTIAL', done ? nowIso() : null, loan.id);
    return { loan: L.loadLoan(db, loan.id), operation: L.loadOperation(db, opId) };
  });
}

/** US-26 — -> emprunts rembourses avec leurs remboursements */
function listLoanHistory() {
  return run((db) => db.prepare(
    `${L.SELECT_LOAN} WHERE l.status = 'REPAID' OR l.cancellation_reason IS NOT NULL ORDER BY l.closed_at DESC, l.id DESC`,
  ).all().map((r) => ({ ...L.toLoan(r), repayments: L.loadRepayments(db, r.id) })));
}

/** US-24, 26 — id -> emprunt et liste des remboursements */
function getLoan(id) {
  return run((db) => ({ ...L.loadLoan(db, id), repayments: L.loadRepayments(db, id) }));
}

module.exports = {
  createLoan,
  createTransfer,
  listActiveLoans,
  repayLoan,
  cancelLoan,
  listLoanHistory,
  getLoan,
};
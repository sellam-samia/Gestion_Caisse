'use strict';
// M3 · Permutations et emprunts
// PROPRIETAIRE : Personne A — seul(e) a modifier ce fichier.
// Tables ECRITES : loans, operations
// Tables LUES    : envelopes
// Contrat : chaque fonction renvoie { ok: true, data } ou { ok: false, code, message } (voir utils/result.js).
// Montants en centimes (entiers), dates AAAA-MM-JJ. Erreur metier : throw new AppError(ERR.xxx, 'message') dans run()/runTx().
const { getDb } = require('../config/database');
const { ERR, AppError, ok, fail, notImplemented, run, runTx } = require('../utils/result');
const core = require('./core.service'); // getSettings, getTotalBalance, resolvePeriod

/** US-22 — lenderEnvelopeId, borrowerEnvelopeId, amountCents, opDate -> emprunt + operation LOAN (une transaction, RM-04) */
function createLoan(input) {
  return notImplemented('M3.createLoan');
}

/** US-23 — fromEnvelopeId, toEnvelopeId, amountCents -> operation TRANSFER, sans dette (RM-05) */
function createTransfer(input) {
  return notImplemented('M3.createTransfer');
}

/** US-24 — -> emprunts ACTIVE et PARTIAL avec restant */
function listActiveLoans() {
  return notImplemented('M3.listActiveLoans');
}

/** US-25 — montant <= restant -> operation REPAYMENT, statut mis a jour (RM-06) */
function repayLoan(loanId, amountCents) {
  return notImplemented('M3.repayLoan');
}

/** US-26 — -> emprunts rembourses avec leurs remboursements */
function listLoanHistory() {
  return notImplemented('M3.listLoanHistory');
}

/** US-24, 26 — id -> emprunt et liste des remboursements */
function getLoan(id) {
  return notImplemented('M3.getLoan');
}

module.exports = {
  createLoan,
  createTransfer,
  listActiveLoans,
  repayLoan,
  listLoanHistory,
  getLoan,
};

'use strict';
// M4 · Solde insuffisant et decouvert
// PROPRIETAIRE : Personne A — seul(e) a modifier ce fichier.
// Tables ECRITES : operations, loans
// Tables LUES    : envelopes, app_settings (via getSettings)
// Contrat : chaque fonction renvoie { ok: true, data } ou { ok: false, code, message } (voir utils/result.js).
// Montants en centimes (entiers), dates AAAA-MM-JJ. Erreur metier : throw new AppError(ERR.xxx, 'message') dans run()/runTx().
const { getDb } = require('../config/database');
const { ERR, AppError, ok, fail, notImplemented, run, runTx } = require('../utils/result');
const core = require('./core.service'); // getSettings, getTotalBalance, resolvePeriod

/** US-21 — -> { ok, missing_cents } */
function checkSufficientFunds(envelopeId, amountCents) {
  return notImplemented('M4.checkSufficientFunds');
}

/** US-19, 21 — enregistre la sortie, solde negatif si allow_negative (RM-07) */
function resolveWithNegative(expenseInput) {
  return notImplemented('M4.resolveWithNegative');
}

/** US-21 — cree un emprunt du manque puis la sortie, en une transaction */
function resolveWithLoan(expenseInput, lenderEnvelopeId) {
  return notImplemented('M4.resolveWithLoan');
}

/** US-21 — parts = [{ envelopeId, amountCents }], plusieurs sorties liees par split_group, somme des parts = montant */
function resolveWithSplit(expenseInput, parts) {
  return notImplemented('M4.resolveWithSplit');
}

module.exports = {
  checkSufficientFunds,
  resolveWithNegative,
  resolveWithLoan,
  resolveWithSplit,
};

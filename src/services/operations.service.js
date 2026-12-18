'use strict';
// M2 · Operations
// PROPRIETAIRE : Personne A — seul(e) a modifier ce fichier.
// Tables ECRITES : operations
// Tables LUES    : envelopes, attachments
// Contrat : chaque fonction renvoie { ok: true, data } ou { ok: false, code, message } (voir utils/result.js).
// Montants en centimes (entiers), dates AAAA-MM-JJ. Erreur metier : throw new AppError(ERR.xxx, 'message') dans run()/runTx().
const { getDb } = require('../config/database');
const { ERR, AppError, ok, fail, notImplemented, run, runTx } = require('../utils/result');
const core = require('./core.service'); // getSettings, getTotalBalance, resolvePeriod

/** US-13 — envelopeId, amountCents > 0, opDate, reason, reference -> operation */
function addIncome(input) {
  return notImplemented('M2.addIncome');
}

/** US-14, 21 — memes champs -> operation, ou erreur INSUFFICIENT_FUNDS avec le manque */
function addExpense(input) {
  return notImplemented('M2.addExpense');
}

/** US-17 — montant, date, enveloppe, motif, reference -> operation */
function updateOperation(id, patch) {
  return notImplemented('M2.updateOperation');
}

/** US-18 — id -> ok ; les lignes attachments partent en cascade, B nettoie les fichiers (purgeOrphanAttachmentFiles) */
function deleteOperation(id) {
  return notImplemented('M2.deleteOperation');
}

/** US-17 — id -> operation avec ses lignes de justificatifs (lecture SQL) */
function getOperation(id) {
  return notImplemented('M2.getOperation');
}

module.exports = {
  addIncome,
  addExpense,
  updateOperation,
  deleteOperation,
  getOperation,
};

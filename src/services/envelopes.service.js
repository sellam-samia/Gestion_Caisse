'use strict';
// M1 · Enveloppes
// PROPRIETAIRE : Personne A — seul(e) a modifier ce fichier.
// Tables ECRITES : envelopes
// Tables LUES    : operations, loans, v_envelope_balances
// Contrat : chaque fonction renvoie { ok: true, data } ou { ok: false, code, message } (voir utils/result.js).
// Montants en centimes (entiers), dates AAAA-MM-JJ. Erreur metier : throw new AppError(ERR.xxx, 'message') dans run()/runTx().
const { getDb } = require('../config/database');
const { ERR, AppError, ok, fail, notImplemented, run, runTx } = require('../utils/result');
const core = require('./core.service'); // getSettings, getTotalBalance, resolvePeriod

/** US-07 — nom, description, targetCents, initialCents, color, icon, alertThresholdCents -> enveloppe */
function createEnvelope(input) {
  return notImplemented('M1.createEnvelope');
}

/** US-08 — champs modifiables -> enveloppe ; initialCents refuse s'il existe des operations */
function updateEnvelope(id, patch) {
  return notImplemented('M1.updateEnvelope');
}

/** US-09 — id -> enveloppe archivee (historique et solde conserves) */
function archiveEnvelope(id) {
  return notImplemented('M1.archiveEnvelope');
}

/** US-10 — id -> enveloppe active */
function unarchiveEnvelope(id) {
  return notImplemented('M1.unarchiveEnvelope');
}

/** US-05, 10, 20 — filtre -> liste avec solde, totaux, emprunts en cours, drapeau seuil bas */
function listEnvelopes({ archived }) {
  return notImplemented('M1.listEnvelopes');
}

/** US-11 — id -> solde initial, total entrees, total sorties, solde actuel, emprunts et prets actifs */
function getEnvelopeDetail(id) {
  return notImplemented('M1.getEnvelopeDetail');
}

/** US-03, 05 — id -> solde en centimes */
function getEnvelopeBalance(id) {
  return notImplemented('M1.getEnvelopeBalance');
}

/** US-03 — -> soldes de toutes les enveloppes */
function getAllBalances() {
  return notImplemented('M1.getAllBalances');
}

module.exports = {
  createEnvelope,
  updateEnvelope,
  archiveEnvelope,
  unarchiveEnvelope,
  listEnvelopes,
  getEnvelopeDetail,
  getEnvelopeBalance,
  getAllBalances,
};

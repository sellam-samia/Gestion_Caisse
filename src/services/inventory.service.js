'use strict';
// M9 · Inventaire du coffre
// PROPRIETAIRE : Personne B — seul(e) a modifier ce fichier.
// Tables ECRITES : cash_counts
// Tables LUES    : getTotalBalance (core)
// Contrat : chaque fonction renvoie { ok: true, data } ou { ok: false, code, message } (voir utils/result.js).
// Montants en centimes (entiers), dates AAAA-MM-JJ. Erreur metier : throw new AppError(ERR.xxx, 'message') dans run()/runTx().
const { getDb } = require('../config/database');
const { ERR, AppError, ok, fail, notImplemented, run, runTx } = require('../utils/result');
const core = require('./core.service'); // getSettings, getTotalBalance, resolvePeriod

/** US-30 — -> theorique (getTotalBalance), ecart, verdict nul / excedent / manquant */
function previewCashGap(physicalCents) {
  return notImplemented('M9.previewCashGap');
}

/** US-30 — fige theorique et ecart dans cash_counts (RM-10) */
function createCashCount(physicalCents, comment) {
  return notImplemented('M9.createCashCount');
}

/** US-32 — -> historique */
function listCashCounts() {
  return notImplemented('M9.listCashCounts');
}

module.exports = {
  previewCashGap,
  createCashCount,
  listCashCounts,
};

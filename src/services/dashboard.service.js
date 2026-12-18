'use strict';
// M5 · Tableau de bord et periodes
// PROPRIETAIRE : Personne A — seul(e) a modifier ce fichier.
// Tables ECRITES : (aucune : lecture seule)
// Tables LUES    : envelopes, operations, v_envelope_balances
// Contrat : chaque fonction renvoie { ok: true, data } ou { ok: false, code, message } (voir utils/result.js).
// Montants en centimes (entiers), dates AAAA-MM-JJ. Erreur metier : throw new AppError(ERR.xxx, 'message') dans run()/runTx().
const { getDb } = require('../config/database');
const { ERR, AppError, ok, fail, notImplemented, run, runTx } = require('../utils/result');
const core = require('./core.service'); // getSettings, getTotalBalance, resolvePeriod

/** US-03 a 06 — period = { start, end } (resolvePeriod) -> solde total, totaux entrees/sorties, cartes enveloppes */
function getDashboard(period) {
  return notImplemented('M5.getDashboard');
}

/** US-04 — -> entrees et sorties de la periode (hors mouvements entre enveloppes) */
function getPeriodTotals(period) {
  return notImplemented('M5.getPeriodTotals');
}

/** US-20 — -> enveloppes sous leur seuil, si alerts_enabled */
function getLowBalanceAlerts() {
  return notImplemented('M5.getLowBalanceAlerts');
}

module.exports = {
  getDashboard,
  getPeriodTotals,
  getLowBalanceAlerts,
};

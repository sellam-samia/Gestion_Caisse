'use strict';
// M7 · Journal general
// PROPRIETAIRE : Personne B — seul(e) a modifier ce fichier.
// Tables ECRITES : (aucune : lecture seule)
// Tables LUES    : operations, envelopes
// Contrat : chaque fonction renvoie { ok: true, data } ou { ok: false, code, message } (voir utils/result.js).
// Montants en centimes (entiers), dates AAAA-MM-JJ. Erreur metier : throw new AppError(ERR.xxx, 'message') dans run()/runTx().
const { getDb } = require('../config/database');
const { ERR, AppError, ok, fail, notImplemented, run, runTx } = require('../utils/result');
const core = require('./core.service'); // getSettings, getTotalBalance, resolvePeriod

/** US-27, 28, 29 — periode, enveloppe, type, texte -> lignes triees par date decroissante */
function listOperations(filters, page) {
  return notImplemented('M7.listOperations');
}

/** US-28 — memes filtres -> total entrees, total sorties, nombre */
function getJournalTotals(filters) {
  return notImplemented('M7.getJournalTotals');
}

/** US-28 — -> enveloppes et types disponibles pour les listes */
function getFilterOptions() {
  return notImplemented('M7.getFilterOptions');
}

module.exports = {
  listOperations,
  getJournalTotals,
  getFilterOptions,
};

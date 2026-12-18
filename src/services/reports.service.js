'use strict';
// M10 · Rapports et exports
// PROPRIETAIRE : Personne B — seul(e) a modifier ce fichier.
// Tables ECRITES : (aucune : lecture seule)
// Tables LUES    : requetes SQL de lecture propres a B
// Contrat : chaque fonction renvoie { ok: true, data } ou { ok: false, code, message } (voir utils/result.js).
// Montants en centimes (entiers), dates AAAA-MM-JJ. Erreur metier : throw new AppError(ERR.xxx, 'message') dans run()/runTx().
const { getDb } = require('../config/database');
const { ERR, AppError, ok, fail, notImplemented, run, runTx } = require('../utils/result');
const core = require('./core.service'); // getSettings, getTotalBalance, resolvePeriod

/** US-39 — -> fichier PDF : identite, logo, solde global, totaux */
function generateGlobalPdf(period) {
  return notImplemented('M10.generateGlobalPdf');
}

/** US-40 — -> PDF : solde initial, entrees, sorties, solde, historique */
function generateEnvelopePdf(envelopeId, period) {
  return notImplemented('M10.generateEnvelopePdf');
}

/** US-41 — -> PDF : actifs, initiaux, remboursements, restants */
function generateLoansPdf(includeHistory) {
  return notImplemented('M10.generateLoansPdf');
}

/** US-42 — operations, enveloppes, emprunts, verifications -> .xlsx */
function exportXlsx(datasets, period) {
  return notImplemented('M10.exportXlsx');
}

/** US-42 — memes jeux -> .csv */
function exportCsv(datasets, period) {
  return notImplemented('M10.exportCsv');
}

/** US-39 — envoie un PDF genere a l'imprimante */
function printDocument(filePath) {
  return notImplemented('M10.printDocument');
}

module.exports = {
  generateGlobalPdf,
  generateEnvelopePdf,
  generateLoansPdf,
  exportXlsx,
  exportCsv,
  printDocument,
};

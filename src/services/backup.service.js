'use strict';
// M11 · Sauvegarde et restauration
// PROPRIETAIRE : Personne B — seul(e) a modifier ce fichier.
// Tables ECRITES : backup_log
// Tables LUES    : (la base entiere, via db.backup())
// Contrat : chaque fonction renvoie { ok: true, data } ou { ok: false, code, message } (voir utils/result.js).
// Montants en centimes (entiers), dates AAAA-MM-JJ. Erreur metier : throw new AppError(ERR.xxx, 'message') dans run()/runTx().
const { getDb } = require('../config/database');
const { ERR, AppError, ok, fail, notImplemented, run, runTx } = require('../utils/result');
const core = require('./core.service'); // getSettings, getTotalBalance, resolvePeriod

/** US-43 — copie coherente de la base et des justificatifs -> fichier + ligne backup_log (utiliser db.backup(), la base est en WAL) */
function backupManual(destDir) {
  return notImplemented('M11.backupManual');
}

/** US-44 — meme copie vers auto_backup_dir, erreurs capturees et remontees */
function backupOnClose() {
  return notImplemented('M11.backupOnClose');
}

/** US-43 — -> derniere ligne backup_log en succes */
function getLastBackup() {
  return notImplemented('M11.getLastBackup');
}

/** US-45 — verifie le format et PRAGMA integrity_check -> resume (enveloppes, operations) */
function validateBackupFile(path) {
  return notImplemented('M11.validateBackupFile');
}

/** US-45 — exige confirmed = true ; sauvegarde l'etat actuel, closeDb(), remplace, rouvre via initDatabase() */
function restoreBackup(path, confirmed) {
  return notImplemented('M11.restoreBackup');
}

/** US-43, 44 — -> historique des sauvegardes */
function listBackupLog() {
  return notImplemented('M11.listBackupLog');
}

module.exports = {
  backupManual,
  backupOnClose,
  getLastBackup,
  validateBackupFile,
  restoreBackup,
  listBackupLog,
};

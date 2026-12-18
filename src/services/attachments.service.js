'use strict';
// M8 · Justificatifs
// PROPRIETAIRE : Personne B — seul(e) a modifier ce fichier.
// Tables ECRITES : attachments
// Tables LUES    : operations (existence, lecture SQL)
// Contrat : chaque fonction renvoie { ok: true, data } ou { ok: false, code, message } (voir utils/result.js).
// Montants en centimes (entiers), dates AAAA-MM-JJ. Erreur metier : throw new AppError(ERR.xxx, 'message') dans run()/runTx().
const { getDb } = require('../config/database');
const { ERR, AppError, ok, fail, notImplemented, run, runTx } = require('../utils/result');
const core = require('./core.service'); // getSettings, getTotalBalance, resolvePeriod

/** US-15 — verifie que l'operation existe (SELECT), copie le fichier dans ATTACHMENTS_DIR, insere la ligne */
function attachFile(operationId, sourcePath) {
  return notImplemented('M8.attachFile');
}

/** US-15 — -> liste */
function listAttachments(operationId) {
  return notImplemented('M8.listAttachments');
}

/** US-15 — -> chemin pour ouverture / telechargement */
function openAttachment(id) {
  return notImplemented('M8.openAttachment');
}

/** US-15 — supprime la ligne et le fichier */
function removeAttachment(id) {
  return notImplemented('M8.removeAttachment');
}

/** US-18 — supprime les fichiers sans ligne attachments ; au demarrage et apres chaque sauvegarde */
function purgeOrphanAttachmentFiles() {
  return notImplemented('M8.purgeOrphanAttachmentFiles');
}

module.exports = {
  attachFile,
  listAttachments,
  openAttachment,
  removeAttachment,
  purgeOrphanAttachmentFiles,
};

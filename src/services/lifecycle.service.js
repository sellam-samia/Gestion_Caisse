'use strict';
// M12 · Installation et cycle de vie
// PROPRIETAIRE : Personne B — seul(e) a modifier ce fichier.
// Tables ECRITES : (aucune)
// Tables LUES    : (aucune)
// Contrat : chaque fonction renvoie { ok: true, data } ou { ok: false, code, message } (voir utils/result.js).
// Montants en centimes (entiers), dates AAAA-MM-JJ. Erreur metier : throw new AppError(ERR.xxx, 'message') dans run()/runTx().
const { getDb } = require('../config/database');
const { ERR, AppError, ok, fail, notImplemented, run, runTx } = require('../utils/result');
const core = require('./core.service'); // getSettings, getTotalBalance, resolvePeriod

/** US-46, 47 — cree ATTACHMENTS_DIR et BACKUPS_DIR au premier lancement */
function initAppDataDir() {
  return notImplemented('M12.initAppDataDir');
}

/** US-02, 46 — appele par server.js APRES initDatabase() : initAppDataDir, purgeOrphanAttachmentFiles. NE PAS rouvrir la base. */
function onAppStart() {
  return notImplemented('M12.onAppStart');
}

/** US-44 — appele par server.js a l'arret : backupOnClose(). La base est fermee ensuite par server.js. */
function onAppClose() {
  return notImplemented('M12.onAppClose');
}

module.exports = {
  initAppDataDir,
  onAppStart,
  onAppClose,
};

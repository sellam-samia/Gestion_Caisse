'use strict';
// M12 · Installation et cycle de vie
// PROPRIETAIRE : Personne B — seul(e) a modifier ce fichier.
// Tables ECRITES : (aucune)
// Tables LUES    : app_settings (via core.getSettings)
// Contrat : chaque fonction renvoie { ok: true, data } ou { ok: false, code, message } (voir utils/result.js).
const fs = require('fs');
const { ok, run } = require('../utils/result');
const core = require('./core.service'); // getSettings, getTotalBalance, resolvePeriod
const { purgeOrphanAttachmentFiles } = require('./attachments.service');
const { backupOnClose } = require('./backup.service');
const paths = require('../b-lib/paths');

/** US-46, 47 — cree les dossiers de donnees (justificatifs, sauvegardes, logo, exports) au premier lancement */
function initAppDataDir() {
  return run(() => {
    const dirs = [paths.DATA_DIR, paths.ATTACHMENTS_DIR, paths.BACKUPS_DIR, paths.LOGO_DIR, paths.EXPORTS_DIR];
    dirs.forEach((d) => fs.mkdirSync(d, { recursive: true }));
    return { data_dir: paths.DATA_DIR, folders: dirs };
  });
}

/** US-02, 46 — appele par server.js APRES initDatabase() : dossiers, nettoyage des fichiers orphelins. NE rouvre PAS la base. */
function onAppStart() {
  const init = initAppDataDir();
  if (!init.ok) return init;
  const purged = purgeOrphanAttachmentFiles();
  return run(() => ({
    pin_required: core.getSettings().pin_enabled === 1,
    orphan_files_deleted: purged.ok ? purged.data.deleted : 0,
    data_dir: paths.DATA_DIR,
  }));
}

/** US-44 — appele par server.js a l'arret : sauvegarde automatique. La base est fermee ensuite par server.js. */
function onAppClose() {
  const r = backupOnClose();
  return r.ok === false ? r : ok({ backup: r.data });
}

module.exports = { initAppDataDir, onAppStart, onAppClose };

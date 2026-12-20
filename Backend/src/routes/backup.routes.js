'use strict';
// M11 · Sauvegarde et restauration — PROPRIETAIRE : Personne B
// Monte automatiquement sur /api/backup (voir routes/index.js). Ajoutez vos routes ici, nulle part ailleurs.
const router = require('express').Router();
const svc = require('../services/backup.service');
const { handle, body, pid, send } = require('../utils/http');

router.post('/manual', handle((req) => svc.backupManual(body(req).destDir)));
router.get('/last', handle(() => svc.getLastBackup()));
router.get('/log', handle(() => svc.listBackupLog()));
router.post('/validate', handle((req) => svc.validateBackupFile(body(req).path)));
router.post('/restore', handle((req) => svc.restoreBackup(body(req).path, body(req).confirmed === true)));

// Ajout B : telecharge le .db d'une sauvegarde journalisee (version web)
router.get('/:id/download', (req, res, next) => {
  try {
    const r = svc.getBackupFile(pid(req));
    if (!r.ok) return send(res, r);
    return res.download(r.data.path, r.data.file_name);
  } catch (e) { return next(e); }
});

module.exports = router;

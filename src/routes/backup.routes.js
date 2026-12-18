'use strict';
// M11 · Sauvegarde et restauration — PROPRIETAIRE : Personne B
// Monte automatiquement sur /api/backup (voir routes/index.js). Ajoutez vos routes ici, nulle part ailleurs.
const router = require('express').Router();
const svc = require('../services/backup.service');
const { handle, body, pid, periodFrom } = require('../utils/http');

router.post('/manual', handle((req) => svc.backupManual(body(req).destDir)));
router.get('/last', handle((req) => svc.getLastBackup()));
router.get('/log', handle((req) => svc.listBackupLog()));
router.post('/validate', handle((req) => svc.validateBackupFile(body(req).path)));
router.post('/restore', handle((req) => svc.restoreBackup(body(req).path, body(req).confirmed === true)));

module.exports = router;

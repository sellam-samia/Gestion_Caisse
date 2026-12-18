'use strict';
// M8 · Justificatifs — PROPRIETAIRE : Personne B
// Monte automatiquement sur /api/attachments (voir routes/index.js). Ajoutez vos routes ici, nulle part ailleurs.
const router = require('express').Router();
const svc = require('../services/attachments.service');
const { handle, body, pid, periodFrom } = require('../utils/http');

router.post('/operation/:operationId', handle((req) => svc.attachFile(Number(req.params.operationId), body(req).sourcePath)));
router.get('/operation/:operationId', handle((req) => svc.listAttachments(Number(req.params.operationId))));
router.get('/:id/file', handle((req) => svc.openAttachment(pid(req))));
router.delete('/:id', handle((req) => svc.removeAttachment(pid(req))));

module.exports = router;

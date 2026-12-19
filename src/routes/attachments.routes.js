'use strict';
// M8 · Justificatifs — PROPRIETAIRE : Personne B
// Monte automatiquement sur /api/attachments (voir routes/index.js). Ajoutez vos routes ici, nulle part ailleurs.
const router = require('express').Router();
const svc = require('../services/attachments.service');
const { handle, body, pid, send } = require('../utils/http');

router.post('/operation/:operationId', handle((req) => svc.attachFile(Number(req.params.operationId), body(req).sourcePath)));
router.get('/operation/:operationId', handle((req) => svc.listAttachments(Number(req.params.operationId))));
router.get('/:id/file', handle((req) => svc.openAttachment(pid(req))));
router.delete('/:id', handle((req) => svc.removeAttachment(pid(req))));

// Ajout B : envoie le fichier lui-meme (apercu / telechargement dans le navigateur)
router.get('/:id/download', (req, res, next) => {
  try {
    const r = svc.openAttachment(pid(req));
    if (!r.ok) return send(res, r);
    return res.download(r.data.path, r.data.original_name);
  } catch (e) { return next(e); }
});

module.exports = router;

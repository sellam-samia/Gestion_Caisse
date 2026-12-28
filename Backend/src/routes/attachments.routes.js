'use strict';
// M8 · Justificatifs — PROPRIETAIRE : Personne B
// Monte automatiquement sur /api/attachments (voir routes/index.js). Ajoutez vos routes ici, nulle part ailleurs.
const router = require('express').Router();
const fs = require('fs');
const os = require('os');
const multer = require('multer');
const svc = require('../services/attachments.service');
const { handle, body, pid, send } = require('../utils/http');
const { ERR, AppError, fail } = require('../utils/result');

const receiveFile = multer({ dest: os.tmpdir(), limits: { fileSize: 10 * 1024 * 1024 } }).single('file');
const receiveUpload = (req, res, next) => receiveFile(req, res, (error) => {
  if (!error) return next();
  if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') {
    return next(new AppError(ERR.VALIDATION, 'Fichier trop volumineux (10 Mo maximum).'));
  }
  if (error instanceof multer.MulterError) return next(new AppError(ERR.VALIDATION, error.message));
  return next(error);
});

router.post('/operation/:operationId', handle((req) => svc.attachFile(Number(req.params.operationId), body(req).sourcePath)));
router.post('/operation/:operationId/upload', receiveUpload, (req, res, next) => {
  if (!req.file) return send(res, fail(ERR.VALIDATION, 'Fichier requis.'));
  try {
    return send(res, svc.attachFile(Number(req.params.operationId), req.file.path, req.file.originalname));
  } catch (error) {
    return next(error);
  } finally {
    fs.rmSync(req.file.path, { force: true });
  }
});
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

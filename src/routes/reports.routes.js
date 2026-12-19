'use strict';
// M10 · Rapports et exports — PROPRIETAIRE : Personne B
// Monte automatiquement sur /api/reports (voir routes/index.js). Ajoutez vos routes ici, nulle part ailleurs.
// Chaque route de generation renvoie { file_name, file, url } ; le fichier se telecharge ensuite via GET /api/reports/files/:name.
const router = require('express').Router();
const svc = require('../services/reports.service');
const { handle, body, pid, periodFrom, send } = require('../utils/http');

router.get('/global', handle((req) => svc.generateGlobalPdf(periodFrom(req))));
router.get('/envelope/:id', handle((req) => svc.generateEnvelopePdf(pid(req), periodFrom(req))));
router.get('/loans', handle((req) => svc.generateLoansPdf(['1', 'true'].includes(req.query.history))));
router.get('/export.xlsx', handle((req) => svc.exportXlsx((req.query.datasets || 'operations').split(','), periodFrom(req))));
router.get('/export.csv', handle((req) => svc.exportCsv((req.query.datasets || 'operations').split(','), periodFrom(req))));

// Ajouts B
router.post('/print', handle((req) => svc.printDocument(body(req).file)));
router.get('/files/:name', (req, res, next) => {
  try {
    const r = svc.getExportFile(req.params.name);
    if (!r.ok) return send(res, r);
    return res.download(r.data.path);
  } catch (e) { return next(e); }
});

module.exports = router;

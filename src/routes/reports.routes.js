'use strict';
// M10 · Rapports et exports — PROPRIETAIRE : Personne B
// Monte automatiquement sur /api/reports (voir routes/index.js). Ajoutez vos routes ici, nulle part ailleurs.
const router = require('express').Router();
const svc = require('../services/reports.service');
const { handle, body, pid, periodFrom } = require('../utils/http');

router.get('/global', handle((req) => svc.generateGlobalPdf(periodFrom(req))));
router.get('/envelope/:id', handle((req) => svc.generateEnvelopePdf(pid(req), periodFrom(req))));
router.get('/loans', handle((req) => svc.generateLoansPdf(req.query.history === '1')));
router.get('/export.xlsx', handle((req) => svc.exportXlsx((req.query.datasets || 'operations').split(','), periodFrom(req))));
router.get('/export.csv', handle((req) => svc.exportCsv((req.query.datasets || 'operations').split(','), periodFrom(req))));

module.exports = router;

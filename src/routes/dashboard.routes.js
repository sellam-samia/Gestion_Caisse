'use strict';
// M5 · Tableau de bord et periodes — PROPRIETAIRE : Personne A
// Monte automatiquement sur /api/dashboard (voir routes/index.js). Ajoutez vos routes ici, nulle part ailleurs.
const router = require('express').Router();
const svc = require('../services/dashboard.service');
const { handle, body, pid, periodFrom } = require('../utils/http');

router.get('/', handle((req) => svc.getDashboard(periodFrom(req))));
router.get('/totals', handle((req) => svc.getPeriodTotals(periodFrom(req))));
router.get('/alerts', handle((req) => svc.getLowBalanceAlerts()));

module.exports = router;

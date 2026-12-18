'use strict';
// M7 · Journal general — PROPRIETAIRE : Personne B
// Monte automatiquement sur /api/journal (voir routes/index.js). Ajoutez vos routes ici, nulle part ailleurs.
const router = require('express').Router();
const svc = require('../services/journal.service');
const { handle, body, pid, periodFrom } = require('../utils/http');

router.get('/', handle((req) => svc.listOperations(req.query, { page: Number(req.query.page) || 1 })));
router.get('/totals', handle((req) => svc.getJournalTotals(req.query)));
router.get('/filters', handle((req) => svc.getFilterOptions()));

module.exports = router;

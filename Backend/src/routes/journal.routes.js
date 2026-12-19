'use strict';
// M7 · Journal general — PROPRIETAIRE : Personne B
// Monte automatiquement sur /api/journal (voir routes/index.js). Ajoutez vos routes ici, nulle part ailleurs.
// Filtres (query) : start, end | mode, ref | period=settings, envelope_id, type, q ; pagination : page, pageSize.
const router = require('express').Router();
const svc = require('../services/journal.service');
const { handle } = require('../utils/http');

router.get('/', handle((req) => svc.listOperations(req.query, { page: req.query.page, pageSize: req.query.pageSize })));
router.get('/totals', handle((req) => svc.getJournalTotals(req.query)));
router.get('/filters', handle(() => svc.getFilterOptions()));

module.exports = router;

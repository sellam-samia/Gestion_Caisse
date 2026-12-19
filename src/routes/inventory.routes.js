'use strict';
// M9 · Inventaire du coffre — PROPRIETAIRE : Personne B
// Monte automatiquement sur /api/inventory (voir routes/index.js). Ajoutez vos routes ici, nulle part ailleurs.
const router = require('express').Router();
const svc = require('../services/inventory.service');
const { handle, body } = require('../utils/http');

router.post('/preview', handle((req) => svc.previewCashGap(body(req).physicalCents)));
router.post('/', handle((req) => svc.createCashCount(body(req).physicalCents, body(req).comment)));
router.get('/', handle(() => svc.listCashCounts()));

module.exports = router;

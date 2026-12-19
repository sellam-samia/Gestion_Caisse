'use strict';
// M1 · Enveloppes — PROPRIETAIRE : Personne A
// Monte automatiquement sur /api/envelopes (voir routes/index.js). Ajoutez vos routes ici, nulle part ailleurs.
const router = require('express').Router();
const svc = require('../services/envelopes.service');
const { handle, body, pid, periodFrom } = require('../utils/http');

router.get('/', handle((req) => svc.listEnvelopes({ archived: req.query.archived === '1' })));
router.post('/', handle((req) => svc.createEnvelope(body(req))));
router.get('/balances', handle((req) => svc.getAllBalances()));
router.get('/:id', handle((req) => svc.getEnvelopeDetail(pid(req))));
router.get('/:id/balance', handle((req) => svc.getEnvelopeBalance(pid(req))));
router.patch('/:id', handle((req) => svc.updateEnvelope(pid(req), body(req))));
router.post('/:id/archive', handle((req) => svc.archiveEnvelope(pid(req))));
router.post('/:id/unarchive', handle((req) => svc.unarchiveEnvelope(pid(req))));

module.exports = router;

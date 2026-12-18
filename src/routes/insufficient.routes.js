'use strict';
// M4 · Solde insuffisant et decouvert — PROPRIETAIRE : Personne A
// Monte automatiquement sur /api/insufficient (voir routes/index.js). Ajoutez vos routes ici, nulle part ailleurs.
const router = require('express').Router();
const svc = require('../services/insufficient.service');
const { handle, body, pid, periodFrom } = require('../utils/http');

router.post('/check', handle((req) => svc.checkSufficientFunds(body(req).envelopeId, body(req).amountCents)));
router.post('/negative', handle((req) => svc.resolveWithNegative(body(req))));
router.post('/loan', handle((req) => svc.resolveWithLoan(body(req).expense, body(req).lenderEnvelopeId)));
router.post('/split', handle((req) => svc.resolveWithSplit(body(req).expense, body(req).parts)));

module.exports = router;

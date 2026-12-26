'use strict';
// M3 · Permutations et emprunts — PROPRIETAIRE : Personne A
// Monte automatiquement sur /api/loans (voir routes/index.js). Ajoutez vos routes ici, nulle part ailleurs.
const router = require('express').Router();
const svc = require('../services/loans.service');
const { handle, body, pid, periodFrom } = require('../utils/http');

router.get('/', handle((req) => svc.listActiveLoans()));
router.get('/history', handle((req) => svc.listLoanHistory()));
router.get('/:id', handle((req) => svc.getLoan(pid(req))));
router.post('/', handle((req) => svc.createLoan(body(req))));
router.post('/:id/repay', handle((req) => svc.repayLoan(pid(req), body(req).amountCents)));
router.post('/:id/cancel', handle((req) => svc.cancelLoan(pid(req), body(req).reason)));

module.exports = router;

'use strict';
// M2 · Operations — PROPRIETAIRE : Personne A
// Monte automatiquement sur /api/operations (voir routes/index.js). Ajoutez vos routes ici, nulle part ailleurs.
const router = require('express').Router();
const svc = require('../services/operations.service');
const { handle, body, pid, periodFrom } = require('../utils/http');

router.post('/income', handle((req) => svc.addIncome(body(req))));
router.post('/expense', handle((req) => svc.addExpense(body(req))));
router.get('/:id', handle((req) => svc.getOperation(pid(req))));
router.patch('/:id', handle((req) => svc.updateOperation(pid(req), body(req))));
router.delete('/:id', handle((req) => svc.deleteOperation(pid(req))));

module.exports = router;

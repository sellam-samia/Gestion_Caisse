'use strict';
// M3 · Permutations — PROPRIETAIRE : Personne A. Monte sur /api/transfers.
const router = require('express').Router();
const svc = require('../services/loans.service');
const { handle, body } = require('../utils/http');

router.post('/', handle((req) => svc.createTransfer(body(req))));

module.exports = router;

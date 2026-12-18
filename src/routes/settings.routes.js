'use strict';
// M6 · Reglages et code PIN — PROPRIETAIRE : Personne B
// Monte automatiquement sur /api/settings (voir routes/index.js). Ajoutez vos routes ici, nulle part ailleurs.
const router = require('express').Router();
const svc = require('../services/settings.service');
const core = require('../services/core.service');
const { ok } = require('../utils/result');
const { handle, body, pid, periodFrom } = require('../utils/http');

router.get('/', handle((req) => ok(core.getSettings())));
router.put('/identity', handle((req) => svc.updateIdentity(body(req))));
router.post('/logo', handle((req) => svc.setLogo(body(req).sourcePath)));
router.put('/currency', handle((req) => svc.updateCurrency(body(req))));
router.put('/period', handle((req) => svc.updatePeriodMode(body(req))));
router.put('/alerts', handle((req) => svc.updateAlertSettings(body(req))));
router.post('/pin', handle((req) => svc.setPin(body(req).pin, body(req).confirm)));
router.delete('/pin', handle((req) => svc.disablePin(body(req).currentPin)));
router.post('/pin/verify', handle((req) => svc.verifyPin(body(req).pin)));

module.exports = router;

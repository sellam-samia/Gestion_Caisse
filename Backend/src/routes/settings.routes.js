'use strict';
// M6 · Reglages et code PIN — PROPRIETAIRE : Personne B
// Monte automatiquement sur /api/settings (voir routes/index.js). Ajoutez vos routes ici, nulle part ailleurs.
const router = require('express').Router();
const svc = require('../services/settings.service');
const core = require('../services/core.service');
const { ok } = require('../utils/result');
const { handle, body } = require('../utils/http');

router.get('/', handle(() => ok(core.getSettings())));
router.put('/identity', handle((req) => svc.updateIdentity(body(req))));
router.post('/logo', handle((req) => svc.setLogo(body(req).sourcePath)));
router.put('/currency', handle((req) => svc.updateCurrency(body(req))));
router.put('/period', handle((req) => svc.updatePeriodMode(body(req))));
router.put('/alerts', handle((req) => svc.updateAlertSettings(body(req))));
router.put('/backup', handle((req) => svc.updateBackupSettings(body(req))));
router.put('/language', handle((req) => svc.updateLanguage(body(req))));
router.post('/pin', handle((req) => svc.setPin(body(req).pin, body(req).confirm)));
router.delete('/pin', handle((req) => svc.disablePin(body(req).currentPin)));
router.post('/pin/verify', handle((req) => svc.verifyPin(body(req).pin)));
// Ajout B : formatMoney pour l'interface web (GET /api/settings/format-money?cents=348200 -> "3 482,00 €")
router.get('/format-money', handle((req) => svc.formatMoney(req.query.cents)));

module.exports = router;

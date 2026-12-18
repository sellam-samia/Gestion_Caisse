'use strict';
// M6 · Reglages et code PIN
// PROPRIETAIRE : Personne B — seul(e) a modifier ce fichier.
// Tables ECRITES : app_settings
// Tables LUES    : (aucune autre)
// Contrat : chaque fonction renvoie { ok: true, data } ou { ok: false, code, message } (voir utils/result.js).
// Montants en centimes (entiers), dates AAAA-MM-JJ. Erreur metier : throw new AppError(ERR.xxx, 'message') dans run()/runTx().
const { getDb } = require('../config/database');
const { ERR, AppError, ok, fail, notImplemented, run, runTx } = require('../utils/result');
const core = require('./core.service'); // getSettings, getTotalBalance, resolvePeriod

/** US-33 — nom, adresse, responsable -> reglages */
function updateIdentity(input) {
  return notImplemented('M6.updateIdentity');
}

/** US-33 — copie l'image dans ATTACHMENTS_DIR/../logo, enregistre logo_path */
function setLogo(sourcePath) {
  return notImplemented('M6.setLogo');
}

/** US-34 — symbole, numberFormat (SPACE_COMMA | DOT_COMMA | COMMA_DOT), showCents -> reglages */
function updateCurrency(input) {
  return notImplemented('M6.updateCurrency');
}

/** US-37 — mode, dates -> reglages */
function updatePeriodMode(input) {
  return notImplemented('M6.updatePeriodMode');
}

/** US-19, 38 — alertsEnabled, allowNegative, negativeMode -> reglages */
function updateAlertSettings(input) {
  return notImplemented('M6.updateAlertSettings');
}

/** US-01 — active la protection, stocke sel + hachage (jamais le PIN en clair) */
function setPin(pin, confirm) {
  return notImplemented('M6.setPin');
}

/** US-01 — desactive apres verification */
function disablePin(currentPin) {
  return notImplemented('M6.disablePin');
}

/** US-02 — -> ok ou PIN_INVALID (lire getSettings({ includeSecrets: true })) */
function verifyPin(pin) {
  return notImplemented('M6.verifyPin');
}

/** US-34 — applique symbole, format, centimes -> texte (utilise par l'interface) */
function formatMoney(cents) {
  return notImplemented('M6.formatMoney');
}

module.exports = {
  updateIdentity,
  setLogo,
  updateCurrency,
  updatePeriodMode,
  updateAlertSettings,
  setPin,
  disablePin,
  verifyPin,
  formatMoney,
};

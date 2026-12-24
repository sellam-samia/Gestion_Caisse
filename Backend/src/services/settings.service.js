'use strict';
// M6 · Reglages et code PIN
// PROPRIETAIRE : Personne B — seul(e) a modifier ce fichier.
// Tables ECRITES : app_settings
// Tables LUES    : (aucune autre)
// Contrat : chaque fonction renvoie { ok: true, data } ou { ok: false, code, message } (voir utils/result.js).
// Les entrees acceptent snake_case (structure_name) ET camelCase (structureName).
const fs = require('fs');
const path = require('path');
const { getDb } = require('../config/database');
const { ERR, AppError, ok, run, runTx } = require('../utils/result');
const core = require('./core.service'); // getSettings, getTotalBalance, resolvePeriod
const { toFlag, toText, toNullableText, toIsoDate, pick } = require('../b-lib/check');
const { isValidPinFormat, generateSalt, hashPin, verifyPinHash } = require('../b-lib/pin');
const { formatCents, FORMAT_ALIASES, SEPARATORS } = require('../b-lib/money');
const { DATA_DIR, LOGO_DIR } = require('../b-lib/paths');

/** UPDATE de la ligne unique (id = 1). Les noms de colonnes viennent du code, jamais de l'utilisateur. */
function update(fields) {
  const keys = Object.keys(fields);
  if (keys.length > 0) {
    getDb().prepare(`UPDATE app_settings SET ${keys.map((k) => `${k} = @${k}`).join(', ')} WHERE id = 1`).run(fields);
  }
  return core.getSettings(); // sans sel ni hachage
}

/** US-33 — nom, adresse, responsable -> reglages */
function updateIdentity(input = {}) {
  return runTx(() => {
    const fields = {};
    const name = pick(input, 'structure_name', 'structureName');
    const address = pick(input, 'address');
    const manager = pick(input, 'manager_name', 'managerName');
    if (name !== undefined) fields.structure_name = toText(name, 'structure_name');
    if (address !== undefined) fields.address = toText(address, 'address', 300);
    if (manager !== undefined) fields.manager_name = toText(manager, 'manager_name');
    return update(fields);
  });
}

/** US-33 — copie l'image dans <donnees>/logo, enregistre logo_path (relatif au dossier de donnees) */
function setLogo(sourcePath, originalName) {
  return runTx(() => {
    if (!sourcePath || !fs.existsSync(sourcePath) || !fs.statSync(sourcePath).isFile()) {
      throw new AppError(ERR.FILE_ERROR, 'Fichier logo introuvable.');
    }
    const ext = path.extname(originalName || sourcePath).toLowerCase();
    if (!['.png', '.jpg', '.jpeg'].includes(ext)) throw new AppError(ERR.VALIDATION, 'Format de logo non accepté (PNG ou JPG).');
    if (fs.statSync(sourcePath).size > 5 * 1024 * 1024) throw new AppError(ERR.VALIDATION, 'Logo trop volumineux (5 Mo maximum).');

    fs.mkdirSync(LOGO_DIR, { recursive: true });
    const previous = core.getSettings().logo_path;
    const fileName = `logo_${Date.now()}${ext}`;
    fs.copyFileSync(sourcePath, path.join(LOGO_DIR, fileName));
    const updated = update({ logo_path: path.posix.join('logo', fileName) });
    if (previous) fs.rmSync(path.join(DATA_DIR, previous), { force: true });
    return updated;
  });
}

/** Chemin absolu du logo, ou null (utilise par les PDF). Valeur brute, pas un Result. */
function getLogoAbsolutePath() {
  const p = core.getSettings().logo_path;
  if (!p) return null;
  const abs = path.join(DATA_DIR, p);
  return fs.existsSync(abs) ? abs : null;
}

/** US-34 — symbole, number_format (SPACE_COMMA | DOT_COMMA | COMMA_DOT), show_cents -> reglages */
function updateCurrency(input = {}) {
  return runTx(() => {
    const fields = {};
    const symbol = pick(input, 'currency_symbol', 'currencySymbol', 'symbol');
    const format = pick(input, 'number_format', 'numberFormat');
    const cents = pick(input, 'show_cents', 'showCents');
    if (symbol !== undefined) {
      const s = toText(symbol, 'currency_symbol', 8);
      if (s === '') throw new AppError(ERR.VALIDATION, 'Le symbole de devise est obligatoire.');
      fields.currency_symbol = s;
    }
    if (format !== undefined) {
      const key = FORMAT_ALIASES[format] || format;
      if (!Object.prototype.hasOwnProperty.call(SEPARATORS, key)) {
        throw new AppError(ERR.VALIDATION, 'Format de nombre invalide (SPACE_COMMA, DOT_COMMA ou COMMA_DOT).');
      }
      fields.number_format = key;
    }
    if (cents !== undefined) fields.show_cents = toFlag(cents, 'show_cents');
    return update(fields);
  });
}

/** US-37 — mode (MONTHLY | YEARLY | CUSTOM), dates si CUSTOM -> reglages */
function updatePeriodMode(input = {}) {
  return runTx(() => {
    const mode = pick(input, 'period_mode', 'periodMode', 'mode');
    if (!['MONTHLY', 'YEARLY', 'CUSTOM'].includes(mode)) {
      throw new AppError(ERR.VALIDATION, 'Mode de période invalide (MONTHLY, YEARLY ou CUSTOM).');
    }
    let start = null;
    let end = null;
    if (mode === 'CUSTOM') {
      start = toIsoDate(pick(input, 'period_start', 'periodStart', 'start'), 'period_start');
      end = toIsoDate(pick(input, 'period_end', 'periodEnd', 'end'), 'period_end');
      if (start > end) throw new AppError(ERR.VALIDATION, 'La date de début doit précéder la date de fin.');
    }
    return update({ period_mode: mode, period_start: start, period_end: end });
  });
}

/** US-19, 38 — alerts_enabled, allow_negative, negative_mode (WARN | CONFIRM) -> reglages */
function updateAlertSettings(input = {}) {
  return runTx(() => {
    const fields = {};
    const alerts = pick(input, 'alerts_enabled', 'alertsEnabled');
    const allow = pick(input, 'allow_negative', 'allowNegative');
    const mode = pick(input, 'negative_mode', 'negativeMode');
    if (alerts !== undefined) fields.alerts_enabled = toFlag(alerts, 'alerts_enabled');
    if (allow !== undefined) fields.allow_negative = toFlag(allow, 'allow_negative');
    if (mode !== undefined) {
      if (!['WARN', 'CONFIRM'].includes(mode)) throw new AppError(ERR.VALIDATION, 'negative_mode doit être WARN ou CONFIRM.');
      fields.negative_mode = mode;
    }
    return update(fields);
  });
}

/** US-44 (reglage) — sauvegarde automatique a la fermeture : auto_backup_enabled, auto_backup_dir */
function updateBackupSettings(input = {}) {
  return runTx(() => {
    const fields = {};
    const enabled = pick(input, 'auto_backup_enabled', 'autoBackupEnabled');
    const dir = pick(input, 'auto_backup_dir', 'autoBackupDir');
    if (enabled !== undefined) fields.auto_backup_enabled = toFlag(enabled, 'auto_backup_enabled');
    if (dir !== undefined) fields.auto_backup_dir = toNullableText(dir, 'auto_backup_dir', 500);
    return update(fields);
  });
}

/** Langue de l'interface (fr | ar). */
function updateLanguage(input = {}) {
  return runTx(() => {
    const language = pick(input, 'language', 'langue', 'locale');
    if (!['fr', 'ar'].includes(language)) {
      throw new AppError(ERR.VALIDATION, 'Langue invalide (fr ou ar).');
    }
    return update({ language });
  });
}

// ------------------------------------------------------------------ PIN (US-01, US-02)

// Anti force brute : 5 PIN faux de suite -> verrouille 30 secondes (en memoire).
const MAX_ATTEMPTS = 5;
const LOCK_MS = 30 * 1000;
let failedAttempts = 0;
let lockedUntil = 0;

function resetPinGuard() {
  failedAttempts = 0;
  lockedUntil = 0;
}

/** Controle un PIN contre le hachage stocke ; lance PIN_INVALID sinon. */
function checkPin(pin) {
  const now = Date.now();
  if (lockedUntil > now) {
    throw new AppError(ERR.PIN_INVALID, `Trop de tentatives. Réessayez dans ${Math.ceil((lockedUntil - now) / 1000)} s.`);
  }
  const s = core.getSettings({ includeSecrets: true });
  const good = s.pin_enabled === 1 && verifyPinHash(pin, s.pin_salt, s.pin_hash);
  if (!good) {
    failedAttempts += 1;
    if (failedAttempts >= MAX_ATTEMPTS) {
      lockedUntil = now + LOCK_MS;
      failedAttempts = 0;
    }
    throw new AppError(ERR.PIN_INVALID, 'Code PIN incorrect.');
  }
  resetPinGuard();
}

/** US-01 — active la protection, stocke sel + hachage (jamais le PIN en clair) */
function setPin(pin, confirm) {
  return runTx(() => {
    if (!isValidPinFormat(pin)) throw new AppError(ERR.VALIDATION, 'Le code PIN doit contenir 4 à 8 chiffres.');
    if (String(pin) !== String(confirm)) throw new AppError(ERR.VALIDATION, 'La confirmation ne correspond pas au code PIN.');
    const salt = generateSalt();
    const updated = update({ pin_enabled: 1, pin_salt: salt, pin_hash: hashPin(pin, salt) });
    resetPinGuard();
    return updated;
  });
}

/** US-01 — desactive apres verification du PIN actuel */
function disablePin(currentPin) {
  return runTx(() => {
    if (core.getSettings().pin_enabled !== 1) throw new AppError(ERR.VALIDATION, "La protection par PIN n'est pas activée.");
    checkPin(currentPin);
    return update({ pin_enabled: 0, pin_salt: null, pin_hash: null });
  });
}

/** US-02 — -> { unlocked: true } ou PIN_INVALID. Sans protection active, l'acces est libre. */
function verifyPin(pin) {
  return run(() => {
    if (core.getSettings().pin_enabled !== 1) return { unlocked: true, pin_enabled: false };
    checkPin(pin);
    return { unlocked: true, pin_enabled: true };
  });
}

/** US-34 — applique symbole, format, centimes -> texte (utilise par l'interface) */
function formatMoney(cents) {
  return run(() => {
    const n = Number(cents);
    if (cents === null || cents === undefined || cents === '' || !Number.isFinite(n)) throw new AppError(ERR.VALIDATION, 'Montant invalide.');
    return formatCents(n, core.getSettings());
  });
}

module.exports = {
  updateIdentity,
  setLogo,
  updateCurrency,
  updatePeriodMode,
  updateAlertSettings,
  updateBackupSettings,
  updateLanguage,
  setPin,
  disablePin,
  verifyPin,
  formatMoney,
  getLogoAbsolutePath,
  resetPinGuard,
};

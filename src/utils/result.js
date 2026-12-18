'use strict';
// PROPRIÉTAIRE : Personne A (gelé) — format de retour commun à TOUS les services.
//   succès : { ok: true,  data }
//   échec  : { ok: false, code, message, details? }
const { getDb } = require('../config/database');

const ERR = Object.freeze({
  VALIDATION: 'VALIDATION',
  NOT_FOUND: 'NOT_FOUND',
  ENVELOPE_ARCHIVED: 'ENVELOPE_ARCHIVED',
  INSUFFICIENT_FUNDS: 'INSUFFICIENT_FUNDS',
  SAME_ENVELOPE: 'SAME_ENVELOPE',
  AMOUNT_EXCEEDS_REMAINING: 'AMOUNT_EXCEEDS_REMAINING',
  PIN_INVALID: 'PIN_INVALID',
  FILE_ERROR: 'FILE_ERROR',
  DB_ERROR: 'DB_ERROR',
  NOT_IMPLEMENTED: 'NOT_IMPLEMENTED', // fonction pas encore écrite (squelette)
});

class AppError extends Error {
  constructor(code, message, details) {
    super(message);
    this.code = code;
    this.details = details;
  }
}

const ok = (data) => ({ ok: true, data });
const fail = (code, message, details) => (details === undefined ? { ok: false, code, message } : { ok: false, code, message, details });
const notImplemented = (name) => fail(ERR.NOT_IMPLEMENTED, `${name} n'est pas encore implémentée`);

function toFail(e) {
  if (e instanceof AppError) return fail(e.code, e.message, e.details);
  if (e && typeof e.code === 'string' && e.code.startsWith('SQLITE')) return fail(ERR.DB_ERROR, e.message);
  if (e && ['ENOENT', 'EACCES', 'EPERM', 'EEXIST', 'EBUSY', 'ENOSPC'].includes(e.code)) return fail(ERR.FILE_ERROR, e.message);
  throw e; // vraie erreur de programmation : on ne la masque pas
}

/**
 * Exécute fn(db) et la convertit en Result. Lancer `new AppError(ERR.xxx, 'message')` pour un échec métier.
 * Accepte une fonction async (PDF, fichiers).
 */
function run(fn) {
  try {
    const out = fn(getDb());
    if (out && typeof out.then === 'function') return out.then(ok, toFail);
    return ok(out);
  } catch (e) {
    return toFail(e);
  }
}

/** Comme run(), mais dans une transaction : tout est annulé si une erreur est lancée. (fn synchrone) */
function runTx(fn) {
  const { withTransaction } = require('./transaction');
  return run((db) => withTransaction(() => fn(db)));
}

module.exports = { ERR, AppError, ok, fail, notImplemented, toFail, run, runTx };

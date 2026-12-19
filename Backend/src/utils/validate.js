'use strict';
// PROPRIÉTAIRE : Personne A (gelé) — petits contrôles communs pour des erreurs identiques chez A et B.
const { AppError, ERR } = require('./result');

function positiveCents(v, field = 'montant') {
  if (!Number.isInteger(v) || v <= 0) throw new AppError(ERR.VALIDATION, `${field} : entier de centimes supérieur à 0 attendu`);
  return v;
}

function integerCents(v, field = 'montant') {
  if (!Number.isInteger(v)) throw new AppError(ERR.VALIDATION, `${field} : entier de centimes attendu`);
  return v;
}

function requireText(v, field, max = 200) {
  if (typeof v !== 'string' || v.trim() === '') throw new AppError(ERR.VALIDATION, `${field} est requis`);
  if (v.trim().length > max) throw new AppError(ERR.VALIDATION, `${field} : ${max} caractères maximum`);
  return v.trim();
}

function isoDate(v, field = 'date') {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v) || Number.isNaN(Date.parse(`${v}T00:00:00Z`))) {
    throw new AppError(ERR.VALIDATION, `${field} : format AAAA-MM-JJ attendu`);
  }
  return v;
}

/** Date du jour (heure locale) au format AAAA-MM-JJ. */
function today() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Horodatage ISO UTC, pour created_at / updated_at écrits par le code. */
const nowIso = () => new Date().toISOString();

module.exports = { positiveCents, integerCents, requireText, isoDate, today, nowIso };

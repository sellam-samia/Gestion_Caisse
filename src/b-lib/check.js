'use strict';
// PROPRIÉTAIRE : Personne B — petits contrôles d'entrée propres à B (ceux de A sont dans utils/validate.js).
const { AppError, ERR } = require('../utils/result');
const { isoDate } = require('../utils/validate');

/** Renvoie 0 ou 1 ; accepte true/false, 0/1, '0'/'1', 'true'/'false'. */
function toFlag(v, field) {
  if (v === true || v === 1 || v === '1' || v === 'true') return 1;
  if (v === false || v === 0 || v === '0' || v === 'false') return 0;
  throw new AppError(ERR.VALIDATION, `Le champ « ${field} » doit être vrai ou faux.`);
}

/** Texte facultatif : retourne la chaîne rognée ('' autorisé). null/undefined -> ''. */
function toText(v, field, max = 200) {
  if (v === null || v === undefined) return '';
  if (typeof v !== 'string') throw new AppError(ERR.VALIDATION, `Le champ « ${field} » doit être un texte.`);
  const t = v.trim();
  if (t.length > max) throw new AppError(ERR.VALIDATION, `Le champ « ${field} » est trop long (${max} caractères maximum).`);
  return t;
}

/** Texte facultatif qui devient null s'il est vide. */
function toNullableText(v, field, max = 200) {
  const t = toText(v, field, max);
  return t === '' ? null : t;
}

function toPositiveInt(v, field) {
  const n = Number(v);
  if (v === null || v === '' || !Number.isInteger(n) || n <= 0) {
    throw new AppError(ERR.VALIDATION, `Le champ « ${field} » doit être un entier supérieur à 0.`);
  }
  return n;
}

/** Date AAAA-MM-JJ qui existe vraiment au calendrier (isoDate de A laisse passer 2026-02-30). */
function toIsoDate(v, field = 'date') {
  isoDate(v, field);
  if (new Date(`${v}T00:00:00Z`).toISOString().slice(0, 10) !== v) {
    throw new AppError(ERR.VALIDATION, `${field} : cette date n'existe pas au calendrier`);
  }
  return v;
}

/** Premier champ défini parmi plusieurs noms (snake_case ou camelCase). */
function pick(input, ...names) {
  for (const n of names) if (input && input[n] !== undefined) return input[n];
  return undefined;
}

module.exports = { toFlag, toText, toNullableText, toPositiveInt, toIsoDate, pick };

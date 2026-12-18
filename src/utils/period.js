'use strict';
// PROPRIÉTAIRE : Personne A (gelé) — M0 : resolvePeriod
const { AppError, ERR } = require('./result');
const { isoDate, today } = require('./validate');

const p2 = (n) => String(n).padStart(2, '0');

/**
 * resolvePeriod('MONTHLY' | 'YEARLY', ref?)  ref = 'AAAA-MM-JJ' (défaut : aujourd'hui)
 * resolvePeriod('CUSTOM', { start, end })
 * -> { start, end }  dates ISO, bornes incluses
 */
function resolvePeriod(mode = 'MONTHLY', ref) {
  if (mode === 'CUSTOM') {
    if (!ref || typeof ref !== 'object') throw new AppError(ERR.VALIDATION, 'CUSTOM : { start, end } attendu');
    const start = isoDate(ref.start, 'start');
    const end = isoDate(ref.end, 'end');
    if (start > end) throw new AppError(ERR.VALIDATION, 'La date de début dépasse la date de fin');
    return { start, end };
  }
  const day = isoDate(ref || today(), 'ref');
  const y = Number(day.slice(0, 4));
  const m = Number(day.slice(5, 7));
  if (mode === 'MONTHLY') {
    const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
    return { start: `${y}-${p2(m)}-01`, end: `${y}-${p2(m)}-${p2(last)}` };
  }
  if (mode === 'YEARLY') return { start: `${y}-01-01`, end: `${y}-12-31` };
  throw new AppError(ERR.VALIDATION, `Mode de période inconnu : ${mode}`);
}

module.exports = { resolvePeriod };

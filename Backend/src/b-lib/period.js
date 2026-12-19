'use strict';
// PROPRIÉTAIRE : Personne B — transforme les paramètres d'URL en { start, end } (bornes facultatives).
// S'appuie sur resolvePeriod de A (core.service) : on ne le réécrit pas.
const core = require('../services/core.service');
const { toIsoDate } = require('./check');
const { AppError, ERR } = require('../utils/result');

/** Période configurée dans les réglages (US-37). */
function settingsPeriod() {
  const s = core.getSettings();
  return core.resolvePeriod(s.period_mode, s.period_mode === 'CUSTOM' ? { start: s.period_start, end: s.period_end } : undefined);
}

/**
 * Période demandée explicitement, ou null si rien n'est demandé :
 *  - { start?, end? } (ou from/to) : dates directes, l'une ou l'autre peut manquer (période ouverte)
 *  - { mode: 'MONTHLY'|'YEARLY', ref? }
 *  - { period: 'settings' } : la période des réglages
 */
function explicitPeriod(input = {}) {
  const start = input.start || input.from || null;
  const end = input.end || input.to || null;
  if (start || end) {
    if (start) toIsoDate(start, 'start');
    if (end) toIsoDate(end, 'end');
    if (start && end && start > end) throw new AppError(ERR.VALIDATION, 'La date de début dépasse la date de fin.');
    return { start, end };
  }
  if (input.mode) return core.resolvePeriod(input.mode, input.ref);
  if (input.period === 'settings') return settingsPeriod();
  return null;
}

module.exports = { settingsPeriod, explicitPeriod };

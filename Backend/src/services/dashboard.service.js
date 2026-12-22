'use strict';
// M5 · Tableau de bord et periodes
// PROPRIETAIRE : Personne A — seul(e) a modifier ce fichier.
// Tables ECRITES : (aucune : lecture seule)
// Tables LUES    : envelopes, operations, v_envelope_balances
// Contrat : chaque fonction renvoie { ok: true, data } ou { ok: false, code, message } (voir utils/result.js).
// Montants en centimes (entiers), dates AAAA-MM-JJ. Erreur metier : throw new AppError(ERR.xxx, 'message') dans run()/runTx().
const { ERR, AppError, run } = require('../utils/result');
const L = require('../utils/ledger');
const core = require('./core.service'); // getSettings, getTotalBalance, resolvePeriod
const envelopes = require('./envelopes.service');

/**
 * { start, end } -> periode validee. Sans start ni end : periode des reglages (mensuel, annuel ou libre).
 * (resolvePeriod, US-37, vit dans core.service : A et B l'utilisent.)
 */
function periodOrDefault(period) {
  const p = L.obj(period);
  if (L.isEmpty(p.start) && L.isEmpty(p.end)) {
    const s = core.getSettings();
    return s.period_mode === 'CUSTOM'
      ? core.resolvePeriod('CUSTOM', { start: s.period_start, end: s.period_end })
      : core.resolvePeriod(s.period_mode);
  }
  if (L.isEmpty(p.start) || L.isEmpty(p.end)) throw new AppError(ERR.VALIDATION, 'start et end vont ensemble');
  return core.resolvePeriod('CUSTOM', { start: p.start, end: p.end });
}

function totalsFor(db, { start, end }) {
  const t = db.prepare(
    `SELECT COALESCE(SUM(CASE WHEN type = 'IN'  THEN amount_cents END), 0) AS totalInCents,
            COALESCE(SUM(CASE WHEN type = 'OUT' THEN amount_cents END), 0) AS totalOutCents,
            COUNT(CASE WHEN type = 'IN' THEN 1 END) AS incomeCount,
            COUNT(CASE WHEN type = 'OUT' THEN 1 END) AS expenseCount
     FROM operations WHERE op_date BETWEEN ? AND ?`,
  ).get(start, end);
  return t; // les mouvements entre enveloppes (TRANSFER, LOAN, REPAYMENT) ne comptent pas
}

/** US-03 a 06 — period = { start, end } (resolvePeriod) -> solde total, totaux entrees/sorties, cartes enveloppes */
function getDashboard(period) {
  return run((db) => {
    const p = periodOrDefault(period);
    const list = envelopes.listEnvelopes({ archived: false });
    if (!list.ok) throw new AppError(list.code, list.message);
    const archivedCount = db.prepare('SELECT COUNT(*) AS n FROM envelopes WHERE is_archived = 1').get().n;
    return {
      period: p,
      totalBalanceCents: core.getTotalBalance(), // archivees incluses (US-03)
      ...totalsFor(db, p),
      envelopes: list.data,
      archivedCount,
    };
  });
}

/** US-04 — -> entrees et sorties de la periode (hors mouvements entre enveloppes) */
function getPeriodTotals(period) {
  return run((db) => {
    const p = periodOrDefault(period);
    return { period: p, ...totalsFor(db, p) };
  });
}

/** US-20 — -> enveloppes sous leur seuil, si alerts_enabled */
function getLowBalanceAlerts() {
  return run((db) => {
    if (core.getSettings().alerts_enabled !== 1) return [];
    return db.prepare(
      `SELECT b.envelope_id AS envelopeId, b.name, b.balance_cents AS balanceCents,
              e.alert_threshold_cents AS alertThresholdCents,
              e.alert_threshold_cents - b.balance_cents AS belowByCents
       FROM v_envelope_balances b JOIN envelopes e ON e.id = b.envelope_id
       WHERE b.is_archived = 0 AND e.alert_threshold_cents IS NOT NULL AND b.balance_cents < e.alert_threshold_cents
       ORDER BY belowByCents DESC`,
    ).all();
  });
}

module.exports = {
  getDashboard,
  getPeriodTotals,
  getLowBalanceAlerts,
};
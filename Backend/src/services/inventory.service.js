'use strict';
// M9 · Inventaire du coffre
// PROPRIETAIRE : Personne B — seul(e) a modifier ce fichier.
// Tables ECRITES : cash_counts
// Tables LUES    : (solde theorique via core.getTotalBalance)
// Contrat : chaque fonction renvoie { ok: true, data } ou { ok: false, code, message } (voir utils/result.js).
// RM-10 : ecart = physique - theorique. Aucun ajustement automatique des soldes.
const { ERR, AppError, run, runTx } = require('../utils/result');
const core = require('./core.service'); // getSettings, getTotalBalance, resolvePeriod
const { toNullableText } = require('../b-lib/check');

function parsePhysical(v) {
  const n = Number(v);
  if (v === null || v === undefined || v === '' || typeof v === 'boolean' || !Number.isInteger(n) || n < 0) {
    throw new AppError(ERR.VALIDATION, 'Le montant physique doit être un entier de centimes supérieur ou égal à 0.');
  }
  return n;
}

const verdictOf = (gap) => (gap === 0 ? 'NUL' : gap > 0 ? 'EXCEDENT' : 'MANQUANT');

function compute(physical) {
  const theoretical = core.getTotalBalance();
  const gap = physical - theoretical;
  return { theoretical_cents: theoretical, physical_cents: physical, gap_cents: gap, verdict: verdictOf(gap) };
}

/** US-30 — montant physique -> theorique, ecart, verdict (NUL | EXCEDENT | MANQUANT). N'ecrit rien. */
function previewCashGap(physicalCents) {
  return run(() => compute(parsePhysical(physicalCents)));
}

/** US-30 — fige theorique et ecart dans cash_counts */
function createCashCount(physicalCents, comment) {
  return runTx((db) => {
    const physical = parsePhysical(physicalCents);
    const note = toNullableText(comment, 'comment', 500);
    const r = compute(physical);
    const info = db.prepare(`INSERT INTO cash_counts (theoretical_cents, physical_cents, gap_cents, comment)
      VALUES (?, ?, ?, ?)`).run(r.theoretical_cents, r.physical_cents, r.gap_cents, note);
    const row = db.prepare('SELECT * FROM cash_counts WHERE id = ?').get(info.lastInsertRowid);
    return { ...row, verdict: r.verdict };
  });
}

/** US-32 — -> historique, du plus recent au plus ancien */
function listCashCounts() {
  return run((db) => db.prepare('SELECT * FROM cash_counts ORDER BY counted_at DESC, id DESC').all()
    .map((r) => ({ ...r, verdict: verdictOf(r.gap_cents) })));
}

module.exports = { previewCashGap, createCashCount, listCashCounts };

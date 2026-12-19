'use strict';
// M4 · Solde insuffisant et decouvert
// PROPRIETAIRE : Personne A — seul(e) a modifier ce fichier.
// Tables ECRITES : operations, loans
// Tables LUES    : envelopes, app_settings (via getSettings)
// Contrat : chaque fonction renvoie { ok: true, data } ou { ok: false, code, message } (voir utils/result.js).
// Montants en centimes (entiers), dates AAAA-MM-JJ. Erreur metier : throw new AppError(ERR.xxx, 'message') dans run()/runTx().
const { ERR, AppError, run, runTx } = require('../utils/result');
const { positiveCents } = require('../utils/validate');
const L = require('../utils/ledger');

/**
 * US-21 — -> { sufficient, balanceCents, missingCents, allowNegative, negativeMode, possibleLenders }
 * (le « ok » du document devient « sufficient » pour ne pas melanger avec le « ok » du Result)
 */
function checkSufficientFunds(envelopeId, amountCents) {
  return run((db) => {
    const env = L.getEnvelope(db, envelopeId);
    const amount = positiveCents(amountCents, 'Le montant');
    const info = L.fundsInfo(db, env, amount);
    const possibleLenders = info.missingCents === 0 ? [] : db.prepare(
      `SELECT envelope_id AS envelopeId, name, balance_cents AS balanceCents
       FROM v_envelope_balances WHERE is_archived = 0 AND envelope_id <> ? AND balance_cents >= ?
       ORDER BY balance_cents DESC`,
    ).all(env.id, info.missingCents);
    return {
      sufficient: info.missingCents === 0,
      balanceCents: info.balanceCents,
      missingCents: info.missingCents,
      allowNegative: info.allowNegative,
      negativeMode: info.negativeMode,
      possibleLenders,
    };
  });
}

/** US-19, 21 — enregistre la sortie, solde negatif si allow_negative (RM-07) */
function resolveWithNegative(expenseInput) {
  return runTx((db) => {
    const src = L.obj(expenseInput);
    const env = L.getActiveEnvelope(db, src.envelopeId);
    const o = L.parseOpInput(src);
    const info = L.fundsInfo(db, env, o.amountCents);
    if (info.missingCents > 0 && !info.allowNegative) {
      throw new AppError(ERR.INSUFFICIENT_FUNDS, 'Les soldes negatifs ne sont pas autorises (reglages)', info);
    }
    const id = L.insertOperation(db, { type: 'OUT', envelopeId: env.id, ...o });
    const balanceCents = L.balanceOf(db, env.id);
    return { operation: L.loadOperation(db, id), balanceCents, isNegative: balanceCents < 0 };
  });
}

/** US-21 — cree un emprunt du manque puis la sortie, en une transaction */
function resolveWithLoan(expenseInput, lenderEnvelopeId) {
  return runTx((db) => {
    const src = L.obj(expenseInput);
    const env = L.getActiveEnvelope(db, src.envelopeId);
    const o = L.parseOpInput(src);
    const info = L.fundsInfo(db, env, o.amountCents);

    let loan = null;
    let loanOperation = null;
    if (info.missingCents > 0) {
      const lender = L.getActiveEnvelope(db, lenderEnvelopeId, 'Enveloppe preteuse');
      if (lender.id === env.id) throw new AppError(ERR.SAME_ENVELOPE, 'La preteuse doit etre differente de l\'enveloppe qui depense');
      L.assertFunds(db, lender, info.missingCents);
      const rows = L.createLoanRows(db, {
        lender, borrower: env, amountCents: info.missingCents, opDate: o.opDate,
        reason: `Manque pour : ${o.reason || 'depense'}`, origin: 'INSUFFICIENT_FUNDS',
      });
      loan = L.loadLoan(db, rows.loanId);
      loanOperation = L.loadOperation(db, rows.operationId);
    }
    const id = L.insertOperation(db, { type: 'OUT', envelopeId: env.id, ...o });
    return { loan, loanOperation, operation: L.loadOperation(db, id), balanceCents: L.balanceOf(db, env.id) };
  });
}

/** US-21 — parts = [{ envelopeId, amountCents }], plusieurs sorties liees par split_group, somme des parts = montant */
function resolveWithSplit(expenseInput, parts) {
  return runTx((db) => {
    const src = L.obj(expenseInput);
    const o = L.parseOpInput(src);
    if (!Array.isArray(parts) || parts.length < 2) {
      throw new AppError(ERR.VALIDATION, 'Une repartition demande au moins deux parts');
    }
    const seen = new Set();
    const checked = parts.map((p, i) => {
      const part = L.obj(p);
      const env = L.getActiveEnvelope(db, part.envelopeId, `Part ${i + 1} : enveloppe`);
      if (seen.has(env.id)) throw new AppError(ERR.VALIDATION, `L'enveloppe « ${env.name} » apparait deux fois`);
      seen.add(env.id);
      return { env, amountCents: positiveCents(part.amountCents, `Part ${i + 1} : montant`) };
    });
    const sum = checked.reduce((s, p) => s + p.amountCents, 0);
    if (sum !== o.amountCents) {
      throw new AppError(ERR.VALIDATION, `La somme des parts (${L.money(sum)}) doit egaler le montant (${L.money(o.amountCents)})`, { sumCents: sum, amountCents: o.amountCents });
    }
    for (const p of checked) L.assertFunds(db, p.env, p.amountCents);

    const splitGroup = L.newSplitGroup();
    const ids = checked.map((p) => L.insertOperation(db, {
      type: 'OUT', envelopeId: p.env.id, opDate: o.opDate, amountCents: p.amountCents,
      reason: o.reason, reference: o.reference, splitGroup,
    }));
    return { splitGroup, operations: ids.map((id) => L.loadOperation(db, id)) };
  });
}

module.exports = {
  checkSufficientFunds,
  resolveWithNegative,
  resolveWithLoan,
  resolveWithSplit,
};
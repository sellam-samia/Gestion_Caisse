'use strict';
// PROPRIETAIRE : Personne A — briques communes a M2, M3, M4, M5.
// Ce fichier renvoie des VALEURS BRUTES (pas de Result) et lance AppError en cas d'erreur metier.
const crypto = require('crypto');
const { ERR, AppError } = require('./result');
const { positiveCents, isoDate, today, nowIso } = require('./validate');
const core = require('../services/core.service');

const isEmpty = (v) => v === undefined || v === null || v === '';
const obj = (v) => (v && typeof v === 'object' ? v : {});

function optText(v, field, max) {
  if (isEmpty(v)) return null;
  if (typeof v !== 'string') throw new AppError(ERR.VALIDATION, `${field} : texte attendu`);
  if (v.trim().length > max) throw new AppError(ERR.VALIDATION, `${field} : ${max} caracteres maximum`);
  return v.trim();
}

function checkId(id, label = 'Enveloppe') {
  if (!Number.isInteger(id) || id <= 0) throw new AppError(ERR.VALIDATION, `${label} : identifiant invalide`);
  return id;
}

function money(cents) {
  const sym = core.getSettings().currency_symbol || '€';
  return `${(cents / 100).toFixed(2).replace('.', ',')} ${sym}`;
}

// ---------------------------------------------------------------- enveloppes

function getEnvelope(db, id, label = 'Enveloppe') {
  checkId(id, label);
  const row = db.prepare('SELECT id, name, is_archived FROM envelopes WHERE id = ?').get(id);
  if (!row) throw new AppError(ERR.NOT_FOUND, `${label} ${id} introuvable`);
  return row;
}

/** Enveloppe qui existe ET n'est pas archivee (hypothese : operation sur archivee = ENVELOPE_ARCHIVED). */
function getActiveEnvelope(db, id, label = 'Enveloppe') {
  const row = getEnvelope(db, id, label);
  if (row.is_archived === 1) {
    throw new AppError(ERR.ENVELOPE_ARCHIVED, `L'enveloppe « ${row.name} » est archivee : reactivez-la d'abord`);
  }
  return row;
}

function balanceOf(db, envelopeId) {
  return db.prepare('SELECT balance_cents AS b FROM v_envelope_balances WHERE envelope_id = ?').get(envelopeId).b;
}

/** Situation de l'enveloppe face a un montant a sortir. missingCents = 0 si le solde suffit. */
function fundsInfo(db, env, amountCents) {
  const s = core.getSettings();
  const balanceCents = balanceOf(db, env.id);
  return {
    envelopeId: env.id,
    envelopeName: env.name,
    balanceCents,
    amountCents,
    missingCents: Math.max(0, amountCents - balanceCents),
    allowNegative: s.allow_negative === 1,
    negativeMode: s.negative_mode,
  };
}

/** Lance INSUFFICIENT_FUNDS (avec le manque dans details) si l'enveloppe ne couvre pas le montant. */
function assertFunds(db, env, amountCents) {
  const info = fundsInfo(db, env, amountCents);
  if (info.missingCents > 0) {
    throw new AppError(
      ERR.INSUFFICIENT_FUNDS,
      `Solde insuffisant dans « ${env.name} » : il manque ${money(info.missingCents)}`,
      info,
    );
  }
  return info;
}

// ---------------------------------------------------------------- operations

/** { amountCents, opDate, reason, reference } valides. La date vaut aujourd'hui si absente (US-13). */
function parseOpInput(src) {
  return {
    amountCents: positiveCents(src.amountCents, 'Le montant'),
    opDate: isEmpty(src.opDate) ? today() : isoDate(src.opDate, 'La date'),
    reason: optText(src.reason, 'Le motif', 300),
    reference: optText(src.reference, 'La reference', 100),
  };
}

function insertOperation(db, o) {
  const row = {
    type: o.type,
    op_date: o.opDate,
    amount_cents: o.amountCents,
    envelope_id: o.envelopeId ?? null,
    from_envelope_id: o.fromEnvelopeId ?? null,
    to_envelope_id: o.toEnvelopeId ?? null,
    reason: o.reason ?? null,
    reference: o.reference ?? null,
    loan_id: o.loanId ?? null,
    split_group: o.splitGroup ?? null,
  };
  return Number(db.prepare(
    `INSERT INTO operations (type, op_date, amount_cents, envelope_id, from_envelope_id, to_envelope_id, reason, reference, loan_id, split_group)
     VALUES (@type, @op_date, @amount_cents, @envelope_id, @from_envelope_id, @to_envelope_id, @reason, @reference, @loan_id, @split_group)`,
  ).run(row).lastInsertRowid);
}

const SELECT_OP = `
  SELECT o.*, e.name AS envelope_name, f.name AS from_name, t.name AS to_name
  FROM operations o
  LEFT JOIN envelopes e ON e.id = o.envelope_id
  LEFT JOIN envelopes f ON f.id = o.from_envelope_id
  LEFT JOIN envelopes t ON t.id = o.to_envelope_id`;

function toOperation(r) {
  return {
    id: r.id,
    type: r.type,
    opDate: r.op_date,
    amountCents: r.amount_cents,
    envelopeId: r.envelope_id,
    envelopeName: r.envelope_name,
    fromEnvelopeId: r.from_envelope_id,
    fromEnvelopeName: r.from_name,
    toEnvelopeId: r.to_envelope_id,
    toEnvelopeName: r.to_name,
    reason: r.reason,
    reference: r.reference,
    loanId: r.loan_id,
    splitGroup: r.split_group,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

function loadOperation(db, id) {
  const r = db.prepare(`${SELECT_OP} WHERE o.id = ?`).get(checkId(id, 'Operation'));
  if (!r) throw new AppError(ERR.NOT_FOUND, `Operation ${id} introuvable`);
  return toOperation(r);
}

// ------------------------------------------------------------------- emprunts

const SELECT_LOAN = `
  SELECT l.*, le.name AS lender_name, be.name AS borrower_name,
         l.initial_cents - l.repaid_cents AS remaining_cents,
         (SELECT MIN(o.op_date) FROM operations o WHERE o.loan_id = l.id AND o.type = 'LOAN') AS loan_date
  FROM loans l
  JOIN envelopes le ON le.id = l.lender_envelope_id
  JOIN envelopes be ON be.id = l.borrower_envelope_id`;

function toLoan(r) {
  return {
    id: r.id,
    lenderEnvelopeId: r.lender_envelope_id,
    lenderName: r.lender_name,
    borrowerEnvelopeId: r.borrower_envelope_id,
    borrowerName: r.borrower_name,
    initialCents: r.initial_cents,
    repaidCents: r.repaid_cents,
    remainingCents: r.remaining_cents,
    status: r.cancellation_reason ? 'CANCELLED' : r.status,
    cancellationReason: r.cancellation_reason ?? null,
    origin: r.origin,
    loanDate: r.loan_date,
    createdAt: r.created_at,
    closedAt: r.closed_at,
  };
}

function loadLoan(db, id) {
  const r = db.prepare(`${SELECT_LOAN} WHERE l.id = ?`).get(checkId(id, 'Emprunt'));
  if (!r) throw new AppError(ERR.NOT_FOUND, `Emprunt ${id} introuvable`);
  return toLoan(r);
}

function loadRepayments(db, loanId) {
  return db.prepare(
    `SELECT id, op_date AS opDate, amount_cents AS amountCents, reason, created_at AS createdAt
     FROM operations WHERE loan_id = ? AND type = 'REPAYMENT' ORDER BY op_date, id`,
  ).all(loanId);
}

/** Ecrit la ligne loans + l'operation LOAN (RM-04). A appeler DANS une transaction. */
function createLoanRows(db, { lender, borrower, amountCents, opDate, reason, origin = 'MANUAL' }) {
  const loanId = Number(db.prepare(
    'INSERT INTO loans (lender_envelope_id, borrower_envelope_id, initial_cents, origin) VALUES (?, ?, ?, ?)',
  ).run(lender.id, borrower.id, amountCents, origin).lastInsertRowid);
  const operationId = insertOperation(db, {
    type: 'LOAN',
    opDate,
    amountCents,
    fromEnvelopeId: lender.id,
    toEnvelopeId: borrower.id,
    loanId,
    reason: reason || `Emprunt ${lender.name} -> ${borrower.name}`,
  });
  return { loanId, operationId };
}

const newSplitGroup = () => `SPLIT-${crypto.randomUUID()}`;

module.exports = {
  isEmpty, obj, optText, checkId, money, nowIso,
  getEnvelope, getActiveEnvelope, balanceOf, fundsInfo, assertFunds,
  parseOpInput, insertOperation, loadOperation,
  loadLoan, loadRepayments, toLoan, SELECT_LOAN, createLoanRows, newSplitGroup,
};
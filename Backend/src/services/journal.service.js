'use strict';
// M7 · Journal general
// PROPRIETAIRE : Personne B — seul(e) a modifier ce fichier.
// Tables ECRITES : (aucune : lecture seule)
// Tables LUES    : operations, envelopes, attachments (compteur)
// Contrat : chaque fonction renvoie { ok: true, data } ou { ok: false, code, message } (voir utils/result.js).
const { ERR, AppError, run } = require('../utils/result');
const { explicitPeriod } = require('../b-lib/period');
const { pick, toPositiveInt } = require('../b-lib/check');

const TYPES = { IN: 'Entrée', OUT: 'Sortie', TRANSFER: 'Permutation', LOAN: 'Emprunt', REPAYMENT: 'Remboursement' };

const FROM_SQL = `
  FROM operations o
  LEFT JOIN envelopes e  ON e.id  = o.envelope_id
  LEFT JOIN envelopes ef ON ef.id = o.from_envelope_id
  LEFT JOIN envelopes et ON et.id = o.to_envelope_id`;

/**
 * filters : { start?, end?, mode?, ref?, period?: 'settings', envelope_id?, type?, q? }
 * Sans aucune periode, le journal n'est PAS limite par date.
 */
function normalize(filters = {}) {
  const f = {};
  const p = explicitPeriod(filters);
  if (p) { f.start = p.start; f.end = p.end; }
  const env = pick(filters, 'envelope_id', 'envelopeId');
  if (env !== undefined && env !== null && env !== '') f.envelope_id = toPositiveInt(env, 'envelope_id');
  if (filters.type) {
    if (!TYPES[filters.type]) throw new AppError(ERR.VALIDATION, "Type d'opération invalide.");
    f.type = filters.type;
  }
  if (typeof filters.q === 'string' && filters.q.trim() !== '') f.q = filters.q.trim();
  return f;
}

function buildWhere(f) {
  const where = [];
  const params = {};
  if (f.start) { where.push('o.op_date >= @start'); params.start = f.start; }
  if (f.end) { where.push('o.op_date <= @end'); params.end = f.end; }
  if (f.envelope_id) {
    where.push('(o.envelope_id = @env OR o.from_envelope_id = @env OR o.to_envelope_id = @env)');
    params.env = f.envelope_id;
  }
  if (f.type) { where.push('o.type = @type'); params.type = f.type; }
  if (f.q) {
    where.push(`(o.reason LIKE @q ESCAPE '\\' OR o.reference LIKE @q ESCAPE '\\'
      OR e.name LIKE @q ESCAPE '\\' OR ef.name LIKE @q ESCAPE '\\' OR et.name LIKE @q ESCAPE '\\')`);
    params.q = `%${f.q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
  }
  return { sql: where.length ? `WHERE ${where.join(' AND ')}` : '', params };
}

/** US-27, 28, 29 — periode, enveloppe, type, texte -> lignes triees par date decroissante. page = { page, pageSize } */
function listOperations(filters = {}, page = {}) {
  return run((db) => {
    const f = normalize(filters);
    const pageNo = Math.max(1, parseInt(page.page, 10) || 1);
    const pageSize = Math.min(200, Math.max(1, parseInt(page.pageSize, 10) || 20));
    const { sql, params } = buildWhere(f);
    const total = db.prepare(`SELECT COUNT(*) AS n ${FROM_SQL} ${sql}`).get(params).n;
    const items = db.prepare(`
      SELECT o.id, o.type, o.op_date, o.amount_cents, o.envelope_id, o.from_envelope_id, o.to_envelope_id,
             o.reason, o.reference, o.loan_id, o.split_group, o.created_at, o.updated_at,
             e.name AS envelope_name, ef.name AS from_envelope_name, et.name AS to_envelope_name,
             (SELECT COUNT(*) FROM attachments a WHERE a.operation_id = o.id) AS attachments_count
      ${FROM_SQL} ${sql}
      ORDER BY o.op_date DESC, o.id DESC
      LIMIT @limit OFFSET @offset`).all({ ...params, limit: pageSize, offset: (pageNo - 1) * pageSize });
    return { items, page: pageNo, pageSize, total, totalPages: Math.max(1, Math.ceil(total / pageSize)) };
  });
}

/** US-28 — memes filtres -> total entrees, total sorties, nombre (les permutations n'y comptent pas : neutres pour le coffre) */
function getJournalTotals(filters = {}) {
  return run((db) => {
    const { sql, params } = buildWhere(normalize(filters));
    return db.prepare(`
      SELECT COALESCE(SUM(CASE WHEN o.type = 'IN'  THEN o.amount_cents END), 0) AS total_in_cents,
             COALESCE(SUM(CASE WHEN o.type = 'OUT' THEN o.amount_cents END), 0) AS total_out_cents,
             COUNT(*) AS count
      ${FROM_SQL} ${sql}`).get(params);
  });
}

/** US-28 — -> enveloppes et types disponibles pour les listes */
function getFilterOptions() {
  return run((db) => ({
    envelopes: db.prepare('SELECT id, name, is_archived FROM envelopes ORDER BY is_archived, name').all(),
    types: Object.entries(TYPES).map(([value, label]) => ({ value, label })),
  }));
}

module.exports = { listOperations, getJournalTotals, getFilterOptions };

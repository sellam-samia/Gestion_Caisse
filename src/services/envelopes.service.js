'use strict';
// M1 · Enveloppes
// PROPRIETAIRE : Personne A — seul(e) a modifier ce fichier.
// Tables ECRITES : envelopes
// Tables LUES    : operations, loans, v_envelope_balances, app_settings (via core.getSettings)
// Contrat : chaque fonction renvoie { ok: true, data } ou { ok: false, code, message } (voir utils/result.js).
// Montants en centimes (entiers). Le solde n'est JAMAIS stocke : il vient de la vue v_envelope_balances.
const { ERR, AppError, run, runTx } = require('../utils/result');
const { requireText, integerCents, nowIso } = require('../utils/validate');
const core = require('./core.service'); // getSettings

// ---------------------------------------------------------------------------
// Outils internes (non exportes)
// ---------------------------------------------------------------------------

const SELECT_ENVELOPE = `
  SELECT e.*, b.income_cents, b.expense_cents, b.received_cents, b.sent_cents, b.balance_cents,
    (SELECT COALESCE(SUM(l.initial_cents - l.repaid_cents), 0) FROM loans l
       WHERE l.borrower_envelope_id = e.id AND l.status <> 'REPAID') AS borrowed_cents,
    (SELECT COALESCE(SUM(l.initial_cents - l.repaid_cents), 0) FROM loans l
       WHERE l.lender_envelope_id = e.id AND l.status <> 'REPAID') AS lent_cents,
    (SELECT COUNT(*) FROM loans l
       WHERE (l.borrower_envelope_id = e.id OR l.lender_envelope_id = e.id) AND l.status <> 'REPAID') AS active_loans
  FROM envelopes e
  JOIN v_envelope_balances b ON b.envelope_id = e.id`;

/** Ligne SQL -> objet envoye a l'ecran (camelCase). */
function toEnvelope(row, alertsEnabled) {
  const threshold = row.alert_threshold_cents;
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    targetCents: row.target_cents,
    initialCents: row.initial_cents,
    color: row.color,
    icon: row.icon,
    alertThresholdCents: threshold,
    isArchived: row.is_archived === 1,
    archivedAt: row.archived_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    balanceCents: row.balance_cents,
    // US-20 : pastille « Seuil bas » seulement si les alertes sont activees et qu'un seuil existe
    lowBalance: alertsEnabled && threshold !== null && row.balance_cents < threshold,
    // Emprunts non soldes : ce que cette enveloppe doit / ce qu'on lui doit
    borrowedCents: row.borrowed_cents,
    lentCents: row.lent_cents,
    activeLoans: row.active_loans,
  };
}

function checkId(id) {
  if (!Number.isInteger(id) || id <= 0) throw new AppError(ERR.VALIDATION, 'identifiant d\'enveloppe invalide');
  return id;
}

function loadRow(db, id) {
  const row = db.prepare(`${SELECT_ENVELOPE} WHERE e.id = ?`).get(checkId(id));
  if (!row) throw new AppError(ERR.NOT_FOUND, `Enveloppe ${id} introuvable`);
  return row;
}

function loadEnvelope(db, id) {
  return toEnvelope(loadRow(db, id), core.getSettings().alerts_enabled === 1);
}

// Champs optionnels : null / undefined / '' = pas de valeur.
const isEmpty = (v) => v === undefined || v === null || v === '';

function optText(v, field, max) {
  if (isEmpty(v)) return null;
  if (typeof v !== 'string') throw new AppError(ERR.VALIDATION, `${field} : texte attendu`);
  if (v.trim().length > max) throw new AppError(ERR.VALIDATION, `${field} : ${max} caracteres maximum`);
  return v.trim();
}

function optCents(v, field) {
  if (isEmpty(v)) return null;
  integerCents(v, field);
  if (v < 0) throw new AppError(ERR.VALIDATION, `${field} ne peut pas etre negatif`);
  return v;
}

// Un validateur par champ modifiable : patch cle camelCase -> [colonne SQL, validateur]
const FIELDS = {
  name: ['name', (v) => requireText(v, 'Le nom', 100)],
  description: ['description', (v) => optText(v, 'La description', 500)],
  targetCents: ['target_cents', (v) => optCents(v, 'Le budget cible')],
  initialCents: ['initial_cents', (v) => { if (isEmpty(v)) return 0; return optCents(v, 'Le solde initial'); }],
  color: ['color', (v) => optText(v, 'La couleur', 30)],
  icon: ['icon', (v) => optText(v, 'L\'icone', 30)],
  alertThresholdCents: ['alert_threshold_cents', (v) => optCents(v, 'Le seuil d\'alerte')],
};

function assertNameFree(db, name, exceptId) {
  const dup = db.prepare('SELECT id FROM envelopes WHERE name = ? COLLATE NOCASE AND id <> ?').get(name, exceptId ?? 0);
  if (dup) throw new AppError(ERR.VALIDATION, `Une enveloppe nommee « ${name} » existe deja`);
}

// ---------------------------------------------------------------------------
// Fonctions publiques
// ---------------------------------------------------------------------------

/** US-07 — nom, description, targetCents, initialCents, color, icon, alertThresholdCents -> enveloppe */
function createEnvelope(input) {
  return runTx((db) => {
    const src = input && typeof input === 'object' ? input : {};
    const v = {};
    for (const [key, [col, check]] of Object.entries(FIELDS)) v[col] = check(src[key]);
    assertNameFree(db, v.name);
    const id = db.prepare(
      `INSERT INTO envelopes (name, description, target_cents, initial_cents, color, icon, alert_threshold_cents)
       VALUES (@name, @description, @target_cents, @initial_cents, @color, @icon, @alert_threshold_cents)`,
    ).run(v).lastInsertRowid;
    return loadEnvelope(db, Number(id));
  });
}

/** US-08 — champs modifiables -> enveloppe ; initialCents refuse s'il existe des operations */
function updateEnvelope(id, patch) {
  return runTx((db) => {
    const current = loadRow(db, id);
    const src = patch && typeof patch === 'object' ? patch : {};
    const changes = {};
    for (const [key, [col, check]] of Object.entries(FIELDS)) {
      if (Object.prototype.hasOwnProperty.call(src, key)) changes[col] = check(src[key]);
    }
    if (Object.keys(changes).length === 0) throw new AppError(ERR.VALIDATION, 'Aucun champ a modifier');

    if ('name' in changes) assertNameFree(db, changes.name, id);

    if ('initial_cents' in changes && changes.initial_cents !== current.initial_cents) {
      const n = db.prepare(
        'SELECT COUNT(*) AS n FROM operations WHERE envelope_id = @id OR from_envelope_id = @id OR to_envelope_id = @id',
      ).get({ id }).n;
      if (n > 0) throw new AppError(ERR.VALIDATION, 'Le solde initial ne peut plus etre modifie : cette enveloppe a deja des operations');
    }

    const sets = Object.keys(changes).map((c) => `${c} = @${c}`).join(', ');
    db.prepare(`UPDATE envelopes SET ${sets}, updated_at = @updated_at WHERE id = @id`)
      .run({ ...changes, updated_at: nowIso(), id });
    return loadEnvelope(db, id);
  });
}

/** US-09 — id -> enveloppe archivee (historique et solde conserves) */
function archiveEnvelope(id) {
  return runTx((db) => {
    const row = loadRow(db, id);
    if (row.is_archived === 0) {
      const now = nowIso();
      db.prepare('UPDATE envelopes SET is_archived = 1, archived_at = ?, updated_at = ? WHERE id = ?').run(now, now, id);
    }
    return loadEnvelope(db, id);
  });
}

/** US-10 — id -> enveloppe active */
function unarchiveEnvelope(id) {
  return runTx((db) => {
    const row = loadRow(db, id);
    if (row.is_archived === 1) {
      db.prepare('UPDATE envelopes SET is_archived = 0, archived_at = NULL, updated_at = ? WHERE id = ?').run(nowIso(), id);
    }
    return loadEnvelope(db, id);
  });
}

/** US-05, 10, 20 — filtre -> liste avec solde, totaux, emprunts en cours, drapeau seuil bas */
function listEnvelopes({ archived = false } = {}) {
  return run((db) => {
    const alertsEnabled = core.getSettings().alerts_enabled === 1;
    const rows = db.prepare(
      `${SELECT_ENVELOPE} WHERE e.is_archived = ? ORDER BY ${archived ? 'e.archived_at DESC, e.id DESC' : 'e.id'}`,
    ).all(archived ? 1 : 0);
    return rows.map((r) => ({
      ...toEnvelope(r, alertsEnabled),
      totalInCents: r.income_cents,
      totalOutCents: r.expense_cents,
    }));
  });
}

/** US-11 — id -> solde initial, total entrees, total sorties, solde actuel, emprunts et prets actifs */
function getEnvelopeDetail(id) {
  return run((db) => {
    const row = loadRow(db, id);
    const alertsEnabled = core.getSettings().alerts_enabled === 1;
    const loanSql = (side, otherSide) => `
      SELECT l.id AS loanId, l.${otherSide}_envelope_id AS otherEnvelopeId, o.name AS otherEnvelopeName,
             l.initial_cents AS initialCents, l.repaid_cents AS repaidCents,
             l.initial_cents - l.repaid_cents AS remainingCents,
             l.status, l.origin, l.created_at AS createdAt
      FROM loans l JOIN envelopes o ON o.id = l.${otherSide}_envelope_id
      WHERE l.${side}_envelope_id = ? AND l.status <> 'REPAID'
      ORDER BY l.created_at, l.id`;
    return {
      ...toEnvelope(row, alertsEnabled),
      totalInCents: row.income_cents,      // entrees (type IN)
      totalOutCents: row.expense_cents,    // sorties (type OUT)
      receivedCents: row.received_cents,   // recu d'autres enveloppes (permutations, emprunts, remboursements)
      sentCents: row.sent_cents,           // envoye vers d'autres enveloppes
      borrowed: db.prepare(loanSql('borrower', 'lender')).all(id), // dettes de cette enveloppe
      lent: db.prepare(loanSql('lender', 'borrower')).all(id),     // prets de cette enveloppe
    };
  });
}

/** US-03, 05 — id -> solde en centimes */
function getEnvelopeBalance(id) {
  return run((db) => ({ envelopeId: checkId(id), balanceCents: loadRow(db, id).balance_cents }));
}

/** US-03 — -> soldes de toutes les enveloppes (archivees incluses : elles comptent dans le total) */
function getAllBalances() {
  return run((db) => db.prepare(
    'SELECT envelope_id AS envelopeId, name, is_archived AS isArchived, balance_cents AS balanceCents FROM v_envelope_balances ORDER BY envelope_id',
  ).all().map((r) => ({ ...r, isArchived: r.isArchived === 1 })));
}

module.exports = {
  createEnvelope,
  updateEnvelope,
  archiveEnvelope,
  unarchiveEnvelope,
  listEnvelopes,
  getEnvelopeDetail,
  getEnvelopeBalance,
  getAllBalances,
};
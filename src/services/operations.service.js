'use strict';
// M2 · Operations
// PROPRIETAIRE : Personne A — seul(e) a modifier ce fichier.
// Tables ECRITES : operations
// Tables LUES    : envelopes, attachments, app_settings (via getSettings)
// Contrat : chaque fonction renvoie { ok: true, data } ou { ok: false, code, message } (voir utils/result.js).
// Montants en centimes (entiers), dates AAAA-MM-JJ. Erreur metier : throw new AppError(ERR.xxx, 'message') dans run()/runTx().
const { ERR, AppError, run, runTx } = require('../utils/result');
const { positiveCents, isoDate, nowIso } = require('../utils/validate');
const L = require('../utils/ledger');

const LINKED_TYPES = ['TRANSFER', 'LOAN', 'REPAYMENT']; // liees a des permutations / emprunts

/** Operation + solde actuel de son enveloppe (pour rafraichir l'ecran sans second appel). */
function withBalance(db, opId) {
  const op = L.loadOperation(db, opId);
  return op.envelopeId ? { ...op, envelopeBalanceCents: L.balanceOf(db, op.envelopeId) } : op;
}

/** US-13 — envelopeId, amountCents > 0, opDate, reason, reference -> operation */
function addIncome(input) {
  return runTx((db) => {
    const src = L.obj(input);
    const env = L.getActiveEnvelope(db, src.envelopeId);
    const o = L.parseOpInput(src);
    const id = L.insertOperation(db, { type: 'IN', envelopeId: env.id, ...o });
    return withBalance(db, id);
  });
}

/** US-14, 21 — memes champs -> operation, ou erreur INSUFFICIENT_FUNDS avec le manque (details.missingCents) */
function addExpense(input) {
  return runTx((db) => {
    const src = L.obj(input);
    const env = L.getActiveEnvelope(db, src.envelopeId);
    const o = L.parseOpInput(src);
    L.assertFunds(db, env, o.amountCents); // sinon : l'ecran propose les 3 solutions (module M4)
    const id = L.insertOperation(db, { type: 'OUT', envelopeId: env.id, ...o });
    return withBalance(db, id);
  });
}

/**
 * US-17 — montant, date, enveloppe, motif, reference -> operation
 * Entrees/sorties : tous les champs. Permutations et emprunts : date, motif et reference seulement
 * (le montant et les enveloppes sont lies aux dettes).
 */
function updateOperation(id, patch) {
  return runTx((db) => {
    const cur = db.prepare('SELECT * FROM operations WHERE id = ?').get(L.checkId(id, 'Operation'));
    if (!cur) throw new AppError(ERR.NOT_FOUND, `Operation ${id} introuvable`);
    const src = L.obj(patch);
    const has = (k) => Object.prototype.hasOwnProperty.call(src, k);
    const set = {};
    const linked = LINKED_TYPES.includes(cur.type);

    if (linked) {
      if ((has('amountCents') && src.amountCents !== cur.amount_cents) || (has('envelopeId') && !L.isEmpty(src.envelopeId))) {
        throw new AppError(ERR.VALIDATION, 'Cette operation est liee a une permutation ou a un emprunt : seuls la date, le motif et la reference sont modifiables');
      }
    } else {
      if (has('amountCents')) set.amount_cents = positiveCents(src.amountCents, 'Le montant');
      if (has('envelopeId')) {
        if (src.envelopeId !== cur.envelope_id) set.envelope_id = L.getActiveEnvelope(db, src.envelopeId).id;
      }
    }
    if (has('opDate')) set.op_date = isoDate(src.opDate, 'La date');
    if (has('reason')) set.reason = L.optText(src.reason, 'Le motif', 300);
    if (has('reference')) set.reference = L.optText(src.reference, 'La reference', 100);

    if (Object.keys(set).length === 0) throw new AppError(ERR.VALIDATION, 'Aucun champ a modifier');
    const sets = Object.keys(set).map((c) => `${c} = @${c}`).join(', ');
    db.prepare(`UPDATE operations SET ${sets}, updated_at = @updated_at WHERE id = @id`)
      .run({ ...set, updated_at: nowIso(), id });
    // RM-09 : aucun solde a recalculer, la vue v_envelope_balances le fait seule.
    return withBalance(db, id);
  });
}

/**
 * US-18 — id -> { id, deleted, attachmentsRemoved }
 * Les lignes attachments partent en cascade (cle etrangere) ; B supprime ensuite les fichiers
 * orphelins avec purgeOrphanAttachmentFiles (M8). Aucun appel vers le module de B.
 */
function deleteOperation(id) {
  return runTx((db) => {
    const cur = db.prepare('SELECT id, type FROM operations WHERE id = ?').get(L.checkId(id, 'Operation'));
    if (!cur) throw new AppError(ERR.NOT_FOUND, `Operation ${id} introuvable`);
    if (cur.type === 'LOAN' || cur.type === 'REPAYMENT') {
      throw new AppError(ERR.VALIDATION, 'Un emprunt ou un remboursement ne peut pas etre supprime (annulation d\'emprunt non prevue)');
    }
    const n = db.prepare('SELECT COUNT(*) AS n FROM attachments WHERE operation_id = ?').get(id).n;
    db.prepare('DELETE FROM operations WHERE id = ?').run(id);
    return { id, deleted: true, attachmentsRemoved: n };
  });
}

/** US-17 — id -> operation avec ses lignes de justificatifs (lecture SQL) */
function getOperation(id) {
  return run((db) => {
    const op = L.loadOperation(db, id);
    const attachments = db.prepare(
      `SELECT id, original_name AS originalName, stored_path AS storedPath, mime, size_bytes AS sizeBytes, created_at AS createdAt
       FROM attachments WHERE operation_id = ? ORDER BY id`,
    ).all(id);
    return { ...op, attachments };
  });
}

module.exports = {
  addIncome,
  addExpense,
  updateOperation,
  deleteOperation,
  getOperation,
};
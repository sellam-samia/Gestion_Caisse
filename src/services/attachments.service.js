'use strict';
// M8 · Justificatifs (JPG, PNG, PDF)
// PROPRIETAIRE : Personne B — seul(e) a modifier ce fichier.
// Tables ECRITES : attachments
// Tables LUES    : operations (existence)
// Contrat : chaque fonction renvoie { ok: true, data } ou { ok: false, code, message } (voir utils/result.js).
// Les fichiers sont copies dans ATTACHMENTS_DIR/op_<id>/ ; stored_path est RELATIF a ATTACHMENTS_DIR (sauvegardes portables).
const fs = require('fs');
const path = require('path');
const { getDb } = require('../config/database');
const { ERR, AppError, run, runTx } = require('../utils/result');
const { toPositiveInt } = require('../b-lib/check');
const { ATTACHMENTS_DIR } = require('../b-lib/paths');

const MIME = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.pdf': 'application/pdf' };
const MAX_BYTES = 10 * 1024 * 1024;

const safeName = (name) => path.basename(name).replace(/[^\w.\-]+/g, '_').slice(0, 80) || 'fichier';

/** Chemin absolu d'un fichier stocke ; refuse tout ce qui sort du dossier des justificatifs. */
function absolutePath(storedPath) {
  const root = path.resolve(ATTACHMENTS_DIR);
  const abs = path.resolve(root, storedPath);
  if (!abs.startsWith(root + path.sep)) throw new AppError(ERR.FILE_ERROR, 'Chemin de fichier invalide.');
  return abs;
}

function getById(id) {
  return getDb().prepare('SELECT * FROM attachments WHERE id = ?').get(id);
}

/** US-15 — verifie que l'operation existe (lecture SQL), copie le fichier, insere attachments */
function attachFile(operationId, sourcePath, originalName) {
  return runTx((db) => {
    const opId = toPositiveInt(operationId, 'operationId');
    if (!db.prepare('SELECT 1 FROM operations WHERE id = ?').get(opId)) throw new AppError(ERR.NOT_FOUND, 'Opération introuvable.');
    if (!sourcePath || !fs.existsSync(sourcePath) || !fs.statSync(sourcePath).isFile()) {
      throw new AppError(ERR.FILE_ERROR, 'Fichier source introuvable.');
    }
    const name = originalName || path.basename(sourcePath);
    const ext = path.extname(name).toLowerCase();
    if (!MIME[ext]) throw new AppError(ERR.VALIDATION, 'Format non accepté (JPG, PNG ou PDF uniquement).');
    const size = fs.statSync(sourcePath).size;
    if (size === 0) throw new AppError(ERR.FILE_ERROR, 'Le fichier est vide.');
    if (size > MAX_BYTES) throw new AppError(ERR.VALIDATION, 'Fichier trop volumineux (10 Mo maximum).');

    const rel = path.posix.join(`op_${opId}`, `${Date.now()}_${safeName(name)}`);
    const dest = absolutePath(rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(sourcePath, dest);
    try {
      const info = db.prepare(`INSERT INTO attachments (operation_id, original_name, stored_path, mime, size_bytes)
        VALUES (?, ?, ?, ?, ?)`).run(opId, path.basename(name), rel, MIME[ext], size);
      return getById(info.lastInsertRowid);
    } catch (e) {
      fs.rmSync(dest, { force: true }); // ne laisse pas de fichier sans ligne
      throw e;
    }
  });
}

/** US-15 — -> liste des justificatifs d'une operation */
function listAttachments(operationId) {
  return run((db) => db.prepare('SELECT * FROM attachments WHERE operation_id = ? ORDER BY id').all(toPositiveInt(operationId, 'operationId')));
}

/** US-15 — -> chemin absolu (+ nom, type) pour ouvrir le fichier */
function openAttachment(id) {
  return run(() => {
    const a = getById(toPositiveInt(id, 'id'));
    if (!a) throw new AppError(ERR.NOT_FOUND, 'Justificatif introuvable.');
    const abs = absolutePath(a.stored_path);
    if (!fs.existsSync(abs)) throw new AppError(ERR.FILE_ERROR, 'Le fichier du justificatif est introuvable sur le disque.');
    return { path: abs, original_name: a.original_name, mime: a.mime };
  });
}

/** US-15 — supprime la ligne et le fichier */
function removeAttachment(id) {
  return runTx((db) => {
    const a = getById(toPositiveInt(id, 'id'));
    if (!a) throw new AppError(ERR.NOT_FOUND, 'Justificatif introuvable.');
    db.prepare('DELETE FROM attachments WHERE id = ?').run(a.id);
    fs.rmSync(absolutePath(a.stored_path), { force: true });
    return { removed_id: a.id };
  });
}

/** US-18 — supprime les fichiers sans ligne attachments (apres la suppression d'une operation par A) */
function purgeOrphanAttachmentFiles() {
  return run((db) => {
    if (!fs.existsSync(ATTACHMENTS_DIR)) return { deleted: 0 };
    const known = new Set(db.prepare('SELECT stored_path FROM attachments').all().map((r) => path.resolve(ATTACHMENTS_DIR, r.stored_path)));
    let deleted = 0;
    for (const entry of fs.readdirSync(ATTACHMENTS_DIR, { withFileTypes: true })) {
      const full = path.join(ATTACHMENTS_DIR, entry.name);
      if (entry.isDirectory()) {
        for (const f of fs.readdirSync(full)) {
          const fp = path.join(full, f);
          if (!known.has(fp)) { fs.rmSync(fp, { recursive: true, force: true }); deleted += 1; }
        }
        if (fs.readdirSync(full).length === 0) fs.rmdirSync(full);
      } else if (!known.has(full) && entry.name !== '.gitkeep') {
        fs.rmSync(full, { force: true });
        deleted += 1;
      }
    }
    return { deleted };
  });
}

module.exports = { attachFile, listAttachments, openAttachment, removeAttachment, purgeOrphanAttachmentFiles };

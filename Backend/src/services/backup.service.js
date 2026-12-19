'use strict';
// M11 · Sauvegarde et restauration
// PROPRIETAIRE : Personne B — seul(e) a modifier ce fichier.
// Tables ECRITES : backup_log
// Tables LUES    : (la base entiere, copiee de facon coherente avec VACUUM INTO : la base est en WAL)
// Contrat : chaque fonction renvoie { ok: true, data } ou { ok: false, code, message } (voir utils/result.js).
// Une sauvegarde = caisse_AAAA-MM-JJ_HHMM.db  +  caisse_..._justificatifs/  +  caisse_..._logo/  (dossiers copies s'ils existent).
const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');
const { getDb, closeDb } = require('../config/database');
const { initDatabase } = require('../database/init');
const { ERR, AppError, ok, fail, run } = require('../utils/result');
const core = require('./core.service'); // getSettings, getTotalBalance, resolvePeriod
const { purgeOrphanAttachmentFiles } = require('./attachments.service');
const { DB_PATH, BACKUPS_DIR, ATTACHMENTS_DIR, LOGO_DIR } = require('../b-lib/paths');

const REQUIRED_TABLES = ['app_settings', 'envelopes', 'operations', 'loans', 'attachments', 'cash_counts', 'backup_log'];

function stamp(withSeconds = false) {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  const base = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}`;
  return withSeconds ? base + p(d.getSeconds()) : base;
}

const base = (dbFile) => dbFile.replace(/\.db$/i, '');
const attachmentsFolderFor = (dbFile) => `${base(dbFile)}_justificatifs`;
const logoFolderFor = (dbFile) => `${base(dbFile)}_logo`;
const hasFiles = (dir) => fs.existsSync(dir) && fs.readdirSync(dir).length > 0;

/** caisse_AAAA-MM-JJ_HHMM.db ; si le nom existe deja : ajoute les secondes, puis _2, _3... (une copie par sauvegarde, jamais d'ecrasement). */
function uniqueTarget(dir, prefix) {
  let candidate = path.join(dir, `${prefix}_${stamp()}.db`);
  if (!fs.existsSync(candidate)) return candidate;
  const withSeconds = `${prefix}_${stamp(true)}`;
  candidate = path.join(dir, `${withSeconds}.db`);
  for (let n = 2; fs.existsSync(candidate); n += 1) candidate = path.join(dir, `${withSeconds}_${n}.db`);
  return candidate;
}

function writeLog(row) {
  try {
    getDb().prepare(`INSERT INTO backup_log (kind, target_path, status, error_message, size_bytes)
      VALUES (@kind, @target_path, @status, @error_message, @size_bytes)`).run(row);
  } catch (e) {
    console.error('backup_log :', e.message); // un journal en panne ne doit pas bloquer la sauvegarde
  }
}

/** Copie coherente. Renvoie les infos ou lance AppError. Ecrit une ligne backup_log (sauf copie "avant restauration"). */
function doCopy(kind, destDir, prefix = 'caisse', log = true) {
  let target = null;
  try {
    if (!destDir || typeof destDir !== 'string') throw new AppError(ERR.VALIDATION, 'Dossier de destination requis.');
    fs.mkdirSync(destDir, { recursive: true });
    const dir = path.resolve(destDir);
    target = uniqueTarget(dir, prefix);
    getDb().exec(`VACUUM INTO '${target.replace(/'/g, "''")}'`);

    const attachmentsCopied = hasFiles(ATTACHMENTS_DIR);
    if (attachmentsCopied) fs.cpSync(ATTACHMENTS_DIR, attachmentsFolderFor(target), { recursive: true });
    if (hasFiles(LOGO_DIR)) fs.cpSync(LOGO_DIR, logoFolderFor(target), { recursive: true });

    const size = fs.statSync(target).size;
    if (log) writeLog({ kind, target_path: target, status: 'OK', error_message: null, size_bytes: size });
    return { file: target, file_name: path.basename(target), size_bytes: size, attachments_copied: attachmentsCopied };
  } catch (e) {
    if (target) fs.rmSync(target, { force: true });
    const isApp = e instanceof AppError;
    const message = isApp ? e.message : `Échec de la sauvegarde : ${e.message}`;
    if (log && !(isApp && e.code === ERR.VALIDATION)) writeLog({ kind, target_path: target, status: 'ERROR', error_message: message, size_bytes: null });
    throw isApp ? e : new AppError(ERR.FILE_ERROR, message);
  }
}

/** US-43 — copie coherente de la base et des justificatifs -> fichier + ligne backup_log (dossier par defaut : BACKUPS_DIR) */
function backupManual(destDir) {
  return run(() => doCopy('MANUAL', destDir || BACKUPS_DIR));
}

/** US-44 — meme copie vers auto_backup_dir ; erreurs capturees et remontees, jamais lancees */
function backupOnClose() {
  try {
    const s = core.getSettings();
    if (s.auto_backup_enabled !== 1) return ok({ skipped: true });
    return run(() => doCopy('AUTO', s.auto_backup_dir || BACKUPS_DIR));
  } catch (e) {
    return fail(ERR.DB_ERROR, `Sauvegarde automatique impossible : ${e.message}`);
  }
}

/** US-43 — -> derniere ligne backup_log en succes (ou null) */
function getLastBackup() {
  return run((db) => db.prepare("SELECT * FROM backup_log WHERE status = 'OK' ORDER BY id DESC LIMIT 1").get() || null);
}

/** US-43, 44 — -> historique des sauvegardes */
function listBackupLog() {
  return run((db) => db.prepare('SELECT * FROM backup_log ORDER BY id DESC').all());
}

/** -> { path, file_name } d'une sauvegarde journalisee (sert la route de telechargement) */
function getBackupFile(logId) {
  return run((db) => {
    const row = db.prepare('SELECT * FROM backup_log WHERE id = ?').get(Number(logId));
    if (!row || row.status !== 'OK' || !row.target_path) throw new AppError(ERR.NOT_FOUND, 'Sauvegarde introuvable.');
    if (!fs.existsSync(row.target_path)) throw new AppError(ERR.FILE_ERROR, 'Le fichier de sauvegarde a été déplacé ou supprimé.');
    return { path: row.target_path, file_name: path.basename(row.target_path) };
  });
}

/** Controle un fichier de sauvegarde sans toucher aux donnees actuelles. Renvoie le resume ou lance AppError. */
function checkBackupFile(filePath) {
  if (!filePath || typeof filePath !== 'string' || !fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
    throw new AppError(ERR.FILE_ERROR, 'Fichier de sauvegarde introuvable.');
  }
  const fd = fs.openSync(filePath, 'r');
  const header = Buffer.alloc(16);
  fs.readSync(fd, header, 0, 16, 0);
  fs.closeSync(fd);
  if (header.toString('latin1') !== 'SQLite format 3\u0000') {
    throw new AppError(ERR.FILE_ERROR, "Ce fichier n'est pas une sauvegarde valide (format SQLite attendu).");
  }
  let conn;
  try {
    conn = new Database(filePath, { readonly: true, fileMustExist: true });
    const integrity = conn.pragma('integrity_check', { simple: true });
    if (integrity !== 'ok') throw new AppError(ERR.FILE_ERROR, `Fichier corrompu : ${integrity}`);
    const tables = new Set(conn.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all().map((r) => r.name));
    const missing = REQUIRED_TABLES.filter((t) => !tables.has(t));
    if (missing.length) throw new AppError(ERR.FILE_ERROR, `Sauvegarde incompatible : tables manquantes (${missing.join(', ')}).`);
    return {
      envelopes_count: conn.prepare('SELECT COUNT(*) AS n FROM envelopes').get().n,
      operations_count: conn.prepare('SELECT COUNT(*) AS n FROM operations').get().n,
      schema_version: conn.pragma('user_version', { simple: true }),
      size_bytes: fs.statSync(filePath).size,
      has_attachments_folder: fs.existsSync(attachmentsFolderFor(filePath)),
    };
  } catch (e) {
    if (e instanceof AppError) throw e;
    throw new AppError(ERR.FILE_ERROR, `Fichier illisible : ${e.message}`);
  } finally {
    if (conn) conn.close();
  }
}

/** US-45 — verifie le format et PRAGMA integrity_check -> resume (enveloppes, operations) */
function validateBackupFile(filePath) {
  return run(() => checkBackupFile(filePath));
}

/** Remplace un dossier par une copie d'un autre (ou le vide si la source n'existe pas). */
function replaceFolder(target, source) {
  fs.rmSync(target, { recursive: true, force: true });
  if (source && fs.existsSync(source)) fs.cpSync(source, target, { recursive: true });
}

/** US-45 — exige confirmed = true ; sauvegarde l'etat actuel, ferme la base, remplace, rouvre. En cas d'echec : retour a l'etat precedent. */
function restoreBackup(filePath, confirmed) {
  return run(() => {
    if (confirmed !== true) throw new AppError(ERR.VALIDATION, 'Confirmation requise avant de remplacer les données existantes.');
    const summary = checkBackupFile(filePath);
    if (path.resolve(filePath) === path.resolve(DB_PATH)) throw new AppError(ERR.VALIDATION, 'Choisissez un fichier différent de la base actuelle.');

    let pre;
    try {
      pre = doCopy('MANUAL', BACKUPS_DIR, 'avant_restauration', false);
    } catch (e) {
      throw new AppError(ERR.FILE_ERROR, `Restauration annulée : sauvegarde de l'état actuel impossible (${e.message})`);
    }

    const reopen = () => { initDatabase(); };
    const rollback = () => {
      closeDb();
      for (const ext of ['-wal', '-shm', '-journal']) fs.rmSync(DB_PATH + ext, { force: true });
      fs.copyFileSync(pre.file, DB_PATH);
      replaceFolder(ATTACHMENTS_DIR, attachmentsFolderFor(pre.file));
      replaceFolder(LOGO_DIR, logoFolderFor(pre.file));
      reopen();
    };

    try {
      closeDb();
      for (const ext of ['-wal', '-shm', '-journal']) fs.rmSync(DB_PATH + ext, { force: true });
      fs.copyFileSync(filePath, DB_PATH);
      reopen(); // rouvre la base et applique les migrations manquantes
      replaceFolder(ATTACHMENTS_DIR, attachmentsFolderFor(filePath));
      replaceFolder(LOGO_DIR, logoFolderFor(filePath));
      purgeOrphanAttachmentFiles();
      return { restored_from: filePath, pre_restore_backup: pre.file, summary };
    } catch (e) {
      try { rollback(); } catch (e2) { console.error('Retour arrière impossible :', e2.message); }
      throw new AppError(ERR.FILE_ERROR, `Restauration échouée, état précédent rétabli : ${e.message}`);
    }
  });
}

module.exports = {
  backupManual,
  backupOnClose,
  getLastBackup,
  validateBackupFile,
  restoreBackup,
  listBackupLog,
  getBackupFile,
};

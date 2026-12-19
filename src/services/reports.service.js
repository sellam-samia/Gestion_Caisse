'use strict';
// M10 · Rapports et exports
// PROPRIETAIRE : Personne B — seul(e) a modifier ce fichier.
// Tables ECRITES : (aucune : lecture seule ; les fichiers vont dans <donnees>/exports)
// Tables LUES    : operations, envelopes, loans, cash_counts, v_envelope_balances
// Contrat : chaque fonction renvoie { ok: true, data } ou { ok: false, code, message } (voir utils/result.js).
// Les requetes de lecture sont ecrites ici : on n'appelle jamais les modules de A (M1 a M5).
// period = { start?, end? } ; sans periode on prend celle des reglages (US-37).
const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');
const ExcelJS = require('exceljs');
const { getDb } = require('../config/database');
const { ERR, AppError, run } = require('../utils/result');
const core = require('./core.service'); // getSettings, getTotalBalance, resolvePeriod
const { getLogoAbsolutePath } = require('./settings.service');
const { explicitPeriod, settingsPeriod } = require('../b-lib/period');
const { formatCents } = require('../b-lib/money');
const { toPositiveInt } = require('../b-lib/check');
const { EXPORTS_DIR } = require('../b-lib/paths');
const pdf = require('../b-lib/pdf');

const TYPE_LABEL = { IN: 'Entrée', OUT: 'Sortie', TRANSFER: 'Permutation', LOAN: 'Emprunt', REPAYMENT: 'Remboursement' };
const STATUS_LABEL = { ACTIVE: 'En cours', PARTIAL: 'Partiel', REPAID: 'Remboursé' };

// ------------------------------------------------------------------ utilitaires

const resolve = (periodInput) => explicitPeriod(periodInput || {}) || settingsPeriod();
const periodLabel = (p) => (p.start || p.end ? `Période : ${p.start || '...'} au ${p.end || '...'}` : 'Toutes périodes');

function stamp() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}

let counter = 0; // evite deux fichiers identiques dans la meme seconde
function newFile(prefix, ext) {
  fs.mkdirSync(EXPORTS_DIR, { recursive: true });
  counter += 1;
  const fileName = `${prefix}_${stamp()}_${counter}.${ext}`;
  return { fileName, filePath: path.join(EXPORTS_DIR, fileName) };
}

const fileResult = (fileName, filePath) => ({
  file_name: fileName, file: filePath, size_bytes: fs.statSync(filePath).size, url: `/api/reports/files/${fileName}`,
});

const opLabel = (o) => (o.type === 'IN' || o.type === 'OUT' ? (o.envelope_name || '') : `${o.from_envelope_name} -> ${o.to_envelope_name}`);

// ------------------------------------------------------------------ requetes de lecture

function range(start, end) {
  const parts = [];
  const params = {};
  if (start) { parts.push('o.op_date >= @start'); params.start = start; }
  if (end) { parts.push('o.op_date <= @end'); params.end = end; }
  return { sql: parts.length ? ` AND ${parts.join(' AND ')}` : '', params };
}

const OP_SELECT = `
  SELECT o.id, o.op_date, o.type, o.amount_cents, o.reason, o.reference,
         e.name AS envelope_name, ef.name AS from_envelope_name, et.name AS to_envelope_name
  FROM operations o
  LEFT JOIN envelopes e  ON e.id  = o.envelope_id
  LEFT JOIN envelopes ef ON ef.id = o.from_envelope_id
  LEFT JOIN envelopes et ON et.id = o.to_envelope_id`;

const q = {
  periodTotals(start, end) {
    const r = range(start, end);
    return getDb().prepare(`
      SELECT COALESCE(SUM(CASE WHEN o.type = 'IN'  THEN o.amount_cents END), 0) AS total_in_cents,
             COALESCE(SUM(CASE WHEN o.type = 'OUT' THEN o.amount_cents END), 0) AS total_out_cents
      FROM operations o WHERE 1 = 1 ${r.sql}`).get(r.params);
  },
  balances: () => getDb().prepare('SELECT * FROM v_envelope_balances ORDER BY is_archived, name').all(),
  envelope: (id) => getDb().prepare(`
    SELECT e.*, b.balance_cents FROM envelopes e JOIN v_envelope_balances b ON b.envelope_id = e.id WHERE e.id = ?`).get(id),
  envelopeTotals(id, start, end) {
    const r = range(start, end);
    return getDb().prepare(`
      SELECT COALESCE(SUM(CASE WHEN o.type = 'IN'  AND o.envelope_id = @id THEN o.amount_cents END), 0) AS in_cents,
             COALESCE(SUM(CASE WHEN o.type = 'OUT' AND o.envelope_id = @id THEN o.amount_cents END), 0) AS out_cents,
             COALESCE(SUM(CASE WHEN o.type IN ('TRANSFER','LOAN','REPAYMENT') AND o.to_envelope_id = @id THEN o.amount_cents END), 0) AS received_cents,
             COALESCE(SUM(CASE WHEN o.type IN ('TRANSFER','LOAN','REPAYMENT') AND o.from_envelope_id = @id THEN o.amount_cents END), 0) AS sent_cents
      FROM operations o
      WHERE (o.envelope_id = @id OR o.from_envelope_id = @id OR o.to_envelope_id = @id) ${r.sql}`).get({ id, ...r.params });
  },
  envelopeHistory(id, start, end) {
    const r = range(start, end);
    return getDb().prepare(`${OP_SELECT}
      WHERE (o.envelope_id = @id OR o.from_envelope_id = @id OR o.to_envelope_id = @id) ${r.sql}
      ORDER BY o.op_date, o.id`).all({ id, ...r.params });
  },
  operations(start, end) {
    const r = range(start, end);
    return getDb().prepare(`${OP_SELECT} WHERE 1 = 1 ${r.sql} ORDER BY o.op_date, o.id`).all(r.params);
  },
  loans: (includeHistory) => getDb().prepare(`
    SELECT l.id, el.name AS lender_name, eb.name AS borrower_name, l.initial_cents, l.repaid_cents,
           l.initial_cents - l.repaid_cents AS remaining_cents, l.status, l.origin, l.created_at, l.closed_at
    FROM loans l
    JOIN envelopes el ON el.id = l.lender_envelope_id
    JOIN envelopes eb ON eb.id = l.borrower_envelope_id
    ${includeHistory ? '' : "WHERE l.status IN ('ACTIVE','PARTIAL')"}
    ORDER BY l.id`).all(),
  repayments: () => getDb().prepare("SELECT loan_id, op_date, amount_cents FROM operations WHERE type = 'REPAYMENT' ORDER BY op_date, id").all(),
  cashCounts(start, end) {
    const parts = [];
    const params = {};
    if (start) { parts.push('date(counted_at) >= @start'); params.start = start; }
    if (end) { parts.push('date(counted_at) <= @end'); params.end = end; }
    return getDb().prepare(`SELECT * FROM cash_counts ${parts.length ? `WHERE ${parts.join(' AND ')}` : ''} ORDER BY counted_at`).all(params);
  },
};

// ------------------------------------------------------------------ PDF

/** US-39 — identite, logo, solde global, totaux entrees/sorties de la periode, soldes par enveloppe */
function generateGlobalPdf(periodInput) {
  return run(async () => {
    const period = resolve(periodInput);
    const s = core.getSettings();
    const fmt = (c) => formatCents(c, s);
    const totals = q.periodTotals(period.start, period.end);
    const { fileName, filePath } = newFile('releve_global', 'pdf');
    const { doc, done } = pdf.startPdf(filePath);

    pdf.drawHeader(doc, s, getLogoAbsolutePath());
    pdf.title(doc, 'Relevé global de la caisse', periodLabel(period));
    pdf.keyValue(doc, 'Solde global du coffre', fmt(core.getTotalBalance()));
    pdf.keyValue(doc, 'Total des entrées', fmt(totals.total_in_cents));
    pdf.keyValue(doc, 'Total des sorties', fmt(totals.total_out_cents));
    doc.moveDown(1);
    pdf.heading(doc, 'Soldes par enveloppe');
    pdf.table(doc,
      [{ label: 'Enveloppe', width: 3 }, { label: 'Statut', width: 1.2 }, { label: 'Solde actuel', width: 2, align: 'right' }],
      q.balances().map((b) => [b.name, b.is_archived ? 'Archivée' : 'Active', fmt(b.balance_cents)]));
    pdf.finish(doc);
    await done;
    return { ...fileResult(fileName, filePath), period };
  });
}

/** US-40 — solde initial, entrees, sorties, solde actuel, historique de l'enveloppe */
function generateEnvelopePdf(envelopeId, periodInput) {
  return run(async () => {
    const id = toPositiveInt(envelopeId, 'envelopeId');
    const env = q.envelope(id);
    if (!env) throw new AppError(ERR.NOT_FOUND, 'Enveloppe introuvable.');
    const period = resolve(periodInput);
    const s = core.getSettings();
    const fmt = (c) => formatCents(c, s);
    const t = q.envelopeTotals(id, period.start, period.end);
    const { fileName, filePath } = newFile(`releve_enveloppe_${id}`, 'pdf');
    const { doc, done } = pdf.startPdf(filePath);

    pdf.drawHeader(doc, s, getLogoAbsolutePath());
    pdf.title(doc, `Relevé de l'enveloppe « ${env.name} »`, periodLabel(period));
    pdf.keyValue(doc, 'Solde initial', fmt(env.initial_cents));
    pdf.keyValue(doc, 'Entrées de la période', fmt(t.in_cents));
    pdf.keyValue(doc, 'Sorties de la période', fmt(t.out_cents));
    pdf.keyValue(doc, 'Permutations reçues', fmt(t.received_cents));
    pdf.keyValue(doc, 'Permutations émises', fmt(t.sent_cents));
    pdf.keyValue(doc, 'Solde actuel', fmt(env.balance_cents));
    doc.moveDown(1);
    pdf.heading(doc, 'Historique des opérations');
    pdf.table(doc,
      [{ label: 'Date', width: 1.3 }, { label: 'Type', width: 1.5 }, { label: 'Détail', width: 2.5 }, { label: 'Motif', width: 2.5 }, { label: 'Montant', width: 1.8, align: 'right' }],
      q.envelopeHistory(id, period.start, period.end).map((o) => [o.op_date, TYPE_LABEL[o.type], opLabel(o), o.reason || '', fmt(o.amount_cents)]));
    pdf.finish(doc);
    await done;
    return { ...fileResult(fileName, filePath), period };
  });
}

/** US-41 — emprunts actifs (+ historique si includeHistory) : initiaux, remboursements, restants */
function generateLoansPdf(includeHistory = false) {
  return run(async () => {
    const include = includeHistory === true || includeHistory === 'true' || includeHistory === 1 || includeHistory === '1';
    const s = core.getSettings();
    const fmt = (c) => formatCents(c, s);
    const { fileName, filePath } = newFile('etat_emprunts', 'pdf');
    const { doc, done } = pdf.startPdf(filePath);
    const loans = q.loans(include);

    pdf.drawHeader(doc, s, getLogoAbsolutePath());
    pdf.title(doc, 'État des emprunts', include ? 'Emprunts en cours et historique' : 'Emprunts en cours');
    pdf.table(doc,
      [{ label: 'Prêteuse', width: 2 }, { label: 'Emprunteuse', width: 2 }, { label: 'Initial', width: 1.6, align: 'right' },
        { label: 'Remboursé', width: 1.6, align: 'right' }, { label: 'Restant', width: 1.6, align: 'right' }, { label: 'Statut', width: 1.3 }],
      loans.map((l) => [l.lender_name, l.borrower_name, fmt(l.initial_cents), fmt(l.repaid_cents), fmt(l.remaining_cents), STATUS_LABEL[l.status]]));
    if (include) {
      pdf.heading(doc, 'Remboursements effectués');
      const ids = new Set(loans.map((l) => l.id));
      pdf.table(doc,
        [{ label: 'Emprunt n°', width: 1 }, { label: 'Date', width: 1.5 }, { label: 'Montant', width: 1.5, align: 'right' }],
        q.repayments().filter((r) => ids.has(r.loan_id)).map((r) => [r.loan_id, r.op_date, fmt(r.amount_cents)]));
    }
    pdf.finish(doc);
    await done;
    return fileResult(fileName, filePath);
  });
}

// ------------------------------------------------------------------ Excel / CSV

const AMOUNT = (key) => ({ key, amount: true });

/** Jeux de donnees exportables. Les montants sortent en decimaux (centimes / 100). */
function buildDatasets(names, period) {
  const all = {
    operations: () => ({
      title: 'Opérations',
      columns: [
        { header: 'Date', key: 'op_date' }, { header: 'Type', key: 'type' }, { header: 'Enveloppe / flux', key: 'flow' },
        { header: 'Montant', ...AMOUNT('amount') }, { header: 'Motif', key: 'reason' }, { header: 'Référence', key: 'reference' },
      ],
      rows: q.operations(period.start, period.end).map((o) => ({
        op_date: o.op_date, type: TYPE_LABEL[o.type], flow: opLabel(o), amount: o.amount_cents / 100, reason: o.reason || '', reference: o.reference || '',
      })),
    }),
    envelopes: () => ({
      title: 'Enveloppes',
      columns: [{ header: 'Enveloppe', key: 'name' }, { header: 'Statut', key: 'status' }, { header: 'Solde actuel', ...AMOUNT('balance') }],
      rows: q.balances().map((b) => ({ name: b.name, status: b.is_archived ? 'Archivée' : 'Active', balance: b.balance_cents / 100 })),
    }),
    loans: () => ({
      title: 'Emprunts',
      columns: [
        { header: 'N°', key: 'id' }, { header: 'Prêteuse', key: 'lender' }, { header: 'Emprunteuse', key: 'borrower' },
        { header: 'Initial', ...AMOUNT('initial') }, { header: 'Remboursé', ...AMOUNT('repaid') }, { header: 'Restant', ...AMOUNT('remaining') }, { header: 'Statut', key: 'status' },
      ],
      rows: q.loans(true).map((l) => ({
        id: l.id, lender: l.lender_name, borrower: l.borrower_name, initial: l.initial_cents / 100, repaid: l.repaid_cents / 100, remaining: l.remaining_cents / 100, status: STATUS_LABEL[l.status],
      })),
    }),
    verifications: () => ({
      title: 'Vérifications',
      columns: [
        { header: 'Date', key: 'counted_at' }, { header: 'Théorique', ...AMOUNT('theoretical') }, { header: 'Physique', ...AMOUNT('physical') },
        { header: 'Écart', ...AMOUNT('gap') }, { header: 'Commentaire', key: 'comment' },
      ],
      rows: q.cashCounts(period.start, period.end).map((c) => ({
        counted_at: c.counted_at, theoretical: c.theoretical_cents / 100, physical: c.physical_cents / 100, gap: c.gap_cents / 100, comment: c.comment || '',
      })),
    }),
  };
  if (!Array.isArray(names) || names.length === 0) {
    throw new AppError(ERR.VALIDATION, `Choisissez au moins un jeu de données (${Object.keys(all).join(', ')}).`);
  }
  const unique = [...new Set(names)];
  const bad = unique.filter((n) => !all[n]);
  if (bad.length) throw new AppError(ERR.VALIDATION, `Jeu de données inconnu : ${bad.join(', ')}.`);
  return unique.map((n) => ({ name: n, ...all[n]() }));
}

/** US-42 — un classeur .xlsx, une feuille par jeu de donnees (operations, envelopes, loans, verifications) */
function exportXlsx(datasets, periodInput) {
  return run(async () => {
    const period = resolve(periodInput);
    const sets = buildDatasets(datasets, period);
    const wb = new ExcelJS.Workbook();
    wb.creator = core.getSettings().structure_name || 'Caisse';
    for (const set of sets) {
      const ws = wb.addWorksheet(set.title);
      ws.columns = set.columns.map((c) => ({
        header: c.header, key: c.key, width: Math.max(14, c.header.length + 4), style: c.amount ? { numFmt: '#,##0.00' } : {},
      }));
      ws.getRow(1).font = { bold: true };
      set.rows.forEach((r) => ws.addRow(r));
    }
    const { fileName, filePath } = newFile('export', 'xlsx');
    await wb.xlsx.writeFile(filePath);
    return { ...fileResult(fileName, filePath), period };
  });
}

function csvCell(v, isAmount) {
  if (v === null || v === undefined) return '';
  let s = isAmount ? Number(v).toFixed(2) : String(v);
  if (!isAmount && /^[=+\-@]/.test(s)) s = `'${s}`; // evite l'injection de formules dans Excel
  return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** US-42 — un fichier .csv par jeu de donnees (separateur ";" et BOM UTF-8 pour qu'Excel l'ouvre correctement) */
function exportCsv(datasets, periodInput) {
  return run(() => {
    const period = resolve(periodInput);
    const sets = buildDatasets(datasets, period);
    const files = sets.map((set) => {
      const { fileName, filePath } = newFile(`export_${set.name}`, 'csv');
      const lines = [set.columns.map((c) => csvCell(c.header)).join(';')];
      set.rows.forEach((r) => lines.push(set.columns.map((c) => csvCell(r[c.key], c.amount)).join(';')));
      fs.writeFileSync(filePath, `\uFEFF${lines.join('\r\n')}\r\n`, 'utf8');
      return fileResult(fileName, filePath);
    });
    return { files, period };
  });
}

// ------------------------------------------------------------------ fichiers generes et impression

/** Chemin sur dans le dossier des exports (le nom est reduit a son basename : pas d'evasion de dossier). */
function exportPath(fileName) {
  const clean = path.basename(String(fileName || ''));
  const abs = path.join(EXPORTS_DIR, clean);
  if (!clean || !fs.existsSync(abs)) throw new AppError(ERR.NOT_FOUND, 'Fichier introuvable.');
  return abs;
}

/** -> { path } d'un fichier genere (sert la route de telechargement) */
function getExportFile(fileName) {
  return run(() => ({ path: exportPath(fileName) }));
}

/** US-39 — envoie un PDF genere a l'imprimante par defaut de la machine (Windows : PowerShell, sinon lp) */
function printDocument(filePath) {
  return run(async () => {
    const abs = exportPath(filePath);
    if (path.extname(abs).toLowerCase() !== '.pdf') throw new AppError(ERR.VALIDATION, 'Seuls les PDF générés peuvent être imprimés.');
    const [cmd, args] = process.platform === 'win32'
      ? ['powershell.exe', ['-NoProfile', '-Command', `Start-Process -FilePath '${abs.replace(/'/g, "''")}' -Verb Print`]]
      : ['lp', [abs]];
    await new Promise((resolvePromise, reject) => {
      execFile(cmd, args, (err) => (err ? reject(new AppError(ERR.FILE_ERROR, `Impression impossible : ${err.message}`)) : resolvePromise()));
    });
    return { printed: path.basename(abs) };
  });
}

module.exports = {
  generateGlobalPdf,
  generateEnvelopePdf,
  generateLoansPdf,
  exportXlsx,
  exportCsv,
  printDocument,
  getExportFile,
};

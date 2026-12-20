'use strict';
// PROPRIÉTAIRE : Personne B — petites aides pdfkit : en-tête (identité + logo), tableaux, pied de page numéroté.
const fs = require('fs');
const PDFDocument = require('pdfkit');

const MARGIN = 40;
const PAGE_W = 595.28 - MARGIN * 2;

function startPdf(filePath) {
  const doc = new PDFDocument({ size: 'A4', margin: MARGIN, bufferPages: true });
  const stream = fs.createWriteStream(filePath);
  doc.pipe(stream);
  const done = new Promise((resolve, reject) => {
    stream.on('finish', resolve);
    stream.on('error', reject);
  });
  return { doc, done };
}

// Identity block: logo (if any) + structure name, address, manager.
function drawHeader(doc, settings, logoPath) {
  const top = doc.y;
  let textX = MARGIN;
  if (logoPath) {
    try {
      doc.image(logoPath, MARGIN, top, { fit: [60, 60] });
      textX = MARGIN + 75;
    } catch (e) { /* unreadable logo: skip it */ }
  }
  doc.font('Helvetica-Bold').fontSize(15).text(settings.structure_name || 'Structure', textX, top, { width: PAGE_W - (textX - MARGIN) });
  doc.font('Helvetica').fontSize(10);
  if (settings.address) doc.text(settings.address, textX, doc.y, { width: PAGE_W - (textX - MARGIN) });
  if (settings.manager_name) doc.text(`Responsable : ${settings.manager_name}`, textX, doc.y);
  doc.y = Math.max(doc.y, top + (logoPath ? 65 : 0)) + 8;
  doc.moveTo(MARGIN, doc.y).lineTo(MARGIN + PAGE_W, doc.y).strokeColor('#999999').stroke();
  doc.moveDown(0.8);
  doc.x = MARGIN;
}

function title(doc, text, subtitle) {
  doc.font('Helvetica-Bold').fontSize(18).fillColor('#000000').text(text, MARGIN, doc.y, { align: 'center', width: PAGE_W });
  if (subtitle) doc.font('Helvetica').fontSize(10).text(subtitle, MARGIN, doc.y, { align: 'center', width: PAGE_W });
  doc.moveDown(1);
  doc.x = MARGIN;
}

function keyValue(doc, label, value) {
  doc.font('Helvetica-Bold').fontSize(11).text(label + ' : ', MARGIN, doc.y, { continued: true });
  doc.font('Helvetica').text(String(value));
}

// columns: [{ label, width (relative), align }]  rows: arrays of strings
function table(doc, columns, rows) {
  const total = columns.reduce((s, c) => s + c.width, 0);
  const widths = columns.map((c) => (c.width / total) * PAGE_W);
  const rowH = 18;

  const drawRow = (cells, bold, shade) => {
    if (doc.y + rowH > 800) {
      doc.addPage();
    }
    const y = doc.y;
    if (shade) doc.rect(MARGIN, y, PAGE_W, rowH).fill('#eeeeee');
    doc.fillColor('#000000').font(bold ? 'Helvetica-Bold' : 'Helvetica').fontSize(9);
    let x = MARGIN;
    cells.forEach((cell, i) => {
      doc.text(String(cell ?? ''), x + 3, y + 5, { width: widths[i] - 6, height: rowH - 5, align: columns[i].align || 'left', lineBreak: false, ellipsis: true });
      x += widths[i];
    });
    doc.y = y + rowH;
  };

  drawRow(columns.map((c) => c.label), true, true);
  if (rows.length === 0) {
    doc.font('Helvetica-Oblique').fontSize(9).text('Aucune donnée.', MARGIN + 3, doc.y + 4);
    doc.moveDown(1);
  }
  rows.forEach((r) => {
    if (doc.y + rowH > 800) {
      doc.addPage();
      drawRow(columns.map((c) => c.label), true, true);
    }
    drawRow(r, false, false);
  });
  doc.x = MARGIN;
  doc.moveDown(0.5);
}

// Footer with generation date and page numbers on every page. Call before end().
function finish(doc) {
  const range = doc.bufferedPageRange();
  const generated = new Date().toLocaleString('fr-FR');
  for (let i = 0; i < range.count; i += 1) {
    doc.switchToPage(range.start + i);
    doc.page.margins.bottom = 0; // otherwise writing near the bottom creates a new page
    doc.font('Helvetica').fontSize(8).fillColor('#666666')
      .text(`Généré le ${generated} - Page ${i + 1}/${range.count}`, MARGIN, 815, { width: PAGE_W, align: 'center', lineBreak: false });
  }
  doc.end();
}

/** Sous-titre de section. */
function heading(doc, text) {
  doc.font('Helvetica-Bold').fontSize(12).fillColor('#000000').text(text, MARGIN, doc.y);
  doc.moveDown(0.5);
}

module.exports = { startPdf, drawHeader, title, keyValue, heading, table, finish, MARGIN };

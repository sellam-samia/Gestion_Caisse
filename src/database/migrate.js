'use strict';
// PROPRIÉTAIRE : Personne A (gelé) — M0 : runMigrations
const fs = require('fs');
const path = require('path');
const { getDb } = require('../config/database');

const DIR = path.join(__dirname, 'migrations');

/**
 * Applique, dans l'ordre, les fichiers NNN_nom.sql dont le numéro dépasse PRAGMA user_version.
 * Chaque migration tourne dans une transaction. Une base à jour n'est pas touchée.
 * Retourne { version, applied: [fichiers] }.
 */
function runMigrations(db = getDb()) {
  const files = fs.readdirSync(DIR).filter((f) => /^\d{3}_.+\.sql$/.test(f)).sort();
  const seen = new Set();
  for (const f of files) {
    const n = parseInt(f.slice(0, 3), 10);
    if (seen.has(n)) throw new Error(`Deux migrations portent le numéro ${f.slice(0, 3)}`);
    seen.add(n);
  }
  const current = db.pragma('user_version', { simple: true });
  const applied = [];
  for (const f of files) {
    const v = parseInt(f.slice(0, 3), 10);
    if (v <= current) continue;
    const sql = fs.readFileSync(path.join(DIR, f), 'utf8');
    db.transaction(() => {
      db.exec(sql);
      db.pragma(`user_version = ${v}`);
    })();
    applied.push(f);
  }
  return { version: db.pragma('user_version', { simple: true }), applied };
}

module.exports = { runMigrations };

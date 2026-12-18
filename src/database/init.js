'use strict';
// PROPRIÉTAIRE : Personne A (gelé)
const { getDb } = require('../config/database');
const { runMigrations } = require('./migrate');

/** Ouvre la base et applique les migrations manquantes. Retourne { db, version, applied }. */
function initDatabase() {
  const db = getDb();
  const { version, applied } = runMigrations(db);
  return { db, version, applied };
}

module.exports = { initDatabase };

'use strict';
// PROPRIÉTAIRE : Personne A (gelé) — M0 : openDatabase
const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');
const config = require('./index');

let db = null;

/** Ouvre une connexion (clés étrangères ON). Utilisée par getDb() et par les tests. */
function openDatabase(filePath = config.DB_PATH) {
  if (filePath !== ':memory:') fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const conn = new Database(filePath);
  conn.pragma('foreign_keys = ON');
  if (filePath !== ':memory:') conn.pragma('journal_mode = WAL');
  return conn;
}

/** Connexion unique partagée par tous les services. */
function getDb() {
  if (!db) db = openDatabase();
  return db;
}

/** Ferme la connexion (arrêt du serveur, restauration d'une sauvegarde). */
function closeDb() {
  if (db) { db.close(); db = null; }
}

module.exports = { openDatabase, getDb, closeDb };

'use strict';
// PROPRIÉTAIRE : Personne A (gelé) — charge seed_demo.sql dans une base VIDE
const fs = require('fs');
const path = require('path');
const { getDb } = require('../config/database');

function seedDemo(db = getDb()) {
  const n = db.prepare('SELECT COUNT(*) AS n FROM envelopes').get().n;
  if (n > 0) throw new Error('La base contient déjà des enveloppes : lancez "npm run db:reset" pour repartir de zéro.');
  const sql = fs.readFileSync(path.join(__dirname, 'seed_demo.sql'), 'utf8');
  db.transaction(() => db.exec(sql))();
}

module.exports = { seedDemo };

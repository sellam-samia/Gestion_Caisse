'use strict';
// Supprime la base locale puis la recrée. --no-seed pour une base vide.
const fs = require('fs');
const config = require('../src/config');
const { initDatabase } = require('../src/database/init');
const { seedDemo } = require('../src/database/seed');
const { getTotalBalance } = require('../src/services/core.service');
const { closeDb } = require('../src/config/database');

for (const suffix of ['', '-wal', '-shm']) fs.rmSync(config.DB_PATH + suffix, { force: true });
const r = initDatabase();
console.log(`Base recréée (schéma v${r.version}) : ${config.DB_PATH}`);
if (!process.argv.includes('--no-seed')) {
  seedDemo();
  console.log(`Données de démo chargées. Solde total : ${getTotalBalance() / 100} €`);
}
closeDb();

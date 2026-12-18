'use strict';
// Base en mémoire, isolée, pour les tests de A et de B.
//   const { setup } = require('../helpers/testDb');
//   const db = setup({ seed: true });   // schéma + seed_demo.sql
process.env.DB_PATH = ':memory:';
const { initDatabase } = require('../../src/database/init');
const { seedDemo } = require('../../src/database/seed');

function setup({ seed = false } = {}) {
  const { db } = initDatabase();
  if (seed) seedDemo(db);
  return db;
}
module.exports = { setup };

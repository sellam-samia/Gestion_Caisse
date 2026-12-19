'use strict';
const { initDatabase } = require('../src/database/init');
const { seedDemo } = require('../src/database/seed');
const { getTotalBalance } = require('../src/services/core.service');
const { closeDb } = require('../src/config/database');
initDatabase();
seedDemo();
console.log(`Données de démo chargées. Solde total : ${getTotalBalance() / 100} €`);
closeDb();

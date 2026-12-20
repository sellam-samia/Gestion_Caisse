'use strict';
const { initDatabase } = require('../src/database/init');
const { closeDb } = require('../src/config/database');
const r = initDatabase();
console.log(`Schéma à la version ${r.version}`, r.applied.length ? `(appliqué : ${r.applied.join(', ')})` : '(déjà à jour)');
closeDb();

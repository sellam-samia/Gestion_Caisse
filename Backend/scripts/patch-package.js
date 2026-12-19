'use strict';
// À lancer UNE fois : ajoute les scripts npm au package.json existant.
const fs = require('fs');
const file = require('path').join(__dirname, '..', 'package.json');
const pkg = JSON.parse(fs.readFileSync(file, 'utf8'));
pkg.scripts = Object.assign({}, pkg.scripts, {
  dev: 'nodemon server.js',
  start: 'node server.js',
  'db:migrate': 'node scripts/db-migrate.js',
  'db:seed': 'node scripts/db-seed.js',
  'db:reset': 'node scripts/db-reset.js',
  'db:fresh': 'node scripts/db-reset.js --no-seed',
  test: 'node --test',
});
fs.writeFileSync(file, JSON.stringify(pkg, null, 2) + '\n');
console.log('package.json mis à jour :', Object.keys(pkg.scripts).join(', '));

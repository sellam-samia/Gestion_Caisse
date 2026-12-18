'use strict';
// PROPRIÉTAIRE : Personne A (gelé).
// Charge automatiquement chaque fichier "<nom>.routes.js" et le monte sur /api/<nom>.
// => Ajouter un module = ajouter UN fichier ; personne ne modifie ce fichier-ci.
const fs = require('fs');
const path = require('path');
const router = require('express').Router();

for (const file of fs.readdirSync(__dirname).sort()) {
  const m = /^(.+)\.routes\.js$/.exec(file);
  if (m) router.use(`/${m[1]}`, require(path.join(__dirname, file)));
}

module.exports = router;

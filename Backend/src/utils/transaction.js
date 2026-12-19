'use strict';
// PROPRIÉTAIRE : Personne A (gelé) — M0 : withTransaction
const { getDb } = require('../config/database');

/** Exécute fn() dans une transaction ; annule tout si fn lance une erreur. Les appels imbriqués sont autorisés. */
function withTransaction(fn) {
  return getDb().transaction(fn)();
}

module.exports = { withTransaction };

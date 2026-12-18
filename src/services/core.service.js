'use strict';
// PROPRIÉTAIRE : Personne A (gelé) — M0 : lectures partagées par A et B.
// Ces 3 fonctions renvoient des VALEURS BRUTES (pas de Result) : ce sont des briques internes.
const { getDb } = require('../config/database');
const { resolvePeriod } = require('../utils/period');

/** Ligne app_settings (lecture seule). pin_salt / pin_hash sont retirés sauf { includeSecrets: true } (réservé à B / verifyPin). */
function getSettings({ includeSecrets = false } = {}) {
  const row = getDb().prepare('SELECT * FROM app_settings WHERE id = 1').get();
  if (!includeSecrets) { delete row.pin_salt; delete row.pin_hash; }
  return row;
}

/** Solde du coffre en centimes : somme de la vue, enveloppes archivées incluses (RM-02). */
function getTotalBalance() {
  return getDb().prepare('SELECT COALESCE(SUM(balance_cents), 0) AS total FROM v_envelope_balances').get().total;
}

module.exports = { getSettings, getTotalBalance, resolvePeriod };

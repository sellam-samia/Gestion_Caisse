'use strict';
// PROPRIÉTAIRE : Personne A (gelé)
const path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');

module.exports = {
  ROOT,
  PORT: Number(process.env.PORT) || 3000,
  DB_PATH: process.env.DB_PATH || path.join(ROOT, 'database', 'caisse.db'),
  ATTACHMENTS_DIR: process.env.ATTACHMENTS_DIR || path.join(ROOT, 'database', 'attachments'),
  BACKUPS_DIR: process.env.BACKUPS_DIR || path.join(ROOT, 'database', 'backups'),
};

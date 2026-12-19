'use strict';
// PROPRIÉTAIRE : Personne B — dossiers de données dérivés de config/ (A) sans modifier config/.
// ATTACHMENTS_DIR et BACKUPS_DIR viennent de A ; le logo et les exports vivent à côté, dans le même dossier de données.
const path = require('path');
const config = require('../config');

const DATA_DIR = path.dirname(config.ATTACHMENTS_DIR);

module.exports = {
  DATA_DIR,
  DB_PATH: config.DB_PATH,
  ATTACHMENTS_DIR: config.ATTACHMENTS_DIR,
  BACKUPS_DIR: config.BACKUPS_DIR,
  LOGO_DIR: path.join(DATA_DIR, 'logo'),
  EXPORTS_DIR: path.join(DATA_DIR, 'exports'),
};

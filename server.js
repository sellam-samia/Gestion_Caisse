'use strict';
// PROPRIÉTAIRE : Personne A (fichier gelé après la phase 0)
const config = require('./src/config');
const app = require('./src/app');
const { initDatabase } = require('./src/database/init');
const { closeDb } = require('./src/config/database');
const lifecycle = require('./src/services/lifecycle.service');

async function softCall(label, fn) {
  // Les hooks de B peuvent être encore vides (NOT_IMPLEMENTED) : on n'arrête pas le serveur pour ça.
  try {
    const r = await fn();
    if (r && r.ok === false && r.code !== 'NOT_IMPLEMENTED') console.error(`[${label}]`, r.code, r.message);
  } catch (e) {
    console.error(`[${label}]`, e);
  }
}

async function main() {
  const { version } = initDatabase();             // ouvre la base + migrations (fondations A)
  await softCall('onAppStart', () => lifecycle.onAppStart());   // dossiers, nettoyage, etc. (B)
  const server = app.listen(config.PORT, () => {
    console.log(`Caisse API : http://localhost:${config.PORT}  (schéma v${version}, base ${config.DB_PATH})`);
  });

  let closing = false;
  async function shutdown() {
    if (closing) return;
    closing = true;
    await softCall('onAppClose', () => lifecycle.onAppClose());  // sauvegarde auto à la fermeture (B)
    server.close(() => { closeDb(); process.exit(0); });
  }
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((e) => { console.error(e); process.exit(1); });

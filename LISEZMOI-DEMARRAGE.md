# Démarrage — Personne A

Ce paquet se copie **par-dessus** votre dossier `Gestion_Caisse\backend`. Il remplace `server.js`, `src/app.js`, `src/config/database.js`, `src/database/init.js` et `.gitignore`. Votre `package.json` et `node_modules` ne sont pas touchés.

## Étapes (PowerShell, dans `backend`)

```powershell
# 1. Dépendances (une seule fois, par A)
npm install express better-sqlite3 cors multer pdfkit exceljs
npm install -D nodemon

# 2. Ajoute les scripts npm (dev, start, db:*, test) à votre package.json
node scripts/patch-package.js

# 3. Crée la base avec les données de démo
npm run db:reset        # doit afficher : Solde total : 3482 €
 //ou . Créer la vraie base vide

npm run db:fresh
# 4. Vérifie
npm test                # 12 tests verts
npm run dev             # puis ouvrir http://localhost:3000/api/health

# 5. Premier commit (si Git n'est pas encore initialisé)
git init
git add .
git commit -m "chore: squelette backend, schema v1, seed demo"
git branch -M main
git remote add origin <URL-DU-DEPOT>
git push -u origin main
```

Ensuite :
1. Sur GitHub : invitez B, protégez `main` (Pull Request obligatoire), puis remplacez `@PERSONNE_A` / `@PERSONNE_B` dans `.github/CODEOWNERS`.
2. Envoyez à B : l'URL du dépôt, `CONTRIBUTING.md` et `docs/API_CONTRACT.md`. B fait `git clone`, `npm install`, `npm run db:reset`, `npm test`, puis commence par M6 (voir l'ordre dans le document de répartition).
3. Vous commencez M1 Enveloppes dans `src/services/envelopes.service.js` sur une branche `a/envelopes`.

## Ce que contient le paquet

- **Base** : `src/database/migrations/001_init.sql` (7 tables, vue des soldes, index, contraintes), `seed_demo.sql`, migrations automatiques (`PRAGMA user_version`).
- **Fondations M0** : `config/database.js` (openDatabase), `database/migrate.js` (runMigrations), `utils/transaction.js` (withTransaction), `services/core.service.js` (getSettings, getTotalBalance, resolvePeriod).
- **Outils communs** : `utils/result.js` (format de réponse, codes d'erreur, `run`/`runTx`), `validate.js`, `http.js`.
- **12 modules vides** : un `*.service.js` par module avec toutes les fonctions du document (elles répondent `NOT_IMPLEMENTED`) et les routes `/api/...` déjà branchées automatiquement.
- **Règles** : `CONTRIBUTING.md`, `.github/CODEOWNERS`, `docs/API_CONTRACT.md`.

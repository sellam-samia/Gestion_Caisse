# Gestion_Caisse

## Partage et démarrage

Ce dépôt est destiné au développement collaboratif. Les données réelles, exports,
justificatifs, sauvegardes, logo et fichiers SQLite restent locaux et ne doivent
jamais être poussés sur GitHub.

```powershell
# Node.js 22 LTS est recommandé (Node 20.19+ est aussi accepté).
# Vérifier : node --version
cd Backend
npm install
cp .env.example .env
npm run db:fresh
npm test
npm run dev
```

Si `npm install` demande Visual Studio ou échoue sur `better-sqlite3`, utilisez
Node.js 22 LTS. Relancez ensuite :

```powershell
npm install
npm run db:fresh
npm test
npm run dev
```

Dans un second terminal :

```powershell
cd Frontend
npm install
npm run dev
```

Pour démarrer avec des données de démonstration, utilisez `npm run db:reset`
au lieu de `npm run db:fresh`. Consultez `LISEZMOI-DEMARRAGE.md` et
`CONTRIBUTING.md` avant de créer une branche.
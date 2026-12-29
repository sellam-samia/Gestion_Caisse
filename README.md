# Gestion_Caisse

Application web locale de gestion de caisse par enveloppes. Elle permet de suivre
les entrées et les dépenses, les soldes, les transferts et les emprunts, puis de
consulter le journal et de générer des rapports. Les données sont enregistrées
dans une base SQLite.

## Fonctionnalités

- Tableau de bord et suivi des soldes par enveloppe
- Gestion des enveloppes, opérations, transferts et emprunts
- Journal filtrable des opérations
- Inventaire de caisse et alertes de solde
- Justificatifs associés aux opérations
- Rapports PDF et exports CSV/Excel
- Sauvegarde et restauration de la base
- Paramètres de la caisse et protection par code PIN

## Technologies

- **Frontend :** React 19, Vite
- **Backend :** Node.js, Express 5
- **Base de données :** SQLite avec `better-sqlite3`

## Prérequis

- Node.js `>=20.19.0` et `<27` (Node.js 22 LTS recommandé)
- npm `>=10`

## Installation et démarrage

Dans un premier terminal, depuis la racine du dépôt :

```powershell
cd Backend
npm install
Copy-Item .env.example .env
npm run db:fresh
npm run dev
```

Le backend démarre sur `http://localhost:3000`. Vérifiez son état avec
`http://localhost:3000/api/health`.

Dans un second terminal :

```powershell
cd Frontend
npm install
npm run dev
```

Ouvrez l’adresse locale affichée par Vite (habituellement
`http://localhost:5173`). En développement, Vite transmet les appels `/api` au
backend sur le port 3000.

### Base de données et données de démonstration

La base SQLite par défaut se trouve dans `Backend/database/caisse.db`. Les
justificatifs et les sauvegardes se trouvent également sous
`Backend/database/`.

- `npm run db:fresh` recrée la base **vide**.
- `npm run db:reset` recrée la base et y charge les données de démonstration.
- `npm run db:migrate` applique les migrations sans réinitialiser les données.

Les commandes `db:fresh` et `db:reset` suppriment la base existante. Faites une
sauvegarde avant de les utiliser si vous voulez garder vos données. Le fichier
`.env` est facultatif; il permet notamment de modifier `PORT`, `DB_PATH`,
`ATTACHMENTS_DIR` et `BACKUPS_DIR`. Ne partagez pas de base contenant des données
réelles, de justificatifs, de sauvegardes ou de secrets.

## Tests et vérifications

Depuis `Backend` :

```powershell
npm test
```

Depuis `Frontend` :

```powershell
npm run lint
npm run build
```

## Documentation

- [Guide de démarrage backend](Backend/LISEZMOI-DEMARRAGE.md)
- [Contrat de l’API](Backend/docs/API_CONTRACT.md)
- [Répartition des modules](Backend/docs/B_MODULES.md)
- [Contribution](Backend/CONTRIBUTING.md)

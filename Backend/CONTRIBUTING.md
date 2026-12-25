# Règles de travail à deux (A et B)

Objectif : **ne jamais modifier le même fichier**. Si ces règles sont respectées, Git n'aura aucun conflit à résoudre.

## 1. Qui possède quoi

| | Personne A | Personne B |
|---|---|---|
| Modules | M1 Enveloppes, M2 Opérations, M3 Permutations/emprunts, M4 Solde insuffisant, M5 Tableau de bord | M6 Réglages/PIN, M7 Journal, M8 Justificatifs, M9 Inventaire, M10 Rapports, M11 Sauvegarde, M12 Cycle de vie |
| Fichiers | `src/services/{envelopes,operations,loans,insufficient,dashboard}.service.js` et les `*.routes.js` du même nom (+ `transfers.routes.js`) | `src/services/{settings,journal,attachments,inventory,reports,backup,lifecycle}.service.js` et les `*.routes.js` du même nom |
| Tests | `tests/a/` | `tests/b/` |
| Tables **écrites** | `envelopes`, `operations`, `loans` | `app_settings`, `attachments`, `cash_counts`, `backup_log` |

Chaque autre table se **lit** librement (SELECT), jamais d'INSERT/UPDATE/DELETE.
Le détail fichier par fichier est dans `.github/CODEOWNERS`.

## 2. Fichiers gelés (propriétaire : A, modifiés seulement après accord des deux)

`server.js`, `src/app.js`, `src/config/`, `src/database/` (dont `migrations/`), `src/utils/`, `src/services/core.service.js`, `src/routes/index.js`, `scripts/`, `package.json`.

- **Aucun fichier partagé à éditer pour ajouter une route** : `routes/index.js` charge tout seul chaque `<nom>.routes.js` et le monte sur `/api/<nom>`.
- **Dépendances npm** : tout ce qui est prévu est déjà installé (`express`, `cors`, `better-sqlite3`, `multer`, `pdfkit`, `exceljs`). Besoin d'une autre ? Prévenir A, qui l'ajoute en un commit ; l'autre fait `git pull` puis `npm install`.
- **Schéma de base** : ne plus modifier `001_init.sql`. Un changement = un nouveau fichier `002_xxx.sql`, écrit par A après discussion à deux. Aucun `ALTER TABLE` ailleurs.

## 3. Règles de code communes

- Montants en **centimes entiers** ; dates `AAAA-MM-JJ` ; horodatages `new Date().toISOString()`.
- Une fonction de service renvoie `{ ok: true, data }` ou `{ ok: false, code, message }`. Utiliser `run()` / `runTx()` (`utils/result.js`) ; pour un échec métier : `throw new AppError(ERR.xxx, 'message')`. Toute écriture se fait dans `runTx()`.
- Contrôles d'entrée : `utils/validate.js`. Codes d'erreur : seulement ceux de `ERR`.
- **A et B ne s'appellent jamais entre modules.** Briques communes autorisées : `core.service.js` (`getSettings`, `getTotalBalance`, `resolvePeriod`), `utils/`, `config/`.
- Les soldes ne sont jamais stockés : on lit `v_envelope_balances`.
- Ne pas changer une route déjà listée dans `docs/API_CONTRACT.md` sans prévenir le front.

## 4. Git

1. `main` ne reçoit que des Pull Requests (activer la protection de branche sur GitHub).
2. Une branche par tâche : `a/envelopes`, `b/pin`, etc. Jamais de travail direct sur `main`.
3. Commits fréquents, PR petites, relues par l'autre personne (qui vérifie surtout qu'aucun fichier hors périmètre n'est touché).
4. Avant de pousser : `git pull --rebase origin main`, puis `npm test`.
5. `.gitattributes` force les fins de ligne LF : indispensable sous Windows pour éviter de faux conflits.
6. Ne jamais commiter `database/*.db`, `.env`, `node_modules/`, `database/attachments/`, `database/exports/`, `database/logo/` ou `database/backups/*` (déjà dans `.gitignore`).

## 5. Tester

- `npm run db:reset` : base locale propre + données de démo (solde total attendu 3 482,00 €).
- `npm test` : tests en mémoire. Dans vos fichiers `tests/a/*.test.js` ou `tests/b/*.test.js` :
  ```js
  const { setup } = require('../helpers/testDb');
  const db = setup({ seed: true });
  ```
- Une fonction pas encore écrite répond `501 NOT_IMPLEMENTED` : normal, c'est le squelette.

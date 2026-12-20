# Modules de la Personne B (M6 à M12) — notes

Tout est écrit dans les fichiers dont B est propriétaire (voir `.github/CODEOWNERS`) :
`src/services/{settings,journal,attachments,inventory,reports,backup,lifecycle}.service.js`,
`src/routes/{settings,journal,attachments,inventory,reports,backup}.routes.js`, `tests/b/`.

**Nouveau dossier `src/b-lib/`** (propriétaire : B) : aides propres à B (hachage du PIN, formatage des montants,
PDF, dossiers de données, validations). Il évite de toucher à `src/utils/` qui appartient à A.

## Dossiers de données
`ATTACHMENTS_DIR` et `BACKUPS_DIR` viennent de `config/` (A). B en déduit, dans le même dossier parent (`database/`) :
`logo/` (logo de la structure) et `exports/` (PDF, Excel, CSV générés). Ces deux dossiers doivent être ignorés par Git.

## Routes ajoutées en plus de `docs/API_CONTRACT.md`
| Méthode | URL | Rôle |
|---|---|---|
| GET | `/api/settings/format-money?cents=348200` | `formatMoney` pour l'interface web |
| PUT | `/api/settings/backup` | réglages de la sauvegarde automatique (US-44) |
| GET | `/api/attachments/:id/download` | envoie le justificatif lui-même |
| GET | `/api/reports/files/:name` | télécharge un PDF / Excel / CSV généré |
| POST | `/api/reports/print` | `printDocument` (body : `{ "file": "nom.pdf" }`) |
| GET | `/api/backup/:id/download` | télécharge le `.db` d'une sauvegarde |

## Paramètres d'URL
- Journal : `start`, `end` (ou `mode` + `ref`, ou `period=settings`), `envelope_id`, `type`, `q`, `page`, `pageSize`.
  Sans période, le journal n'est pas limité par date.
- Rapports et exports : `start`, `end`. Sans période, on prend celle des réglages (US-37).

## Entrées acceptées
Les champs des réglages se donnent en snake_case (`structure_name`) ou camelCase (`structureName`).
`number_format` : `SPACE_COMMA`, `DOT_COMMA`, `COMMA_DOT` (les étiquettes `1 234,56`, `1.234,56`, `1,234.56` sont aussi acceptées).

## Sauvegarde
`caisse_AAAA-MM-JJ_HHMM.db` + `caisse_..._justificatifs/` + `caisse_..._logo/`. Si le nom existe déjà : secondes, puis `_2`, `_3`.
La restauration exige `confirmed: true`, fait d'abord une copie `avant_restauration_...db` dans `BACKUPS_DIR`,
et rétablit l'état précédent si quelque chose échoue.

## Limites connues
- Le code PIN est vérifié par `verifyPin` (avec verrouillage de 30 s après 5 erreurs). Comme `app.js` est gelé, aucune route de A
  n'est bloquée côté serveur : c'est l'écran PIN de l'interface qui protège l'accès (version bureau).
- Les PDF utilisent Helvetica : le texte arabe ne s'affichera pas correctement tant qu'une police arabe n'est pas intégrée
  (l'arabe est de toute façon retiré du périmètre avec US-36).
- `printDocument` n'a pas pu être testé avec une vraie imprimante.
- `isoDate` de `utils/validate.js` (A) accepte `2026-02-30` ; B contrôle lui-même l'existence de la date (`b-lib/check.js`).

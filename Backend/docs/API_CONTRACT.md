# Contrat de l'API

Généré à partir des fichiers `src/routes/*.routes.js`. Toutes les réponses : `{ ok: true, data }` ou `{ ok: false, code, message }`.
Montants en **centimes**, dates `AAAA-MM-JJ`. Codes HTTP : VALIDATION/SAME_ENVELOPE 400, PIN_INVALID 401, NOT_FOUND 404, ENVELOPE_ARCHIVED/INSUFFICIENT_FUNDS/AMOUNT_EXCEEDS_REMAINING 409, NOT_IMPLEMENTED 501, FILE_ERROR/DB_ERROR 500.

| Méthode | URL | Fonction | Module | Propriétaire |
|---|---|---|---|---|
| GET | `/api/envelopes` | `listEnvelopes` | M1 | Personne A |
| POST | `/api/envelopes` | `createEnvelope` | M1 | Personne A |
| GET | `/api/envelopes/balances` | `getAllBalances` | M1 | Personne A |
| GET | `/api/envelopes/:id` | `getEnvelopeDetail` | M1 | Personne A |
| GET | `/api/envelopes/:id/balance` | `getEnvelopeBalance` | M1 | Personne A |
| PATCH | `/api/envelopes/:id` | `updateEnvelope` | M1 | Personne A |
| POST | `/api/envelopes/:id/archive` | `archiveEnvelope` | M1 | Personne A |
| POST | `/api/envelopes/:id/unarchive` | `unarchiveEnvelope` | M1 | Personne A |
| POST | `/api/operations/income` | `addIncome` | M2 | Personne A |
| POST | `/api/operations/expense` | `addExpense` | M2 | Personne A |
| GET | `/api/operations/:id` | `getOperation` | M2 | Personne A |
| PATCH | `/api/operations/:id` | `updateOperation` | M2 | Personne A |
| DELETE | `/api/operations/:id` | `deleteOperation` | M2 | Personne A |
| GET | `/api/loans` | `listActiveLoans` | M3 | Personne A |
| GET | `/api/loans/history` | `listLoanHistory` | M3 | Personne A |
| GET | `/api/loans/:id` | `getLoan` | M3 | Personne A |
| POST | `/api/transfers` | `createTransfer` | M3 | Personne A |
| POST | `/api/loans` | `createLoan` | M3 | Personne A |
| POST | `/api/loans/:id/repay` | `repayLoan` | M3 | Personne A |
| POST | `/api/insufficient/check` | `checkSufficientFunds` | M4 | Personne A |
| POST | `/api/insufficient/negative` | `resolveWithNegative` | M4 | Personne A |
| POST | `/api/insufficient/loan` | `resolveWithLoan` | M4 | Personne A |
| POST | `/api/insufficient/split` | `resolveWithSplit` | M4 | Personne A |
| GET | `/api/dashboard` | `getDashboard` | M5 | Personne A |
| GET | `/api/dashboard/totals` | `getPeriodTotals` | M5 | Personne A |
| GET | `/api/dashboard/alerts` | `getLowBalanceAlerts` | M5 | Personne A |
| GET | `/api/settings` | `getSettings` | M6 | Personne B |
| PUT | `/api/settings/identity` | `updateIdentity` | M6 | Personne B |
| POST | `/api/settings/logo` | `setLogo` | M6 | Personne B |
| PUT | `/api/settings/currency` | `updateCurrency` | M6 | Personne B |
| PUT | `/api/settings/period` | `updatePeriodMode` | M6 | Personne B |
| PUT | `/api/settings/alerts` | `updateAlertSettings` | M6 | Personne B |
| POST | `/api/settings/pin` | `setPin` | M6 | Personne B |
| DELETE | `/api/settings/pin` | `disablePin` | M6 | Personne B |
| POST | `/api/settings/pin/verify` | `verifyPin` | M6 | Personne B |
| GET | `/api/journal` | `listOperations` | M7 | Personne B |
| GET | `/api/journal/totals` | `getJournalTotals` | M7 | Personne B |
| GET | `/api/journal/filters` | `getFilterOptions` | M7 | Personne B |
| POST | `/api/attachments/operation/:operationId` | `attachFile` | M8 | Personne B |
| POST | `/api/attachments/operation/:operationId/upload` | `attachFile` | M8 | Personne B |
| GET | `/api/attachments/operation/:operationId` | `listAttachments` | M8 | Personne B |
| GET | `/api/attachments/:id/file` | `openAttachment` | M8 | Personne B |
| DELETE | `/api/attachments/:id` | `removeAttachment` | M8 | Personne B |
| POST | `/api/inventory/preview` | `previewCashGap` | M9 | Personne B |
| POST | `/api/inventory` | `createCashCount` | M9 | Personne B |
| GET | `/api/inventory` | `listCashCounts` | M9 | Personne B |
| GET | `/api/reports/global` | `generateGlobalPdf` | M10 | Personne B |
| GET | `/api/reports/envelope/:id` | `generateEnvelopePdf` | M10 | Personne B |
| GET | `/api/reports/loans` | `generateLoansPdf` | M10 | Personne B |
| GET | `/api/reports/export.xlsx` | `exportXlsx` | M10 | Personne B |
| GET | `/api/reports/export.csv` | `exportCsv` | M10 | Personne B |
| POST | `/api/backup/manual` | `backupManual` | M11 | Personne B |
| GET | `/api/backup/last` | `getLastBackup` | M11 | Personne B |
| GET | `/api/backup/log` | `listBackupLog` | M11 | Personne B |
| POST | `/api/backup/validate` | `validateBackupFile` | M11 | Personne B |
| POST | `/api/backup/restore` | `restoreBackup` | M11 | Personne B |

Autres : `GET /api/health`. M12 (cycle de vie) n'a pas de route : `server.js` appelle `onAppStart()` et `onAppClose()`.

`GET /api/dashboard` inclut les totaux de la période (`totalInCents`, `totalOutCents`) et le nombre d’entrées/sorties (`incomeCount`, `expenseCount`). Tous les montants restent exprimés en centimes.

`POST /api/attachments/operation/:operationId/upload` accepte un formulaire `multipart/form-data` avec le champ fichier `file` (JPG, PNG ou PDF, 10 Mo maximum).

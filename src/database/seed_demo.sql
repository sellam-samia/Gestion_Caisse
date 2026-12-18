-- seed_demo.sql — données de démonstration (mêmes chiffres que les maquettes).
-- Chargé sur une base VIDE par : npm run db:seed  (ou npm run db:reset)
-- Solde total attendu : 348200 centimes = 3 482,00 €
-- Décembre 2026 : entrées 425000, sorties 278000 (hors mouvements entre enveloppes)

UPDATE app_settings SET structure_name = 'Structure de démonstration', address = '1 rue de l''Exemple, 75000 Paris',
  manager_name = 'Responsable démo' WHERE id = 1;

INSERT INTO envelopes (id, name, description, target_cents, initial_cents, color, icon, alert_threshold_cents, is_archived, archived_at) VALUES
 (1, 'Salaires imam',            'Rémunération mensuelle',     200000, 154000, 'green',  'user',   NULL,  0, NULL),
 (2, 'Charges (eau, électricité)','Factures courantes',         80000,  23200, 'blue',   'zap',    NULL,  0, NULL),
 (3, 'Travaux',                  'Rénovation du bâtiment',     500000,      0, 'orange', 'hammer', NULL,  0, NULL),
 (4, 'Activités jeunesse',       'Sorties et matériel',         60000,      0, 'purple', 'users',  10000, 0, NULL),
 (5, 'Aide sociale',             'Aides aux familles',         150000,  46000, 'red',    'heart',  NULL,  0, NULL),
 (6, 'Entretien',                'Ménage et petites réparations',40000,  4500, 'teal',   'broom',  NULL,  0, NULL),
 (7, 'Ramadan 2025',             'Enveloppe de l''an dernier',      0,  12000, 'gray',   'moon',   NULL,  1, '2026-01-15T10:00:00.000Z');

-- Emprunts (créés avant les opérations qui les référencent)
INSERT INTO loans (id, lender_envelope_id, borrower_envelope_id, initial_cents, repaid_cents, status, origin, created_at, closed_at) VALUES
 (1, 5, 3, 30000,     0, 'ACTIVE',  'INSUFFICIENT_FUNDS', '2026-12-12T09:00:00.000Z', NULL),
 (2, 1, 4, 15000,  5000, 'PARTIAL', 'MANUAL',             '2026-12-10T09:00:00.000Z', NULL),
 (3, 2, 6, 12000, 12000, 'REPAID',  'MANUAL',             '2026-11-10T09:00:00.000Z', '2026-11-28T09:00:00.000Z'),
 (4, 6, 4,  8000,  8000, 'REPAID',  'MANUAL',             '2026-11-12T09:00:00.000Z', '2026-11-30T09:00:00.000Z');

-- Novembre (hors période de décembre)
INSERT INTO operations (type, op_date, amount_cents, envelope_id, reason) VALUES
 ('OUT', '2026-11-20', 30000, 3, 'Acompte menuiserie'),
 ('OUT', '2026-11-25',  8500, 4, 'Matériel activités');

-- Décembre : entrées (total 425000)
INSERT INTO operations (type, op_date, amount_cents, envelope_id, reason, reference) VALUES
 ('IN',  '2026-12-01', 150000, 1, 'Dotation mensuelle',    'DOT-12'),
 ('IN',  '2026-12-01',  70000, 2, 'Dotation mensuelle',    'DOT-12'),
 ('IN',  '2026-12-02',  60000, 3, 'Collecte travaux',      NULL),
 ('IN',  '2026-12-03',  45000, 4, 'Cotisations activités', NULL),
 ('IN',  '2026-12-04',  80000, 5, 'Dons',                  NULL),
 ('IN',  '2026-12-06',  20000, 6, 'Dotation entretien',    NULL);

-- Décembre : sorties (total 278000)
INSERT INTO operations (type, op_date, amount_cents, envelope_id, reason, reference) VALUES
 ('OUT', '2026-12-05', 110000, 1, 'Salaire imam',               'VIR-1201'),
 ('OUT', '2026-12-08',  32000, 2, 'Électricité',                'FAC-EDF-12'),
 ('OUT', '2026-12-10',  20000, 2, 'Eau',                        'FAC-EAU-12'),
 ('OUT', '2026-12-12',  75000, 3, 'Peinture de la salle',       'DEV-0042'),
 ('OUT', '2026-12-14',  38000, 4, 'Sortie jeunesse',            NULL),
 ('OUT', '2026-12-15',   3000, 6, 'Produits d''entretien',      NULL);

-- Mouvements entre enveloppes liés aux emprunts (sans effet sur le total)
INSERT INTO operations (type, op_date, amount_cents, from_envelope_id, to_envelope_id, loan_id, reason) VALUES
 ('LOAN',      '2026-11-10', 12000, 2, 6, 3, 'Emprunt Charges -> Entretien'),
 ('REPAYMENT', '2026-11-28', 12000, 6, 2, 3, 'Remboursement complet'),
 ('LOAN',      '2026-11-12',  8000, 6, 4, 4, 'Emprunt Entretien -> Jeunesse'),
 ('REPAYMENT', '2026-11-30',  8000, 4, 6, 4, 'Remboursement complet'),
 ('LOAN',      '2026-12-10', 15000, 1, 4, 2, 'Emprunt Salaires -> Jeunesse'),
 ('REPAYMENT', '2026-12-16',  5000, 4, 1, 2, 'Remboursement partiel'),
 ('LOAN',      '2026-12-12', 30000, 5, 3, 1, 'Manque pour la peinture');

INSERT INTO cash_counts (counted_at, theoretical_cents, physical_cents, gap_cents, comment) VALUES
 ('2026-11-30T18:00:00.000Z', 285000, 285000, 0, 'Inventaire de fin novembre');

INSERT INTO backup_log (kind, target_path, status, size_bytes, created_at) VALUES
 ('MANUAL', 'D:/Sauvegardes/caisse-2026-12-01.zip', 'OK', 40960, '2026-12-01T20:00:00.000Z');

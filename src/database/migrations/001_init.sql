-- 001_init.sql — schéma initial (Personne A). NE PLUS MODIFIER après la phase 0.
-- Tout changement de schéma = nouveau fichier 002_xxx.sql décidé à deux.
-- Montants en centimes (entiers). Dates ISO YYYY-MM-DD. Horodatages ISO UTC.

CREATE TABLE app_settings (
  id                   INTEGER PRIMARY KEY CHECK (id = 1),
  structure_name       TEXT NOT NULL DEFAULT '',
  address              TEXT NOT NULL DEFAULT '',
  manager_name         TEXT NOT NULL DEFAULT '',
  logo_path            TEXT,
  currency_symbol      TEXT NOT NULL DEFAULT '€',
  -- SPACE_COMMA = 1 234,56 | DOT_COMMA = 1.234,56 | COMMA_DOT = 1,234.56
  number_format        TEXT NOT NULL DEFAULT 'SPACE_COMMA'
                       CHECK (number_format IN ('SPACE_COMMA','DOT_COMMA','COMMA_DOT')),
  show_cents           INTEGER NOT NULL DEFAULT 1 CHECK (show_cents IN (0,1)),
  period_mode          TEXT NOT NULL DEFAULT 'MONTHLY' CHECK (period_mode IN ('MONTHLY','YEARLY','CUSTOM')),
  period_start         TEXT,
  period_end           TEXT,
  alerts_enabled       INTEGER NOT NULL DEFAULT 1 CHECK (alerts_enabled IN (0,1)),
  allow_negative       INTEGER NOT NULL DEFAULT 1 CHECK (allow_negative IN (0,1)),
  negative_mode        TEXT NOT NULL DEFAULT 'WARN' CHECK (negative_mode IN ('WARN','CONFIRM')),
  pin_enabled          INTEGER NOT NULL DEFAULT 0 CHECK (pin_enabled IN (0,1)),
  pin_salt             TEXT,
  pin_hash             TEXT,
  auto_backup_enabled  INTEGER NOT NULL DEFAULT 1 CHECK (auto_backup_enabled IN (0,1)),
  auto_backup_dir      TEXT,
  CHECK (period_mode <> 'CUSTOM' OR (period_start IS NOT NULL AND period_end IS NOT NULL AND period_start <= period_end))
);
INSERT INTO app_settings (id) VALUES (1);

CREATE TABLE envelopes (
  id                    INTEGER PRIMARY KEY AUTOINCREMENT,
  name                  TEXT NOT NULL UNIQUE COLLATE NOCASE CHECK (length(trim(name)) > 0),
  description           TEXT,
  target_cents          INTEGER CHECK (target_cents IS NULL OR target_cents >= 0),
  initial_cents         INTEGER NOT NULL DEFAULT 0,
  color                 TEXT,
  icon                  TEXT,
  alert_threshold_cents INTEGER CHECK (alert_threshold_cents IS NULL OR alert_threshold_cents >= 0),
  is_archived           INTEGER NOT NULL DEFAULT 0 CHECK (is_archived IN (0,1)),
  archived_at           TEXT,
  created_at            TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at            TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE loans (
  id                   INTEGER PRIMARY KEY AUTOINCREMENT,
  lender_envelope_id   INTEGER NOT NULL REFERENCES envelopes(id),
  borrower_envelope_id INTEGER NOT NULL REFERENCES envelopes(id),
  initial_cents        INTEGER NOT NULL CHECK (initial_cents > 0),
  repaid_cents         INTEGER NOT NULL DEFAULT 0,
  status               TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE','PARTIAL','REPAID')),
  origin               TEXT NOT NULL DEFAULT 'MANUAL' CHECK (origin IN ('MANUAL','INSUFFICIENT_FUNDS')),
  created_at           TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  closed_at            TEXT,
  CHECK (lender_envelope_id <> borrower_envelope_id),
  CHECK (repaid_cents >= 0 AND repaid_cents <= initial_cents)
);

CREATE TABLE operations (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  type             TEXT NOT NULL CHECK (type IN ('IN','OUT','TRANSFER','LOAN','REPAYMENT')),
  op_date          TEXT NOT NULL DEFAULT (date('now')),
  amount_cents     INTEGER NOT NULL CHECK (amount_cents > 0),
  envelope_id      INTEGER REFERENCES envelopes(id),
  from_envelope_id INTEGER REFERENCES envelopes(id),
  to_envelope_id   INTEGER REFERENCES envelopes(id),
  reason           TEXT,
  reference        TEXT,
  loan_id          INTEGER REFERENCES loans(id),
  split_group      TEXT,
  created_at       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  -- IN/OUT : une enveloppe ; TRANSFER/LOAN/REPAYMENT : source -> destination, différentes
  CHECK (
    (type IN ('IN','OUT') AND envelope_id IS NOT NULL AND from_envelope_id IS NULL AND to_envelope_id IS NULL)
    OR
    (type IN ('TRANSFER','LOAN','REPAYMENT') AND envelope_id IS NULL
       AND from_envelope_id IS NOT NULL AND to_envelope_id IS NOT NULL
       AND from_envelope_id <> to_envelope_id)
  ),
  CHECK ((type IN ('LOAN','REPAYMENT')) = (loan_id IS NOT NULL))
);

CREATE TABLE attachments (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  operation_id  INTEGER NOT NULL REFERENCES operations(id) ON DELETE CASCADE,
  original_name TEXT NOT NULL,
  stored_path   TEXT NOT NULL,
  mime          TEXT,
  size_bytes    INTEGER,
  created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE cash_counts (
  id                INTEGER PRIMARY KEY AUTOINCREMENT,
  counted_at        TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  theoretical_cents INTEGER NOT NULL,
  physical_cents    INTEGER NOT NULL CHECK (physical_cents >= 0),
  gap_cents         INTEGER NOT NULL,
  comment           TEXT,
  CHECK (gap_cents = physical_cents - theoretical_cents)   -- RM-10
);

CREATE TABLE backup_log (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  kind          TEXT NOT NULL CHECK (kind IN ('MANUAL','AUTO')),
  target_path   TEXT,
  status        TEXT NOT NULL CHECK (status IN ('OK','ERROR')),
  error_message TEXT,
  size_bytes    INTEGER,
  created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE INDEX idx_operations_date     ON operations(op_date);
CREATE INDEX idx_operations_envelope ON operations(envelope_id);
CREATE INDEX idx_operations_from     ON operations(from_envelope_id);
CREATE INDEX idx_operations_to       ON operations(to_envelope_id);
CREATE INDEX idx_operations_loan     ON operations(loan_id);
CREATE INDEX idx_loans_status        ON loans(status);
CREATE INDEX idx_attachments_op      ON attachments(operation_id);

-- RM-01 / RM-02 / RM-03 : le solde n'est JAMAIS stocké, il se calcule ici.
-- Archivées incluses. Les mouvements entre enveloppes (TRANSFER/LOAN/REPAYMENT) s'annulent dans la somme totale.
CREATE VIEW v_envelope_balances AS
SELECT
  envelope_id, name, is_archived, initial_cents,
  income_cents, expense_cents, received_cents, sent_cents,
  initial_cents + income_cents - expense_cents + received_cents - sent_cents AS balance_cents
FROM (
  SELECT
    e.id AS envelope_id, e.name, e.is_archived, e.initial_cents,
    (SELECT COALESCE(SUM(amount_cents),0) FROM operations o WHERE o.type = 'IN'  AND o.envelope_id = e.id) AS income_cents,
    (SELECT COALESCE(SUM(amount_cents),0) FROM operations o WHERE o.type = 'OUT' AND o.envelope_id = e.id) AS expense_cents,
    (SELECT COALESCE(SUM(amount_cents),0) FROM operations o WHERE o.type IN ('TRANSFER','LOAN','REPAYMENT') AND o.to_envelope_id   = e.id) AS received_cents,
    (SELECT COALESCE(SUM(amount_cents),0) FROM operations o WHERE o.type IN ('TRANSFER','LOAN','REPAYMENT') AND o.from_envelope_id = e.id) AS sent_cents
  FROM envelopes e
);

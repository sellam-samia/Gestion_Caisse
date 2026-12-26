-- Annulation administrative d'une dette sans remboursement ni mouvement d'argent.
ALTER TABLE loans ADD COLUMN cancellation_reason TEXT;

-- =============================================================================
-- DRAFT FOR REVIEW ONLY — DO NOT APPLY
-- Migration draft: 0xx_frost_mfa_bindings.sql
-- Plan: 28-plan-n424-mfa-lnbits-removal, Phase 0 WP-0A (Repository Steward)
-- Product authority: PRD-N424-MFA-Mobile-Signing.md §4.2 (FROSTR linkage)
-- Depends on: 0xx_nfc_issuer_and_counters.sql (nfc_cards must exist first)
-- Satnam tree refs (read-only via git show): base 24c50d1 / HEAD ad39d7a
-- Conventions matched to 001-004: forward-only BEGIN/COMMIT, IF NOT EXISTS,
--   idx_ index style, named CHECK constraints, RLS, COMMENT ON.
-- Existing convention: NO down-migration section in 001-004 (forward-only).
--   Rollback is documented in wp0a-migration-review.md (migration-down +
--   table-drop in disposable copy only).
-- Static draft only; no database contacted; no suite claimed beyond file reads.
-- S1: No key material in this table. Each share's nsec sub-key is wrapped with
--   that tag's xorWrappingKeys client-side; Supabase holds only the linkage.
-- =============================================================================

BEGIN;

-- ---------------------------------------------------------------------------
-- frost_mfa_bindings — FROSTR share ↔ NFC card linkage (existing frost tables
-- extend; this table is the MFA binding layer per PRD §6.5).
-- PRD 4.2 columns: share_id + nfc_card_id + threshold + participants.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS frost_mfa_bindings (
  share_id text PRIMARY KEY,
  nfc_card_id text REFERENCES nfc_cards (id) ON DELETE SET NULL,
  threshold int NOT NULL,
  participants int NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE frost_mfa_bindings DROP CONSTRAINT IF EXISTS fmb_threshold_positive;
ALTER TABLE frost_mfa_bindings ADD CONSTRAINT fmb_threshold_positive CHECK (threshold >= 1);

ALTER TABLE frost_mfa_bindings DROP CONSTRAINT IF EXISTS fmb_participants_positive;
ALTER TABLE frost_mfa_bindings ADD CONSTRAINT fmb_participants_positive CHECK (participants >= 1);

ALTER TABLE frost_mfa_bindings DROP CONSTRAINT IF EXISTS fmb_threshold_lte_participants;
ALTER TABLE frost_mfa_bindings ADD CONSTRAINT fmb_threshold_lte_participants CHECK (threshold <= participants);

CREATE INDEX IF NOT EXISTS idx_fmb_nfc_card
  ON frost_mfa_bindings (nfc_card_id);

-- ---------------------------------------------------------------------------
-- Row Level Security — draft proposal following 001/002 pattern
-- (service_role only; bindings gate signing authority). Founder + Security
-- to confirm. No public read proposed for this table.
-- ---------------------------------------------------------------------------
ALTER TABLE frost_mfa_bindings ENABLE ROW LEVEL SECURITY;

CREATE POLICY fmb_service_only
  ON frost_mfa_bindings
  FOR ALL
  USING (
    current_setting('request.jwt.claims', true)::jsonb ->> 'role' = 'service_role'
  );

-- ---------------------------------------------------------------------------
-- Comments for documentation
-- ---------------------------------------------------------------------------
COMMENT ON TABLE frost_mfa_bindings IS
  'FROSTR share to NFC card bindings. Each share requires its bound tag plus PIN. No key material (S1). k-of-n enforced by threshold <= participants.';

COMMENT ON COLUMN frost_mfa_bindings.share_id IS
  'FROSTR share identifier (references existing frost ceremony shares).';

COMMENT ON COLUMN frost_mfa_bindings.nfc_card_id IS
  'Bound NFC card id (references nfc_cards(id)). SET NULL on card delete; re-bind spare on revoke per PRD §6.5.';

COMMIT;

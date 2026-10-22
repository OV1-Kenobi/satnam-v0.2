-- =============================================================================
-- APPROVAL MARKER — founder gate LIFTED 2026-10-08
--   Gate lifted by founder decision 2026-10-08 (D5.2): migrations 008-011 are
--   approved to apply.
--   Readiness review 2026-10-22: 008 and 009 were reviewed for readiness and
--   their conditions C1-C5 recorded (planning/2026/10-october/
--   22-plan-bot-mother-lineage-expiry-build/25-review-migrations-008-009-readiness.md).
--   C2-C5 are closed by this file set.
--   CONDITION C1 IS OPERATIONAL: 008 is NEVER applied without 013 in the SAME
--   window. 008 creates nfc_issuer_public_read and nfc_cards_public_read and 013
--   drops them; an apply that stops between 011 and 013 leaves card inventory,
--   owner pubkeys and group ids readable with the anon key.
-- Migration draft COPY: 009_frost_mfa_bindings.sql
-- (Numbered copy of 0xx_frost_mfa_bindings.sql; original 0xx file stays
-- untouched as the audit trail. CORRECTION 2026-09-28: repo shows 001-007,
-- so this is 008's successor = 009. Prior 016 numbering withdrawn.)
-- Product authority: PRD-N424-MFA-Mobile-Signing.md §4.2 (FROSTR linkage)
-- Depends on: 008_nfc_issuer_and_counters.sql (nfc_cards must exist first)
-- Satnam tree refs (read-only via git show): base 24c50d1 / HEAD ad39d7a
-- Conventions matched to 001-007: forward-only BEGIN/COMMIT, IF NOT EXISTS,
--   idx_ index style, named CHECK constraints, RLS, COMMENT ON.
-- Existing convention: NO down-migration section in 001-007 (forward-only).
--   Rollback is documented in wp0a-migration-review.md (migration-down +
--   table-drop in disposable copy only).
-- Static draft only; no database contacted; no suite claimed beyond file reads.
-- S1: No key material in this table. Each share's nsec sub-key is wrapped with
--   that tag's xorWrappingKeys client-side; Supabase holds only the linkage.
-- RLS NOTE (from 005-007 read 2026-09-28): 005/007 use service-only RLS with
--   NO policies. Content below was UNCHANGED from the 0xx original as drafted;
--   it is amended 2026-10-22 under readiness-review conditions C4 and C5
--   (findings 72-77) — see the shape note below, the guarded policy and the
--   added REVOKE. No content change was forced by 008-014 at copy time because
--   008-014 were NOT-FOUND in the repo at any ref searched.
-- =============================================================================

BEGIN;

-- ---------------------------------------------------------------------------
-- frost_mfa_bindings — FROSTR share ↔ NFC card linkage. This table IS the MFA
-- binding layer per PRD §6.5; the FROST module keeps its profiles and shares in
-- the client vault, so there is no other FROST table in this corpus to extend.
--
-- PRD 4.2 listed: share_id + nfc_card_id + threshold + participants. Two of
-- those labels do not match the code and are corrected below (readiness-review
-- finding 73 and 74); the shape is taken from the producer, not the label.
--
-- SHAPE TAKEN FROM THE CONSUMER (finding 73): the FROST module keys every
--   profile and share by the GROUP PUBLIC KEY — src/lib/frost/types.ts
--   BfProfile.groupPubkey, and src/lib/frost/vault-storage.ts stores
--   frost/{groupPubkey}.bfprofile and frost/{groupPubkey}.bfshare. Nothing in
--   src/ produces or consumes a share_id (the only shareId literals are
--   unrelated nulls in the claim path), so the natural key is group_pubkey.
--
-- SHAPE TAKEN FROM THE CONSUMER (finding 74): the code's `participants` is a
--   LIST of hex pubkeys in share-index order (BfProfile.participants); its
--   COUNT is a different field, totalShares (BfProfile.totalShares). The count
--   column is therefore named total_shares and the list is carried in
--   participant_pubkeys. The list may legitimately be EMPTY: the DKG path
--   records `participants: []` while totalShares is group.members.length, so no
--   equality CHECK between the array and the count is valid.
--
-- REVOCATION IS REPRESENTABLE (finding 75): status active|revoked plus
--   revoked_at, and the card link is ON DELETE RESTRICT, so a card row cannot
--   be deleted while a binding still references it. "Never bound" (NULL link,
--   status active) and "binding withdrawn" (status revoked) are now different
--   stored states; a delete can no longer quietly un-gate a share.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS frost_mfa_bindings (
  group_pubkey text PRIMARY KEY,
  nfc_card_id text REFERENCES nfc_cards (id) ON DELETE RESTRICT,
  threshold int NOT NULL,
  total_shares int NOT NULL,
  participant_pubkeys text[] NOT NULL DEFAULT '{}',
  status text NOT NULL DEFAULT 'active',
  revoked_at timestamptz,
  created_at timestamptz DEFAULT now()
);

-- Threshold floor is 2, not 1 (finding 72): the only FROST ceremony code
-- refuses anything lower — src/lib/frost/ceremony.ts throws
-- 'FROST threshold must be at least 2' in runTrustedDealerCreation and in
-- initiateDkg. threshold = 1 would bind one share, and one card tap would sign.
ALTER TABLE frost_mfa_bindings DROP CONSTRAINT IF EXISTS fmb_threshold_at_least_two;
ALTER TABLE frost_mfa_bindings ADD CONSTRAINT fmb_threshold_at_least_two CHECK (threshold >= 2);

ALTER TABLE frost_mfa_bindings DROP CONSTRAINT IF EXISTS fmb_total_shares_positive;
ALTER TABLE frost_mfa_bindings ADD CONSTRAINT fmb_total_shares_positive CHECK (total_shares >= 1);

ALTER TABLE frost_mfa_bindings DROP CONSTRAINT IF EXISTS fmb_threshold_lte_total_shares;
ALTER TABLE frost_mfa_bindings ADD CONSTRAINT fmb_threshold_lte_total_shares CHECK (threshold <= total_shares);

ALTER TABLE frost_mfa_bindings DROP CONSTRAINT IF EXISTS fmb_status_valid;
ALTER TABLE frost_mfa_bindings ADD CONSTRAINT fmb_status_valid CHECK (status IN ('active', 'revoked'));

ALTER TABLE frost_mfa_bindings DROP CONSTRAINT IF EXISTS fmb_revoked_at_required;
ALTER TABLE frost_mfa_bindings ADD CONSTRAINT fmb_revoked_at_required CHECK (status <> 'revoked' OR revoked_at IS NOT NULL);

CREATE INDEX IF NOT EXISTS idx_fmb_nfc_card
  ON frost_mfa_bindings (nfc_card_id);

-- ---------------------------------------------------------------------------
-- Row Level Security — draft proposal following 001/002 pattern
-- (service_role only; bindings gate signing authority). Founder + Security
-- to confirm. No public read proposed for this table.
-- ---------------------------------------------------------------------------
ALTER TABLE frost_mfa_bindings ENABLE ROW LEVEL SECURITY;

-- Re-run safety (finding 77): the policy is dropped first, the same
-- DROP ... IF EXISTS + CREATE pattern 013/014 use for policies and triggers.
DROP POLICY IF EXISTS fmb_service_only ON frost_mfa_bindings;

CREATE POLICY fmb_service_only
  ON frost_mfa_bindings
  FOR ALL
  USING (
    current_setting('request.jwt.claims', true)::jsonb ->> 'role' = 'service_role'
  );

-- Belt-and-braces on top of RLS, following the REVOKE precedent in 007 and 010
-- (finding 76). service_role is intentionally NOT in this list.
REVOKE ALL ON TABLE frost_mfa_bindings FROM anon, authenticated;

-- ---------------------------------------------------------------------------
-- Comments for documentation
-- ---------------------------------------------------------------------------
COMMENT ON TABLE frost_mfa_bindings IS
  'FROSTR share to NFC card bindings. Each share requires its bound tag plus PIN. No key material (S1). k-of-n is enforced as 2 <= threshold <= total_shares; the share is identified by group_pubkey, which is the identity the FROST module keys a group by. Revocation is status = revoked plus revoked_at; a card delete is REFUSED while a binding references it (ON DELETE RESTRICT), so removing a card can never silently un-gate a share.';

COMMENT ON COLUMN frost_mfa_bindings.group_pubkey IS
  'FROST group public key (hex) — the identity the FROST module keys every profile and share by (BfProfile.groupPubkey; vault paths frost/{groupPubkey}.bfprofile and frost/{groupPubkey}.bfshare). No share_id producer exists in the code.';

COMMENT ON COLUMN frost_mfa_bindings.nfc_card_id IS
  'Bound NFC card id (references nfc_cards(id)). NULL means never bound; a withdrawn binding keeps its reference and sets status = revoked, so NULL and revoked are distinguishable. ON DELETE RESTRICT: a card that still has a binding cannot be deleted.';

COMMENT ON COLUMN frost_mfa_bindings.threshold IS
  'Signing threshold (t). Minimum 2, enforced by fmb_threshold_at_least_two, because the FROST ceremony refuses anything lower.';

COMMENT ON COLUMN frost_mfa_bindings.total_shares IS
  'Total shares (n) — the code field BfProfile.totalShares. Distinct from participant_pubkeys, which the DKG path leaves empty while total_shares is populated.';

COMMENT ON COLUMN frost_mfa_bindings.participant_pubkeys IS
  'Participant public keys in share-index order — the code field BfProfile.participants (hex[]). May be empty when the profile came from the DKG path, which records the member set in encodedGroupPkg and sets participants [].';

COMMENT ON COLUMN frost_mfa_bindings.status IS
  'active | revoked. Revocation is representable without erasing the card reference (finding SEC-G2-BM-75).';

COMMENT ON COLUMN frost_mfa_bindings.revoked_at IS
  'When the binding was withdrawn. Required when status = revoked (fmb_revoked_at_required); NULL while active.';

COMMIT;

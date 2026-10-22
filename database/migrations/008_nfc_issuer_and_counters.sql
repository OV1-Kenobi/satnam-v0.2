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
-- Migration draft COPY: 008_nfc_issuer_and_counters.sql
-- (Numbered copy of 0xx_nfc_issuer_and_counters.sql; original 0xx file stays
-- untouched as the audit trail. CORRECTION 2026-09-28: founder confirmed the
-- recalled 001-014 set belonged to a different codebase; repo ls-tree shows
-- 001-007, so next = 008. Prior 015 numbering withdrawn.)
-- Plan: 28-plan-n424-mfa-lnbits-removal, Phase 0 WP-0A (Repository Steward)
-- Product authority: PRD-N424-MFA-Mobile-Signing.md §4.2 (Supabase shared truth)
--   PRD read via git show ad39d7a8ae0f1fc6e5d3299088d8ad70bbe115bf:planning/
--   2026/09-september/27-prd-n424-mfa/PRD-N424-MFA-Mobile-Signing.md (141 lines)
-- Satnam tree refs (read-only via git show): base 24c50d1 / HEAD ad39d7a
-- Conventions matched to 001-007: forward-only BEGIN/COMMIT, IF NOT EXISTS,
--   idx_ index style, named CHECK constraints, RLS, COMMENT ON.
-- Existing convention: NO down-migration section in 001-007 (forward-only).
--   Rollback is documented in wp0a-migration-review.md (migration-down +
--   table-drop in disposable copy only).
-- Depends on: 002_groups_agents_whitelist.sql — nfc_cards.group_id now carries
--   the foreign key to groups(id) (readiness-review condition C2 / finding 61),
--   so 008 must be applied after 002 or the CREATE TABLE fails on a missing
--   referenced relation.
-- Static draft only; no database contacted; no suite claimed beyond file reads.
-- S1: No k0..k4 columns in Supabase. Key material lives in satnamd Vault only.
-- RLS NOTE (from 005-007 read 2026-09-28): 005/007 use service-only RLS with
--   NO policies (stricter than the public-read proposal below for issuer/cards
--   discovery mirrors). Content below was UNCHANGED from the 0xx original as
--   drafted; it is amended 2026-10-22 under readiness-review conditions C2 and
--   C3 (findings 59-65) — see the consumer-fact notes in sections 1 and 2 and
--   the corrected nfc_cards table comment. The public-read choice is flagged for
--   founder + Security decision in wp0a-migrations-actual-state.md, and
--   condition C1 now governs it operationally. No content change was forced by
--   008-014 at copy time because 008-014 were NOT-FOUND in the repo at any ref
--   searched.
-- =============================================================================

BEGIN;

-- ---------------------------------------------------------------------------
-- 1. nfc_issuer — registrar pubkey that owns the Vault IssuerKey (secret stays
--    in Vault at nfc/issuer.key; only the pubkey mirror lives here).
--    PRD 4.2 columns: id + pubkey (+ created_at housekeeping); 'ver' added from
--    the consumer (SEC-G2-BM-60).
--
--    CONSUMER FACT that fixes the id type (SEC-G2-BM-59): the daemon computes
--    `id = "nfc-issuer-" + getRegistrarPubkey().slice(0, 16)` in
--    satnamd/src/index.ts (POST /nfc/issuer/init) and returns it as the issuer
--    identifier — 27 characters, two hyphens, not a UUID. A uuid column cannot
--    hold it. id is therefore TEXT and carries no DEFAULT: the producer owns
--    the identifier, and a second generated identifier would be a reconciliation
--    bug waiting to happen.
--
--    CONSUMER FACT that fixes the version column (SEC-G2-BM-60): the same route
--    returns `ver: stored.ver`; satnamd/src/lib/nfc/verifier.ts types
--    loadIssuerKey() as `{ key, ver: number }`; satnamd/src/lib/vault/seal.ts
--    seeds the envelope at ver 1 and parseEnvelope rejects ver < 1. The column
--    is named and typed after the code: ver int, minimum 1.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS nfc_issuer (
  id text PRIMARY KEY,           -- `nfc-issuer-<16 hex>` exactly as the daemon emits it
  pubkey text NOT NULL,          -- registrar pubkey that owns IssuerKey (Vault holds secret)
  ver int NOT NULL DEFAULT 1,    -- issuer-key rotation version (Vault envelope ver; minimum 1)
  created_at timestamptz DEFAULT now()
);

-- Named shape guards (SEC-G2-BM-65; abbrev nfi_ per 001/002/010 convention).
-- Each constraint is dropped-if-exists first, so the guard pair is re-runnable
-- and the file's only re-run failure point stays the unguarded policies below.
-- nfi_id_shape pins the producer's format; a UUID, an nsec or free prose cannot
-- be inserted. nfi_pubkey_hex is the 001/002 pubkey guard; it also excludes a
-- pasted `nsec1…` by construction.
ALTER TABLE nfc_issuer DROP CONSTRAINT IF EXISTS nfi_id_shape;
ALTER TABLE nfc_issuer ADD CONSTRAINT nfi_id_shape CHECK (id ~ '^nfc-issuer-[0-9a-f]{16}$');

ALTER TABLE nfc_issuer DROP CONSTRAINT IF EXISTS nfi_pubkey_hex;
ALTER TABLE nfc_issuer ADD CONSTRAINT nfi_pubkey_hex CHECK (pubkey ~ '^[0-9a-f]{64}$');

ALTER TABLE nfc_issuer DROP CONSTRAINT IF EXISTS nfi_ver_positive;
ALTER TABLE nfc_issuer ADD CONSTRAINT nfi_ver_positive CHECK (ver >= 1);

-- ---------------------------------------------------------------------------
-- 2. nfc_cards — shared mirror row per provisioned tag. No key material.
--    PRD 4.2 columns: id + uid + version + state + owner_pubkey + group_id +
--    last_ctr, with UNIQUE(uid) and CHECK(state).
--    ID = PRF(IssuerKey, 0x2d003f7b || UID)[:16 hex] (derived server-side in
--    Vault; stored here as opaque identifier only).
--
--    CONSUMER FACT that resolves the id/version contradiction (SEC-G2-BM-62):
--    the derivation takes NO version input (satnamd/src/lib/nfcIssuer.ts
--    deriveCardId, and deriveCardKeys uses version only for the card key), and
--    satnamd/src/index.ts POST /nfc/wipe/:id rewrites the SAME id in place with
--    version + 1. The model is one row per card with a MUTABLE version, so the
--    uniqueness is (uid); the old UNIQUE (uid, version) described a row set the
--    primary key makes impossible.
--
--    CONSUMER FACT that fixes the tenant key (SEC-G2-BM-61): groups.id is uuid
--    (002), and 010's ratified shape is `group_id uuid REFERENCES groups(id)
--    ON DELETE CASCADE`. group_id is therefore uuid with that FK. It stays
--    NULLABLE on purpose: the daemon's card record (uid, version, state, id,
--    keys, createdAt — see POST /nfc/provision) carries no group, so NOT NULL
--    would require a producer that does not exist.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS nfc_cards (
  id text PRIMARY KEY,           -- ID = PRF(IssuerKey, 0x2d003f7b || UID)[:16 hex]
  uid text NOT NULL,             -- 7B hex
  version int NOT NULL DEFAULT 0,
  state text NOT NULL CHECK (state IN ('configured', 'reset')),
  owner_pubkey text,             -- which member owns this tag (for FROSTR mapping)
  group_id uuid REFERENCES groups(id) ON DELETE CASCADE,  -- optional family/DAO group; NULL = not group-scoped
  last_ctr int NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  UNIQUE (uid)
);

-- Named shape and S1 guards (SEC-G2-BM-65, and last_ctr's bound is
-- SEC-G2-BM-63). Each is dropped-if-exists first so the pair is re-runnable.
-- The two hex guards below are exactly the validators the code already runs:
-- uid `^[0-9a-f]{14}$` (POST /nfc/provision) and id `^[0-9a-f]{16}$`
-- (POST /nfc/wipe/:id, POST /nfc/backup/:id). The explicit nsec1 guard is the
-- 010 nib_nprofile_not_key_material precedent: before 013 the table is publicly
-- readable, so a pasted secret must be refused at the row, not only by the
-- narrower hex shape.
ALTER TABLE nfc_cards DROP CONSTRAINT IF EXISTS nfc_id_shape;
ALTER TABLE nfc_cards ADD CONSTRAINT nfc_id_shape CHECK (id ~ '^[0-9a-f]{16}$');

ALTER TABLE nfc_cards DROP CONSTRAINT IF EXISTS nfc_uid_hex;
ALTER TABLE nfc_cards ADD CONSTRAINT nfc_uid_hex CHECK (uid ~ '^[0-9a-f]{14}$');

ALTER TABLE nfc_cards DROP CONSTRAINT IF EXISTS nfc_owner_pubkey_hex;
ALTER TABLE nfc_cards ADD CONSTRAINT nfc_owner_pubkey_hex CHECK (owner_pubkey IS NULL OR owner_pubkey ~ '^[0-9a-f]{64}$');

ALTER TABLE nfc_cards DROP CONSTRAINT IF EXISTS nfc_owner_pubkey_not_key_material;
ALTER TABLE nfc_cards ADD CONSTRAINT nfc_owner_pubkey_not_key_material CHECK (owner_pubkey IS NULL OR owner_pubkey !~* 'nsec1');

ALTER TABLE nfc_cards DROP CONSTRAINT IF EXISTS nfc_last_ctr_non_negative;
ALTER TABLE nfc_cards ADD CONSTRAINT nfc_last_ctr_non_negative CHECK (last_ctr >= 0);

CREATE INDEX IF NOT EXISTS idx_nfc_cards_owner
  ON nfc_cards (owner_pubkey);

CREATE INDEX IF NOT EXISTS idx_nfc_cards_group
  ON nfc_cards (group_id);

CREATE INDEX IF NOT EXISTS idx_nfc_cards_state
  ON nfc_cards (state);

-- ---------------------------------------------------------------------------
-- 3. nfc_backups — opaque client-side encrypted blob store. Server cannot
--    decrypt (AES-GCM with PIN-derived key; see PRD §6.4 / §7).
--    PRD 4.2 columns: id + enc_blob (+ created_at housekeeping).
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS nfc_backups (
  id text PRIMARY KEY REFERENCES nfc_cards (id) ON DELETE CASCADE,
  enc_blob text NOT NULL,        -- AES-GCM with PIN-derived key, stored for user download, NOT server-decryptable
  created_at timestamptz DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- Row Level Security — draft proposal following 001/002 pattern
-- (service_role write; public read on issuer/cards discovery mirrors;
-- service-only on opaque backup blobs). Founder + Security to confirm.
-- ---------------------------------------------------------------------------
ALTER TABLE nfc_issuer ENABLE ROW LEVEL SECURITY;

CREATE POLICY nfc_issuer_public_read
  ON nfc_issuer
  FOR SELECT
  USING (true);

CREATE POLICY nfc_issuer_service_write
  ON nfc_issuer
  FOR ALL
  USING (
    current_setting('request.jwt.claims', true)::jsonb ->> 'role' = 'service_role'
  );

ALTER TABLE nfc_cards ENABLE ROW LEVEL SECURITY;

CREATE POLICY nfc_cards_public_read
  ON nfc_cards
  FOR SELECT
  USING (true);

CREATE POLICY nfc_cards_service_write
  ON nfc_cards
  FOR ALL
  USING (
    current_setting('request.jwt.claims', true)::jsonb ->> 'role' = 'service_role'
  );

ALTER TABLE nfc_backups ENABLE ROW LEVEL SECURITY;

CREATE POLICY nfc_backups_service_only
  ON nfc_backups
  FOR ALL
  USING (
    current_setting('request.jwt.claims', true)::jsonb ->> 'role' = 'service_role'
  );

-- ---------------------------------------------------------------------------
-- Comments for documentation
-- ---------------------------------------------------------------------------
COMMENT ON TABLE nfc_issuer IS
  'NFC issuer registry mirror. Vault holds the IssuerKey secret; Supabase holds only the registrar pubkey. No key material (S1).';

COMMENT ON TABLE nfc_cards IS
  'NFC card mirror rows. No k0..k4 key material (S1). Counter monotonicity is NOT enforced by this database: this file creates no writer, no trigger and no RPC, and the predicate is cross-row so a CHECK cannot express it (SEC-G2-BM-64). The replay defence that exists today lives in satnamd — the Vault compare-and-set on the sealed counter record in satnamd/src/lib/vault/storage.ts (lastCtr >= expectedNext returns stale) — and independently in the client serialised counter store, which is guarded by a per-card Web Lock. A future writer must perform its own compare-and-set (UPDATE ... WHERE last_ctr < :next RETURNING last_ctr). last_ctr is NOT NULL with a >= 0 check here: that bounds the value, it does not make it monotonic.';

COMMENT ON TABLE nfc_backups IS
  'Opaque encrypted backup blobs (client-side AES-GCM). NOT server-decryptable.';

COMMIT;

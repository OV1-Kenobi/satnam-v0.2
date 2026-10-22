-- =============================================================================
-- DRAFT FOR REVIEW ONLY — DO NOT APPLY — DO NOT PROMOTE WITHOUT FOUNDER GATE
-- Migration draft: 015_bot_lineage_and_expiry.sql
-- Plan: 22-plan-bot-mother-lineage-expiry-build, Work Package WP-A
-- Owner: Implementation Agent (draft) — promotion to a live database is a
--        separate, founder-gated step
-- Date drafted: 2026-10-21
--
-- IMPLEMENTATION STATUS — WP-A, RESUMED 2026-10-21 AFTER A FOUNDER-DIRECTED
--   AMENDMENT. The first attempt stopped at step 6 with two contradictions in
--   the D-2 objects rather than inventing a resolution. Both are now resolved by
--   `16-amendment-d2-deferrability-and-withdrawal.md`, which GOVERNS where it
--   differs from `09` and `13`:
--
--   B1. RESOLVED — the constraint's timing changes, nothing else. The
--       `superseded_by` self-FK is declared `DEFERRABLE INITIALLY DEFERRED`.
--       The function updates the old row to name the successor and only then
--       inserts that successor, so an IMMEDIATE FK check fires at the end of the
--       UPDATE against a row that does not yet exist and every scheduled
--       rotation raises 23503. Deferred, the check happens at COMMIT, by which
--       time the referenced row exists. `ON DELETE RESTRICT`, the partial unique
--       index and every CHECK are unchanged; the deferred constraint still
--       refuses a dangling reference at COMMIT.
--   B2. RESOLVED BY NARROWING THE FUNCTION. `p_reason = 'withdrawn'` is refused
--       with SQLSTATE 0A000 (`feature_not_supported`) before any read or write.
--       09 §4.2 defines a withdrawal as ending the authority WITHOUT a
--       replacement, while this function always inserts a successor; accepting
--       the value would write the exact ambiguity D-2 exists to remove. A
--       revoke-only withdrawal path is deferred to a later change-group and is
--       NOT part of this migration.
--
--   THIS FILE IS STILL NOT APPLY-READY. It has never been through a PostgreSQL
--   engine. Operator-checklist step 10 below is a named, required pre-apply
--   step: a parse-and-execute check against a disposable instance, including the
--   two live B1 assertions and the B2 refusal. The assertions in
--   tests/database/migration-015.test.ts are file facts, not database facts.
--
-- IMPLEMENTATION STATUS — WP-D, 2026-10-21: FOUNDER-DIRECTED AMENDMENT R-WPB-1
--   (`18-amendment-r-wpb-1-row-version.md`) APPLIED. `row_version` is a spawn-row
--   member that the published `row_hash` composition covers, and this table had
--   no column for it, so a third-party read-back verifier could not obtain a
--   value the hash commits to. WP-B carried the field explicitly with no default
--   (so a wrong value failed loudly as `row-hash-mismatch`), but the field had no
--   source. The amendment adds it as a column: smallint, NOT NULL, constrained to
--   1 for this version (`se_row_version_current`), commented, with NO DEFAULT —
--   a future version bump must be a new digest domain and a widened constraint,
--   never a silent default. The verifier reads it FROM THE ROW (`spawn-log.ts`'s
--   `rowPayloadOf`), never from a caller-supplied argument. Cost is one column and
--   one CHECK now because `015` has never been applied to any database.
--
--   The twelve-member commitment, the append-only objects, the chain constraints,
--   the supersession objects and the `expires_at` additions are untouched by this
--   amendment, and `row_version` is unrelated to the credential's `cred_version`.
--
-- DESIGN AUTHORITY (all read in full):
--   planning/2026/10-october/22-plan-bot-mother-lineage-expiry-build/
--     16-amendment-d2-deferrability-and-withdrawal.md
--                                              (founder-directed 2026-10-21;
--                                               GOVERNS `09` and `13` for the
--                                               two D-2 objects marked B1/B2)
--     09-design-final-engineering-lead.md      (G1c final design)
--     13-design-patch-engineering-lead.md      (G1e patch — SUPERSEDES 09 where
--                                               the two differ; applied here at
--                                               §9 SEC-G2-BM-43 and §10.1)
--     14-security-verdict-g2d.md               (APPROVE; R1-R4 non-blocking)
--     05-design-revision-engineering-lead.md    §3 — the `015` skeleton that
--                                               09 §1.4 carries forward unchanged
--
-- FILENAME NOTE. 09 §11.2 names this artefact
--   `015_spawn_log_and_binding_expiry.sql`. The WP-A implementation instruction
--   of 2026-10-21 names it `015_bot_lineage_and_expiry.sql`. The instruction
--   governs the name; the contents are the design's. Nothing depends on the
--   filename, so a later reconciliation is a rename and nothing else.
--
-- DEPENDENCY, STATED PLAINLY. This migration alters `nostr_identity_bindings`
--   and references `delegated_authority` and `groups`, all created only by
--   `010_bot_identity_and_delegation.sql`, which carries a DO NOT APPLY banner
--   at `010:2`. 015 is NOT APPLICABLE IN ANY ENVIRONMENT until 010 is lifted
--   and applied. This file does not unblock 010, does not weaken its banner,
--   and does not propose lifting it.
--
--   Full dependency set (for the DevOps review): 008 -> 013, 011 -> 014,
--   010 -> 015. Numeric order is NOT a valid apply order while the banners
--   stand: 013 fails without 008, and 014 states its own dependency on 011
--   (`014:7`).
--
-- HOUSE CONVENTION MATCHED (head of `010`, and `014` for the append-only
--   pattern): forward-only BEGIN/COMMIT; CREATE TABLE IF NOT EXISTS; snake_case
--   plural table names; uuid PK DEFAULT gen_random_uuid(); named constraints
--   with an abbreviation prefix; RLS policy named `<abbrev>_service_only` using
--   `current_setting('request.jwt.claims', true)::jsonb ->> 'role' =
--   'service_role'`; REVOKE from anon, authenticated; COMMENT ON for tables,
--   key columns, indexes and functions; CREATE OR REPLACE FUNCTION with
--   `SET search_path = public` (`014:46`); NO down-migration section.
--
--   Deliberate, declared departures (both from `05` §3.2, both explained there):
--   1. `spawn_events.created_at` is `text`, not `timestamptz`. The column holds
--      the exact bytes that are hashed, so a verifier rebuilding the payload
--      from columns reproduces the digest. G2 C3; `05` §3.2.1.
--   2. `spawn_events.group_id` is `ON DELETE RESTRICT`, not `CASCADE`. RESTRICT
--      refuses before cascading, so the error names the constraint the operator
--      hit, and the posture is explicit: a group that has lineage cannot be
--      deleted. G2 C8/C9; `05` §3.2.2.
--
-- SECURITY INVARIANTS:
--   S1: No key material. No key-bearing column is created here; the spawn log
--       records evidence about births and deaths, never the means of signing.
--       `se_spec_not_key_material` is a defensive guard on the one free-form
--       jsonb column.
--   S6: No CMAC value, no PICC data and no NFC field appears in this file.
--
-- NO SEED DATA: this migration contains zero INSERT statements for business
--   rows. The only INSERT is inside `da_supersede_and_insert`, which runs when
--   an authenticated caller invokes it, not at apply time.
--
-- =============================================================================
-- OPERATOR CHECKLIST — APPLY STEP ONLY, NOT PROVEN BY `npm test`
--
-- The design (`09` §12.3) classifies the following as DATABASE FACTS. No unit
-- test can prove them; only the apply step can. They must be checked against
-- the applying database and recorded, and they must NOT be reported as verified
-- on the strength of a green test suite.
--
--   1. `spawn_events` exists with fifteen columns (fourteen plus `row_version`,
--      added by amendment R-WPB-1), and
--      `se_chain_unique`, `se_birth_once` and `se_tombstone_once` exist as
--      UNIQUE indexes with the predicates declared below.
--   2. Every `se_*` and `da_*` CHECK named in this file exists, and
--      `se_terminal_status_vocab` refuses 'suspended'. This includes
--      `se_row_version_current`: an INSERT carrying `row_version = 2` must be
--      refused with `23514`, which is the database half of R-WPB-1 (the column is
--      NOT NULL with no DEFAULT, so an INSERT that omits it must be refused too).
--   3. All THREE append-only objects exist: `spawn_events_append_only()`,
--      the row trigger `se_append_only` (UPDATE OR DELETE) and the
--      statement-level trigger `se_no_truncate` (BEFORE TRUNCATE). Verify by
--      attempting an UPDATE, a DELETE and a TRUNCATE as a role that can bypass
--      RLS; each must raise `restrict_violation`.
--   4. A DELETE of a `nostr_identity_bindings` or `delegated_authority` row
--      that a spawn event references raises `restrict_violation` from
--      `se_append_only` (the SET NULL action fires an UPDATE, and the trigger
--      refuses it). This is the declared intent of `05` §3.2.3, not an accident.
--   5. `delegated_authority.superseded_by` refuses a DELETE of the successor
--      row (`23503`), because the FK is ON DELETE RESTRICT. See the comment on
--      the constraint for why a `'superseded'` predecessor cannot simply clear
--      its successor columns.
--   6. `da_supersede_and_insert` runs with INVOKER rights: query
--      `prosecdef = false` in `pg_proc`. It must NOT be SECURITY DEFINER.
--   7. RLS: `has_table_privilege('anon', 'spawn_events', 'SELECT') = false`,
--      the same for `authenticated`, and the policy `se_service_only` is the
--      only policy on the table.
--   8. PRE-EXISTING-ROW VALIDATION. `ALTER TABLE ... ADD CONSTRAINT` validates
--      rows that already exist. On a schema applied in the declared order
--      (010 then 015) the tables are empty, so every constraint validates
--      trivially. If `delegated_authority` or `nostr_identity_bindings` is NOT
--      empty when 015 is applied, confirm before applying that:
--        - no `delegated_authority` row has status = 'revoked' with a NULL
--          `revoked_at` (else `da_revoked_at_required` fails);
--        - no `nostr_identity_bindings` row has role = 'offspring' with a NULL
--          `expires_at` (else `nib_offspring_expiry_required` fails).
--      This is a documented Postgres behaviour, not an observed one
--      (`09` §14.1 item 4).
--   9. The three `se_*` index comments below record the `binding_id IS NULL`
--      dependency: Postgres treats NULLs as distinct, so if a `SET NULL` ever
--      passed, the "exactly once" indexes would silently weaken.
--
--  10. PARSE AND EXECUTE CHECK AGAINST A DISPOSABLE POSTGRES INSTANCE — a named
--      step, required BEFORE apply. This SQL has never been through a PostgreSQL
--      engine; the unit suite reads the file as text only, so nothing below is
--      proven until this step is run and recorded. On a throwaway instance
--      (local container or ephemeral branch — never a live database):
--
--        a. apply the declared dependency chain in its stated order (008, 013,
--           011, 014, 010 — see DEPENDENCY above), then this file; record the
--           engine version and the exact commands used. If a prerequisite fails
--           to apply on the disposable instance, record that as a finding and
--           route it — do not edit this file to work around it;
--        b. confirm this file parses and commits with no error;
--        c. B1 live assertion — a rotation through `da_supersede_and_insert`
--           ('superseded', against an existing active delegation) RETURNS a new
--           id and COMMITs. The deferred self-FK must not fire during the
--           UPDATE that names the not-yet-inserted successor;
--        d. B1 negative live assertion — an UPDATE that points `superseded_by`
--           at a uuid that does not exist must still be REFUSED at COMMIT with
--           23503. Deferral moves the check; it does not remove it;
--        e. B2 live assertion — `da_supersede_and_insert(..., 'withdrawn')`
--           raises SQLSTATE 0A000 and writes nothing: the active row's status
--           and both tables' row counts must be identical before and after.
--
--      Record the observed SQLSTATEs verbatim. A text assertion cannot prove
--      (c), (d) or (e); they must not be reported as verified on a green
--      `npm test`.
--
-- =============================================================================

BEGIN;

-- =============================================================================
-- 1. `expires_at` on nostr_identity_bindings  (C-1)
--
--    NULL means permanent. Required for role = 'offspring', optional for
--    'adult', 'guardian' and 'steward'. The four reasons the offspring rule is
--    mandatory are recorded at `09` §1.4 / `05` §3.1 and are not restated here.
--    The ten-year ceiling is APPLICATION-side (`register-identity.ts:321-324`,
--    `binding-payload.ts:42`, `:120-122`); this DDL does not re-invent it.
-- =============================================================================

ALTER TABLE nostr_identity_bindings
  ADD COLUMN expires_at timestamptz;

-- A dependent identity must have a death date. An adult must not: giving
-- adults an implicit death date would retire the Bot-Mother and every adult on
-- a schedule nobody set.
ALTER TABLE nostr_identity_bindings
  ADD CONSTRAINT nib_offspring_expiry_required
  CHECK (role <> 'offspring' OR expires_at IS NOT NULL);

-- An expiry that is already past at creation is a wiring mistake.
ALTER TABLE nostr_identity_bindings
  ADD CONSTRAINT nib_expiry_after_creation
  CHECK (expires_at IS NULL OR expires_at > created_at);

-- Sweep/read path: "which live bindings in this group die next". Partial,
-- because permanent bindings have no place in an expiry scan.
CREATE INDEX IF NOT EXISTS idx_nib_expiry
  ON nostr_identity_bindings (group_id, expires_at)
  WHERE expires_at IS NOT NULL;

COMMENT ON COLUMN nostr_identity_bindings.expires_at IS
  'Lifetime of this bound identity, and the revocation bound a credential must not outlive. '
  || 'NULL means permanent and must be copied into the credential as null (the credential still gets a short not_after: a permanent identity does NOT get a permanent credential). '
  || 'Required for role = offspring (nib_offspring_expiry_required); optional for adult, guardian and steward. '
  || 'Enforced at the decision point and recorded in spawn_events as a tombstone; never written by a scheduler.';

-- =============================================================================
-- 2. spawn_events — the append-only birth/death chain  (C-3, C-4)
--
--    One row per lineage event in a group. Each row's `row_hash` commits to its
--    payload AND to its predecessor, so a chain that is edited or re-ordered
--    fails its own recomputation and a fork fails `se_chain_unique`.
--
--    row_hash = lowercase_hex( SHA-256(
--                 domain_tag("spawn-row", row_version)   -- ascii, 0x00-terminated
--              || ascii(prev_hash)                       -- exactly 64 ASCII bytes
--              || utf8( canonical_json(row_payload) ) ) )
--
--    The ORDER is tag, then predecessor, then payload. `prev_hash` is NOT a
--    member of `row_payload`; it is concatenated outside it, which is what lets
--    a writer compute a hash before it knows where the row will land.
--    `spec` is covered only by `spec_hash`, never by `row_hash`.
-- =============================================================================

CREATE TABLE IF NOT EXISTS spawn_events (
  seq             bigserial PRIMARY KEY,
  group_id        uuid NOT NULL REFERENCES groups(id) ON DELETE RESTRICT,
  event_type      text NOT NULL CHECK (event_type IN ('birth','tombstone')),
  -- R-WPB-1 (founder-directed amendment, 2026-10-21): the contract version the
  -- row was hashed under. It is a member of the eleven-member `row_payload` AND
  -- the version the `spawn-row` domain tag carries, so a verifier that rebuilds
  -- the payload from stored columns can reproduce the digest without being told
  -- the version out of band. NOT NULL and NO DEFAULT, deliberately: an insert
  -- must state the version, and a future bump is a new digest domain plus a
  -- widened constraint rather than a silent default that would orphan prior rows.
  row_version     smallint NOT NULL,
  binding_id      uuid REFERENCES nostr_identity_bindings(id) ON DELETE SET NULL,
  subject_pubkey  text NOT NULL,
  parent_pubkey   text,
  delegation_id   uuid REFERENCES delegated_authority(id) ON DELETE SET NULL,
  role            text CHECK (role IN ('adult','offspring')),
  spec            jsonb,
  spec_hash       text,
  terminal_status text,
  created_at      text NOT NULL,
  prev_hash       text NOT NULL,
  row_hash        text NOT NULL
);

-- The version this schema's digest composition implements. A row carrying any
-- other value is refused HERE rather than hashed under a rule the verifier does
-- not implement: `se_row_version_current` is the database half of R-WPB-1, and
-- the code half is that `spawn-log.ts` reads `row_version` from the row.
ALTER TABLE spawn_events
  ADD CONSTRAINT se_row_version_current
  CHECK (row_version = 1);

-- `created_at` stores the exact bytes that are hashed. It is never a
-- timestamptz and is never generated by the database: a server-side
-- re-rendering would change the bytes and every row would fail its own digest
-- check (G2 C3). The grammar is written with `[0-9]` rather than `\d` so the
-- SQL CHECK and the TypeScript grammar (`09` §8.3) are the same characters.
ALTER TABLE spawn_events
  ADD CONSTRAINT se_created_at_shape
  CHECK (created_at ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}[.][0-9]{3}Z$');

ALTER TABLE spawn_events
  ADD CONSTRAINT se_subject_hex
  CHECK (subject_pubkey ~ '^[0-9a-f]{64}$');

ALTER TABLE spawn_events
  ADD CONSTRAINT se_parent_hex
  CHECK (parent_pubkey IS NULL OR parent_pubkey ~ '^[0-9a-f]{64}$');

-- The genesis sentinel is 64 ASCII '0' characters (bytes 0x30, not 32 zero
-- bytes and not NULL), and it satisfies this shape exactly because '0' is in
-- [0-9]. `se_chain_unique` below is what makes the sentinel appear at most once
-- per group, which is the "exactly one genesis" fact C11 asserts. A 63- or
-- 65-character value, an upper-case value, or a value carrying a NUL byte is
-- refused by this CHECK.
ALTER TABLE spawn_events
  ADD CONSTRAINT se_prev_hash_shape
  CHECK (prev_hash ~ '^[0-9a-f]{64}$');

ALTER TABLE spawn_events
  ADD CONSTRAINT se_row_hash_shape
  CHECK (row_hash ~ '^[0-9a-f]{64}$');

ALTER TABLE spawn_events
  ADD CONSTRAINT se_spec_hash_shape
  CHECK (spec_hash IS NULL OR spec_hash ~ '^[0-9a-f]{64}$');

ALTER TABLE spawn_events
  ADD CONSTRAINT se_spec_is_object
  CHECK (spec IS NULL OR jsonb_typeof(spec) = 'object');

-- S1 defensive guard on the one free-form column. `se_spec_hash_shape` already
-- forces 64 hex on the hash, so no separate hash guard is needed (G2 Q4).
ALTER TABLE spawn_events
  ADD CONSTRAINT se_spec_not_key_material
  CHECK (spec IS NULL OR spec::text !~* 'nsec1');

-- A birth carries its spec, its spec hash, a role, and no terminal status.
ALTER TABLE spawn_events
  ADD CONSTRAINT se_birth_shape
  CHECK (event_type <> 'birth'
         OR (spec IS NOT NULL AND spec_hash IS NOT NULL
             AND role IS NOT NULL AND terminal_status IS NULL));

-- An offspring birth names its parent (G2 Q3).
ALTER TABLE spawn_events
  ADD CONSTRAINT se_birth_parent_required
  CHECK (event_type <> 'birth' OR role <> 'offspring' OR parent_pubkey IS NOT NULL);

-- A tombstone is a death: no spec, no role, and a terminal status.
ALTER TABLE spawn_events
  ADD CONSTRAINT se_tombstone_shape
  CHECK (event_type <> 'tombstone'
         OR (spec IS NULL AND spec_hash IS NULL
             AND role IS NULL AND terminal_status IS NOT NULL));

-- `suspended` is NOT a terminal status (K3). A suspension is reversible and a
-- reinstate must not leave a permanent false death in the chain.
ALTER TABLE spawn_events
  ADD CONSTRAINT se_terminal_status_vocab
  CHECK (terminal_status IS NULL
         OR terminal_status IN ('expired','revoked'));

-- -----------------------------------------------------------------------------
-- 2.1 Indexes
--
-- se_chain_unique is the concurrency arbiter: two births in one group cannot
-- both claim the same predecessor, so the loser fails deterministically (23505)
-- instead of forking the chain. It also makes the genesis sentinel appear at
-- most once per group.
--
-- se_birth_once / se_tombstone_once are effective only while `binding_id` is
-- non-null: Postgres treats NULLs as distinct, so if a `SET NULL` ever passed,
-- both partial indexes would admit duplicate NULL rows and the "exactly once"
-- guarantee would silently weaken. That is why §3.2.3 keeps the FK and declares
-- deletion refused by the append-only trigger rather than relying on SET NULL.
-- -----------------------------------------------------------------------------
CREATE UNIQUE INDEX IF NOT EXISTS se_chain_unique
  ON spawn_events (group_id, prev_hash);

CREATE UNIQUE INDEX IF NOT EXISTS se_birth_once
  ON spawn_events (binding_id) WHERE event_type = 'birth';

-- One death per binding (K3). With (binding_id, terminal_status) a binding that
-- expired and was later revoked would write two deaths; the chain records the
-- death, not the status history.
CREATE UNIQUE INDEX IF NOT EXISTS se_tombstone_once
  ON spawn_events (binding_id) WHERE event_type = 'tombstone';

CREATE INDEX IF NOT EXISTS idx_se_group_seq   ON spawn_events (group_id, seq);
CREATE INDEX IF NOT EXISTS idx_se_binding_seq ON spawn_events (binding_id, seq);
CREATE INDEX IF NOT EXISTS idx_se_subject     ON spawn_events (subject_pubkey);

COMMENT ON INDEX se_chain_unique IS
  'At most one row per (group_id, prev_hash): the inter-writer arbiter. Also makes the genesis sentinel (64 ASCII "0") appear at most once per group, which is the "exactly one genesis" fact the connectedness verifier asserts.';

COMMENT ON INDEX se_birth_once IS
  'At most one birth per binding. Effective while binding_id is non-null; a NULLed binding_id would be treated as distinct and would weaken the guarantee, which is why a binding delete is refused by se_append_only rather than allowed to SET NULL.';

COMMENT ON INDEX se_tombstone_once IS
  'At most one tombstone per binding. One death per binding, regardless of terminal_status: an expiry followed by a revocation is a status change in the row, not a second death. Effective while binding_id is non-null (see se_birth_once).';

-- =============================================================================
-- 3. Append-only enforcement
--
--    All THREE objects are copied from `014:43-75`, not the "trigger pair": a
--    row trigger does not fire on TRUNCATE, which removes every row in one
--    statement (`014:17-19`). A chain that can be erased with one TRUNCATE is
--    not append-only. `09` §2.9.
--
--    The triggers fire for EVERY caller including service_role: RLS bypass does
--    not bypass triggers.
-- =============================================================================

CREATE OR REPLACE FUNCTION spawn_events_append_only()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  RAISE EXCEPTION
    'spawn_events is append-only; % is not permitted (lineage evidence must be immutable)',
    TG_OP
    USING ERRCODE = 'restrict_violation';
END;
$$;

COMMENT ON FUNCTION spawn_events_append_only()
IS 'Append-only guard for spawn_events: raises restrict_violation on UPDATE, DELETE, or TRUNCATE so lineage evidence cannot be silently rewritten or erased through normal DML.';

-- Row-level guard: UPDATE and DELETE raise restrict_violation. A DELETE of a
-- referenced binding or delegation fires its FK SET NULL as an UPDATE and is
-- refused here, which is the declared intent of `05` §3.2.3.
DROP TRIGGER IF EXISTS se_append_only ON spawn_events;

CREATE TRIGGER se_append_only
  BEFORE UPDATE OR DELETE ON spawn_events
  FOR EACH ROW
  EXECUTE FUNCTION spawn_events_append_only();

-- Statement-level guard: row triggers do not fire on TRUNCATE, so TRUNCATE
-- needs its own BEFORE ... FOR EACH STATEMENT trigger.
DROP TRIGGER IF EXISTS se_no_truncate ON spawn_events;

CREATE TRIGGER se_no_truncate
  BEFORE TRUNCATE ON spawn_events
  FOR EACH STATEMENT
  EXECUTE FUNCTION spawn_events_append_only();

-- =============================================================================
-- 4. D-2 — supersession on delegated_authority
--
--    The partial unique index turns "one live delegation per delegatee" from a
--    write-path convention into a database fact. The marker columns distinguish
--    a scheduled rotation from a compromise replacement, and the function makes
--    the revoke+insert atomic.
-- =============================================================================

-- 010:266-267 created a NON-unique partial index of the same shape, which
-- permitted the ambiguity SEC-G2-BM-02 recorded. Replacing it is safe: 010 is
-- bannered and unapplied, so there is no environment where the old index exists
-- and this migration does not. If 010 were ever applied first, the drop is still
-- correct - it removes an index that allowed the ambiguity.
DROP INDEX IF EXISTS idx_da_active;

CREATE UNIQUE INDEX IF NOT EXISTS da_one_active_per_delegatee
  ON delegated_authority (group_id, delegatee_pubkey)
  WHERE status = 'active';

COMMENT ON INDEX da_one_active_per_delegatee IS
  'At most one live delegation per (group, delegatee). Converts the resolver choice that SEC-G2-BM-02 recorded from a write-path convention into a database fact. Any writer - da_supersede_and_insert, satnamd, or an operator with SQL - is subject to it.';

-- The three markers. `superseded_by` is ON DELETE RESTRICT, not SET NULL: the
-- declared action and the effective action must agree (SEC-G2-BM-43).
--
-- WHY THE SELF-REFERENCE IS DEFERRABLE (B1, founder amendment 2026-10-21).
-- `da_supersede_and_insert` below revokes the old row by pointing it at
-- `v_new_id` and only THEN inserts the row carrying that id. PostgreSQL checks
-- an IMMEDIATE foreign key at the end of each statement, so the UPDATE would be
-- checked against a row that does not exist yet: every scheduled rotation would
-- raise 23503 and the function could never return. Declared INITIALLY DEFERRED,
-- the same constraint is checked at COMMIT, after both statements have run.
--
-- What this does NOT change: the requirement itself (a dangling reference is
-- still refused, at COMMIT instead of per statement), ON DELETE RESTRICT, the
-- partial unique index, and every CHECK in this section. RESTRICT is unaffected
-- by the deferral — PostgreSQL documents that RESTRICT does not allow the check
-- to be deferred — so a DELETE of a successor row that a predecessor names is
-- still refused at once, which is the retention property SEC-G2-BM-43 added.
ALTER TABLE delegated_authority
  ADD COLUMN superseded_by      uuid REFERENCES delegated_authority(id) ON DELETE RESTRICT DEFERRABLE INITIALLY DEFERRED,
  ADD COLUMN superseded_at      timestamptz,
  ADD COLUMN revocation_reason  text;

-- A reason outside the closed set is a caller error, not vocabulary drift.
ALTER TABLE delegated_authority
  ADD CONSTRAINT da_revocation_reason_vocab
  CHECK (revocation_reason IS NULL
         OR revocation_reason IN ('superseded','compromised','withdrawn'));

-- A supersession is a replacement, and only a replacement carries a successor.
-- `IS NOT DISTINCT FROM` is required so the CHECK fires in the NULL case too:
-- the plain `=` comparison yields NULL when `revocation_reason` is NULL, and a
-- NULL CHECK passes. Truth table after the rewrite:
--   reason NULL        / successor NULL      -> (false) = (false) -> TRUE, accepted
--   reason 'superseded'/ successor non-null  -> (true)  = (true)  -> TRUE, accepted
--   reason 'superseded'/ successor NULL      -> (true)  = (false) -> FALSE, refused
--   reason 'compromised'/successor NULL      -> (false) = (false) -> TRUE, accepted
--   reason 'compromised'/successor non-null  -> (false) = (true)  -> FALSE, refused
--   reason NULL        / successor non-null  -> (false) = (true)  -> FALSE, refused
ALTER TABLE delegated_authority
  ADD CONSTRAINT da_superseded_by_iff_superseded
  CHECK ((revocation_reason IS NOT DISTINCT FROM 'superseded')
         = (superseded_by IS NOT NULL));

-- The two supersession columns move together.
ALTER TABLE delegated_authority
  ADD CONSTRAINT da_superseded_at_iff_superseded_by
  CHECK ((superseded_by IS NULL) = (superseded_at IS NULL));

ALTER TABLE delegated_authority
  ADD CONSTRAINT da_no_self_supersession
  CHECK (superseded_by IS NULL OR superseded_by <> id);

ALTER TABLE delegated_authority
  ADD CONSTRAINT da_superseded_after_creation
  CHECK (superseded_at IS NULL OR superseded_at >= created_at);

-- 010:257-259 permits a revoked row with a NULL revoked_at. Tighten it: the
-- revocation writer must record when.
ALTER TABLE delegated_authority
  ADD CONSTRAINT da_revoked_at_required
  CHECK (status <> 'revoked' OR revoked_at IS NOT NULL);

-- A reason without a revocation is a contradiction.
ALTER TABLE delegated_authority
  ADD CONSTRAINT da_reason_requires_revoked
  CHECK (revocation_reason IS NULL OR status = 'revoked');

-- EFFECTIVE BEHAVIOUR OF ON DELETE RESTRICT (SEC-G2-BM-43, corrected by
-- security verdict G2d R3). A DELETE of a successor row that a predecessor
-- names is REFUSED with 23503; nothing is silently nulled. With
-- revocation_reason = 'superseded', clearing superseded_by and superseded_at
-- alone does NOT unlock the delete: it makes da_superseded_by_iff_superseded
-- fail (true = false). The successor is therefore effectively retained for the
-- life of the predecessor, which is the append-only posture this table already
-- keeps for spawn evidence. Do not describe a "clear both columns" remedy that
-- the CHECK refuses.
COMMENT ON COLUMN delegated_authority.superseded_by IS
  'The delegation row that replaced this one, when revocation_reason = superseded (da_superseded_by_iff_superseded). NULL for a compromise replacement or a withdrawal: the absence of a successor is the marker that this was not a rotation. (Withdrawal is a column-vocabulary value only; this migration''s writer refuses it - see da_supersede_and_insert.) ON DELETE RESTRICT: a named successor cannot be deleted while this row names it.';

COMMENT ON COLUMN delegated_authority.superseded_at IS
  'When the successor was recorded. Moves with superseded_by (da_superseded_at_iff_superseded_by).';

COMMENT ON COLUMN delegated_authority.revocation_reason IS
  'Why the row was revoked: superseded (scheduled rotation, carries a successor) | compromised (replacement, no successor) | withdrawn (ended, no replacement). Required when a supersession occurs; the operator must choose - there is no default, because a default of superseded would record a compromise as routine and a default of compromised would turn every rotation into an incident. The vocabulary admits withdrawn for a future revoke-only path, but this migration''s only writer, da_supersede_and_insert, REFUSES it with feature_not_supported (SQLSTATE 0A000) and writes nothing; see that function''s comment.';

-- -----------------------------------------------------------------------------
-- 4.1 The atomic supersede-and-insert function
--
-- A partial unique index and a two-statement client write cannot both be
-- correct: revoke-then-insert is destructive on insert failure; insert-then-
-- revoke is refused while the old row is active; a compensating rollback opens
-- a window in which the authority is live when it should not be. One
-- transaction is the only correct construction.
--
-- SECURITY INVOKER (written explicitly; it is the default) matters: a
-- SECURITY DEFINER function would run as its owner and bypass RLS. The table is
-- service-role-only (010:385-426) and the caller already holds that role, so
-- invoker rights are correct and the function adds no privilege.
--
-- WITHDRAWAL IS NOT SUPPORTED BY THIS FUNCTION (B2, founder amendment
-- 2026-10-21). `p_reason = 'withdrawn'` raises SQLSTATE 0A000
-- (`feature_not_supported`) and the function writes NOTHING — the guard is the
-- first statement, before the SELECT, the UPDATE and the INSERT, so no row is
-- read into the transaction, locked or changed. The reason is not stylistic:
-- `09` §4.2 defines a withdrawal as the operator ending the authority WITHOUT a
-- replacement, while this function always inserts a successor. Accepting the
-- value would leave the old row asserting "no successor" beside a live successor
-- for the same (group_id, delegatee) — precisely the ambiguity D-2 exists to
-- remove. A revoke-only withdrawal path (no insert, no successor) is DEFERRED to
-- a later change-group, where it can be built and gated as its own operation.
-- The column vocabulary keeps 'withdrawn' (da_revocation_reason_vocab) for that
-- future path; its presence there must not be read as support here.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION da_supersede_and_insert(
  p_group_id        uuid,
  p_delegator       text,
  p_delegatee       text,
  p_allowed_kinds   int[],
  p_expires_at      timestamptz,
  p_relay_url       text,
  p_reason          text          -- 'superseded' | 'compromised' ('withdrawn' is refused: see below)
) RETURNS uuid
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_new_id uuid := gen_random_uuid();
  v_old_id uuid;
BEGIN
  -- WITHDRAWAL IS NOT SUPPORTED HERE (B2). Refused before any read or write, so
  -- the call leaves the database untouched. 0A000 (feature_not_supported) is
  -- deliberately distinct from 23514 (check_violation) below: the value is in
  -- the column's vocabulary, this function simply does not implement it. The
  -- revoke-only path that would is deferred to a later change-group.
  IF p_reason = 'withdrawn' THEN
    RAISE EXCEPTION 'da_supersede_and_insert: withdrawal is not supported by this function'
      USING ERRCODE = 'feature_not_supported';
  END IF;

  IF p_reason IS NULL OR p_reason NOT IN ('superseded','compromised') THEN
    RAISE EXCEPTION 'da_supersede_and_insert: reason is required'
      USING ERRCODE = 'check_violation';
  END IF;

  SELECT id INTO v_old_id
    FROM delegated_authority
   WHERE group_id = p_group_id AND delegatee_pubkey = p_delegatee AND status = 'active'
   FOR UPDATE;

  IF v_old_id IS NOT NULL THEN
    UPDATE delegated_authority
       SET status = 'revoked',
           revoked_at = now(),
           revocation_reason = p_reason,
           superseded_by = CASE WHEN p_reason = 'superseded' THEN v_new_id ELSE NULL END,
           superseded_at = CASE WHEN p_reason = 'superseded' THEN now()    ELSE NULL END
     WHERE id = v_old_id;
  ELSIF p_reason <> 'superseded' THEN
    -- A first delegation has nothing to replace; a compromise marker with no
    -- prior row is a caller error, not a silent no-op.
    RAISE EXCEPTION 'da_supersede_and_insert: % requires an existing active delegation', p_reason
      USING ERRCODE = 'check_violation';
  END IF;

  -- delegation_token is NULL unconditionally, matching the token refusal
  -- (`register-identity.ts:918-934`, `binding-payload.ts:17-21`): the column
  -- stays NULL on every write path.
  INSERT INTO delegated_authority
    (id, delegator_pubkey, delegatee_pubkey, delegation_token, allowed_kinds,
     group_id, status, expires_at, relay_url)
  VALUES
    (v_new_id, p_delegator, p_delegatee, NULL, p_allowed_kinds,
     p_group_id, 'active', p_expires_at, p_relay_url);

  RETURN v_new_id;
END;
$$;

COMMENT ON FUNCTION da_supersede_and_insert(uuid, text, text, integer[], timestamptz, text, text)
IS 'Atomic supersession: revokes the one active delegation for (group_id, delegatee) and inserts its replacement in one transaction, returning the new id. FOR UPDATE serialises two concurrent supersessions. SECURITY INVOKER: the function adds no privilege over the service-role caller and cannot bypass RLS. Accepted reasons: superseded | compromised; a non-superseded reason without an existing active delegation raises check_violation. WITHDRAWAL IS NOT SUPPORTED by this function: p_reason = ''withdrawn'' raises feature_not_supported (SQLSTATE 0A000) and writes nothing, because a withdrawal has no successor and this function always inserts one; a revoke-only withdrawal path is deferred to a later change-group.';

-- =============================================================================
-- 5. Row Level Security — spawn_events is service-role only
--
-- A browser therefore cannot read the chain (`010:423-426` pattern), so a leaf
-- cannot prove its own descent by querying. The proof surface is export at
-- birth: the birth response carries the event identifier, the row hash, the
-- parent's hash and the group's genesis hash (`05` §7.1).
-- =============================================================================

ALTER TABLE spawn_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY se_service_only
  ON spawn_events
  FOR ALL
  USING (
    current_setting('request.jwt.claims', true)::jsonb ->> 'role' = 'service_role'
  );

-- Belt-and-braces on top of RLS, following the REVOKE precedent in 007 and the
-- identical block in 010: service_role is intentionally NOT in this list.
REVOKE ALL ON TABLE spawn_events FROM anon, authenticated;

-- =============================================================================
-- 6. Comments for documentation — spawn_events
-- =============================================================================

COMMENT ON TABLE spawn_events IS
  'Append-only birth/death chain for Bot-Mother lineage ("when a child was born, and when it died"). '
  || 'row_hash commits to the domain tag, the predecessor hash and the eleven-member row payload; group_id is the canonical tenant key and a group that has lineage cannot be deleted (ON DELETE RESTRICT). '
  || 'Service-role only: no browser read. S1: no key material - the chain records evidence about births and deaths, never the means of signing.';

COMMENT ON COLUMN spawn_events.seq IS
  'Insertion order and chain position. Ordering is seq, not created_at.';

COMMENT ON COLUMN spawn_events.group_id IS
  'Canonical tenant key and chain scope. ON DELETE RESTRICT: a group that has lineage cannot be deleted, and the refusal names the constraint rather than surfacing from a trigger on a cascaded table.';

COMMENT ON COLUMN spawn_events.binding_id IS
  'The nostr_identity_bindings row this event is about. SET NULL is the declared action, but the append-only trigger refuses the UPDATE it would fire, so a referenced binding cannot be deleted.';

COMMENT ON COLUMN spawn_events.delegation_id IS
  'The delegated_authority row in force at the event, when the writer recorded one. Same deletion posture as binding_id.';

COMMENT ON COLUMN spawn_events.row_version IS
  'The spawn-row contract version this row was hashed under (R-WPB-1, founder-directed amendment 2026-10-21). It is one of the eleven hashed row members AND the version the spawn-row domain tag carries, so a verifier rebuilding the payload from stored columns reads it from THIS COLUMN rather than being told it out of band. NOT NULL with no DEFAULT; se_row_version_current pins it to 1 for this version. A future version bump requires a new digest domain and a widened constraint - never a silent default, which would leave prior rows unverifiable.';

COMMENT ON COLUMN spawn_events.created_at IS
  'The EXACT bytes that are hashed: ISO-8601 UTC with milliseconds, text, written by the client and never generated, cast, reformatted or re-rendered by the database. A server-side rendering would change the bytes and every row would fail its own digest check (G2 C3).';

COMMENT ON COLUMN spawn_events.prev_hash IS
  'The predecessor row_hash in the same group, as 64 lowercase hex ASCII. For a genesis row this is exactly 64 ASCII "0" characters (bytes 0x30 repeated - not 32 zero bytes and not NULL); se_chain_unique makes that sentinel appear at most once per group. Concatenated OUTSIDE the row payload, between the domain tag and the payload.';

COMMENT ON COLUMN spawn_events.row_hash IS
  'lowercase_hex(SHA-256(domain_tag("spawn-row", row_version) || ascii(prev_hash) || utf8(canonical_json(row_payload)))). Covers the tag, the predecessor and the eleven row members. Does NOT cover seq, the spec bytes (only spec_hash), or the next row.';

COMMENT ON COLUMN spawn_events.spec IS
  'The closed ten-key specification the child was authorised to be, as canonical JSON. Content-free by construction: an unknown key is refused by the writer allowlist. Covered only by spec_hash, not by row_hash. NULL for a tombstone.';

COMMENT ON COLUMN spawn_events.spec_hash IS
  'lowercase_hex(SHA-256(domain_tag("spawn-spec", spec_version) || utf8(canonical_json(spec_payload)))) over the ten spec members. NULL for a tombstone, 64-hex for a birth.';

COMMENT ON COLUMN spawn_events.role IS
  'adult | offspring for a birth; NULL for a tombstone. The vocabularies are the schema''s own; a human role (guardian | steward) is refused because a spawn event describes a Bot-Mother birth.';

COMMENT ON COLUMN spawn_events.terminal_status IS
  'expired | revoked for a tombstone; NULL otherwise. "suspended" is deliberately absent: a suspension is reversible, and a reinstate must not leave a permanent false death in the chain (K3).';

COMMIT;

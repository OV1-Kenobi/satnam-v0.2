---
type: plan
date: 2026-10-08
project: satnam-v0.2
status: awaiting-founder-approval
tags: [read-posture, service-only, rls-policy-drop, append-only, sign-event-audit, trigger, migration-013, migration-014, satnam-v0.2]
---

# WP-EL-READPOSTURE-01 — Read-Posture Enforcement (013) + `sign_event_audit` Append-Only (014)

Prepared by the Engineering Lead, 2026-10-08. This is an implementation-ready change plan for two schema migrations enacted by the founder-approved data-posture decisions (Decision 5, Option A, from `founder-decision-surface-satnam-v02-live-gate-v2-2026-10-08.md`): the service-only read posture for the public-read tables, the written lifting of the "DO NOT APPLY" gate on `008`–`011`, and DDL-enforced append-only on `sign_event_audit`. It executes nothing. No database was contacted, no `.env` was opened, no credential was handled, no migration or code file was created or edited, and no commit or push was made. Every factual claim below cites a file I read in full this session, a grep over the repository, or a git read; anything still to be verified is labelled.

Repository under review: `C:\Users\ov1kn\Documents\satnam-v0.2`, branch `master`, HEAD commit `2ab71bb7bca02c653c9c13908cf49b75d9795f56` (short `2ab71bb`), confirmed by git reads this session. HEAD carries the reconciliation boundary commit (`012_issuer_registry_reconciliation.sql` plus the two-token `register-identity.ts` fix) from Work Package `WP-IMPL-SCHEMA-RECONCILIATION-01`. The planning folder and all its files are untracked; no tracked file was modified by this package.

Companion artifacts for this package: the checkpoint is `C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\10-october\08-plan-supabase-schema-replacement\checkpoint-engineering-lead-readposture-2026-10-08.md`. The governing apply plan is `C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\10-october\08-plan-supabase-schema-replacement\supabase-schema-replacement-plan-v2-2026-10-08.md`, and the security verdicts are `supabase-schema-replacement-security-verdict-2026-10-08.md` and `supabase-schema-replacement-security-verdict-v2-2026-10-08.md` in the same folder.

---

## 1. Objective

The objective is one implementation-ready change-group for two new SQL migrations that enact the founder's adopted data-posture decisions, so they are ready to apply in the same greenfield pass as migrations `001` through `012`:

1. Migration `013` drops every surviving public-read (RLS `FOR SELECT USING (true)`) policy that no shipped Netlify function path needs, making the affected tables service-only read. This is the named artifact that Security condition C12 requires so the C3 read-posture decision is not inert.

2. Migration `014` adds a `BEFORE UPDATE OR DELETE` trigger on `sign_event_audit` that raises an exception, giving DDL-enforced append-only to the audit table, as Security condition C10's recommendation directs.

The package also states, for the founder's written action, the lifting of the `008`–`011` promotion gate (condition C6), confirms the S9 and S8 capability caps are unaffected, and names the allow-list, rollback, acceptance criteria, and functional verification for the future implementation. This is a **code change-group** (SQL migrations). It stops at the protected surface: producing this plan grants no authority to write the migrations, to run anything, or to touch any database.

## 2. Why this package exists: the Security conditions it closes

The revised greenfield plan (`supabase-schema-replacement-plan-v2-2026-10-08.md`) carries the Security verdict conditions C1–C18. The founder adopted Decision 5 Option A ("service-only read posture for the public-read tables", plus tightening the two NFC mirror tables), and the decision record (`founder-decision-record-2026-10-08.md`) confirms the greenfield posture. Three conditions from the verdicts are closed by this package:

1. **C3** — the founder read-posture decision, in writing, on every public-read table. The written decision is the founder's adoption of D5 Option A recorded in the decision surface and the decision record. This plan is the artifact that names exactly which policies are dropped so the decision takes effect.

2. **C10** — the append-only decision for `sign_event_audit`. The founder adopted DDL-enforced append-only (the security recommendation), and this plan names the exact trigger that enacts it.

3. **C12** — Security verdict v2's new condition: because `001`–`011` are frozen and unedited, the tighter read posture requires `DROP POLICY` statements in a named migration; without it the committed public-read policies are created and the C3 decision is inert. Migration `013` is that named migration. Verification verdict `wp-reconciliation-sec-verdict.md` (`SEC-RECON-01/02`) and QA verdict `wp-reconciliation-qa-verdict.md` both explicitly carry C3 + C12 as open and out of the reconciliation change-group's scope; this package closes them at the artifact level.

The related condition **C6** (the `008`–`011` promotion gate) is closed only by the founder's written declaration, which is the subject of section 10 — it is not code and is not enacted by either migration.

## 3. Scope: included and explicitly excluded

Included:

1. One change-plan artifact (this file), with the exact DDL, rollback, allow-list, acceptance criteria, and verification for migrations `013` and `014`.

2. The enumeration of every `CREATE POLICY` statement in `001`–`012` and the disposition of each public-read policy (survives-and-drops, or removed-with-its-table).

3. The founder declaration text for lifting the `008`–`011` banner (C6), so the founder can record it in writing.

Explicitly excluded (do NOT do):

1. No database contact of any kind: no SQL issued, no Supabase client, no `psql`, no PostgREST, no Supabase CLI. This is a plan only.

2. No `.env`, no credentials, no service-role key, no database password, no pooler string — none are opened, requested, read, stored, or exposed.

3. No migration or code file is created in this package. Migrations `013` and `014` are written in implementation, only after founder authorization.

4. Migrations `001` through `012` stay frozen and unedited. In particular `013` does NOT touch RLS enablement, the service-write or service-only policies, any constraint, or any index; `014` does NOT touch constraints, indexes, RLS, or the table's shape.

5. No commit and no push. This package creates two planning files only.

6. Out of scope by explicit carry-over: the C15 residual-global-`UNIQUE(username)` decision and its coupled FK/code redesign (now coupled per `SEC-RECON-01` — it is NOT touched by dropping the `nip05_public_read` policy, which is a different object); C13 (Netlify environment switchover); C14 (`cleanup_expired_reservations()` hardening); C16 (`update`-path upsert conflict target); C17 (smoke-test completeness); C18 (old-project `pg_dump`); N-03/N-04/N-05/N-07; and the `docs/DEPLOYMENT.md` documentation change-group. None is enacted or foreclosed here.

## 4. Inputs and repository evidence used

1. `C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\10-october\08-plan-supabase-schema-replacement\founder-decision-surface-satnam-v02-live-gate-v2-2026-10-08.md` (read in full) — D5 Option A wording and the C1–C18 safety-envelope summary.

2. `...\08-plan-supabase-schema-replacement\founder-decision-record-2026-10-08.md` (read in full) — the greenfield decision and the four adopted practices.

3. `...\08-plan-supabase-schema-replacement\supabase-schema-replacement-security-verdict-2026-10-08.md` (read in full) — findings F-01…F-11 (especially F-03 public read, F-08 append-only recommendation, F-10 inventory slip) and conditions C1–C11.

4. `...\08-plan-supabase-schema-replacement\supabase-schema-replacement-security-verdict-v2-2026-10-08.md` (read in full) — findings N-01…N-09 (especially N-02 the C12 artifact gap) and conditions C1–C18 (C3, C10, C12, C12c).

5. `...\08-plan-supabase-schema-replacement\supabase-schema-replacement-plan-v2-2026-10-08.md` (read in full) — the greenfield apply sequence, section-3 smoke inventory, section-12 verification set, section-14 allow-list, C5b baseline-ordering rule.

6. `...\08-plan-supabase-schema-replacement\schema-code-reconciliation-plan-2026-10-08.md` (read in full) — the F-01/F-02 fix plan that produced `012`; section 6.1's allow-list; section 8's S8/S9 logic.

7. `...\08-plan-supabase-schema-replacement\wp-reconciliation-impl-report.md` (read in full) — implementation report for commit `2ab71bb`, including the note that C12/read-posture is deliberately a separate change-group.

8. `...\08-plan-supabase-schema-replacement\wp-reconciliation-sec-verdict.md` (read in full) — post-implementation Security re-review; `SEC-RECON-01` (C15 FK/code coupling) and `SEC-RECON-02`; the explicit statement that C3/C12 and C10 remain open for their own artifact.

9. `C:\Users\ov1kn\Documents\satnam-v0.2\database\migrations\001_v2_schema.sql` through `012_issuer_registry_reconciliation.sql` — all twelve read in full. The `CREATE POLICY` enumeration in section 5 is built from these reads and cross-checked with a repository grep.

10. `C:\Users\ov1kn\Documents\satnam-v0.2\netlify\functions\` — all eight deployable functions read in full: `check-username.ts`, `issuer-registry.ts`, `nip05-resolver.ts`, `nwc-proxy.ts`, `register-identity.ts` (1,431 lines, read in two passes), `simpleproof-anchor.ts`, `unified-comms.ts`, `well-known-agent.ts`.

11. `C:\Users\ov1kn\Documents\satnam-v0.2\netlify\functions\_lib\` — all three helpers read in full: `supabase-client.ts`, `nip98-replay.ts`, `rate-limit.ts`.

12. Git reads against `C:\Users\ov1kn\Documents\satnam-v0.2`: `git status --porcelain`, `git log --oneline -6`, `git rev-parse HEAD`, `git branch --show-current`, `git ls-files database/migrations`.

13. Governance context read in full: the Livingry Company OS `AGENTS.md`, the Engineering-Lead role file, the canonical operating swipe file, current priorities, the current tool-stack and launch plan, the decision-log digest, and the lesson digest.

## 5. The policy inventory — every `CREATE POLICY` in `001`–`012`, and what happens to each public-read one

I read all twelve migration files in full and then ran `rg "CREATE POLICY" database/migrations` to cross-check. The corpus contains **36 `CREATE POLICY` statements** (none in `012`). They break down by file as follows:

1. `001_v2_schema.sql` — 6 policies: `nip05_public_read` and `nip05_service_write` on `nip05_identifiers`; `la_public_read` and `la_service_write` on `lightning_addresses`; `rl_service_only` on `rate_limits`; `ur_service_only` on `username_reservations`.

2. `002_groups_agents_whitelist.sql` — 11 policies: `groups_public_read` and `groups_service_write` on `groups`; `gm_public_read` and `gm_service_write` on `group_members`; `gi_service_only` on `group_invitations`; `ap_public_read` and `ap_service_write` on `agent_profiles`; `asp_service_only` on `agent_spend_policies`; `adc_service_only` on `agent_delegation_constraints`; `ir_public_read` and `ir_service_write` on `issuer_registry`.

3. `003_separate_group_agent_nip05.sql` — 8 policies: `group_nip05_public_read` and `group_nip05_service_write` on `group_nip05_identifiers`; `group_ln_public_read` and `group_ln_service_write` on `group_lightning_addresses`; `agent_nip05_public_read` and `agent_nip05_service_write` on `agent_nip05_identifiers`; `agent_ln_public_read` and `agent_ln_service_write` on `agent_lightning_addresses`. All four of these tables are dropped by `004` with `CASCADE`, so all eight policies cease to exist with their tables.

4. `004_unified_subdomain_categorizer.sql` — 0 policies; it drops the four `003` tables and reshapes the two unified tables.

5. `005_nip98_seen_events.sql` — 0 policies (RLS enabled, service-only by absence of any policy).

6. `006_group_member_consent.sql` — 0 policies.

7. `007_shared_rate_limiting.sql` — 0 policies (RLS enabled plus `REVOKE ALL ... FROM anon, authenticated`).

8. `008_nfc_issuer_and_counters.sql` — 5 policies: `nfc_issuer_public_read` and `nfc_issuer_service_write` on `nfc_issuer`; `nfc_cards_public_read` and `nfc_cards_service_write` on `nfc_cards`; `nfc_backups_service_only` on `nfc_backups`.

9. `009_frost_mfa_bindings.sql` — 1 policy: `fmb_service_only`.

10. `010_bot_identity_and_delegation.sql` — 4 policies: `nib_service_only`, `da_service_only`, `rg_service_only`, `apol_service_only` on the four bot-authority tables.

11. `011_bot_audit_log.sql` — 1 policy: `sea_service_only` on `sign_event_audit`.

12. `012_issuer_registry_reconciliation.sql` — 0 policies; it is an `ALTER`-based reshape that preserves the table-level objects including `ir_public_read` and `ir_service_write` (confirmed by the implementation report and the verification verdicts).

**The public-read set.** Exactly **12** policies are `FOR SELECT USING (true)` (the public-read class). Four of them die with their tables when `004` runs: `group_nip05_public_read`, `group_ln_public_read`, `agent_nip05_public_read`, `agent_ln_public_read`. **Eight survive the full `001`–`012` apply** and are the policies migration `013` drops:

1. `nip05_public_read` on `nip05_identifiers` (created by `001`)

2. `la_public_read` on `lightning_addresses` (created by `001`)

3. `groups_public_read` on `groups` (created by `002`)

4. `gm_public_read` on `group_members` (created by `002`)

5. `ap_public_read` on `agent_profiles` (created by `002`)

6. `ir_public_read` on `issuer_registry` (created by `002`, preserved by `012`)

7. `nfc_issuer_public_read` on `nfc_issuer` (created by `008`)

8. `nfc_cards_public_read` on `nfc_cards` (created by `008`)

**What is deliberately NOT dropped.** The 24 service-write and service-only policies stay untouched: every `*_service_write` (`FOR ALL` with the service_role claim check) and every `*_service_only` policy above. RLS remains enabled on every table. No constraint and no index is touched. Migration `013` changes only the eight named `FOR SELECT USING (true)` policies.

One records-note, carried from Security verdict v1 finding F-10's spirit: verdict v1's idempotency answer said `002` contains twelve unguarded `CREATE POLICY`; my direct count from the file is **eleven**. The finding's substance is unaffected — it names the right policy names and the right public-read set — but the count in that verdict line is not copied forward here. The enumeration in this plan is the direct on-disk count.

## 6. Migration `013` — read-posture enforcement (service-only)

The exact DDL to be written by the Implementation Agent as `C:\Users\ov1kn\Documents\satnam-v0.2\database\migrations\013_read_posture_service_only.sql` (with the corpus header conventions: `BEGIN`/`COMMIT`, `DROP POLICY IF EXISTS` guards, the S1 note, the plan reference, and `COMMENT ON POLICY` remarks are not needed because the policies are dropped):

```sql
-- =============================================================================
-- Satnam v2 — Read-Posture Enforcement: Service-Only Read (Rls-policy drop)
-- Migration: 013_read_posture_service_only.sql
-- Date: 2026-10-08
-- Plan: 08-plan-supabase-schema-replacement / read-posture-and-append-only-change-plan-2026-10-08.md
-- Work package: WP-EL-READPOSTURE-01
--
-- Founder decision (2026-10-08, Decision 5 Option A): the public-read tables
-- are service-only read wherever no shipped public read path exists. All
-- shipped Netlify function reads use the service-role key, so the RLS
-- public-read policies below are not required by any shipped path.
--
-- This migration is the named artifact for Security condition C12: it enacts
-- the C3 read-posture decision against the FROZEN corpus 001-011 + 012. It
-- drops exactly the eight surviving FOR SELECT USING (true) policies created
-- by 001, 002, and 008; it does not touch RLS enablement, any
-- *_service_write or *_service_only policy, any constraint, or any index.
-- The four public-read policies created by 003 live on tables that 004 drops
-- (CASCADE), so they do not exist after the apply and must NOT be named here.
--
-- SECURITY INVARIANTS:
--   S1: No encrypted_nsec, nsec, secret_key, or private_key column.
--       Dropping SELECT policies does not add or read key material.
--
-- Forward-only and re-run safe: every statement is DROP POLICY IF EXISTS.
-- =============================================================================

BEGIN;

DROP POLICY IF EXISTS nip05_public_read  ON nip05_identifiers;
DROP POLICY IF EXISTS la_public_read     ON lightning_addresses;
DROP POLICY IF EXISTS groups_public_read ON groups;
DROP POLICY IF EXISTS gm_public_read     ON group_members;
DROP POLICY IF EXISTS ap_public_read     ON agent_profiles;
DROP POLICY IF EXISTS ir_public_read     ON issuer_registry;
DROP POLICY IF EXISTS nfc_issuer_public_read ON nfc_issuer;
DROP POLICY IF EXISTS nfc_cards_public_read  ON nfc_cards;

COMMIT;
```

Notes on the DDL:

1. Every statement uses `DROP POLICY IF EXISTS`, so a rehearsal re-run is a safe no-op and the file is forward-only and re-run safe, matching the corpus convention set by `012`.

2. The file is one `BEGIN;` ... `COMMIT;` block, matching the corpus convention. The verification note on `012` (whether the Supabase SQL editor honours an explicit transaction inside a pasted multi-statement script — carried as `[REQUIRES VERIFICATION]` in the apply plan's section 5) applies to `013` identically.

3. The four `003`-era public-read policies are intentionally absent: their tables are dropped with `CASCADE` by `004`, so naming them would make `013` fail with "relation does not exist". This is why the inventory (section 5) separates the full 12-policy public-read set from the 8-policy surviving set.

**Why each surviving public-read policy is safe to drop — the code confirmation.** I read all eight functions and three `_lib` helpers in full. Every database read in the shipped code uses the service-role key:

1. `nip05_identifiers` is read by `nip05-resolver.ts` (lines 188–198, `getSupabase()` at lines 26–38 prefers `SUPABASE_SERVICE_ROLE_KEY` then falls back to `SUPABASE_ANON_KEY`) and by `check-username.ts` (lines 185–193, same key precedence at lines 24–35). In production the service-role key is present, so both reads run as service_role, which bypasses RLS; the `nip05_public_read` policy is not on the shipped read path.

2. `lightning_addresses` has no shipped reader at all. It is written only (`register-identity.ts` insert at lines 1383–1394 and upsert at lines 1264–1275), through the service-role-only `getSupabase()` (lines 32–42, which throws when the service-role key is absent). `la_public_read` serves nothing shipped.

3. `groups`, `group_members`, and `agent_profiles` are read and written only by `register-identity.ts` action branches (`group_create`, `member_consent`, `agent_deploy`, and the bot-authority authority checks), all behind the same service-role-only client. No shipped path reads them publicly. Dropping `groups_public_read`, `gm_public_read`, and `ap_public_read` removes the anonymous exposure of group charters, membership lists with roles, and agent-profile metadata that Security finding F-03 and condition C3 identified, with no shipped reader left behind.

4. `issuer_registry`'s GET endpoint (`issuer-registry.ts` lines 140–147) is a public endpoint, but its client (`getSupabase()` at lines 41–48) requires `SUPABASE_SERVICE_ROLE_KEY` and throws otherwise; the GET itself runs as service_role. The public response contract (the NIP-CA discovery document) is served by the function, not by direct table access, so `ir_public_read` is not required by the shipped path.

5. `nfc_issuer` and `nfc_cards` have no shipped reader or writer at all (the six dormant tables named in the apply plan's section 3, item 11). Dropping the two `008` public-read policies is exactly the "tightening the two NFC mirror tables" the founder adopted in Decision 5 Option A; `nfc_cards` carries `uid`, `owner_pubkey`, and `group_id` (tag-identity and ownership data) that should not be anonymously enumerable.

The two `_lib` helpers (`nip98-replay.ts`, `rate-limit.ts`) touch `nip98_seen_events` and `rate_limit_counters`, both already service-only with no policies; `well-known-agent.ts` touches no Supabase table; `nwc-proxy.ts`, `simpleproof-anchor.ts`, and `unified-comms.ts` reach the database only through those two helpers. No shipped path anywhere reads any of the eight tables with the anon key in production.

**One founder confirmation rider on `nip05_public_read`.** The adopted decision phrase is "service-only wherever no shipped public read path exists", and the C3 recommendation adds: keep `nip05_identifiers` public only if the published NIP-05 document requires it. The published NIP-05 document is served by `nip05-resolver.ts` over the service-role path, so the table-level anon policy is not required for the document to be public. My recommendation is to drop it with the other seven (the default DDL above does so). If the founder reads the "published NIP-05 document" requirement as needing database-level anon read, the single line `DROP POLICY IF EXISTS nip05_public_read ON nip05_identifiers;` is struck from `013` before implementation — a one-line change that is the only material reading difference in this package. This is a founder decision item, not an assumption; it is recorded in section 15.

Behavioral consequence of dropping all eight (recorded, not hidden): in a NON-production misconfiguration where the service-role key is missing and `check-username.ts` / `nip05-resolver.ts` fall back to the anon key, those two functions would now see zero rows on `nip05_identifiers` (RLS default-deny) and would report names available / NIP-05 404 instead of reading public rows. That is already the behavior class Security finding N-07 records for the `username_reservations` read; production always has the service-role key, and the rehearsal smoke test will run with it present. This is a recorded limitation, not a shipped-path regression.

## 7. Migration `014` — `sign_event_audit` append-only

The exact DDL to be written by the Implementation Agent as `C:\Users\ov1kn\Documents\satnam-v0.2\database\migrations\014_sign_event_audit_append_only.sql`:

```sql
-- =============================================================================
-- Satnam v2 — Sign-Event Audit Append-Only Enforcement
-- Migration: 014_sign_event_audit_append_only.sql
-- Date: 2026-10-08
-- Plan: 08-plan-supabase-schema-replacement / read-posture-and-append-only-change-plan-2026-10-08.md
-- Work package: WP-EL-READPOSTURE-01
-- Depends on: 011_bot_audit_log.sql (sign_event_audit must exist)
--
-- Founder decision (2026-10-08, Decision 5 Option A): DDL-enforced append-only
-- for sign_event_audit. Security condition C10's recommendation: a BEFORE
-- UPDATE OR DELETE trigger that raises, rather than relying on
-- application-only enforcement. 011 explicitly recorded that the enforcement
-- was referred to the Security Agent and "intentionally unimplemented" (lines
-- 59-63); this migration implements it.
--
-- Semantics: the trigger fires for EVERY caller including service_role (RLS
-- bypass does not bypass triggers). Only the table owner (the apply user /
-- Supabase project owner) can drop or disable the trigger, so an
-- UPDATE/DELETE-capable path (compromised function or operator mistake) cannot
-- silently rewrite or erase the audit trail through normal DML.
--
-- SECURITY INVARIANTS:
--   S1: No encrypted_nsec, nsec, secret_key, or private_key column.
--   S6: No cmacHex / piccDataHex.
-- =============================================================================

BEGIN;

CREATE OR REPLACE FUNCTION sign_event_audit_append_only()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  RAISE EXCEPTION
    'sign_event_audit is append-only; % is not permitted (audit evidence must be immutable)',
    TG_OP
    USING ERRCODE = 'restrict_violation';
END;
$$;

COMMENT ON FUNCTION sign_event_audit_append_only()
IS 'Append-only guard for sign_event_audit: raises restrict_violation on UPDATE or DELETE so audit evidence cannot be silently rewritten or erased through normal DML.';

DROP TRIGGER IF EXISTS sea_append_only ON sign_event_audit;

CREATE TRIGGER sea_append_only
  BEFORE UPDATE OR DELETE ON sign_event_audit
  FOR EACH ROW
  EXECUTE FUNCTION sign_event_audit_append_only();

COMMIT;
```

Notes on the DDL:

1. The trigger is `BEFORE UPDATE OR DELETE`, fires `FOR EACH ROW`, and its function raises `SQLSTATE 23001` (`restrict_violation`), so a caller sees a named, non-generic error rather than a generic 500 or a silent no-op.

2. The function is `SET search_path = public` (hardening convention matching `007`'s `increment_rate_limit`), and it is deliberately NOT `SECURITY DEFINER` — a trigger function needs no privilege elevation, and keeping it non-definer avoids creating a new privilege-elevation surface.

3. `CREATE OR REPLACE FUNCTION` plus `DROP TRIGGER IF EXISTS` plus `CREATE TRIGGER` makes the file re-run safe and forward-only, matching the corpus convention.

4. Rollback (per-file): `DROP TRIGGER IF EXISTS sea_append_only ON sign_event_audit; DROP FUNCTION IF EXISTS sign_event_audit_append_only();` — restores `011`'s intent-only state exactly. Both statements must be proven in the rehearsal before they are needed.

Two named behavioral consequences of the append-only trigger (recorded, not hidden):

1. **FK-cascade interaction with `groups`.** `011` defines `sign_event_audit.group_id ... REFERENCES groups(id) ON DELETE CASCADE`. After `014`, deleting a `groups` row attempts the cascade DELETE on `sign_event_audit`, which the trigger rejects, so the group deletion fails. The audit evidence surviving a group deletion is exactly why the append-only intent exists, but the owner must know the trade: append-only means group rows with audit history cannot be deleted through normal DML while the trigger is armed.

2. **FK-cascade interaction with `delegated_authority`.** `011` defines `delegation_id ... REFERENCES delegated_authority(id) ON DELETE SET NULL`. After `014`, deleting a `delegated_authority` row attempts the SET NULL (an UPDATE) on `sign_event_audit`, which the trigger rejects, so delegation deletion also fails while audit rows reference it. This is consistent with `011`'s deliberate choice of `SET NULL` "so audit evidence survives", but it is a consequence of DDL enforcement the security recommendation's wording did not spell out.

Neither interaction touches any shipped path: no shipped function deletes `groups` or `delegated_authority` rows (verified in `register-identity.ts` — its only DELETEs are on `username_reservations` at lines 1403–1406, and the `_lib` TTL deletes target `nip98_seen_events` and `rate_limit_counters`). Both interactions are latent, named, and accepted under the founder's DDL-enforced choice; if the founder ever needs a governed delete of a group or delegation, the table owner's governed path is to disable the trigger (or drop and re-create it) under an explicit audit note — a founder-gated operation, not something this migration does.

## 8. Migration numbering — `013` and `014`, with collision confirmation

The recommended numbers are `013` and `014`, and I confirm they do not collide. `git ls-files database/migrations` returns exactly `001_v2_schema.sql` through `012_issuer_registry_reconciliation.sql` — twelve tracked files, no `013` or `014` anywhere in the tree, and no other migrations directory exists in the repository. The naming follows the corpus convention (`NNN_snake_case_name.sql`): `013_read_posture_service_only.sql` and `014_sign_event_audit_append_only.sql`. The apply order is numeric: `001`–`012`, then `013`, then `014`; `014` depends on `011` (the table) and only incidentally on `013`, and numeric order satisfies both.

Because the apply-plan's section 2.4 applied-state record and section 5's rehearsal order govern the greenfield pass, the two migrations must be applied in the role-faithful rehearsal BEFORE the section-12 verification baseline is captured, so the captured "known-good reference" includes the decided read posture and the trigger. This is the C5b requirement ("decide C3 before the rehearsal baseline is captured") executed at the artifact level: the baseline shape is captured after `013`/`014`, not before them.

## 9. Exact file allow-list for the future implementation

The change-group that implements this plan may create exactly these two new files, and nothing else:

1. `C:\Users\ov1kn\Documents\satnam-v0.2\database\migrations\013_read_posture_service_only.sql` (new file; DDL in section 6).

2. `C:\Users\ov1kn\Documents\satnam-v0.2\database\migrations\014_sign_event_audit_append_only.sql` (new file; DDL in section 7).

Evidence files from the rehearsal and the QA/Security passes go under `C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\10-october\08-plan-supabase-schema-replacement\` (captured `pg_policies` output pre/post `013`, `pg_trigger` output, the exception-message captures, the applied-state record, the QA verdict, the Security re-review verdict).

Explicitly OUTSIDE the allow-list and not to be touched by this change-group: migrations `001` through `012` (frozen and committed); `netlify.toml`; `package.json`; `.github\workflows\ci.yml`; anything under `src\`; all eight `netlify\functions\` files; the three `_lib\` files; `.env` and any credential file; `docs\DEPLOYMENT.md` (its own separate change-group); and the satnamd tree at `C:\Users\ov1kn\satnamd`. This allow-list is an amendment to the apply-plan's section-14 allow-list, adding the two new `.sql` files; nothing in the prior allow-list is widened.

## 10. Condition C6 — lifting the `008`–`011` gate is the founder's written declaration, not code

Applying `008`, `009`, `010`, and `011` is intended under the greenfield plan, but their file banners say "DRAFT FOR REVIEW ONLY — DO NOT APPLY" (`008`, `009`) and "DRAFT FOR REVIEW ONLY — DO NOT APPLY — DO NOT PROMOTE WITHOUT FOUNDER GATE" (`010`, `011`). Security condition C6 requires the founder to lift those gates explicitly and in writing before any apply; no migration and no agent action can enact it, because it is a change of recorded intent, not a schema object.

What the founder must record, in writing, before any apply:

1. The decision names the four files: `008_nfc_issuer_and_counters.sql`, `009_frost_mfa_bindings.sql`, `010_bot_identity_and_delegation.sql`, and `011_bot_audit_log.sql`.

2. The decision states that the DO-NOT-APPLY banners on those four files are lifted for this greenfield apply of `001`–`014` to the new empty Supabase project.

3. The decision states that the lifting is scoped to this apply pass only, and that it does not constitute a general promotion of the four files as freely re-runnable production migrations.

4. The decision is dated and signed in the founder's normal way (a recorded declaration in the planning folder, mirroring the `founder-decision-record-2026-10-08.md` pattern) and is carried into the durable decision log at close-out.

Re-verification (C6's clause): the recorded decision names the four files. The founder's declaration is also the gate for the shipped bot actions: `register-identity.ts` writes the four `010` tables, so those actions are only functional once `010` (and `011`) are promoted and applied.

## 11. Capability caps S9 and S8 — confirmed unaffected

1. **S9 (eight-function Netlify ceiling): unaffected.** Neither migration adds a function. Both are `.sql` files under `database/migrations/`, outside `netlify/functions/` entirely. I confirmed by direct enumeration this session that `netlify\functions\*.ts` holds exactly eight deployable files (the `.bak-*` files do not end in `.ts` and are not functions), so the count stays 8/8. (The count is established by direct enumeration, not by `check-invariants.mjs`, whose S9 can pass vacuously on Windows — the apply-plan section 6 obligation.)

2. **S8 (twenty-two-dependency ceiling): unaffected.** Neither migration changes `package.json`. The dependency count stays at 21 of 22 (one slot free), unchanged. SQL files introduce no dependency.

## 12. Work breakdown, routing, and sequencing

The standard loop applies to this change-group, in this exact order:

1. **Engineering Lead (this Work Package):** produce this change plan — done here, awaiting founder approval.

2. **Security Agent:** plan review of this change plan against C3/C10/C12 (and the C6 declaration text). This is the mandatory security-review gate for the schema-migration trigger.

3. **Founder:** authorize implementation of `013` and `014` (a code change-group), and record the C6 lift in writing before any apply.

4. **Implementation Agent:** create `013_read_posture_service_only.sql` and `014_sign_event_audit_append_only.sql` per the allow-list, with the exact DDL above, and run the code-level gates (tsc not required for SQL; file-shape, grep cross-check against section 5, `BEGIN`/`COMMIT`, guards, S1 scan).

5. **Test & QA Agent:** verifies the two files against the acceptance criteria in section 13 (artifact level), and — under founder execution of the role-faithful rehearsal — verifies the functional criteria in section 14 against the rehearsal output.

6. **Security Agent:** re-review against C3/C10/C12 (and C14/C15/C16/C18 remain separately open; this change-group does not close them).

7. **Founder:** live apply of `001`–`014` to the new project only under a Founder Deployment Authorization naming the exact migration files, the exact target project, and the window. Application method stays manual and founder-executed per the apply-plan section 7; the applied-state record names the founder as sole executor.

The two files do not overlap with any in-flight change-group (the reconciliation change-group is committed at `2ab71bb`; the documentation change-group and the C15/C16 follow-ons are separate). They may be implemented and reviewed together as one bounded change-group.

## 13. Acceptance criteria (each verifiable and falsifiable)

1. **AC-1 — migration numbering and file identity.** Exactly two new files exist with the exact names in section 9, and no existing file was modified (`git status` shows only the two new migration files as the change-group's tracked additions). It fails if any other file changes or if the names/numbers differ.

2. **AC-2 — `013` drops the eight named public-read policies.** After `001`–`013` apply, the query `select schemaname, tablename, policyname from pg_policies where policyname in ('nip05_public_read','la_public_read','groups_public_read','gm_public_read','ap_public_read','ir_public_read','nfc_issuer_public_read','nfc_cards_public_read') order by policyname;` returns zero rows. It fails if any of the eight survives.

3. **AC-3 — `013` leaves the service posture intact.** After `013`, `pg_policies` still shows every `*_service_write` and `*_service_only` policy that the corpus created (the 24 in section 5), RLS is still enabled on all eight affected tables (`pg_tables` / `relrowsecurity` true), and the `pg_constraint` and `pg_indexes` catalogues match the pre-`013` reference (zero difference). It fails if any service policy, RLS enablement, constraint, or index was dropped or altered.

4. **AC-4 — anon read denied by RLS on the service-only tables.** With the role-faithful rehearsal connected (Supabase roles present), `set role anon;` then a `select count(*)` on each of `groups`, `group_members`, `agent_profiles`, `issuer_registry`, `nfc_issuer`, `nfc_cards` (and `nip05_identifiers`, `lightning_addresses` unless the founder strikes the rider line) returns **0 rows with no error** — and with test rows present, the count under the `service_role` role is greater than zero. It fails if anon sees any row or if anon errors. Note explicitly: this is an RLS row-visibility check, because `013` does not `REVOKE` table privileges; `has_table_privilege('anon', 'public.<table>', 'SELECT')` may remain true and is not the criterion.

5. **AC-5 — `014` trigger present with the right timing.** After `001`–`014` apply, `pg_trigger` shows `sea_append_only` on `sign_event_audit` with `tgtype` covering BEFORE UPDATE and BEFORE DELETE (`pg_trigger` bits include `4` for BEFORE and `2|8` for UPDATE|DELETE) and the function `sign_event_audit_append_only` registered. It fails if the trigger is absent or mis-timed.

6. **AC-6 — UPDATE and DELETE raise; INSERT still works.** As `service_role` (RLS-bypassing, trigger does NOT bypass): insert one test row into `sign_event_audit` succeeds; then `update sign_event_audit set purpose = 'x' where id = <test id>` raises an exception with SQLSTATE `23001` (restrict_violation); then `delete from sign_event_audit where id = <test id>` raises the same. It fails if the update or delete succeeds, or if the insert is blocked.

7. **AC-7 — S1 holds.** No key-material column name appears in `013` or `014` (direct grep over the two files for the forbidden S1 list, matching the apply-plan section 12 assertion 10 pattern). It fails on any match that is not a comment.

8. **AC-8 — caps hold.** Direct enumeration shows `netlify/functions/*.ts` still exactly 8 and `package.json` production dependencies still 21; neither migration adds a function or a dependency. It fails if either cap changes.

9. **AC-9 — founder gates recorded before apply.** The C6 declaration naming the four files is on file, the C3 decision is recorded (with the `nip05_public_read` rider resolved), and the founder's authorization for implementation and later deployment are in writing. It fails if any apply proceeds without them.

## 14. Functional verification in the rehearsal (the brief's two required observations)

The role-faithful rehearsal (apply-plan section 5; founder-executed) must capture, and its output must show:

1. **An anon read is now refused on the service-only tables.** A PostgREST or SQL read with the anon role against each of the eight `013`-affected tables returns zero rows (denied by RLS default-deny). This proves the C3/C12 outcome: the public-read policies are gone and no data is anonymously visible.

2. **An UPDATE/DELETE on `sign_event_audit` raises.** With a test row inserted, an UPDATE and a DELETE both fail with the append-only exception (`restrict_violation`, SQLSTATE `23001`). This proves the C10 outcome: audit evidence cannot be silently rewritten or erased through normal DML, including by the service role.

The captured outputs (the `pg_policies` listing, the anon-count results, the trigger listing, and the exception messages) are the evidence files an independent QA pass can verify without touching the database again. The apply-plan's section-3 smoke inventory for the shipped read/write paths is re-run against the post-`013`/`014` shape so the read-posture change is proven not to break any shipped path (it cannot: no shipped path uses anon reads, per section 6).

## 15. Deletion disposition, preserve-before-delete, and founder decision items

**Deletion disposition (adopted from LRN-2026-071).** This plan deletes, removes, hides, or quarantines nothing from the repository. Migration `013`'s destructive-sounding action — dropping eight RLS policies — has disposition **remove-from-database-policy-set at apply time (drop RLS `FOR SELECT USING (true)` policies)**; it is not a table drop, not a row deletion, not a repo deletion, and not a data change, and it executes only at apply time under a Founder Deployment Authorization. The dropped policies are regenerable: every one is defined verbatim in the frozen, git-tracked corpus files `001`, `002`, and `008`, and the reverse DDL (re-create each policy with its original `CREATE POLICY` definition) is the per-file rollback for `013`. Migration `014` is additive (one function, one trigger) with a stated rollback. No ambiguous destructive wording is being read literally: the adoption of D5 Option A plus the C3/C12 wording is recorded, and the one materially-surviving reading (the `nip05_public_read` rider) is a named founder decision item below, not an assumption.

**Preserve-before-delete (adopted from LRN-2026-071).** No plan step deletes a non-regenerable surface, so no branch/stash/snapshot preserve is required by this package. The named preserve artifacts that make a wrong disposition recoverable are:

1. The frozen git corpus `001`/`002`/`008` (committed at `e31bd39`/`2ab71bb`) from which every dropped policy is exactly recreatable.

2. A pre-`013` `pg_policies` capture taken in the rehearsal immediately before `013` is applied, saved as an evidence file in the planning folder, so the applied-before/after policy posture is recorded as the reference.

No `.bak-*` is needed for either new-file migration (there is no pre-existing file to preserve; the backup policy's preserve rule applies to edits of existing files, and this change-group creates only new files).

**Founder decision items for this package:**

1. The `nip05_public_read` rider (section 6): drop it with the other seven (recommended — the function serves the NIP-05 document over the service-role path) or strike the single line to keep DB-level public read on `nip05_identifiers`.

2. The C6 declaration (section 10): record the four-file lift in writing before any apply.

3. Authorization of implementation of `013` and `014` after the Security plan review, and later a Founder Deployment Authorization for the live apply.

The C15/C16/C14/C18 items are carried, not decided here.

**Findability record.** This plan is at `C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\10-october\08-plan-supabase-schema-replacement\read-posture-and-append-only-change-plan-2026-10-08.md`; the checkpoint is `checkpoint-engineering-lead-readposture-2026-10-08.md` in the same folder. Both live in the project's own planning tree under the correct day-led folder. Searchable terms: the tags above plus `WP-EL-READPOSTURE-01`, `013_read_posture_service_only`, `014_sign_event_audit_append_only`, `nip05_public_read`, `la_public_read`, `groups_public_read`, `gm_public_read`, `ap_public_read`, `ir_public_read`, `nfc_issuer_public_read`, `nfc_cards_public_read`, `sea_append_only`, `sign_event_audit_append_only`, `C3`, `C10`, `C12`. A `rg` round-trip for a distinctive string in this file is recorded in the gate message that accompanies this Work Package.

**Commit evidence.** No commit was created and no push occurred. This is a planning-only package; the only writes are this plan and the checkpoint, both untracked planning files in the project's own planning tree. Under the Work-Package Commit Rule a local commit is authorized only at a passed gate; this package's gate is the founder's approval of the plan (and later the implementation boundary), which does not exist yet, so no commit and no push occurred. Evidence: `git status --porcelain` shows the working tree at `2ab71bb` on `master` with only planning folders untracked and no tracked file modified.

## 16. Risks, blockers, and dependencies

1. The standard-loop dependencies are the Security plan review, the founder's implementation authorization, the C6 declaration, and the role-faithful rehearsal; the live apply additionally needs a Founder Deployment Authorization. Every one is founder-gated.

2. The append-only trigger's latent FK-cascade consequences (section 7) are the main behavioral risk of `014`; they are named and accepted under DDL enforcement, with a governed owner-only disable path if the founder ever needs group/delegation deletion.

3. The `nip05_public_read` rider is the one material reading difference; if left undecided, the implementation stalls at that single line.

4. The rehearsal remains the only place the two functional observations (anon denial, UPDATE/DELETE raise) can be proven; the artifact-level checks (AC-2, AC-3, AC-5) are verifiable from catalogues before the database exists only in rehearsal, per the apply plan's sequencing.

5. No dependency on any new package, skill, plugin, MCP server, hook, or external integration is introduced; a Security-review trigger exists (database schema migration, RLS/policy change) and is satisfied by routing this plan through the Security Agent.

## 17. Recommended next action

Approve this change plan; run the Security Agent plan review against C3/C10/C12; then authorize implementation of `013` and `014`, and record the C6 declaration in writing, before the role-faithful rehearsal applies `001`–`014`. Do not apply anything to a live project except under a Founder Deployment Authorization after the rehearsal and the remaining conditions close.

**Founder approval required: Yes** — for this change plan, for the Security plan review, for implementation of the two migrations (a code change-group), and for any live apply. This planning-only package itself required no execution authority to produce; the brief explicitly marks this package's planning content as requiring no founder approval for the planning itself.
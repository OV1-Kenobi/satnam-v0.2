---
type: review
date: 2026-10-08
project: satnam-v0.2
status: complete
tags: [implementation-report, schema-code-reconciliation, issuer-registry, register-identity, netlify-functions, satnam-v0.2]
---

# Implementation Report — WP-IMPL-SCHEMA-RECONCILIATION-01

Implementation Agent report for the authorized reconciliation change-group. This report executes nothing further; it records the change, the gates, and the handoff. No database was contacted, no `.env` was opened, no credential was handled, no push occurred, and no branch was created or switched.

## Change plan reference

- Change plan: `C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\10-october\08-plan-supabase-schema-replacement\schema-code-reconciliation-plan-2026-10-08.md` (plan id `WP-EL-SCHEMA-REVISION-01`).
- Security precision riders: `C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\10-october\08-plan-supabase-schema-replacement\supabase-schema-replacement-security-verdict-v2-2026-10-08.md` (condition C1, condition C12c, findings F-01 and F-02).
- Founder authority: Decision D1, Option A ("authorize the reconciliation change-group through the standard loop").
- Work package: `WP-IMPL-SCHEMA-RECONCILIATION-01`.
- Repo / baseline: `C:\Users\ov1kn\Documents\satnam-v0.2`, branch `master`, baseline commit `e31bd39515e37fcd7791c5d125572da2e8e47909` (confirmed by git reads this session; matches the plan's pin).

## Files created or modified

- Created: `C:\Users\ov1kn\Documents\satnam-v0.2\database\migrations\012_issuer_registry_reconciliation.sql` (new file; 91 lines; F-01 / condition C1 + C12c).
- Modified: `C:\Users\ov1kn\Documents\satnam-v0.2\netlify\functions\register-identity.ts` (two tokens, two lines; F-02 / condition C2).

No other file was created, edited, staged, or committed. Migrations `001`–`011` were not touched. `docs/DEPLOYMENT.md`, `netlify.toml`, `package.json`, `.github/workflows/ci.yml`, `src/`, the other seven functions, and the three `_lib` helpers were not touched.

## Preserve artifact

- `C:\Users\ov1kn\Documents\satnam-v0.2\netlify\functions\register-identity.ts.bak-recon-2026-10-08` — created before the first edit (61,591 bytes). It is git-ignored (`.gitignore` lines 24–25: `*.bak-*` and `*.bak`) and was neither staged nor committed. A prior backup `register-identity.ts.bak-cfui-2026-09-29` also exists and is untracked, consistent with the backup policy. The keep-N-equals-two rule allows the oldest to be pruned once the change is pushed. For migration `012` (a new file) no `.bak` is required.

## Boundary commit

- One local commit on `master`, message: `[08-plan-supabase-schema-replacement WP-IMPL-SCHEMA-RECONCILIATION-01] Reconcile issuer_registry to code (012) + fix username_reservations reservation read`.
- No push. No branch creation or switch.
- The literal commit SHA is reported in the Work Package return and can be located deterministically with `git log --oneline --grep=WP-IMPL-SCHEMA-RECONCILIATION-01`. (A commit cannot embed its own SHA in a file it carries, so the literal SHA is stated in the return rather than in this committed report.)

## Gates run, with raw output

**Typecheck.** `npx tsc --noEmit` -> `TSC_EXIT=0`.

**Full test suite.** `npx vitest run` -> `Test Files 69 passed | 1 skipped (70)` and `Tests 1745 passed | 3 skipped (1748)`; `VITEST_EXIT=0`. The one skipped file is `tests/lib/nip46-ceps-bindings.integration.test.ts` (2 tests skipped; requires `NIP46_TEST_RELAY`/`NIP46_TEST_RELAY_NSEC`, pre-existing environment gating). The single additional skipped test is the pre-existing `FROST real signing via BifrostNode ... SKIPPED pending test infra`. No test was weakened, skipped, deleted, or over-mocked by this change.

**Enumerator / drift proofs (direct, not the vacuous Windows checker).**

- `rg -n "\.from\('issuer_registry'\)" netlify` -> only `netlify/functions/issuer-registry.ts:143` and `:299`. (`nip05-resolver.ts:6` mentions `issuer_registry` only in a header comment; it does not query the table.) This re-confirms F-01's premise that the shipped function is the table's only reader/writer.
- `rg -n "reservation\.pubkey" netlify` -> no matches (the legacy field is gone).
- `rg -n "reserved_by_pubkey" netlify/functions/register-identity.ts` -> `1340` and `1350`.
- `rg -n "username_reservations" netlify` -> `check-username.ts` (line 214, select `username, expires_at` at 215, correct columns), `register-identity.ts` (line 1339 select, line 1404 delete). No other consumer.
- `S9`: direct enumeration of `netlify\functions\*.ts` -> exactly 8 (`check-username.ts`, `issuer-registry.ts`, `nip05-resolver.ts`, `nwc-proxy.ts`, `register-identity.ts`, `simpleproof-anchor.ts`, `unified-comms.ts`, `well-known-agent.ts`). The `.bak-*` file does not end in `.ts` and is not a function. `scripts/check-invariants.mjs` was NOT used as evidence (its S9 can pass vacuously on Windows, Security C8/N-06).
- `S8`: `package.json` production `dependencies` -> 21 (ceiling 22, one slot free, unchanged).
- `S1` (direct key-material check): `rg -n "encrypted_nsec|nsec\s+(TEXT|CHAR|VARCHAR|BYTEA)|secret_key|private_key" database` -> every match is a SQL comment line, including `012`'s line 38 comment. No key-material column was added.

## Exact line diffs

`netlify/functions/register-identity.ts` (only these two hunks changed):

```diff
@@ -1337,7 +1337,7 @@ export const handler: Handler = async (event): Promise<HandlerResponse> => {
   // ── Check username_reservations (active reservation for another pubkey) ──
   const { data: reservation, error: resCheckErr } = await supabase
     .from('username_reservations')
-    .select('pubkey, expires_at')
+    .select('reserved_by_pubkey, expires_at')
     .eq('username', username)
     .gt('expires_at', new Date().toISOString())
     .maybeSingle();
@@ -1347,7 +1347,7 @@ export const handler: Handler = async (event): Promise<HandlerResponse> => {
     return errorResponse(500, 'Internal server error', requestOrigin);
   }

-  if (reservation && reservation.pubkey !== pubkey) {
+  if (reservation && reservation.reserved_by_pubkey !== pubkey) {
     return errorResponse(409, 'Username temporarily reserved by another user', requestOrigin);
   }
```

`database/migrations/012_issuer_registry_reconciliation.sql` (new file; the ALTER-based body):

```sql
BEGIN;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'issuer_registry'
      AND column_name = 'issuer_pubkey'
  ) THEN
    ALTER TABLE issuer_registry RENAME COLUMN issuer_pubkey TO pubkey;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_ir_pubkey ON issuer_registry (pubkey);

ALTER TABLE issuer_registry DROP COLUMN IF EXISTS type;
ALTER TABLE issuer_registry DROP COLUMN IF EXISTS base_url;
ALTER TABLE issuer_registry DROP COLUMN IF EXISTS added_by_pubkey;

ALTER TABLE issuer_registry ADD COLUMN IF NOT EXISTS about TEXT;
ALTER TABLE issuer_registry ADD COLUMN IF NOT EXISTS capabilities TEXT[] NOT NULL DEFAULT '{}';
ALTER TABLE issuer_registry ADD COLUMN IF NOT EXISTS credential_types TEXT[] NOT NULL DEFAULT '{}';
ALTER TABLE issuer_registry ADD COLUMN IF NOT EXISTS metadata JSONB DEFAULT '{}';

COMMIT;
```

## Acceptance-criteria mapping

- **C1 / C12c — ALTER-based reshape, not drop-and-create.** `012` uses `ALTER TABLE ... RENAME COLUMN`, `DROP COLUMN`, and `ADD COLUMN` only; the table is never dropped or recreated, so its table-level objects survive.
- **C1 / C12c — unique constraint and supporting index on `pubkey`.** The inline `UNIQUE` from `002` (on the renamed column) is preserved by `RENAME COLUMN`, and `CREATE INDEX IF NOT EXISTS idx_ir_pubkey` adds the named supporting index; `onConflict: 'pubkey'` therefore has both a unique constraint and an index to target.
- **C1 / C12c — 64-hex CHECK on `pubkey`.** The inline `CHECK (issuer_pubkey ~ '^[0-9a-f]{64}$')` from `002` is rewritten onto `pubkey` by the rename.
- **C1 — DDL-only columns removed.** `type`, `base_url`, and `added_by_pubkey` are dropped with `IF EXISTS`.
- **C1 — code columns added with the corroborated types.** `about TEXT` (nullable), `capabilities TEXT[] NOT NULL DEFAULT '{}'`, `credential_types TEXT[] NOT NULL DEFAULT '{}'`, `metadata JSONB DEFAULT '{}'` — matching `docs/DEPLOYMENT.md` §3.2 lines 131–142 and the function's GET/POST payloads.
- **C1 / C12 — RLS policies, `idx_ir_active`, and the `ir_updated_at` trigger preserved.** The reshape is column-only; `ir_public_read`, `ir_service_write`, `idx_ir_active`, and the trigger are untouched. The read-posture tightening (C12) is deliberately NOT enacted here (separate change-group).
- **Plan 6.3 — forward-only, `BEGIN`/`COMMIT`, guarded drops/adds.** Single `BEGIN;` (line 45) / `COMMIT;` (line 91); the rename is guarded by a column-existence check; every drop/add uses `IF EXISTS`/`IF NOT EXISTS`, so a rehearsal re-run is a safe no-op.
- **S1.** No key-material column introduced.
- **S9 / S8.** No ninth function, no new dependency.

## Rollback

- `register-identity.ts`: `git revert` of the single boundary commit, or restore from `C:\Users\ov1kn\Documents\satnam-v0.2\netlify\functions\register-identity.ts.bak-recon-2026-10-08`. The change is two tokens in one block and is trivially reversible.
- `012`: forward-only rollback is the structural reverse — drop the added columns (`about`, `capabilities`, `credential_types`, `metadata`) with their constraints/index and restore the `002` columns (`issuer_pubkey` with unique + 64-hex check, `type` with enum, `base_url` with https, `added_by_pubkey` with hex). On a greenfield zero-row table no data can be lost. If the project is still empty, the cheaper rollback is to rebuild the empty project and re-apply. The reverse SQL was not rehearsed in this report; per the plan it must be proven in the rehearsal before it is needed.

## Known limitations and `[REQUIRES VERIFICATION]`

- **[REQUIRES VERIFICATION] Applied-shape and behavioral proof.** No database was contacted in this change-group (prohibited). `012`'s applied shape, the `onConflict: 'pubkey'` upsert success, and the 500 -> 201 registration conversion are proven only in the role-faithful rehearsal (security condition C5), not here. Closed by: apply `001`–`012` in the throwaway Supabase rehearsal and run the plan's smoke inventory (F-01 GET/POST, F-02 register).
- **[REQUIRES VERIFICATION] `RENAME COLUMN` constraint semantics.** `012` relies on PostgreSQL rewriting the inline `UNIQUE` and 64-hex `CHECK` constraints of `002` onto the renamed column. This is standard PostgreSQL `ALTER TABLE ... RENAME COLUMN` behavior but is unverified in an applied database here. The explicit `idx_ir_pubkey` is added so a supporting index exists by name as well. Closed by: `\d issuer_registry` (or the `pg_constraint`/`pg_indexes` catalogue query) in the rehearsal.
- **Redundant-index note.** `idx_ir_pubkey` duplicates, by design, the lookup provided by the unique constraint's implicit index; it is included to satisfy the requirement for a named supporting index and to mirror the code-era legacy shape. It is harmless, not a behavior change.
- **Stale table comment (not a blocker).** `002` set `COMMENT ON TABLE issuer_registry IS 'Trusted Cashu mints / LNbits issuers per C5 drift fix.'`, which no longer describes the self-published registry. Security finding N-04 recommends recording the trust model (e.g. a corrected comment or a `self_asserted` marker). This is a Low, non-blocking recommendation and is outside this change-group's two artifacts; left unchanged to avoid scope drift. Carried as a follow-up for the founder/Security.
- **Read-posture (C12) and other conditions.** C12 (read-posture artifact), C13 (Netlify env switchover), C14 (`cleanup_expired_reservations()` hardening), C15, C16, C18, and the promotion gate C6 remain open and are explicitly out of scope for this change-group. No database apply is authorized by this report.

## Out-of-scope prohibitions — confirmation

- No database contact of any kind: no SQL executed, no Supabase client, no `psql`, no PostgREST, no Supabase CLI.
- No `.env` opened; no credential, key, token, or database password requested, read, stored, or exposed.
- No push; no branch created or switched (work was done on `master` as instructed).
- No dependency changes; no new Netlify function; no `netlify.toml` or other config change.
- No edits to any other file; migrations `001`–`011` untouched; `docs/DEPLOYMENT.md` untouched; `src/` and the other seven functions untouched.
- `childPids` is empty; no long-running process was spawned (only `npx tsc`, `npx vitest`, and shell built-ins, all short-lived and self-terminating).

## Handoff to Test & QA and Security

- **Test & QA:** independently reproduce the gates (`npx tsc --noEmit`; `npx vitest run`; the greps above; the 8-function and 21-dependency counts). The functional acceptance criteria for F-01/F-02 are database-dependent and require the role-faithful rehearsal under founder execution; the code-level change is verifiable now by inspecting the two-line diff and the migration body. Verify no other `username_reservations` or `issuer_registry` consumer was missed (the greps above enumerate them).
- **Security:** re-review against conditions C1, C2, and C12c. Confirm `012` is `ALTER`-based, preserves RLS/`idx_ir_active`/trigger, keeps the unique constraint and 64-hex check on `pubkey`, and introduces no key-material column (S1). Confirm the two-token edit stays within the plan's lines 1337–1352 block and leaves the `23505` path untouched.
- **Next handoff:** QA verification, then Security re-review. No deploy/migration apply. Any live apply requires a Founder Deployment Authorization after the rehearsal and the remaining conditions close.

## Carrier fields

- **Deletion disposition.** This change deletes nothing from the repository. `012` drops three columns (`type`, `base_url`, `added_by_pubkey`) inside the migration — disposition: replace-table-shape on a zero-row greenfield table, no data loss. No file is removed or hidden.
- **Preserve artifact.** `netlify/functions/register-identity.ts.bak-recon-2026-10-08` (created before the first edit; git-ignored; not committed).
- **Commit evidence.** One local boundary commit on `master` with message `[08-plan-supabase-schema-replacement WP-IMPL-SCHEMA-RECONCILIATION-01] ...` (literal SHA in the Work Package return). No push; no branch change.

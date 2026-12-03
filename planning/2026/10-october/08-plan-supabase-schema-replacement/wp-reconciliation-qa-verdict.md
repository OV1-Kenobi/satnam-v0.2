---
type: review
date: 2026-10-08
project: satnam-v0.2
status: complete
tags: [qa-verdict, schema-code-reconciliation, issuer-registry, username-reservations, satnam-v0.2, wp-qa-schema-reconciliation-01]
---

# QA Verdict — WP-QA-SCHEMA-RECONCILIATION-01

Independent Test & QA acceptance verification of commit `2ab71bb7bca02c653c9c13908cf49b75d9795f56` (short `2ab71bb`) on `master` in `C:\Users\ov1kn\Documents\satnam-v0.2`, against the approved code-reconciliation change plan `WP-EL-SCHEMA-REVISION-01` and the Security conditions C1, C2, and C12c.

Every number and observation below came from this QA session's own runs against the identified artifact. The Implementation Agent's report (`wp-reconciliation-impl-report.md`) was read as context and re-proved, never trusted. No database was contacted, no `.env` was opened, no credential was handled, no code was edited, and no commit or push was made.

## Verdict

**PASS-WITH-CONDITIONS.**

Every criterion that can be verified from the artifact, git history, and local gates in this session **passes on my own executed evidence**. The two functional criteria from the plan's section 6.3/6.4 (F-01 issuer endpoint returning 200 against the reconciled table; F-02 registration returning 201 with the before/after 500→201 capture) are **carried, not closed**: they require the role-faithful rehearsal against a real Supabase project with PostgREST in front, which the plan and the Security verdict both assign to founder execution and which this QA session does not have. They are recorded as carried conditions, never as passes.

Structural note carried as a residual verification item: the migration's *structural content* is verified (the inline `UNIQUE` and 64-hex `CHECK` exist on `issuer_pubkey` in `002`, and `012` preserves them via `RENAME COLUMN`), but the *applied* semantics of `RENAME COLUMN` rewriting those inline constraints, and the final `\d issuer_registry` shape, are provable only in the rehearsal database. This is the implementation report's own named `[REQUIRES VERIFICATION]` and the Security verdict's RV-1, and I concur it is unverifiable in this session.

No deployment authority is implied or granted by this verdict. QA evidence supports a release decision; it never authorizes deployment.

## Artifact identity verified

- Repository: `C:\Users\ov1kn\Documents\satnam-v0.2`, branch `master`.
- Commit under test: `2ab71bb7bca02c653c9c13908cf49b75d9795f56` (`git rev-parse --verify 2ab71bb`).
- Parent: `e31bd39515e37fcd7791c5d125572da2e8e47909` (`git rev-parse 2ab71bb^`) — matches the baseline the change plan pinned (`e31bd39`).
- Top of log: `2ab71bb feat(schema): reconcile issuer_registry to shipped code + fix reservation read [08-plan-supabase-schema-replacement WP-IMPL-SCHEMA-RECONCILIATION-01]`; then `e31bd39 docs(planning): satnam v0.2 repository state catch-up ...`; then `7cb91ff feat(groups): remove mocks, dead clink flag, dry ldk modules ...`.
- Commit message matches the message stated in the Implementation Agent's report.
- Working tree confirmed **equal to the commit** for both artifacts: `git diff 2ab71bb -- netlify/functions/register-identity.ts database/migrations/012_issuer_registry_reconciliation.sql` was empty (exit 0).

## Environment record

- OS / shell: Windows (win32), PowerShell 7 (`pwsh`).
- Node: `v24.19.0`. npm: `11.6.0`.
- Repository class: local git working tree; no network, no database, no Supabase CLI, no PostgREST.
- Configuration class: default `master` working tree; no `.env` read; no environment values inspected.
- Sandbox posture: read-only inspection plus the repository's own local `tsc`/`vitest` gates; no long-running process spawned.
- Processes spawned by QA: only short-lived `git`, `rg`, `Get-CimInstance`, and `npx` invocations. None lingered at session end (process query matched only the querying shell itself). `childPids: []`.

## Test plan executed — criterion-to-test mapping

1. Artifact identity → `git rev-parse --verify 2ab71bb`; `git rev-parse 2ab71bb^`; `git log --oneline -3`; `git branch --show-current`; `git diff 2ab71bb -- <artifacts>`.
2. Commit scope → `git show --stat 2ab71bb`; `git diff 2ab71bb^..2ab71bb --name-status`.
3. Code edit shape → `git diff 2ab71bb^..2ab71bb -- netlify/functions/register-identity.ts`; hunk count; `git diff --shortstat`; `rg "reservation\.pubkey" netlify`; `rg "reserved_by_pubkey" netlify/functions/register-identity.ts`; `rg "username_reservations" netlify`; committed read of `check-username.ts` select; committed read of the register insert/`23505` region.
4. Migration 012 content → full read of `git show 2ab71bb:database/migrations/012_issuer_registry_reconciliation.sql`; cross-read of `002` at parent `e31bd39`; cross-read of `docs/DEPLOYMENT.md` §3.2 lines 110–176; committed read of `issuer-registry.ts` GET select and POST upsert.
5. Gates → `npx tsc --noEmit`; `npx vitest run`; direct enumeration of `netlify\functions\*.ts`; direct count of `package.json` `dependencies`.
6. Secret/PII and S1 → `rg` key-material patterns over `database`; `rg` secret/JWT/service-role patterns over the full commit diff (`git diff 2ab71bb^..2ab71bb`).
7. Functional boundary → recorded as carried (no database available).

## Per-criterion verdicts with evidence

**Criterion 1 — Artifact identity (`git rev-parse --verify 2ab71bb`, parent, `git log --oneline -3`): Pass.**
`2ab71bb7bca02c653c9c13908cf49b75d9795f56`; parent `e31bd39515e37fcd7791c5d125572da2e8e47909`; branch `master`; the three-line log shows `2ab71bb` on top and `e31bd39` beneath it. The parent equals the plan's pinned baseline and the report's stated baseline.

**Criterion 2 — Commit scope (`git show --stat`, `--name-status`): Pass.**
The commit changes exactly four files: `A database/migrations/012_issuer_registry_reconciliation.sql`, `M netlify/functions/register-identity.ts` (2 insertions / 2 deletions), `A planning/2026/10-october/08-plan-supabase-schema-replacement/checkpoint-implementation-reconciliation-2026-10-08.md`, and `A planning/.../wp-reconciliation-impl-report.md`. The latter two are the executor's own evidence files. No `netlify.toml`, no `package.json`, no `.github/workflows/ci.yml`, nothing under `src/`, no other function under `netlify/functions/`, and none of migrations `001`–`011` are in the commit. Total: 297 insertions, 2 deletions, 4 files.

**Criterion 3 — Code edit is exactly two hunks, `23505` untouched, no other consumer broken: Pass.**
`git diff 2ab71bb^..2ab71bb -- netlify/functions/register-identity.ts` shows exactly two hunks (`git diff` hunk count = 2; `--shortstat` = 1 file changed, 2 insertions(+), 2 deletions(-)). Hunk 1 changes `.select('pubkey, expires_at')` → `.select('reserved_by_pubkey, expires_at')`. Hunk 2 changes `if (reservation && reservation.pubkey !== pubkey)` → `if (reservation && reservation.reserved_by_pubkey !== pubkey)`. Nothing else in the file changed. `rg "reservation\.pubkey" netlify` returns no matches (exit 1). `rg "reserved_by_pubkey" netlify/functions/register-identity.ts` returns exactly lines 1340 and 1350. The committed artifact's insert block and the `insertErr.code === '23505'` catch (lines ~1355–1368) are untouched. The only other `username_reservations` consumer, `check-username.ts`, still selects `'username, expires_at'` (committed read, line 215) — both existing columns. `rg "username_reservations" netlify` shows only `check-username.ts` (comment/select/error log) and `register-identity.ts` (comment/select/delete); no third consumer.

**Criterion 4 — Migration 012 content: Pass (structural), with one applied-state item carried.**
The full commit copy of `012` was read. It is `ALTER`-based, not drop/create: only `ALTER TABLE issuer_registry RENAME COLUMN`, `DROP COLUMN IF EXISTS`, `ADD COLUMN IF NOT EXISTS`, plus one `CREATE INDEX IF NOT EXISTS`. The table is never dropped or recreated.
- Rename guarded: `issuer_pubkey`→`pubkey` runs only if the `information_schema.columns` check finds `issuer_pubkey`, so a rehearsal re-run is a safe no-op.
- Unique constraint and supporting index on `pubkey`: the inline `UNIQUE` on `issuer_pubkey` in `002` (verified at parent: line 150, `issuer_pubkey TEXT NOT NULL UNIQUE CHECK (issuer_pubkey ~ '^[0-9a-f]{64}$')`) is preserved by `RENAME COLUMN`; `012` additionally creates `idx_ir_pubkey ON issuer_registry (pubkey)`.
- 64-hex CHECK on `pubkey`: the inline `CHECK (issuer_pubkey ~ '^[0-9a-f]{64}$')` from `002` is likewise carried by the rename.
- DDL-only columns dropped: `type`, `base_url`, `added_by_pubkey`, each with `IF EXISTS`.
- Added columns: `about TEXT` (nullable), `capabilities TEXT[] NOT NULL DEFAULT '{}'`, `credential_types TEXT[] NOT NULL DEFAULT '{}'`, `metadata JSONB DEFAULT '{}'` — matching the code's payloads and `docs/DEPLOYMENT.md` §3.2 lines 131–142 (`pubkey text NOT NULL UNIQUE; name text NOT NULL; about text; capabilities text[] NOT NULL DEFAULT '{}'; credential_types text[] NOT NULL DEFAULT '{}'; metadata jsonb DEFAULT '{}'; is_active boolean NOT NULL DEFAULT true; created_at/updated_at timestamptz NOT NULL DEFAULT now()`).
- Preserved table-level objects: `012` contains no `DROP POLICY`, `DROP INDEX`, `DROP TRIGGER`, or `DROP TABLE`; `002` creates `ir_public_read`, `ir_service_write`, `idx_ir_active`, and the `ir_updated_at` trigger, all untouched by column-level `ALTER`s.
- Added columns match the code: committed `issuer-registry.ts` GET selects `pubkey, name, about, capabilities, credential_types, metadata, created_at, updated_at`; the POST upserts `pubkey, name, about (nullable), capabilities, credential_types, metadata, is_active, updated_at` with `{ onConflict: 'pubkey' }`. The reconciled set equals the code's union one-for-one, and `type`/`base_url`/`added_by_pubkey` are never referenced by the code.
- Forward-only and wrapped: single `BEGIN;` … `COMMIT;`.
- Carried (not a fail): the applied-database proof that PostgreSQL rewrites the inline constraint definitions onto the renamed column and that the final applied shape is exactly as intended requires the rehearsal. Verified here only at the DDL/source level.

**Criterion 5 — Gates (`npx tsc --noEmit`; `npx vitest run`): Pass.**
- `npx tsc --noEmit` → raw exit `TSC_EXIT:0`.
- `npx vitest run` → `Test Files 69 passed | 1 skipped (70)`; `Tests 1745 passed | 3 skipped (1748)`; raw exit `VITEST_EXIT:0`; duration 64.35s. My counts match the Implementation Agent's reported counts exactly, and I obtained them from my own run.
- S9 established by **direct enumeration**, not the checker: `netlify\functions\*.ts` = exactly 8 (`check-username.ts`, `issuer-registry.ts`, `nip05-resolver.ts`, `nwc-proxy.ts`, `register-identity.ts`, `simpleproof-anchor.ts`, `unified-comms.ts`, `well-known-agent.ts`). `S9_COUNT:8` against a ceiling of 8. The commit adds no ninth function (the new file is a `.sql` under `database/migrations/`).
- S8 established by **direct enumeration** of `package.json`: `S8_COUNT:21` production dependencies against a ceiling of 22. The commit adds no dependency.
- `scripts/check-invariants.mjs` was **not** used as evidence anywhere in this verdict (Security C8 / N-06: its S9 `countFiles` and S1 `grepFiles` can pass vacuously on Windows).

**Criterion 6 — Secret/PII scan of the two artifacts and the commit: Pass (clean).**
`git diff 2ab71bb^..2ab71bb` scanned for `nsec1`, `service_role`/`SERVICE_ROLE`, `SUPABASE_`, PEM private-key headers, `eyJhbGciOi…` JWT prefixes, `sk_live`/`pk_live`, and `AKIA…` AWS key patterns → **no matches** (rg exit 1). The S1 key-material scan over the `database` tree (`encrypted_nsec|nsec|secret_key|private_key`) returns only SQL **comment** lines — all matches are explanatory S1 comments (including `012` line 38) or defensive `!~* 'nsec1'` CHECK constraints in `010`/`011`; no key-material column is added or present.

## Regression sweep

The full repository suite was run, not only the changed function's tests: `npx vitest run` executed all 70 collected test files (69 passed, 1 skipped; 1748 tests, 1745 passed, 3 skipped). No pre-existing failure and no change-caused failure was observed. The 1 skipped file is `tests/lib/nip46-ceps-bindings.integration.test.ts` (environment-gated on `NIP46_TEST_RELAY`/`NIP46_TEST_RELAY_NSEC`, pre-existing). The 3 skipped tests are that file's 2 plus the pre-existing `FROST real signing via BifrostNode … SKIPPED pending test infra` in `tests/lib/frost-bifrost.test.ts`. This change touches one Netlify function (not under `src/`) and adds one SQL migration; `tsc --noEmit` exit 0 shows the TypeScript surface still type-checks. Adjacent consumers of `username_reservations` (`check-username.ts`) were checked and are unaffected.

## Security-relevant results

- The change is within the plan's bounded allow-list: one new `.sql` under `database/migrations/`, one two-token edit inside `register-identity.ts` lines 1337–1352; no config, dependency, or new function.
- S1 (no key material): confirmed clean per Criterion 6.
- `23505` uniqueness path: untouched, so the intended race-condition 409 behaviour is preserved.
- The migration enacts no read-posture change; per the Security verdict, C12's `DROP POLICY` artifact is deliberately a separate change-group. Note (carried, Security's condition, not a QA failure): the frozen migrations still create `ir_public_read` on the reconciled table; the read-posture decision and its enacting artifact remain open.

(No other Security-relevant observation arose. The observations the Security Agent needs are already recorded in its own verdict; QA assigns no severity.)

## Flakiness observed

None. The suite ran once and passed; I did not retry-to-green. No flaky test was observed to report.

## Coverage statement — what was tested and what was not

Tested, with executed evidence in this session: commit identity and parent; commit scope (exact changed-file set); the code edit's exact shape and its consumer/blast-radius boundaries; the migration's DDL content, guard logic, preserved objects, dropped columns, and added-column types against both the code payloads and `docs/DEPLOYMENT.md` §3.2; `tsc` and the full `vitest` suite; S9/S8 by direct enumeration; S1 and secret/PII scans; the preserve artifact's fidelity.

Explicitly **not** tested, and why:
- **F-01 functional** (GET/POST `issuer-registry` returning 200, POST updating in place) — requires a database with PostgREST in front; no database contact permitted for QA and none available. Carried.
- **F-02 functional** (registration 201 with the before/after 500→201 capture; second-registration 409; race-condition 409) — same reason. Carried.
- **Applied migration shape** (`\d issuer_registry`, `pg_constraint`/`pg_indexes` showing the unique constraint, 64-hex CHECK, and the surviving RLS/trigger) — same reason. Carried.
- CI execution status was not observed; only local gates were run. (CI is not needed for this verdict's scope.)

Coverage gaps that create release risk: the two functional criteria and the applied-shape proof are the only un-closed items for these artifacts; all three are resolved by the founder-executed role-faithful rehearsal, not by further local work.

## Carried conditions (not closed by this verdict)

1. **F-01 functional verification** — GET and POST return 200 against the reconciled table in the role-faithful rehearsal (Security C1 re-verification).
2. **F-02 functional verification** — registration returns 201 with 500→201 before/after captures (Security C2 re-verification).
3. **Applied-shape verification** — `012` applied over `001`–`011` in the rehearsal yields exactly the reconciled shape with the unique constraint, 64-hex CHECK, and preserved RLS/`idx_ir_active`/trigger (C12c).

Carried from the Security verdict v2 and **out of scope for this work package** (listed so they are not read as closed): C3 + C12 (read-posture decision and its enacting artifact), C5/C5b and the rehearsal itself, C6 (promotion gate on `008`–`011`), C7, C10, C11, C13 (Netlify environment switchover), C14, C15, C16, C18. This QA verdict neither closes nor waives any of them.

## Carrier fields

- **Deletion disposition.** No repository file is deleted by the commit. Migration `012` drops three columns (`type`, `base_url`, `added_by_pubkey`) inside the migration — disposition is replace-table-shape on a zero-row greenfield table, so no data can be lost. Nothing is removed from the repository, hidden, or quarantined.
- **Preserve artifact.** `C:\Users\ov1kn\Documents\satnam-v0.2\netlify\functions\register-identity.ts.bak-recon-2026-10-08` exists (61,591 bytes; git-ignored/untracked). Independently verified as a faithful pre-edit copy: `git hash-object` of the backup = `07b198fdd4493bbd992b4d17ed71aae9a2900bab`, identical to the parent blob `git rev-parse e31bd39:netlify/functions/register-identity.ts`. The older `register-identity.ts.bak-cfui-2026-09-29` (40,863 bytes) remains; keep-N=2 holds. No preserve artifact is required for `012` (new file; zero-row target).
- **Commit evidence.** The boundary commit is `2ab71bb7bca02c653c9c13908cf49b75d9795f56` on `master` (parent `e31bd39`). QA created **no** commit and performed **no** push and **no** branch change.

## Findability record

This verdict is at `C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\10-october\08-plan-supabase-schema-replacement\wp-reconciliation-qa-verdict.md`; the checkpoint is at `checkpoint-qa-reconciliation-2026-10-08.md` in the same folder. Both are in the project's own planning tree under the correct day-led folder `08-plan-supabase-schema-replacement`. Searchable terms: `qa-verdict`, `schema-code-reconciliation`, `issuer-registry`, `username-reservations`, `WP-QA-SCHEMA-RECONCILIATION-01`, `2ab71bb`.

## Out-of-scope prohibitions — confirmation

- No database contact of any kind: no SQL, no Supabase client, no `psql`, no PostgREST, no Supabase CLI.
- No `.env` was opened; no credential, key, token, role key, or database password was requested, read, stored, or exposed.
- No code edit beyond this verdict and the checkpoint. No implementation file, test, fixture, or assertion was modified, weakened, skipped, or deleted.
- No commit, no push, no branch creation or switch.
- `childPids` is empty; no long-running process was spawned (only short-lived `git`, `rg`, `npx tsc`, `npx vitest`, and shell built-ins, all self-terminating and verified not lingering).

## Required Output Format

**Objective.** Independently verify whether commit `2ab71bb` on `master` in `satnam-v0.2` satisfies the approved reconciliation change plan and the Security conditions C1, C2, and C12c, and return one verdict with per-criterion evidence.

**Inputs used.** The change plan `schema-code-reconciliation-plan-2026-10-08.md` (read in full); the Security verdict `supabase-schema-replacement-security-verdict-v2-2026-10-08.md` (read in full); the Implementation Agent report `wp-reconciliation-impl-report.md` (context only, re-proved); the two artifacts at the commit (full migration read; the register-identity.ts reservation region read at the commit); migration `002` at parent `e31bd39`; `docs/DEPLOYMENT.md` §3.2; `netlify/functions/issuer-registry.ts` and `check-username.ts` at the commit; the mandatory context files (AGENTS.md, the Test & QA and Engineering Lead role files, the production-change policy).

**What I found.** The commit is the artifact identified, contains exactly the two artifacts plus the executor's own evidence files, and changes nothing else. The code edit is exactly the two intended hunks with the `23505` path and the other consumer intact. Migration `012` is an `ALTER`-based, guarded, forward-only reshape that drops the three DDL-only columns, adds the four code columns with the types the code and `docs/DEPLOYMENT.md` §3.2 specify, and preserves the table-level RLS/index/trigger objects. My own gates reproduce the reported results: `tsc` exit 0, and `vitest` 1745 passed / 3 skipped of 1748, 69 files passed / 1 skipped of 70. S9 = 8 and S8 = 21 by direct enumeration. Secret/PII and S1 scans are clean. The only criteria not closable here are the two functional checks and the applied-shape proof, which the plan and Security assign to the founder-executed role-faithful rehearsal.

**Assumptions and conflicts.** Assumption: the files read via `git show 2ab71bb` are the artifact at the named commit; confirmed by the clean working-tree diff. No conflict between the plan's acceptance criteria and the artifact was found. One source-level subtlety, not a conflict: the reconciliation plan's section 4 wording implies dropping the `issuer_pubkey` unique constraint, while the acceptance criteria and Security C1/C12c require the new `pubkey` to be unique and hex-constrained; the artifact follows the acceptance criteria / C1 reading (the constraint survives the rename, and `idx_ir_pubkey` is added), which is the correct resolution.

**Claims requiring verification.** The three carried conditions above: F-01 GET/POST 200, F-02 registration 201 with the 500→201 captures, and the applied `\d issuer_registry` shape (unique constraint, 64-hex CHECK, preserved RLS/`idx_ir_active`/trigger). Each is resolved only by the role-faithful rehearsal.

**Risks, blockers, dependencies.** Blocker to release: none introduced by this commit; the residual risk is that the two functional criteria and the applied-shape proof remain unverified until the rehearsal, so the artifact is structurally verified but not yet functionally demonstrated. Dependency: the rehearsal is founder-executed and requires a database. No new risk is introduced by this change.

**Recommended next action.** Accept this QA verdict as PASS-WITH-CONDITIONS for the committed change-group; route to Security Agent re-review against C1/C2/C12c; perform the role-faithful rehearsal (founder-executed) to close the three carried conditions; and keep C12/C13/C14/C15/C16/C18 open as the Security verdict requires. Do not apply anything to a live project on the strength of this verdict.

**Founder approval required: Yes** — for the Security re-review, for the founder-executed rehearsal and any live apply, and for the still-open Security conditions. This verification itself required no founder approval to perform and grants no deployment authority.

## Lesson candidates (stated inline; not persisted)

Candidate 1 (2026-10-08): A structural pass on a reconciling migration is not a functional pass — when a fix is proved by reshaping a schema object, the acceptance criteria that assert the endpoint now returns 200 remain Unverifiable until a PostgREST-fronted rehearsal runs, so the QA verdict must carry them by name rather than absorb them into a "green suite." Source: WP-QA-SCHEMA-RECONCILIATION-01.

Candidate 2 (2026-10-08): A `.bak-*` preserve artifact can be proved faithful by `git hash-object` against the parent commit's blob SHA; size-and-timestamp alone does not establish that the backup is the pre-edit state, and a shell text-normalization hash comparison can spuriously report a mismatch. Source: WP-QA-SCHEMA-RECONCILIATION-01.

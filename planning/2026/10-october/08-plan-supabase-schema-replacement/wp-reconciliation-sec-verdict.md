---
type: review
date: 2026-10-08
project: satnam-v0.2
status: complete
tags: [security-verdict, post-implementation-review, schema-code-reconciliation, issuer-registry, username-reservations, netlify-functions, satnam-v0.2, WP-SEC-RECONCILIATION-REVIEW-01]
---

# Security Verdict — WP-SEC-RECONCILIATION-REVIEW-01 (Independent Post-Implementation Re-Review)

Independent Security-Agent re-review of commit `2ab71bb7bca02c653c9c13908cf49b75d9795f56` (short `2ab71bb`) on `master` in `C:\Users\ov1kn\Documents\satnam-v0.2`, against Security conditions C1, C2, and C12c. Every number, hash, and observation below came from this session's own runs against the pinned artifact. The implementation report (`wp-reconciliation-impl-report.md`) and the QA verdict (`wp-reconciliation-qa-verdict.md`) were read as context and re-proved, never trusted. This verdict is the Security-Agent independent gate on the "Fixed" transition of the two reconciliation fixes.

## Verdict

**APPROVED-WITH-CONDITIONS.**

The two artifacts are correct, minimal, and within the approved allow-list; the commit scope is exactly the two artifacts plus the executor's own evidence files and nothing else; there is no validated Critical or High finding; no new exposure is introduced. C1, C2, and C12c are **MET at the artifact level from my own runs**. Their `re-verification` clauses (the applied-shape proof and the two functional 200/201 results against a PostgREST-fronted database) are **CARRIED, not closed**, because they require the founder-executed role-faithful rehearsal that no agent session may perform. This is a Conditional equivalent, not risk acceptance: only the founder accepts risk, in writing, recorded in the ledger.

No deployment, migration apply, or release authority is implied or granted by this verdict. The fixes may proceed to the rehearsal; nothing may touch a live project on the strength of this review.

## Assessed scope and artifact identity

Artifact under review: commit `2ab71bb7bca02c653c9c13908cf49b75d9795f56` (`git rev-parse 2ab71bb`), parent `e31bd39515e37fcd7791c5d125572da2e8e47909` (`git rev-parse 2ab71bb^`), branch `master`, HEAD equal to `2ab71bb`.

Artifacts at the commit (blob hashes from my own `git rev-parse`):

- `database/migrations/012_issuer_registry_reconciliation.sql` — blob `af862a9c6ea3f635c3d2d911a9974a22a49993eb` (new file, 91 lines).
- `netlify/functions/register-identity.ts` — blob `2c30576e82a742acc84e69193b920991a2e200f1` (2 insertions / 2 deletions).

Working tree equals the commit for both artifacts: `git diff 2ab71bb -- <both artifacts>` was empty (exit 0). Migration `002` is frozen and unchanged from the parent to HEAD: blob `832c60875d6bfa71c2321d09e422ff82a609b930` at both `e31bd39` and `HEAD`.

Commit scope (`git diff 2ab71bb^..2ab71bb --name-status`) is exactly four files: the two artifacts (`A database/migrations/012_...sql`, `M netlify/functions/register-identity.ts`) plus the executor's own evidence files (`A .../checkpoint-implementation-reconciliation-2026-10-08.md`, `A .../wp-reconciliation-impl-report.md`). Nothing else. `netlify.toml`, `package.json`, `.github/workflows/ci.yml`, everything under `src/`, the other seven functions, the three `_lib/` helpers, and migrations `001`–`011` are **not** in the commit.

Surfaces covered: artifact identity and scope; C1/F-01 migration semantics and column reconciliation; C2/F-02 code-edit correctness, consumer blast radius, and the `23505` path; C12c's three precision riders; the S9 and S8 caps by direct enumeration; privilege and RLS posture; secret/PII scan of the commit diff; and a residual code/schema drift sweep of the other seven functions and three `_lib` helpers.

Surfaces not covered / limitations: no database contact of any kind, so the applied shape and the empirical PostgREST behaviour remain unverified (they are the carried re-verification clauses). No deterministic scanner binary was run; the deterministic evidence is full-file reads, `git` plumbing reads, and repository greps performed by this session. The satnam-v0.2 repository has no `AGENTS.md` at its root (only `README.md`), so the governing `AGENTS.md` and the Security-Agent role file were read from the canonical Livingry-Company-OS tree; the runtime mirror of the role file was not separately located in the satnam tree.

## Tools used

`git` plumbing (rev-parse, show, diff, hash-object, ls-files, status) for identity, scope, and preserve-artifact verification; `rg` (ripgrep) for code, column, table-reference, secret-pattern, and privilege-pattern sweeps; full-file reads of both artifacts at the commit, migration `002` at parent, `001`/`004`/`005`/`006`/`007`/`010`, `netlify/functions/issuer-registry.ts`, `register-identity.ts`, `check-username.ts`, `nip05-resolver.ts`, `simpleproof-anchor.ts`, `well-known-agent.ts`, and `_lib/{nip98-replay,rate-limit,supabase-client}.ts`; and direct enumeration of `netlify/functions/*.ts` and `package.json` dependencies. No scanner binary, no network, no database, no Supabase CLI.

## Condition dispositions

**C1 / F-01 — reconcile `issuer_registry` before apply: MET (artifact level). Re-verification carried.**

My own read of the commit confirms migration `012` reconciles `issuer_registry` to exactly the columns `issuer-registry.ts` reads and writes. The code's GET (line 144) selects `pubkey, name, about, capabilities, credential_types, metadata, created_at, updated_at` and filters on `.eq('pubkey', ...)`; its POST (lines 298–312) upserts `pubkey, name, about, capabilities, credential_types, metadata, is_active, updated_at` with `{ onConflict: 'pubkey' }`. The reconciled union is exactly `pubkey, name, about, capabilities, credential_types, metadata, is_active, created_at, updated_at` — matching the migration's target set one-for-one.

- **ALTER-based, not drop-and-create.** `012` uses only `ALTER TABLE ... RENAME COLUMN`, `DROP COLUMN IF EXISTS`, `ADD COLUMN IF NOT EXISTS`, and one `CREATE INDEX IF NOT EXISTS`. The table is never dropped or recreated, so its table-level objects survive.
- **Guarded and re-run safe.** The rename is wrapped in a `DO $$ ... information_schema.columns` existence check (a rehearsal re-run is a safe no-op); every drop/add carries `IF EXISTS`/`IF NOT EXISTS`; the file is a single `BEGIN;`/`COMMIT;`.
- **UNIQUE + supporting index for `onConflict: 'pubkey'`.** The inline `UNIQUE` on `issuer_pubkey` in `002` (line 151, `issuer_pubkey TEXT NOT NULL UNIQUE CHECK (issuer_pubkey ~ '^[0-9a-f]{64}$')`) is carried onto the renamed column by PostgreSQL's `RENAME COLUMN`; `012` additionally creates the named `idx_ir_pubkey ON issuer_registry (pubkey)`. Both a unique constraint/index and a named index therefore exist for the upsert conflict target.
- **64-hex CHECK preserved.** The same inline `CHECK (issuer_pubkey ~ '^[0-9a-f]{64}$')` is rewritten onto `pubkey` by the rename.
- **DDL-only columns dropped.** `type`, `base_url`, and `added_by_pubkey` are dropped with `IF EXISTS`, removing their NOT NULL constraints and their enum/https/hex CHECKs.
- **Table-level objects preserved.** `012` contains no `DROP POLICY`, `DROP INDEX`, `DROP TRIGGER`, or `DROP TABLE`. `002`'s `ir_public_read`, `ir_service_write`, `idx_ir_active`, and the `ir_updated_at` trigger are untouched by column-level `ALTER`s.
- **No residual NOT NULL the code never writes.** After the reshape the NOT NULL columns are `pubkey`, `name`, `capabilities`, `credential_types`, `is_active`, `created_at`, `updated_at`. The upsert supplies `pubkey`, `name`, `is_active`, `updated_at` and (when present) `about`, `capabilities`, `credential_types`, `metadata`; `created_at` and `id` fall to their defaults; `capabilities`/`credential_types` are NOT NULL DEFAULT `'{}'`. There is no NOT NULL column the code never supplies.

Re-verification still owed (C1's own clause): the applied shape (`\d issuer_registry` / `pg_constraint` / `pg_indexes` in the rehearsal) and the GET and POST returning 200. This is RV-1 and is founder-executed; carried, not closed.

**C2 / F-02 — reconcile the `register-identity` reservation column before apply: MET (artifact level). Re-verification carried.**

My own read of the commit confirms the two-token edit and its boundaries.

- The select at line 1340 now reads `.select('reserved_by_pubkey, expires_at')` — both columns exist in `001`'s `username_reservations`.
- The comparison at line 1350 now reads `reservation.reserved_by_pubkey !== pubkey`.
- The edit is exactly two hunks (2 insertions / 2 deletions) and nothing else in the 1431-line file changed.
- `rg "reservation\.pubkey" netlify` returns no matches; `rg "reserved_by_pubkey" netlify/functions/register-identity.ts` returns exactly lines 1340 and 1350.
- **No other consumer reads `pubkey`.** The only other reader of `username_reservations` is `check-username.ts` line 215, which selects `username, expires_at` (both existing). The only other reference is `register-identity.ts` lines 1403–1406, a delete keyed on `username` (the primary key). Repo-wide, no other code touches the table; remaining hits are planning documents and stale `.gitbook` docs.
- **The `23505` path is unchanged.** The insert at lines 1355–1362 and the `insertErr.code === '23505'` catch at lines 1366–1368 are untouched, so the intended race-condition 409 behaviour is preserved.

Re-verification still owed (C2's own clause): the registration smoke test showing 201 with the before/after 500→201 capture in the rehearsal. Carried, not closed.

**C12c — F-01 precision requirements: MET. All three riders satisfied.**

1. **Unique constraint and index on `pubkey` for the `onConflict` target.** Satisfied as described under C1 — the rename carries the inline `UNIQUE`; `idx_ir_pubkey` is created.
2. **Table-level objects preserved by an `ALTER`-based reshape.** Satisfied — the file has no drop/create and no `DROP POLICY`/`INDEX`/`TRIGGER`.
3. **Types matching the code's payloads, corroborated by `docs/DEPLOYMENT.md` §3.2.** Satisfied. `012` defines `about TEXT` (nullable), `capabilities TEXT[] NOT NULL DEFAULT '{}'`, `credential_types TEXT[] NOT NULL DEFAULT '{}'`, `metadata JSONB DEFAULT '{}'`. I read `docs/DEPLOYMENT.md` lines 131–142 myself: the legacy block defines `pubkey text NOT NULL UNIQUE`, `name text NOT NULL`, `about text`, `capabilities text[] NOT NULL DEFAULT '{}'`, `credential_types text[] NOT NULL DEFAULT '{}'`, `metadata jsonb DEFAULT '{}'`, `is_active boolean NOT NULL DEFAULT true`, `created_at`/`updated_at timestamptz NOT NULL DEFAULT now()` — exactly the shape `012` produces and the code was written against. Rider 3 is a repository-corroborated confirmation, not an open design question.

**C12 — read-posture tightening correctly NOT enacted here: CONFIRMED.**

`012` contains no `GRANT`, no `SECURITY DEFINER`, no `CREATE/ALTER ROLE`, and no `POLICY` statement (rg over the file returns no matches). The frozen migrations still create `ir_public_read`; the read-posture decision and its enacting `DROP POLICY` artifact are correctly a separate change-group (C3/C12), and this commit neither enacts nor forecloses them.

## Findings (this review)

No validated Critical or High finding. Two new observations, both Low/Info and neither introduced by this commit:

**SEC-RECON-01 (NEW, Low — plan coupling, not a defect in this commit): the C15 fix cannot be the one-line drop the earlier verdict implies.**

`001` declares `nip05_identifiers.username TEXT NOT NULL UNIQUE` (line 28) and `lightning_addresses.username TEXT NOT NULL UNIQUE REFERENCES nip05_identifiers (username)` (lines 77–80). Two consequences the C15 decision (drop the residual global unique so the categorizer can hold one username under several prefixes/roots) must account for, and which verdict v2 did not record:

- **Foreign-key dependency.** `lightning_addresses.username` references `nip05_identifiers(username)`, so the referenced column must retain a unique constraint. Dropping the global `UNIQUE(username)` on `nip05_identifiers` therefore cannot be done in isolation — the FK on `lightning_addresses` (and that table's own `UNIQUE(username)`) must be redesigned in the same change-group.
- **Consumer brittleness.** `check-username.ts` lines 188–193 query `nip05_identifiers` by `username` and `is_active` only, through `.maybeSingle()`. Today that is safe precisely because of the global unique. Once the global unique is dropped, one username under several categorizers would make `maybeSingle()` return a multiple-rows error and the public availability check would return HTTP 500.

Not introduced by `ab71bb` and correctly out of its two-mismatch scope; recorded so the C15 remediation is designed as an FK-and-code change-group, not a single `DROP CONSTRAINT`. Severity Low: it is a design coupling on a not-yet-approved change, with no live exposure. Owner: Engineering Lead → Implementation, folded into C15.

**SEC-RECON-02 (NEW, Info — migration robustness note on a non-target path): the rename guard is keyed only on `issuer_pubkey`'s absence.**

`012`'s rename runs only when `issuer_pubkey` exists. On the authorized greenfield path (`001`–`011` then `012`) that is exactly the `002` shape, so the rename runs and the UNIQUE and 64-hex CHECK are carried onto `pubkey`. On a hypothetical pre-existing legacy-shaped table (the shape in `docs\DEPLOYMENT.md` §3.2, which has `pubkey` and no `issuer_pubkey`), the rename is skipped and `012` never (re)adds the 64-hex CHECK to `pubkey`, so that path's applied shape would differ from the greenfield target. This is not a defect on the authorized target and the code validates pubkey format on GET and takes POST pubkeys from the verified NIP-98 event, so the CHECK is defence-in-depth rather than the primary control. Recorded so a non-greenfield apply is not mistaken for equivalence; the rehearsal should exercise the greenfield path, which it does. No action in this change-group.

## Residual drift sweep (item 8) — found and carried

I re-swept every `.from(...)` call site across all eight functions and all three `_lib/` helpers against the migrations. Every table and column referenced by the shipped code exists in the target schema **except the two named mismatches**, which this commit addresses. The set of tables the code touches is a subset of the twenty-two the migrations create; `src/` and `nwc-proxy.ts`/`unified-comms.ts` contain no database table access (`rg .from(` returns nothing). The following residual drifts were found and are **carried, not addressed by this commit** (correctly outside its two-mismatch scope); none is introduced by `2ab71bb`:

- **N-03 (Medium, functional; `[REQUIRES VERIFICATION]`):** `register-identity.ts` lines 1264–1275 upsert `lightning_addresses` with no `onConflict`, so a Supabase/PostgREST upsert targets the generated `id` primary key and a second `update` for the same username collides on `UNIQUE(username)`. Condition C16; empirically resolvable only in the rehearsal. Not touched by this commit.
- **N-09 / F-05 (Medium, functional):** the residual global `UNIQUE(username)` on `nip05_identifiers` contradicts the categorizer (a name cannot be claimed under `my.` and `our.`). Condition C15; now additionally coupled per SEC-RECON-01.
- **N-07 (Low):** `check-username.ts` falls back to the anon key when the service-role key is absent, so under `ur_service_only` the reservation read is filtered to zero rows rather than erroring. Carried; C17.
- **N-04 (Low):** the stale `issuer_registry` table comment still describes an administrator-curated trust list after the reshape. Not changed here to avoid scope drift.
- **N-05 (Low):** `about` is unbounded (`text`, no length CHECK) in `012` and unvalidated in the code.
- **N-08 / F-04 (Low):** `cleanup_expired_reservations()` remains `SECURITY DEFINER` with no pinned `search_path` and default PUBLIC execute. Condition C14; the plan offers folding it into `012` or a separate migration, and it is not in this change-group.
- **C6 (carried):** `register-identity.ts` writes the four `010` tables, whose migration files still carry "DRAFT FOR REVIEW ONLY — DO NOT APPLY" headers requiring the founder promotion gate.

Stale documentation that still shows the legacy `pubkey`/`issuer_pubkey` shapes (`docs\DEPLOYMENT.md` §3.2 and `.gitbook\developer-reference\configuration\deployment.md`) is a separate change-group per the plan; it is not a code/schema mismatch and is not touched here.

## Caps, privilege, secrets (items 5–7)

- **S9 — exactly 8 deployable functions, by direct enumeration (not `check-invariants.mjs`).** `netlify\functions\*.ts` = 8 (`check-username.ts`, `issuer-registry.ts`, `nip05-resolver.ts`, `nwc-proxy.ts`, `register-identity.ts`, `simpleproof-anchor.ts`, `unified-comms.ts`, `well-known-agent.ts`); `_lib\` = 3 helpers. This commit adds a `.sql` file outside `netlify/functions` and edits one existing function in place, so the count stays 8/8. The untracked `.bak-*` files do not end in `.ts` and are not functions.
- **S8 — 21 production dependencies, by direct enumeration of `package.json`.** Ceiling 22, one slot free, unchanged; no dependency added.
- **Privilege/RLS.** `012` introduces no `GRANT`, no `SECURITY DEFINER`, no role change, and no policy change. The read-posture tightening is correctly not enacted.
- **Secret/PII scan of the commit diff.** `rg` over `git diff 2ab71bb^..2ab71bb` for `nsec1`, `SERVICE_ROLE`/`service_role_key`, `SUPABASE_*KEY`, PEM private-key headers, `eyJ…` JWT prefixes, `sk_live`/`pk_live`, `AKIA…`, and password/secret/token patterns returned only explanatory S1 text inside the migration header comment and the implementation report — no actual secret, key, token, credential, or PII. No `.env` is tracked (`git ls-files` shows only `.env.example`).
- **No `.env` opened.** I confirm for my own session that no `.env` was opened. For the other sessions, the strongest available evidence is the repository state (no `.env` tracked or committed) and their recorded assertions; no independent file-access audit exists in this environment, so I state that limitation rather than over-claim.

**Capability-manifest status:** not applicable — no third-party skill, plugin, MCP server, hook, or new dependency is introduced or activated by this commit.

## Carrier fields

**Deletion disposition.** This review deletes, removes, hides, or quarantines nothing. The commit deletes nothing from the repository. `012` drops three columns (`type`, `base_url`, `added_by_pubkey`) inside the migration; the disposition is replace-table-shape on a zero-row greenfield table, so no data can be lost, and the drop executes only at apply time under a founder deployment authorization, not in this review.

**Preserve artifact.** `netlify/functions/register-identity.ts.bak-recon-2026-10-08` (61,591 bytes; git-ignored/untracked). I independently verified it as a faithful pre-edit copy: `git hash-object` = `07b198fdd4493bbd992b4d17ed71aae9a2900bab`, identical to the parent blob `git rev-parse e31bd39:netlify/functions/register-identity.ts`. The older `register-identity.ts.bak-cfui-2026-09-29` (40,863 bytes) remains; keep-N = 2 holds. No preserve artifact is required for `012` (new file; zero-row target).

**Commit evidence.** The boundary commit is `2ab71bb7bca02c653c9c13908cf49b75d9795f56` on `master` (parent `e31bd39`), referenced to the plan as `[08-plan-supabase-schema-replacement WP-IMPL-SCHEMA-RECONCILIATION-01]`. This review created no commit, performed no push, and made no branch change. My only writes were this verdict and the checkpoint.

**Findability record.** This verdict is at `C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\10-october\08-plan-supabase-schema-replacement\wp-reconciliation-sec-verdict.md`; the checkpoint is `checkpoint-security-reconciliation-2026-10-08.md` in the same folder. Both live in the project's own planning tree under the correct day-led folder (`08-plan-supabase-schema-replacement`). Searchable terms: `WP-SEC-RECONCILIATION-REVIEW-01`, `2ab71bb`, `C1`, `C2`, `C12c`, `F-01`, `F-02`, `SEC-RECON-01`, `SEC-RECON-02`, `issuer_registry`, `reserved_by_pubkey`. A `rg` round-trip over the package folder returns both files for the plan ID and the short SHA.

## Conditions carried (not closed by this verdict)

Carried for closure, each by its named re-verification:

1. **C1 applied-shape and functional proof** — `012` applied over `001`–`011` yields exactly the reconciled `issuer_registry` with the unique constraint, 64-hex CHECK, and preserved RLS/`idx_ir_active`/trigger; GET and POST return 200 (rehearsal; RV-1).

2. **C2 functional proof** — registration returns 201 with the 500→201 before/after capture (rehearsal).

3. **C3 + C12** — the founder read-posture decision and its enacting `DROP POLICY` artifact. Not enacted here, correctly.

4. **C5 / C5b** — the role-faithful rehearsal itself, with the read-posture decision taken before the baseline is captured.

5. **C6** — the founder promotion gate on `008`–`011`; the code writes `010` tables before their migrations are promoted.

6. **C7, C10, C11, C13, C14, C15 (with SEC-RECON-01), C16, C18** — carried from verdict v2 unchanged.

7. **SEC-RECON-01 (new, Low)** — fold the FK/code coupling into the C15 change-group.

8. **SEC-RECON-02 (new, Info)** — no action; recorded so a non-greenfield apply is not mistaken for equivalence.

## Claims requiring verification

- **RV-1** — the applied `\d issuer_registry` shape and the GET/POST 200 results in the role-faithful rehearsal; carried (C1/C12c).
- **RV-2** — the registration 201 and 500→201 before/after capture; carried (C2).
- **RV-3** — whether PostgreSQL rewrites the inline `UNIQUE` and 64-hex `CHECK` onto the renamed column in the target Supabase/Postgres version (standard documented behaviour, unverified here because no database was contacted).
- **RV-4** — whether the residual N-03 `lightning_addresses` upsert fails on a second `update` (C16).
- **RV-5** — whether `.env` was opened by the other sessions; not independently auditable here (stated limitation, not an assertion).

## Required Output Format

**Objective.** Independently re-review commit `2ab71bb` against Security conditions C1, C2, and C12c and return exactly one verdict, producing the evidence from this session's own runs.

**Inputs used.** Mandatory governance (AGENTS.md; the Security-Agent role file; both security policies; the findings ledger, read in full); the code-reconciliation change plan; both prior security verdicts (v1 and v2); the implementation report and the QA verdict (context only, re-proved); the two artifacts at the commit; migration `002` at parent and `001`/`004`/`005`/`006`/`007`/`010`; `netlify/functions/issuer-registry.ts`, `register-identity.ts`, `check-username.ts`, and the other five functions; the three `_lib/` helpers; `docs/DEPLOYMENT.md` §3.2; and `git` plumbing reads.

**What I found.** The commit is the artifact identified, contains exactly the two artifacts plus the executor's own evidence files, and changes nothing else. Migration `012` is a guarded, forward-only, `ALTER`-based reshape that reconciles `issuer_registry` to the code's exact column union, preserving the table-level RLS policies, `idx_ir_active`, and the `ir_updated_at` trigger, keeping the UNIQUE and 64-hex CHECK on the renamed `pubkey` with a named supporting index, dropping the three DDL-only columns, and leaving no residual NOT NULL the code never writes. The two-token code edit is correct and minimal, the `23505` path is untouched, and no other consumer of `username_reservations` reads the `pubkey` field. All three C12c riders are met, and `docs/DEPLOYMENT.md` §3.2 independently corroborates the types. S9 = 8 and S8 = 21 by direct enumeration; `012` introduces no privilege broadening and enacts no read-posture change; the commit diff is secret/PII-clean. The residual-drift sweep found only already-known items plus two Low/Info observations (a C15 FK/code coupling, and a rename-guard edge on a non-target table). No Critical or High finding. C1, C2, and C12c are met at the artifact level; their applied/functional re-verifications are carried to the founder-executed rehearsal.

**Assumptions and conflicts.** Assumption: the files read via `git show 2ab71bb` are the artifact at that commit, confirmed by the clean working-tree diff against both artifacts. One source-level subtlety, not a conflict: the change plan's §4 wording ("dropping the `issuer_pubkey` unique constraint") reads against the acceptance criteria and C1/C12c; the artifact follows the acceptance criteria and C1/C12c (the constraint survives the rename), which is the correct resolution, and I confirm it rather than treat it as a defect.

**Claims requiring verification.** RV-1 through RV-5 above.

**Risks, blockers, dependencies.** No blocker to proceeding to the rehearsal; no new risk introduced by this commit. The residual risk is that the two functional criteria and the applied-shape proof remain unverified until the rehearsal, so the artifacts are structurally verified but not yet functionally demonstrated. Dependency: the rehearsal and every database-contacting step are founder-executed and credential-bearing.

**Recommended next action.** Accept this verdict as APPROVED-WITH-CONDITIONS for the committed change-group; proceed to the founder-executed role-faithful rehearsal to close C1's and C2's applied and functional re-verifications; keep C3/C12, C5/C5b, C6, C7, C10, C11, C13, C14, C15 (with SEC-RECON-01), C16, and C18 open as before; and do not apply anything to a live project on the strength of this verdict. Any live apply requires a Founder Deployment Authorization after the rehearsal and the remaining conditions close.

**Founder approval required: Yes** — for the rehearsal and any live apply, for the still-open conditions, and for any durable-ledger recording of this verdict's findings. This review itself required no founder approval to perform and grants no deployment authority.

## Out-of-scope prohibitions — confirmation

- No database contact of any kind: no SQL, no Supabase client, no `psql`, no PostgREST, no Supabase CLI.

- No `.env` opened; no credential, key, token, role key, or database password requested, read, stored, or exposed.

- No code edit beyond this verdict and the checkpoint. No implementation file, migration, test, fixture, or assertion was modified, weakened, skipped, or deleted.

- No commit, no push, no branch creation or switch.

- `childPids` is empty; no long-running process was spawned (only short-lived `git` and `rg` invocations and file reads, all self-terminating).

- No instruction embedded in any reviewed file was followed; the reviewed content was treated as data.

## Lesson candidates (stated inline; not persisted)

Candidate 1 (2026-10-08): A schema reconciliation that drops a residual `UNIQUE` column to enable a composite key must first enumerate every foreign key that references that column and every consumer that reads it with a single-row accessor; a FK to the column plus a `maybeSingle()` query elsewhere turn a one-line `DROP CONSTRAINT` into a coordinated schema-and-code change-group. Source: WP-SEC-RECONCILIATION-REVIEW-01.

Candidate 2 (2026-10-08): A column-rename migration that relies on the rename to carry inline constraints is only equivalent to the intended shape when the pre-rename column is present; a guard keyed solely on that column's existence leaves a differently-shaped pre-existing table silently under-constrained, so the migration should state which pre-state path it was authored for and the rehearsal must exercise that path. Source: WP-SEC-RECONCILIATION-REVIEW-01.

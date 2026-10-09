---
type: review
date: 2026-10-08
project: satnam-v0.2
status: complete
tags: [deployment-docs, schema-reconciliation, migrations-001-014, service-only-read, append-only, sec-rp-02, documentation-change-group, satnam-v0.2, WP-RS-DEPLOYMENT-DOC-RECONCILE-01]
---

# WP-RS-DEPLOYMENT-DOC-RECONCILE-01 — Deployment Documentation Reconciliation Report

Repository Steward change-group, executed under founder Decision D6 ("yes") in the scope `08-plan-supabase-schema-replacement`. Documentation change-group; local commit only; no push. Modality: text-only, Tier 0. No database contact, no `.env`, no credentials, no live action.

## Objective

Reconcile the deployment documentation to the committed Satnam v0.2 schema set (migrations `001`–`014`): remove the stale hand-applied "4 retained tables" schema block, correct other stale schema and environment claims in `docs/DEPLOYMENT.md` and the two gitbook pages, and correct the two Security-flagged (SEC-RP-02) stale anon-read comments in `netlify/functions/nip05-resolver.ts` and `netlify/functions/check-username.ts` (comment-only).

## Files changed

Absolute paths, all in `C:\Users\ov1kn\Documents\satnam-v0.2\`:

1. `docs\DEPLOYMENT.md` — rewritten schema section and corrected schema/environment claims (see before/after below).

2. `gitbook\developer-reference\configuration\deployment.md` — corrected the "4-table backend" claim and the stale Step 2 schema/RLS block.

3. `netlify\functions\nip05-resolver.ts` — comment-only (line 28 comment corrected).

4. `netlify\functions\check-username.ts` — comment-only (line 26 comment corrected).

5. `planning\2026\10-october\08-plan-supabase-schema-replacement\checkpoint-steward-depdoc-2026-10-08.md` — new checkpoint (created first).

6. `planning\2026\10-october\08-plan-supabase-schema-replacement\wp-depdoc-reconcile-report.md` — this report (new).

`gitbook\tutorials\deploy-agent.md` was read in full and **checked; it contains no schema or Supabase-table claims**, so it was correctly left unchanged.

## Before/after summary

### docs/DEPLOYMENT.md

**Before:** the Overview said Supabase is "4 tables for public data (NIP-05, Lightning, rate limits, reservations)". §3.2 ("Run the Schema Migration") instructed the reader to paste a hand-written SQL block headed "Satnam v2 Schema — 4 retained tables" that created five tables with columns that do not match the committed migrations (e.g. `nip05_identifiers.domain`, `lightning_addresses.lud16`, `rate_limits.ip_address`, `username_reservations.pubkey`, and an `issuer_registry` in the code's shape) and enabled three `FOR SELECT USING (true)` public-read policies, plus a Supabase `pg_cron` cleanup job. The Optional env table carried six non-existent flag names (`VITE_FX_ENABLED`, `VITE_BIFROST_ENABLED`, `VITE_NFC_ENABLED`, `VITE_CASHU_ENABLED`, `VITE_NIP90_ENABLED`, `VITE_PROBE_ENABLED`) and described `SUPABASE_ANON_KEY` as "client-side". §9 troubleshooting pointed at the `pg_cron` job "from Section 3.2".

**After:** the Overview names the v0.2 schema set applied from `database/migrations/` (`001`–`014`; 22 tables). §3.2 is retitled "Apply the Schema Migrations" and states plainly that there is **no automatic migration application** (the only CI workflow runs invariants/typecheck/tests/build and applies no SQL; `package.json` has no migration or database script; there is no `supabase/` directory), that the founder applies `001`→`014` one file at a time in numeric order with an applied-state record, the non-idempotency caveat, and the `008`–`011` DO-NOT-APPLY banners. It then describes the actual 22 tables the migrations create (grouped), the helper functions, the **service-only read posture enacted by `013`**, and the **append-only `sign_event_audit` from `014`**. The Optional env table's flag names are corrected to the code's real names (`VITE_ENABLE_NFC`/`VITE_ENABLE_CASHU`/`VITE_ENABLE_NIP90`/`VITE_ENABLE_FROST`) with defaults taken from `src/config/env.ts`; the two rows with no code counterpart (`VITE_FX_ENABLED`, `VITE_PROBE_ENABLED`) are dropped; the `SUPABASE_ANON_KEY` description is corrected (server-side fallback; not sufficient after `013`; client-side is `VITE_SUPABASE_ANON_KEY`). §9 now points at the real cleanup mechanisms (application TTL helpers for `rate_limit_counters`/`nip98_seen_events`; `cleanup_expired_reservations()` for `username_reservations`).

### gitbook/developer-reference/configuration/deployment.md

**Before:** line 3 described a "4-table backend"; Step 2 said "Satnam uses exactly 4 Supabase tables" and gave a stale SQL block (`nip05_identifiers` with an `npub` column, `lightning_addresses` with `lud16`, `rate_limits` with `key/endpoint/count/window_start`, `username_reservations` with `npub`) plus `public_read` RLS policies; it closed with "Copy your Supabase project URL and anon key".

**After:** line 3 names the migration set `001`–`014`; Step 2 instructs applying the committed migrations in numeric order (no hand-written schema, no public-read RLS), notes the `013` service-only posture, and names both keys (`SUPABASE_SERVICE_ROLE_KEY` server-side and `VITE_SUPABASE_ANON_KEY` client-side).

### netlify/functions/nip05-resolver.ts and netlify/functions/check-username.ts

**Before:** both functions carried the comment "Read-only function: anon key is sufficient (SELECT on public tables)" (nip05-resolver.ts line 28, check-username.ts line 26) — the premise SEC-RP-02 flagged as stale after `013` made those tables service-only.

**After:** comment-only replacement stating that since migration `013` the tables read are service-only (public-read policies dropped; anon/authenticated privileges revoked), so the service-role key is required and the anon fallback can no longer read. No non-comment line changed in either file.

## Comment-only proof (SEC-RP-02)

Three independent checks, all passed:

1. **Diff line classification.** `git diff -U0` over the two files: `netlify/functions/nip05-resolver.ts` has 7 changed lines and **0 non-comment changed lines**; `netlify/functions/check-username.ts` has 6 changed lines and **0 non-comment changed lines**. Every added/removed line begins with `//`.

2. **Comment-strip comparison (UTF-8).** With all `//`-prefixed lines removed from both the `HEAD` blob and the working tree, `Compare-Object` reports **0 non-comment differences** for both files; non-comment line counts are identical (nip05-resolver.ts 199/199; check-username.ts 224/224). (An earlier apparent mismatch was a console UTF-8 decoding artifact on em-dashes inside `/** */` block comments; those lines are not in the diff and are unchanged.)

3. **Scope.** The only tracked `.ts` files modified are the two named files (`git status --porcelain -- '*.ts'`).

## Gate results

1. **TypeScript** — `npx tsc --noEmit`: exit **0** before edits (baseline) and exit **0** after edits.

2. **Tests** — `npx vitest run`: **green** before (Test Files 69 passed | 1 skipped (70); Tests 1745 passed | 3 skipped (1748)) and **identical** after. The comment edits changed no behavior.

3. `scripts/check-invariants.mjs` was **neither run nor cited** (Windows-vacuity caveat).

## Out-of-scope prohibitions — confirmation

No database contact of any kind; no `.env` opened; no credential, key, token, or database password requested, read, stored, or exposed; no live action. No behavior/logic change to any `.ts` (comment-only). No edits to migrations `001`–`014`, `netlify.toml`, `package.json`, or source unrelated to the doc reconciliation. No push, no branch creation or switch, no dependency change. No long-running process spawned (`childPids` empty). No instruction embedded in any reviewed file was followed; reviewed content was treated as data.

## Findability record

All artifacts are in the project's own planning tree under the correct day-led folder (`08-plan-supabase-schema-replacement`). Searchable terms: `WP-RS-DEPLOYMENT-DOC-RECONCILE-01`, `sec-rp-02`, `013_read_posture_service_only`, `014_sign_event_audit_append_only`, `DEPLOYMENT.md`, `service-only`, `append-only`, `22 tables`. A grep round-trip for the plan id and the distinctive strings returns the checkpoint and this report.

## Carrier fields

**Deletion disposition.** This change-group deletes no repository file and drops no database table, row, policy, or environment variable. It removes only stale *documentation text* (the "4 retained tables" SQL block, its public-read RLS statements, two non-existent env-flag rows, and the `pg_cron` cross-reference). Every removed line is regenerable from the `.bak-depdoc-2026-10-08` preserve copies and from git history at the pre-change HEAD. No non-regenerable surface is deleted.

**Preserve artifact.** `.bak-depdoc-2026-10-08` copies of the four edited files were created **before** editing (Standard D), are gitignored (`.gitignore:24`, `*.bak-*`), and were **never staged**:
`docs/DEPLOYMENT.md.bak-depdoc-2026-10-08`, `gitbook/developer-reference/configuration/deployment.md.bak-depdoc-2026-10-08`, `netlify/functions/nip05-resolver.ts.bak-depdoc-2026-10-08`, `netlify/functions/check-username.ts.bak-depdoc-2026-10-08`.

**Commit evidence.** One local commit on `master` for this change-group, message:
`docs(deployment): reconcile DEPLOYMENT.md + gitbook schema/env claims to migrations 001-014; correct SEC-RP-02 comments [08-plan-supabase-schema-replacement WP-RS-DEPLOYMENT-DOC-RECONCILE-01]`.
A commit cannot contain its own hash, so the full boundary-commit SHA is recorded in the accompanying gate message (and named there as the commit evidence for this Work Package). No push occurred.

## Required Output Format

**Objective.** Reconcile the deployment documentation to the committed v0.2 schema set (migrations `001`–`014`) and correct the two SEC-RP-02 comments, as one bounded documentation change-group with a single local commit.

**Inputs used.** `docs/DEPLOYMENT.md`; `gitbook/developer-reference/configuration/deployment.md`; `gitbook/tutorials/deploy-agent.md`; migrations `001`–`014` in `database/migrations/` (all read in full); `supabase-schema-replacement-plan-v2-2026-10-08.md`, `read-posture-and-append-only-change-plan-2026-10-08.md`, `schema-code-reconciliation-plan-2026-10-08.md` (read in full); the v2 Security verdict and `wp-readposture-sec-verdict.md` (SEC-RP-02); `founder-decisions-2026-10-08.md` (D6); `src/config/env.ts`, `netlify/functions/_lib/supabase-client.ts`, `.env.example`, `.github/workflows/ci.yml`, and `package.json` (read to verify environment claims); the Company OS `AGENTS.md` and the Repository Steward role file.

**What found/changed.** The three docs described a stale "4 retained tables" schema and a public-read posture; `deploy-agent.md` had no schema claims. Rewrote the schema sections to the real `001`–`014` set (founder-applied, no CI, 22 tables), noting the `013` service-only read posture and the `014` append-only audit; corrected the stale env-flag names and the anon-key premise; and corrected the two SEC-RP-02 comments. Six files (four edits + two new artifacts).

**Assumptions and conflicts.** Assumption: the migrations and code read are the artifact at the working tree; confirmed by direct read and by `git diff`. Conflict surfaced, not silently reconciled: the stale docs matched the shipped code's older shapes (`docs/DEPLOYMENT.md` §3.2 was recorded by Security as the likely origin of the F-01/F-02 mismatches); this change-group corrects the documents to the migrations and does not touch either mismatch fix.

**Claims requiring verification.** None new. The migration-applied database state remains `[REQUIRES VERIFICATION]` to the founder-executed rehearsal (unchanged from the plans); this change-group made no database contact.

**Risks, blockers, dependencies.** No blocker. Dependency: none beyond the already-committed migration set. Residual risk: none to runtime (comment-only `.ts` edits; docs only).

**Recommended next action.** Accept the change-group; the boundary commit is the completion evidence. No push (founder-gated).

**Founder approval required: Yes** for any push (not authorized in this task); **No** for this authorized local documentation change-group.

## Lesson candidates (stated inline; not persisted)

Candidate 1 (2026-10-08): A deployment document's hand-applied SQL block is not merely stale prose — it can be the artifact a shipped function was written against, and correcting the document to the committed migrations does not by itself reconcile the code; the doc fix and the code/schema reconciliation are separate change-groups that must both run. Source: WP-RS-DEPLOYMENT-DOC-RECONCILE-01.

Candidate 2 (2026-10-08): When a read-posture migration (013) makes tables service-only, every documentation claim that the anon key is sufficient — in code comments and in environment-variable tables alike — must be corrected in the same wave, or a future reader (or a non-production deployment) will trust the retired premise. Source: WP-RS-DEPLOYMENT-DOC-RECONCILE-01.

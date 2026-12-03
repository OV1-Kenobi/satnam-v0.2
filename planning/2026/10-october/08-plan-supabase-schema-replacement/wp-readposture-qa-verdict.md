---
type: review
date: 2026-10-08
project: satnam-v0.2
status: complete
tags: [qa-verdict, acceptance-verification, read-posture, service-only, rls-policy-drop, append-only, sign-event-audit, migration-013, migration-014, satnam-v0.2, WP-QA-READPOSTURE-01]
---

# QA Verdict — WP-QA-READPOSTURE-01

Independent Test & QA acceptance verification of commit `0f65ee8ffc77cffed5d599795d296f6632f5310b` (short `0f65ee8`) on `master` in `C:\Users\ov1kn\Documents\satnam-v0.2`, against the approved read-posture + append-only change plan (`WP-EL-READPOSTURE-01`) and the Security plan verdict (`WP-SEC-READPOSTURE-PLAN-REVIEW-01`, conditions `C-RP-1`–`C-RP-6` and `C3`/`C10`/`C12`).

Everything below was executed by me against the artifact in this session. The Implementation Agent's report was read as context only; no claim in it was trusted, and each was re-derived from the artifact, the corpus, or my own runs.

## Verdict

**PASS-WITH-CONDITIONS — for the artifact (static) scope; the applied/functional criteria are CARRIED, not closed.**

Every artifact-level criterion I could execute against the commit passes, with the evidence below. The applied-shape and functional criteria (anon read denied; `UPDATE`/`DELETE`/`TRUNCATE` raising; `pg_policies`/`pg_trigger` catalogue shape) require database contact, which this package forbids, and are therefore `Unverifiable` here and carried to the founder-executed role-faithful rehearsal. One authorization-record condition is carried: the written founder confirmation of the two sub-items the plan and Security surfaced (the `nip05_public_read` rider; the `C-RP-5` `REVOKE`) is not present on disk — the only written record labels them "pending the founder's confirmation", although the implemented shape matches the plan's default, the Security recommendation, and this package's brief.

This verdict is not deployment authority and not risk acceptance. No database was contacted; no `.env` was opened; no credential was handled; no file was edited except my own checkpoint and this verdict; no commit and no push were made.

## 1. Artifact identity verified

Commit `0f65ee8ffc77cffed5d599795d296f6632f5310b` resolves on `master`, and `HEAD` equals it (`git rev-parse --verify 0f65ee8` → `0f65ee8ffc77cffed5d599795d296f6632f5310b`; `git rev-parse HEAD` → same). Its parent is `2ab71bb7bca02c653c9c13908cf49b75d9795f56` (short `2ab71bb`), the reconciliation boundary commit. `git log --oneline -3` returns `0f65ee8`, `2ab71bb`, `e31bd39` — so the handoff's artifact identity matches what I tested.

I confirmed the two files on disk are byte-identical to the committed blobs at the commit, not merely present: `git hash-object` of the working-tree files equals `git rev-parse 0f65ee8:<path>` — `013_read_posture_service_only.sql` → `18ceb3114d15636ac0f909199bbb6d43e59429a0` (both), `014_sign_event_audit_append_only.sql` → `e33dae433b6e0365f3dd822f912d9450aab86e66` (both). So the content I verified is the content at the commit.

## 2. Scope of the change-group — contract-satisfying

`git diff 0f65ee8^..0f65ee8 --name-status` returns exactly four additions and nothing else:

1. `A database/migrations/013_read_posture_service_only.sql`

2. `A database/migrations/014_sign_event_audit_append_only.sql`

3. `A planning/2026/10-october/08-plan-supabase-schema-replacement/checkpoint-implementation-readposture-2026-10-08.md`

4. `A planning/2026/10-october/08-plan-supabase-schema-replacement/wp-readposture-impl-report.md`

`git show --stat 0f65ee8` matches (59 + 77 + 26 + 154 = 316 insertions). There is no other migration, no `netlify.toml`, no `package.json`, no `src/` and no `.github/` change. This is the two migrations plus the executor's evidence files, exactly as the brief scopes it. `git ls-files database/migrations` shows `001`–`014` (twelve prior files untouched, no collision).

One observation outside the commit, recorded not hidden: the working tree carries `M planning/.../checkpoint-implementation-readposture-2026-10-08.md` (modified after the commit) and untracked planning files. No tracked non-planning file is modified. This does not affect the artifact at `0f65ee8`.

## 3. Per-criterion verdicts

**AC-1 (plan §13.1) — migration numbering and file identity — Pass.** Exactly two new files with the exact plan §9 names exist, and no existing file was modified in the commit. Evidence: the name-status listing in §2 above; `git ls-files database/migrations` shows no `013`/`014` collision.

**AC-2 (plan §13.2) — `013` drops the eight named public-read policies — Pass at artifact level, `Unverifiable` at applied level.** The file contains exactly eight `DROP POLICY IF EXISTS` statements (`rg -c "DROP POLICY IF EXISTS"` = 8) naming exactly the eight policies: `nip05_public_read` ON `nip05_identifiers`; `la_public_read` ON `lightning_addresses`; `groups_public_read` ON `groups`; `gm_public_read` ON `group_members`; `ap_public_read` ON `agent_profiles`; `ir_public_read` ON `issuer_registry`; `nfc_issuer_public_read` ON `nfc_issuer`; `nfc_cards_public_read` ON `nfc_cards`. The four `003`-era public-read policies (`group_nip05_public_read`, `group_ln_public_read`, `agent_nip05_public_read`, `agent_ln_public_read`) are absent from the file (`rg` returned zero matches) — correct, because `004` drops their four tables `CASCADE` (`004` lines 82–85), so naming them would error. The applied proof (`pg_policies` returns zero rows) is rehearsal-only and carried.

**AC-3 (plan §13.3, C-RP-3) — `013` leaves the service posture intact — Pass at artifact level, `Unverifiable` at applied level.** `013` touches no RLS enablement, no service policy, no constraint and no index: `rg` over the file returns zero matches for `ALTER TABLE`, `ENABLE ROW LEVEL`, `CREATE POLICY`, `GRANT`, `CONSTRAINT`, `INDEX`, `DROP TABLE`. I independently confirmed the `C-RP-3` count correction: `001`+`002`+`003`+`008`+`009`+`010`+`011` create 24 service-write/service-only policies (4 + 7 + 4 + 3 + 1 + 4 + 1), four of which die with the `003` tables `004` drops, so **20 survive** — and the `013` header (line 17) records "20 survive the full apply". The catalogue-difference proof is rehearsal-only and carried.

**AC-4 (plan §13.4) — anon read denied by RLS — `Unverifiable` here; carried.** This requires SQL against a live database (`set role anon; select count(*) …`), which this package forbids. Not marked pass. Evidence that would resolve it: the rehearsal's `set role anon` counts per table, with `service_role` counts greater than zero against test rows.

**AC-5 (plan §13.5) — `014` trigger present with the right timing — Pass at artifact level, `Unverifiable` at applied level.** The file defines `CREATE TRIGGER sea_append_only BEFORE UPDATE OR DELETE ON sign_event_audit FOR EACH ROW EXECUTE FUNCTION sign_event_audit_append_only();` (lines 62–65) and `CREATE TRIGGER sea_no_truncate BEFORE TRUNCATE ON sign_event_audit FOR EACH STATEMENT EXECUTE FUNCTION sign_event_audit_append_only();` (lines 72–75). The `pg_trigger`/`tgtype` proof is rehearsal-only and carried.

**AC-6 (plan §13.6) — UPDATE and DELETE raise; INSERT works — `Unverifiable` here; carried.** The function raises `USING ERRCODE = 'restrict_violation'` (SQLSTATE `23001`) and is `BEFORE … FOR EACH ROW`, so `INSERT` is untouched; but the runtime proof needs a database. Not marked pass. Evidence that would resolve it: the rehearsal's INSERT-succeeds plus UPDATE/DELETE/TRUNCATE-raise exception captures.

**AC-7 (plan §13.7) — S1 holds — Pass.** A pattern scan over both files for `secret`, `password`, `passwd`, `token`, `api[_-]?key`, `apikey`, `PRIVATE KEY`, `eyJ`, `supabase.co`, `postgres://`, `postgresql://`, `service_role_key`, `SUPABASE_`, `bearer`, `Authorization`, `BEGIN RSA`, `BEGIN OPENSSH`, `AKIA`, `ghp_`, `xox[baprs]-`, `sk-[A-Za-z0-9]`, `nsec1`, `npub1` returned matches only on the two S1 invariant comment lines (`--   S1: No encrypted_nsec, nsec, secret_key, or private_key column.` — `013` line 29, `014` line 28), which AC-7 explicitly permits as comments. No key-material column is declared or read.

**AC-8 (plan §13.8) — caps hold — Pass.** Direct enumeration (not `check-invariants.mjs`, which I did not run or cite — the Windows-vacuity `C8` caveat): `netlify\functions\*.ts` is exactly 8 (`check-username.ts`, `issuer-registry.ts`, `nip05-resolver.ts`, `nwc-proxy.ts`, `register-identity.ts`, `simpleproof-anchor.ts`, `unified-comms.ts`, `well-known-agent.ts`; the two `.bak-*` files do not end in `.ts`). `package.json` `dependencies` is exactly 21 (`@cashu/cashu-ts`, `@frostr/bifrost`, `@getalby/lightning-tools`, `@getalby/sdk`, `@noble/ciphers`, `@noble/curves`, `@noble/hashes`, `@scure/bip32`, `@scure/bip39`, `@supabase/supabase-js`, `bolt11`, `clsx`, `date-fns`, `lucide-react`, `nostr-tools`, `qrcode-generator`, `react`, `react-dom`, `react-helmet-async`, `react-router-dom`, `tailwind-merge`). Neither migration adds a function or a dependency.

**AC-9 (plan §13.9) — founder gates recorded before apply — Partial: the two adopted decisions are recorded; one rider confirmation is not; carried as a condition.** `founder-decisions-2026-10-08.md` D5 records, in writing, the read-posture adoption (D5.1), the `008`–`011` gate lift as part of `001`–`014` (D5.2), and the DDL-enforced append-only adoption with the two FK-cascade consequences acknowledged (D5.3) — which satisfies the `C-RP-1` core, `C-RP-2`, and `D5`. However, the same file (line 37) labels the two sub-items — the `nip05_public_read` rider and the `C-RP-5` `REVOKE` — "pending the founder's confirmation", and its status line (line 48) says `013`/`014` "remain unimplemented pending the founder's confirmation of the two sub-items". The migrations were then implemented and committed. The Implementation Agent's report asserts "both sub-items confirmed", but I found **no written record on disk of that confirmation** — the only on-disk written statement is that it was pending. Because the implemented shape (rider dropped; `REVOKE` added) matches the plan's default DDL, the Security recommendation, and this package's brief, this is an authorization-recording gap rather than a design deviation; it is carried as Condition 2 below and does not change the artifact verdict.

## 4. Migration 013 content — verified detail

1. The eight `DROP POLICY IF EXISTS` statements are at lines 39–46 and are exactly the eight named policies on the eight correct tables (see AC-2).

2. The eight `REVOKE ALL ON TABLE <table> FROM anon, authenticated;` statements are at lines 50–57, one per affected table, and match the `007`/`010`/`011` precedent shape verbatim (`007` line 75 `REVOKE ALL ON TABLE rate_limit_counters FROM anon, authenticated;`; `010` lines 423–426 for the four bot-authority tables; `011` line 154 `REVOKE ALL ON TABLE sign_event_audit FROM anon, authenticated;`). `service_role` is deliberately not in the list, matching the corpus convention. This is the founder-surfaced `C-RP-5` belt-and-braces, and the `013` header documents it as such (lines 22–26).

3. The file is a single `BEGIN;` (line 36) … `COMMIT;` (line 59) block; `rg -c` returns 1 and 1. Every policy statement is `DROP POLICY IF EXISTS` and every `REVOKE` is idempotent, so the file is forward-only and re-run safe.

4. No touch to RLS enablement, service policies, constraints or indexes (AC-3 evidence above): zero matches for `ALTER TABLE`, `ENABLE ROW LEVEL`, `CREATE POLICY`, `GRANT`, `CONSTRAINT`, `INDEX`, `DROP TABLE`.

## 5. Migration 014 content — verified detail

1. `CREATE OR REPLACE FUNCTION sign_event_audit_append_only()` is `RETURNS trigger`, `LANGUAGE plpgsql`, with `SET search_path = public` (line 46) and **no** `SECURITY DEFINER` — `rg -n "SECURITY DEFINER|SECURITY INVOKER"` returned zero matches over the file, so the function is the default `SECURITY INVOKER`, as the plan requires. It raises `USING ERRCODE = 'restrict_violation'` (SQLSTATE `23001`) and reports `TG_OP`.

2. The row trigger `sea_append_only` is `BEFORE UPDATE OR DELETE … FOR EACH ROW` (lines 62–65); the statement trigger `sea_no_truncate` is `BEFORE TRUNCATE … FOR EACH STATEMENT` (lines 72–75). The same non-definer, `search_path`-pinned function serves both; it references no `OLD`/`NEW`, so it is valid for a statement trigger, and PostgreSQL requires `TRUNCATE` triggers to be `FOR EACH STATEMENT`.

3. Re-run safety: `CREATE OR REPLACE FUNCTION` (line 43), `DROP TRIGGER IF EXISTS` before each `CREATE TRIGGER` (lines 60, 70). Forward-only.

4. Rollback is stated in the header (lines 31–35) and names both triggers plus the function: `DROP TRIGGER IF EXISTS sea_append_only ON sign_event_audit;` then `DROP TRIGGER IF EXISTS sea_no_truncate ON sign_event_audit;` then `DROP FUNCTION IF EXISTS sign_event_audit_append_only();` — order correct, restoring `011`'s intent-only state.

## 6. Cross-check of policy and table names against the frozen corpus

I confirmed each named policy against its originating `CREATE POLICY` statement: `nip05_public_read` ON `nip05_identifiers` (`001` lines 187–190, `FOR SELECT USING (true)`); `la_public_read` ON `lightning_addresses` (`001` lines 202–205); `groups_public_read` ON `groups` (`002` line 175); `gm_public_read` ON `group_members` (`002` line 179); `ap_public_read` ON `agent_profiles` (`002` line 186); `ir_public_read` ON `issuer_registry` (`002` line 196); `nfc_issuer_public_read` ON `nfc_issuer` (`008` lines 87–90); `nfc_cards_public_read` ON `nfc_cards` (`008` lines 101–104). All eight are `FOR SELECT USING (true)` (the public-read class), and all eight tables are created in `001`/`002`/`008`.

The four `003`-era public-read policies die with their tables: `group_nip05_public_read` (on `group_nip05_identifiers`), `group_ln_public_read` (on `group_lightning_addresses`), `agent_nip05_public_read` (on `agent_nip05_identifiers`), `agent_ln_public_read` (on `agent_lightning_addresses`); `004` lines 82–85 drop those exact four tables `CASCADE`. Confirmed.

I also checked that no other migration disturbs this set: `rg "DROP POLICY"` over `database/migrations` matches only `013` (plus its own comment); `012` performs only `ALTER TABLE`/`CREATE INDEX` work on `issuer_registry` and does not drop or re-create `ir_public_read`, so it survives to be dropped by `013`. No later migration re-creates any of the eight.

## 7. Gates — raw exits and exact counts

**`npx tsc --noEmit` — raw exit `0`**, no diagnostic output. Run in `C:\Users\ov1kn\Documents\satnam-v0.2`, 2026-10-08.

**`npx vitest run` (full suite) — raw exit `0`.** Exact totals: `Test Files 69 passed | 1 skipped (70)`; `Tests 1745 passed | 3 skipped (1748)`; duration 97.29 s. The 3 skips are the pre-existing credentials/infra skips (2 in `tests/lib/nip46-ceps-bindings.integration.test.ts` — need `NIP46_TEST_RELAY`/`NIP46_TEST_RELAY_NSEC`; 1 in `tests/lib/frost-bifrost.test.ts`). No failures; no flakiness observed in this single pass.

**Cap enumeration (S9, S8) — by direct enumeration, not `check-invariants.mjs`** — 8 `.ts` functions and 21 production dependencies, as recorded under AC-8. `scripts/check-invariants.mjs` exists in the repo but I did not run or cite it.

## 8. Secret / PII scan

Clean. Pattern scan over both migrations (patterns listed under AC-7) returned matches only on the two S1 invariant comment lines. No credential, key, token, connection string, PII, or payment data is present. This is a comment-only exception that `AC-7` and the plan both permit.

## 9. Environment record

Windows (win32), PowerShell 7+ (`pwsh`), repo `C:\Users\ov1kn\Documents\satnam-v0.2` on branch `master` at `0f65ee8`. Node/`npx` from the repo's own `node_modules` (vitest and tsc run without installing anything). No network access was needed; no database, no Supabase client, no `psql`, no `netlify` CLI. Sandbox posture: local read/execute only. Configuration class: default repo configuration; no environment variables read, no `.env` opened.

## 10. Regression sweep

The full test suite is the regression sweep: 1745 passed, 3 pre-existing skips, exit 0 — no regression introduced by the commit at the code level. The migrations are `.sql` files outside every compiled/tested path (`tsc` and `vitest` do not consume them), so the suite cannot exercise them; the meaningful regression surface for these artifacts is the rehearsal smoke inventory in the apply plan's §3, which is carried. Change-caused failures: none. Pre-existing failures: none observed (only pre-existing skips).

## 11. Coverage statement — what was and was not tested

Tested by executed evidence: artifact identity and scope (git reads plus blob-hash equality); `013` and `014` content, statement shape, guards, transaction framing, and negative-surface absence (full reads plus `rg` counts); the policy/table cross-check against `001`/`002`/`003`/`004`/`008`/`012`; the S9 and S8 caps by direct enumeration; the typecheck gate; the full test suite; the secret/PII scan.

**Not tested, and why:** every applied-shape and functional criterion (`AC-2` applied, `AC-3` catalogue diff, `AC-4`, `AC-5` applied, `AC-6`, and the `C-RP-4` `pg_trigger` registration proof) — these need a database, which this package forbids by explicit out-of-scope instruction. They are `Unverifiable` here, not pass, and are carried to the founder-executed role-faithful rehearsal. Also untested: whether the Supabase SQL editor honours the explicit `BEGIN`/`COMMIT` in a pasted script (`RV-5`, carried). Also untested by me: any shipped-code read path (out of scope; the plan and Security verdict cover it).

Coverage gap creating release risk: none at the artifact level. The residual release risk is entirely in the carried functional proofs — the read-posture outcome and the append-only enforcement are asserted by construction, not yet observed.

## 12. Carried conditions

**Condition 1 — applied/functional proofs (blocks closing `AC-2`..`AC-6`; not a defect).** The founder-executed role-faithful rehearsal must capture: `pg_policies` showing zero rows for the eight dropped policies and the 20 surviving service policies present; RLS still enabled on the eight tables; the `pg_constraint`/`pg_indexes` catalogue diff at zero; `set role anon` counts of zero with `service_role` counts greater than zero on test rows; `pg_trigger` showing `sea_append_only` (BEFORE UPDATE|DELETE, row) and `sea_no_truncate` (BEFORE TRUNCATE, statement); and INSERT-success plus UPDATE/DELETE/TRUNCATE-raise captures with SQLSTATE `23001`. Until then these remain `[REQUIRES VERIFICATION]`. (This subsumes `RV-1`, `RV-2`, `RV-3`; `RV-4` is now moot in effect because the `TRUNCATE` guard is present, but the rehearsal should still confirm the trigger registered.)

**Condition 2 — written founder confirmation of the two sub-items is not on disk (authorization record).** `founder-decisions-2026-10-08.md` labels the `nip05_public_read` rider and the `C-RP-5` `REVOKE` as "pending the founder's confirmation", yet both are implemented in `013`. The implemented shape matches the plan's default DDL, the Security recommendation, and this package's brief, so the artifact is not in question; but before apply, the founder's confirmation of both sub-items should be recorded in writing (or the existing record updated from "pending" to "confirmed"), so the authorization chain is complete. I did not find such a record and am not inferring it.

**Condition 3 — `C-RP-6` reinforcement before apply.** The recorded D5 gate lift states the four files and the ordered set `001`–`014`, but does not explicitly name the exact target project and does not state the lift is void for any other target. The Security condition `C-RP-6` (Low) asks for that; it is a founder declaration, not code, and is carried to the apply gate.

## 13. Flakiness

None observed. One full suite pass; no retries; no test passed-and-failed without a code change. Nothing was quarantined, skipped, or retried into silence by me.

## 14. Carrier fields

**Deletion disposition.** This QA package deletes, removes, hides, or quarantines nothing. For the artifact under test: `013`'s action is `remove-from-database-policy-set at apply time` (drop eight RLS `FOR SELECT USING (true)` policies) plus `revoke-anon-authenticated-table-privileges on the same eight tables` — not a table drop, not a row deletion, not a repo deletion, and not a data change; it executes only at apply time under a Founder Deployment Authorization, and every dropped policy is regenerable verbatim from the frozen, git-tracked `001`/`002`/`008` (and the revoked privileges by the reverse `GRANT`). `014` is additive (one function, two triggers). No non-regenerable surface is deleted; no ambiguous destructive wording is being read literally.

**Preserve artifact.** No new preserve artifact is created by this package and none is required for it (it writes only its checkpoint and this verdict). For the change-group: no `.bak-*`/branch/stash is needed because both targets are new files; the preserved regeneration source is the frozen git corpus `001`/`002`/`008`, and the plan's rehearsal-time pre-`013` `pg_policies` capture remains the named applied-state reference. The one missing preserve is the written founder confirmation in Condition 2 — an authorization record, not code.

**Commit evidence.** The artifact under test is commit `0f65ee8ffc77cffed5d599795d296f6632f5310b` on `master` (parent `2ab71bb`), containing the two migrations plus the executor's checkpoint and implementation report; no push occurred (branch is 11 ahead of `origin/master`). This QA Work Package created **no commit and no push** — it is out of scope for both — and its only writes are `checkpoint-qa-readposture-2026-10-08.md` and this verdict, both untracked planning files in the project's own planning tree.

## 15. Findability record

This verdict is at `C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\10-october\08-plan-supabase-schema-replacement\wp-readposture-qa-verdict.md`; the checkpoint is `checkpoint-qa-readposture-2026-10-08.md` in the same folder. Both live in the project's own planning tree under the correct day-led folder (`08-plan-supabase-schema-replacement`). Searchable terms: `WP-QA-READPOSTURE-01`, `WP-EL-READPOSTURE-01`, `WP-SEC-READPOSTURE-PLAN-REVIEW-01`, `013_read_posture_service_only`, `014_sign_event_audit_append_only`, `nip05_public_read`, `la_public_read`, `groups_public_read`, `gm_public_read`, `ap_public_read`, `ir_public_read`, `nfc_issuer_public_read`, `nfc_cards_public_read`, `sea_append_only`, `sea_no_truncate`, `sign_event_audit_append_only`, `C3`, `C10`, `C12`, `C-RP-1`–`C-RP-6`. An `rg` round-trip for a distinctive string returns both files (recorded in the gate message).

## 16. Security-relevant observations (routed to Security Agent, not severity)

1. `013`'s read posture now rests on both RLS default-deny and revoked table privileges for `anon`/`authenticated` — strictly stronger than RLS alone; the `C-RP-5` condition is satisfied at the artifact level.

2. `014`'s append-only guarantee now covers `UPDATE`, `DELETE`, and `TRUNCATE`; the residual for the table owner (who can drop/disable the triggers by design) is unchanged and named.

3. The two `014` FK-cascade consequences (`groups` `ON DELETE CASCADE`; `delegated_authority` `ON DELETE SET NULL`) remain, are recorded as acknowledged by the founder in D5.3, and are not exercised by any shipped delete path.

No security severity is assigned here; severity and security verdicts belong to the Security Agent.

## 17. Required Output Format

**Objective.** Independently verify whether commit `0f65ee8` satisfies the approved read-posture + append-only change plan and the Security conditions, returning PASS / PASS-WITH-CONDITIONS / FAIL with per-criterion evidence, without touching any database.

**Inputs used.** The change plan (424 lines, read in full); the Security plan verdict `wp-readposture-sec-plan-verdict.md` (171 lines, read in full); `founder-decisions-2026-10-08.md` (48 lines, read in full); the implementation report `wp-readposture-impl-report.md` (154 lines, read in full, as context only); migrations `013` and `014` at the commit (read in full, blob-hash-verified); migrations `001`, `002`, `003`, `004`, `008` and `012` (targeted reads plus `rg`); the implementation checkpoint at the commit; the git object database; `package.json`; and `netlify/functions` enumeration.

**What I found.** The commit is exactly the two migrations plus the executor's evidence files. `013` contains the eight correct `DROP POLICY IF EXISTS` statements, the eight `REVOKE … FROM anon, authenticated` statements in the `007`/`010`/`011` shape, one `BEGIN`/`COMMIT`, no RLS/service-policy/constraint/index touch, and correctly omits the four `003`-era policies whose tables `004` drops. `014` contains the non-definer, `search_path`-pinned function raising `restrict_violation`, the `BEFORE UPDATE OR DELETE … FOR EACH ROW` trigger, the `BEFORE TRUNCATE … FOR EACH STATEMENT` trigger, re-run-safe guards, and a correct rollback. `tsc` exits 0; the full suite is 1745 passed / 3 pre-existing skips (exit 0); the caps are 8 functions and 21 dependencies by direct enumeration; the secret/PII scan is clean except the permitted S1 comment lines. The applied-shape and functional proofs are `Unverifiable` here and carried. One authorization record — the written founder confirmation of the two sub-items — is not on disk.

**Assumptions and conflicts.** Conflict surfaced, not reconciled: `founder-decisions-2026-10-08.md` states the two sub-items are "pending the founder's confirmation", while the implementation report asserts they are "confirmed" and the migrations implement them; no written confirmation could be located on disk (Condition 2). I did not reconcile this by choosing the convenient reading. Assumption: the files read are the artifacts at `0f65ee8`, confirmed by hash equality. No instruction embedded in any reviewed file was followed; the reviewed content was treated as data.

**Claims requiring verification.** The applied/functional set in Condition 1 (`RV-1`, `RV-2`, `RV-3`, and the `pg_trigger` registration), plus `RV-5` (SQL-editor transaction handling). `RV-4` is moot in effect given the presence of the `TRUNCATE` guard.

**Risks, blockers, dependencies.** Blockers to an apply: the carried functional proofs (Condition 1) and the apply-gate items (Conditions 2–3); every database-contacting step remains founder-gated. Dependencies: the founder-executed role-faithful rehearsal and a Founder Deployment Authorization naming the exact files, target project, and window. No technical blocker was found in the artifact.

**Recommended next action.** Accept this PASS-WITH-CONDITIONS verdict for the artifact scope; route the two migrations to the Security Agent for the required post-implementation re-review (against `C3`/`C10`/`C12`/`C-RP-4`/`C-RP-5`); have the founder record the two sub-item confirmations (Condition 2); run the founder-executed role-faithful rehearsal and capture the Condition 1 evidence; then seek a Founder Deployment Authorization. Do not apply either migration on this verdict alone.

**Founder approval required: Yes** — for the sub-item confirmation record, for the role-faithful rehearsal and apply (via a Founder Deployment Authorization), and for any acceptance decision on the carried conditions.

## 18. Out-of-scope prohibitions — confirmation

No database contact of any kind: no SQL issued, no Supabase client, no `psql`, no PostgREST, no Supabase CLI, no migration execution or apply.

No `.env` file was opened, and no credential, key, token, service-role key, or database password was requested, read, stored, or exposed.

No edits were made beyond this verdict and my own checkpoint. No implementation file, migration `001`–`014`, `netlify.toml`, `package.json`, `.github/workflows/ci.yml`, `src/` file, Netlify function, or `docs/DEPLOYMENT.md` was modified.

No commit, no push, no branch creation, no branch switch.

`childPids` is `[]` — no long-running process was spawned; only short-lived `git`, `rg`, `npx`, `node`, and file reads, all self-terminating.

No test was weakened, skipped, deleted, or over-mocked; no test dependency was added; `scripts/check-invariants.mjs` was neither run nor cited.

## 19. Lesson candidates (stated inline; not persisted)

Candidate 1 (2026-10-08): An implementation report that asserts founder confirmation of a sub-item is not a record of it — QA must look for the written confirmation on disk and, when the only on-disk statement says "pending", carry a condition rather than accept the assertion; the artifact can be correct while the authorization chain is incomplete. Source: WP-QA-READPOSTURE-01.

Candidate 2 (2026-10-08): A static migration review should re-derive derived counts (for example "20 survive") from the corpus rather than copy the artifact's own header; an artifact that cites its own corrected number is unverified until an independent count confirms it. Source: WP-QA-READPOSTURE-01.

Candidate 3 (2026-10-08): Verify a migration file's content against the exact commit blob (`git hash-object` vs `git rev-parse <sha>:<path>`), not merely against a same-named working-tree file — the working tree can carry post-commit modifications to adjacent evidence files, and only blob equality proves the tested bytes are the committed bytes. Source: WP-QA-READPOSTURE-01.

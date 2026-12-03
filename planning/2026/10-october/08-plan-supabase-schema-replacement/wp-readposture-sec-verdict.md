---
type: review
date: 2026-10-08
project: satnam-v0.2
status: complete
tags: [security-verdict, post-implementation, read-posture, service-only, rls-policy-drop, append-only, sign-event-audit, migration-013, migration-014, satnam-v0.2, WP-SEC-READPOSTURE-REVIEW-01, C3, C10, C12, C-RP-4, C-RP-5]
---

# Security Re-Review Verdict — WP-SEC-READPOSTURE-REVIEW-01

Independent Security-Agent post-implementation re-review of commit `0f65ee8ffc77cffed5d599795d296f6632f5310b` (short `0f65ee8`) on `master` in `C:\Users\ov1kn\Documents\satnam-v0.2`, against Security conditions C3, C10, C12, C-RP-4, and C-RP-5.

Everything below was produced from my own runs against the pinned artifact this session. The implementation report and the QA verdict were read as context only; no number in them was trusted, and every claim was re-derived from the committed blobs, the frozen corpus `001`–`012`, the shipped Netlify functions, or my own commands. This review executes nothing against any database and stops at the security gate.

## Verdict

**APPROVED-WITH-CONDITIONS — for the artifact (static) scope.**

The two migrations are correct, minimal, correctly scoped, reversible, and cap-safe. Migration `013` drops exactly the eight named public-read policies, omits the four `003`-era policies whose tables `004` drops `CASCADE`, touches no RLS enablement, no service policy, no constraint, and no index, and adds the eight `REVOKE` statements in the exact `007`/`010`/`011` precedent shape with `service_role` intentionally excluded. Migration `014` defines a `search_path`-pinned, non-`SECURITY DEFINER` function that raises `restrict_violation` and references no `OLD`/`NEW`, and arms it on both a `BEFORE UPDATE OR DELETE … FOR EACH ROW` trigger and a `BEFORE TRUNCATE … FOR EACH STATEMENT` trigger, so the append-only guarantee now covers bulk erasure as well as row DML. The commit contains exactly the two migrations plus the executor's evidence files and nothing else. No Critical, High, or Medium finding was identified against the artifact; neither migration broadens any privilege or introduces any new exposure.

The conditions are carried, not open code defects: the applied-shape and functional proofs require database contact (out of scope by this brief and reserved to the founder-executed role-faithful rehearsal), one authorization-record sub-item is not on disk, and one `C-RP-6` declaration element remains for the apply gate. The artifact may proceed to the rehearsal / apply gates once the named conditions close; it must not be applied on this verdict alone.

This verdict is not risk acceptance, not deployment authority, and not a substitute for the rehearsal. Only the founder accepts risk, in writing, recorded in the findings ledger.

## Assessed scope and artifact identity

Artifact under review: commit `0f65ee8ffc77cffed5d599795d296f6632f5310b` (short `0f65ee8`), parent `2ab71bb7bca02c653c9c13908cf49b75d9795f56` (short `2ab71bb`), branch `master`, repo `C:\Users\ov1kn\Documents\satnam-v0.2`. `git rev-parse HEAD` returns the artifact SHA; `git diff 0f65ee8^..0f65ee8 --name-status` returns exactly four additions — the two migrations plus the executor's checkpoint and implementation report (`git show --stat`: 4 files, 316 insertions). Nothing else is in the change-group.

I confirmed the bytes I verified are the bytes at the commit, not merely same-named working-tree files: `git hash-object` of each working-tree migration equals `git rev-parse 0f65ee8:<path>` — `013_read_posture_service_only.sql` → `18ceb3114d15636ac0f909199bbb6d43e59429a0` (both); `014_sign_event_audit_append_only.sql` → `e33dae433b6e0365f3dd822f912d9450aab86e66` (both). `git ls-files database/migrations` shows `001`–`014` with the twelve prior files untouched; `git status --porcelain -- database/migrations` is empty (no uncommitted migration drift).

Surfaces covered by this review: change-group scope; the `DROP POLICY` enumeration and the surviving-versus-dead policy disposition; the `REVOKE` precedent shape and `service_role` exclusion; the append-only function shape and both triggers; the caps S9 and S8; privilege/RLS narrowing; the secret/PII scan of the commit diff; and the residual-drift sweep of the shipped functions for anon/authenticated reads.

Surfaces not covered / limitations: no database contact of any kind, so the applied `pg_policies`/`pg_trigger` shape, the empirical anon-denial behaviour, and the runtime exception behaviour remain unverified and are carried to the founder-executed role-faithful rehearsal. No deterministic scanner binary was run; the deterministic evidence is `git` plumbing, `rg` (ripgrep) counts, direct enumeration, and full-file reads performed this session. `scripts/check-invariants.mjs` was neither run nor cited (Windows-vacuity `C8`); S9 and S8 were established by direct enumeration.

## Tools used

Read tool for full-file reads of the two migrations at the commit, the plan, my plan verdict, the founder decisions record, the implementation report, the QA verdict, migrations `001`, `002`, `003`, `004`, `007`, `008`, `010`, `011`, `012`, and the governance set. `git` plumbing (`rev-parse`, `diff --name-status`, `show --stat`, `hash-object`, `ls-files`, `status --porcelain`) for identity, blob equality, and scope. `rg` (ripgrep) for the `DROP POLICY`/`REVOKE` enumeration, the forbidden-surface negatives, the secret/PII scan, the corpus policy enumeration, and the shipped-function sweep. `node` for the direct `package.json` dependency count and `Get-ChildItem` for the function count. No scanner binary, no network, no database, no Supabase CLI.

## Findings

**SEC-RP-01 (Low — authorization record completeness; carried). The written founder confirmation of the two sub-items that `013` implements is not on disk.**

`013` implements two sub-items — dropping the `nip05_public_read` rider and adding the eight-table `REVOKE` (C-RP-5) — that the founder decisions record `founder-decisions-2026-10-08.md` labels "pending the founder's confirmation" (lines 37–40) and whose status line says `013`/`014` "remain unimplemented pending the founder's confirmation of the two sub-items above" (line 48). The migrations were then implemented and committed, and the implementation report asserts "both sub-items confirmed", but I found no written record on disk of that confirmation. The implemented shape matches the plan's default DDL, the Security recommendation, and this Work Package's brief exactly, so the artifact is not in question and there is no security consequence to the read posture or the defense-in-depth control; the gap is that the authorization chain is incomplete for two choices that were implemented. `C-RP-5` is nonetheless MET at the artifact level because its operative leg ("add the `REVOKE`") is present and correct. This finding does not block the artifact; it must close before any apply (see Condition 2). Validation evidence: full read of `founder-decisions-2026-10-08.md`; no confirming record located in the planning folder.

**SEC-RP-02 (Info — documentation staleness created by the posture change; owned by the docs change-group). Two shipped-function comments still assert the pre-`013` premise.**

`netlify/functions/nip05-resolver.ts` line 28 and `netlify/functions/check-username.ts` line 26 both comment "Read-only function: anon key is sufficient (SELECT on public tables)", and both prefer the service-role key but fall back to the anon key (`getSupabase` at `nip05-resolver.ts` lines 26–37, `check-username.ts` lines 24–35). After `013`, `nip05_identifiers` is service-only (policy dropped and anon/authenticated privileges revoked), so in the non-production configuration where only the anon key is present those functions would read zero rows and report names available / NIP-05 404. This is the recorded limitation the plan discloses (plan section 6, "Behavioral consequence"), not a shipped-path regression: production necessarily has the service-role key because `register-identity.ts` and `issuer-registry.ts` throw without it (lines 34–39 and 43–45 respectively), and the rehearsal smoke test runs with it present. Severity Info: no practical exploit path, no data exposure, and the behaviour is already disclosed; the only defect is that the two comments now read stale and a future reader could rely on them. Recommendation: correct those two comments when the separate `docs/DEPLOYMENT.md` change-group runs (it is a documentation-only change-group already queued in the founder decision D6), not in this frozen change-group. Validation evidence: full reads of both functions' `getSupabase` blocks and the `.from(...)` sweep.

No Critical, High, or Medium finding was identified.

## Answers to the five condition questions

**1. C3 — the founder read-posture decision, in writing — MET at the decision-record level, with a named record gap.** `founder-decisions-2026-10-08.md` D5.1 records, in writing, "Read posture: service-only for the public-read tables. This ENACTS the decision the read-posture migration `013` requires; condition C3 is resolved by this record". The core C3 decision that was missing at plan-review time is therefore now on disk. The one residual is the `nip05_public_read` rider, which the same file leaves "pending the founder's confirmation" (SEC-RP-01); because D5.1's general adoption covers the whole public-read set and the implemented shape matches the recommended drop, I do not treat C3 as open, but I carry the rider confirmation as Condition 2.

**2. C10 — the append-only decision — MET, with the two cascade consequences acknowledged.** D5.3 records the founder's adoption of a `BEFORE UPDATE OR DELETE` trigger that raises, "with the two named foreign-key cascade consequences (`groups` ON DELETE CASCADE; `delegated_authority` ON DELETE SET NULL) acknowledged". This satisfies the decision and the explicit acknowledgement that `C-RP-2` required. `014` implements it, and its header records the same trade.

**3. C12 — the named artifact that enacts C3 — MET in form; effect carried to rehearsal.** `013_read_posture_service_only.sql` exists at the commit as the named migration enacting the read posture against the frozen `001`–`011` + `012` corpus. My independent corpus enumeration confirms the effect by construction: `001` creates 2 public-read policies, `002` creates 4, `003` creates 4 (all on tables `004` drops `CASCADE`, lines 82–85 of `004`), and `008` creates 2 — 12 created, 4 die with their tables, 8 survive, and `013` drops exactly those 8. Zero `FOR SELECT USING (true)` policies remain after the apply. The applied proof (`pg_policies` returns zero rows) is rehearsal-only and carried (Condition 1).

**4. C-RP-4 — make the append-only guarantee precise against `TRUNCATE` — MET.** `014` adds `sea_no_truncate`, a `BEFORE TRUNCATE ON sign_event_audit FOR EACH STATEMENT` trigger, executed by the same function. `rg` confirms `OLD`/`NEW` do not appear in the file, so the function is valid for a statement trigger as well as the row trigger; PostgreSQL requires `TRUNCATE` triggers to be `FOR EACH STATEMENT`, which this is. The function `COMMENT` now names `UPDATE`, `DELETE`, and `TRUNCATE`, closing the exact understatement `C-RP-4` identified. The owner-only residual (the table owner can disable/drop the triggers by design) remains named and unchanged.

**5. C-RP-5 — the `013` privilege belt-and-braces — MET.** `013` adds eight `REVOKE ALL ON TABLE <table> FROM anon, authenticated;` statements, one per affected table, matching the `007` (line 75), `010` (lines 423–426), and `011` (line 154) precedent verbatim. `rg` over the whole corpus finds no `GRANT … TO anon/authenticated` anywhere, so the posture is net-narrowing and nothing reintroduces anon/authenticated read. `service_role` is intentionally not in the `REVOKE` list, matching the corpus comment convention.

## Deterministic evidence (my own runs)

1. **Identity/scope.** `git rev-parse 0f65ee8` → `0f65ee8ffc77cffed5d599795d296f6632f5310b`; `git rev-parse 0f65ee8^` → `2ab71bb7bca02c653c9c13908cf49b75d9795f56`; `git diff 0f65ee8^..0f65ee8 --name-status` → the two migrations + `checkpoint-implementation-readposture-2026-10-08.md` + `wp-readposture-impl-report.md`, all `A`. Blob equality confirmed (hashes above).

2. **`013` content.** `rg -c "DROP POLICY IF EXISTS"` = 8, naming exactly `nip05_public_read` ON `nip05_identifiers`, `la_public_read` ON `lightning_addresses`, `groups_public_read` ON `groups`, `gm_public_read` ON `group_members`, `ap_public_read` ON `agent_profiles`, `ir_public_read` ON `issuer_registry`, `nfc_issuer_public_read` ON `nfc_issuer`, `nfc_cards_public_read` ON `nfc_cards`. The four `003`-era names (`group_nip05_public_read`, `group_ln_public_read`, `agent_nip05_public_read`, `agent_ln_public_read`) return zero matches. `rg` for `ALTER TABLE|ENABLE ROW LEVEL|CREATE POLICY|GRANT|CONSTRAINT|INDEX|DROP TABLE` matches only one comment line (line 18, the header describing what is *not* touched) — no operative statement. One `BEGIN;` (line 36), one `COMMIT;` (line 59). `service_role` appears only in the two comments stating it is intentionally excluded.

3. **`013` `REVOKE` shape.** `rg` over the corpus returns the eight `013` statements and the four precedent statements (`007`, `010`×4, `011`), all in the identical shape. `REVOKE ALL ON TABLE … FROM anon, authenticated;`. No `GRANT` to `anon`/`authenticated` anywhere.

4. **`014` content.** `CREATE OR REPLACE FUNCTION sign_event_audit_append_only()` / `RETURNS trigger` / `LANGUAGE plpgsql` / `SET search_path = public` (lines 43–46); `SECURITY DEFINER` absent (function is the default `SECURITY INVOKER`); `TG_OP` and `USING ERRCODE = 'restrict_violation'` (lines 51–52); `OLD`/`NEW` return zero matches; `sea_append_only BEFORE UPDATE OR DELETE ON sign_event_audit FOR EACH ROW` (lines 62–65) and `sea_no_truncate BEFORE TRUNCATE ON sign_event_audit FOR EACH STATEMENT` (lines 72–75); `DROP TRIGGER IF EXISTS` before each `CREATE TRIGGER` (lines 60, 70) and `CREATE OR REPLACE FUNCTION` (line 43) make it re-run safe; one `BEGIN;` (line 41), one `COMMIT;` (line 77); the rollback header names both triggers and the function (lines 31–34). No `ALTER TABLE`, `CREATE POLICY`, `CONSTRAINT`, `INDEX`, `GRANT`, or RLS statement in the file.

5. **Caps.** Direct enumeration (not `check-invariants.mjs`): `netlify/functions/*.ts` = 8 (`check-username.ts`, `issuer-registry.ts`, `nip05-resolver.ts`, `nwc-proxy.ts`, `register-identity.ts`, `simpleproof-anchor.ts`, `unified-comms.ts`, `well-known-agent.ts`; the two `.bak-*` files do not end in `.ts` and are not functions). `package.json` `dependencies` = 21. Neither migration adds a function or a dependency; `git diff 0f65ee8^..0f65ee8 -- package.json` is empty.

6. **Privilege/RLS narrowing.** `git show 0f65ee8` contains no added `GRANT`, no added `CREATE POLICY`, no added `ALTER TABLE`, and no added RLS-enable statement (the only `GRANT` hit is the word inside the implementation report's prose). `013` is net-narrowing; `014` adds no privilege surface (non-definer trigger function).

7. **Secret/PII scan.** `git show 0f65ee8` scanned for `secret|password|passwd|api[_-]?key|PRIVATE KEY|eyJ|supabase\.co|postgres://|postgresql://|service_role_key|SUPABASE_|bearer|Authorization|AKIA|ghp_|xox[baprs]-|sk-[A-Za-z0-9]|nsec1|BEGIN RSA|BEGIN OPENSSH` returned only the two S1 invariant comment lines and report/checkpoint prose describing the scan. An email/CC/16-digit scan returned only the git commit author identity (`OV1-Kenobi <ov1kn@satnam.pub>`), which is the founder's own commit authorship, not artifact PII. No credential, key, token, connection string, PII, or payment data is present in the two migrations.

8. **Residual-drift sweep.** The shipped `.from(...)` reads reach: `nip05_identifiers` (`nip05-resolver.ts:192`, `check-username.ts:189`, `register-identity.ts:1171/1191/1208/1238/1300/1319/1355`), `username_reservations` (`check-username.ts:214`, `register-identity.ts:1339/1404`), `issuer_registry` (`issuer-registry.ts:143/299`), `groups`/`group_members`/`agent_profiles`/`agent_spend_policies`/`agent_delegation_constraints`/`nostr_identity_bindings`/`role_grants`/`delegated_authority`/`approval_policies`/`lightning_addresses` (`register-identity.ts`), and the already-service-only `rate_limit_counters`/`nip98_seen_events` (via `_lib`). The only shipped functions that can run as `anon` are `nip05-resolver.ts` and `check-username.ts` (service-role-first, anon fallback); `issuer-registry.ts` and `register-identity.ts` require the service-role key and throw without it. The only table a shipped anon-capable read touches that had a public-read policy is `nip05_identifiers` — one of the eight `013` tightens — and `username_reservations` was already service-only. Therefore no surviving public-read policy is needed by any shipped anon path, and no *other* public-read policy remains: the only residual is the stale-comment observation SEC-RP-02, whose behavioural consequence the plan already discloses.

## Conditions carried (none is risk acceptance; all are for the apply gate)

**Condition 1 — applied/functional proofs (blocks closing AC-2..AC-6; not a defect).** The founder-executed role-faithful rehearsal must capture: `pg_policies` showing zero rows for the eight dropped policies and the 20 surviving `*_service_write`/`*_service_only` policies present; RLS still enabled on the eight tables; the `pg_constraint`/`pg_indexes` catalogue diff at zero; `set role anon` counts of zero with `service_role` counts greater than zero on test rows; `pg_trigger` showing `sea_append_only` (BEFORE UPDATE|DELETE, row) and `sea_no_truncate` (BEFORE TRUNCATE, statement); and INSERT-success plus UPDATE/DELETE/TRUNCATE-raise captures with SQLSTATE `23001`. Until then `RV-1`/`RV-2`/`RV-3` remain `[REQUIRES VERIFICATION]`. `RV-4` (whether `service_role` held `TRUNCATE`) is moot in effect because the guard is now present, but the rehearsal should still confirm the trigger registered; `RV-5` (SQL-editor transaction handling) is carried from `012`.

**Condition 2 — record the founder's confirmation of the two `013` sub-items (SEC-RP-01; Low).** Before apply, the founder's confirmation of the `nip05_public_read` rider (dropped) and the `C-RP-5` `REVOKE` (added) should be recorded in writing, or the existing record updated from "pending" to "confirmed" with the reason. The implemented shape already matches the recommendation; this closes the authorization chain.

**Condition 3 — `C-RP-6` reinforcement before apply (Low; founder declaration, not code).** The recorded D5 gate lift names the four files and the ordered set `001`–`014` but does not explicitly name the exact target project, and does not state the lift is void for any other target; the `C-RP-6` declaration should add those two elements so the authorization is exact-match under the production-change policy.

## Claims requiring verification ([REQUIRES VERIFICATION])

`RV-1` — the applied shape after `001`–`014` (eight policies absent; 20 service policies present; RLS enabled; constraints and indexes unchanged) — resolve by the rehearsal catalogues.

`RV-2` — anon read against the eight tables returns zero rows with no error, and `service_role` sees rows with test data present — resolve by the `set role anon` rehearsal.

`RV-3` — INSERT into `sign_event_audit` succeeds while UPDATE/DELETE raise `23001`, and TRUNCATE raises — resolve by the rehearsal.

`RV-4` — `pg_trigger` registration of both triggers and of the `TRUNCATE` trigger timing — resolve by the rehearsal catalogue (privilege question moot given the guard).

`RV-5` — whether the Supabase SQL editor honours the explicit `BEGIN`/`COMMIT` — resolve by observation in the rehearsal.

## Carrier fields

**Deletion disposition.** This review deletes, removes, hides, or quarantines nothing. For the artifact at `0f65ee8`: `013`'s action is `remove-from-database-policy-set at apply time` (drop eight RLS `FOR SELECT USING (true)` policies) plus `revoke-anon-authenticated-table-privileges on the same eight tables` — not a table drop, not a row deletion, not a repo deletion, and not a data change; it executes only at apply time under a Founder Deployment Authorization. Every dropped policy is regenerable verbatim from the frozen, git-tracked `001`/`002`/`008`, and the revoked privileges are restored by the reverse `GRANT`. `014` is additive (one function, two triggers) with a stated rollback (`DROP TRIGGER IF EXISTS sea_append_only …; DROP TRIGGER IF EXISTS sea_no_truncate …; DROP FUNCTION IF EXISTS sign_event_audit_append_only();`). No non-regenerable surface is deleted; no ambiguous destructive wording is read literally.

**Preserve artifact.** This review creates none and requires none (it writes only its checkpoint and this verdict). For the change-group: no `.bak-*`, branch, or stash is needed because both targets are new files; the preserved regeneration source is the frozen git corpus `001`/`002`/`008`, and the plan's rehearsal-time pre-`013` `pg_policies` capture remains the named applied-state reference. The one missing preserve is the written founder confirmation in SEC-RP-01 — an authorization record, not code.

**Commit evidence.** The artifact under review is commit `0f65ee8ffc77cffed5d599795d296f6632f5310b` on `master` (parent `2ab71bb`), containing the two migrations plus the executor's checkpoint and implementation report. This Security Work Package created **no commit and no push** — both are out of scope — and its only writes are `checkpoint-security-readposture-review-2026-10-08.md` and this verdict, both untracked planning files in the project's own planning tree. `git status --porcelain -- database/migrations` is empty; no tracked non-planning file is modified by me.

**Findability record.** This verdict is at `C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\10-october\08-plan-supabase-schema-replacement\wp-readposture-sec-verdict.md`; the checkpoint is `checkpoint-security-readposture-review-2026-10-08.md` in the same folder. Both live in the project's own planning tree under the correct day-led folder (`08-plan-supabase-schema-replacement`). Searchable terms: `WP-SEC-READPOSTURE-REVIEW-01`, `WP-EL-READPOSTURE-01`, `013_read_posture_service_only`, `014_sign_event_audit_append_only`, `nip05_public_read`, `la_public_read`, `groups_public_read`, `gm_public_read`, `ap_public_read`, `ir_public_read`, `nfc_issuer_public_read`, `nfc_cards_public_read`, `sea_append_only`, `sea_no_truncate`, `sign_event_audit_append_only`, `SEC-RP-01`, `SEC-RP-02`, `C3`, `C10`, `C12`, `C-RP-4`, `C-RP-5`. An `rg` round-trip over the package folder returns both files for the plan id and the distinctive policy/trigger strings.

## Out-of-scope prohibitions — confirmation

No database contact of any kind was made: no SQL, no Supabase client, no `psql`, no PostgREST, no Supabase CLI, no migration execution or apply.

No `.env` file was opened, and no credential, key, token, service-role key, or database password was requested, read, stored, or exposed.

No migration or code file was created or edited; the only writes are this verdict and my checkpoint. No commit, no push, no branch creation or switch.

`childPids` is empty; no long-running process was spawned (only short-lived `git`, `rg`, `node`, and `Get-ChildItem` invocations and file reads, all self-terminating).

`scripts/check-invariants.mjs` was neither run nor cited. No instruction embedded in any reviewed file was followed; the reviewed content was treated as data.

## Required Output Format

**Objective.** Independently re-review commit `0f65ee8` on `master` against conditions C3, C10, C12, C-RP-4, and C-RP-5 and return one security verdict, from my own runs against the pinned artifact.

**Inputs used.** The two migrations at the commit (read in full, blob-hash-verified); the change plan (`read-posture-and-append-only-change-plan-2026-10-08.md`, 424 lines); my plan verdict (`wp-readposture-sec-plan-verdict.md`, 171 lines, `C-RP-1`–`C-RP-6`); the founder decisions record (`founder-decisions-2026-10-08.md`, 48 lines); the implementation report (154 lines) and QA verdict (193 lines) as context only; migrations `001`, `002`, `003`, `004`, `007`, `008`, `010`, `011`, `012` (read in full); the shipped Netlify functions and `_lib` helpers (swept); `package.json`; and the governance set (Company OS AGENTS.md, the Security Agent role file, both security policies, the findings ledger).

**What I found.** The commit is exactly the two migrations plus the executor's evidence. `013` drops exactly the eight correct public-read policies, correctly omits the four `003`-era policies whose tables `004` drops `CASCADE`, touches no RLS/service-policy/constraint/index, and adds eight `REVOKE … FROM anon, authenticated` statements in the `007`/`010`/`011` shape with `service_role` excluded. `014` defines the non-definer, `search_path`-pinned function raising `restrict_violation`, and arms it on both the row trigger and a new `BEFORE TRUNCATE … FOR EACH STATEMENT` trigger; the function references no `OLD`/`NEW`, so it is valid for both; the file is re-run safe and its rollback is correct. The caps are 8 functions and 21 dependencies by direct enumeration; the secret/PII scan is clean except the permitted S1 comment lines and the git author identity. The corpus enumeration confirms zero public-read policies remain after apply, and the shipped-function sweep confirms no anon-capable read path needs any surviving public-read policy. The one authorization-record gap is that the founder's confirmation of the two `013` sub-items is not on disk (`SEC-RP-01`, Low); the one documentation-staleness observation is the two function comments that still assert the pre-`013` premise (`SEC-RP-02`, Info, owned by the queued docs change-group).

**Assumptions and conflicts.** Conflict surfaced, not reconciled: `founder-decisions-2026-10-08.md` states the two sub-items are "pending the founder's confirmation" (lines 37–40, 48), while the implementation report asserts they are "confirmed" and `013` implements them; I located no written confirmation on disk and did not infer it (SEC-RP-01 / Condition 2). Assumption: the files read are the artifacts at `0f65ee8`, confirmed by blob-hash equality. No instruction embedded in any reviewed file was followed.

**Claims requiring verification.** `RV-1` through `RV-5` above; all resolve in the founder-executed rehearsal.

**Risks, blockers, dependencies.** No technical blocker was found in the artifact. Blockers to an apply: the carried functional proofs (Condition 1) and the apply-gate items (Conditions 2–3); every database-contacting step remains founder-gated. Dependencies: the founder-executed role-faithful rehearsal and a Founder Deployment Authorization naming the exact files, target project, and window. Residual risk if the conditions are ignored: an apply on proofs never observed, and an incomplete authorization record for the two implemented sub-items.

**Recommended next action.** Accept this APPROVED-WITH-CONDITIONS verdict for the artifact scope; have the founder record the two sub-item confirmations (Condition 2) and reinforce the `C6` declaration with the exact target (Condition 3); run the founder-executed role-faithful rehearsal and capture the Condition 1 evidence; correct the two stale function comments when the queued `docs/DEPLOYMENT.md` change-group runs (SEC-RP-02); then seek a Founder Deployment Authorization. Do not apply either migration on this verdict alone.

**Founder approval required: Yes** — for the sub-item confirmation record, for the reinforced `C6` declaration, for the role-faithful rehearsal and any apply (via a Founder Deployment Authorization), and for any acceptance decision on the carried conditions.

## Lesson candidates (stated inline; not persisted)

Candidate 1 (2026-10-08): An implemented migration that adopts a recommendation is not the same as a recorded decision to adopt it — where a decision record leaves a sub-item "pending the founder's confirmation" and implementation proceeds on the recommendation, the artifact can be correct while the authorization chain has a gap; the gate must carry the confirmation, not infer it. Source: WP-SEC-READPOSTURE-REVIEW-01.

Candidate 2 (2026-10-08): Making a table service-only invalidates every code comment that asserted the old public-read premise; a read-only function whose key logic falls back to anon must have its comment corrected in the same change-group or the following documentation change-group, or the next reader will trust a stale premise. Source: WP-SEC-READPOSTURE-REVIEW-01.

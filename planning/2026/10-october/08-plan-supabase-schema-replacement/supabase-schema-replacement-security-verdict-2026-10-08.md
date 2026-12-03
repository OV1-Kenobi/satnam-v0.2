---
type: review
date: 2026-10-08
project: satnam-v0.2
status: complete
tags: [supabase-schema, migrations, security-review, rls-posture, live-database, satnam-v0.2]
---

# Security Verdict — Supabase Schema Replacement Plan (WP-SEC-SCHEMA-PLAN-REVIEW-01)

Independent Security-Agent review of the Engineering-Lead plan `supabase-schema-replacement-plan-2026-10-08.md` and of the eleven migrations `001`–`011` it proposes to apply to a live Supabase database. This is the mandatory security gate before any live database change.

## Verdict

**APPROVED-WITH-CONDITIONS — for the plan as a planning artifact.** The plan may proceed to the read-only pre-check and the disposable-copy rehearsal. The plan is well-constructed, executes nothing, and correctly refuses to authorise a live change.

**The live apply of migrations `001`–`011` is NOT approved and remains BLOCKED** until conditions C1–C11 below are closed. This verdict is not risk acceptance; only the founder accepts risk, in writing.

Severity mapping note: the role taxonomy is Approved / Conditional / Blocked. This verdict is the Conditional equivalent required by the Work Package's wording. No validated Critical finding was identified. Two Medium issues break shipped functionality after apply (F-01, F-02) and one Medium privacy issue broadens data exposure (F-03).

## Assessed scope and artifact identity

Artifact under review: `C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\10-october\08-plan-supabase-schema-replacement\supabase-schema-replacement-plan-2026-10-08.md` (353 lines, read in full).

Migrations assessed: all eleven SQL files in `C:\Users\ov1kn\Documents\satnam-v0.2\database\migrations\` (`001_v2_schema.sql` through `011_bot_audit_log.sql`), read in full in the working tree.

Repository state: the plan pins the tree at commit `e31bd39`; the state map was written at `7cb91ff`. I did not run git; my reads are from the working tree as it stands this session. The migration files I read are the artifact I assessed.

Surfaces covered: migration semantics, drop-versus-additive data-loss risk, idempotency, schema/code desynchronisation, RLS posture, privilege and SECURITY DEFINER surface, secrets handling, pre-check and rehearsal safety, rollback completeness, and unstated risks of applying `001`–`011` to a database of unknown state.

Surfaces not covered / limitations: no database contact of any kind, so the live applied state is unverified — that is precisely the plan's pre-check (its RV9), and it remains open. No deterministic scanner was run against the live database; the deterministic evidence used is full-file reads of the reviewed artifacts plus repository greps. No `.env` was opened and no credential was handled.

## Tools used

Read tool for full-file reads of the plan, AGENTS.md, the role file, the runtime mirror, both security policies, the findings ledger, all eleven migrations, the two named inventory artifacts, the state map, `netlify/functions/issuer-registry.ts`, `netlify/functions/register-identity.ts` (relevant regions), `docs/DEPLOYMENT.md` §3.2, `scripts/check-invariants.mjs`, and `package.json`. Grep tool for column/call-site verification and a credential-pattern scan over the migrations. No scanner binary, no network, no database.

## Findings

**F-01 (Medium — validated): the migration-002 `issuer_registry` DDL is disjoint from the shipped function. This is real, and it defeats the plan's stated objective for that table.**

Evidence: migration `002` creates `issuer_registry` with columns `issuer_pubkey`, `name`, `type`, `base_url`, `is_active`, `added_by_pubkey`, `created_at`, `updated_at` (lines 149–159). `netlify/functions/issuer-registry.ts` reads `pubkey, name, about, capabilities, credential_types, metadata, created_at, updated_at` (line 144), filters on `.eq('pubkey', ...)` (line 145), and upserts on `onConflict: 'pubkey'` (lines 298–312). The two column sets do not intersect on the key column at all. The legacy block in `docs/DEPLOYMENT.md` §3.2 (lines 131–142) creates the *code* shape, not the migration shape.

Reproduction path: read both files; or, in the disposable rehearsal, GET and POST `/issuer-registry` against a `001`–`011`-built database and observe the failure (expected: HTTP 500 on GET from the unknown-column filter, and HTTP 500 on POST from the upsert conflict target that does not exist). I did not execute this; the column mismatch is a verified fact from direct reads.

Security impact: if `CREATE TABLE IF NOT EXISTS` no-ops against a pre-existing code-shaped table, the migration "succeeds" while the applied schema silently diverges from the committed, reviewed artifact — so the reviewed artifact and the deployed artifact are not the same thing (production-change-policy §1 exact-match). If the migration shape does take effect, the shipped endpoint is broken. Either way, applying as written does not achieve "bring the live database to the committed v0.2 schema" for this table. The plan flags this in §3/§8/§11 (its RV2) but records it as a decision, not a gate.

**F-02 (Medium — validated): `register-identity.ts` selects a column the target schema does not have, and fails closed with a 500 — so every registration breaks after apply, and the plan's own verification would not catch it.**

Evidence: migration `001` defines `username_reservations` with `reserved_by_pubkey` (lines 140–145); no later migration adds `pubkey`. `register-identity.ts` selects `pubkey, expires_at` (line 1340) and returns `errorResponse(500, ...)` if the select errors (lines 1345–1348). The legacy block in `docs/DEPLOYMENT.md` §3.2 (line 124) defines `username_reservations.pubkey`, which is why the code works against the legacy shape and cannot work against the committed v0.2 shape.

The plan and the inventory characterise this as "the 409-reserved branch is unreachable; rely on `23505`". That characterisation is wrong in the direction that matters: the code does not skip the reservation check — it errors on it and returns 500, before the insert that would raise `23505`. The plan's §8 assertion 2 would *confirm* the target shape has `reserved_by_pubkey` and not `pubkey`, i.e. the verification would pass while the core registration flow is broken.

Reproduction path: apply `001`–`011` to the disposable database and exercise a registration, or issue the equivalent PostgREST select `select=pubkey,expires_at` on `username_reservations`. I did not execute this; the column-name mismatch is verified by direct read, and the 500 consequence is a direct code-path reading. Confirm empirically in the rehearsal — see C2.

**F-03 (Medium — validated): the public-read RLS policies on `groups`, `group_members`, and `agent_profiles` expose tenant and social-graph data to any holder of the anon key, with no shipped public read path to justify it.**

Evidence: migration `002` creates `groups_public_read`, `gm_public_read`, `ap_public_read`, `ir_public_read` and the `001`-era `nip05_public_read` / `la_public_read`, all `FOR SELECT USING (true)` (002 lines 174–197; 001 lines 187–205). Every shipped function read uses the service-role key (`issuer-registry.ts:43`; inventory §2.1 records the function surface). No shipped public/anon read path exists for `groups`, `group_members`, or `agent_profiles`.

Security impact: applying these migrations to a database that does not yet have these tables (any non-v0.2 shape) *introduces* anonymous read of group charters, membership lists with roles, and agent profile metadata. That is a privacy and tenant-boundary exposure. The plan applies its own criterion — "a public-read policy on a table that nothing in the shipped function surface reads publicly is an unnecessary exposure" — to the NFC mirrors only, and does not apply it to the group tables. The criterion should be applied consistently.

**F-04 (Low — validated): `cleanup_expired_reservations()` is `SECURITY DEFINER` without a pinned `search_path` and with default PUBLIC execute.**

Evidence: migration `001` lines 238–247 create it `SECURITY DEFINER` with no `SET search_path`, and no `REVOKE EXECUTE ... FROM PUBLIC`. In PostgreSQL, EXECUTE on a new function defaults to PUBLIC, so `anon`/`authenticated` can call it; the unpinned `search_path` is the classic SECURITY-DEFINER hijack class. Impact is bounded today (the function only deletes expired rows; on Supabase anon cannot create schemas to exploit a hijack), but it is a hardening defect that the plan does not mention and the migrations carry as-is. Recommended: pin `SET search_path = public` and `REVOKE EXECUTE ... FROM PUBLIC` with an explicit grant to `service_role`, matching the `007` `increment_rate_limit` precedent.

**F-05 (Low — validated): `004` does not remove `001`'s global `UNIQUE(username)` on `nip05_identifiers`, so the categorizer design cannot actually hold the same username under different prefixes/roots.**

Evidence: `001` declares `username TEXT NOT NULL UNIQUE` (line 28). `004` drops `idx_nip05_username_domain` (which does not exist) and adds the partial index `idx_nip05_unique_per_categorizer` (lines 47–48), but never drops the `001` inline unique. Both therefore exist after a clean apply. `nip05-resolver`/`register-identity` behaviour and the plan's §8 assertion 3 (which only checks that the partial index exists, not that the residual global unique is gone) would not surface this. The practical effect is that a username claimed under `my.` cannot be claimed under `our.` — a functional defect with a mild squatting flavour; recording it so the founder does not discover it later as a "the categories don't work" bug.

**F-06 (Medium — validated): the mandatory pre-check's row-count query can fail to produce the data-loss evidence it exists to produce.**

Evidence: plan §5 twelfth query is one `UNION ALL` over five named tables. If any one of them is absent (a partial apply, or a v0.2-shaped database where a legacy table never existed), the whole statement errors with "relation does not exist" and no counts are returned — so the single most important input for the section-3 data-loss decision can be silently missing. Recommended: run each count separately or wrap each in a tolerant construct, so a missing table yields "absent" rather than voiding the check.

**F-07 (Medium — validated): the rehearsal environment as specified can be non-faithful, so the RLS and privilege assertions may not be testable.**

Evidence: migrations `007`, `010`, and `011` execute `REVOKE ALL ON TABLE ... FROM anon, authenticated` (007 line 75; 010 lines 423–426; 011 line 154), and the RLS policies are written against Supabase's `anon`, `authenticated`, and `service_role` roles. The plan offers "a local Postgres instance in Docker" as one rehearsal option. A vanilla Postgres image has none of those roles, so those statements error and the RLS posture cannot be exercised as it will exist on Supabase. Either the rehearsal must use a real throwaway Supabase project, or the local instance must pre-create the Supabase role set and default privileges before the migrations run.

**F-08 (Medium — open item referred to Security): `sign_event_audit` append-only is intent-only; nothing in DDL prevents UPDATE or DELETE.**

Evidence: migration `011` lines 59–63 state the append-only intent explicitly and record that enforcement is referred to the Security Agent and "remains intentionally unimplemented". Because the audit table is described as evidence of sign-event decisions, and because `service_role` bypasses RLS, an UPDATE/DELETE-capable path (compromised function, or an operator mistake) can silently rewrite or erase the audit trail. My recommendation: add a `BEFORE UPDATE OR DELETE` trigger on `sign_event_audit` that raises an exception, giving tamper-evidence against any caller that is not the table owner; if the founder prefers application-only enforcement, record that as an explicit written acceptance. This is a recommendation on an item the 2026-09-29 resolution referred to me; the founder decides.

**F-09 (Low/Medium — validated): the plan's assertion 10 leans on the CI S1 invariant, but the invariant checker passes vacuously on a Windows host without Unix `grep`/`find`.**

Evidence: `scripts/check-invariants.mjs` builds shell commands (`grep -rn ...`, `find ...`) and returns `''` on *any* error including command-not-found (lines 51–69, 88–102); a `''` result is then treated as "no matches → pass" (the S1 body is lines 127–144). On this Windows machine the state map already records the "`check-invariants.mjs` Windows vacuous-pass defect". The plan says assertion 10 is "also confirm by inspection", so it is partly hedged, but the sentence "which the S1 CI invariant already checks in the pipeline" should not be relied on without confirming the CI runner is a Unix runner on which S1 actually executed (not skipped). My own independent check: no migration file contains a key-material column, and a credential-pattern grep over `database/migrations` returned no matches. So S1 holds for the reviewed artifacts on direct evidence; the CI claim is the weak link, not the invariant.

**F-10 (Info): the plan's migration inventory contains a minor factual slip.** It says migration `001` "creates the first four RLS policies"; `001` creates six (`nip05_public_read`, `nip05_service_write`, `la_public_read`, `la_service_write`, `rl_service_only`, `ur_service_only`). No security consequence; noted so the inventory is not copied forward as authoritative.

**F-11 (Low — validated): migrations `008`, `009`, `010`, and `011` carry "DO NOT APPLY" banners and are recommended for live apply.** Their own headers require an explicit founder promotion gate. The plan acknowledges the 010/011 promotion confirmation as an open founder item; the same gate applies to 008/009, which the plan's section-2 inventory does not call out as carrying the banner. Condition C6.

## Answers to the nine review questions

**1. Drop-versus-additive.** The plan's analysis is correct on the mechanism: option B as literally stated cannot succeed, because `001` assumes its own `CREATE TABLE` produced the v0.2 columns — against the legacy shape, `CREATE TABLE IF NOT EXISTS` no-ops and the first unguarded `ALTER TABLE ... ADD CONSTRAINT` fails (for `lightning_addresses`, on `min_sendable_msats`; for `username_reservations`, on `reserved_by_pubkey`). The mandatory pre-check and the verified pre-apply snapshot are the right controls, and the plan states the preserve-artifact rule correctly (snapshot before the first drop, verified as restorable, not merely taken). Two adequacy gaps: the row-count control can void on a missing table (F-06), and the snapshot's restore test is specified but the plan leans, for the "real rollback", on a snapshot it marks only [REQUIRES VERIFICATION] for the free-tier retention (see C9). Data-loss risk is real and bounded only by the pre-check and the snapshot, both of which are correctly made mandatory.

**2. Idempotency finding: confirmed.** I read all six cited files. `001` has eight unguarded `ADD CONSTRAINT`, two unguarded `CREATE TRIGGER`, six unguarded `CREATE POLICY`; `002` has six unguarded `ADD CONSTRAINT`, four unguarded `CREATE TRIGGER`, twelve unguarded `CREATE POLICY`; `008` has five unguarded `CREATE POLICY`; `009` has one unguarded `CREATE POLICY` (its constraints are drop-then-add and therefore re-runnable); `010` has many unguarded `ADD CONSTRAINT`, four unguarded `CREATE POLICY`, two unguarded `CREATE TRIGGER`; `011` has many unguarded `ADD CONSTRAINT` and one unguarded `CREATE POLICY`. `004`, `005`, `006`, and `007` are effectively re-runnable, as the plan states. Operational risk: a second application over a database that already has any of those objects aborts at the first collision; each file is in its own `BEGIN;`/`COMMIT;`, so the abort is per-file and clean, but "just re-run them" is not a strategy, and a partial corpus (for example a stop after `003`) leaves four stray tables that the final schema does not want. The plan's operational risk statement is accurate and I confirm it.

**3. The `002` `issuer_registry` mismatch: confirmed** — see F-01. Security impact: it desynchronises a live function from the DDL. The worst case is not data theft but a broken endpoint and an applied-schema-versus-reviewed-schema divergence that undermines exact-match traceability. Treated as a gate (C1), not a footnote.

**4. RLS posture.** Enabled on every table in `001`–`011`. Service-role-only by absence of any policy: `nip98_seen_events` (`005`) and `rate_limit_counters` (`007`). Service-role-only by an explicit `*_service_only` policy: `username_reservations`, `rate_limits`, `group_invitations`, `agent_spend_policies`, `agent_delegation_constraints`, `nfc_backups`, `frost_mfa_bindings`, and all four `010` tables plus `sign_event_audit` (`011`). Public-read (`USING (true)`): `nip05_identifiers`, `lightning_addresses`, `groups`, `group_members`, `agent_profiles`, `issuer_registry`, and (as committed) `nfc_issuer`, `nfc_cards`. No policy grants `anon`/`authenticated` any broader access than these public reads. The `service_role` claim-check inside each policy is belt-and-braces over the `REVOKE`s, and the plan's [REQUIRES VERIFICATION] on that legacy `request.jwt.claims` pattern is appropriate but not load-bearing, because `service_role` bypasses RLS in Supabase. My stance on the carried open item: **agree with the plan's recommendation to tighten `nfc_issuer` and `nfc_cards` to service-only** — no shipped public read path exists, and `nfc_cards` carries `uid`, `owner_pubkey`, and `group_id`, which are tag-identity and ownership data that should not be anonymously enumerable; a restricted view over active, published fields is the right shape if discovery is ever needed. **I extend the same reasoning to `groups`, `group_members`, and `agent_profiles`** (F-03): either tighten them or record the founder's explicit acceptance of public read. Condition C3.

**5. Privilege surface.** No `GRANT` to `anon` or `authenticated` anywhere in `001`–`011`. `007` grants EXECUTE on `increment_rate_limit` to `service_role` and revokes it from PUBLIC (correct, with `SET search_path = public`). `007`, `010`, and `011` revoke all table privileges from `anon` and `authenticated`. The one privilege defect is `cleanup_expired_reservations` in `001` (F-04): `SECURITY DEFINER`, unpinned `search_path`, default PUBLIC execute. The service-role-only paths for the operational and authority tables are otherwise correct.

**6. Secrets handling.** The plan keeps every credential founder-only and explicitly forbids any agent from opening `.env` or handling the service-role key or the database password; the recommended application method (manual, founder-executed, one file at a time in the SQL editor) needs no agent-held credential. I confirmed no migration file contains a credential or key material (credential-pattern grep over `database/migrations` returned no matches; no key-material column exists in any of the eleven files). **No path in the plan requires an agent to hold a credential**, and none should be created: the pre-check, the rehearsal, and the apply all stay founder-executed, and the agent works only from output the founder hands back. Reaffirmed as condition C11.

**7. Pre-check and rehearsal safety.** Both are specified safely in principle: the pre-check is SELECT-only against catalogs (no data content, row counts kept local and out of Git), and the plan states plainly that no live apply may happen before the rehearsal passes. Two refinements are required before they can be trusted as controls: make the row-count query tolerant of absent tables (F-06), and make the rehearsal environment role-faithful to Supabase (F-07). Neither is a live-mutation hazard; both are evidence-integrity gaps.

**8. Rollback.** The plan is honest that `001`–`011` are forward-only with no DOWN blocks, that the per-migration reverse path is manual and must be rehearsed, and that the true rollback for a data-bearing database is the pre-apply snapshot. The per-migration reverse order is sound (it correctly sequences `nfc_backups` before `nfc_cards`, and drops the `010` helper function and the `006` status column). What is not reversible is stated clearly: data written after the snapshot, transformed or dropped first-version rows, and point-in-time RLS/grant state. The one material gap is that the snapshot's restorability depends on the project plan's backup retention, which the plan marks [REQUIRES VERIFICATION] — that must be closed before apply (C9), and the manual `pg_dump` should be the relied-upon artifact rather than platform backups.

**9. Unstated risks of applying to a database of unknown or partial state.** Beyond the items above: (a) the plan's section-8 verification is schema-shape-only and would pass while `issuer-registry` and `register-identity` are broken — no functional smoke test is in the acceptance criteria; add one (C1, C2). (b) The residual global `UNIQUE(username)` (F-05) and the absence of a functional check means "shape matches" is not "behaviour matches". (c) If the live database is already partially v0.2-shaped, `001` aborts partway per-file; the plan's applied-state record is the mitigation, but the record must reflect the *actual* applied shape including divergences (C7). (d) The plan's assertion 1 counts 22 tables; `issuer_registry` can be one of the 22 while having the wrong shape, so the count is not a correctness signal.

## Conditions (all must close before any live apply)

**C1 — Reconcile or accept `issuer_registry` before apply.** Land a reconciling migration (for example `012`) that aligns `issuer_registry` with the shipped function's columns, or obtain the founder's written acceptance that the endpoint is intentionally non-functional after apply. Owner: Engineering Lead → Implementation. Re-verification: run `issuer-registry` GET and POST against the rehearsal database and record a pass, or record the written acceptance.

**C2 — Reconcile or accept the `register-identity` reservation column before apply.** Confirm empirically in the rehearsal whether the registration path returns 500 on the `username_reservations` select; if it does, fix it (a reconciling migration or a separate code change-group) before live apply. Owner: Engineering Lead → Implementation. Re-verification: a registration smoke test against the rehearsal database, output captured.

**C3 — Founder decision on the read posture of every public-read table, in writing.** Decide `nip05_identifiers`, `lightning_addresses`, `groups`, `group_members`, `agent_profiles`, `issuer_registry`, `nfc_issuer`, `nfc_cards`. My recommendation: service-only wherever no shipped public read path exists (all of them, since the shipped functions use the service-role key); keep `nip05_identifiers` public only if the published NIP-05 document requires it. Re-verification: the captured `pg_policies` output matches the written decision.

**C4 — Make the pre-check data-loss query robust.** Run the five table counts per-table or in a tolerant form so an absent table yields "absent" rather than voiding the check. Owner: Engineering Lead. Re-verification: the pre-check output shows a count or an explicit "table absent" for each of the five tables.

**C5 — Make the rehearsal environment role-faithful.** Use a real throwaway Supabase project, or pre-create `anon`, `authenticated`, and `service_role` with Supabase-equivalent default privileges, before running `001`–`011`. Re-verification: the rehearsal log shows all eleven migrations applied with zero errors and the RLS/privilege assertions executed.

**C6 — Founder lifts the promotion gate on `008`–`011`.** Record the explicit decision that the "DO NOT APPLY" banners on `008`, `009`, `010`, and `011` are lifted for this apply. Re-verification: the recorded decision names the four files.

**C7 — Record the actual applied shape, including divergences.** After apply, the applied-state record must state the real shape of `issuer_registry` and any other table whose applied shape differs from the committed migration. Re-verification: assertion 12 produces a recorded result, not a skipped item.

**C8 — Base the S1 assertion on direct evidence.** Do not rely on the CI invariant alone for assertion 10; use the direct key-material query plus independent inspection, and confirm the CI runner executed S1 non-vacuously. Re-verification: the query returns zero rows and the inspection is recorded.

**C9 — Snapshot verified restorable before apply.** The pre-apply `pg_dump` must be proven restorable in the rehearsal, and the live project's backup/retention behaviour must be confirmed (the plan's [REQUIRES VERIFICATION]). Re-verification: restore-test evidence captured.

**C10 — Append-only decision for `sign_event_audit`.** Founder decides DDL-enforced append-only (my recommendation: a `BEFORE UPDATE OR DELETE` trigger that raises) versus written acceptance of application-only enforcement. Re-verification: the decision is recorded and, if DDL enforcement is chosen, the trigger is present.

**C11 — Credential boundary reaffirmed.** No agent opens `.env` or handles the service-role key or any database password at any step; the pre-check, rehearsal, and apply are founder-executed, and the agent works only from founder-provided output. Re-verification: the apply record names the founder as the sole executor.

## Risk-acceptance items requiring a founder decision

Each of F-01, F-02, F-03, and F-08 can in principle be closed either by remediation or by the founder accepting the residual risk in writing. I recommend remediation for F-01 and F-02 (they break shipped functionality and the plan's objective), remediation or documented acceptance for F-03 and F-08, and remediation for F-04 and F-05 (cheap, and they remove latent defects before the schema is frozen). I state the recommendations; the founder makes the decisions.

## Claims requiring verification

**RV-A** — the exact PostgREST error and HTTP status produced by `register-identity`'s `pubkey` select against the target `username_reservations` (F-02); resolve by the C2 rehearsal smoke test.

**RV-B** — whether the live database is already partially v0.2-shaped, first-version-shaped, or something else (the plan's RV9); resolve only by the pre-check.

**RV-C** — the live Netlify/Supabase project plan's backup retention and restorability (plan §7); resolve by founder confirmation and a restore test.

**RV-D** — whether the CI S1 invariant ran on a Unix runner non-vacuously for the reviewed commit (F-09); resolve by inspecting the CI run log.

**RV-E** — the live behaviour of the `current_setting('request.jwt.claims', true)` service-role pattern on the target Supabase version (plan §9); resolve in the rehearsal.

## Carrier fields

**Deletion disposition.** This review deletes, removes, hides, or quarantines nothing. The plan's clean-slate path would delete rows from five named first-version tables on the live database; that disposition is "delete-from-live-database", it is named and not executed, and it is correctly made conditional on founder written confirmation that the contents are disposable plus a verified pre-apply snapshot. No destructive wording in this verdict authorises a deletion.

**Preserve artifact.** This review creates none (it is non-destructive). The plan's required preserve artifact is the pre-apply `pg_dump` (schema plus data), verified restorable, created before the first drop; condition C9 makes that a gate. The existing code preserve at `preserve/satnam-seven-stack-2026-09-28` (`ad39d7a`) preserves code, not database data, and is not a substitute.

**Findability.** This verdict is at `C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\10-october\08-plan-supabase-schema-replacement\supabase-schema-replacement-security-verdict-2026-10-08.md`; the checkpoint is in the same folder. Both are in the project's own planning tree under the correct day-led folder (`08-plan-supabase-schema-replacement`). Searchable terms: the tags above plus the finding IDs and condition IDs.

**Commit evidence.** No commit was created and no push occurred. The task explicitly prohibits commits; this is a review-only Work Package. No file was edited except the checkpoint and this verdict.

## Out-of-scope prohibitions — confirmation

No database contact of any kind was made (no SQL, no Supabase client, no `psql`, no PostgREST). No `.env` file was opened. No credential, key, token, or database password was requested, read, stored, or exposed. No file was edited except the checkpoint and this verdict. No commit and no push occurred. No process was spawned; `childPids` is empty.

## Required Output Format

**Objective.** Independently review the Engineering-Lead plan to bring the live Supabase database to the Satnam v0.2 schema, and return one verdict with named conditions as the mandatory security gate before any live database change.

**Inputs used.** The plan under review (read in full); AGENTS.md; the Security Agent role file and its runtime mirror; `context/security/agent-and-skill-security-policy.md`; `context/security/production-change-policy.md`; `security/findings-ledger.md`; all eleven migrations `001`–`011` (read in full); `wp-eval1-data-inventory.md`; `wp-eval4-nip-minimal-placement.md`; the 2026-10-08 repository state map; and, for independent verification, `netlify/functions/issuer-registry.ts`, `netlify/functions/register-identity.ts`, `docs/DEPLOYMENT.md` §3.2, `scripts/check-invariants.mjs`, and `package.json`.

**What I found.** The plan is sound as planning and executes nothing, but the live apply it describes is not safe as written. Two Medium findings break shipped functionality after apply — the `issuer_registry` DDL/code disconnect (confirmed) and a `register-identity` reservation-column mismatch the plan mischaracterises — and one Medium finding broadens anonymous read of group and membership data. The idempotency finding is confirmed. The rollback and secrets postures are largely sound. Eleven conditions must close before any live apply; the verdict is APPROVED-WITH-CONDITIONS for the plan and BLOCKED for the apply.

**Assumptions and conflicts.** Assumption: the eleven files I read are the artifact the plan intends to apply (the plan says so; I did not run git). Conflict surfaced, not reconciled: the brief describes the live schema as first-version, while the `006`/`007` headers say they were applied out-of-band and earlier analysis records a founder correction that a `001`–`014` set ran; the pre-check is the resolver, and I did not resolve it by inference. Conflict surfaced: the plan's and inventory's RV1 characterisation ("branch unreachable") conflicts with the code path, which returns 500 on the select error (F-02).

**Claims requiring verification.** RV-A through RV-E above.

**Risks, blockers, dependencies.** Blockers to the live apply: C1–C11. Dependency: the pre-check is itself live contact and founder-gated; the rehearsal needs credentials, so it is founder-executed. Highest residual risk if the conditions are ignored: a partially applied or desynchronised schema on a production database with the registration and issuer endpoints broken.

**Recommended next action.** Approve the plan to proceed to the pre-check and the rehearsal; do not authorise any live apply until C1–C11 close. Resolve the `issuer_registry` and `register-identity` reconciliations (C1, C2) before the rehearsal so the rehearsal tests the shape that will actually be applied.

**Founder approval required: Yes** — for the plan, for the read-only pre-check (live contact), and for any future application of migrations to the live database. This review itself required no founder approval to perform.

## Lesson candidates (stated inline; not persisted)

Candidate 1 (2026-10-08): A "bring the schema to the committed files" task is not complete when the shape diff passes; a migration set can be shape-consistent and still break a shipped function through a single column-name mismatch, so the verification set must include a functional smoke test of every shipped read/write path, not only catalog shape. Source: WP-SEC-SCHEMA-PLAN-REVIEW-01.

Candidate 2 (2026-10-08): When a plan inherits a "write-dead / branch unreachable" Requires-Verification from an earlier assessment, re-verify it at the code-path level before relying on it; an erroring select that returns 500 is not an unreachable branch, and the inheritance of the error silently propagated into the verification design. Source: WP-SEC-SCHEMA-PLAN-REVIEW-01.

Candidate 3 (2026-10-08): A rehearsal environment for Supabase migrations must be role-faithful (anon/authenticated/service_role) or the REVOKE and RLS statements give false failures and the posture assertions cannot be tested; name the environment's role prerequisite explicitly in any migration rehearsal SOP. Source: WP-SEC-SCHEMA-PLAN-REVIEW-01.

Candidate 4 (2026-10-08): Invariant checkers that shell out to Unix `grep`/`find` and swallow errors pass vacuously on Windows; do not cite such a checker as pipeline evidence on a non-Unix host without confirming the command ran. Source: WP-SEC-SCHEMA-PLAN-REVIEW-01.

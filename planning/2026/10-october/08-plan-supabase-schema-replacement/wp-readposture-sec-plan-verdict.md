---
type: review
date: 2026-10-08
project: satnam-v0.2
status: complete
tags: [security-verdict, plan-review, read-posture, service-only, rls-policy-drop, append-only, sign-event-audit, migration-013, migration-014, satnam-v0.2, WP-SEC-READPOSTURE-PLAN-REVIEW-01]
---

# Security Plan Review Verdict — WP-SEC-READPOSTURE-PLAN-REVIEW-01

Independent Security-Agent review of `read-posture-and-append-only-change-plan-2026-10-08.md` (Work Package `WP-EL-READPOSTURE-01`), the change plan that proposes migrations `013_read_posture_service_only.sql` and `014_sign_event_audit_append_only.sql`. This is the mandatory security plan review before those two migrations may be implemented.

## Verdict

**APPROVED-WITH-CONDITIONS — for the two migrations as designed.**

The DDL is correct, minimal, correctly scoped, reversible, and cap-safe, and the security direction is sound (it removes anonymous read and strengthens audit integrity). The policy enumeration in the plan is confirmed by my own independent count. No Critical or High finding was identified, and neither migration introduces a new exposure.

**The plan must not proceed to implementation as written** until the conditions below close, because the plan's stated premise — that the founder has already adopted "Decision 5 Option A" (service-only read posture, and DDL-enforced append-only) — is **not evidenced in the on-disk artifacts**. The founder decision surface still reads `status: awaiting-founder-review` and presents Option A as the recommendation, and the founder decision record contains no read-posture or append-only adoption. `C3` and `C10` therefore remain OPEN; migration `013` is the *enactment* of a decision, not the decision itself.

This verdict is not risk acceptance. Only the founder accepts risk, in writing, recorded in the findings ledger.

## Assessed scope and artifact identity

Artifact under review: `C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\10-october\08-plan-supabase-schema-replacement\read-posture-and-append-only-change-plan-2026-10-08.md` (424 lines, read in full), repo `C:\Users\ov1kn\Documents\satnam-v0.2`, HEAD `2ab71bb7bca02c653c9c13908cf49b75d9795f56` (short `2ab71bb`), branch `master`. Working tree confirmed: the only tracked changes are untracked planning files; no tracked file is modified.

Also read in full for this review: the two prior Security verdicts (v1 `supabase-schema-replacement-security-verdict-2026-10-08.md`; v2 `...-verdict-v2-2026-10-08.md`); the post-implementation `wp-reconciliation-sec-verdict.md` (SEC-RECON-01/02); `founder-decision-surface-satnam-v02-live-gate-v2-2026-10-08.md`; `founder-decision-record-2026-10-08.md`; all twelve migrations `001`–`012`; all eight deployable Netlify functions; all three `_lib` helpers; `netlify.toml`; and the Company OS governance set (AGENTS.md, the Security Agent role file, both security policies, the findings ledger).

Surfaces covered: the `CREATE POLICY` enumeration and the surviving/dropped disposition; the code confirmation that no shipped read path depends on a dropped policy; the `nip05_public_read` rider; `013` DDL safety and rollback; `014` DDL safety, re-run safety, rollback, and the two named FK-cascade consequences; the S9 and S8 caps; new risk introduced; and the `C6` gate-lift declaration.

Surfaces not covered / limitations: no database contact of any kind, so the applied shape, the empirical anon-denial behaviour, and the trigger's runtime behaviour remain unverified — the founder-executed role-faithful rehearsal resolves them. No deterministic scanner binary was run; the deterministic evidence is full-file reads, repository greps, and `git`/`node` reads performed this session. Supabase's default privilege grants to `service_role` (relevant only to the `TRUNCATE` residual, RP-04) are not verifiable without database contact and are carried as `[REQUIRES VERIFICATION]`.

## Tools used

Read tool for full-file reads of the plan, the verdicts, the founder decision surface and record, all twelve migrations, all eight functions, all three `_lib` helpers, `netlify.toml`, and the governance set. `rg` (ripgrep) for the `CREATE POLICY` / `FOR SELECT USING (true)` / `DROP TABLE` enumeration over `database/migrations`, and for `.from(...)`, `.insert(`, `.update(`, `.upsert(`, `.delete(`, `sign_event_audit`, and Supabase/anon-key references across the repository. `git` plumbing (`rev-parse`, `ls-files`, `status`) for artifact identity and the `013`/`014` collision check. `node` for the direct `package.json` dependency count. No scanner binary, no network, no database, no Supabase CLI.

## Findings

**RP-01 (Medium — plan premise; C3 is not closed): the plan asserts a written founder adoption of the read posture that no artifact records.**

The plan states (sections 1, 2, 6, 7, 17) that the founder "adopted Decision 5 Option A" and that "the written decision is the founder's adoption of D5 Option A recorded in the decision surface and the decision record". I read both documents. The founder decision surface `founder-decision-surface-satnam-v02-live-gate-v2-2026-10-08.md` carries `status: awaiting-founder-review` and, at its Decision 5 first item, presents Option A as "The recommendation is Option A, service-only" — a recommendation, not a recorded decision. The `founder-decision-record-2026-10-08.md` records Decision 1 (greenfield) and "Decisions 2–5 — Four practices adopted" — but those four are the adopted *practices* (functional smoke test, re-verify inherited dead-code characterisations, role-faithful rehearsal, the Windows-vacuity caveat), not the decision surface's Decision 5 (the three data-posture choices). There is no read-posture adoption in the record. The most recent Security verdict on the same folder, `wp-reconciliation-sec-verdict.md`, still lists "C3 + C12 — the founder read-posture decision ... Not enacted here, correctly" among the conditions carried open.

Impact: on the evidence on disk, `C3` remains open and the plan's justification for `013` rests on an adoption that has not been recorded. This is an authorization-gate defect, not a data-exposure defect — the plan itself still asks for founder approval and `013` is `waiting-founder-approval` — but an uncorrected reviewer could read the plan as if `C3` were already satisfied. Condition `C-RP-1`.

Note: it is possible the adoption exists in a conversation not captured in these artifacts; I record what the artifacts show and require the written record rather than inferring the decision.

**RP-02 (Medium — plan premise; C10 is not closed, and the cascade trade has no recorded founder acceptance): the plan asserts the founder adopted DDL-enforced append-only and treats the two FK-cascade consequences as "accepted".**

The same evidence gap applies to the append-only choice. The decision surface's Decision 5 third item states the recommendation ("the recommendation is a `BEFORE UPDATE OR DELETE` trigger that raises"); the founder record does not contain that adoption; `C10` is carried open in `wp-reconciliation-sec-verdict.md`. The plan's own text (section 7) labels the two cascade consequences "latent, named, and accepted under the founder's DDL-enforced choice", and section 16 says they are "named and accepted". No agent may accept risk on the founder's behalf, so "accepted" must be replaced by an explicit, recorded founder acknowledgement of the two named consequences before `014` is implemented. Condition `C-RP-2`.

**RP-03 (Low — verification-spec precision): AC-3's "the 24 in section 5" service policies is wrong for the post-`004` state; only 20 survive.**

The plan correctly applies the 12→8 correction to the public-read set (four `003`-era public-read policies die with their tables when `004` drops them `CASCADE`), but it does not apply the same correction to the service-policy set. My count: `001` creates 4 service policies, `002` creates 7, `003` creates 4 (all on the four tables `004` drops `CASCADE`), `008` creates 3, `009` creates 1, `010` creates 4, and `011` creates 1 — 24 in total created, but only **20 survive** the full `001`–`013` apply. AC-3 as written would have the rehearsal assert a set that cannot fully exist. Correct the count to 20 (and adjust section 5's "the 24 service-write and service-only policies stay untouched" to "the 20 surviving"). No security consequence; a verification-integrity correction. Condition `C-RP-3`.

**RP-04 (Low — residual on the append-only guarantee): the `014` trigger does not stop `TRUNCATE`, so the plan's stated guarantee is slightly narrower than "cannot erase the audit trail".**

`BEFORE UPDATE OR DELETE ... FOR EACH ROW` row triggers do not fire on `TRUNCATE`, which removes all rows in one operation. The plan's headline claim is that a DML-capable path "cannot silently rewrite or erase the audit trail through normal DML". `anon` and `authenticated` already cannot `TRUNCATE` (`011` executes `REVOKE ALL ON TABLE sign_event_audit FROM anon, authenticated`), so the residual is limited to the table owner (the apply user) and possibly `service_role` if Supabase's default grants confer `TRUNCATE` on it. This is strictly an improvement over `011`'s intent-only state, so it is not a regression; but the guarantee should be made precise. Either confirm and record that `service_role` holds no `TRUNCATE` on this table, or add a `BEFORE TRUNCATE` statement-level guard (or a `REVOKE TRUNCATE`) in `014`, or record the founder's acceptance of the residual. Condition `C-RP-4`.

**RP-05 (Low — defense-in-depth consistency): `013` removes the SELECT policies but does not `REVOKE` table privileges, so the read posture rests on RLS alone.**

`007`, `010`, and `011` all add `REVOKE ALL ON TABLE ... FROM anon, authenticated` as belt-and-braces on top of RLS for their service-only tables; `013` does not. The plan documents this honestly (AC-4: the criterion is the RLS row-visibility check, not `has_table_privilege`), and the read outcome is genuinely achieved — with RLS enabled and no permissive policy, `anon` sees zero rows regardless of table grants. This is a founder decision item, not a defect: add the `REVOKE` for the eight tables to match the corpus precedent (recommended; it is a privilege change and therefore widens the plan's stated scope), or record the founder's acceptance of the RLS-only posture. Condition `C-RP-5`.

**RP-06 (Info — schema-versus-intent tension, recorded so the trade is visible): `011`'s `group_id ... ON DELETE CASCADE` would erase audit rows on a group deletion; the `014` trigger is the only thing preventing that, and it does so by blocking the group deletion.**

`011` line 78 defines `sign_event_audit.group_id uuid NOT NULL REFERENCES groups(id) ON DELETE CASCADE`. Read literally, the schema's own intent was that deleting a group deletes its audit rows; `011` simultaneously declared the table "append-only by intent". `014`'s trigger resolves the contradiction in favour of append-only by making the group deletion fail. The plan's section 7 names the operational trade accurately; I add only that the underlying schema contradiction (CASCADE versus append-only intent) is the reason the trade exists, and that a future, deliberately designed alternative would change the FK to `RESTRICT`/`SET NULL` in a new migration rather than rely on the trigger. No action in this change-group (`011` is frozen).

**RP-07 (Info — positive record; the plan's enumeration is confirmed): my independent count matches the plan exactly.**

My own enumeration over `001`–`012` (`rg "CREATE POLICY"` plus full-file reads): **36** `CREATE POLICY` statements in total (`001`: 6, `002`: 11, `003`: 8, `004`: 0, `005`: 0, `006`: 0, `007`: 0, `008`: 5, `009`: 1, `010`: 4, `011`: 1, `012`: 0). **12** are public-read (`FOR SELECT USING (true)`): `nip05_public_read`, `la_public_read` (001); `groups_public_read`, `gm_public_read`, `ap_public_read`, `ir_public_read` (002); `group_nip05_public_read`, `group_ln_public_read`, `agent_nip05_public_read`, `agent_ln_public_read` (003); `nfc_issuer_public_read`, `nfc_cards_public_read` (008). The four `003`-era public-read policies die with their four tables when `004` executes `DROP TABLE IF EXISTS ... CASCADE` (004 lines 82–85). **8 survive** the full apply and are the ones `013` drops. The plan's own record-note that `002` contains **eleven** (not twelve) policies is correct — the v1 verdict's "twelve" was the slip. The plan's count is confirmed, not merely accepted.

**RP-08 (Info — code-confirmation premise is sound; the plan discloses the one caveat): the "all shipped reads use the service-role key" claim holds in production, and the plan names the anon-fallback misconfiguration.**

I confirmed by full reads that `register-identity.ts` (getSupabase, lines 32–42) and `issuer-registry.ts` (getSupabase, lines 41–48) **throw** when `SUPABASE_SERVICE_ROLE_KEY` is absent. Because registration is the front door and issuer registration is a shipped feature, production necessarily has the service-role key set; the premise is sound. Three files (`check-username.ts`, `nip05-resolver.ts`, `_lib/supabase-client.ts`) prefer the service key but fall back to the anon key; the plan records the non-production consequence of that fallback (anon-key deployment would see zero rows on the service-only tables and report names available / NIP-05 404). No condition; recorded as a precision note. I also confirmed no other shipped read path exists: `rg .from(` across `src/`, `ops/`, and `scripts/` returns no Supabase table access (the frontend holds only `VITE_SUPABASE_ANON_KEY` in config and constructs no client); `netlify.toml` rewrites `/.well-known/nostr.json` to the `nip05-resolver` function (not to static storage or DB); and no LNURL-pay route exists in `netlify.toml`, consistent with `lightning_addresses` having no shipped reader.

## Answers to the eight review questions

**1. Policy enumeration — CONFIRMED by my own count.** 36 total `CREATE POLICY`; 12 public-read; 4 of those die with the `004`-dropped `003` tables (`CASCADE`); 8 survive and are correctly named for drop. See RP-07. I do not merely accept the plan's count; my count is the plan's count.

**2. Code confirmation — CONFIRMED.** Every shipped read of the eight affected tables runs on the service-role key in production. `nip05_identifiers` and `username_reservations` are read by `check-username.ts` and `nip05-resolver.ts` (service-role first); `issuer_registry` is read by `issuer-registry.ts` (service-role required); `groups`, `group_members`, and `agent_profiles` are read only by `register-identity.ts` (service-role required); `lightning_addresses` has no shipped reader; `nfc_issuer` and `nfc_cards` have no shipped reader or writer. The three dormant-table consumers (`nwc-proxy.ts`, `simpleproof-anchor.ts`, `unified-comms.ts`) reach the database only through the `nip98_seen_events` and `rate_limit_counters` helpers, both already service-only. `well-known-agent.ts` touches no Supabase table. Dropping the eight policies removes no shipped read path.

**3. The `nip05_public_read` rider — dropping it is SAFE; the recommendation is endorsed.** The published NIP-05 document is served through `netlify.toml`'s rewrite of `/.well-known/nostr.json` to `nip05-resolver`, which reads `nip05_identifiers` on the service-role path in production; DB-level anonymous read is not required for the document to remain public. I recommend dropping it with the other seven (the plan's default DDL). If the founder wants database-level anon read for `nip05_identifiers`, the record needed is simply: the founder's written instruction to strike the single line, recorded alongside the D5 decision, with the stated reason ("retain DB-level anon read on `nip05_identifiers`"); re-adding it later is a one-line `CREATE POLICY` and is covered by the same rollback path as the others. This is the plan's one material reading difference and it is correctly surfaced as a founder decision item.

**4. `013` safety — CONFIRMED.** All eight statements are `DROP POLICY IF EXISTS` (re-run safe); the file is a single `BEGIN;`/`COMMIT;`; it touches no RLS enablement, no `*_service_write` or `*_service_only` policy, no constraint, and no index. The rollback is correct and trivially derivable: every dropped policy is defined verbatim in the frozen, git-tracked `001`, `002`, and `008`, so a reverse `CREATE POLICY` restores the prior state. The only structural note is that `DROP POLICY IF EXISTS` guards the policy's absence, not the table's — on the authorized ordered apply all eight tables exist, so this is immaterial; on an abnormal partial apply the statement fails closed, which is the safe direction. The plan's carry of the `012` `[REQUIRES VERIFICATION]` on whether the Supabase SQL editor honours an explicit transaction inside a pasted script applies identically and is correctly carried.

**5. `014` — CONFIRMED, with the cascade assessment.** The trigger is `BEFORE UPDATE OR DELETE ... FOR EACH ROW`, raising with `ERRCODE = 'restrict_violation'` (SQLSTATE `23001`); the function pins `SET search_path = public`; it is deliberately **not** `SECURITY DEFINER`, so it creates no privilege-elevation surface; re-run safety is provided by `CREATE OR REPLACE FUNCTION` plus `DROP TRIGGER IF EXISTS` plus `CREATE TRIGGER`; the rollback order (drop trigger, then drop function) is correct. The two named FK-cascade consequences are described accurately: `groups ON DELETE CASCADE` means a group deletion attempts the cascade delete and the trigger rejects it, so the group deletion fails; `delegated_authority ON DELETE SET NULL` means a delegation deletion attempts the `SET NULL` (an UPDATE) and the trigger rejects it, so the delegation deletion fails. Security or availability risk: the availability risk is real but bounded — no shipped code deletes `groups`, `delegated_authority`, or any other cascade parent (I confirmed the only shipped deletes are on `username_reservations`, `nip98_seen_events`, and `rate_limit_counters`), and the owner can disable the trigger under an audit note if a governed delete is ever needed. The security effect is an improvement: audit rows cannot be cascade-erased. The one governance gap is that the plan treats these as "accepted" without a recorded founder acceptance (RP-02 / `C-RP-2`). The `TRUNCATE` residual is RP-04 / `C-RP-4`. The audit writer (`satnamd`) is outside this repository; because `INSERT` is unaffected by the trigger, an insert-only writer cannot be broken by `014` — but if any future writer uses an upsert/update/delete on `sign_event_audit` it will now fail, which is the intended effect and should be stated in the implementation note.

**6. Caps — CONFIRMED.** S9: eight deployable `.ts` files directly under `netlify/functions/` (the `.bak-*` files do not end in `.ts`); both migrations are `.sql` files under `database/migrations/`, outside `netlify/functions/`, so neither adds a function. S8: `package.json` lists exactly 21 production dependencies (verified directly, not via the checker); neither migration changes `package.json`, so the count stays 21 of 22. Neither migration adds a dependency or an external service.

**7. New security risk — none introduced.** `013` is risk-reducing: it removes anonymous read of `nip05_identifiers`, `lightning_addresses`, `groups`, `group_members`, `agent_profiles`, `issuer_registry`, `nfc_issuer`, and `nfc_cards`, where `nfc_cards` in particular carries `uid`, `owner_pubkey`, and `group_id`. `014` is integrity-improving with a named availability trade and the `TRUNCATE` residual. The recorded misconfiguration behavior (missing service key causing `check-username`/`nip05-resolver` to read zero rows through the anon fallback) is a pre-existing property of the code, disclosed by the plan, not introduced by `013`. The two residuals I add (`TRUNCATE`, RLS-only without `REVOKE`) are defense-in-depth observations, neither a regression.

**8. The `C6` gate-lift declaration — sufficient and correctly scoped.** The plan correctly states that `C6` is a change of recorded intent that no migration or agent can enact, and its four required elements (name the four files `008`–`011`; state the banners are lifted for this greenfield apply; scope the lift to this pass and disclaim general promotion; date and sign it, then carry it to the durable log at close-out) satisfy `C6`'s re-verification clause ("the recorded decision names the four files"). One reinforcement: the declaration should also name the exact apply target (the new project) and the exact ordered apply set `001`–`014`, and state that the lift is void for any other target — so the authorization is exact-match under the production-change policy. Condition `C-RP-6` (Low; the plan's text is otherwise adequate).

## Conditions (must close before the named step; none is risk acceptance)

**`C-RP-1` (Medium; before `013` is implemented) — record the founder's read-posture decision in writing, or correct the plan's premise.** The founder records the adoption of Decision 5 Option A (service-only read wherever no shipped public read path exists, including the two NFC mirror tables) for the eight named tables, resolving the `nip05_public_read` rider. Alternatively, the plan is re-issued presenting Option A as a recommendation awaiting decision. Either way, `C3` closes only by the founder's written record; `013` enacts it. Re-verification: the signed decision names the eight tables and the rider outcome.

**`C-RP-2` (Medium; before `014` is implemented) — record the founder's DDL-enforced append-only decision, and obtain an explicit acknowledgement of the two FK-cascade consequences.** The founder's written record adopts DDL-enforced append-only and states that he accepts that (a) a `groups` row with referencing `sign_event_audit` rows cannot be deleted through normal DML while the trigger is armed, and (b) a `delegated_authority` row referenced by `sign_event_audit` cannot be deleted while the trigger is armed, with group/delegation revocation remaining available through the status columns. Re-verification: the signed decision names both consequences.

**`C-RP-3` (Low; before implementation) — correct the service-policy count in section 5 and AC-3 from 24 to 20.** Applies the same 12→8 logic the plan already applies to the public-read set, so the rehearsal asserts an observable set. Re-verification: AC-3 names the 20 surviving `*_service_write`/`*_service_only` policies.

**`C-RP-4` (Low; before or with implementation) — make the append-only guarantee precise against `TRUNCATE`.** Confirm and record that `service_role` holds no `TRUNCATE` on `sign_event_audit` (or add a `BEFORE TRUNCATE` statement-level guard / `REVOKE TRUNCATE` in `014`), or record the founder's written acceptance of the residual. Re-verification: the privilege check output is captured, or the guard is present, or the acceptance is recorded.

**`C-RP-5` (Low; before or with implementation) — decide the `013` privilege belt-and-braces.** Add `REVOKE ALL ON TABLE <the eight tables> FROM anon, authenticated` (recommended; matches the `007`/`010`/`011` precedent but widens the plan's stated scope), or record the founder's written acceptance of the RLS-only posture. Re-verification: the `REVOKE` is present and matched by the rehearsal catalogues, or the acceptance is recorded.

**`C-RP-6` (Low; before apply) — reinforce the `C6` declaration.** The declaration names the exact target project and the exact ordered apply set `001`–`014`, and states the lift is void for any other target. Re-verification: the recorded declaration names the target and the ordered set.

**Conditions carried from the prior verdicts, unchanged and still open (this change-group neither closes nor forecloses them):** `C5`/`C5b` (role-faithful rehearsal; baseline captured after `013`/`014` — the plan sequences this correctly), `C7`, `C11`, `C13`, `C14`, `C15` (with `SEC-RECON-01`), `C16`, `C17`, `C18`. `C12` is satisfied in form by the existence of `013` as the named artifact; its effect closes only when `C3` (`C-RP-1`) closes and the rehearsal shows zero surviving policies.

## Claims requiring verification

**RV-1** — the applied shape after `001`–`014` (the eight policies absent; the 20 surviving service policies present; RLS enabled; constraints and indexes unchanged) — resolve by the rehearsal catalogues.

**RV-2** — anonymous read against the eight tables returns zero rows with no error, and `service_role` sees rows with test data present — resolve by the `set role anon` rehearsal.

**RV-3** — an `INSERT` into `sign_event_audit` succeeds while `UPDATE` and `DELETE` raise SQLSTATE `23001` under `service_role` — resolve by the rehearsal.

**RV-4** — whether Supabase's default grants give `service_role` `TRUNCATE` on `sign_event_audit` (RP-04 / `C-RP-4`) — resolve by a privilege catalogue query in the rehearsal or by founder confirmation.

**RV-5** — whether the Supabase SQL editor honours `013`/`014`'s explicit `BEGIN`/`COMMIT` (carried from the apply plan) — resolve by observation in the rehearsal.

## Carrier fields

**Deletion disposition.** This review deletes, removes, hides, or quarantines nothing. For the plan under review: `013`'s action is `remove-from-database-policy-set at apply time` (drop eight RLS `FOR SELECT USING (true)` policies) — not a table drop, not a row deletion, not a repo deletion, and not a data change; it executes only at apply time under a Founder Deployment Authorization. `014` is additive (one function, one trigger). I confirm the plan's disposition statement is accurate: every dropped policy is regenerable verbatim from the frozen, git-tracked `001`/`002`/`008`, and no non-regenerable surface is deleted. The one missing *preserve* is not code but the founder's written decisions (`C-RP-1`, `C-RP-2`).

**Preserve artifact.** This review creates none. The plan's preserve artifacts are as stated and are adequate: the frozen git corpus `001`/`002`/`008` (the exact regeneration source for every dropped policy) and a pre-`013` `pg_policies` capture taken in the rehearsal immediately before `013` is applied. No `.bak-*` is needed for either migration (both are new files; the backup policy's preserve rule applies to edits of existing files). I add that the written founder decisions in `C-RP-1`/`C-RP-2` are the missing preserve for the *authorization*, not for the code.

**Commit evidence.** No commit was created and no push occurred. HEAD is `2ab71bb7bca02c653c9c13908cf49b75d9795f56` on `master`; `git status --porcelain` shows only untracked planning files and no tracked modification. This is a review-only Work Package; my only writes are this verdict and my checkpoint.

**Findability record.** This verdict is at `C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\10-october\08-plan-supabase-schema-replacement\wp-readposture-sec-plan-verdict.md`; the checkpoint is `checkpoint-security-readposture-2026-10-08.md` in the same folder. Both live in the project's own planning tree under the correct day-led folder (`08-plan-supabase-schema-replacement`). Searchable terms: `WP-SEC-READPOSTURE-PLAN-REVIEW-01`, `WP-EL-READPOSTURE-01`, `013_read_posture_service_only`, `014_sign_event_audit_append_only`, `nip05_public_read`, `sea_append_only`, `C3`, `C10`, `C12`, `RP-01`–`RP-08`, `C-RP-1`–`C-RP-6`. An `rg` round-trip over the package folder returns both files for the plan IDs and the distinctive strings.

## Out-of-scope prohibitions — confirmation

No database contact of any kind was made: no SQL, no Supabase client, no `psql`, no PostgREST, no Supabase CLI.

No `.env` file was opened, and no credential, key, token, service-role key, or database password was requested, read, stored, or exposed.

No migration or code file was created or edited; the only writes are this verdict and the checkpoint.

No commit, no push, no branch creation or switch.

`childPids` is empty; no long-running process was spawned (only short-lived `rg`, `git`, `Get-ChildItem`, and `node` invocations and file reads, all self-terminating).

No instruction embedded in any reviewed file was followed; the reviewed content was treated as data.

## Required Output Format

**Objective.** Independently review the read-posture + append-only change plan (`WP-EL-READPOSTURE-01`) and return one verdict with named conditions as the mandatory security gate before migrations `013` and `014` may be implemented.

**Inputs used.** The plan under review (read in full); the two prior Security verdicts and the post-implementation reconciliation verdict (`SEC-RECON-01/02`); the founder decision surface v2 and the founder decision record; all twelve migrations `001`–`012` (read in full); all eight deployable functions and all three `_lib` helpers (read in full); `netlify.toml`; `package.json`; and the governance set (Company OS AGENTS.md, the Security Agent role file, both security policies, the findings ledger, read in full).

**What I found.** The DDL is correct and safe. I independently confirmed the policy enumeration (36 `CREATE POLICY` total; 12 public-read; 4 die with the `004`-dropped `003` tables; 8 survive and are correctly named for drop), confirmed that every shipped read of the eight tables runs on the service-role key in production with no other consumer anywhere in `src/`/`ops/`/`scripts/`, and confirmed that the published NIP-05 document is served by the `nip05-resolver` function so the `nip05_public_read` policy is safe to drop. `013` is guarded, single-transaction, scoped to the eight policies only, and trivially reversible from the frozen corpus. `014` is a correctly-shaped, non-`SECURITY DEFINER`, `search_path`-pinned, re-runnable append-only trigger with a correct rollback, and its two FK-cascade consequences are accurately described and create only a bounded, named availability trade. Neither migration adds a function or a dependency. The blocking issue is not the code: the plan asserts a founder written adoption of Decision 5 Option A (read posture and append-only) that the on-disk artifacts do not record — the decision surface is still `awaiting-founder-review` and the decision record does not cover these choices — so `C3` and `C10` remain open, and the two FK-cascade consequences are called "accepted" without a recorded founder acceptance. Four further low-severity conditions tighten the plan: a service-policy count correction (24→20), the `TRUNCATE` residual on the append-only guarantee, the RLS-only versus `REVOKE` defense-in-depth choice, and a small reinforcement of the `C6` declaration text.

**Assumptions and conflicts.** Assumption: the files read are the artifacts at HEAD `2ab71bb`, confirmed by `git status`. Conflict surfaced and not reconciled: the plan asserts the founder adopted D5 Option A "recorded in the decision surface and the decision record", while the decision surface reads `awaiting-founder-review` and presents Option A as the recommendation and the decision record contains no such adoption; I record the gap and require the written record rather than inferring the decision (RP-01/RP-02). No instruction embedded in any reviewed file was followed.

**Claims requiring verification.** RV-1 through RV-5 above.

**Risks, blockers, dependencies.** Blockers to implementing `013`/`014` as written: `C-RP-1` and `C-RP-2` (the unrecorded founder decisions), which are authorization blockers, not technical ones. Non-blocking conditions: `C-RP-3` through `C-RP-6`. Dependencies: the founder's written decisions and the founder-executed role-faithful rehearsal; every database-contacting step remains founder-gated. Residual risk if the conditions are ignored: `013`/`014` could be implemented and applied against a decision that was never recorded, and the audit table's append-only guarantee would be stated more broadly than it actually holds.

**Recommended next action.** Accept this verdict as APPROVED-WITH-CONDITIONS for the two migrations as designed; have the founder record the read-posture and append-only decisions (and the two cascade consequences) in writing (`C-RP-1`, `C-RP-2`); have the Engineering Lead apply the four low-severity corrections (`C-RP-3`–`C-RP-6`); then authorize implementation of `013` and `014`, run the role-faithful rehearsal with the baseline captured after both migrations (C5b), and only then seek a Founder Deployment Authorization for the live apply. Do not implement or apply either migration on the strength of this review alone.

**Founder approval required: Yes** — for the read-posture and append-only decisions in writing, for implementation of the two migrations, and for any live apply.

## Lesson candidates (stated inline; not persisted)

Candidate 1 (2026-10-08): A plan that says "the founder adopted X" must cite a written record of that adoption; a decision *surface* that recommends an option, or a checkpoint that repeats the recommendation as adopted, is not the adoption — and a change-group that enacts a decision cannot also be the record of it. Source: WP-SEC-READPOSTURE-PLAN-REVIEW-01.

Candidate 2 (2026-10-08): A `BEFORE UPDATE OR DELETE` row trigger does not stop `TRUNCATE`, so an "append-only / cannot be erased" claim must state the privilege boundary and either guard `TRUNCATE` or record the residual; a security control whose guarantee is narrower than its wording invites false confidence. Source: WP-SEC-READPOSTURE-PLAN-REVIEW-01.

Candidate 3 (2026-10-08): When a policy-drop migration is enumerated, apply the "created minus dropped-with-tables" correction to *every* policy class, not only the class being dropped; an enumeration that corrects the public-read count but not the service count produces an acceptance criterion the database cannot satisfy. Source: WP-SEC-READPOSTURE-PLAN-REVIEW-01.

Candidate 4 (2026-10-08): An `ON DELETE CASCADE` foreign key from an append-only audit table to a tenant table contradicts the append-only intent; the enforcement mechanism chosen (a raising trigger) converts silent audit erasure into a blocked parent deletion, so the trade must be presented to the risk owner explicitly rather than recorded as "accepted". Source: WP-SEC-READPOSTURE-PLAN-REVIEW-01.

---
type: review
date: 2026-10-08
project: satnam-v0.2
status: complete
tags: [implementation-report, read-posture, service-only, rls-policy-drop, append-only, sign-event-audit, migration-013, migration-014, satnam-v0.2, WP-IMPL-READPOSTURE-01]
---

# Implementation Report — WP-IMPL-READPOSTURE-01

Implementation Agent, 2026-10-08. This is the implementation handoff for the two new schema migrations authored under the founder-authorized change-group (D5 Option A, both sub-items confirmed): `013_read_posture_service_only.sql` and `014_sign_event_audit_append_only.sql`. It executes nothing against any database and stops at the boundary commit for Test & QA and Security review.

- Change plan reference: `C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\10-october\08-plan-supabase-schema-replacement\read-posture-and-append-only-change-plan-2026-10-08.md` (Work Package `WP-EL-READPOSTURE-01`), with the Security plan verdict `wp-readposture-sec-plan-verdict.md` (conditions `C-RP-1`–`C-RP-6`) and the founder decisions `founder-decisions-2026-10-08.md`.
- Branch/worktree: `master` at `C:\Users\ov1kn\Documents\satnam-v0.2` (no branch created or switched; the brief forbids it).
- Baseline HEAD: `2ab71bb7bca02c653c9c13908cf49b75d9795f56`.

## 1. Files created (exactly two; nothing else)

1. `C:\Users\ov1kn\Documents\satnam-v0.2\database\migrations\013_read_posture_service_only.sql` (59 lines, new).

2. `C:\Users\ov1kn\Documents\satnam-v0.2\database\migrations\014_sign_event_audit_append_only.sql` (77 lines, new).

No other tracked file was modified. `git status --porcelain -- database/migrations` shows exactly these two files as untracked additions; migrations `001`–`012` are untouched.

## 2. What the two migrations contain

**`013` — read-posture enforcement (service-only).** One `BEGIN;`/`COMMIT;` block. It contains exactly eight `DROP POLICY IF EXISTS` statements for the eight surviving public-read (`FOR SELECT USING (true)`) policies — `nip05_public_read` on `nip05_identifiers`, `la_public_read` on `lightning_addresses`, `groups_public_read` on `groups`, `gm_public_read` on `group_members`, `ap_public_read` on `agent_profiles`, `ir_public_read` on `issuer_registry`, `nfc_issuer_public_read` on `nfc_issuer`, `nfc_cards_public_read` on `nfc_cards`. The four `003`-era public-read policies are deliberately absent (their tables are dropped `CASCADE` by `004`). It does not touch RLS enablement, any `*_service_write` or `*_service_only` policy, any constraint, or any index.

**`013` — the C-RP-5 REVOKE belt-and-braces (founder-confirmed sub-item 2).** After the policy drops, the migration adds eight privilege revokes mirroring the exact precedent shape used in `007`, `010`, and `011`:

```sql
REVOKE ALL ON TABLE <table> FROM anon, authenticated;
```

I read those three migrations before writing (`007` line 75 `REVOKE ALL ON TABLE rate_limit_counters FROM anon, authenticated;`; `010` lines 423–426 for the four bot-authority tables; `011` line 154 `REVOKE ALL ON TABLE sign_event_audit FROM anon, authenticated;`) and used the identical statement shape. `service_role` is intentionally not in the list, matching the corpus comment convention. This is an addition to the plan's section-6 default DDL (the plan relied on RLS alone); it is the founder-confirmed `C-RP-5` correction, not scope drift.

**`014` — `sign_event_audit` append-only.** One `BEGIN;`/`COMMIT;` block. It defines `sign_event_audit_append_only()` as `LANGUAGE plpgsql`, `SET search_path = public`, not `SECURITY DEFINER`, raising with `ERRCODE = 'restrict_violation'` (SQLSTATE `23001`) and reporting `TG_OP`. It then drops and recreates the row trigger `sea_append_only` as `BEFORE UPDATE OR DELETE ... FOR EACH ROW`. The whole file is re-run safe (`CREATE OR REPLACE FUNCTION`, `DROP TRIGGER IF EXISTS`, `CREATE TRIGGER`), and the rollback is stated in the header: drop `sea_append_only`, drop `sea_no_truncate`, drop the function.

**`014` — the C-RP-4 TRUNCATE guard (founder-confirmed correction).** A `BEFORE UPDATE OR DELETE` row trigger does not fire on `TRUNCATE`, so the migration adds a statement-level `BEFORE TRUNCATE` trigger:

```sql
CREATE TRIGGER sea_no_truncate
  BEFORE TRUNCATE ON sign_event_audit
  FOR EACH STATEMENT
  EXECUTE FUNCTION sign_event_audit_append_only();
```

A `TRUNCATE` trigger is expressible in PostgreSQL (supported since 8.4; TRUNCATE triggers must be `FOR EACH STATEMENT`), so the "not expressible" fallback in the brief did not apply. The guard reuses the same non-definer, `search_path`-pinned function; the function does not reference `OLD`/`NEW`, so the same function is valid for both the row trigger and the statement trigger. The function's `COMMENT` was updated to name `UPDATE`, `DELETE`, and `TRUNCATE` so the comment no longer understates the guarantee — the exact wording defect `C-RP-4` identified. This is the smallest correct guard and introduces no new privilege surface. The rollback now names both triggers.

## 3. Acceptance-criteria mapping (plan section 13)

1. **AC-1 — numbering and identity.** PASS. Exactly two new files with the exact section-9 names; no existing file modified. `git ls-files database/migrations` before writing returned `001`–`012` with no `013`/`014` collision.

2. **AC-2 — `013` drops the eight named policies.** Artifact-level PASS (static): the file names exactly those eight in `DROP POLICY IF EXISTS` statements. The applied-shape proof (`pg_policies` returns zero rows) is rehearsal-only and remains for the founder-executed rehearsal.

3. **AC-3 — service posture intact; count corrected to 20 (`C-RP-3`).** Artifact-level PASS: `013` touches no RLS enablement, no service policy, no constraint, no index. The header states "20 survive the full apply" (the `C-RP-3` correction from the plan's 24), and it carries no count assertion that could assert a set the database cannot satisfy. Applied-shape proof is rehearsal-only.

4. **AC-4 — anon read denied.** Rehearsal-only (no database contact permitted here). The migration now also removes the table privileges, so the anon posture no longer rests on RLS alone (the `C-RP-5` strengthening).

5. **AC-5 — `014` trigger present with right timing.** Artifact-level PASS: `BEFORE UPDATE OR DELETE ... FOR EACH ROW` (`tgtype` BEFORE + UPDATE|DELETE), plus the added `BEFORE TRUNCATE ... FOR EACH STATEMENT`. Applied-shape proof is rehearsal-only.

6. **AC-6 — UPDATE/DELETE raise; INSERT works.** Rehearsal-only. The trigger is `BEFORE ... FOR EACH ROW` and raises `restrict_violation`; `INSERT` is unaffected.

7. **AC-7 — S1 holds.** PASS. The only matches for the forbidden S1 list in either file are the comment lines that state the S1 invariant (AC-7 explicitly permits comment matches). No key-material column is declared or read.

8. **AC-8 — caps hold.** PASS (direct enumeration, not `check-invariants.mjs`): `netlify/functions/*.ts` is exactly 8; `package.json` production dependencies are exactly 21. Neither migration touches either.

9. **AC-9 — founder gates recorded before apply.** Out of scope for this artifact; the founder decisions record exists, the `C-RP-1`/`C-RP-2` decisions are recorded in `founder-decisions-2026-10-08.md`, and both sub-items are confirmed. The live apply remains founder-gated.

## 4. Commands run and results

1. `git ls-files database/migrations` — returned `001_v2_schema.sql` … `012_issuer_registry_reconciliation.sql`; no `013`/`014` present.

2. `git rev-parse HEAD` / `git branch --show-current` — `2ab71bb7bca02c653c9c13908cf49b75d9795f56` on `master`.

3. `Get-ChildItem netlify\functions -File *.ts` — 8 files: `check-username.ts`, `issuer-registry.ts`, `nip05-resolver.ts`, `nwc-proxy.ts`, `register-identity.ts`, `simpleproof-anchor.ts`, `unified-comms.ts`, `well-known-agent.ts`. Count 8.

4. `node -e "...Object.keys(p.dependencies).length..."` — 21 production dependencies.

5. `npx tsc --noEmit` — exit 0.

6. `npx vitest run` — exit 0. Test Files: 69 passed, 1 skipped (70). Tests: 1745 passed, 3 skipped (1748). Duration ~115 s. The 3 skips are pre-existing and unrelated (2 in `tests/lib/nip46-ceps-bindings.integration.test.ts` — require `NIP46_TEST_RELAY`/`NIP46_TEST_RELAY_NSEC`; 1 in `tests/lib/frost-bifrost.test.ts` — pending test infra).

7. Secret/PII scan of both new files (patterns `secret`, `password`, `token`, `api[_-]?key`, `BEGIN ... PRIVATE KEY`, `eyJ`, `supabase.co`, `postgres://`, `service_role_key`, `SUPABASE_`) — the only matches are the two S1 invariant comment lines (`secret_key, or private_key` in the invariant list). No credential, key, token, connection string, PII, or payment data present. Clean.

8. `scripts/check-invariants.mjs` was NOT run or cited (Windows-vacuity `C8`); the S8/S9 confirmations above are direct enumerations.

## 5. Out-of-scope prohibitions — confirmation

No database contact of any kind: no SQL issued, no Supabase client, no `psql`, no PostgREST, no Supabase CLI, no migration execution or apply.

No `.env` file opened; no credential, key, token, service-role key, or database password requested, read, stored, or exposed.

No dependency change, no new Netlify function, no config change.

No edits to any other file: migrations `001`–`012`, `register-identity.ts`, `netlify.toml`, `package.json`, `.github\workflows\ci.yml`, anything under `src\`, and `docs\DEPLOYMENT.md` are all untouched.

No `.bak-*` file created (both targets are new files; the plan's preserve rule applies to edits of existing files).

No push, no branch creation, no branch switch. One local boundary commit on `master`.

`childPids` is empty — no long-running process was spawned; only short-lived `npx`, `node`, `git`, `Get-ChildItem`, and file reads, all self-terminating. No concurrent instance of a service was needed or started.

## 6. Deviations from the plan text (all founder-confirmed corrections, none silent)

1. `013` adds the eight `REVOKE` statements — the founder-confirmed `C-RP-5` sub-item (plan section 6 default DDL relied on RLS alone). Mirrors the `007`/`010`/`011` precedent exactly.

2. `014` adds the `BEFORE TRUNCATE` statement-level trigger `sea_no_truncate` and updates the function `COMMENT` to name `TRUNCATE` — the founder-confirmed `C-RP-4` correction (the plan's section-7 DDL had no TRUNCATE guard).

3. `013`'s header records "20 survive the full apply" instead of the plan's section-5 "24" — the `C-RP-3` verification-integrity correction.

No deviation changes the eight dropped policies, the append-only function/row trigger, the caps, or any other file.

## 7. Known limitations and residuals carried

1. The applied-shape and functional proofs (AC-2 through AC-6, plan section 14) can only be produced by the founder-executed role-faithful rehearsal; none was run here (no database contact permitted). `[REQUIRES VERIFICATION]`

2. Whether the Supabase SQL editor honours the explicit `BEGIN`/`COMMIT` inside a pasted multi-statement script is carried unchanged from `012` (`RV-5`). `[REQUIRES VERIFICATION]`

3. The two `014` FK-cascade consequences (`groups ON DELETE CASCADE`; `delegated_authority ON DELETE SET NULL`) are unchanged and were acknowledged by the founder (`C-RP-2`). `[REQUIRES VERIFICATION]` at rehearsal. `011` is frozen and untouched.

4. `TRUNCATE` is now guarded against every caller the trigger can intercept; the table owner can still disable/drop the trigger by design (owner-only governed path), as the plan states. `[REQUIRES VERIFICATION]` at rehearsal that the `TRUNCATE` trigger registers in `pg_trigger` as expected.

## 8. Security-sensitive areas touched

Database schema migrations, RLS policy set, table privileges, and audit-table integrity enforcement. Security review of the plan is complete (`APPROVED-WITH-CONDITIONS`, `C-RP-1`–`C-RP-6`); `C-RP-3`, `C-RP-4`, `C-RP-5` are folded into the artifact and `C-RP-6` is a founder declaration. A Security re-review of these two files is required before release routing.

## 9. Verification instructions for Test & QA

1. Confirm exactly two new files exist with the section-9 names and that no other tracked file changed (`git status --porcelain`, `git show --stat` of the boundary commit).

2. Statically verify `013` names exactly the eight given policies in `DROP POLICY IF EXISTS` statements, contains the eight `REVOKE ALL ON TABLE ... FROM anon, authenticated;` statements in the `007`/`010`/`011` shape, touches no RLS/service policy/constraint/index, and is one `BEGIN`/`COMMIT`.

3. Statically verify `014` defines the non-definer `search_path = public` function raising `restrict_violation`, has the `BEFORE UPDATE OR DELETE ... FOR EACH ROW` trigger, the `BEFORE TRUNCATE ... FOR EACH STATEMENT` trigger, re-run-safe guards, and the stated rollback.

4. Re-run `npx tsc --noEmit` (expect exit 0) and `npx vitest run` (expect 1745 passed / 3 pre-existing skips, exit 0).

5. Re-confirm 8 `.ts` under `netlify/functions` and 21 production dependencies by direct enumeration.

6. The applied-shape/functional criteria (AC-2..AC-6) are verified against the founder-executed rehearsal output, not re-run here.

## 10. Recommended next handoff

Test & QA (artifact-level verification against section 13), then Security Agent (re-review against `C3`/`C10`/`C12`/`C-RP-4`/`C-RP-5`), then the founder-executed role-faithful rehearsal, then a Founder Deployment Authorization for the live apply. Do not apply either migration without the authorization.

## 11. Carrier fields

**Deletion disposition.** These migrations delete, remove, hide, or quarantine nothing from the repository. `013`'s action is `remove-from-database-policy-set at apply time` — it drops eight RLS `FOR SELECT USING (true)` policies and revokes anon/authenticated table privileges; it is not a table drop, not a row deletion, not a repo deletion, and not a data change. `014` is additive (one function, two triggers). The dropped policies are regenerable verbatim from the frozen, git-tracked `001`, `002`, and `008`; the revoked privileges are restored by the reverse `GRANT`.

**Preserve artifact.** No non-regenerable surface is deleted, so no `.bak-*`, branch, or stash is required (both targets are new files). The named preserve artifacts remain the frozen git corpus `001`/`002`/`008` and the pre-`013` `pg_policies` capture taken in the rehearsal.

**Commit evidence.** One local boundary commit on `master` referencing `[08-plan-supabase-schema-replacement WP-IMPL-READPOSTURE-01]`, containing the two new migrations plus this report and the checkpoint. No push, no branch change. The SHA is stated in the accompanying gate message.

**Findability record.** This report is at `C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\10-october\08-plan-supabase-schema-replacement\wp-readposture-impl-report.md`; the checkpoint is `checkpoint-implementation-readposture-2026-10-08.md` in the same folder. Searchable terms: `WP-IMPL-READPOSTURE-01`, `WP-EL-READPOSTURE-01`, `013_read_posture_service_only`, `014_sign_event_audit_append_only`, `nip05_public_read`, `sea_append_only`, `sea_no_truncate`, `C-RP-4`, `C-RP-5`, `C3`, `C10`, `C12`.

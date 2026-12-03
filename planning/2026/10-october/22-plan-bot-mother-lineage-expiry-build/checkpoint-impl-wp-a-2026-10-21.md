# Checkpoint — Implementation WP-A (2026-10-21)

- Session id: impl-wp-a-2026-10-21
- Plan id: 22-plan-bot-mother-lineage-expiry-build
- Work package: WP-A (migration 015 + vault `ots` fix + testable DDL assertions)
- Repo: C:\Users\ov1kn\Documents\satnam-v0.2
- Executor: Implementation Agent (opencode-go/deepseek-v4.1-flash)

## Ordered steps

1. Read governance files (AGENTS.md, implementation-agent, engineering-lead, production-change-policy, agent-and-skill-security-policy).
2. Read design `09-design-final-engineering-lead.md` in full.
3. Read patch `13-design-patch-engineering-lead.md` in full.
4. Read security verdict `14-security-verdict-g2d.md` in full (R1–R4).
5. Inventory repo reality: migrations `010`/`011` house convention, existing migration banner test style, `src/lib/vault/vault.ts` at the two cited lines, package.json scripts, invariants script.
6. Write `database/migrations/015_bot_lineage_and_expiry.sql` per design/patch.
7. Apply the vault `ots` two-line fix at the verified lines.
8. Add tests: text DDL assertions over migration 015; vault `ots` inclusion in both lists. Note any DB-dependent assertions as deferred to apply step.
9. Run verification: `npm test`, `npm run lint`, `npm run build`, `node scripts/check-invariants.mjs`; record real tails + exit codes.
10. Self-review diff against acceptance criteria; stage only changed files; local commit referencing `22-plan-bot-mother-lineage-expiry-build WP-A`.
11. Report COMPLETED with SHA + evidence, or INCOMPLETE-AT-STEP-N with blocker.

## Last completed step

RESUMED 2026-10-21 by a second dispatch after founder-directed amendment
`16-amendment-d2-deferrability-and-withdrawal.md`. Re-verified on-disk state
against this checkpoint before editing: `src/lib/vault/vault.ts` carries the
`ots` change at both cited lists; `tests/lib/vault.test.ts` carries TC-23/24/25;
`database/migrations/015_bot_lineage_and_expiry.sql` exists; 55 text assertions
in `tests/database/migration-015.test.ts`; `.bak-impl-wp-a-2026-10-21` present
and gitignored; nothing staged or committed. State matches.

Step 10 (first attempt) = STOPPED AT STEP 6 on B1/B2. Both blocker resolutions
are now supplied by the amendment, so this run executes:
step R1 (read amendment), R2 (B1 edit), R3 (B2 edit), R4 (tests), R5
(operator-checklist step), R6 (verification), R7 (self-review + commit).

- Step R1 — amendment read; it governs 09/13 where they differ. COMPLETE.
- Step R2 — migration B1: `DEFERRABLE INITIALLY DEFERRED` + reason comment. COMPLETE.
- Step R3 — migration B2: `'withdrawn'` refused with typed error + comments. COMPLETE.
- Step R4 — two new text assertions + one pre-amendment assertion corrected. COMPLETE
  (`vitest --run tests/database/migration-015.test.ts`: 59/59 passed, exit 0).
- Step R5 — operator checklist step 10 (disposable-Postgres parse/execute). COMPLETE.
- Step R6 — verification (npm test / lint / build; invariants with Git PATH). COMPLETE.
- Step R7 — self-review; staged the four WP-A files only; local commit. COMPLETE.

## Final state — COMPLETED

- Commit: `e3329db1537f648c5a7ec3c6b65087b216527ceb` on `master`, parent
  `fb72356`. Four files only: migration 015 (new), migration test (new),
  `src/lib/vault/vault.ts`, `tests/lib/vault.test.ts`. No push, no branch switch.
- Excluded from the commit: every `planning/` artifact (including this
  checkpoint), the gitignored `.bak-impl-wp-a-2026-10-21`, and the unrelated
  modified `checkpoint-implementation-readposture-2026-10-08.md`.
- Not applied, not deployed, no database contact, no credential read, no
  migration `008`–`011` touched, no dependency added.

## BLOCKER — INCOMPLETE-AT-STEP-6 (D-2 supersession DDL / function)

The design is approved but two of its specified objects cannot both be true as written. I did not invent a resolution.

**B1 — the self-FK on `superseded_by` is non-deferrable while the function points at a row it has not inserted yet.**

- `13-design-patch-engineering-lead.md` §9 (SEC-G2-BM-43) and `09` §4.2 specify:
  `ADD COLUMN superseded_by uuid REFERENCES delegated_authority(id) ON DELETE RESTRICT`
  — i.e. a plain (NOT DEFERRABLE) foreign key.
- `09` §4.3 specifies `da_supersede_and_insert` as: `SELECT ... FOR UPDATE` → `UPDATE delegated_authority SET ... superseded_by = v_new_id ...` → `INSERT INTO delegated_authority (id, ...) VALUES (v_new_id, ...)`.
- PostgreSQL documents that "IMMEDIATE constraints are checked at the end of each statement", and that a `NOT DEFERRABLE` constraint "is always IMMEDIATE and is not affected by the SET CONSTRAINTS command" (PostgreSQL 18, `SET CONSTRAINTS`). The UPDATE is its own statement, so its FK check fires at the end of the UPDATE — before the INSERT that creates `v_new_id`. Every scheduled rotation (`p_reason='superseded'`, the primary path) raises `23503` and the function never returns an id. `SET CONSTRAINTS ALL DEFERRED` cannot help, because a NOT DEFERRABLE constraint cannot be deferred.
- The design's own §14.1 item 3 says FK semantics are taken from documented behaviour, not observed, so this is the standard the programme set.
- Smallest proposed resolution (NOT applied): `... REFERENCES delegated_authority(id) ON DELETE RESTRICT DEFERRABLE INITIALLY DEFERRED`. It preserves every approved property (RESTRICT still governs at commit, the CHECKs and the partial unique index are untouched, the function keeps its single-transaction ordering) and changes one clause. It is a design amendment and needs Engineering-Lead and Security acknowledgement; I did not make it.
- Alternatives considered and not taken without a decision: (a) insert first — impossible while `da_one_active_per_delegatee` refuses a second active row; (b) three-statement order with a transient NULL reason — larger semantic change, transient row state; (c) drop the self-FK — weakens the retention property SEC-G2-BM-43 added.

**B2 — `p_reason='withdrawn'` is accepted by the function but produces the opposite of the design's own definition.**

- `09` §4.2: "**Withdrawal** — `revocation_reason='withdrawn'`, no successor. The operator ended the authority without replacing it."
- `09` §4.3's function, after the revoke branch, executes `INSERT INTO delegated_authority (...) VALUES (v_new_id, ..., 'active', ...)` unconditionally, for every accepted reason. So a `'withdrawn'` call revokes the old row with `superseded_by = NULL` and creates a new active delegation. The old row then asserts "no successor" while a live successor exists for the same `(group_id, delegatee_pubkey)`; D-2's purpose — distinguishing rotation from non-rotation on the row alone — is defeated for that value.
- Smallest proposed resolutions (NOT applied; needs a decision): (a) refuse `'withdrawn'` in this function for now (accepted set `('superseded','compromised')`) and state that a revoke-only withdrawal path is not designed in this change-group; or (b) add a revoke-only branch that returns NULL and inserts nothing (changes the function's contract and its `RETURNS uuid` semantics); or (c) restate §4.2 to define `'withdrawn'` as a replacement and require a successor, which would duplicate `'superseded'`.

## What exists in the working tree (uncommitted, not staged)

- `database/migrations/015_bot_lineage_and_expiry.sql` — created, carries the design's DDL including the two blocked objects, plus an IMPLEMENTATION STATUS header naming them. DO NOT APPLY.
- `src/lib/vault/vault.ts` — the two-word `ots` fix, verified at the design's lines; green.
- `tests/database/migration-015.test.ts` — 55 text DDL assertions, green.
- `tests/lib/vault.test.ts` — TC-23, TC-24, TC-25 added, green.
- `src/lib/vault/vault.ts.bak-impl-wp-a-2026-10-21` — pre-edit backup (gitignored; not to be committed).

No commit. No push. No branch. No database contacted. No credential read.

## Verification on the current (blocked) tree — real output, 2026-10-21

- `npm run lint` (`tsc --noEmit`): no output, exit 0.
- `npm test -- --run`: `Test Files 70 passed | 1 skipped (71)`, `Tests 1803 passed | 3 skipped (1806)`, exit 0. Baseline before the change was 69/1 and 1745/3.
- `npm run build` (`tsc && vite build`): `✓ built in 10.86s`, exit 0.
- `node scripts/check-invariants.mjs`: `All 12 invariants passed.`, exit 0 — but `grep`/`find` are missing from the PowerShell PATH, so S1/S2/S4/S5/S6/S10/S11 pass on an empty result and S9 counts 0. Re-run with `C:\Program Files\Git\usr\bin` on PATH: S1 passes (the new migration introduces no key-material column), and `1 of 12 invariants FAILED` on **S10**, naming three pre-existing `netlify/functions/_lib/*` helper files (`nip98-replay.ts`, `rate-limit.ts`, `supabase-client.ts`) that reference NIP-98 but define no handler. This is a pre-existing script false positive, unrelated to WP-A (no netlify file was touched).
- `npm run typecheck` does not exist; `lint` is the typecheck.

No commit: the gate cannot pass while B1/B2 stand.

## Verification — RESUMED RUN, real output, 2026-10-21

- `npm test -- --run`: `Test Files 70 passed | 1 skipped (71)`,
  `Tests 1807 passed | 3 skipped (1810)`, exit 0. (First attempt: 1803 passed —
  the +4 are the amendment's new assertions.)
- `npm run lint` (`tsc --noEmit`): no output, exit 0.
- `npm run build` (`tsc && vite build`): `✓ built in 11.16s`, exit 0.
- Migration file alone: `vitest --run tests/database/migration-015.test.ts`
  → 59 tests passed, exit 0 (was 55).
- `node scripts/check-invariants.mjs`: run twice, exit code NOT cited as evidence.
  - Plain PATH: `grep` is not present and `find` resolves to Windows `find.exe`;
    the script prints `All 12 invariants passed.` and exits 0 while emitting
    "not recognized" shell errors. Reproduced the explainer's defect exactly.
  - With `C:\Program Files\Git\usr\bin` first on PATH (`grep` = GNU grep 3.0,
    `find` = GNU find): `1 of 12 invariants FAILED. Failed: S10`, exit 1, naming
    `netlify/functions/_lib/{nip98-replay,rate-limit,supabase-client}.ts` —
    the pre-existing false positive (those are helper modules with no handler;
    no `netlify/` file is touched by WP-A).
  - WHICH CHECKS ACTUALLY EXECUTED (measured, not assumed — a diagnostic
    reproduced each shell invocation and recorded its status; script left at
    `C:\Users\ov1kn\AppData\Local\Temp\opencode\invariant-exec-diagnostic.mjs`):
      - EXECUTED: S3, S4, S7, S8, S9 (8 functions, at the cap), S10, S12 = 7.
      - DID NOT EXECUTE (status 255; `cmd.exe` splits the single-quoted `-E`
        patterns on `|`): S1, S2, S5, S6, S11 = 5. Their PASS is still hollow
        even with Git on PATH.
  - CORRECTION to the first attempt's note: "S1 passes" was not evidence. Run
    directly with correct argv, the S1 pattern matches only comment lines in
    migrations 001–014 and nothing at all in 015; the script's own comment
    filter would drop every hit, so the conclusion holds — but the script did
    not produce it.

No long-running child processes were spawned; `npm`/`node`/`tsc`/`vite`/`grep`
invocations all exited within their calls. No browser, server or lockfile.

## Noted deviations/observations to carry into the report

- Design §11.2 names the migration `015_spawn_log_and_binding_expiry.sql`; the WP-A brief names `015_bot_lineage_and_expiry.sql`. The brief is the explicit instruction in this task, so the file is created at the brief's name; the design's alternate name is recorded in the migration header.
- The brief's phrase "the twelve-member commitment's columns" has no referent in the design's DDL: the twelve-member commitment is an off-database canonical JSON object (§3.2 of the patch), and `spawn_events` carries the fourteen columns of `05` §3.2. Implementing the design's column set verbatim; flagged, not invented around.
- R2 and R4 (security verdict §9) do not touch this slice: R2 corrects two lines of `09`, and R4 concerns the `bot_authorize` prepare mode. Neither is in WP-A. Both are left for their owning slices; no `planning/` file is edited.
- R3 (the same verdict) does touch this slice's DDL semantics: the migration's comment states the true `ON DELETE RESTRICT` outcome (successor retained; clearing alone is refused by the CHECK) rather than repeating the patch's superseded remedy sentence.
- `check-invariants.mjs` on this machine: the plain command exits 0, but `grep`/`find` are absent from the PowerShell PATH, so S1/S2/S4/S5/S6/S10/S11 print a shell error and pass on an empty result, and S9 counts 0. Re-run with `C:\Program Files\Git\usr\bin` on PATH for a meaningful result; both runs are recorded in the report.

## Child processes

None spawned by this task beyond short-lived `npm`/`node`/`tsc` invocations, which exit before the call returns. No long-running process, server, browser or lockfile.

# Checkpoint — Implementation WP-F (G4 condition remediation)

- Session: impl-wp-f-2026-10-21
- Plan: `22-plan-bot-mother-lineage-expiry-build`
- Slice: WP-F — remediation of the seven G4 post-implementation security conditions
- Working tree: `C:\Users\ov1kn\Documents\satnam-v0.2`
- Checkpoint created BEFORE first command.

## Ordered steps

1. Read `19-security-implementation-verdict.md` in full (the checklist).
2. Read `17-implementation-corrections-wp-c.md` in full.
3. Read `09-design-final-engineering-lead.md` in full.
4. Read `13-design-patch-engineering-lead.md` in full.
5. Read `18-amendment-r-wpb-1-row-version.md` in full.
6. Locate the implementation files named by the verdict; read the relevant regions in full.
7. Condition 1: birth-sequence note + proof-failure recovery (implement or document precisely).
8. Condition 2: move `relay_hints` grammar validation ahead of insert → typed 400.
9. Condition 3: precise prepare-mode statement in code comments + test; extend test.
10. Condition 4: name recovery for activated-without-grant; exercise or document+assert.
11. Condition 5: correct the two WP-C closure records.
12. Condition 6: carry four Info findings + R1–R4 status into the change-group record.
13. Condition 7: keep `015` recorded as never applied to PostgreSQL.
14. Tests: relay-hint 3 cases (+ no-row/no-birth-event), prepare-mode precise assertions, condition-4 recovery test/doc assertion.
15. Verify: `npm test -- --run`, `npm run lint`, `npm run build` — real tails and exit codes.
16. Back up each modified existing file as `.bak-wpf-2026-10-21`; confirm `.gitignore` excludes it.
17. Stage only slice files; commit locally referencing `22-plan-bot-mother-lineage-expiry-build WP-F`; report SHA.

## Decisions taken (recorded before the first code edit)

- **Condition 1 — route chosen: documented operator recovery + typed response shape.** The code
  order stays (insert, append, activate, grant, prove) because `05` §7.3 records the four-step
  sequence as insert/append/activate/grant and specifies 409 for a duplicate that "has a birth
  event"; re-ordering or turning that refusal into a success would change a designed refusal.
  The recovery is an operator procedure (precise, executable with the repo's `tsx` devDependency)
  and is stated in the 500 body as a `recovery` field plus a typed `spawn-proof-unavailable` code.
- **Condition 4 — route chosen: completion transition in code.** `(birth exists, status = active,
  grant missing)` is repaired by a matching retry: the shared idempotent grant insert writes the
  grant, and the proof is re-exported. This is the option both `05` Q1 and verdict condition 4
  name. An active+birth+grant-present retry still refuses 409 `binding-conflict` (unchanged).
- Condition 2: validate with the hasher's OWN published grammar object, exported from
  `src/lib/canonical/json.ts`, so validator and hasher cannot drift; plus a named array-count bound.
- Condition 3: precise comment + extended test (no bot-endpoint rate row; preamble writes occur).
- Condition 5: closure blocks appended to `17` for C-WPC-1 and C-WPC-2.
- Condition 6: new change-group record `21-wp-f-change-group-record.md`.
- Condition 7: `015` recorded as never applied / never through a PostgreSQL engine; no claim.

## Verification (real, at commit HEAD)

- `npx vitest run tests/functions/register-identity-bot-actions-lineage.test.ts` — exit 0, 1 file, **38 tests passed**.
- `npm test -- --run` — exit 0, **78 files passed / 1 skipped; 2,087 tests passed / 3 skipped**.
- `npm run lint` (`tsc --noEmit`) — **exit 0**, no diagnostics.
- `npm run build` — **exit 0**, `built in 10.85s`.
- `node scripts/check-invariants.mjs` — deliberately NOT run (fail-open on this host). No
  `@ts-expect-error` cited as evidence (tsconfig excludes `tests`).
- Commit: **79d1073** — 3 files, +442 / -33 (`netlify/functions/register-identity.ts`,
  `src/lib/canonical/json.ts`, `tests/functions/register-identity-bot-actions-lineage.test.ts`).
- Planning records written but deliberately NOT committed (the plan folder is untracked; prior
  WP commits are code-only): `20-birth-sequence-order-wpf.md`,
  `21-wp-f-change-group-record.md`, the closure blocks in `17-implementation-corrections-wp-c.md`.

## Last completed step

STEP 6 — read the implementation: `register-identity.ts` (full, 2,936 lines), `canonical/json.ts`
(grammar region + relay-array + constants), `spawn-log.ts` (`exportBirthProof`), the lineage test
file (full), the sibling bot-actions test regions, migration `010` `role_grants`, `_lib/nip98-replay.ts`
and `_lib/rate-limit.ts` write paths, `tsconfig.json`, `.gitignore`.
STEP 7 — four `.bak-wpf-2026-10-21` backups created; all four confirmed ignored by `.gitignore:24`.
STEP 8 — conditions 1-4 implemented in code + tests (11 new tests); conditions 5-6 written into
`17` and `21`; condition 7 stated. STEP 9 — test/lint/build green (see above). STEP 10 — committed
79d1073. STEP 11 — re-ran all three checks at HEAD: green.

---
type: plan
date: 2026-10-21
project: satnam-v0.2
status: complete
role: implementation-agent
plan_id: 22-plan-bot-mother-lineage-expiry-build
work_package: WP-E (credential envelope and storage)
tags: [checkpoint, wp-e, authority-credential, vault-ops, satnam-v0.2]
---

# Checkpoint — Implementation WP-E

Session: impl-wp-e-2026-10-21
Plan: 22-plan-bot-mother-lineage-expiry-build
Work package: WP-E — credential envelope and its storage

## Ordered steps

1. Read mandated policy files (AGENTS.md, implementation-agent, engineering-lead, production-change-policy, agent-and-skill-security-policy).
2. Read approved design (`09`), patch (`13`), D-2 amendment (`16`), G2d verdict (`14`) in full.
3. Read building blocks: `src/lib/canonical/json.ts`, `src/lib/bots/spawn-log.ts`, `database/migrations/015_bot_lineage_and_expiry.sql`, `src/lib/vault/types.ts`, `src/lib/vault/vault.ts`, `src/lib/nip46/presence.ts` seam.
4. Record baseline test/lint/build state.
5. Implement `src/lib/authority/credential.ts`.
6. Implement `src/lib/authority/store.ts`.
7. Extend `src/lib/vault/types.ts` (AuthorityCredential 27 members, AuthorityCredentialRecord, five VaultOps methods).
8. Implement the five methods in `src/lib/vault/vault.ts` with subject/card-UID validation before path construction.
9. Write tests: credential round-trip, assurance derivation, closed-set enforcement, attenuation, store round-trip through vault seam, path safety.
10. Run `npm test`, `npm run lint`, `npm run build`; record real tails and exit codes.
11. Self-review against acceptance criteria; stage only WP-E files; commit locally referencing the plan and WP-E; report SHA.

## Last completed step

STEP 11 COMPLETE — self-review done, nine files staged, local commit `c469a89` created on
`master` (parent `80e0910`). No push, no branch change.

## Verification on the final tree (step 10)

- `npm run lint` (`tsc --noEmit`): no output, **exit 0**.
- `npm test -- --run`: `Test Files 74 passed | 1 skipped (75)`,
  `Tests 1952 passed | 3 skipped (1955)`, **exit 0**. Baseline before WP-E was
  72/1 files and 1891/3 tests; the +2 files and +61 tests are the two new test
  files (46 credential + 15 store-vault). `npm test` alone is vitest in watch
  mode, so `-- --run` is the single pass the design's §12.3 asks QA to capture.
- `npm run build` (`tsc && vite build`): `✓ built in 11.10s`, **exit 0**.

### Invariant checker on this host — measured, not cited

- `node scripts/check-invariants.mjs` prints `All 12 invariants passed.` and exits
  0 while emitting `'grep' is not recognized` and Windows-`find` errors. **Not gate
  evidence** (`15-explainer-windows-vacuity-caveat.md`).
- Read from the script itself rather than from the diagnostic: `grepFiles()`
  swallows every non-1 exit and returns `''`, and `countFiles()` catches and
  returns `0`. With `grep` absent (`Get-Command grep` = False) and Windows `find`
  unable to parse the GNU-style invocation, the vacuous set on the plain PATH is
  **S1, S2, S4, S5, S6, S9, S10, S11 — 8 of 12**, not the five recorded in the
  brief. Genuinely executing: **S3, S7, S8, S12 — 4 of 12**.
- Manual substitutes, recorded as manual: production dependency count **21**
  (S8 cap 22, one slot unused — no dependency added); top-level Netlify function
  files **8** (S9 cap 8 — no function file added); `rg` over the S1/S2/S4/S5/S6/S11
  patterns matches only pre-existing SQL comment lines, the checker's own pattern
  string (S2) and three pre-existing `localStorage.setItem` calls (S4). None of
  those matches is in a WP-E file.

## Commit (step 11)

- `c469a895dbf7a6a0f28dfbe2e804cbe3f1f32236` on `master`, parent `80e0910` (WP-B).
  Nine files, 3,224 insertions, 10 deletions — all within this slice's declared
  scope plus the disclosed canonicaliser extension.
- Not staged: every `planning/` artefact (this checkpoint included, matching WP-A
  and WP-B), and the pre-existing unrelated modification under
  `planning/2026/10-october/08-plan-supabase-schema-replacement/`.
- No push. No branch created or switched. No remote, database, relay, `.env`,
  credential or migration touched.

## Child processes

None spawned beyond short-lived `npm`/`npx`/`node`/`tsc`/`vite`/`rg` invocations,
each of which exited before its call returned. No server, browser, lockfile or
long-running process.

## Decision taken at step 3 (consequential, disclosed)

`src/lib/canonical/json.ts` declares the five domain tags but implements payload
schemas for only `spawn-row` and `spawn-spec`; its own header says the authority
domains' "payload member sets are built by their own work packages (the credential
verifier …)". WP-E is that work package, and the design forbids a second
canonicaliser ("the only file in the tree that may stringify a hashed payload").
WP-E therefore extends `json.ts` with the `authority-credential` (27) and
`authority-commitment` (12) closed sets plus the two §8.3 grammars it lacks
(signatures, mandate refs). This is one file beyond the brief's four-file list;
the alternative is a forbidden second canonicaliser or an unimplementable slice.
The WP-B test that uses `'authority-credential'` as its *unknown-domain* exemplar is
re-pointed at a genuinely unknown name — the assertion ("unknown domain throws")
keeps its exact strength.

## Child processes

None spawned.

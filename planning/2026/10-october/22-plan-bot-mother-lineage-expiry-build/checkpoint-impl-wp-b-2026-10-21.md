---
title: Implementation Checkpoint — WP-B (canonicalisation, row/spec hashing, chain verifier, proof export)
type: plan
date: 2026-10-21
project: satnam-v0.2
status: complete
tags: [implementation, checkpoint, lineage, hashing, canonicalisation, wp-b]
---

# Implementation Checkpoint — WP-B

- Session id: `impl-wp-b-2026-10-21`
- Plan id: `22-plan-bot-mother-lineage-expiry-build`
- Work package: **WP-B** — canonicalisation, domain separation, `spec_hash`, `row_hash`, the chain verifier, the birth-proof export. A pure module and its tests.
- Executor: Implementation Agent (`opencode-go/deepseek-v4.1-flash`)

## Ordered step list

1. Read mandated governance files (Company OS `AGENTS.md`, `implementation-agent.md`, `engineering-lead.md`, `production-change-policy.md`, `agent-and-skill-security-policy.md`).
2. Read design `09-design-final-engineering-lead.md` in full.
3. Read patch `13-design-patch-engineering-lead.md` in full (supersedes the design where they differ).
4. Read amendment `16-amendment-d2-deferrability-and-withdrawal.md` in full.
5. Read security verdict `14-security-verdict-g2d.md` in full.
6. Read `database/migrations/015_bot_lineage_and_expiry.sql` (ground truth for columns and types).
7. Read `src/lib/nip-skl/skill-registration.ts` (the existing `manifest_hash` canonical-payload pattern).
8. Record baseline repo state and conventions.
9. Implement the canonicaliser, the five domain tags, the grammars, `renderTimestamp`.
10. Implement `spec_hash`, `row_hash`, the genesis sentinel, the allowlists.
11. Implement the connectedness verifier.
12. Implement the birth-proof export.
13. Write the tests (row storage round trip, spec round trip, sorted-from-unsorted, relay URL, grammar and unknown-key rejections, fork, genesis, `-0`, plus K1).
14. Run `npm run lint`, `npm test -- --run`, `npm run build`; record real output and exit codes.
15. Run `node scripts/check-invariants.mjs` and measure which invariants execute; state that it is not gate evidence.
16. Self-review the diff against the brief and the design; stage only the four new files; commit locally.

## Last completed step

Step 16 — self-review complete; four files staged; local commit created. See
"Commit" below for the SHA.

## Verification on the final tree (steps 14–15)

- `npm run lint` (`tsc --noEmit`): no output, **exit 0**.
- `npm test -- --run`: `Test Files 72 passed | 1 skipped (73)`,
  `Tests 1891 passed | 3 skipped (1894)`, **exit 0**. Baseline before WP-B was
  70/1 files and 1807/3 tests; the +2 files and +84 tests are the two new files.
  (`npm test` alone is `vitest` in watch mode; `-- --run` is the single pass the
  design's §12.3 asks QA to capture.)
- `npm run build` (`tsc && vite build`): `✓ built in 8.76s`, **exit 0**.

### Invariant checker on this host — measured, not cited

- Plain PATH: prints `All 12 invariants passed.` and exits 0 while emitting
  `'grep' is not recognized` and `'find' … File not found - "*.mjs"`. Reproduces
  the explainer's defect exactly.
- With `C:\Program Files\Git\usr\bin` first on PATH (`grep` = GNU grep 3.0):
  `1 of 12 invariants FAILED. Failed: S10`, exit 1, naming
  `netlify/functions/_lib/{nip98-replay,rate-limit,supabase-client}.ts` — the
  pre-existing S10 false positive. No `netlify/` file is touched by WP-B.
- WHICH SHELL INVOCATIONS ACTUALLY EXECUTED (measured by re-running WP-A's
  read-only diagnostic at
  `C:\Users\ov1kn\AppData\Local\Temp\opencode\invariant-exec-diagnostic.mjs`,
  which reproduces each command verbatim and records its status):
  - EXECUTED: S3, S4, S7, S8, S9 (8 functions, at the cap), S10, S12 = **7 of 12**.
  - DID NOT EXECUTE (status 255; `cmd.exe` splits the single-quoted `-E`
    patterns on `|`): S1, S2, S5, S6, S11 = **5 of 12**.
- **This result is not gate evidence.** Per `15-explainer-windows-vacuity-caveat.md`,
  gate language should read "invariants verified in CI on `ubuntu-latest`" until
  the checker is made fail-closed and given a canary.
- Manual check of the two new modules and their tests, recorded as manual and not
  as "invariants pass": `rg` for the S1/S2/S5/S6/S11 patterns over all four files
  returns no match (exit 1). Production dependency count is **21** (`S8` cap 22,
  one slot unused — no dependency added). `S9` reports **8** functions (at the
  cap — no function file added).

## Repo reality checked before editing (step 8)

- Branch `master`, HEAD `e3329db` (WP-A). No `src/`, `tests/`, `netlify/` or
  `database/` change was pending; the only modified tracked file was an unrelated
  `planning/` checkpoint, which this slice does not touch or stage.
- `src/lib/bots/` existed (`binding-payload.ts` only); `src/lib/canonical/` and
  `tests/lib/bots/` did not exist.
- `package.json`: `test` = `vitest` (watch), `lint` = `tsc --noEmit`,
  `build` = `tsc && vite build`; there is no `typecheck` script.
- `tsconfig.json` `include` = `["src","types","netlify"]` — `tests/` is not
  typechecked by `npm run lint`.
- `@noble/hashes` is an existing production dependency; `sha256`, `bytesToHex`
  and `utf8ToBytes` are already imported that way across the tree.

## Files created (four, all new)

- `src/lib/canonical/json.ts` — the canonicaliser, the five domain tags, the
  per-member grammars, `canonicalJson` / `canonicalPayload`, `renderTimestamp`,
  `isIsoUtcMillis`, the closed member sets, `CanonicalisationError`.
- `src/lib/bots/spawn-log.ts` — `computeSpecHash`, `computeRowHash`,
  `rowPayloadOf`, `verifySpawnChain`, `groupSpawnRows`, `exportBirthProof`,
  `GENESIS_PREV_HASH`, `SPEC_ALLOWLIST`, `ROW_MEMBERS`.
- `tests/lib/canonical-json.test.ts` — 49 tests.
- `tests/lib/bots/spawn-log.test.ts` — 35 tests.

No existing file was modified. No dependency, no Netlify function, no migration,
no database contact, no `.env`, no credential, no relay, no push, no branch.

## Named implementation decisions (fail-closed)

Recorded because the design leaves them to the implementer. None changes a
published formula; each is pinned by a test.

1. **`binding_id` admits null in the row payload.** The adopted eleven-member
   enumeration states "`binding_id` and `delegation_id` are lowercase UUIDs or
   `null`" (`01` §4.4, adopted verbatim by `09` §1.4/§8.4) and the column is
   nullable (`015:235`). A non-null rule would reject a shape the schema permits
   and make a legal row unverifiable.
2. **`spec.expires_at` admits null.** From the migration's type and stated
   meaning: `ADD COLUMN expires_at timestamptz` (nullable) and "NULL means
   permanent" (`015:187`, `015:207-211`). `01` §4.3 says the same ("or `null` for
   a permanent adult").
3. **The integer domain is non-negative** for `birth_depth`, `row_version`,
   `spec_version` and `delegation_allowed_kinds` elements: `decimal(version)` in
   §8.2 cannot render a sign, and a negative depth is outside the domain.
4. **Row-shape rules enforced from the migration's CHECKs** — `se_birth_shape`
   (`015:294-298`), `se_birth_parent_required` (`015:301-303`),
   `se_tombstone_shape` (`015:306-310`) — in addition to §8.4's prose, so the
   module can never hash a row the database would have refused.
5. **`spec.delegation_allowed_kinds` may be empty.** §6.1's non-empty rule is a
   *credential* member rule; §8.4 imposes none on the spec, and `01` §4.3 defines
   the empty list as "no delegation existed at birth".
6. **`parent_row_hash` for a genesis birth is the 64-ASCII-`0` sentinel** — the
   row's `prev_hash`, the only predecessor value a genesis row has (patch §9
   SEC-G2-BM-46(c)).
7. **Escaping is implemented, not assumed away.** §8.3 rule 8 says no grammar
   admits `"` or `\`; `spec.relay_hints`' `[\x21-\x7E]` class admits both, so
   strings are emitted by `JSON.stringify` (RFC 8785 §3.2.2.2). Pinned by an
   injectivity test.
8. **The tag version is read from the payload's own version member**, so a
   tag/member disagreement is unrepresentable rather than checked — stronger
   than, and not weaker than, the §8.2 equality rule.
9. **The walk is bounded by the row count** and reports a revisit, an exhausted
   bound and a short walk through the one published assertion
   (`walk-length-mismatch`) rather than a fourth reason. A predecessor cycle
   among rows whose stored digests recompute would require a SHA-256 collision and
   cannot be constructed as a fixture; the bound guarantees the verifier
   terminates whatever the data holds.

## Residual carried to WP-D (not resolvable in WP-B)

**R-WPB-1 — `row_version` is a hashed payload member with no column.** The
eleven-member payload carries `row_version`, but `spawn_events` has fourteen
columns and none of them is `row_version` (`015:231-246`; `05` §3.2 is the same).
`01` §4.4 fixes the value at the integer `1` for this contract, so the *value* is
not ambiguous, but the *source* is: a verifier rebuilding a row from stored
columns cannot read it. `SpawnEventRow` therefore requires the field explicitly —
the module never defaults it — and the test's storage adapter takes it as an
argument. WP-D must decide one of: a column, a documented contract constant, or
version-trial parsing (`05` §4.2.5's dispatch rule). Resolving it here would have
meant either modifying `015` (out of scope) or inventing a default (forbidden).
Failure direction if a caller guesses wrong is loud and fail-closed: every row
fails `row-hash-mismatch`, never passes silently.

## Not in this slice, deliberately

- The twelve-member commitment, `cred_digest` and the credential verifier (WP-D).
- The append protocol and its retry loop, the tombstone sweep (WP-C/WP-D).
- The bunker's delegated-authority predicate (WP-C) and `register-identity`
  (WP-D). No caller was wired anywhere.
- Security verdict G2d's R1–R4: R1 and R2 are text corrections in `09`, R3 is a
  migration comment WP-A handled, R4 is the `bot_authorize` prepare mode (WP-D).
  No `planning/` file was edited by this slice.
- `16-amendment-d2-deferrability-and-withdrawal.md` governs the D-2 supersession
  objects only; it changes nothing in this module.

## Commit

Staged exactly the four files above. Nothing under `planning/` is staged, and the
pre-existing unrelated `planning/` modification is untouched.

- Commit: **`80e0910331350ed315d81d02050a53302cfbfaef`** on `master`, parent
  `e3329db` (WP-A). Four files, 2,619 insertions, 0 deletions.
- No push. No branch created or switched. No remote contacted.
- Post-commit `git status` shows no change outside `planning/`.

## Child processes

None spawned beyond short-lived `npm`/`node`/`tsc`/`vite`/`rg` invocations, each
of which exited before its call returned. No server, browser, lockfile or
long-running process.

## Blockers / notes

none — slice complete

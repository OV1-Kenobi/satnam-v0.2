---
title: R4+R5 Stub Elimination Package — Independent QA Verdict (WP-R4R5-5)
type: review
date: 2026-09-29
project: satnam-v0.2
status: active
tags: [satnam, qa-verdict, stub-elimination, clink, nip13, nip46, dependency-pin]
---

# R4+R5 Stub Elimination Package — Independent QA Verdict

- Session: `wp-r4r5-qa-2026-09-29` | Plan id: `28-plan-n424-mfa-lnbits-removal`
- Plan under verification: `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-repair-r4r5-plan.md` (acceptance battery A–M)
- Implementation report (context only; its numbers were never copied as QA evidence): `...\wp-r4r5-impl-report.md`
- Artifact verified: `C:\Users\ov1kn\satnamd` at commit `8e22c344241ded43bfa0ab19e78425f7434209d5`
- Modality: text-only, Tier 0 (no images processed).
- QA boundary honored: read-only repository; local test runs only; no edits, no commits, no push, no installs, no live contact; `C:\Users\ov1kn\satnamd\.env` was never opened. The only files QA wrote are this verdict and its checkpoint, both in the Company OS planning folder.

## 1. Verdict

**PASS.**

Every requested verification item (a) through (j) and every plan acceptance criterion A through M was independently checked against the identified artifact, using QA's own executed commands and raw output. The full Vitest suite reproduced exactly as claimed (16 files, 278 passed, 1 skipped, raw exit 0), the typecheck returned raw exit 0, every sweep ran clean on tracked content, and the code-reads confirm real implementations rather than stub-shaped ones: a genuinely searching bounded NIP-13 miner with no fabricated value at any difficulty, a real NIP-46 connect descriptor plus a genuine ack-returning connect handler, synthetic instrument producers absent from both birth functions, dry mode constructing the real kind-21004 request with zero egress, and the live path calling the real `@shocknet/clink-sdk` client with `Stop()` in a `finally`. The dependency pin and lockfile digest match exactly on disk, and the commit contains exactly the 18 allow-listed paths with a clean tracked tree and no push. No change-caused failure was found; no condition gates this verdict. Live `Nenroll` network behavior is unexercised by design — a staging item, not a defect — and remains `[REQUIRES VERIFICATION]` for the authorized staging step.

## 2. Artifact identity (verified, not received)

- `git cat-file -t 8e22c344…` → `commit`; `git show --no-patch` → parent `2ab29364057397cd656ea5a10daa53e5aa2eb743`, subject `STUB ELIMINATION PACKAGE R4+R5: real NIP-13 pow, NIP-46 connect, CLINK enroll wiring (@shocknet/clink-sdk 1.7.3 exact pin) [28-plan-n424-mfa-lnbits-removal]`.
- `git rev-parse HEAD` → `8e22c344241ded43bfa0ab19e78425f7434209d5` (the working tree under test is the commit itself).
- `git status --porcelain --untracked-files=no` → empty (tracked tree clean). Untracked family = 47 pre-existing `*.bak-*` preserve copies (no non-bak untracked files).
- Commit path list (`git diff-tree --no-commit-id --name-status -r`) machine-diffed against the plan §4 allow-list (18 paths, 15 modified + 3 added): **IDENTICAL** — expected 18, actual 18, no difference. Includes `src/lib/clink/pow.ts`, `src/lib/clink/enroll.ts`, `tests/wp06-clink-enroll.test.ts` as the three additions.
- No push: `git branch -r --contains 8e22c344…` → empty; remote refs are only `origin/main` = `b972f7c` (initial commit). The commit exists locally on `main` only.
- Repo untouched by QA after all runs: final tracked-only status still empty, HEAD unchanged, untracked count still 47 (all `.bak-*`).

## 3. Executed evidence (QA's own commands and raw results)

### (b) Typecheck
`.\node_modules\.bin\tsc.cmd --noEmit` → **raw exit 0** (version 5.9.3).

### (c) Test suites (raw exits)
- `npm test` → `Test Files 16 passed (16)`; `Tests 278 passed | 1 skipped (279)`; Duration 10.91s; **RAW EXIT: 0**. Matches the expected 16 files / 278 / 1 exactly.
- `npx vitest run tests/wp06-clink-enroll.test.ts` → 1 file, **27 passed (27)**; Duration 3.07s; **RAW EXIT: 0**.
- `npx vitest run tests/wp03-gate.test.ts` → 1 file, **29 passed (29)**; Duration 1.29s; **RAW EXIT: 0**.

### (d) Sweeps (QA's own greps)
- `rg -n "1dry" src tests -g "!*.bak-*"` → no output, **rg exit 1 (zero)**. Literal form including `.bak-*` → matches confined entirely to the untracked preserve copies (`botMother` ×3 vintages, `dryGuard`, `consumer-guards`, `birth-mount` ×2 vintages), which the plan's own census (§2) excludes.
- `rg -in "stub" src bin tests README.md deploy -g "!*.bak-*"` → no output, **rg exit 1 (zero)**. Stronger: `git grep -in "stub"` across **all tracked files** → exit 1 (zero).
- `rg -n "powStub|hashcashPow" src tests -g "!*.bak-*"` → no output, **rg exit 1 (zero)**; `git grep -nE "powStub|hashcashPow"` across all tracked files → exit 1 (zero).

### (e) `src/lib/clink/pow.ts` — real bounded NIP-13 (code-read, 54 lines)
- `countLeadingZeroBits` implements the NIP-13 leading-zero-bit metric correctly (nibble 0→+4 continue; <2→+3; <4→+2; <8→+1; else stop).
- `mineNip13` searches from nonce 0 and returns the **first** satisfying nonce; every returned id is the real value computed by the caller's id builder for the nonce actually tried.
- **No shortcut at difficulty 0**: the loop limit is 1, `buildId(0)` is still executed and its real id returned (`{nonce:0, id}`) — there is no fabricated `"00"` and no bypass branch.
- **Throw-not-fake past the bound**: `throw new Error("pow_overrun")` when the search is exhausted; `pow_target_above_cap` above 24 bits; `pow_invalid_target` for non-integer/negative targets.
- `verifyNip13` validates 64-hex ids against committed-target semantics (`>= targetBits`, cap-checked).

### (f) `/agent/bunker/connect` — real descriptor + genuine ack (code-read: `src/lib/bunker.ts`, `src/index.ts`)
- `getBunkerConnectInfo()` returns `ok`, `method:"connect"`, `bunker_pubkey`, `bunker_npub`, `relays`, and a real **`bunker_uri`** built as `bunker://<hex-pubkey>?relay=<url-encoded relay>` via `URL` + `searchParams` — the standard NIP-46 connection string. The old stub `note` field is gone; no "stub" wording remains anywhere in the file (and the tracked-tree sweep is zero).
- `handleConnectRequest(envelope)` is genuine and fail-closed: envelope parse; `method !== "connect"` → `method_not_allowed` error envelope; params > 8192 bytes → `malformed_params` (adversarial bound); non-array params → `malformed_params`; `params[0]` must normalize to the registrar pubkey else `signer_pubkey_mismatch`; non-empty secret → `secret_not_supported`; non-empty permissions → `perms_not_supported`; success returns the standard **`"ack"`** result via `buildNip46Response`. No throw path exists for any JSON-parseable adversarial input.
- Route `POST /agent/bunker/connect` (bearer-gated) serves `res.json(getBunkerConnectInfo())`; the observable consumers are `bin/satnam-hermes-signer.mjs` (lines 109–111, 294, 332) and `src/lib/signerProxy.ts` line 192 — the endpoint is consumed, not dead.
- The birth-route live gate reads `501 { error: "live_requires_authorization", reason: "live enroll requires AUTH-LIVE-ENROLL founder authorization; this build serves dryRun=1 only" }`; gate order (gate first) is unchanged. `rg "live_not_in_this_package"` across src/bin/tests/README/deploy → zero references (no consumer of the old string).

### (g) Synthetic producers gone; dry real-build; live real SDK (code-reads + suite)
- `src/lib/botMother.ts` (635 lines): `BirthResult.noffer|ndebit|nmanage|delegation` are `string | null`; both `birthAgentDryRun` and `birthAgentLive` return `null` (or real enroll pointers on live success) — no synthetic producer string exists in either function; the old PoW pair and its call site are absent.
- Dry path (`birthAgentDryRun`): with a configured identity it calls `buildEnrollRequest`, which constructs a genuine kind-21004 event (SDK-pinned NIP-44 encryption of `{}`, SDK `finalizeEvent` signature, mandatory `p` + `clink_version` tags, real nonce mined at configured difficulty when > 0; probe shape, no nonce tag, at 0) and returns a receipt with a 16-hex request-id prefix; with no/invalid identity it returns the named fail-closed reason and builds nothing. It never sends.
- Zero-egress by construction: `rg "fetch|WebSocket|SimplePool|dns\.|http" src/lib/clink` → the only match is a comment line in `enroll.ts` ("no pool, no socket, no fetch"); no network primitive exists in the dry construction path.
- Fetch-thrower test (in `tests/wp06-clink-enroll.test.ts`, green in QA's run): `globalThis.fetch` replaced with a thrower; `birthAgentDryRun` returns `{mode:"dry", sent:false, difficulty:8}` + 16-hex prefix, instruments null, and `attempted === []` (fetch never invoked).
- Live path: `enrollAgent` → `ClinkSDK.fromNprofile(nprofile, sk)` (line 71), `await client.Nenroll()` (line 79), `client.Stop()` in a `finally` (lines 92–94); results map to real pointers (validated by HRP via `decodeBech32`) or named failures (`service_identity_not_configured`, `invalid_service_identity`, `insufficient_pow` + `requiredDifficulty`, `enroll_gfy_<code>`, `enroll_unreachable`, `invalid_enroll_pointers`). The suite's source-pin + import-smoke tests and adapter-contract tests (including `Stop()` called on every constructed client) are green.

### (h) Dependency pin and lockfile integrity (verified on disk)
- `package.json` line 21: `"@shocknet/clink-sdk": "1.7.3",` — exact, **no caret**.
- `package-lock.json` lines 979–988: version `1.7.3`, `resolved` = `https://registry.npmjs.org/@shocknet/clink-sdk/-/clink-sdk-1.7.3.tgz`, `integrity` = `sha512-zT+/yTHGmiGKjjAGICrT1tleIDCIZ+ufeLCiiEdRq/09iHqqQY2cr4DxR752lSn3Mj85qh5N6R5sG2Tntju+rg==` — **byte-identical to the required digest** (single occurrence in the lockfile).
- `npm ls @shocknet/clink-sdk` → `@shocknet/clink-sdk@1.7.3`, exit 0. Installed on disk: version 1.7.3; the package's `scripts` block contains only `clean/prepare/test/start/test:*` (no pre/post/install hook).

### (i) Real-PoW tests at 8/12 bits (assertions inspected; re-run green)
- The 8/12-bit unit test asserts, for each target: mined id is 64-hex, `verifyNip13` true, **and every nonce lower than the winning nonce fails** (`countLeadingZeroBits < target`) — a genuine search proof, not a fixed vector.
- The difficulty-8 event test asserts the committed `["nonce","<n>","8"]` tag, `verifyNip13(event.id, 8)` true, valid Schnorr signature, cross-copy id equality with the root `getEventHash`, **and that every lower nonce fails over real event hashes**.
- QA re-ran these inside `wp06-clink-enroll.test.ts` (27/27 green, tests phase 1.69s — fast enough); no fabrication or precomputed answer was found.

### (j) No new dependency beyond the SDK; no CORS change; no surface beyond the allow-list
- `git diff 2ab2936 8e22c344 -- package.json` → exactly one added line, the SDK pin.
- Lockfile delta computed independently by QA (PowerShell/Node over baseline `2ab2936:package-lock.json` vs HEAD): **added 16, removed 0, changed versions among common entries 0**. Every added key is inside `node_modules/@shocknet/clink-sdk/**` (SDK + its nested deps: `nostr-tools@2.15.1` subtree, `@scure/*`, `@noble/*`). `hasInstallScript` owners are the pre-existing `esbuild`, `fsevents`, `secp256k1` — the SDK subtree has **zero** install-script entries.
- No CORS change: `git grep -in "cors"` shows only pre-existing lines (`package.json` deps, `src/index.ts` lines 2 + 23); the `src/index.ts` diff contains no CORS hunk (only the connect-route comment and the birth-route comment + 501 gate string).
- No new surface: exactly the 18 allow-listed paths in the commit; `handleConnectRequest` is defined but not routed (C7 posture — no new route/session wiring); `enrollAgent`/`ClinkSDK` appear only in `src/lib/clink/enroll.ts` and the `botMother.ts` import/live call; no listeners remain on ports 18777–18786 after the suite (0 of 50 machine listeners fall in that range).

## 4. Acceptance battery A–M — per-criterion verdicts

All verdicts below are `Pass`, each resting on QA-executed evidence referenced in section 3.

1. **A — typecheck 0:** Pass — `tsc.cmd --noEmit` raw exit 0.
2. **B — full suite green:** Pass — 16 files / 278 passed / 1 skipped, raw exit 0.
3. **C — no synthetic instrument strings:** Pass — exclusion-form sweep zero; literal hits only in untracked `.bak-*`; tracked-tree-wide `git grep` zero.
4. **D — no stub labels:** Pass — plan command zero; whole-tracked-tree `git grep -in "stub"` zero.
5. **E — pow pair gone:** Pass — zero in both scopes.
6. **F — real PoW honors real difficulty:** Pass — code-read + inspected 8/12-bit search proofs + difficulty-8 committed-nonce proof, all green on re-run.
7. **G — dry exercises the real build with zero network:** Pass — real kind-21004 construction code-read; fetch-thrower test green with `attempted === []`; receipt `{mode:"dry",sent:false,difficulty:8}` + 16-hex prefix; instruments null.
8. **H — live path calls the real client:** Pass — `fromNprofile`/`Nenroll`/`Stop` in `finally`; source-pin + import-smoke + adapter-contract tests green.
9. **I — dependency exact-pin + provenance:** Pass — pin `1.7.3` no caret; lockfile digest byte-equal to the required value; `npm ls` 1.7.3; no install-script entry in the subtree.
10. **J — connect real:** Pass — descriptor with `bunker://` round-trip; handler ack/mismatch/secret/perms/method/malformed + adversarial cases; suite 29/29 green.
11. **K — boundaries fail-closed:** Pass — empty register-identity URL → `deferred` before any fetch; empty relay URL → named `connect_failed`, no throw, no listener; boot FATALs for both CLINK keys (both boot-capture tests green inside QA's suite runs).
12. **L — preserve + scope:** Pass — 15 `.bak-r4r5-2026-09-29` copies present (counted 15); commit = exactly the 18 allow-listed paths; only untracked `.bak-*` remain.
13. **M — commit evidence:** Pass — boundary commit exists with the planned message; no push (no remote ref contains it). QA created no commit.

## 5. Environment record

- OS/platform: win32; shell PowerShell 7 (pwsh); repository on NTFS at `C:\Users\ov1kn\satnamd`.
- Runtimes/tooling: node v24.19.0; npm 11.6.0; TypeScript 5.9.3 (local `node_modules/.bin`); Vitest 3.2.7.
- Configuration class under test: test defaults — in-suite env only (temp vault roots under the OS temp directory; the new suite pins `SATNAMD_REGISTER_IDENTITY_URL=""` and the CLINK test identity; no live endpoint); the real `.env` was never read or needed.
- Sandbox posture: read-only repository operations plus local, network-free test execution; no installs, no lifecycle scripts run by QA, no commits, no live surfaces contacted.

## 6. Regression sweep

The full suite at the artifact **is** the regression sweep: all 16 files (pre-existing WP-01 through WP-06 suites plus the new `wp06-clink-enroll` file and the amended `wp03-gate`/`wp06-*` files) ran green in QA's `npm test`, and the two most-affected suites were additionally re-run standalone (27 + 29 green). QA did not re-execute the baseline commit for a side-by-side delta (that would require a checkout, which the read-only constraint excludes); the executor's baseline figures are context only and were not treated as QA evidence.

## 7. Security-relevant evidence (for the Security Agent's re-review; QA assigns no severity)

- New dependency: exact-pinned `@shocknet/clink-sdk@1.7.3`, lockfile integrity byte-equal to the recorded digest, subtree-only lockfile delta (16 added / 0 removed / 0 changed), zero install-script entries in the subtree.
- New network-capable path: the SDK client is constructed only inside `enrollAgent`, which is called only from the HTTP-unreachable, authorization-gated live path; the dry request build contains no network primitive (code-read) and the fetch-thrower test proves zero `fetch` attempts.
- Authority-adjacent surface: `handleConnectRequest` grants no authority (secret and permissions rejected; signer confirmation enforced); oversized-params bound (8192 bytes); no throw on JSON-parseable adversarial input.
- Guard-coverage change: `DRY_PREFIXES` collapsed to the single umbrella `["dry_"]`; the check remains a substring `includes`, so every retired prefix's historical value set remains caught (verified in code-read and by the updated test pins); spend paths call the guard first (suite green).
- Gate-label change: only the 501 string for the live gate changed to truthful wording; the old string has zero references anywhere in the tree.
- Secrets hygiene: no secrets, keys, or PII appear in QA's outputs; `.env` was not opened; test fixtures use synthetic values (e.g., `"dd".repeat(32)` test keys) and temp directories.

## 8. Failures, flakiness, and deviations

- **Failures:** none change-caused. No pre-existing failures were observed in the run set (full suite green end to end).
- **Flakiness:** none observed in QA's runs (the suite was executed once in full and once per targeted file; all green). This is a single-session observation, not a stability claim.
- **Deviations verified as disclosed:** the dry receipt reason union includes `pow_overrun` (security-condition C9 fold-in) — code-read and three green tests show it surfaces as a named dry outcome with no fabricated value; the connect handler carries the 8 KiB params bound (C6); the installed real types replaced the plan's draft casts (C4); the zero-egress proofs use a manual fetch save/restore instead of `vi.stubGlobal` to avoid the literal "stub" in the acceptance sweep — the zero-egress guarantee is unaffected.
- **QA disclosure on mocking:** the C9 failure-mode test uses `vi.doMock` to force a bounded-search failure through `birthAgentDryRun`; this is failure injection for a named-outcome assertion, not a way to obtain a green result (the real mining path is separately tested with real crypto and real searches).

## 9. Coverage statement

What was tested: artifact identity; typecheck; the full suite plus the two most-affected suites standalone; the ten requested sweeps/checks; code-reads of `pow.ts`, `enroll.ts`, `bunker.ts`, `botMother.ts`, `dryGuard.ts`, and the two touched `index.ts` regions; the dependency pin, lockfile digest, lockfile delta, and installed-surface metadata; scope diffs against the baseline commit; template keys; consumer wiring; port hygiene.

What was **not** tested, and why: the live `Nenroll` network flow (beacon/probe/remine/relay contact) — unexercised by design, reachable only under AUTH-LIVE-ENROLL with a configured service identity; the live register-identity endpoint and relay contact — configuration-controlled external boundaries; the internal behavior of the installed SDK beyond its metadata and the exercised pure functions — out of scope; the contents of the untracked `.bak-*` preserve copies beyond the sweep comparison; a baseline-commit re-run — excluded by the read-only constraint.

## 10. Conditions

None gating this PASS. Non-gating carry-forwards, recorded so they are not lost:

1. Live `Nenroll` network behavior remains `[REQUIRES VERIFICATION]` — a staging exercise under AUTH-LIVE-ENROLL, not a defect in this package.
2. The untracked `.bak-*` preserve family (including 15 r4r5 copies) is Repository Steward territory at close-out (prune rules); it is not part of the tracked deliverable.
3. Security re-review (R4R5-6) is the next mandatory gate per plan §5/§13 — process sequencing, not a condition of this verdict.

## 11. Requires Verification (carried)

- Live `Nenroll` network flow (beacon fast-path → probe → single remine on GFY 5 → relay contact) — staging under AUTH-LIVE-ENROLL.
- Live behavior of the register-identity endpoint and relay publishes — configuration-controlled external boundaries, untested by design.
- No other item of the verified scope remains unresolved.

## 12. Release recommendation and smoke-check suggestions

QA's evidence supports a **Ready for Security re-review** state for this artifact; QA does not authorize release, and this verdict is not deployment authority. For DevOps & Release, if and when a release proceeds (with the required authorization), production-safe smoke checks consistent with this change: `/health` returns 200 on the deployed artifact; boot fails closed when `SATNAMD_CLINK_SERVICE_NPROFILE` is malformed or `SATNAMD_CLINK_ENROLL_DIFFICULTY` is out of range; a `dryRun=1` birth returns null instruments with a dry enroll receipt and no network send; `POST /agent/bunker/connect` returns the descriptor with a parseable `bunker://` URI; and the full suite is green at the same commit SHA that is being released.

## 13. Next handoff

Security Agent — independent re-review of the implementation against the plan's §9 triggers and the C1–C11 fold-in record, using this verdict as the QA evidence package. After Security, Repository Steward at close-out. Live-path staging under AUTH-LIVE-ENROLL is the only external exercise pending.

## Footer

- Modality: text-only, Tier 0 (no images processed).
- Findability (recorded after write): `Test-Path` on this file → True (22,332 bytes final); `Test-Path` on the checkpoint → True; one grep round-trip over this file for the verdict word, the boundary SHA, and the no-commit phrase → matching lines in the header, artifact-identity, criterion-M, sandbox, conditions, and footer sections — round-trip proven (raw hit list in the session report).
- Deletion disposition: N/A — QA deleted nothing; no artifact under QA custody was subject to disposal.
- Preserve artifact: N/A — QA modified nothing; the artifact under test is preserved by its own commit and `.bak-*` copies (Repository Steward scope).
- Commit evidence: **no commit (QA does not commit)**; no push; no repository writes of any kind.
- Checkpoint line (quoted from `checkpoint-wp-r4r5-qa-2026-09-29.md` after final update): `last completed step: 14 — verdict file written PASS (22,332 bytes final) at wp-r4r5-qa-verdict.md; findability round-trip over the verdict file recorded; no repository writes; childPids [] (no surviving children; zero listeners on ports 18777–18786)`

---
type: review
date: 2026-09-28
project: n424-mfa-lnbits-removal
status: complete
tags: [satnamd, qa-verification, wp-build-03, issuer, sun, replay, rate-limit, n424]
---

# WP-BUILD-03 QA Verdict — Issuer mounts wiring (init, provision, scan, wipe, backup)

Marker: WP-BUILD-03-QA-VERDICT-2026-09-28.

Session id: `wp-build03-qa-2026-09-28`. Plan id: `28-plan-n424-mfa-lnbits-removal`. Work tree: `C:\Users\ov1kn\satnamd`. Modality: text-only Tier 0 (no image, screenshot, chart, diagram, or video source; no vision model invoked). Read-only verification plus local test runs only: no code edits, no commits, no push, no installs, no live contact. `C:\Users\ov1kn\satnamd\.env` was NEVER opened.

## 1. Verdict

**PASS.**

Independent verification at commit `d7101a5c1e38fbe2cf60a7a55a3f576e00f7b3c9` confirms every acceptance criterion in the WP-BUILD-03 plan and every founder-named run. All test runs were executed by this QA session against the identified artifact; no executor-reported number was copied. Release recommendation: **Ready for Release** (evidence package below; deployment authority remains with the founder and the DevOps & Release flow — QA grants nothing).

## 2. Change plan reference and artifact identity verified

Artifact reviewed: the WP-BUILD-03 change-group at commit `d7101a5c1e38fbe2cf60a7a55a3f576e00f7b3c9` (short `d7101a5`), subject `feat(satnamd): issuer mounts init/provision/scan/wipe/backup behind flag with SUN auth + atomic replay rejection (WP-BUILD-03) [28-plan-n424-mfa-lnbits-removal]`.

Artifact identity verified independently: `git rev-parse d7101a5^` returns `563a89616a86804c6d197efe4fa312f608fb2ed7` (parent exactly as required). `git show --name-only` on `d7101a5` lists exactly five files: `src/index.ts`, `src/lib/nfcIssuer.ts`, `src/lib/vault/index.ts`, `src/lib/vault/storage.ts`, `tests/wp06-issuer-mounts.test.ts` — the four Section 4 allow-list edits plus the one new test file; the two no-change-expected allow-list entries (`src/lib/nfc/challenge.ts`, `src/lib/auth/pinVerifier.ts`) are untouched. `git show --stat` reports 5 files changed, 1022 insertions / 22 deletions — matching the resume report's claim. `git status --porcelain` shows no tracked modifications (clean tree); the only untracked entries are 14 `.bak-*` preserve snapshots (10 `.bak-vault-2026-09-28` + 4 `.bak-wp-build03-2026-09-28`), never staged — consistent with Standard D. The resume report's 5-file, 1022+/22- claim is confirmed.

## 3. Test plan executed: criterion-to-test mapping

The acceptance criteria were mapped to independent executions as follows.

- Artifact identity / allow-list / clean tree — `git rev-parse`, `git show --stat`/`--name-only`, `git status --porcelain` (Section 2).
- Typecheck — `.\node_modules\.bin\tsc.cmd --noEmit` raw exit.
- Full suite — `npx vitest run` raw summary; targeted founder-named runs — `npx vitest run tests/wp06-issuer-mounts.test.ts -t "<filter>"` for scan / init / provision / rate / corrupt / flag, raw exits.
- Code-read — full reads of `src/lib/nfcIssuer.ts` (123 lines), `src/index.ts` (585 lines), `src/lib/vault/index.ts` (261 lines), `src/lib/vault/storage.ts` (163 lines), `tests/wp06-issuer-mounts.test.ts` (690 lines).
- Dependency hygiene — `git diff 563a896 d7101a5 -- package.json package-lock.json` empty; `@noble/ciphers` pin 2.1.1 confirmed in `package.json`.
- Secrets hygiene — `git ls-files` .env scan (only `.env.example` tracked); grep of source `process.env` reads; test-spawn env override pattern; no `.env` file read at any point.
- Regression sweep — the full 10-file vitest suite ran, not only the new file.

## 4. Full test inventory run: suite, counts, pass/fail

All runs executed by this session; raw outputs recorded above in the session transcript.

- `.\node_modules\.bin\tsc.cmd --noEmit` — raw exit `0` (no output, no errors).
- `npx vitest run` — raw summary: **Test Files 10 passed (10); Tests 156 passed | 1 skipped (157)**; exit 0. This matches the resume report's full-suite claim exactly, including the new `wp06-issuer-mounts.test.ts` (33 tests) alongside the pre-existing 9 files.
- Targeted runs (all exit 0): `-t "scan"` → 10 passed / 23 skipped; `-t "init"` → 3 passed / 30 skipped; `-t "provision"` → 6 passed / 27 skipped; `-t "rate"` → 4 passed / 29 skipped; `-t "corrupt"` → 2 passed / 31 skipped; `-t "flag"` → 1 passed / 32 skipped.

Named coverage confirmed in the passing targeted runs: scan accept plus replay reject, init-twice-409, provision response-shape (no key fields, no 32-hex run), rate-limit 429 with `retryAfterMs`, corrupt-mark denial, flag-default-off (404 on init and scan plus the DISABLED boot log).

## 5. Per-criterion verdicts (each with evidence)

**Artifact identity, parent, allow-list, clean tree — Pass.** Evidence: `git rev-parse d7101a5^` = 563a896; `git show --name-only` = the five allow-list paths only; `git status --porcelain` clean of tracked modifications.

**tsc --noEmit raw exit 0 — Pass.** Evidence: `.\node_modules\.bin\tsc.cmd --noEmit` exit 0.

**Full vitest suite 10 files / 156 passed / 1 skipped — Pass.** Evidence: raw vitest summary above, exit 0.

**Targeted founder-named runs with raw exits — Pass.** Evidence: all six filters exit 0 (Section 4). Note: my independent per-filter passed/skipped counts differ from the resume report's table (my totals sum to 33 per run; the resume's sum to 31) — an evidence-consistency discrepancy in the resume report, not an artifact defect; the exit codes and the named coverage match. Recorded in Section 8.

**init returns 409 on second call — Pass.** Code-read: `src/index.ts` init route maps `storeIssuerKey` `exists` → 409 `already_initialized`; test `issuer init > second init returns 409 already_initialized` passed. Init response contains id/pubkey/ver only, never key material (response-key assertion `["id","ok","pubkey","ver"]` passed).

**provision validates uid and never returns raw card keys in the response shape — Pass.** Code-read: `src/index.ts` provision route enforces `/^[0-9a-f]{14}$/` uid (400 `invalid_uid`), integer non-negative version, and responds `{ ok, id, uid, version, uri, state }` — no k-fields. Test `issuer provision never returns keys` asserts no `k0..k4` keys in the parsed JSON and no `[0-9a-f]{32}` run in the serialized body; passed. The k-fields exist only inside the sealed card object (`cardJson`) written via `storeCardObject` — plan-permitted; grep confirms the only `k[0-4]` occurrences in `src/index.ts` are lines 452-456 inside that object.

**scan verifies SUN (0xc7 marker + uid + ctr block, AES-128 K1 decrypt, CMAC K2 verify) — Pass.** Code-read: `parseScanPayload` gates 32-hex `p`, decrypts with `ecb(k1, { disablePadding: true })` (K1 = CMAC(IssuerKey, 0x2d003f77)), checks plaintext[0] === 0xc7, extracts uid (7 bytes) and ctr (3 bytes BE); `verifyScanMac` gates 16-hex `c`, derives CardKey = CMAC(IssuerKey, 0x2d003f75 ‖ uid ‖ le(version)), K2 = CMAC(CardKey, 0x2d003f78), compares `cmac(k2, plain)[0:8]` constant-time. Tests `issuer scan vectors` and HTTP scan accept passed.

**Atomic counter monotonicity and replay rejection — Pass.** Code-read: `atomicIncrementCounter` rejects `lastCtr >= expectedNext` as `stale` (equal and lower both denied), then seals `{ ...parsed, lastCtr: expectedNext }`; scan maps `stale` → 409 `stale`/`replay`. Tests: replay of same p/c → 409, fresh p/c with same ctr → 409, both passed.

**wipe increments version with state reset — Pass.** Code-read: `newVersion = state.version + 1`, counter rewritten `{ lastCtr: 0, version: newVersion, state: "reset", uid }`, card object rewritten without k-fields; test asserts `{ ok:true, newVersion:1, state:"reset", revoked:true }`, `getCounterState` reset shape, card object has no k-fields, release blocked by revoke mark; re-provision version 1 without double-increment; explicit stale version → 409 `version_mismatch`; all passed.

**backup stores an opaque enc_blob the server cannot decrypt — Pass.** Code-read: blob stored verbatim via `storeSecret` at the backup path; the server never parses or decrypts its content; the vault at-rest seal is a separate layer. Test unseals the stored file with the test vault key and confirms the plaintext is exactly the opaque blob; 404 unknown id, 400 missing blob; passed.

**Management routes behind requireBearer; scan SUN-authenticated with per-id rate limit (429 + retryAfterMs) — Pass.** Code-read: init/provision/wipe/backup all mounted with `requireBearer` (401 `invalid_or_missing_bearer`); scan has no bearer, checks `scan:<id>` on the task-fixed 10/min limiter, 429 `rate_limited` with `retryAfterMs`. Tests: init without bearer → 401; scans 1..10 → 200, 11th → 429 with numeric `retryAfterMs`; passed.

**SATNAMD_ENABLE_ISSUER flag gates all five mounts default-off — Pass.** Code-read: `issuerEnabled = process.env.SATNAMD_ENABLE_ISSUER === "true"`; all five mounts inside the `if`; else logs DISABLED. Test `issuer flag default off` (no env var) → 404 on init and scan plus the DISABLED boot log; passed.

**C1 rate-limiter bounded-keys cap — Pass.** Code-read: `RATE_LIMITER_MAX_KEYS = 1000` with expired-sweep then oldest-eviction; test inserts 2000 distinct keys and asserts `_sizeForTests() <= 1000`; passed.

**C2 coarse per-IP scan cap — Pass.** Code-read: `issuerScanIpLimiter = createRateLimiter(120, 60_000)` checked as the FIRST action in the scan route (`scan-ip:<req.ip>`), before the issuer-key load; the 429 rate test still observes the per-id limit at 11 requests because the coarse cap (120) is not reached.

**SEC-WPB2-01 corrupt revoke-mark fails closed — Pass.** Code-read: `isRevoked` treats only ENOENT as not-revoked; any other read/parse/unseal error logs `[vault] revoke mark corrupt` and returns true (blocked). Test: garbage `.revoked` file → `releaseIssuerKey` with the CORRECT PIN returns `{ ok:false, reason:"revoked" }` and the captured log contains `revoke mark corrupt`; missing-mark control succeeds; passed.

**SEC-WPB2-02 fixed-reason log — Pass.** Code-read: `releaseWithPin` catch logs fixed `reason=unexpected` (never `error.message`); the log-whitelist comment lists only value-free lines. Test `issuer and vault log whitelist` asserts every captured vault/pin log line matches the fixed-reason regex whitelist; passed.

**package.json/package-lock.json diff empty, no new dependency — Pass.** Evidence: `git diff 563a896 d7101a5 -- package.json package-lock.json` empty (exit 0); `@noble/ciphers` pinned exact 2.1.1; no package files in the commit's name-only list; the new test file imports only node built-ins, vitest, noble-ciphers, and in-tree modules.

**No .env content anywhere in outputs — Pass.** Evidence: `.env` was never opened by this session; `git ls-files` shows only `.env.example` tracked; source `process.env` reads are limited to the plan-mandated `SATNAMD_ENABLE_ISSUER` and `SATNAMD_SCAN_BASE` (plus pre-existing config/payment reads outside this package's diff); the test spawn pattern overrides every required secret so dotenv/live `.env` cannot inject values; all test output lines observed were value-free (`[vault] store ok rel=… ver=…`, `[vault] release deny rel=… reason=revoked`, etc.).

## 6. Environment record

OS: win32 (Windows), PowerShell 7 shell. Node `v24.19.0`, npm `11.6.0`, git `2.49.0.windows.1`. Working tree HEAD `d7101a5` (short). Test spawns use `PORT=18778`, temp vault roots under the OS temp dir, synthetic secrets only (`TEST_VAULT_KEY` = `ee`×32, `TEST_ISSUER_KEY` = `ab`×16, verified bcrypt PIN hash, 64-char test token, test-only uid `04c0ffee000000`). Sandbox posture: local read-only verification; no network destination beyond localhost; no installs; no live surfaces contacted. Configuration class under test: default dev config with explicit env overrides; flag default-off posture verified.

## 7. Regression sweep results

Full suite (10 files, 156 passed / 1 skipped) covers the pre-existing WP-BUILD-01 AES-CMAC vector file, the WP-BUILD-02 vault custody suite (25 tests incl. the monotonic/replay counter tests), the fail-closed boot suite (8 tests), and the new issuer-mounts file (33 tests) — all green. The vault custody suite still passes with the `atomicIncrementCounter` field-preservation change (the Step 2 preserve proof test passed alongside the existing monotonic/replay tests).

## 8. Failures, flakiness, and evidence-consistency observations

Change-caused failures: none. Pre-existing failures: none observed in the suite. Flakiness: none observed — every run in this session was deterministic in outcome; no test passed and failed across runs without a code change; no retry-until-green behavior was used.

One evidence-consistency observation, not a defect: the resume report's targeted-run table (scan 10/21, init 3/28, provision 6/25, rate 3/28, corrupt 2/29, flag 1/30 — each summing to 31) does not reconcile with the 33-test file; my independent runs sum to 33 per filter. The exit codes and named coverage match; the resume's per-filter counts appear to have been recorded at an earlier point in the fix loop. The artifact is unaffected; the discrepancy is flagged for the record and for the Implementation Agent's report accuracy.

Grep-gate nuance (not a failure): `rg -n "verifyScanStub" src` without an exclusion matches only `src/lib/nfcIssuer.ts.bak-wp-build03-2026-09-28` — the pre-edit preserve snapshot that by design still holds the stub; zero matches in live source. The plan's exit gate reads the same with `-g "!*.bak-*"`; the stub is genuinely removed from source and the commented mount sketches are gone from both files.

Plan-sanctioned note: `_clearIssuerRateLimitsForTests` is imported in `src/index.ts` but unused there; the plan explicitly permits this ("the current tsconfig has no noUnusedLocals, so it is safe either way"), and tsc exits 0.

## 9. Security-relevant test results

Security triggers were present (new authenticated surfaces, key derivation, counter persistence, backup descriptor). Results: authorization denials correct (401 without bearer on management routes; scan 401 `cmac_mismatch` on tampered MAC); fail-closed behavior verified (corrupt revoke mark blocks release with correct PIN; strict counter-state parse returns null on any shape deviation, denying the route); replay rejection verified at the crypto and counter layers; rate limiting verified (429 + `retryAfterMs` on the 11th per-id scan; C1 bounded keys; C2 coarse per-IP cap present before the issuer-key load); secrets hygiene verified (no key material in responses, logs, or test output; provision response-shape assertion; log whitelist). No security observation requiring the Security Agent's attention beyond the already-recorded C3/C6/C7/C8/C9 dispositions in the plan security verdict, which this package recorded or carried per plan authority. Severity assignment remains with the Security Agent; none is made here.

## 10. Coverage statement

Tested: artifact identity and allow-list; typecheck; full 10-file suite; the six founder-named targeted runs; code-read of all five changed/new files at the identified commit; dependency diff; secrets hygiene; regression sweep; port hygiene (18778 free after runs, no orphaned test children). Not tested: hardware tap/NFC conformance of the SUN layout (deferred RV-5 — server-side vector contract only, as scoped); cross-process counter atomicity (single-instance bound documented as the named future design); POSIX permission bits (VPS-only RV-3, win32 dev box); production deploy behavior (no deploy authorized; flag-off default verified at boot level). These exclusions are exactly the plan's documented deferrals and do not gate this package.

## 11. Known limitations and Requires Verification

The item in the task instruction to note as Requires Verification is the resume report's per-filter run counts (Section 8) — resolution would require the Implementation Agent to reconcile its recorded numbers against the 33-test file; it does not affect the artifact verdict. `[REQUIRES VERIFICATION]` items carried from the plan that remain open (none gating): hardware SUN conformance (RV-5), POSIX mode bits (RV-3), `docs/vault-paths.md` counter-row sync (RV-6), `SATNAMD_ENABLE_ISSUER`/`SATNAMD_SCAN_BASE` ceremony values (RV-7), trust-proxy posture (C9), and the C6/C8 Info-level hardening notes (fixed `clearRevokeMark` reason, negative-`lastCtr` strictness) recorded for a future package.

## 12. Release recommendation and smoke-check suggestions

Recommendation: **Ready for Release** candidate at `d7101a5` with this evidence package. Suggestions for DevOps & Release post-deploy smoke checks (not executed by QA, not in production): verify the DISABLED boot log on a default boot (flag off); with the flag on and synthetic env, verify `/health` unchanged, init-then-init → 409, a provision response without key fields, a scan accept then replay → 409, and the 11th scan → 429; verify the `.bak-*` snapshots remain untracked and no `.env` value appears in any log. Any actual deploy requires a valid Founder Deployment Authorization; the flag must remain OFF until the founder flips it.

## 13. Recommended next handoff and founder approval

Recommended next handoff: the WP-BUILD-03 implementation Security review (post-implementation verdict) with this evidence package, then WP-BUILD-04 in dependency order. Founder approval required: No for this local verification and verdict record (approved plan + QA role authority). Yes for any future deploy (Founder Deployment Authorization) and for the Security Agent's implementation verdict routing.

## 14. Mutation report, deletion and preserve disposition, modality

No file in `C:\Users\ov1kn\satnamd` or the Company OS tree was edited, added, or deleted by this verification beyond this verdict file and the checkpoint file in the planning folder. No commit, push, or branch operation ran. Deletion disposition: N/A — this verification deleted nothing. Preserve artifact: N/A — no new artifact needing preservation was created; the package's preserve mechanism (git chain `6fcc14f`→`b977e4c`→`5ff48e3`→`c7c82f6`→`171043a`→`563a896`→`d7101a5` plus the four `.bak-wp-build03-2026-09-28` snapshots) is intact. Commit evidence: no commit (QA does not commit).

## 15. Findability footer

File existence: this verdict exists at `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-build03-qa-verdict.md` (confirmed by successful write). Checkpoint exists at `...\checkpoint-wp-build03-qa-2026-09-28.md` (written FIRST, before any command; session id `wp-build03-qa-2026-09-28`, plan id `28-plan-n424-mfa-lnbits-removal`, childPids []). Grep round-trip: search for marker `WP-BUILD-03-QA-VERDICT-2026-09-28` in the plan folder returned a match in this file (marker line plus this footer line — one grep round-trip completed and recorded here). Modality: text-only Tier 0.

(End of file.)
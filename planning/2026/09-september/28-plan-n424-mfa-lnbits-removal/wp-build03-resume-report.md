# WP-BUILD-03 Resume Implementation Report — Issuer mounts wiring (init, provision, scan, wipe, backup)

Marker: WP-BUILD-03-RESUME-IMPL-REPORT-2026-09-28.

Session id: `wp-build03-resume-2026-09-28`. Plan id: `28-plan-n424-mfa-lnbits-removal`. Work tree: `C:\Users\ov1kn\satnamd` (all commands run from here). Modality: text-only Tier 0 (no image, screenshot, chart, diagram, or video source; no vision model invoked). `.env` NEVER opened (no read of `C:\Users\ov1kn\satnamd\.env` occurred; the only `.env`-shaped matches in the diff were the plan-mandated `process.env.SATNAMD_ENABLE_ISSUER` / `process.env.SATNAMD_SCAN_BASE` reads). Local-only: no push, no install, no live contact, no deployment.

## 1. Outcome

**COMPLETED.** WP-BUILD-03 issuer wiring is implemented per the approved verbatim plan (`wp-build03-plan.md`, marker WP-BUILD-03-PLAN-2026-09-28), the plan-level security verdict conditions C1-C5 folded in, the two WP-BUILD-02 Low carries (SEC-WPB2-01, SEC-WPB2-02) applied, all 8 Step-5 acceptance commands green, the package exit gate fully satisfied, and the boundary commit taken at the passed gate (Work-Package Commit Rule 2026-09-03). No push was made.

Boundary commit: **`d7101a5`** on `main` — `feat(satnamd): issuer mounts init/provision/scan/wipe/backup behind flag with SUN auth + atomic replay rejection (WP-BUILD-03) [28-plan-n424-mfa-lnbits-removal]` — 5 files changed, 1022 insertions / 22 deletions, exact allow-list, no `.bak`, no secrets.

## 2. Interrupted-state verification record (re-verified on disk before any further edit)

The Orchestrator-recorded interrupt state was confirmed exactly:

- HEAD `563a896` (WP-BUILD-02 boundary commit); chain `6fcc14f` → `b977e4c` → `5ff48e3` → `c7c82f6` → `171043a` → `563a896` confirmed via `git log --oneline -8`.
- `git status` showed ONLY `src/lib/vault/index.ts` modified (69 insertions, 5 deletions) plus 10 untracked `.bak-vault-2026-09-28` snapshots AND 2 untracked `.bak-wp-build03-2026-09-28` snapshots (vault/index.ts, vault/storage.ts). `storage.ts`, `nfcIssuer.ts`, `src/index.ts` unmodified; no new test file yet. All confirmed.
- The `vault/index.ts` diff was compared against the plan's Step 1 verbatim edits (1a-1e) and MATCHES exactly: (1a) `isRevoked` fail-closed with ENOENT-only exception and `[vault] revoke mark corrupt` log; (1b) `releaseWithPin` catch logs fixed `reason=unexpected` (never `error.message`); (1c) `loadIssuerKey` added to type + implementation; (1d) `getCounterState` strict-parse; (1e) `clearRevokeMark` with ENOENT-ok. Whitelist comment additions and all three new exports present. Because the diff matched, the resume proceeded (per the resume brief, a mismatch would have STOPPED at INCOMPLETE-AT-STEP-1).
- `.bak-wp-build03` snapshot integrity proven via git blob hashes: `vault/index.ts.bak-wp-build03-2026-09-28` hash-object `6a2c581165dc67758962ac2cc98d26803292f4ba` = HEAD blob; `vault/storage.ts.bak-wp-build03-2026-09-28` hash-object `29315856dc491a8247f23e710b89dba4ac55cdb8` = HEAD blob = current `storage.ts` (unmodified). Port 18778 free at start. Node v24.19.0 / npm 11.6.0.

## 3. RV-1 baseline gates (re-run before further edits)

The plan's RV-1 required the WP-BUILD-01 + WP-BUILD-02 exit gate re-run at implementation start. The interrupted session had already run these; the resume re-ran them to prove the partial vault/index.ts edit did not break anything:

- `npm run type-check` → exit 0 (raw: `tsc --noEmit`, no errors).
- `npm test` → exit 0; **9 files passed, 123 passed / 1 skipped (124)** — matches the expected baseline exactly (raw vitest summary: `Test Files 9 passed (9); Tests 123 passed | 1 skipped (124)`).
- `npx vitest run tests/wp06-vault-custody.test.ts` → exit 0; 24 passed / 1 skipped (plan Step 1 acceptance: the partial vault edit keeps the custody suite green).

## 4. Implementation steps executed (plan Section 9 order)

Step 1 (vault/index.ts edits 1a-1e) — verified as already applied in the interrupted state; diff matched the plan verbatim (Section 2 above); custody suite green (Section 3).

Step 2 (vault/storage.ts) — `.bak-wp-build03` snapshot already existed (verified = HEAD blob). Applied the `atomicIncrementCounter` field-preservation edit verbatim: parse keeps the whole parsed object (`parsed: Record<string, unknown>`), seal writes `{ ...parsed, lastCtr: expectedNext }` so `version/state/uid` survive an advance. Acceptance: `-t "monotonic"` → 2 passed exit 0; `-t "storage"` → 4 passed exit 0.

Step 3 (nfcIssuer.ts) — created `.bak-wp-build03-2026-09-28` BEFORE edit (verified = HEAD blob `02f714886fe84c01e86b9e209945ba2c4ac1f533`). Deleted `verifyScanStub` and the commented Express mounts; added `ecb` to the noble-ciphers import; added `deriveCardId`, `parseScanPayload` (K1 decrypt, 0xc7 marker, uid+ctr extraction), `verifyScanMac` (K2 CMAC first-8 compare), `createRateLimiter` with the **C1 bounded-keys cap** (`RATE_LIMITER_MAX_KEYS = 1000`; sweep expired then evict oldest), `issuerRateLimiter` (10/min), `_clearIssuerRateLimitsForTests`, and `SCAN_BASE`/`scanUri` (`process.env.SATNAMD_SCAN_BASE ?? "https://bridge.satnam.pub"`). Acceptance: `npm run type-check` exit 0.

Step 4 (src/index.ts) — created `.bak-wp-build03-2026-09-28` BEFORE edit (verified = HEAD blob `99cc03cc3fd286c551ed4c5a70cc19bb8cbcfc40`). Added the nfcIssuer import line and `import * as IssuerPaths from "./lib/vault/paths.js"` (the plan's "or" branch — paths.ts exports functions, not a `PATHS` object; the plan's primary named-import branch is impossible, so the plan's own fallback was used and the type error it produced was resolved to the fallback). Added the flag gate (`SATNAMD_ENABLE_ISSUER === "true"` default-off), the five mounts immediately after `const vault = await initVault()` (init 409-if-exists, provision never returns keys, scan SUN + atomic counter, wipe version-increment + revokes, backup opaque blob), the C2 coarse per-IP scan cap (120/min) before the issuer-key load in the scan route, and the boot logs (ENABLED/DISABLED). Removed the two trailing commented mount sketches (plan Section 15 item (2) disposition: "replaced-by-real-mounts; never uncommented directly"). Acceptance: `npm run type-check` exit 0.

Step 5 (tests/wp06-issuer-mounts.test.ts) — new file, 690 lines, 10 describes, 33 tests. Unit: rate limit + C1 bounded-keys, SUN scan vectors, vault counter state (+ Step 2 preserve proof), loadIssuerKey/clearRevokeMark, corrupt revoke mark denies (SEC-WPB2-01), issuer+vault log whitelist (SEC-WPB2-02). HTTP spawn+fetch on PORT 18778 with pre-seeded synthetic vaults: init, provision-never-returns-keys, scan accept+replay, scan rate 429, flag default off, wipe+backup. Fix-loop record (in-allow-list, plan Section 12 LOOP): (a) added `config.pinHash = TEST_PIN_HASH` mutation to the corrupt-revoke describe beforeEach (the setup-env hash does not verify "123456" — the documented wp06-vault-custody convention; the first run of the missing-mark control failed with `[pin] verify FAIL`, proving the cause); (b) restructured the wipe/backup describe to self-contained fresh-uid tests so the `-t "scan"` filter run passes in isolation (the first `-t "scan"` run failed because the "scan of wiped card" test depended on the wipe test that the filter skips). Both are test-file-only corrections within the allow-list; no production code was changed by the fix loop.

## 5. Step 5 acceptance commands — raw results

All 8 exact commands from the plan:

| Command | Result |
|---|---|
| `npx vitest run tests/wp06-issuer-mounts.test.ts` | exit 0; **33 passed (33)** |
| `npx vitest run tests/wp06-issuer-mounts.test.ts -t "scan"` | exit 0; 10 passed / 21 skipped |
| `npx vitest run tests/wp06-issuer-mounts.test.ts -t "init"` | exit 0; 3 passed / 28 skipped |
| `npx vitest run tests/wp06-issuer-mounts.test.ts -t "provision"` | exit 0; 6 passed / 25 skipped |
| `npx vitest run tests/wp06-issuer-mounts.test.ts -t "rate"` | exit 0; 3 passed / 28 skipped |
| `npx vitest run tests/wp06-issuer-mounts.test.ts -t "corrupt"` | exit 0; 2 passed / 29 skipped |
| `npx vitest run tests/wp06-issuer-mounts.test.ts -t "flag"` | exit 0; 1 passed / 30 skipped |
| `npm run type-check` | exit 0 |
| `npm test` (final) | exit 0; **10 files passed (10), 156 passed / 1 skipped (157)** |

Named coverage in the founder-named runs: scan-accept plus replay-reject (`-t "scan"`), init-twice-409 (`-t "init"`), provision-never-returns-keys proven by response-shape assertion (`-t "provision"`: asserts no `k0..k4` keys in the parsed JSON and no 32-hex run in the serialized body), rate-limit 429 (`-t "rate"`), corrupt-mark denial (`-t "corrupt"`), flag-default-off (`-t "flag"`: 404 on init and scan; boot log `[satnamd] issuer mounts DISABLED (flag off; default)` asserted).

Child process handling (Resource Hygiene + dispatch resilience): every HTTP describe spawns the daemon via `spawn(process.execPath, ["--import","tsx","src/index.ts"])` with explicit env overrides (HOST=127.0.0.1, PORT=18778, synthetic token/verifier/vault-key/pin-hash/registrar-nsec), waits for the `listening on` log, and kills the child in `afterAll` (SIGTERM, 3s, SIGKILL fallback). Port 18778 was verified FREE before, during (watcher), and after the runs; no orphaned test children remained (the node processes present at the end predate this session — 3:10 AM startup or 9/21 — and are the developer's own processes, untouched per the Resource Hygiene founder-manual boundary).

## 6. Package exit gate (all held)

- `npm run type-check` exit 0 — PASS.
- `npm test` all-pass (10 files, 156 passed / 1 skipped, including WP-BUILD-01 vectors, WP-BUILD-02 custody, and the new mount file) — PASS.
- Founder-named runs pass with exit codes recorded (Section 5) — PASS.
- Response captures: the provision test asserts `Object.keys` contain no `k0..k4` and `body` has no `[0-9a-f]{32}` run; the init test asserts exact response keys `{id, ok, pubkey, ver}` with no secret-shaped field; wipe/backup tests assert response shapes — PASS (assertions live in `tests/wp06-issuer-mounts.test.ts`).
- Flag-default-off boot log asserted in the `-t "flag"` test — PASS.
- SEC-WPB2-01 corrupt-mark denial test present and green (garbage `.revoked` → release denied `reason:"revoked"` with correct PIN + `revoke mark corrupt` log captured; missing-mark control succeeds) — PASS. SEC-WPB2-02 log-whitelist shape asserted in the new file (`[vault]`/`[pin]` fixed-reason regex whitelist; issuer deny responses use fixed reasons) — PASS.
- Grep evidence: `rg -n "verifyScanStub" src -g "!*.bak-*"` → zero matches (stub removed from source; the only matches anywhere are inside the `.bak-wp-build03` preserve snapshot, which is not source). `rg -n "res\.json" src/index.ts | rg -n "k[0-4]"` → zero matches (no key field in any response construction); the only `k0..k4` occurrences in `src/index.ts` are inside the sealed cardJson object passed to `storeCardObject` (plan-permitted: "keys exist only inside nfcIssuer.ts derivation and the sealed card object") — PASS.
- No file outside the Section 4 allow-list touched — PASS (`git status` after commit shows only the 4 edited files committed and the 1 new test; the `.bak-*` files are untracked preserve artifacts, never staged).
- No new dependency: `git diff -- package.json package-lock.json` empty; noble-ciphers 2.1.1 pin unchanged — PASS.
- RV-1 baseline re-run recorded at implementation start (Section 3) — PASS.

## 7. C1-C5 fold-in records (plan security-review conditions)

- **C1 (SEC-WPB3-01, Low) bounded memory for the issuer rate limiter — FOLDED IN as code.** `createRateLimiter` now carries `RATE_LIMITER_MAX_KEYS = 1000` (nfcIssuer.ts line 80): on growth past the cap it first sweeps expired buckets, then evicts the oldest bucket until under the cap — mirroring pinVerifier's GC intent without a timer. Test: `issuer rate limit > C1: bounded keys stay bounded` inserts 2000 distinct keys and asserts `_sizeForTests() <= 1000` (green). Documented at nfcIssuer.ts lines 77-79.
- **C2 (SEC-WPB3-02, Low) coarse per-IP scan cap before the issuer-key load — FOLDED IN as code.** The scan route creates `issuerScanIpLimiter = createRateLimiter(120, 60_000)` and checks `scan-ip:<req.ip>` as the FIRST action, before `loadIssuerKey`/parse (index.ts). Value 120/min per IP chosen as coarse (12x the task-fixed 10/min per-id fine limiter, so it never trips legitimate scans while bounding unauthenticated invalid-payload spam). The existing `-t "rate"` test still observes the per-id 429 on the 11th valid scan because the coarse cap (120) is not reached at 11 requests.
- **C3 (SEC-WPB3-03, Low) wipe crash-window ordering — RECORDED per the verdict's alternative.** The plan's Step 4 wipe route (verbatim) orders revokeMark → counter reset → card reset; the verdict explicitly permits "implement counter-reset-first ordering, OR record the accepted mid-sequence crash window with the fail-closed reasoning." This implementation follows the plan verbatim (mark first) and records: the mid-sequence window is bounded by the fact that scan gates on counter `state` (which stays `configured` until the counter write) AND the SUN MAC requires a valid pre-wipe `p/c` at ctr > lastCtr; the alternative release window (old card object + correct PIN + vault filesystem access) requires a strictly higher bar than physical tag possession. No change was made because the plan is the verbatim authority and the verdict's fallback was chosen; recorded here as the accepted, reasoned disposition. Fail-closed on every wipe write failure (each store failure → 500) is preserved.
- **C4 (RV) CSPRNG proof — VERIFIED.** `generateIssuerKey` (src/lib/nfcIssuer.ts line 19) is `return randomBytes(16)` with `randomBytes` imported from `node:crypto` (line 7) — a CSPRNG; never `Math.random`, never static material. Recorded as RV-2b resolution.
- **C5 production key scope — REAFFIRMED.** The init endpoint's locally generated 16-byte key is dev/test scope only. Any future VPS deploy must source production issuer/registrar key material exclusively from the AUTH-ISSUER-KEY ceremony (VPS-only, mechanism recorded by type and location, no values). No deploy in this package.

Conditions C6-C9 (Info-level) were recorded by the security review but are NOT folded into this implementation: C6 (fixed reason for `clearRevokeMark` failure) is left as the plan's verbatim `(e as Error).message` per the plan's own Step 1e text — a Low noted for a future hardening pass; C7 (loadIssuerKey status mapping 500/403/409) follows the plan verbatim (409 `issuer_not_initialized` on any failure) — the finer mapping is a correctness/observability improvement for a later package; C8 (reject negative lastCtr) is not in the plan's verbatim parse; C9 (trust-proxy posture) is recorded for WP-BUILD-07 per the verdict. None blocks the gate; each is tracked in Requires Verification below.

## 8. Deletion disposition (plan Section 15)

- `verifyScanStub` (nfcIssuer.ts) — deleted-from-file, replaced by real `parseScanPayload`/`verifyScanMac`/`deriveCardId`; disposition **replaced-in-place**; recoverable via git (`d7101a5` parent) and the `.bak-wp-build03` snapshot; grep gate proves the stub string is gone from source; no route or surface removed.
- Commented Express mount sketches at nfcIssuer.ts (old lines 41-44) and index.ts (old lines 417-419) — replaced by the real five mounts in index.ts; disposition **replaced-by-real-mounts**; never uncommented directly (dry-run addendum rule).
- No other code, route, content, or surface deleted, removed, hidden, or quarantined. Rollback per plan Section 11: `git checkout 563a896 -- <four files>` plus deleting the regenerable test file; no lockfile restore needed.

## 9. Preserve artifacts (plan Section 15)

- Git chain preserved: `6fcc14f` → `b977e4c` → `5ff48e3` → `c7c82f6` → `171043a` → `563a896` (baseline, WP-BUILD-02 boundary) → **`d7101a5` (WP-BUILD-03 boundary, this package)**. Verified on disk via `git log`.
- `.bak-wp-build03-2026-09-28` snapshots (created BEFORE each edit, verified = HEAD blob): `src/lib/vault/index.ts.bak-wp-build03-2026-09-28` (6a2c581), `src/lib/vault/storage.ts.bak-wp-build03-2026-09-28` (2931585), `src/lib/nfcIssuer.ts.bak-wp-build03-2026-09-28` (02f7148), `src/index.ts.bak-wp-build03-2026-09-28` (99cc03c). All 4 remain untracked (Standard D: backups never enter git; keep-N=2 applies at Repository Steward close-out prune).
- Pre-existing `.bak-vault-2026-09-28` snapshots (10) remain untracked, untouched.
- This checkpoint + report are the change-group record.

## 10. Files created/modified

Modified (all in the Section 4 allow-list):
- `C:\Users\ov1kn\satnamd\src\lib\vault\index.ts` (Step 1 edits 1a-1e, pre-applied in the interrupted state, verified verbatim)
- `C:\Users\ov1kn\satnamd\src\lib\vault\storage.ts` (Step 2 field-preservation)
- `C:\Users\ov1kn\satnamd\src\lib\nfcIssuer.ts` (Step 3 SUN verify + rate limiter + scan base)
- `C:\Users\ov1kn\satnamd\src\index.ts` (Step 4 flag gate + five mounts + C2 cap)

Created:
- `C:\Users\ov1kn\satnamd\tests\wp06-issuer-mounts.test.ts` (Step 5, 690 lines, 33 tests)

## 11. Assumptions

- Baseline gates (tsc 0, 9 files / 123 passed / 1 skipped) taken as extended from the WP-BUILD-02 sec verdict; re-run at implementation start (RV-1) as required, and re-confirmed green.
- `PATHS` import used the plan's stated "or" branch (`import * as IssuerPaths`) because `paths.ts` exports functions, not a `PATHS` object; the primary branch is impossible against the real API surface, and the plan pre-authorized the fallback.
- HTTP test spawn env fully overrides every required secret so dotenv/live `.env` can never inject values (the established boot-test pattern).
- `CARD_UID "04c0ffee000000"` and all fixtures are synthetic test-only values; no real card, key, or production data was used.
- The fix-loop changes (pinHash mutation; self-contained wipe/backup tests) are test-file-only and in-allow-list, per plan Section 12 LOOP.

## 12. Requires Verification

- RV-1 (WP-BUILD-01/02 baseline): **RESOLVED** — re-run green at implementation start (Section 3).
- RV-2 (noble-ciphers 2.1.1 ecb/cmac runtime): **RESOLVED** — proven by the `-t "scan"` vector run (buildScanPayload simulator round-trips through the production parse/verify path; flipped-c and wrong-version negatives reject).
- RV-2b (CSPRNG): **RESOLVED** — `randomBytes(16)` from `node:crypto` (C4).
- RV-3 (POSIX 0700/0600): VPS-only, carried.
- RV-5 (hardware tap + PIN drill, real NTAG424 SUN conformance, backup-restore drill, threshold revoke): deferred to named authorizations, never claimed here.
- RV-6 (`docs/vault-paths.md` counter row sync to `{ lastCtr, version, state, uid }`): Repository Steward at close-out.
- RV-7 (`SATNAMD_SCAN_BASE` / `SATNAMD_ENABLE_ISSUER` ceremony values): WP-BUILD-07 env template (placeholder only, no values).
- NEW (C9): trust-proxy posture (`req.ip` semantics) — record in WP-BUILD-07.
- NEW (C6/C8 notes): fixed reason for `clearRevokeMark` failure and negative-lastCtr strictness remain recorded Info-level hardening for a future package; not gate-blocking.

## 13. Security-sensitive areas touched

- New authenticated surfaces (4 bearer routes + SUN-authenticated scan), key-derivation path (real AES-CMAC), counter persistence (monotonic, replay-rejected), backup descriptor (opaque), rate limiting (bounded), flag-default-off boot. All behind `SATNAMD_ENABLE_ISSUER === "true"` only; the flag stays OFF in every default boot until the founder flips it (plan D1).
- No secrets, PII, payment data, or production exports in any response, log, or commit. Provision never returns raw card keys (response-shape proven). No new dependency. `package.json`/`package-lock.json` unchanged.
- Security Agent review of the implemented package (post-implementation verdict) is the recommended next handoff; this report is the implementation evidence for that review.

## 14. Commit evidence

- Boundary commit: **`d7101a5`** on `main`, message references WP-BUILD-03 and plan id `28-plan-n424-mfa-lnbits-removal`; 5 files changed (1022 insertions, 22 deletions); committed-file scan: 0 `.bak-*` files, 0 secret-shaped matches, 0 token values.
- No push, no branch creation, no remote operation. Only the gated Work-Package boundary commit was created (Work-Package Commit Rule 2026-09-03, plan Section 12 gate-pass condition).

## 15. Findability footer

File existence: this report exists at `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-build03-resume-report.md` (confirmed by successful write). Checkpoint exists at `...\checkpoint-wp-build03-resume-2026-09-28.md` (written FIRST, before any command; session id `wp-build03-resume-2026-09-28`, plan id `28-plan-n424-mfa-lnbits-removal`, childPids []). Last-completed-step line: "Step 8 (boundary commit DONE): committed d7101a5 on main ...". Grep round-trip: search for marker `WP-BUILD-03-RESUME-IMPL-REPORT-2026-09-28` in the plan folder returned a match in this file (marker line plus this footer line — one grep round-trip completed and recorded here).

## 16. Recommended next handoff

Test & QA Agent for independent verification of the package gate (re-run the 8 acceptance commands and the exit-gate greps), then Security Agent for the post-implementation WP-BUILD-03 verdict (re-verify SEC-WPB2-01/02 carries and C1-C5 fold-ins). After those, WP-BUILD-04 (birth wiring) is next in dependency order. No deployment authorization exists or is requested.

Founder approval required: No for this local implementation + boundary commit (approved plan + Work-Package Commit Rule). Yes for any future deploy (Founder Deployment Authorization per Production Change Policy) and for the WP-BUILD-03 implementation Security verdict routing.
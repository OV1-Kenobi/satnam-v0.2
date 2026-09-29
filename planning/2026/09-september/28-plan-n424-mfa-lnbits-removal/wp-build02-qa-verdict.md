# WP-BUILD-02 QA Verdict — Vault and custody module

- session id: wp-build02-qa-2026-09-28
- plan id: 28-plan-n424-mfa-lnbits-removal
- artifact under test: commit `563a89616a86804c6d197efe4fa312f608fb2ed7` in `C:\Users\ov1kn\satnamd`
- QA agent: Test-QA-Agent (deepseek-v4-flash), modality text-only Tier 0
- date: 2026-09-28

## Verdict

**PASS-WITH-CONDITIONS**

Every acceptance criterion AC-1.1 through AC-10.3 in `wp-build02-plan.md` was verified with executed, recorded evidence on the identified artifact. No criterion is `Fail` and none is `Unverifiable`. Two conditions are carried forward for the Engineering Lead and the downstream wiring packages, and one observation is recorded — none blocks the WP-BUILD-02 gate itself. Recommended work-state transition: `Ready for Review` -> `Security Review` (security triggers present: secrets custody, key management, PIN-gated release), consistent with the standard WP-BUILD-02 review gate before WP-BUILD-03/04 wiring.

## 1. Change plan reference and artifact identity verified

The change plan is `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-build02-plan.md` (read in full, 426 lines; acceptance criteria AC-1.1 through AC-10.3). The implementation report `...\wp-build02-impl-report.md` (162 lines) was read as context only; no executor number was copied.

Artifact identity verified independently with git: commit `563a89616a86804c6d197efe4fa312f608fb2ed7` exists (`git cat-file -t` = `commit`), its parent is exactly `171043a827521cf0be7db23c3545d9b04405873b` (the founder-named baseline), and the commit changes exactly the 10 Section 4 allow-listed paths (`git show --stat`: `docs/vault-paths.md`, `src/index.ts`, `src/lib/config.ts`, `src/lib/vault/index.ts`, `src/lib/vault/paths.ts`, `src/lib/vault/pinGate.ts`, `src/lib/vault/seal.ts`, `src/lib/vault/storage.ts`, `tests/setup-env.ts`, `tests/wp06-vault-custody.test.ts`; +1032/-14). The working tree is clean of tracked modifications; the only untracked entries are the ten `.bak-vault-2026-09-28` snapshots described in Section 7. No `.bak` file is tracked (`git ls-files` match = none).

## 2. Test plan executed — criterion-to-test mapping

Every acceptance criterion was mapped to at least one executed check: AC-1.1/3.1/6.1/7.1 to `tsc --noEmit`; AC-1.2/1.3 to the `paths` describe block; AC-2.1-2.4 to the `seal` describe block; AC-3.2-3.6 to the `storage` describe block; AC-4.1/4.2 to the `pin gate` describe block; AC-5.1-5.6 to the `issuer key round-trip`, `revoke and rotation`, and `fail-closed custody` describe blocks; AC-6.2/7.3 to the `fail-closed vault boot` spawn tests; AC-7.4 to the no-route-import grep; AC-8.1/8.2 to the full suite plus the one-line setup-env diff; AC-9.1-9.5 to the full file run, the three founder-named filters, and the full suite; AC-10.1/10.2 to the two secret-scan greps; AC-10.3 to the docs-vs-paths code comparison. The `round-trip`, `monotonic`, and `no secret` filters are the founder-named behaviors.

## 3. Full test inventory run — suite, counts, pass/fail

- `tsc --noEmit` via `./node_modules/.bin/tsc.cmd`: raw exit `TSC_EXIT=0`.
- Full suite `npx vitest run` (vitest 3.2.7): `Test Files 9 passed (9)`; `Tests 123 passed | 1 skipped (124)`; raw exit `VITEST_EXIT=0`. The single skip is the POSIX mode-0600 assertion inside `tests/wp06-vault-custody.test.ts` (25 tests, 1 skipped), skipped on win32 by `it.skipIf(process.platform === "win32")` per AC-3.6 — this is the expected POSIX-only skip.
- Targeted founder-named filters on `tests/wp06-vault-custody.test.ts`:
  - `-t "round-trip"`: 3 passed / 22 skipped, raw exit `RT_EXIT=0`.
  - `-t "monotonic"`: 2 passed / 23 skipped, raw exit `MONO_EXIT=0`.
  - `-t "no secret"`: 1 passed / 24 skipped, raw exit `NOSEC_EXIT=0`.
- Secret scans: `rg -n "[0-9a-f]{64}|nsec1|noffer1|ndebit1|nmanage1" docs/vault-paths.md` -> zero matches, raw exit 1; `rg -n "[0-9a-f]{64}" src/lib/vault` -> zero matches, raw exit 1.
- No-route-import grep: `rg -n "vault" src/index.ts` -> exactly 3 matches: line 15 (import), line 393 (`const vault = await initVault()` inside `main()`), line 413 (FATAL catch). No route handler references the vault.

## 4. Per-criterion verdicts (all Pass, with evidence)

- AC-1.1 Pass — tsc exit 0. AC-1.2 Pass — assertSafeRelativePath rejects `../etc/passwd`, `/abs`, backslash, empty, `nfc/..` and accepts the two valid paths (paths tests passed; code-read confirms the guard at `paths.ts` lines 55-60). AC-1.3 Pass — agentNsecPath validation and `vault/agent/agentic-nn_1.nsec` (code-read `paths.ts` lines 44-47 plus passing tests).
- AC-2.1 Pass — seal round-trip 16B/32B (tests passed; code-read `seal.ts` lines 35-56). AC-2.2 Pass — AAD binding throws UnsealError (test passed; AAD is the canonical relative path — anti-server-copy). AC-2.3 Pass — ct tamper throws UnsealError (test passed). AC-2.4 Pass — parseEnvelope strict rejects (tests passed; code-read lines 64-87: v===1, alg, 48-hex nonce, >=32-hex ct, integer ver>=1). AC-2.5 Pass — zero plaintext secret on disk, evidenced by AC-10.2 module secret-scan and the envelope-only write path.
- AC-3.1 Pass — tsc exit 0. AC-3.2 Pass — counter 5->6 ok, 6->5 stale, 6->6 stale (replay rejected; tests passed; code-read `storage.ts` line 157 `lastCtr >= expectedNext -> stale`). AC-3.3 Pass — restart persistence across instances (test passed). AC-3.4 Pass — traversal/backslash rejected, nothing written outside root (tests passed; code-read resolveSafe under-root + per-component symlink checks). AC-3.5 Pass — tampered counter yields `unseal_failed` (test passed). AC-3.6 Pass on win32 scope — mode-0600 test skipped on win32 by design; VPS is the evidence surface (RV-3, carried as Condition C2).
- AC-4.1 Pass — correct PIN ok; wrong PIN incorrect; 5 wrong tries rate_limited with retryAfterMs; non-6-digit invalid_format (test passed; code-read `pinVerifier.ts`: MAX_TRIES=5, LOCKOUT_MS=5*60*1000, bcrypt.compare constant-time). AC-4.2 Pass — no PIN in captured console (no-secret test; pinVerifier logs only 8-char bucket prefix and attempt count). AC-4.3 Pass — tsc exit 0.
- AC-5.1 Pass — issuer key round-trips into vault and out only with correct PIN (founder-named; 3 tests passed covering store, correct-PIN exact-bytes release, wrong-PIN deny, exists on second store, restart persistence). AC-5.2 Pass — revokeMark blocks release with correct PIN, reason revoked (test passed; code-read `index.ts` lines 76-81 revoke-first order). AC-5.3 Pass — never-stored path returns not_found (test passed). AC-5.4 Pass — flipped hex char in stored file returns unseal_failed with correct PIN (test passed). AC-5.5 Pass — rotateSecret ver 2, only new secret returned (test passed). AC-5.6 Pass — no module-level secret cache (behavior test re-reads from disk; code-read: key is closure-captured in createVault, never on module state, never exported; zero 64-hex strings in the module).
- AC-6.1 Pass — tsc exit 0. AC-6.2 Pass — boot with SATNAMD_VAULT_KEY unset exits non-zero with FATAL naming the variable (spawn test passed; code-read `config.ts` line 52 `vaultKey: requireHexEnv("SATNAMD_VAULT_KEY", 32)` — same fail-closed helper as the other F-SEC-03 vars). AC-6.3 Pass — full suite green after the config change.
- AC-7.1 Pass — tsc exit 0. AC-7.2 Pass — `npm test` equivalent full suite green. AC-7.3 Pass — unusable vault root exits non-zero (spawn test passed; code-read `initVaultRoot` throws on symlink/non-directory). AC-7.4 Pass — no-route-import grep: 3 boot-only matches, no route handler references vault; WP-BUILD-03 gate preserved.
- AC-8.1 Pass — full suite green. AC-8.2 Pass — `git diff 171043a 563a896 -- tests/setup-env.ts` shows exactly one line added (`process.env.SATNAMD_VAULT_KEY ??= "dd".repeat(32);` plus a trailing-newline normalization on the preceding row).
- AC-9.1 Pass — full file run 24 passed / 1 skipped. AC-9.2 Pass — round-trip 3 passed. AC-9.3 Pass — monotonic 2 passed. AC-9.4 Pass — no-secret 1 passed (console.log/error spies; asserts no secret hex, no base64, no 16+ hex run; whitelist shape). AC-9.5 Pass — full suite 9 files / 123 passed / 1 skipped.
- AC-10.1 Pass — docs secret-scan zero matches, exit 1. AC-10.2 Pass — module secret-scan zero matches, exit 1. AC-10.3 Pass — docs path rows (`nfc/issuer.key`, `nfc/cards/{id}.json`, `nfc/counters/{id}.json`, `nfc/backups/{id}.json`, `vault/agent/{label}.nsec`) match `paths.ts` constants one-for-one (code comparison).

## 5. Environment record

OS win32 (Windows dev box), PowerShell 7 shell, git repo `C:\Users\ov1kn\satnamd` on branch `main` at `563a896`. Node toolchain via the repo's `node_modules`: `@noble/ciphers` installed version 2.1.1 (verified from `node_modules\@noble\ciphers\package.json`); `xchacha20poly1305: ARXCipher` confirmed in `chacha.d.ts` with signature `(key: Uint8Array, nonce: Uint8Array, AAD?: Uint8Array) => CipherWithOutput` and `nonceLength`/`tagLength` members on the ARXCipher type (`utils.d.ts` lines 116-119); doc note "Can be safely used with random nonces (CSPRNG)". `randomBytes`, `bytesToHex`, `hexToBytes`, `utf8ToBytes`, `bytesToUtf8`, `equalBytes` confirmed in `utils.d.ts`. vitest 3.2.7. Configuration class under test: synthetic test-only env (tests/setup-env.ts) with `SATNAMD_VAULT_KEY = "dd".repeat(32)`; `.env` was never opened. Sandbox posture: read-only plus local test runs; no edits, no installs, no network, no live surfaces, no commits.

## 6. Regression sweep results

The full suite is the regression sweep: all 8 pre-existing test files plus the new vault file ran green (9 files, 123 passed, 1 skipped). The WP-BUILD-01 vector file (`wp06-aes-cmac-vectors.test.ts`, 6 tests) passed, confirming the noble-ciphers 2.1.1 pin still holds. The F-SEC-03 fail-closed boot suite (`wp06-fail-closed-boot.test.ts`, 8 tests) passed after the config change, confirming the new `SATNAMD_VAULT_KEY` requirement did not break the pre-existing fail-closed conventions. `package.json` / `package-lock.json` diff between `171043a` and `563a896` is empty — no dependency change.

## 7. Security-relevant test results (triggered)

Security triggers were present (secrets custody, key management, PIN-gated release, backup descriptor shape) and were exercised: fail-closed boot for the vault key (AC-6.2) and for an unusable root (AC-7.3); fail-closed tamper behavior (`unseal_failed` on tampered files, counters included — never a decremented or accepted value); replay rejection on counters (6->5 and 6->6 both `stale`); revoke-before-release ordering (revoked objects never release even with the correct PIN); no-secret-in-logs and no-secret-in-responses (log whitelist verified by code-read of all five vault files: every `console.log` interpolates only `rel`, `ver`, `reason`, or `value`; the generic catch at `index.ts` line 102 logs `reason=<error.message>`, and the only reachable messages are static reason strings or fs path messages that never contain secret material; no route imports the vault, so no HTTP response surface exists in this package); AAD path binding (anti-server-copy); no module-level secret cache (AC-5.6); zero-value docs and module (AC-10.1/10.2). These observations are routed to the Security Agent with the evidence package as part of the standard WP-BUILD-02 review gate; QA does not assign severity.

## 8. Failures — change-caused vs. pre-existing

No change-caused failures. Zero tests failed across all runs. One pre-existing repo inaccuracy was surfaced and is carried as Condition C1: `tests/setup-env.ts` line 10 carries a `$2a$` bcrypt hash whose comment claims `bcrypt("123456")` but which does not verify against `"123456"`; the wp01 suite never asserts a correct PIN, so it never surfaced. The implementation worked around it inside the new test file only (beforeEach mutates `config.pinHash` to a freshly verified `bcrypt("123456")` test hash, following the wp01 convention) and correctly left the setup-env row untouched to satisfy AC-8.2. This is not introduced by WP-BUILD-02 and does not fail any criterion.

## 9. Flakiness observed

None. No test passed and failed across the runs; every targeted filter and the full suite were run once each with deterministic results (the only repeat-run pattern was the 5-attempt PIN lockout inside a single test, which is deterministic by design).

## 10. Coverage statement — what was tested and what was not

Tested at unit/integration level: all 25 vault custody tests, the full 124-test suite, tsc type-check, both secret scans, and the no-route-import grep, all on the identified commit. What was not tested and why: POSIX permission bits (0700/0600) cannot be executed on the win32 dev box — the mode-0600 assertion is skipped on win32 by design (AC-3.6) and the VPS is the evidence surface (RV-3, Condition C2). Cross-process counter atomicity is not implemented and not tested — single-instance atomicity via temp+rename is proven; cross-process design is a named future persistence item carried from the build plan. No end-to-end HTTP test exists for vault release because no route imports the vault in this package by design (WP-BUILD-03 gate) — that coverage belongs to the wiring packages. Live secrets, hardware taps, and real NFC are out of scope by plan.

## 11. Known limitations and [REQUIRES VERIFICATION] items

- RV-3 (carried): POSIX 0700/0600 permission-bit evidence must be captured on the VPS at first run/deploy; the dev box cannot prove it.
- RV-2 (carried): `SATNAMD_VAULT_KEY` ceremony location and rotation path are VPS-only per WP-BUILD-07; unchanged by this package.
- RV-5 (carried): hardware tap + PIN drill, backup-restore drill, threshold revoke — deferred to named authorizations; not claimed here.
- RV-6 (carried): docs/vault-paths.md sync across future packages; Repository Steward indexes at close-out.
- Cross-process counter atomicity remains a future persistence design (documented, not a defect).
- Minor observation (non-gating): the generic catch in `releaseWithPin` returns and logs `reason=<error.message>` for non-UnsealError/non-ENOENT errors; the reachable messages today are static reason strings or fs path messages with no secret material. Keep the log whitelist audit in the WP-BUILD-03/04 wiring review.

## 12. Release recommendation and smoke-check suggestions

Release recommendation: `Ready for Release` candidate at the package gate — all acceptance criteria pass with executed evidence, exit gate items hold (type-check 0; full suite green; targeted founder runs pass; secret scans zero; no-route-import proven; allow-list honored; no dependency change; WP-BUILD-01 baseline re-verified). Per the standard flow with security triggers present, route to `Security Review` before any downstream wiring package starts. No production deployment is authorized or recommended by this package (QA has no deployment authority). Post-deploy smoke checks for DevOps & Release to suggest to the founder at a future deploy: (a) daemon boots only with `SATNAMD_VAULT_KEY` set to 32-byte hex and fails closed otherwise; (b) `data/vault` root created with 0700 and first sealed file with 0600 on the VPS; (c) a synthetic issuer-key store/release round-trip through the vault surfaces; (d) log lines contain no 64-hex or bech32 strings.

## 13. Recommended next handoff and founder approval requirement

Recommended next handoff: Security Agent review of the WP-BUILD-02 artifact with this evidence package (security triggers present), then Engineering Lead disposition of Condition C1 and scheduling of WP-BUILD-03 (issuer wiring) and WP-BUILD-04 (birth wiring), which consume `initVault`/`createVault` and the path module as the single import surface. Repository Steward: add `docs/vault-paths.md` to the repo map, index the boundary commit `563a896`, and run `/prune-backups` at close-out (the ten `.bak-vault-2026-09-28` files are untracked and never staged, per Standard D). Founder approval required: No for this QA verdict itself (read-only verification, no commits, no deploy, no install, no live contact). Founder decision items D1-D5 from the plan were recorded before implementation and are not re-opened by this verdict; Condition C1 disposition and the future WP-BUILD-07 `SATNAMD_VAULT_KEY` operator template are surfaced for the founder/Engineering Lead.

## 14. Conditions and observations (carried)

- Condition C1 (Engineering Lead): correct or formally document the pre-existing `tests/setup-env.ts` PIN_HASH comment/hash inaccuracy before WP-BUILD-03/04 rely on the config hash for correct-PIN assertions; the current package works around it in the test file only because AC-8.2 constrained setup-env to a one-line change.
- Condition C2 (VPS evidence, RV-3): permission-bit evidence (0700 root / 0600 files) must be gathered on the VPS; the win32 dev box cannot execute or prove it, and the mode test is skipped on win32 by design.
- Observation O1 (non-gating): generic-catch log line in `releaseWithPin` carries `error.message`; no secret-leak surface found, but the whitelist audit should continue into the wiring packages.
- Observation O2 (non-gating): `.gitignore` does not list `*.bak-*` (out of this package's allow-list); the ten snapshots appear as untracked and were never staged. Repository Steward's `/prune-backups` governs their end of life.

## 15. Findability footer

File existence: this verdict exists at `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-build02-qa-verdict.md`; the QA checkpoint exists at `...\checkpoint-wp-build02-qa-2026-09-28.md` (session id `wp-build02-qa-2026-09-28`, plan id `28-plan-n424-mfa-lnbits-removal`, childPids []). Grep round-trip: searching for marker `WP-BUILD-02` in the plan folder returned matches in the plan file, the implementation report, and this verdict (one grep round-trip completed and recorded here). Modality: text-only Tier 0; no image, screenshot, chart, diagram, or video source used; no vision model invoked.
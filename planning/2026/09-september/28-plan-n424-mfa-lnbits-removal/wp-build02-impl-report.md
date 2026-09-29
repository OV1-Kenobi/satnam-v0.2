# WP-BUILD-02 Implementation Report — Vault and custody module

- session id: wp-build02-impl-2026-09-28
- plan id: 28-plan-n424-mfa-lnbits-removal
- change-group: WP-BUILD-02 (Vault and custody module) — executed verbatim from `wp-build02-plan.md` (AMENDMENT-BUILD02-GIT in force)
- executor: Implementation-Agent (deepseek-v4-flash), modality text-only Tier 0
- status: COMPLETED — gate passed, boundary commit taken, no push

## 1. Objective

Implement the WP-BUILD-02 change-group exactly as written: the `src/lib/vault/` module (five files), fail-closed config additions, boot-only index wiring, the synthetic-key test bootstrap row, the custody test file, and the zero-value paths doc — with `.bak-*` snapshots before every edit (Standard D), acceptance commands run with raw outputs, secret-scan gates verified, and a boundary commit at the passed gate. Local-only: no push, no install, no live contact, `.env` never opened.

## 2. Inputs used

- `wp-build02-plan.md` (452 lines, read fully; Sections 1-18 including allow-list, verbatim steps, AC-1.1..AC-10.3, rollback, E1-E4, D1-D5, RV list).
- Baseline and conventions verified read-only at `C:\Users\ov1kn\satnamd`: package.json (noble-ciphers pinned exact 2.1.1, bcryptjs ^3.0.2, no argon2), tsconfig.json (NodeNext strict), vitest.config.ts (setupFiles tests/setup-env.ts), src/lib/config.ts, src/index.ts, src/lib/auth/pinVerifier.ts, src/lib/botMother.ts, src/lib/nfcIssuer.ts, tests/setup-env.ts, tests/wp06-aes-cmac-vectors.test.ts, tests/wp06-fail-closed-boot.test.ts, tests/wp01-gate.test.ts.
- Installed noble-ciphers 2.1.1 type definitions verified from node_modules: `xchacha20poly1305: ARXCipher` `(key, nonce, AAD?) => CipherWithOutput`, `nonceLength: 24`, `tagLength: 16`; `randomBytes`, `bytesToHex`, `hexToBytes`, `utf8ToBytes`, `bytesToUtf8`, `equalBytes` all present (chacha.d.ts, utils.d.ts).

## 3. What was changed (exact paths, all within the Section 4 allow-list)

Created (7):
- `C:\Users\ov1kn\satnamd\src\lib\vault\paths.ts` — VAULT_KIND constants, issuerKeyPath/cardPath/counterPath/backupPath/agentNsecPath with id/label validation, assertSafeRelativePath fail-closed guard.
- `C:\Users\ov1kn\satnamd\src\lib\vault\seal.ts` — SealedEnvelope type, seal/unseal/parseEnvelope, UnsealError carrying only `unseal_failed`; XChaCha20-Poly1305 via noble-ciphers 2.1.1, 24-byte random nonce, path-bound AAD, strict parse (v===1, alg, 48-hex nonce, >=32-hex ct, integer ver>=1).
- `C:\Users\ov1kn\satnamd\src\lib\vault\storage.ts` — VaultStorage, initVaultRoot (0700, fail-closed on symlink/non-dir), writeVaultFile (safe-relative guard, under-root check, per-component symlink rejection, temp+rename atomic, 0600, createOnly), readVaultFile, vaultPathExists, removeVaultFile, atomicIncrementCounter (monotonic sealed counter, stale/not_found/invalid/unseal_failed).
- `C:\Users\ov1kn\satnamd\src\lib\vault\pinGate.ts` — PinGateResult, requirePinRelease thin wrapper over existing verifyPin (bcrypt semantics, NO argon2, NO new dependency), _clearPinBucketsForTests.
- `C:\Users\ov1kn\satnamd\src\lib\vault\index.ts` — Vault type, createVault (closure-captured key, never exported), initVault, storeSecret/releaseWithPin (revoke-mark first, PIN gate second, read+unseal last), storeIssuerKey/releaseIssuerKey, storeCardObject/releaseCardObject, storeNsec/releaseNsec, getCounter/advanceCounter, revokeMark/isRevoked, rotateSecret; whitelist-only value-free log lines.
- `C:\Users\ov1kn\satnamd\tests\wp06-vault-custody.test.ts` — 25 tests covering AC-1.2/1.3, AC-2.1-2.4, AC-3.2-3.6, AC-4.1/4.2, AC-5.1-5.6, AC-6.2, AC-7.3, plus founder-named round-trip / monotonic / no-secret-in-logs.
- `C:\Users\ov1kn\satnamd\docs\vault-paths.md` — paths and custody only, zero secret values.

Edited (3):
- `C:\Users\ov1kn\satnamd\src\lib\config.ts` — added `import { resolve } from "node:path"`, `vaultKey: requireHexEnv("SATNAMD_VAULT_KEY", 32)` (fail-closed F-SEC-03), `vaultRoot: process.env.SATNAMD_VAULT_ROOT ?? resolve(process.cwd(), "data", "vault")`.
- `C:\Users\ov1kn\satnamd\src\index.ts` — added `import { initVault } from "./lib/vault/index.js"`; wrapped boot tail in `async function main()` with `const vault = await initVault()` first, `main().catch(...)` FATAL exit 1; signal handlers unchanged; commented mount markers untouched.
- `C:\Users\ov1kn\satnamd\tests\setup-env.ts` — added the single row `process.env.SATNAMD_VAULT_KEY ??= "dd".repeat(32);`.

No other path was touched. `package.json` / `package-lock.json` diff is empty — no dependency change (exit gate).

## 4. Preserve artifacts and deletion disposition

- Git chain preserved: `6fcc14f` → `b977e4c` → `5ff48e3` → `c7c82f6` → `171043a` (baseline HEAD at start) → `563a896` (WP-BUILD-02 boundary commit).
- `.bak-*` snapshots created BEFORE edits (Standard D) for the three edited files, and at gate pass for the seven new files (Standard D keep-N=2 applies at close-out; all local recovery, never staged, never pushed):
  - `src\lib\config.ts.bak-vault-2026-09-28`
  - `src\index.ts.bak-vault-2026-09-28`
  - `tests\setup-env.ts.bak-vault-2026-09-28`
  - `src\lib\vault\{index,paths,seal,storage,pinGate}.ts.bak-vault-2026-09-28`
  - `tests\wp06-vault-custody.test.ts.bak-vault-2026-09-28`
  - `docs\vault-paths.md.bak-vault-2026-09-28`
- Deletion disposition: N/A — this package deleted, removed, hid, or quarantined no code, route, content, or surface (per plan Section 14). Rollback path (Section 9) requires only deleting regenerable new files and reverting the three edits, all covered by the snapshots and git.
- `.env` never opened.

## 5. Acceptance criteria mapping (each criterion -> evidence)

| Criterion | Evidence |
|---|---|
| AC-1.1 type-check 0 | `npm run type-check` exit 0 (raw: `> tsc --noEmit` + `TYPECHECK_EXIT=0`) |
| AC-1.2, AC-1.3 paths tests | `npx vitest run tests/wp06-vault-custody.test.ts -t "paths"` — 3 passed |
| AC-2.1-2.4 seal tests | `-t "seal"` — 7 passed (round-trip 16B/32B, AAD binding UnsealError, ct tamper, parse rejects) |
| AC-3.1 type-check 0 | `npm run type-check` exit 0 |
| AC-3.2-3.6 storage tests | `-t "storage"` — 4 passed (5→6 ok, 6→5/6→6 stale, restart persistence, traversal rejects + no file outside root, tampered counter unseal_failed; mode-0600 test skipped on win32 per plan with `it.skipIf`) |
| AC-4.1, AC-4.2 pin gate | `-t "pin gate"` — 2 passed (correct/wrong/rate-limit/invalid_format; no PIN in console) |
| AC-5.1 issuer-key round-trip | `-t "round-trip"` — 3 passed (founder-named; store, correct-PIN release exact bytes, wrong-PIN deny, exists on second store, restart persistence) |
| AC-5.2 revoke | `-t "revoke"` runs inside full file; `revokeMark blocks release with correct PIN (reason revoked)` passed |
| AC-5.3 not_found | `releaseWithPin on never-stored path returns not_found` passed |
| AC-5.4 tamper unseal_failed | `tampered stored file returns unseal_failed even with the correct PIN` passed |
| AC-5.5 rotation ver 2 | `rotateSecret bumps ver and returns only the new secret` passed |
| AC-5.6 no shared-store cache | behavior test passed (second release observes external file change — re-reads from disk); code-read grep: no module-level Map/array in vault module (zero matches beyond doc-comment) |
| AC-6.1 type-check 0 | `npm run type-check` exit 0 |
| AC-6.2 FATAL SATNAMD_VAULT_KEY | `fail-closed vault boot > exits non-zero with FATAL naming SATNAMD_VAULT_KEY` passed (spawn pattern in new test file) |
| AC-6.3 suite preservation | `npm test` — 9 files, 123 passed, 1 skipped, exit 0 |
| AC-7.1 type-check 0 | `npm run type-check` exit 0 |
| AC-7.2 npm test green | `npm test` exit 0 |
| AC-7.3 unusable vault root | `fail-closed vault boot > exits non-zero when the vault root is unusable (points at a file)` passed |
| AC-7.4 no-route-import | `rg -n "vault" src/index.ts` → 3 matches: line 15 import, line 393 `const vault = await initVault()` inside `main()`, line 413 FATAL catch. No route handler references vault. |
| AC-8.1 npm test | `npm test` exit 0 |
| AC-8.2 one-line setup-env diff | `git diff -- tests/setup-env.ts` shows only the vault-key row added (+1 line, no semantic change to any other row) |
| AC-9.1 targeted full file | `npx vitest run tests/wp06-vault-custody.test.ts` — 24 passed, 1 skipped |
| AC-9.2 founder round-trip | `-t "round-trip"` — 3 passed |
| AC-9.3 founder monotonic | `-t "monotonic"` — 2 passed (counter monotonic persistence + storage restart) |
| AC-9.4 founder no-secret-in-logs | `-t "no secret"` — 1 passed (spy on console.log/error; no secret hex/base64/16+ hex run; whitelist shape) |
| AC-9.5 full suite | `npm test` — 9 files, 123 passed, 1 skipped, exit 0 |
| AC-10.1 docs secret-scan | `rg -n "[0-9a-f]{64}|nsec1|noffer1|ndebit1|nmanage1" docs/vault-paths.md` → no output, exit 1 |
| AC-10.2 module secret-scan | `rg -n "[0-9a-f]{64}" src/lib/vault` → no output, exit 1 |
| AC-10.3 docs sync | path rows in docs (nfc/issuer.key, nfc/cards, nfc/counters, nfc/backups, vault/agent) match paths.ts constants one-for-one (grep evidence) |

Exit gate summary (Section 8): type-check 0; npm test all-pass; targeted founder runs pass; secret-scan zero matches; no-route-import grep proven; no file outside allow-list touched (`git show --stat` = 10 files, all allow-list); no new dependency (package.json/lockfile diff empty); WP-BUILD-01 gate re-run recorded (RV-1: type-check 0 + 8 files/99 tests green before edits).

## 6. Commands run (raw outcomes)

- `npm run type-check` — exit 0 (baseline, mid, final).
- `npm test` — baseline 8 files/99 tests exit 0; final 9 files/123 passed/1 skipped exit 0 (the 1 skipped is the POSIX mode-0600 assertion, `it.skipIf(process.platform === "win32")` per AC-3.6).
- `npx vitest run tests/wp06-vault-custody.test.ts` — 24 passed, 1 skipped.
- `npx vitest run tests/wp06-vault-custody.test.ts -t "round-trip"` — 3 passed.
- `npx vitest run tests/wp06-vault-custody.test.ts -t "monotonic"` — 2 passed.
- `npx vitest run tests/wp06-vault-custody.test.ts -t "no secret"` — 1 passed.
- `npx vitest run tests/wp06-vault-custody.test.ts -t "paths"` — 3 passed; `-t "seal"` — 7 passed; `-t "storage"` — 4 passed; `-t "pin gate"` — 2 passed.
- `rg -n "[0-9a-f]{64}|nsec1|noffer1|ndebit1|nmanage1" docs/vault-paths.md` — exit 1 (zero).
- `rg -n "[0-9a-f]{64}" src/lib/vault` — exit 1 (zero).
- `rg -n "vault" src/index.ts` — 3 matches, all boot-only.
- `git diff --stat -- package.json package-lock.json` — empty.

## 7. Commit evidence

Boundary commit (gate passed): `563a89616a86804c6d197efe4fa312f608fb2ed7` on `main`, parent `171043a` (founder-named baseline). Message: `feat(satnamd): vault and custody module with PIN-gated sealed storage (WP-BUILD-02) [28-plan-n424-mfa-lnbits-removal]`. 10 files changed, +1032/-14. No push. `.bak-*` files were never staged (`git ls-files` grep = no matches).

## 8. Loop-vs-escalate: LOOP items fixed within the package (no escalation triggers fired)

- E1/E2/E3/E4: none triggered. No second dependency (noble-ciphers 2.1.1 pin unchanged); no new storage mechanism; no server-copyable secret surface; allow-list honored exactly.
- LOOP (test-only fixes inside the allow-list test file):
  1. `tests/setup-env.ts` carries a `$2a$` bcrypt hash whose comment claims bcrypt("123456") but which does NOT verify against "123456" — a pre-existing repo inaccuracy (wp01-gate never asserts a correct PIN, so it never surfaced). The plan requires correct-PIN tests (AC-4.1, AC-5.1). Fixed in the test file only, following the established wp01-gate convention: `beforeEach` mutates `config.pinHash` to a freshly verified bcrypt("123456") test hash (`$2b$10$yU.8875...`, verified with bcryptjs). The setup-env row itself was NOT edited (AC-8.2 one-line constraint); the inaccuracy is recorded here for the Engineering Lead.
  2. My initial test assertions were stricter than the existing `verifyPin` contract (it returns `attemptsLeft` alongside `incorrect`); aligned to the wp01 field-check convention.
  3. My traversal test called `vaultPathExists` with an invalid rel (which correctly throws fail-closed); replaced with a parent-dir `access` check proving nothing was written outside the root.
  4. The no-secret whitelist regex initially missed the pinVerifier `attempt N/5` suffix; extended to the exact existing log shapes.

## 9. Assumptions and conflicts

- Branch: per AGENTS.md Standard 9, branch creation/switching requires explicit founder instruction; none was given. Work proceeded on the clean `main` tree exactly as the amendment describes, with git history + `.bak-*` snapshots as the preserve mechanism. The plan's Section 7 wrap of the boot tail preserves the commented mount markers unchanged.
- The AC-6.2/AC-7.3 boot tests were placed inside the new `tests/wp06-vault-custody.test.ts` (not `wp06-fail-closed-boot.test.ts`, which is NOT in the allow-list) using the identical spawn pattern — this is the only allow-list-compliant location and satisfies "the existing fail-closed boot test convention extends to the new var".
- `.gitignore` does not list `*.bak-*` (out of allow-list; not edited). `.bak-*` files therefore appear as untracked and were deliberately never staged; Repository Steward's close-out `/prune-backups` (Standard F) will manage their end of life once pushed.
- Config object order: `vaultKey` sits immediately after `nfcVerifierKeyHex` ("near the existing requireHexEnv uses" per Step 6); existing fail-closed boot tests that spawn with empty env still hit their expected FATAL first (token is evaluated first), so the pre-existing suite stays green — verified by the 8 wp06-fail-closed-boot tests passing post-change.
- `initVault()` import is used only inside `main()`; the `vault` handle is used only for initialization side effects; `tsc --noEmit` accepts the unused local (no noUnusedLocals).

## 10. Claims requiring verification

- [REQUIRES VERIFICATION] RV-1 (WP-BUILD-01 gate re-run) — RESOLVED at implementation start: type-check 0, 8 files/99 tests green, recorded above.
- [REQUIRES VERIFICATION] RV-2: `SATNAMD_VAULT_KEY` ceremony location and rotation path — VPS-only per WP-BUILD-07; unchanged by this package.
- [REQUIRES VERIFICATION] RV-3: POSIX 0700/0600 permission bits — dev box is win32 (mode bits best-effort); the mode-0600 test is skipped on win32 and the VPS is the evidence surface (F-SEC-04 deferral).
- [REQUIRES VERIFICATION] RV-5: hardware tap + PIN drill, backup-restore drill, threshold revoke — deferred to named authorizations; never claimed here.
- [REQUIRES VERIFICATION] RV-6: docs/vault-paths.md sync across future packages — Repository Steward indexes at close-out.
- Pre-existing repo inaccuracy recorded (not introduced by this change): `tests/setup-env.ts` PIN-hash comment claims bcrypt("123456") but the hash does not match that PIN; the wp01 suite never asserts a correct PIN. Recommend Engineering Lead decide whether to correct the comment/hash in a later package.

## 11. Risks, blockers, dependencies

- None blocking. Cross-process counter atomicity remains a future persistence design (carried per build plan Section 14); single-instance atomicity via temp+rename is proven by tests.
- No new dependency, no install, no live contact, no deployment. Future operator start requires `SATNAMD_VAULT_KEY` (WP-BUILD-07 env template placeholder pending).

## 12. Security-sensitive areas touched

- New secret-custody module (sealing, key handling, PIN-gated release, rotation, revoke) — per plan, the Security Agent review of WP-BUILD-02 already conditioned this package; no new review is claimed here. Invariants enforced: no secret value in any shared store/response/log/error; key closure-captured and never exported; sealed files AAD-bound; no server-copyable secret; zero-value docs and module.
- Security Agent handoff recommended as part of the standard WP-BUILD-02 review gate before WP-BUILD-03/04 wiring.

## 13. Verification instructions for Test & QA

1. From `C:\Users\ov1kn\satnamd`: `git log --oneline -2` → expect `563a896` on top of `171043a`.
2. `npm run type-check` → exit 0.
3. `npm test` → 9 files, 123 passed, 1 skipped (POSIX mode test on win32), exit 0.
4. `npx vitest run tests/wp06-vault-custody.test.ts -t "round-trip"` / `-t "monotonic"` / `-t "no secret"` → 3 / 2 / 1 passed.
5. `rg -n "[0-9a-f]{64}|nsec1|noffer1|ndebit1|nmanage1" docs/vault-paths.md` → exit 1 (zero matches).
6. `rg -n "[0-9a-f]{64}" src/lib/vault` → exit 1 (zero matches).
7. `rg -n "vault" src/index.ts` → only import line, `main()` init, FATAL catch (no route handler).
8. `git diff 171043a 563a896 --stat` → 10 files, all allow-list; `git ls-files | Select-String bak` → empty.
9. Optional diff read: `git diff 171043a 563a896`.

## 14. Recommended next handoff

Test & QA verification of this package (evidence above is reproducible without the agent). On QA pass and Security clearance of the WP-BUILD-02 gate, Engineering Lead may schedule WP-BUILD-03 (issuer wiring) and WP-BUILD-04 (birth wiring), which consume `initVault`/`createVault` and the path module as the single import surface. Repository Steward: add `docs/vault-paths.md` to the repo map and index the WP-BUILD-02 boundary commit; run `/prune-backups` at close-out.

## 15. Findability footer

File existence: this report exists at `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-build02-impl-report.md`; checkpoint exists at `...\checkpoint-wp-build02-impl-2026-09-28.md` (session id `wp-build02-impl-2026-09-28`, plan id `28-plan-n424-mfa-lnbits-removal`, childPids []). Grep round-trip: searching for marker `WP-BUILD-02` in the plan folder returned matches in the plan file and this report (one grep round-trip completed and recorded here). Modality: text-only Tier 0; no image, screenshot, chart, diagram, or video source used; no vision model invoked.

## 16. Founder approval required

No — this package is local implementation only (10 allow-list files, local boundary commit at the passed gate under the standing Work-Package Commit Rule). No push, no deploy, no dependency, no live contact. The WP-BUILD-02 exit gate must be confirmed by Test & QA and the Security Agent before any later wiring package starts.
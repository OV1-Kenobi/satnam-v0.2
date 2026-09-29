# QA Verification Report — REPAIR GROUP R1 (de-stub activation-path mocks)

**Session ID:** wp-repair-r1-qa-2026-09-28
**Plan ID:** 28-plan-n424-mfa-lnbits-removal
**Date:** 2026-09-28
**Artifact Verified:** Commit `f93f6d84e32f97f5cff430b4fcd94c24b03deb59` (parent `1eef762b601fd42b759d9f9088b0e9e09a0baf58`)

---

## 1. Artifact Identity Verification

| Check | Result | Evidence |
|-------|--------|----------|
| Commit exists at HEAD | PASS | `git log --oneline -1` → `f93f6d8 REPAIR GROUP R1: de-stub activation-path mocks (28-plan-n424-mfa-lnbits-removal)` |
| Parent commit matches baseline | PASS | Parent SHA `1eef762b601fd42b759d9f9088b0e9e09a0baf58` (WP-BUILD-05) |
| Exactly 4 allow-listed files changed | PASS | `git diff --name-only 1eef762 f93f6d8` → `src/index.ts`, `src/lib/nfc/verifier.ts`, `tests/wp01-gate.test.ts`, `tests/wp06-activation-fail-closed.test.ts` |
| Tracked tree clean | PASS | `git status` shows only untracked `.bak-*` recovery files; no staged/unstaged changes to tracked files |

---

## 2. Type-Check (AC-1)

| Command | Exit Code | Output |
|---------|-----------|--------|
| `./node_modules/.bin/tsc.cmd --noEmit` | 0 | (no output — success) |

**Verdict:** PASS — TypeScript compiles with zero errors.

---

## 3. Full Vitest Suite (AC-2)

| Command | Result | Details |
|---------|--------|---------|
| `npm test` | PASS | 13 test files, 213 tests passed, 1 skipped (wp06-vault-custody "fail-closed vault boot" skipped by design), Duration 7.33s |

Full test inventory run:
- `wp06-aes-cmac-vectors.test.ts` — 6 tests ✓
- `wp01-gate.test.ts` — 16 tests ✓ (rewritten NFC verifier block + PIN + Capability)
- `wp03-f1-fix.test.ts` — 7 tests ✓
- `wp02-gate.test.ts` — 11 tests ✓
- `wp05-signer-proxy.test.ts` — 18 tests ✓
- `wp03-gate.test.ts` — 24 tests ✓
- `wp04-payment-broker.test.ts` — 14 tests ✓
- `wp06-issuer-mounts.test.ts` — 33 tests ✓
- `wp06-vault-custody.test.ts` — 25 tests (24 passed, 1 skipped) ✓
- `wp06-birth-convergence.test.ts` — 10 tests ✓
- `wp06-birth-mount.test.ts` — 30 tests ✓
- `wp06-fail-closed-boot.test.ts` — 8 tests ✓
- `wp06-activation-fail-closed.test.ts` — 12 tests ✓ (NEW)

**Verdict:** PASS — Full suite green including rewritten `wp01-gate.test.ts` and new `wp06-activation-fail-closed.test.ts`.

---

## 4. Targeted Activation Fail-Closed Tests (AC-3)

| Command | Result | Details |
|---------|--------|---------|
| `npx vitest run tests/wp06-activation-fail-closed.test.ts` | PASS | 12 tests passed in 5 describe blocks |

Describe block breakdown:
1. **"activation refuses without issuer state"** (3 tests) — no-hardware 503, tagResponse 400, unknown challenge 400
2. **"activation strict agent_pubkey requirement"** (2 tests) — missing pubkey 400, malformed pubkey 400
3. **"activation real SUN accept, replay, tamper, used challenge"** (4 tests) — accept binds supplied pubkey, replay 409, tampered c 401, used challenge 400
4. **"activation card state mapping 404/403"** (2 tests, C2) — unknown card 404, wiped card 403
5. **"activation per-card rate limit 429"** (1 test, C2) — 10 activations 200, 11th 429 with retryAfterMs

**Verdict:** PASS — All 12 HTTP-level fail-closed behaviors verified.

---

## 5. Grep-Zero for Removed Mocks (AC-4, AC-5)

| Check | Command | Exit Code | Result |
|-------|---------|-----------|--------|
| `generateMockAgentPubkey` removed from live source | `rg -n "generateMockAgentPubkey" src tests scripts bin --glob '!*.bak-*'` | 1 | PASS — No matches in live source |
| DEMO HMAC simulation removed from live source | `rg -n "demo simulation\|HMAC-SHA256" src tests --glob '!*.bak-*'` | 1 | PASS — No matches in live source |

Note: Documentation hits at `README.md:56` and `.env.example:15` are R3 scope (explicitly excluded per plan section 5) and do not count against AC-5.

**Verdict:** PASS — Both mocks fully deleted from live source.

---

## 6. Code Review — Real SUN Verification & Fail-Closed Gates

### 6A. `src/lib/nfc/verifier.ts` — Real SUN Contract

- Imports real primitives from `nfcIssuer.ts`: `parseScanPayload`, `verifyScanMac`, `deriveCardId` (no `createHmac`, no `config` import)
- `SunActivationResult` type with exhaustive fail-closed reasons (11 distinct reasons)
- `SunVault` duck-typed interface matching real Vault surface
- `verifySunActivation()` composes: K1 AES-128 ECB decrypt of `p` → UID + counter → K2 CMAC over plain → vault counter state check → monotonic advance
- Fail-closed mapping: absent/revoked issuer → `issuer_not_initialized`/`issuer_revoked`; bad format/len → `bad_format`/`bad_len`/`marker`/`uid`; no counter state → `card_not_provisioned`; state not configured → `card_revoked`; CMAC mismatch → `cmac_mismatch`; stale counter → `stale_replay`; advance error → `counter_failed`
- **No simulation path exists** — no `VerifyResult`, no `Ntag424Verifier` demo object, no `getVerifierKeyHex`

### 6B. `src/index.ts` — `/agent/activate` Rework

- Module-scope `vault` handle assigned in `main()` after `initVault()` (lines 15-16, 418-420)
- Import `verifySunActivation` from new verifier (line 5)
- Route contract: `p` (32-hex) + `c` (16-hex) required; `tagResponse` explicitly rejected 400 `demo_tagResponse_rejected` (lines 79-81)
- Real SUN verification call: `await verifySunActivation(vault, p, c)` (line 108)
- Issuer dependency gate: `!vault` → 503 `issuer_not_ready` (line 105-107)
- Full SUN-code → HTTP mapping (lines 110-115):
  - `issuer_not_ready` / `issuer_not_initialized` / `issuer_revoked` → 503
  - `card_not_provisioned` → 404
  - `card_revoked` → 403
  - `stale_replay` → 409
  - `counter_failed` → 500
  - `cmac_mismatch` / others → 401
- Per-card rate limit (10/min via `issuerRateLimiter`) after identity derivation, before PIN (lines 119-123)
- **Strict agent_pubkey**: must be present, hex64, lowercase; missing/malformed → 400 `invalid_agent_pubkey` `hex64_agent_pubkey_required` (lines 133-137); **NO fallback ever**
- Capability issued bound ONLY to supplied `agent_pubkey` (line 140)
- Value-free log lines: `[nfc] activate SUN ok cardId=<8>... ctr=<n>` and `[nfc] activate SUN fail reason=<reason>` (lines 116, 124)
- Removed: `createHash` import, `verifyNfcResponse` import, `generateMockAgentPubkey` function (lines 389-396) and call site

### 6C. `tests/wp01-gate.test.ts` — Rewritten Verifier Block

- Removed: `createHmac` import, `verifyNfcResponse` import, `TEST_KEY` fixture
- Added: `verifySunActivation`, `SunVault` imports, `TEST_ISSUER_KEY`, `CARD_UID`, `buildScanPayload()` vector simulator, `makeSunVault()` fake
- New describe block: "NFC dynamic verifier (real SUN activation)" with 8 tests covering accept, flipped `c` cmac_mismatch, malformed `p`/`c`, issuer absent/revoked, no counter state, state not configured, stale counter, counter advance error

---

## 7. No New Dependencies / No Surface Broadening

| Check | Result |
|-------|--------|
| `package.json` diff 1eef762→f93f6d8 | Empty — no new dependencies |
| `package-lock.json` diff | Empty — lockfile unchanged |
| Import surface | Only imports from existing modules (`nfcIssuer.ts`, `vault/`, `nfc/challenge.ts`, `auth/pinVerifier.ts`, `capability.ts`, `registrar.ts`) — no new external deps |
| API surface | `/agent/activate` contract changed (breaking: `tagResponse` removed, `p`/`c` required) — narrowing, not broadening |

**Verdict:** PASS — Zero new dependencies, zero lockfile changes, surface narrowed.

---

## 8. Per-Criterion Verdict Summary

| Criterion | Verdict | Evidence Reference |
|-----------|---------|-------------------|
| AC-1: `npm run type-check` exits 0 | **PASS** | Section 2 |
| AC-2: `npm test` full suite green (213 passed, 1 skipped) | **PASS** | Section 3 |
| AC-3: `npx vitest run wp06-activation-fail-closed.test.ts` passes | **PASS** | Section 4 |
| AC-4: grep-zero `generateMockAgentPubkey` in live source | **PASS** | Section 5 |
| AC-5: grep-zero `demo simulation\|HMAC-SHA256` in live source | **PASS** | Section 5 |
| AC-6: No capability without SUN pass + hex64 pubkey | **PASS** | Sections 4 (tests 1,2,4) + 6B (lines 133-137, 139-140) |

---

## 9. Environment Record

| Item | Value |
|------|-------|
| OS | Windows 10/11 (win32) |
| Node.js | v20+ (via `process.execPath`) |
| Package Manager | npm (via `npm test`) |
| TypeScript | Via `./node_modules/.bin/tsc.cmd` |
| Test Runner | vitest v3.2.7 |
| Configuration Class | Test vault roots (temp dirs), synthetic secrets (fixed hex keys), `SATNAMD_ENABLE_ISSUER=true` for seeded tests, `false` for no-issuer tests |
| Sandbox Posture | All tests use temp vault directories (`mkdtemp`), explicit env overrides, free ports (18781), child processes killed in `afterAll` |

---

## 10. Regression Sweep Results

- All pre-existing test suites remain green (wp01 through wp06 families)
- `wp06-fail-closed-boot.test.ts` unchanged and passing (config.ts still enforces `SATNAMD_NFC_VERIFIER_KEY` per plan exclusion)
- `wp06-issuer-mounts.test.ts` untouched and proves real SUN primitives continue to pass (33 tests)
- No pre-existing failures observed in the baseline suite

---

## 11. Security-Relevant Test Results

| Security Trigger | Test Coverage | Result |
|------------------|---------------|--------|
| Authorization denial codes on auth endpoint | 503/404/403/409/401/429 mapping verified in wp06-activation-fail-closed | PASS |
| Tenant isolation (no cross-tenant leakage) | Not applicable — single-tenant architecture | N/A |
| Injection handling (malformed p/c) | `bad_len`/`bad_format` unit tests + HTTP 400 rejection | PASS |
| Signature/MAC verification | K2 CMAC constant-time compare via `verifyScanMac`; flipped `c` → 401 | PASS |
| Fail-closed behavior | All SUN failure reasons mapped to appropriate HTTP codes; no simulation path | PASS |
| Secrets hygiene | Log lines value-free (8-char prefixes, fixed reasons); no p/c/pin/pubkey/key material logged | PASS |
| TagResponse rejection | Explicit 400 `demo_tagResponse_rejected` | PASS |
| Fabricated identity removal | `generateMockAgentPubkey` deleted; strict hex64 requirement enforced | PASS |

---

## 12. Failures Analysis

| Category | Count | Details |
|----------|-------|---------|
| Change-caused failures | 0 | All new and modified tests pass |
| Pre-existing failures | 0 | Full baseline suite green |
| Flaky tests observed | 0 | No flakiness detected in this run |

---

## 13. Coverage Statement

### Tested (with executed evidence)
- Real SUN verification contract at unit level (8 tests in wp01-gate)
- Real SUN verification at HTTP level with full SUN-code mapping (12 tests in wp06-activation-fail-closed)
- Strict agent_pubkey requirement (unit + HTTP)
- Demo-era tagResponse rejection (HTTP)
- Issuer dependency gate (503 when vault/issuer not ready)
- Per-card rate limiting (10/min)
- Replay protection (stale counter → 409, used challenge → 400)
- Tamper detection (flipped c → 401)
- Card state mapping (404 provisioned, 403 revoked)
- Full regression suite (213 tests across 13 files)

### Not Tested (explicitly out of scope)
- Physical NTAG424 hardware integration — blocked by EXTERNAL-LIVE-CONTACT boundary (plan section 12, decision 3); no hardware authorized
- Provisioning path counter seeding from physical card live counter — RV-3/C1, verified when hardware authorized
- Token-holder DoS hardening on vault-read path — RV-2 (non-blocking, owner: Engineering Lead)
- Config residue cleanup (`SATNAMD_NFC_VERIFIER_KEY` boot requirement) — R3 scope
- Documentation updates (`README.md`, `.env.example`) — R3 scope
- LNbits mock removal (`paymentBroker.ts`) — R2 scope
- Scripts repair (`scripts/live-wp04-test.mjs`) — R3 scope

### Coverage Gaps Creating Release Risk
1. **Hardware integration untested** — activation cannot succeed for real cards until physical NTAG424 tags are provisioned and authorized; the fail-closed codes are exercised but the happy path with real hardware is not (by design, pending founder authorization)
2. **Provisioning counter seeding** — the vault counter must be seeded from the physical card's live counter at provision time (C1/RV-3); unverified without hardware
3. **Token-holder DoS on vault-read** — IP/bearer rate limit before SUN verification recommended as defense-in-depth (RV-2)

---

## 14. Known Limitations & `[REQUIRES VERIFICATION]` Items

| Item | Status | Notes |
|------|--------|-------|
| RV-1: Security re-review confirms composed verifier calls real nfcIssuer primitives | **PENDING** | Security Agent re-review required (AC-8) |
| RV-2: Token-holder DoS hardening (IP/bearer rate limit before SUN) | **DEFERRED** | Non-blocking; owner: Engineering Lead |
| RV-3: Provisioning path seeds vault counter from physical card live counter, fail-closed if unreadable | **BLOCKED** | Requires hardware authorization (external live contact) |
| Config residue: `SATNAMD_NFC_VERIFIER_KEY` required-but-unused | **DOCUMENTED** | R3 scope — removal and doc updates in REPAIR GROUP R3 |
| wp06-fail-closed-boot still passes via config.ts enforcement | **INTENDED** | Config.ts excluded from R1 allow-list per plan |

---

## 15. Release Recommendation

**Verdict: PASS-WITH-CONDITIONS**

### Conditions (must be resolved before deployment):
1. **Security Agent re-review (AC-8)** must confirm: no secrets in logs, no simulation path reachable, `tagResponse` rejected, fabricated-identity path gone.
2. **Founder decision on hardware authorization** (plan section 12, decision 3) — activation cannot succeed for real cards until physical NTAG424 tags are provisioned. The fail-closed behavior is correct and verified; the gate is explicit.

### Smoke-Check Recommendations for DevOps & Release (post-deploy):
1. `GET /health` returns 200 with registrar pubkey
2. `POST /agent/nfc-challenge` returns valid challenge (requires Bearer token)
3. `POST /agent/activate` with valid `p`/`c`/`pin`/`agent_pubkey` but **without** `SATNAMD_ENABLE_ISSUER=true` → 503 `issuer_not_initialized`
4. With `SATNAMD_ENABLE_ISSUER=true` and seeded issuer key but **unprovisioned card** → 404 `card_not_provisioned`
5. Log lines contain only value-free whitelist entries (`[nfc] activate SUN ok cardId=<8>...` / `[nfc] activate SUN fail reason=<reason>`)

### Evidence Package for Release Decision:
- Commit: `f93f6d84e32f97f5cff430b4fcd94c24b03deb59` (plan ref: `28-plan-n424-mfa-lnbits-removal`)
- All AC-1 through AC-6 verified with raw command outputs
- Full test suite: 13 files, 213 passed, 1 skipped
- Grep-zero confirmed for both removed mocks
- No new dependencies, no lockfile changes
- Security-relevant test results documented above

---

## 16. Recommended Next Handoff

1. **Security Agent** — Re-review (AC-8) per plan section 15
2. **Engineering Lead** — Confirm released work matches plan; boundary commit at passed gate
3. **Founder** — Decision on hardware authorization (plan section 12, decision 3) if deployment is targeted

---

## 17. Work State Transition

**Current State:** `Ready for Review` → **Recommended:** `Security Review` (security triggers present, all criteria pass)

---

## 18. Findability

- QA Verdict: `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-repair-r1-qa-verdict.md`
- Checkpoint: `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\checkpoint-wp-repair-r1-qa-2026-09-28.md` (last completed step: 9)
- Plan: `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-repair-r1-plan.md`
- Implementation Report: `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-repair-r1-impl-report.md`
- Security Plan Verdict: `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-repair-r1-sec-plan-verdict.md`
- Commit evidence: `f93f6d8` (references plan ID)

---

**Modality:** text-only (Tier 0 per LMRP)
**Independence:** All commands executed independently; no executor numbers copied; no implementation code modified; no production contact.

---

**Status:** COMPLETED — All acceptance criteria AC-1 through AC-6 verified with executed evidence. Ready for Security re-review.
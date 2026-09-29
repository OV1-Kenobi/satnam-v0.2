# Implementation Report — REPAIR GROUP R1 (de-stub activation-path mocks)

**Session ID:** wp-repair-r1-impl-2026-09-28
**Plan ID:** 28-plan-n424-mfa-lnbits-removal
**Date:** 2026-09-28
**Boundary Commit:** f93f6d8
**Baseline Commit:** 1eef762b601fd42b759d9f9088b0e9e09a0baf58 (WP-BUILD-05)

---

## Objective

Execute REPAIR GROUP R1 verbatim from the approved plan: de-stub the two activation-path mocks that violate the founder's pre-production certification — (1) the DEMO HMAC-SHA256 NTAG424 simulation in `src/lib/nfc/verifier.ts`, and (2) the `generateMockAgentPubkey` fallback in `src/index.ts`. Wire the real SUN verification composed from `nfcIssuer.ts`, enforce strict `agent_pubkey` requirement, implement issuer dependency gate with fail-closed codes, and fold in Security verdict Conditions C1 and C2.

---

## Inputs Used

- Approved plan: `wp-repair-r1-plan.md` (360 lines)
- Security plan verdict: `wp-repair-r1-sec-plan-verdict.md` (APPROVED-WITH-CONDITIONS)
- Source files at baseline: `src/lib/nfc/verifier.ts`, `src/index.ts`, `tests/wp01-gate.test.ts`
- Real primitives (unchanged): `src/lib/nfc/nfcIssuer.ts`, `src/lib/vault/**`
- Founder decisions (accepted per pre-production declaration): activation switches to real SUN fields `p`/`c`; activation gates behind `SATNAMD_ENABLE_ISSUER=true` + initialized issuer key + provisioned card; activation refuses honestly until physical NTAG424 hardware authorized

---

## Changes Made

### 1. `src/lib/nfc/verifier.ts` — DEMO HMAC simulation DELETED, real SUN verification IMPLEMENTED

**Deletion disposition:** delete-from-repo (per plan section 11 and LRN-2026-071)

- Removed: `createHmac` import, `config` import, `getVerifierKeyHex()`, `verifyNfcResponse()`, `Ntag424Verifier` demo object, `VerifyResult` type
- Added: `SunActivationResult` type with exhaustive fail-closed reasons, `SunVault` duck-typed interface, `verifySunActivation()` composing real primitives from `nfcIssuer.ts`:
  - `parseScanPayload()` → K1 AES-128 ECB decrypt of `p`
  - `verifyScanMac()` → K2 CMAC over decrypted plain (first 8 bytes constant-time vs `c`)
  - `deriveCardId()` → card identity
  - Vault counter state checks: provisioned, configured, monotonic advance
  - Fail-closed reasons: `issuer_not_ready`, `issuer_not_initialized`, `issuer_revoked`, `bad_len`, `bad_format`, `marker`, `uid`, `card_not_provisioned`, `card_revoked`, `cmac_mismatch`, `stale_replay`, `counter_failed`

### 2. `src/index.ts` — `/agent/activate` REWORKED, mocks REMOVED, vault handle ADDED

**Deletion disposition:** delete-from-repo for both mocks

- Removed: `createHash` import (line 3), `verifyNfcResponse` import (line 6), `generateMockAgentPubkey` function (lines 389-396) and its call site (line 107)
- Added: module-scope `vault: Vault | null = null` handle (assigned in `main()` after `initVault()`)
- Added: `verifySunActivation` import from new verifier
- Reworked `/agent/activate` route (lines 69-163 → 73-163):
  - Request contract changed: `p` (32-hex) + `c` (16-hex) required; `tagResponse` explicitly rejected (400 `demo_tagResponse_rejected`)
  - Real SUN verification via `verifySunActivation(vault, p, c)` — never simulation
  - Issuer dependency gate: 503 if vault not ready or issuer not initialized/revoked
  - Full SUN-code mapping:
    - `issuer_not_ready` / `issuer_not_initialized` / `issuer_revoked` → 503
    - `card_not_provisioned` → 404
    - `card_revoked` → 403
    - `stale_replay` → 409
    - `counter_failed` → 500
    - `cmac_mismatch` / others → 401
  - Per-card rate limit (10/min via `issuerRateLimiter`) after identity derivation, before PIN
  - STRICT `agent_pubkey`: must be present, hex64, lowercase; missing/malformed → 400 `invalid_agent_pubkey` `hex64_agent_pubkey_required`; NO fallback ever
  - Capability issued bound ONLY to supplied `agent_pubkey`
  - Value-free log lines: `[nfc] activate SUN ok cardId=<8>... ctr=<n>` and `[nfc] activate SUN fail reason=<reason>`
- Fixed TypeScript strict-null errors in issuer routes (lines 432-579) with non-null assertions (`vault!`) since `vault` is assigned before routes are mounted

### 3. `tests/wp01-gate.test.ts` — NFC verifier block REWRITTEN

- Removed: `createHmac` import, `verifyNfcResponse` import, `TEST_KEY` fixture
- Added: `verifySunActivation`, `SunVault` imports, `TEST_ISSUER_KEY` (16 bytes), `CARD_UID`, `buildScanPayload()` vector simulator (same as `wp06-issuer-mounts.test.ts`), `makeSunVault()` fake for unit fail-closed assertions
- Replaced "NFC dynamic verifier (NTAG 424 simulation)" describe block with "NFC dynamic verifier (real SUN activation)" covering:
  - Valid SUN vector accept → cardId/uidHex/ctr/lastCtr
  - Flipped `c` → `cmac_mismatch`
  - Malformed `p`/`c` → `bad_len` / `bad_format`
  - Absent/revoked issuer → `issuer_not_initialized` / `issuer_revoked`
  - No counter state → `card_not_provisioned`
  - State not configured → `card_revoked`
  - Stale counter → `stale_replay`
  - Counter advance error → `counter_failed`

### 4. `tests/wp06-activation-fail-closed.test.ts` — NEW FILE (HTTP fail-closed suite)

12 tests across 5 describe blocks (per plan section 6C + Condition C2):

1. **"activation refuses without issuer state"** (3 tests): no hardware → 503 `issuer_not_initialized` + no capability; `tagResponse` rejection → 400 `demo_tagResponse_rejected`; unknown challenge → 400 `stale`
2. **"activation strict agent_pubkey requirement"** (2 tests): missing `agent_pubkey` → 400; malformed (non-hex, wrong length) → 400; no capability in either case
3. **"activation real SUN accept, replay, tamper, used challenge"** (4 tests): accept binds ONLY supplied pubkey (not fabricated); replay → 409 `stale_replay`; tampered `c` → 401 `cmac_mismatch`; used challenge → 400 `stale`
4. **"activation card state mapping 404/403"** (C2, 2 tests): unknown card → 404 `card_not_provisioned`; wiped card → 403 `card_revoked`
5. **"activation per-card rate limit 429"** (C2, 1 test): 10 activations → 200; 11th → 429 `rate_limited` with `retryAfterMs`

Reuses spawn-harness pattern from `wp06-issuer-mounts.test.ts` (temp vault, synthetic secrets, explicit env, free port 18781).

---

## Acceptance Criteria Verification

| Criterion | Command | Result |
|---|---|---|
| AC-1: type-check | `npm run type-check` | **PASS** (tsc 0 errors) |
| AC-2: full test suite | `npm test` | **PASS** (213 passed, 1 skipped) |
| AC-3: activation fail-closed tests | `npx vitest run tests/wp06-activation-fail-closed.test.ts` | **PASS** (12 tests) |
| AC-4: grep-zero generateMockAgentPubkey | `rg -n "generateMockAgentPubkey" src tests scripts bin --glob '!*.bak-*'` | **PASS** (exit 1) |
| AC-5: grep-zero DEMO HMAC | `rg -n "demo simulation\|HMAC-SHA256" src tests --glob '!*.bak-*'` | **PASS** (exit 1) |
| AC-6: no capability without SUN pass + hex64 pubkey | Asserted by tests 1,2,4 in wp06-activation-fail-closed.test.ts | **PASS** |

---

## Security Verdict Conditions (Folded In)

### Condition 1 (C1) — Lock replay posture and counter seeding at provisioning time
**Implemented as design commitment (not code change in R1):**
- The accepted replay posture for activation is basic SUN with server-enforced counter monotonicity (no challenge-in-MAC binding required)
- Any future change to this posture is a provisioning-time decision requiring new Security review before tags are provisioned
- **Vault counter state MUST be seeded from physical card's live counter at provision time, failing closed if unreadable** — this is recorded as a binding requirement for the provisioning work package that follows hardware authorization (RV-3 in security verdict)

### Condition 2 (C2) — Extend HTTP fail-closed suite to full SUN-code mapping
**Fully implemented in `tests/wp06-activation-fail-closed.test.ts`:**
- 404 `card_not_provisioned` — test "provisioned-but-unknown card returns 404"
- 403 `card_revoked` — test "revoked card returns 403"
- 429 per-card rate limit — test "activations ctr 1..10 return 200; 11th returns 429 with retryAfterMs"
- 400 stale/used challenge — test "used challengeId returns 400 stale (already used)"

---

## Known Limitations / Pre-existing Observations

1. **Config residue (R3 scope):** `config.ts` still requires `SATNAMD_NFC_VERIFIER_KEY` at boot (F-SEC-03) because `config.ts` was excluded from R1 allow-list. After R1, this variable is required-but-unused by verification. The removal of this requirement and the `README.md`/`.env.example` documentation updates belong to R3.

2. **Token-holder DoS on vault-read path (RV-2, non-blocking):** The per-card rate limiter applies only after identity derivation, so a bearer-token holder can spam garbage `p`/`c` into the vault-read path. Recommended: IP/bearer rate limit before SUN verification as defense-in-depth (owner: Engineering Lead).

3. **Provisioning path counter seeding (RV-3 / C1):** Must be verified when hardware lands — no hardware yet, so this is verified only when the external boundary is authorized.

4. **wp06-fail-closed-boot.test.ts unchanged:** Still passes because `config.ts` still enforces `SATNAMD_NFC_VERIFIER_KEY`; this test does not reference the verifier module.

---

## Security-Sensitive Areas Touched

- Authentication and capability binding path (`/agent/activate`)
- AES-CMAC SUN cryptography (reuses pinned `@noble/ciphers` 2.1.1)
- Rejection codes on auth endpoint (fail-closed mapping)
- Vault state reads/advances (issuer key, card counters, card profiles)
- No new dependencies, no lockfile changes, no CI/CD changes

---

## Verification Instructions for QA

1. Checkout commit `f93f6d8`
2. Run `npm run type-check` — must exit 0
3. Run `npm test` — must show 213 passed, 1 skipped
3. Run `npx vitest run tests/wp06-activation-fail-closed.test.ts` — must show 12 passed
4. Run `rg -n "generateMockAgentPubkey" src tests scripts bin --glob '!*.bak-*'` — must exit 1
5. Run `rg -n "demo simulation\|HMAC-SHA256" src tests --glob '!*.bak-*'` — must exit 1
6. Verify no secrets in live source diff (check `git show f93f6d8`)

---

## Requires Verification Items

- [REQUIRES VERIFICATION] RV-1: Security re-review must confirm the composed verifier calls real `nfcIssuer.ts` primitives as described (K1 decrypt, K2 CMAC over plain, monotonic advance) and no simulation path remains reachable (plan-level review could not read module source)
- [REQUIRES VERIFICATION] RV-2: Token-holder DoS hardening (IP/bearer rate limit before SUN verification) — non-blocking, owner Engineering Lead
- [REQUIRES VERIFICATION] RV-3: Provisioning path seeds vault counter from physical card's live counter, fails closed if unreadable — verified when hardware authorized

---

## Recommended Next Handoff

**Test & QA Agent** — Run AC-1 through AC-5 verbatim from clean checkout of commit `f93f6d8`; produce QA Verification Report with exact command outputs and exit codes.

**Security Agent** — Re-review (AC-8): confirm no secrets in logs (value-free whitelist), no simulation path reachable, `tagResponse` rejected, fabricated-identity path gone.

**Engineering Lead** — Confirm released work matches plan; boundary commit at passed gate.

---

## Founder Approval Required

**No** — This is a local Work Package commit at a passed gate under the Work-Package Commit Rule (Standard 9). The three founder decisions in plan section 12 were accepted per the pre-production declaration context. Deployment of R1 would require a valid Founder Deployment Authorization matching exact artifact, environment, scope, and window (explicitly out of scope per plan section 16).

---

## Findability

- Implementation report: `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-repair-r1-impl-report.md`
- Checkpoint: `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\checkpoint-wp-repair-r1-impl-2026-09-28.md`
- Plan: `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-repair-r1-plan.md`
- Security verdict: `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-repair-r1-sec-plan-verdict.md`
- Grep round-trip: `generateMockAgentPubkey` and `demo simulation|HMAC-SHA256` verified zero in live source at AC-4/AC-5
- Commit evidence: boundary SHA `f93f6d8` (references plan ID `28-plan-n424-mfa-lnbits-removal`)

---

**Status:** COMPLETED — All acceptance criteria met, boundary commit created, ready for QA handoff.
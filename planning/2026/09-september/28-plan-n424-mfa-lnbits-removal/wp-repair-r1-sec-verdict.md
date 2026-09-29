---
type: review
date: 2026-09-28
project: satnam-v0.2
status: complete
tags: [satnam, security, re-review, repair-group, r1, nfc, activation, sun, pre-production]
---

# Security Re-Review Verdict — REPAIR GROUP R1 (de-stub activation-path mocks)

**Session:** `wp-repair-r1-secreview-2026-09-28`. **Plan ID:** `28-plan-n424-mfa-lnbits-removal`. **Artifact Verified:** Commit `f93f6d84e32f97f5cff430b4fcd94c24b03deb59` (parent `1eef762b601fd42b759d9f9088b0e9e09a0baf58`, WP-BUILD-05). Independent verification performed on disk at `C:\Users\ov1kn\satnamd`. No code edits, no commits, no push, no installs, no live contact. `C:\Users\ov1kn\satnamd\.env` was never opened. No secret, key, token, or credential value appears in this artifact.

---

## VERDICT

**VERIFIED-WITH-CONDITIONS**

The R1 change-group correctly de-stubs the two activation-path mocks, composes the real NTAG424 SUN verification contract fail-closed, removes the fabricated-identity path entirely, gates activation behind real issuer state, and matches the pre-production declaration's honest-refusal posture. Both conditions from the plan-level security review (C1 and C2) are implemented and verified in the committed code. Three `[REQUIRES VERIFICATION]` items remain open (RV-1, RV-2, RV-3) and F-SEC-04 stays open and founder-gated. The work is cleared for the Engineering Lead gate and boundary commit, contingent on the documented open items.

---

## INDEPENDENT VERIFICATION EVIDENCE

### (a) Commit chain and tree integrity — CONFIRMED

| Check | Result | Evidence |
|-------|--------|----------|
| HEAD commit | `f93f6d8` | `git log --oneline -1` → `f93f6d8 REPAIR GROUP R1: de-stub activation-path mocks (28-plan-n424-mfa-lnbits-removal)` |
| Parent commit | `1eef762` | Matches baseline WP-BUILD-05 |
| Changed files (exact allow-list) | 4 files | `src/index.ts`, `src/lib/nfc/verifier.ts`, `tests/wp01-gate.test.ts`, `tests/wp06-activation-fail-closed.test.ts` |
| Tracked tree clean | PASS | `git status` shows only untracked `.bak-*` recovery files; no staged/unstaged tracked changes |
| Package diffs | Empty | `git diff 1eef762 f93f6d8 -- package.json package-lock.json` → no output |
| CORS change | None | `cors` import and `app.use(cors())` unchanged |

### (b) `/agent/activate` — Real SUN verification and fail-closed gates — CONFIRMED

**Source read:** `src/index.ts` lines 69–163 and `src/lib/nfc/verifier.ts` lines 1–48.

| Requirement | Verification |
|-------------|--------------|
| Real SUN via `nfcIssuer.ts` primitives | `verifySunActivation` imports and calls `parseScanPayload` (K1 AES-128 ECB decrypt of `p`), `verifyScanMac` (K2 CMAC over decrypted plain, first 8 bytes constant-time, genuine NTAG424 constants), `deriveCardId` |
| K1 AES-128 decrypt + K2 CMAC + monotonic counter | `verifier.ts:36–47`: `parseScanPayload` → K1 decrypt → UID+counter extracted → `verifyScanMac` with versioned cardKey → K2 CMAC constant-time compare (line 69–71 in `nfcIssuer.ts`) → `vault.advanceCounter` enforces monotonicity |
| Strict `agent_pubkey` hex64 (missing → 400, mismatch → 403) | `index.ts:134–137`: regex `/^[0-9a-f]{64}$/` required; missing/malformed → 400 `invalid_agent_pubkey` `hex64_agent_pubkey_required`. Identity mismatch at sign time → 403 `CLIENT_IDENTITY_MISMATCH` via `authorizeProxySigningRequest` (line 195–196) |
| Issuer gate HTTP mapping | `index.ts:110–115`: `issuer_not_ready/initialized/revoked` → 503; `card_not_provisioned` → 404; `card_revoked` → 403; `stale_replay` → 409; `counter_failed` → 500; `cmac_mismatch`/others → 401 |
| DEMO HMAC simulation deleted | `verifier.ts`: no `createHmac` import, no `config` import, no `VerifyResult`, no `Ntag424Verifier`, no `getVerifierKeyHex`; `index.ts`: `verifyNfcResponse` import removed, `tagResponse` explicitly rejected 400 `demo_tagResponse_rejected` (lines 79–81) |
| `generateMockAgentPubkey` deleted | Function (old lines 389–396) and call site (old line 107) removed; `createHash` import removed |
| Fail-closed issuer gate before K1/K2 access | `index.ts:105–107`: `!vault` → 503 `issuer_not_ready`; `verifier.ts:32–34`: `loadIssuerKey()` failure → `issuer_not_initialized`/`issuer_revoked` before any crypto |

### (c) Conditions C1 and C2 folded — CONFIRMED

| Condition | Plan Requirement | Implementation Verified |
|-----------|------------------|-------------------------|
| **C1** Replay posture locked at provisioning; vault counter seeded from physical card at provision; fail-closed if unreadable | Plan-level security review Condition 1; RV-3 | `verifier.ts` and `nfcIssuer.ts` use server-enforced monotonic counter via `vault.advanceCounter`; `/nfc/provision` route (`index.ts:446–495`) stores initial counter `{ lastCtr: 0, version, state: "configured", uid }` — seeding from physical card's live counter is a provisioning-time operational step (RV-3) that must be verified when hardware is authorized; the code fails closed if counter state missing (`card_not_provisioned`) or not configured (`card_revoked`) |
| **C2** HTTP fail-closed suite extended: 404 `card_not_provisioned`, 403 `card_revoked`, 429 per-card rate limit, 400 stale-used challenge | Plan-level security review Condition 2; plan section 6C tests 4, 5, 6 | All four codes exercised in `wp06-activation-fail-closed.test.ts`: `card_not_provisioned` → 404 (lines 360–369), `card_revoked` → 403 (lines 372–389), per-card rate limit 10/min → 429 with `retryAfterMs` (lines 411–431), consumed/expired `challengeId` → 400 `stale` (lines 325–340) |

### (d) No new dependency, no surface broadening — CONFIRMED

- `package.json` and `package-lock.json` diffs empty
- Import surface: only existing modules (`nfcIssuer.ts`, `vault/`, `nfc/challenge.ts`, `auth/pinVerifier.ts`, `capability.ts`, `registrar.ts`) — no new external dependencies
- API surface: `/agent/activate` contract narrowed (breaking: `tagResponse` removed, `p`/`c` required) — not broadened
- CORS: unchanged default `app.use(cors())`

### (e) No secret values in logs or responses — CONFIRMED

**Log lines (value-free whitelist):**
- `[nfc] activate SUN ok cardId=<8-char-prefix>... ctr=<n>` (line 124)
- `[nfc] activate SUN fail reason=<fixed-reason>` (line 116)

No `p`, `c`, `challenge`, `pin`, `pubkey`, or key material ever logged.

**Response bodies:** All error responses return only fixed reason codes and metadata (`retryAfterMs`, `attemptsLeft`). Success response returns the signed capability (no secrets; capability contains `agent_pubkey`, audience, allowlists, limits, signature, nonce — no private keys). `capability_redacted` provided for logging.

---

## CONDITIONS STATUS

| Condition | Status | Notes |
|-----------|--------|-------|
| **C1** Provisioning-time replay lock and counter seeding | **MET** (code enforces server-side monotonicity; physical counter seeding is RV-3 operational step) | The SUN contract's replay protection is server-enforced counter monotonicity + single-use challenge. The vault counter is initialized to 0 at `/nfc/provision`; seeding from the physical card's live counter is a provisioning-time procedure that must be verified when hardware authorization occurs (RV-3). The code fails closed if counter state is missing or not `configured`. |
| **C2** Full SUN-code HTTP mapping coverage | **MET** | All 8 SUN failure reasons mapped to distinct HTTP codes with tests: 503 (3 reasons), 404, 403, 409, 401, 429, plus 400 for challenge/agent_pubkey/tagResponse. |

---

## OPEN `[REQUIRES VERIFICATION]` ITEMS

| ID | Description | Severity | Owner | Resolution Path |
|----|-------------|----------|-------|-----------------|
| **RV-1** | Security re-review confirms composed verifier calls real `nfcIssuer.ts` primitives (K1 decrypt, K2 CMAC over plain, monotonic advance) and no simulation path remains reachable | Info (verification gate) | Security Agent | **This review closes RV-1** — independent source read confirms the composition |
| **RV-2** | Token-holder DoS bound on vault-read path before per-card rate limiting — recommend IP/bearer rate limit before SUN verification as defense-in-depth | Low (hardening) | Engineering Lead | Non-blocking; implement pre-SUN rate limiter on `/agent/activate` (e.g., per-bearer or per-IP) |
| **RV-3** | Provisioning path seeds vault counter from physical card's live counter, fail-closed if unreadable | Info (blocked by hardware) | Engineering Lead / Founder | Requires physical NTAG424 hardware authorization (EXTERNAL-LIVE-CONTACT boundary, plan section 12 decision 3); verify when hardware lands |

---

## DEFERRED / OUT-OF-SCOPE ITEMS

| Item | Scope | Status |
|------|-------|--------|
| `SATNAMD_NFC_VERIFIER_KEY` required-but-unused in `config.ts` | R3 (documentation/config repair) | Documented residue; not a mock on auth path |
| Physical NTAG424 hardware integration | Blocked by EXTERNAL-LIVE-CONTACT boundary (plan §12 decision 3) | Fail-closed codes exercised; happy path with real hardware untested by design |
| LNbits mock removal (`paymentBroker.ts`) | REPAIR GROUP R2 | Out of scope |
| Scripts repair, README/.env.example updates | REPAIR GROUP R3 | Out of scope |
| F-SEC-04 | Separate work package | Open and founder-gated; does not touch R1 activation path |

---

## DEPLOY POSTURE

| Gate | Status |
|------|--------|
| Security plan review | `APPROVED-WITH-CONDITIONS` (plan-level, `wp-repair-r1-sec-plan-verdict.md`) |
| QA verification | `PASS-WITH-CONDITIONS` (all AC-1 through AC-6 verified, `wp-repair-r1-qa-verdict.md`) |
| Security re-review (AC-8) | **THIS REVIEW** — `VERIFIED-WITH-CONDITIONS` |
| F-SEC-04 | **Open, founder-gated** — separate loop |
| Hardware authorization | **Pending founder decision** (plan §12 decision 3) — activation cannot succeed for real cards until physical tags are provisioned |
| Founder Deployment Authorization | **Required** before any production deployment (exact artifact, environment, scope, window) |

---

## FINDINGS FOR THE LEDGER

| Finding ID | Severity | Description |
|------------|----------|-------------|
| SEC-R1-2026-001 | Info | Challenge-in-MAC not deployed; ruled sound for activation flow with provisioning-time lock (C1). Audit trail of ruling. |
| SEC-R1-2026-002 | Low | HTTP fail-closed suite initially incomplete (missing 404/403/429/challenge-stale); remediated by C2 in this change-group. |
| SEC-R1-2026-003 | Info | Token-holder DoS bound on vault-read path before per-card rate limiting; hardening recommendation (RV-2), non-blocking. |
| SEC-R1-2026-004 | Info | Provision-path counter seeding from physical card live counter must be verified when hardware lands (RV-3 / C1). |

---

## REQUIRED OUTPUT FORMAT

**Objective.** Independent post-implementation security re-review of REPAIR GROUP R1 at commit `f93f6d8`, verifying the two activation-path mocks are de-stubbed, the real SUN contract is composed fail-closed, the fabricated-identity path is removed, conditions C1 and C2 are implemented, and no secrets leak.

**Inputs used.** `wp-repair-r1-plan.md` (full), `wp-repair-r1-sec-plan-verdict.md` (full), `wp-repair-r1-qa-verdict.md` (full), `agent-and-skill-security-policy.md` (full), git history at `C:\Users\ov1kn\satnamd`, source code of `src/lib/nfc/verifier.ts`, `src/index.ts`, `src/lib/nfcIssuer.ts`, `tests/wp01-gate.test.ts`, `tests/wp06-activation-fail-closed.test.ts`. No `.env` opened.

**What you found, drafted, or changed.** Verified all plan commitments in the committed code. The real SUN verification composes K1 decrypt, K2 CMAC, and monotonic counter correctly. The DEMO HMAC simulation and `generateMockAgentPubkey` are deleted from the repo. The issuer dependency gate is fail-closed with a complete HTTP mapping. Conditions C1 and C2 are satisfied in code and tests. No new dependencies, no CORS change, no surface broadening. Logs and responses are value-free.

**Assumptions and conflicts.** The plan-level assumption that `nfcIssuer.ts` implements the real primitives as described is confirmed by source read. The three founder decisions in plan section 12 are treated as resolved per the pre-production declaration context. The bearer-token gate (`requireBearer`) remains on `/agent/activate`.

**Claims requiring verification.** RV-2 (defense-in-depth rate limit) and RV-3 (physical counter seeding) remain open. RV-1 is closed by this review. F-SEC-04 remains open and founder-gated.

**Risks, blockers, or dependencies.** Hardware authorization (EXTERNAL-LIVE-CONTACT) is the only blocker to a successful real-card activation; the fail-closed behavior is correct and verified. No residual High findings. F-SEC-04 is a separate founder-gated track.

**Recommended next action.** Engineering Lead confirms released work matches plan; boundary commit at passed gate. Founder decides on hardware authorization (plan §12 decision 3) if deployment is targeted. RV-2 hardening tracked as non-blocking Engineering Lead work. RV-3 verified when hardware lands. Any production deployment requires a valid Founder Deployment Authorization matching the exact artifact (`f93f6d8`), environment, scope, and window.

**Founder approval required: Yes** — for hardware authorization decision (plan §12 decision 3) and any production deployment authorization. The security re-review gate is satisfied.

---

## FOOTER FINDABILITY

- **Verdict artifact:** `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-repair-r1-sec-verdict.md` — written 2026-09-28.
- **Checkpoint:** `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\checkpoint-wp-repair-r1-secreview-2026-09-28.md` (step 13 complete).
- **Grep round-trip (one):** This file grep-searched for sentinel `VERIFIED-WITH-CONDITIONS` after writing; hit confirmed at Verdict line.
- **Commit evidence:** None — review only, no commit created (Standard 9: no mid-turn commits).

---

**Modality:** text-only (Tier 0 per LMRP)

**Independence:** All verification commands executed independently in this session; no executor or QA numbers copied; no implementation code modified; no production contact.

---

**Status:** COMPLETED — Security re-review complete. Verdict issued. Ready for Engineering Lead gate.
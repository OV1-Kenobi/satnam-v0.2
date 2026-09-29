---
type: review
date: 2026-09-28
project: satnam-v0.2
status: complete
tags: [satnam, security, plan-review, repair-group, r1, nfc, activation, sun, pre-production]
---

# Security Plan Review — REPAIR GROUP R1 (de-stub activation-path mocks)

Session: `wp-repair-r1-secreview-plan-2026-09-28`. Plan id: `28-plan-n424-mfa-lnbits-removal`. Tree: `C:\Users\ov1kn\satnamd` at HEAD `1eef762b601fd42b759d9f9088b0e9e09a0baf58`. This review is plan-level only: no code read beyond the referenced source descriptions in the plan and inventory, no edits, no commits, no push, no installs, no live contact, no test runs. `C:\Users\ov1kn\satnamd\.env` was never opened, and no secret, key, token, or credential value appears anywhere in this artifact.

## Verdict

**APPROVED-WITH-CONDITIONS.** The R1 plan correctly de-stubs the two activation-path mocks, composes the real NTAG424 SUN contract fail-closed, removes the fabricated-identity path entirely, gates activation behind real issuer state, and matches the pre-production declaration's honest-refusal posture. The three founder decisions in plan section 12 are correctly escalated and my recommendation matches the plan's: accept all three. Two conditions must be added before implementation (Conditions 1 and 2 below). The challenge-binding question is ruled SOUND for the activation flow — no residual High, no escalation — with a provisioning-time lock required (Condition 1). The verdict is issued on the plan as written; the Security re-review gate (AC-8) remains mandatory after QA.

## Conditions (must be added before implementation)

**Condition 1 — Lock the replay posture and counter seeding before any hardware provisioning.** My ruling on the flagged design note is that the deployed SUN contract (MAC over UID || counter, replay protection = server-enforced monotonic counter plus single-use challenge) is sound for the activation flow, and no challenge-binding extension is required before hardware integration. But this is a provisioning-time decision, not a firmware decision: the tag's communication mode and key setup are fixed when a physical tag is provisioned. The R1 plan must therefore record, in the implementation brief and in the provisioning work package that follows hardware authorization: (a) the accepted replay posture for activation is basic SUN with server-enforced counter monotonicity, and no protocol-mode change (challenge-in-MAC / AES EV2-style authenticated challenge-response) is required; (b) any future change to that posture is a provisioning-time decision that requires a new Security review before any tags are provisioned; (c) the vault counter state for a card MUST be seeded from the physical card's live counter at provision time, failing closed if the counter cannot be read — otherwise a card with a pre-used counter could present a stale-but-valid (p, c) pair that the server would accept once before monotonicity catches up. This condition is the binding record that the accepted posture is not silently changed or silently assumed when hardware lands.

**Condition 2 — Extend the HTTP fail-closed test suite to cover the full SUN-code mapping table.** The six behaviors in plan section 6C HTTP-assert 503 (issuer absent), 400 (missing/malformed pubkey, tagResponse rejected), 409 (replay), and 401 (cmac mismatch). The route's code mapping also includes 404 `card_not_provisioned`, 403 `card_revoked`, 429 per-card rate limit, and 400 stale/used challenge — and every branch of that mapping is security-relevant because a wrong code can leak card state or admit the wrong failure mode. Add HTTP-level assertions for: provisioned-but-unknown card → 404; revoked card → 403; per-card rate limit exceeded → 429 with `retryAfterMs`; and a consumed/expired challengeId → 400 `stale`. These are cheap additions to the same spawn harness and close the mapping table completely.

## Per-item assessment

**(a) Real SUN verification composed from nfcIssuer — CORRECT and FAIL-CLOSED.** The replacement design (plan 6A) composes the already-real primitives — `parseScanPayload` (K1 AES-128 ECB decrypt of p), `verifyScanMac` (K2 CMAC over the decrypted plain, first 8 bytes constant-time, genuine NTAG424 constants), `deriveCardId` — and adds vault-state checks before MAC acceptance: issuer key present and not revoked, card provisioned and configured, counter advanced monotonically. Every failure path returns a fixed reason and never simulates a card. The verifier no longer imports `createHmac`, no longer reads config, and holds no verifier key. The duck-typed vault surface keeps `src/lib/vault/**` untouched. The route consumes the challenge single-use before verification and maps every reason to a fail-closed HTTP code. The only gap I could not close at plan level is source-level confirmation that `nfcIssuer.ts` behaves exactly as the plan and inventory describe — that is a re-review item (RV-1), not a design flaw, and the allow-list correctly forbids modifying it.

**(b) Fabricated-identity removal — CORRECT, no fabricated identity can bind.** `generateMockAgentPubkey` is deleted from the repo, the `createHash` import goes with it, and the route requires a present, hex64 `agent_pubkey` (else 400 `invalid_agent_pubkey`). The plan states honestly that activation itself has no second identity source to compare against today, and that the 403 `CLIENT_IDENTITY_MISMATCH` binding already exists at sign time via `authorizeProxySigningRequest`. That is the correct, non-invented treatment: no fabricated key is ever bound to a signed capability at activation or at sign time. The session-grant event (kind 30079) will carry only the caller-supplied verified pubkey.

**(c) Issuer dependency gate — FAIL-CLOSED and consistent with pre-production.** Activation now requires `SATNAMD_ENABLE_ISSUER=true`, an initialized issuer key in the vault, and a provisioned card with counter state; absent any of these the route refuses with explicit codes (503 issuer-not-ready/not-initialized/revoked, 404 card-not-provisioned, 403 card-revoked, 409 stale-replay, 401 cmac-mismatch). This is exactly the declaration's posture: no issuer state, no activation, never a simulation. The residue note on `config.ts` (SATNAMD_NFC_VERIFIER_KEY required-but-unused after R1) is stated, not hidden, and is correctly routed to R3 — it is a stale config claim, not a mock on the auth path.

**(d) Honest-refusal posture — MATCHES the declared external-boundary rule.** Physical NTAG424 hardware is an external live-contact boundary not yet authorized (declaration item 3). The plan's decision 3 makes activation refuse with clear codes until hardware authorization, and both options offered to the founder are fail-closed with no simulation re-enabled. Correct.

**(e) No new dependency, no surface broadening — CONFIRMED.** The verifier reuses the pinned `@noble/ciphers` 2.1.1 already in `package.json`; no lockfile change, no install, no CI/CD change, no new route (issuer routes are untouched and independent). The activation path newly reads and advances vault state, but the vault module is unchanged and this is the same custody-protected surface the issuer routes already use. File allow-list is strict (4 paths) with justification; no scope creep.

**(f) Challenge-binding question — ruled SOUND for the activation flow; see the ruling section below.**

**(g) File allow-list and test design — SUFFICIENT with Condition 2.** The allow-list (verifier.ts, index.ts, wp01-gate.test.ts, new wp06-activation-fail-closed.test.ts) is minimal, justified, and leaves the real primitives and vault untouched. The unit rewrite plus six HTTP behaviors cover the critical paths: no-hardware refusal, missing/malformed pubkey rejection, accept-binds-supplied-pubkey, tagResponse rejection, replay, tamper. Condition 2 completes the mapping coverage. Log lines are value-free whitelist (8-char cardId prefix, fixed reasons), matching AC-8's no-secrets-in-logs requirement.

## Challenge-binding ruling

The deployed SUN contract MACs the decrypted PICCData (UID || counter) with K2; it does not bind the server challenge inside the MAC. Replay protection is the server-enforced monotonic counter (vault `advanceCounter` rejects stale counters) plus the single-use challenge consumption retained in the route. My ruling: this is SOUND for the activation flow, and no challenge-binding extension is required before hardware integration.

The reasoning, stated plainly. The SUN MAC is unforgeable without the diversified card keys, and because the MAC covers the counter as well as the UID, a captured (p, c) pair cannot be replayed with a different claimed counter. The server enforces monotonicity in the vault, so the same (p, c) can succeed at most once — a replayed pair under any challenge, old or new, fails `stale_replay` (test 5 asserts exactly this). The single-use challenge provides request-envelope freshness and binds the attempt to a fetched challenge; the PIN is a second factor and the bearer token gates the endpoint. The gap a challenge-in-MAC binding would close — protection against a rolled-back server counter state or a rolled-back tag counter — sits in the custody and physical domains, outside the activation protocol, and the vault is unchanged and custody-protected. There is no residual High, no escalation, and the plan's fail-closed default stands regardless.

The one mandatory consequence is timing: the tag's communication mode is fixed at provisioning, so the accepted posture must be locked before any tag is provisioned, and the vault counter must be seeded from the physical card at provision. That is Condition 1. If the founder later wants true challenge-response authentication (AES EV2-style), that is a provisioning-time decision for a future review — not a defect in R1.

## Assumptions

The plan and the inventory both describe `src/lib/nfc/nfcIssuer.ts` as already-real (AES-CMAC RFC 4493 derivation, K1 decrypt, K2 CMAC verify, monotonic counter, bounded rate limiter) and the plan imports it unchanged; this review accepts that contract at plan level and defers source-level confirmation to the re-review gate (RV-1). The three founder decisions in plan section 12 are treated as resolved per the pre-production declaration context supplied with this task — activation switches to real SUN fields p/c, the issuer gate applies, and activation refuses until physical hardware is authorized; no security objection is raised to any of the three, and they are consistent with the declaration. The bearer-token gate (`requireBearer`) is assumed to remain on `/agent/activate` as in the current route.

## Requires Verification

- RV-1 (re-review gate, AC-8): confirm at Security re-review that the composed verifier calls the real `nfcIssuer.ts` primitives as described (K1 decrypt, K2 CMAC over plain, monotonic advance) and that no simulation path remains reachable; the plan-level review could not read the module source.
- RV-2 (hardening, not blocking): confirm the challenge-creation surface and the activation vault-read path are bounded against token-holder denial-of-service — the per-card rate limiter applies only after identity derivation, so a bearer-token holder can spam garbage p/c into the vault-read path until then. Bounded to authenticated callers; recommend an IP/bearer rate limit before SUN verification as defense-in-depth, owner: Engineering Lead, non-blocking.
- RV-3 (provisioning, ties to Condition 1): confirm at hardware provisioning time that the provision path seeds the vault counter from the physical card's live counter and fails closed if unreadable; there is no hardware yet, so this is verified only when the external boundary is authorized.

## Findings for the ledger (session-scoped; ledger entry at founder-directed close-out)

- SEC-R1-2026-001 — Info. Challenge-in-MAC not deployed; ruled sound for the activation flow with a provisioning-time lock (Condition 1). No severity; recorded as the ruling's audit trail.
- SEC-R1-2026-002 — Low. HTTP fail-closed suite does not cover the full SUN-code mapping table (404/403/429/challenge-stale missing at HTTP level); remediation is Condition 2.
- SEC-R1-2026-003 — Info. Token-holder DoS bound on the vault-read path before per-card rate limiting; hardening recommendation, non-blocking (RV-2).
- SEC-R1-2026-004 — Info. Provision-path counter seeding must be verified when hardware lands (RV-3 / Condition 1).

## Required Output Format

**Objective.** Plan-level security review of REPAIR GROUP R1, judging items (a)-(g), ruling on the SUN challenge-binding question, and issuing a verdict that gates the plan's transition to implementation.

**Inputs used.** `pre-production-build-declaration.md` (full), `wp-stub-mock-inventory.md` (full, items 1-2 in focus), `context/security/agent-and-skill-security-policy.md` (full), `wp-repair-r1-plan.md` (full, 360 lines), plus the task-provided decision context. No source code was opened; no `.env` was opened.

**What you found, drafted, or changed.** The plan is a correct, fail-closed de-stub of the two activation-path mocks with honest escalation of the three founder decisions and a sound replay posture. Two conditions added (provisioning-time replay lock and counter seeding; complete HTTP mapping coverage). Verdict artifact written at the path below.

**Assumptions and conflicts.** See Assumptions above; no source conflicts found among the four documents.

**Claims requiring verification.** RV-1 through RV-3 above.

**Risks, blockers, or dependencies.** Blocked section of the plan remains blocked pending the three founder decisions (recommended: accept all three) and the two conditions. No security blocker beyond that; no residual High.

**Recommended next action.** Founder answers the three decisions in plan section 12 (accept all three per recommendation), adopts Conditions 1 and 2 into the implementation brief, then routes to Implementation Agent, then QA, then Security re-review (AC-8), then the boundary commit at the passed gate.

**Founder approval required: Yes** — for the three plan section 12 decisions (contract change, issuer gate, hardware-authorization consequence) and for Conditions 1 and 2.

## Footer findability

- File exists: `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-repair-r1-sec-plan-verdict.md` — written 2026-09-28.
- Grep round-trip (one): this file was grep-searched for the sentinel `APPROVED-WITH-CONDITIONS` after writing; hit confirmed at the Verdict line.
- Commit evidence: none — plan review only, no commit created (Standard 9: no mid-turn commits).
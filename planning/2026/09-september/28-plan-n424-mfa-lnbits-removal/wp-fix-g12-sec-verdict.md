---
type: review
date: 2026-09-28
project: satnam-v0.2
status: complete
tags: [satnam, sec-verdict, f-sec-01, f-sec-02, fail-closed, n424, wp-fix-g12-sec, security-review]
---

# Security Verdict — Independent Re-review of WP Fix Groups 1+2 (F-SEC-02, F-SEC-01)

- Session id: `wp-fix-secreview-2026-09-28`
- Plan id: `28-plan-n424-mfa-lnbits-removal` (WP-FIX-PLAN-2026-09-28, Groups 1 and 2)
- Checkpoint: `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\checkpoint-wp-fix-secreview-2026-09-28.md`
- Checkpoint line quoted per instruction: `- session id: wp-fix-secreview-2026-09-28`
- Role: Security Agent — independent gate. All evidence below was produced by this session's own read-only git queries, file reads, and greps on `C:\Users\ov1kn\satnamd`. No executor or QA number was copied; where this review's evidence corroborates theirs, it does so from independent runs.

## Verdict

**VERIFIED-WITH-CONDITIONS**

Both fix groups are verified on disk against their findings and the amended fix plan. The challenge response carries no verifier-key material and no demo field (F-SEC-02 closed); pay refuses `rail_not_configured` 503 before balance and before any payment attempt with no mock or deterministic-preimage branch anywhere in the pay path (F-SEC-01 closed); the real NFC verification path is not weakened by the demo-generator deletion; neither commit broadens the attack surface. The verdict carries non-gating conditions and one `[REQUIRES VERIFICATION]` item listed below.

## 1. Assessed scope

- Artifact: `C:\Users\ov1kn\satnamd` at HEAD `5ff48e3cbd963a242f87dabb866c7f8f8216a3e7`, working tree clean (`git status --porcelain` empty), chain `5ff48e3` → `b977e4c` → `6fcc14f` (preserve baseline).
- Commits reviewed: `b977e4c` (Group 1, F-SEC-02) and `5ff48e3` (Group 2, F-SEC-01).
- Surfaces covered: NFC challenge response, NFC verifier (including deletion of `scripts/mock-nfc-tap.ts`), payment broker pay path (fail-closed rail gate, balance, pay execution), pay route pass-through, dependency/lockfile state, CORS/route surface, untouched out-of-scope files.
- Surfaces not covered and why: Group 3 (F-SEC-03 fail-closed boot) is not implemented and was not in scope; `scripts/live-wp04-test.mjs` content was not read (F-SEC-13, out of scope per plan Section 8; tree existence and its two `_demo_mockTagResponse` references confirmed by grep only); `.env` never opened, printed, or copied (per instruction); no live server, no HTTP contact, no install, no push.

## 2. Threat model reference

Not required as a new artifact. This is a bounded verification of two already-assessed High findings against verbatim fix steps; the original assessment (`wp-satnamd-sec-assessment.md`) is the governing threat model, and the rail gate preserves the fail-closed posture described in plan Section 9. Residual-risk items (F-SEC-03/04, suspended success coverage) are stated in Section 6.

## 3. Tools used (all read-only, local)

- `git` (rev-parse, status, log, show, ls-tree, diff) — commit identity, file sets, full diffs, unchanged-surface proofs.
- `rg` — deletion greps (plan AC-1.4, AC-2.4), verifier-key usage sweep, round-trip findability grep.
- File reads (`Read`) — current on-disk state of `src/index.ts` (challenge route, pay route), `src/lib/nfc/verifier.ts` (full), `src/lib/paymentBroker.ts` (rail config, balance, pay, payWithPolicy gate regions), `src/lib/config.ts` (full).
- No scanner was run; none was required for these code-read/grep-based criteria. No secrets, PII, or sensitive values appear in this review.

## 4. Findings verification (each criterion from the task)

### (a) Commit chain and stated file sets — VERIFIED

- `git rev-parse HEAD` = `5ff48e3cbd963a242f87dabb866c7f8f8216a3e7`; `git status --porcelain` empty.
- `b977e4c` `--name-status`: exactly `D scripts/mock-nfc-tap.ts`, `M src/index.ts`, `M src/lib/nfc/verifier.ts`, `M tests/wp01-gate.test.ts` — 4 files, 6 insertions(+), 27 deletions(-). Matches the stated set including the deleted script (11 deletions = whole file).
- `5ff48e3` `--name-status`: exactly `M src/lib/paymentBroker.ts`, `M tests/wp04-payment-broker.test.ts` — 2 files, 41 insertions(+), 40 deletions(-). Matches the stated set.
- Tree at HEAD: `scripts/mock-nfc-tap.ts` absent; `scripts/live-wp04-test.mjs` and `scripts/mock-lnbits.ts` remain (both explicitly out of scope, plan Section 8).

### (b) Challenge response no verifier-key material; no other response path leaks — VERIFIED

- Current `/agent/nfc-challenge` response (index.ts 49-59) serializes exactly: `ok, challengeId, sessionId, challengeHex, expiresAt, expiresAtIso`. The `_demo_mockTagResponse` and `_demo_note` fields are deleted (diff removes lines 58-60 of the old file) and the generator import is removed (index.ts line 6 diff).
- `generateMockTagResponse` is deleted from `src/lib/nfc/verifier.ts`: the export (old lines 31-35) is gone; `Ntag424Verifier` exposes only `verifyNfcResponse`; the internal verification computation was rewritten inline (`createHmac` at verifier.ts 42-43), functionally identical to the deleted helper.
- Verifier-key usage sweep (`rg -n "VERIFIER_KEY|verifierKey" src`): the only references are `config.ts` lines 20 and 30 (env definition and its warn message) and `verifier.ts` lines 12-13 (comments), 21, 24 (internal `getVerifierKeyHex` and its warn). No route handler, no response builder, no test, and no other module reads or serializes the key. `getVerifierKeyHex` is called only inside `verifyNfcResponse` (verifier.ts line 42).
- The ephemeral per-boot key fallback (verifier.ts 18-27) remains — that is the pre-Group-3 F-SEC-03 surface, expected sequenced state; it is an internal verification key, never serialized to any response, and does not affect this finding.

### (c) Pay refuses rail_not_configured 503 before balance and before any payment attempt; no mock/deterministic-preimage branch — VERIFIED

- `isRailConfigured()` (paymentBroker.ts 133-135) returns `false` — hardcoded, the single flip point for the future CLINK wiring group.
- Rail gate placement inside `payWithPolicy` (lines 384-387, marked "6.5"): after capability check, provider allowlist, BOLT11 parse, invoice expiry, amount/cap/mandate ceiling, and idempotency; immediately before balance check "7" (line 389) and pay call "8". It returns `{ ok: false, reason: "rail_not_configured", details: ..., statusCode: 503 }`.
- Balance path: the `Number.MAX_SAFE_INTEGER` bypass is gone (line 139 now returns `no_rail_configured`), and the dead `MAX_SAFE_INTEGER` guard is removed from the balance check (line 391).
- Pay execution: the `isMock` branch (old lines 155-163) is deleted; the deterministic preimage fallback (old lines 197-200) is replaced by `return { ok: false, reason: "lnbits_preimage_missing" }` (line 196-198). `createHash` remains imported at line 2 but its only call sites are the test-only BOLT11 generator (`generateTestBolt11`, line 455) — no `createHash` call exists in the real pay path.
- Plan AC-2.4 grep exact (`rg -n "LNBITS_MOCK|Number.MAX_SAFE_INTEGER|deterministic preimage|isMock" src`): 0 matches (exit 1).
- Route pass-through: `/agent/pay` (index.ts 363-366) maps any `payWithPolicy` failure via `statusCode ?? 403`, so the broker's 503 reaches the HTTP response unchanged. Code-read proven; not live-HTTP-tested (see `[REQUIRES VERIFICATION]`).
- On-disk wp04 tests confirm the three `rail_not_configured` tests (lines 129, 150, 164) and the unchanged policy tests (approval_required 401, unauthorized 403, over_budget 403, invoice_expired 400, expired 401, invalid_bolt11 400, invalid provider 400).

### (d) Demo generator deletion did not weaken real NFC verification — VERIFIED

- `verifyNfcResponse` (verifier.ts 31-56) retains: format fail-closed checks (`invalid_challenge_format`, `static_attestation_rejected` for `"true"`/`"isNfcAuthenticated=true"`, `invalid_tag_response_format`), inline HMAC-SHA256 computation, length check, and the constant-time compare loop (`diff |= a[i] ^ b[i]`; `hmac_mismatch` on nonzero) — the same security properties as before.
- The test (`tests/wp01-gate.test.ts` line 54) was rewritten to compute the expected HMAC inline with the unchanged test-only `TEST_KEY`; NFC verifier coverage is preserved (QA's independent run: wp01 11/11).

### (e) No new dependency, no new route, no CORS change, no broadened surface — VERIFIED

- `git diff 6fcc14f..5ff48e3 -- package.json package-lock.json` is empty — no dependency change, no lockfile change.
- Combined `--stat` for both commits: exactly the 6 stated files; `src/index.ts` diff contains only the import-line change and the deletion of the two response fields — no `app.get`/`app.post` added or removed, no middleware change.
- CORS unchanged: `app.use(cors())` at index.ts line 17 is untouched (the diff hunk shows only surrounding context). F-SEC-05 remains as assessed, not broadened.
- `git diff 6fcc14f..5ff48e3` on `src/lib/config.ts`, `src/lib/registrar.ts`, `src/lib/botMother.ts`, `scripts/mock-lnbits.ts`, `scripts/live-wp04-test.mjs`: empty — no scope creep into Group 3 or out-of-scope files. `config.ts` is confirmed still the pre-Group-3 warn-and-continue version (34 lines), the expected sequenced state.
- `scripts/live-wp04-test.mjs` lines 69 and 74 still reference `_demo_mockTagResponse` (grep-confirmed): the known F-SEC-13 broken consumer, never compiled by tsc and never run by vitest, explicitly routed to the CLINK/deployment-artifacts group (plan Section 8, assessment staging condition). Blocks no gate; must be reviewed/fixed/retired before staging.

## 5. Verdict conditions (non-gating)

1. Stale comment at `src/lib/paymentBroker.ts` line 177 ("If preimage present, use it; else derive deterministic mock") — comment-only; the functional path returns `lnbits_preimage_missing` (lines 196-198) and the AC-2.4 grep is zero. Recommend the CLINK/deployment-artifacts group remove the comment; it does not affect this verdict.
2. `scripts/live-wp04-test.mjs` (F-SEC-13, Low) remains a broken consumer of the deleted `_demo_mockTagResponse`; it must be reviewed/fixed/retired before staging per the assessment's staging condition and plan Section 8.
3. The degraded-proceed balance-fetch path (`paymentBroker.ts` lines 394-397) is unreachable while no rail is configured because the rail gate refuses first; it dies with the LNbits removal in the CLINK group (plan Section 8). Not hardened here by design ("LNbits is being removed, not hardened").
4. Group 3 (F-SEC-03 fail-closed boot) remains to be executed per plan Section 6 sequencing; `config.ts` and the ephemeral fallbacks are the expected pre-Group-3 state. This verdict covers Groups 1 and 2 only.

## 6. What remains open (residual risk)

- **F-SEC-03** (High) — not yet implemented; sequenced next. No change to the ephemeral-key warn-and-continue boot behavior in this dispatch.
- **F-SEC-04** (High) — live `.env` ceremony, backup, rotation — founder-gated, untouched, no `.env` access.
- **Payment-success coverage suspended** — `already_paid` dedup and real-preimage success paths cannot be behaviorally exercised until a rail exists; code paths remain, tests resume in the CLINK wiring group. Test-coverage gap, not a fail-open.
- Other assessment findings (F-SEC-05 through F-SEC-15) — untouched, unchanged by these commits.

## 7. `[REQUIRES VERIFICATION]` items

- HTTP-level 503 pass-through of the pay route: guaranteed by the unchanged route mapping (code-read at index.ts 363-366) and unit-proven at the broker level, but not proven by a live HTTP pay-route call. A route-level test could be added in the CLINK wiring group.
- `scripts/live-wp04-test.mjs` disposition (F-SEC-13) — routed to CLINK/deployment-artifacts group.

## 8. Capability manifest status

N/A — no third-party skill, plugin, MCP server, hook, or agent configuration was activated, changed, or reviewed in this dispatch.

## 9. Remediation requirements and owners

None new. Conditions 1-3 above are routed to the CLINK/deployment-artifacts group (comment cleanup, live-wp04-test.mjs disposition, degraded-proceed path retirement). Group 3 implementation is the next sequential step per plan Section 6, followed by the founder gate on deploy/CLINK items.

## 10. Release verdict

At the local gate level for Groups 1 and 2: **VERIFIED-WITH-CONDITIONS** — no open validated finding above Low introduced or left by these two commits within their scope; F-SEC-01 and F-SEC-02 are closed by deterministic evidence. This verdict is a gate for the fix loop, not a deployment authorization. Deployment, push, live contact, and CLINK wiring remain founder-gated (plan Sections 8 and 9; assessment Section 12).

## 11. Work state

Groups 1 and 2 may advance per plan sequencing (next: Group 3 dispatch → founder gate on deploy/CLINK). Work state recommendation: `Ready for Review` holds for the remaining loop steps; Security Agent does not move work into `Deploying`.

## 12. Risk-acceptance items

None presented. No finding in scope requires founder risk acceptance; F-SEC-03 and F-SEC-04 remain open Highs tracked in the assessment ledger and are not accepted here.

## 13. Commit evidence

No commit was created by this Security review. No git writes, no push, no branch operations, no installs, no live contact. This session's only writes are the checkpoint file and this verdict in the planning folder. Deletion disposition: N/A (no deletions performed). Preserve artifact: N/A (no edits; preserve baseline `6fcc14f` and both boundary commits verified intact).

## 14. Modality

Text-only, Tier 0. No image, screenshot, chart, diagram, or video source was used. No vision model was invoked.

## 15. Findability footer

- File existence: this verdict exists at `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-fix-g12-sec-verdict.md` (confirmed by successful write). Checkpoint exists at `...\28-plan-n424-mfa-lnbits-removal\checkpoint-wp-fix-secreview-2026-09-28.md` (FIRST WRITE of the session, before any command; session id `wp-fix-secreview-2026-09-28`, plan id `28-plan-n424-mfa-lnbits-removal`, childPids `[]` — no processes spawned).
- One grep round-trip over `C:\Users\ov1kn\satnamd\src` and `tests`: `rg -n "rail_not_configured|isRailConfigured" src tests` → RC=0, 9 matches: `src\lib\paymentBroker.ts` lines 133, 385, 386 (helper + gate) and `tests\wp04-payment-broker.test.ts` lines 129, 136, 145, 150, 160, 161, 164, 171 (three rail_not_configured tests). Deletion greps (plan AC-1.4, AC-2.4) return zero on the removed surfaces (recorded in Section 4).

## Required output fields (AGENTS.md)

**Objective:** Independent Security-Agent re-review of fix-plan Groups 1 and 2 outputs at commits b977e4c and 5ff48e3 in C:\Users\ov1kn\satnamd, with own on-disk verification and no copied executor/QA numbers.

**Inputs used:** Amended fix plan `wp-fix-plan-2026-09-28.md` (full, 825 lines), QA verdict `wp-fix-g12-qa-verdict.md` (full, 139 lines, context only), security assessment `wp-satnamd-sec-assessment.md` lines 83/85 (F-SEC-01/F-SEC-02), read-only git queries, file reads of current on-disk state, rg greps. `.env` never opened.

**What you found, drafted, or changed:** Verified commit chain and exact file sets; verified the challenge response carries exactly the six allowed fields with no demo field and no verifier-key material on any response path; verified the rail gate refuses `rail_not_configured` 503 before balance and before any payment attempt with zero mock/deterministic-preimage remnants in src; verified the constant-time compare and fail-closed NFC verification are intact; verified no dependency, route, CORS, or surface change across both commits. Wrote checkpoint and verdict files only.

**Assumptions and conflicts:** No plan-vs-reality conflict arose. Assumed the sequenced pre-Group-3 state (config.ts warn-and-continue, ephemeral fallbacks present) is correct and unchanged, confirmed by empty diff. Assumed plan Section 8 out-of-scope items remain untouched, confirmed.

**Claims requiring verification:** Listed in Section 7 (HTTP-level 503 pass-through; live-wp04-test.mjs disposition).

**Risks, blockers, or dependencies:** None blocking. Group 3 next per plan sequencing; deploy/CLINK founder-gated.

**Recommended next action:** Proceed to Implementation Group 3 (F-SEC-03 fail-closed boot) per plan Section 6, then founder gate for deploy/CLINK items.

**Founder approval required:** No for this security review evidence; Yes for any deploy, push, live contact, or CLINK wiring.
# Checkpoint — wp-fix-secreview-2026-09-28

- session id: wp-fix-secreview-2026-09-28
- plan id: 28-plan-n424-mfa-lnbits-removal
- role: Security-Agent (independent re-review)
- modality: text-only (Tier 0)
- scope: C:\Users\ov1kn\satnamd commits b977e4c and 5ff48e3 (Groups 1 and 2 of amended fix plan)
- constraints: no edits, no commits, no push, no installs, no live contact; do not open .env

## Ordered steps

1. Write checkpoint (this file) — DONE
2. Read amended fix plan wp-fix-plan-2026-09-28.md (Groups 1 and 2) — DONE (825 lines, full read)
3. Read QA verdict wp-fix-g12-qa-verdict.md (context only) — DONE (139 lines, full read)
4. Read original findings F-SEC-01 (line 83) and F-SEC-02 (line 85) in wp-satnamd-sec-assessment.md — DONE (lines 83, 85 confirmed; F-SEC-01 High mock fail-open pay; F-SEC-02 High demo mock tag response discloses NFC factor material)
5. Verify (a) commit chain: HEAD=5ff48e3; b977e4c = 4 files +6/−27 incl. deleted scripts/mock-nfc-tap.ts; 5ff48e3 = 2 files +41/−40 — DONE. HEAD=5ff48e3cbd963a242f87dabb866c7f8f8216a3e7, clean tree, chain 5ff48e3→b977e4c→6fcc14f. b977e4c name-status: D scripts/mock-nfc-tap.ts, M src/index.ts, M src/lib/nfc/verifier.ts, M tests/wp01-gate.test.ts (4 files, +6/−27). 5ff48e3: M src/lib/paymentBroker.ts, M tests/wp04-payment-broker.test.ts (2 files, +41/−40). Tree: mock-nfc-tap.ts absent; live-wp04-test.mjs + mock-lnbits.ts remain (out of scope).
6. Verify (b) challenge response no verifier-key material / no demo field; grep verifier-key usage across src responses for other leak paths — DONE. /agent/nfc-challenge (index.ts 49-59) returns exactly ok,challengeId,sessionId,challengeHex,expiresAt,expiresAtIso. generateMockTagResponse deleted from verifier.ts (no export, no Ntag424Verifier member, import cleaned). rg VERIFIER_KEY|verifierKey src: only config.ts (definition + warn) and verifier.ts (comments + internal getVerifierKeyHex). No response path references or serializes the key.
7. Verify (c) pay refuses rail_not_configured 503 before balance and before any payment attempt; no deterministic-preimage or mock branch in pay path — DONE. Rail gate 6.5 at paymentBroker.ts 384-387 after policy+idempotency, before balance (7, 389) and pay (8). isRailConfigured() hardcoded false (133-135). Mock branch deleted, balance bypass -> no_rail_configured, deterministic fallback -> lnbits_preimage_missing, MAX_SAFE_INTEGER guard removed. AC-2.4 grep exact = 0 matches in src. Route passes statusCode (index.ts 364-366).
8. Verify (d) demo generator deletion did not weaken real NFC verification — DONE. verifyNfcResponse intact: inline HMAC-SHA256 (42-43), constant-time compare (44-53), fail-closed on malformed input (invalid_challenge_format, static_attestation_rejected, invalid_tag_response_format, length_mismatch). Test rewritten inline with TEST_KEY (wp01 line 54).
9. Verify (e) diff review: no new dependency, no new route, no CORS change, no broadened surface — DONE. Both commits touch exactly 6 stated files. package.json/package-lock diff empty. index.ts diff = import line + removed response fields only (no route/CORS change; app.use(cors()) line 17 untouched). config.ts, registrar.ts, botMother.ts, mock-lnbits.ts, live-wp04-test.mjs diff empty. Tree: mock-nfc-tap.ts absent; live-wp04-test.mjs + mock-lnbits.ts remain (out of scope). Round-trip grep: rail_not_configured/isRailConfigured -> 9 matches in paymentBroker.ts + wp04 tests; wp04 on-disk test names confirm the three rail_not_configured tests + unchanged policy tests.
10. Write verdict file wp-fix-g12-sec-verdict.md with verdict/conditions/evidence/open items — DONE. Verdict: VERIFIED-WITH-CONDITIONS. Written at C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-fix-g12-sec-verdict.md.
11. Return COMPLETED with evidence or INCOMPLETE-AT-STEP-N — DONE. COMPLETED returned with evidence (Section 4 of verdict).

## childPids

[]

## Updates

- 2026-09-28: checkpoint created before any command per instruction.
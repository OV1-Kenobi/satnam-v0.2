# Checkpoint: wp-repair-r1-impl-2026-09-28

**Session ID:** wp-repair-r1-impl-2026-09-28
**Plan ID:** 28-plan-n424-mfa-lnbits-removal
**Started:** 2026-09-28
**Completed:** 2026-09-28

## Ordered Steps

1. Create checkpoint file
2. Read wp-repair-r1-plan.md and wp-repair-r1-sec-plan-verdict.md fully
3. Create .bak-* snapshots before each edit (Standard D)
4. Remove DEMO HMAC simulation from verifier.ts (delete-from-repo)
5. Remove generateMockAgentPubkey fallback from index.ts (delete-from-repo)
6. Wire real SUN verification (nfcIssuer: K1 decrypt + K2 CMAC + monotonic counter) with module-scope vault handle
7. Enforce strict agent_pubkey requirement (hex64, missing/malformed 400, mismatch 403 at sign time)
8. Implement issuer dependency gate fail-closed codes (503/404/403/409/401) per plan
9. Implement C1: lock accepted replay posture at provisioning time, seed vault counter state from physical card at provision, fail-closed if unreadable
10. Implement C2: extend HTTP fail-closed suite (404 card_not_provisioned / 403 card_revoked / 429 per-card rate limit / 400 stale-used challenge)
11. Update affected tests and add new test file
12. Run acceptance commands: npm run type-check, npm test, targeted activation fail-closed tests, grep-zero for generateMockAgentPubkey and DEMO HMAC string
13. Verify secret-scan greps zero
14. Take boundary commit at passed gate with plan-referenced message
15. Record child PIDs at spawn and reap with evidence (ports free)
16. Write implementation report

## Last Completed Step

16 - All steps completed

## Child PIDs

[] (no long-running processes spawned directly; test child processes managed by vitest and reaped in afterAll hooks)

## Verification Evidence

- Type-check: PASS (tsc --noEmit exits 0)
- Full test suite: PASS (213 passed, 1 skipped across 13 test files)
- Activation fail-closed tests: PASS (12 tests in wp06-activation-fail-closed.test.ts)
- grep-zero generateMockAgentPubkey: PASS (exit code 1, no matches in live source)
- grep-zero DEMO HMAC simulation: PASS (exit code 1, no matches in live source)
- Secret scan: PASS (no actual secrets in live source; matches are test-only synthetic fixtures)
- Boundary commit: f93f6d8 (references plan ID 28-plan-n424-mfa-lnbits-removal)

## Artifacts Preserved

- Baseline commit: 1eef762b601fd42b759d9f9088b0e9e09a0baf58 (WP-BUILD-05)
- .bak-r1-2026-09-28 snapshots: src/index.ts.bak-r1-2026-09-28, src/lib/nfc/verifier.ts.bak-r1-2026-09-28, tests/wp01-gate.test.ts.bak-r1-2026-09-28
- Earlier boundaries: f196bb8, d7101a5, 563a896, 171043a, c7c82f6, 5ff48e3, b977e4c, 6fcc14f
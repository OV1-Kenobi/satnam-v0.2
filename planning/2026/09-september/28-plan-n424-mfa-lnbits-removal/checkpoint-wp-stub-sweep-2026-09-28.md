# Checkpoint — wp-stub-sweep-2026-09-28

- Session id: wp-stub-sweep-2026-09-28
- Plan id: 28-plan-n424-mfa-lnbits-removal
- Started: 2026-09-28
- Mode: READ-ONLY inventory sweep. No edits, no commits, no push, no installs, no live contact. Never open C:\Users\ov1kn\satnamd\.env.
- childPids: []

## Ordered Steps

1. Write checkpoint file (this file) — FIRST WRITE
2. Read pre-production-build-declaration.md in full
3. Read dry-run-correction-addendum.md in full
4. Read WP-BUILD-01..05 implementation reports and security verdicts (what is already real vs what remains seam)
5. Read src/lib/botMother.ts (birthAgentDryRun synthetic noffer/ndebit/nmanage, hashcashPow stub, zero-key enroll)
6. Read src/lib/paymentBroker.ts (rail refusal path — CLINK rail wired or pay still refusing?)
7. Sweep src/lib/clink/* if present (dry client)
8. Sweep src/lib/ldk/* (MockLdkAdapter)
9. Sweep scripts/* (mock-lnbits.ts, mock-nfc-tap.ts, live-wp04-test.mjs)
10. Sweep src/lib/nfc/* (verifyScanStub remnants, demo helpers)
11. Read tests setup, package.json, index.ts route list
12. Grep for synthetic string producers (lnbc1dry, noffer1dry, '0'.repeat(64)) with file:line
13. Write wp-stub-mock-inventory.md artifact with disposition table-equivalent
14. Final report COMPLETED (with evidence) or INCOMPLETE-AT-STEP-N (with checkpoint path)

## Last Completed Step

5-10 — Core sweep reads done: botMother.ts (610L: hashcashPow/powStub stubs L254-269; dry-labeled noffer/ndebit/nmanage seams L60-64,563-567,602-606; dryMirrorDirectory L330), paymentBroker.ts (461L: isRailConfigured()=false L133-135 fail-closed 503 L384-387; LNbits client dead code L122-203; TEST_PRIVKEY L447 + generateTestBolt11 L448-460; stale mock comments L149,177,396), nfc/verifier.ts (60L: DEMO HMAC-SHA256 simulation WIRED via /agent/activate index.ts:95 — demo sim on product path), nfc/challenge.ts (real), index.ts (654L: 13 pre-existing + 5 issuer + 1 birth = 19 routes; generateMockAgentPubkey L107/389-396 mock fallback on activate; line 214 "full for demo"; line 198 comment "NIP-46 connect stub"), scripts/mock-lnbits.ts (69L full mock LNbits server), scripts/live-wp04-test.mjs (182L references deleted _demo_mockTagResponse L69 + mock lnbits L161), scripts/hash-pin.ts (real utility), package.json (description says "TypeScript demo"), tests/setup-env.ts (synthetic labeled test secrets). Next: grep sweep for synthetic producers + remaining lib reads (bunker, registrar, strfry, nfcIssuer, capability, mandate, pinVerifier, .env.example, README, bin, dist).
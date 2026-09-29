# Checkpoint — WP-BUILD-01 Plan (real AES-CMAC replacing SHA-256 stub)

- session id: wp-build01-plan-2026-09-28
- plan id: 28-plan-n424-mfa-lnbits-removal
- childPids: []
- Created: 2026-09-28

## Ordered Steps

1. Write checkpoint file (this file) — FIRST WRITE.
2. Read build plan `wp-satnamd-build-plan.md` (WP-BUILD-01 section).
3. Read dry-run correction addendum `dry-run-correction-addendum.md`.
4. Read `C:\Users\ov1kn\satnamd\src\lib\nfcIssuer.ts` (SHA-256 stub lines 12-16).
5. Check existence of `C:\Users\ov1kn\satnamd\src\lib\nfc\cmac.ts`.
6. Read `C:\Users\ov1kn\satnamd\package.json` (dependencies block) and `tsconfig.json`.
7. Confirm @noble/ciphers 2.1.1 install evidence (node_modules package.json version + package-lock.json entry).
8. Verify AES-CMAC import path and API in @noble/ciphers 2.1.1 (exports/README read-only).
9. Write `wp-build01-plan.md` (verbatim change-group plan).
10. Final report (COMPLETED or INCOMPLETE-AT-STEP-N).

## Last Completed Step

Step 10 — grep round-trip completed: marker WP-BUILD-01-CHANGE-GROUP-2026-09-28 found in wp-build01-plan.md at lines 11 and 364, matching the footer claim. All steps complete.
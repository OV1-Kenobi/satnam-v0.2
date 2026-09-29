# Checkpoint — WP-BUILD-04 QA (birth wiring)

- session id: wp-build04-qa-2026-09-28
- plan id: 28-plan-n424-mfa-lnbits-removal
- artifact under test: commit f196bb89f4d0c61c702a913ea4c3bc9eea1808dc in C:\Users\ov1kn\satnamd (expected parent d7101a5)
- executor: Test-QA-Agent (independent verification; own commands, own evidence)
- childPids: []

## Ordered steps

1. Read amended plan wp-build04-plan.md and resume report wp-build04-resume-report.md (context only)
2. Verify commit identity: f196bb8 exists, parent d7101a5, exactly four allow-listed paths, clean tracked tree
3. Run tsc --noEmit via ./node_modules/.bin/tsc.cmd, capture raw exit
4. Run full vitest suite, capture raw summary (expect 11 files, 186 passed / 1 skipped)
5. Run targeted vitest filters (delegation_invalid, invalid_signature, dry-run-writes-nothing, never-returns-nsec, flag default off, replay, rate 429, valid NIP-98) with raw exits
6. Code-read birth route: default-off gate + requireBearer; NIP-98 from x-nostr-auth; payload tag hashes token-free body (register-identity parity); kind 27235/signature/created_at window/u/method/payload tag verification; fail-closed delegation rejection; replay dedupe TTL; 10/hr per-mother 429; label sanitize; dryRun=1 synthetic dry-labeled values with zero vault mutation and zero directory writes; response never contains raw nsec (agentNsecRef only); mirror deferred with receipt, no supabase/insert call
7. Verify no new dependency (package diffs empty) and no surface beyond the one mount
8. Verify no .env content in outputs and secret-scan greps clean
9. Write verdict file wp-build04-qa-verdict.md
10. Final report with checkpoint quote

last completed step: 9 (verdict file written wp-build04-qa-verdict.md — verdict PASS, all 20 criteria pass on identified artifact f196bb8, conditions + Requires Verification recorded, routing Security Review per plan §11; findability grep round-trip for marker WP-BUILD-04-QA-VERDICT-2026-09-28 returned 2 matches in the verdict file)

Next: step 10 final report with this checkpoint quote.
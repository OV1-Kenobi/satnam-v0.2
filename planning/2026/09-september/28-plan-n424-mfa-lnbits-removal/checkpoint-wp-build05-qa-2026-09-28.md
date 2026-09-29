# Checkpoint — WP-BUILD-05 QA (birth-to-register-identity convergence)

- session id: wp-build05-qa-2026-09-28
- plan id: 28-plan-n424-mfa-lnbits-removal
- artifact under test: commit 1eef762b601fd42b759d9f9088b0e9e09a0baf58 in C:\Users\ov1kn\satnamd
- childPids: []
- created: 2026-09-28

## Ordered steps

1. [x] Write checkpoint file (this file)
2. [x] Read wp-build05-plan.md fully (399 lines incl. AMENDMENT-BUILD05-CONDITIONS footer; acceptance criteria Section 11, exit gate Section 5/11, decision items Section 20)
3. [x] Read wp-build05-impl-report.md (214 lines, context only) + wp-build05-sec-plan-verdict.md (folded conditions 1-2 context)
4. [x] Verify commit 1eef762 exists (cat-file type=commit), parent f196bb89f4d0c61c702a913ea4c3bc9eea1808dc, changed paths exactly src/lib/botMother.ts src/lib/config.ts tests/wp06-birth-convergence.test.ts tests/wp06-birth-mount.test.ts, tracked tree clean (porcelain empty), branch main
5. [x] Run tsc --noEmit via ./node_modules/.bin/tsc.cmd — raw exit 0, output 0 bytes (evidence wp-build05-qa-tsc.txt)
6. [x] Run full vitest suite — raw exit 0, 12 files, 196 passed / 1 skipped (197), 0 failures; skip = pre-existing win32 mode-bit in wp06-vault-custody (evidence wp-build05-qa-full-vitest.txt)
7. [x] Run targeted filters — mirror-success / duplicate-outcome / dry-writes-nothing / rate-limit / replay / domain-scoping: each exit 0, 1 passed (evidence wp-build05-qa-target-*.txt)
8. [x] Code-read botMother.ts (610 lines): preserved register-identity semantics — username 3-64+regex+reserved, my/our/agent + configured root whitelist, per-pubkey 10/hr, replay fail-closed no-retry; NIP-98 call shape (Authorization header, payload hash over exact token-free body); response mapping incl. non-replay-401 rejected row; dry seam zero-write zero-network with dry_ prefixes; mirror domain agent.<root> with honest seam split (BirthResult.nip05 stays shockwallet.app)
9. [x] Code-read buildRegisterCall/httpRegisterTransport — AMENDMENT-BUILD04-NIP98 parity confirmed
10. [x] Code-read response-to-outcome mapping — incl. amended non-replay-401 rejected row (zero retries, lines 405-414)
11. [x] Code-read dry mode — dryRegisterTransport in-memory only, injected before HTTP transport (line 498-499), dry_ prefixes
12. [x] Code-read mirror domain agent.<root> (lines 557, 596) + seam split (lines 566, 605)
13. [x] Grep no-direct-write: literal pattern = 15 Buffer.from byte-helper hits only; refined pattern exit 1 zero
14. [x] Grep stub-gone: zero in live source (exit 1); present only in .bak-wp-build05 preserve snapshot (documented disposition)
15. [x] Config additions read: requireValidRegisterIdentityUrl (https-only/no-query/no-fragment fatal), parseRootDomainList, requireWhitelistedRootDomain; independent boot-capture rerun exits 1,1,1,1,0,0
16. [x] Package diffs empty (git diff f196bb8..HEAD -- package.json package-lock.json = empty); commit stat 4 files +848/-32
17. [x] Secret-scan greps clean: diff zero; QA output files zero; no .env literal in outputs; .env never opened (boot captures ran from temp cwd; setup-env synthetic ??= values)
18. [x] Write verdict file wp-build05-qa-verdict.md — verdict PASS, evidence + conditions + Requires Verification + findability footer recorded
19. [x] Final report quotes last-completed-step line

## Last completed step

(last completed step: 19 — COMPLETED: verdict PASS written to wp-build05-qa-verdict.md, all gates verified independently at 1eef762, evidence captured; no commit, no push, no edits, no installs, no live contact; .env never opened)
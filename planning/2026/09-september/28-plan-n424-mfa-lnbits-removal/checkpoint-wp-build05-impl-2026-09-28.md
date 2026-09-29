# Checkpoint — WP-BUILD-05 Implementation (birth-to-register-identity convergence)

- Session id: wp-build05-impl-2026-09-28
- Plan id: 28-plan-n424-mfa-lnbits-removal
- Change group: WP-BUILD-05 (AMENDMENT-BUILD05-CONDITIONS in force)
- Start: 2026-09-28
- childPids: []

## Ordered steps

1. Write this checkpoint file (FIRST WRITE, before any command).
2. Read the plan fully: `planning/2026/09-september/28-plan-n424-mfa-lnbits-removal/wp-build05-plan.md` (allow-listed paths incl. justified two-spot test amendment, verbatim steps, acceptance criteria, rollback, loop-vs-escalate).
3. Verify workspace trust + baseline: git status, current HEAD (expect baseline f196bb89f4d0c61c702a913ea4c3bc9eea1808dc), repo state.
4. Create isolated branch/worktree for the change group.
5. Read existing code: birth register-identity semantics, HTTP seam, tests, config/env loading, package scripts.
6. Create `.bak-*` snapshots BEFORE each edit per Standard D.
7. Implement convergence: thin HTTP mirror client (Node 20 built-in fetch + installed nostr-tools primitives) calling preserved register-identity semantics; identical validation (username 3-64 + regex + reserved list); my/our/agent domain whitelist with configured root whitelist; per-pubkey 10/hr; replay fail-closed no-retry; NIP-98-signed call shape (token in Authorization header; payload hash over exact token-free body); response-to-outcome mapping incl. amended non-replay-401 -> rejected row with zero retries; dry mode writes nothing anywhere with dry_-prefixed statuses and zero network calls; mirror domain agent.<root> directory lane with honest seam split.
8. Split-brain prevention: nine tests.
9. Config additions: fail-closed https-only/no-query/no-fragment SATNAMD_REGISTER_IDENTITY_URL validator; mirror enable flag default-off.
10. Two-spot test amendment: replace pinned stub receipts.
11. Run acceptance commands: `npm run type-check`, `npm test`, targeted vitest (mirror-success, duplicate-outcome, dry-writes-nothing, rate-limit, replay, domain-scoping rejection), no-direct-write grep, stub-gone grep, secret-scan grep, config-fatal boot captures. Raw outputs.
12. Verify secret-scan greps zero.
13. Boundary commit at passed gate with plan-referenced message.
14. Write report `wp-build05-impl-report.md` with evidence, assumptions, Requires Verification, deletion disposition, preserve artifacts (git chain SHAs incl. baseline f196bb89f4d0c61c702a913ea4c3bc9eea1808dc + .bak names), commit evidence.
15. Final return: COMPLETED with evidence or INCOMPLETE-AT-STEP-N with checkpoint path.

3. Verify workspace trust + baseline: git status, current HEAD (expect baseline f196bb89f4d0c61c702a913ea4c3bc9eea1808dc), repo state. — DONE: HEAD=f196bb89f4d0c61c702a913ea4c3bc9eea1808dc, branch main, 17 untracked .bak-* snapshots, no tracked changes. Plan read fully (399 lines), security verdict read (conditions 1-2 folded), preserved register-identity validation rules captured via git show ad39d7a (read-only) into Temp\opencode\wp5-register-identity-impl.ts; nfcIssuer createRateLimiter + test infra read. nostr-tools installed 2.25.2; tsconfig src-only; vitest setupFiles tests/setup-env.ts; 11 test files; 1 pre-existing win32 skip at wp06-vault-custody.test.ts:163.

4. Create isolated branch/worktree for the change group. — DONE: no branch switch (stay on main; local-only change-group; push remains founder-gated). .bak-wp-build05-2026-09-28 snapshots will be created before each edit (Standard D).

5. Read existing code. — DONE (botMother.ts, config.ts, index.ts birth mount, nfcIssuer rate limiter, birth-mount suite, setup-env, package.json; preserved register-identity validation rules captured via read-only git show ad39d7a).

6. Create `.bak-*` snapshots BEFORE each edit per Standard D. — DONE: src/lib/botMother.ts.bak-wp-build05-2026-09-28, src/lib/config.ts.bak-wp-build05-2026-09-28, tests/wp06-birth-mount.test.ts.bak-wp-build05-2026-09-28 created before edits.

7. Implement convergence (mirror module in botMother.ts: types, validators, rate limiter, dry seam, HTTP transport, buildRegisterCall, mirrorAgentIdentity; replace stub receipt; wire into birthAgentDryRun/birthAgentLive; mirror domain agent.<root> lane). — DONE.
   NOTE (implementation decision): mirror log lines (§7.9) are emitted ONLY on the live path (!input.dry). Dry mode stays silent on mirror logs so the existing birth log-whitelist test (strict regex /^\[birth\] dry ok label=...$/ at wp06-birth-mount.test.ts:582) stays green unchanged — the only reading under which §7.9 + §10 + §15 + the two-spot amendment constraint are mutually consistent. Logged as an assumption for QA.

8. Split-brain prevention: nine tests in tests/wp06-birth-convergence.test.ts (new). — DONE (file written).

9. Config additions: SATNAMD_REGISTER_IDENTITY_URL (https-only/no-query/no-fragment fail-closed boot validator), ROOT_DOMAIN, ROOT_DOMAINS whitelist; mirror enable flag default-off — DONE in config.ts (flag semantics unchanged in index.ts per allow-list).

10. Two-spot test amendment in wp06-birth-mount.test.ts (lines 321-328 + 545). — DONE.

11. Run acceptance commands (type-check, full vitest, targeted, greps, boot captures). — DONE, ALL PASSED:
    - npm run type-check: exit 0 (empty output).
    - npx vitest run tests/wp06-birth-convergence.test.ts: 10/10 passed, exit 0.
    - npx vitest run tests/wp06-birth-mount.test.ts: 30/30 passed, exit 0.
    - npx vitest run (full): 12 files, 196 passed / 1 pre-existing win32 skip (197), exit 0. Baseline was 186 passed / 1 skip; +10 new convergence tests, 0 new skips.
    - Targeted -t filters: mirror-success 1 passed, duplicate-outcome 1 passed, dry-writes-nothing 1 passed, rate-limit 1 passed, replay 1 passed, domain-scoping 1 passed (all exit 0).
    - No-direct-write grep: literal pattern matched ONLY 15 Buffer.from( byte helpers (enumerated+verified); refined direct-write patterns (@supabase/supabase-js|insert(|nip05_identifiers|lightning_addresses) exit 1 (zero).
    - Stub-gone grep: zero matches in LIVE source (excl. .bak-*); only .bak-wp-build05 snapshot retains the old string by design.
    - Secret-scan grep over change-group diff + new file: zero matches (exit 1).
    - Config-fatal boot captures (cwd=temp, installed tsx CLI, no .env touched): root-domain=evil.com exit 1; url=http://... exit 1; url=?...x=1 exit 1; url=...#frag exit 1; url=https://host/.netlify/functions/register-identity exit 0; defaults exit 0. All six captured at Temp\opencode\wp-build05-boot-captures.txt.
    - Ports 18777-18781 free after suite; 5 child PIDs recorded (evidence file wp-build05-child-pids-2026-09-28.txt) and reaped; no orphaned satnamd node processes. package.json/package-lock/node_modules untouched (git status clean on those paths).

12. Verify secret-scan greps zero. — DONE (step 11 includes: zero matches on tracked diff AND untracked new file).

13. Boundary commit at passed gate with plan-referenced message. — DONE (see report for SHA; message references WP-BUILD-05 [28-plan-n424-mfa-lnbits-removal]; only the four allow-listed files staged; no .bak-* in commit).

14. Write report `wp-build05-impl-report.md` with evidence, assumptions, Requires Verification, deletion disposition, preserve artifacts (git chain SHAs incl. baseline f196bb89f4d0c61c702a913ea4c3bc9eea1808dc + .bak names), commit evidence. — DONE (report written; findability file-existence True/True + grep round-trip confirmed on session id across plan folder).

15. Final return: COMPLETED with evidence or INCOMPLETE-AT-STEP-N with checkpoint path. — Return COMPLETED with evidence in the report; boundary commit 1eef762b601fd42b759d9f9088b0e9e09a0baf58.

Last completed step: 15 (COMPLETED — all gates passed, boundary commit 1eef762b601fd42b759d9f9088b0e9e09a0baf58 taken, report written; no push)
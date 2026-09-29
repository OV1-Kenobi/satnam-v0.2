# Checkpoint — WP-BUILD-05 Security Review

- Session id: wp-build05-sec-2026-09-28
- Plan id: 28-plan-n424-mfa-lnbits-removal
- Target commit: 1eef762b601fd42b759d9f9088b0e9e09a0baf58
- Target repo: C:\Users\ov1kn\satnamd
- Mode: text-only (Tier 0)
- Started: 2026-09-28

## Ordered Steps

1. Write this checkpoint file. [DONE]
2. Read amended WP-BUILD-05 plan (wp-build05-plan.md incl. AMENDMENT-BUILD05-CONDITIONS). [DONE]
3. Read plan-level security verdict (wp-build05-sec-plan-verdict.md, conditions 1-2). [DONE]
4. Read QA verdict (wp-build05-qa-verdict.md, context only). [DONE]
5. Read agent-and-skill security policy. [DONE]
6. Verify (a) commit chain: HEAD=1eef762, parent f196bb8, exactly four allow-listed paths, clean tracked tree + .bak snapshots. [DONE — HEAD 1eef762b601fd42b759d9f9088b0e9e09a0baf58; parent f196bb89f4d0c61c702a913ea4c3bc9eea1808dc; diff-tree = 4 allow-listed paths; tracked tree clean (porcelain untracked-files=no empty); 20 untracked .bak-* snapshots incl. 3 new wp-build05; branch main]
7. Verify (b) code-read of the mirror: identity validation, NIP-98 call shape, response-to-outcome mapping, dry mode, mirror domain seam, zero direct table writes, stub receipt gone, URL validator. [DONE — botMother.ts 610 lines + config.ts 101 lines + convergence tests 474 lines + mount amendments read; parity targets re-read from preserved tree via git show ad39d7a (USERNAME_REGEX/L3-64/reserved, SUBDOMAIN_ALLOW, ROOT_WHITELIST default, RATE_LIMIT_MAX_PER_PUBKEY=10/1h, NIP-98 A-3 payload-required, 401 reason taxonomy); all match]
8. Verify (c) the two plan-level conditions by my own runs. [DONE — Condition 1: my own boot-captures run of wp-build05-boot-captures.ps1 from temp cwd: exits 1,1,1,1,0,0 (root-domain-evil FATAL, url-http FATAL, url-query FATAL, url-fragment FATAL, url-valid BOOT_OK, defaults BOOT_OK). Condition 2: executed 401-mapping check via mocked-fetch temp script (wp-build05-sec-401check.cjs, tsx): 401 replay_detected->rejected, 401 url_mismatch/invalid_signature/missing_header->named rejected (never deferred), 201->registered, 409->duplicate, 429->rejected, 503->deferred, 500->deferred; exactly one fetch per case, no retry; CONDITION2_OK exit 0]
9. Verify (d) no new dependency (package diffs empty), no CORS change, no surface beyond mirror wire points. [DONE — git diff f196bb8..HEAD -- package.json package-lock.json empty; CORS/access-control matches in diff = 0; diff-tree shows only the 4 allow-listed paths (src/index.ts untouched -> no new route/CORS surface); only new network destination is the configured SATNAMD_REGISTER_IDENTITY_URL, deploy-gated, never contacted]
10. Verify (e) no secret value in logs or responses. [DONE — code-read: mirror log lines value-free (label 8-char prefix, outcome, named reason; never token/body/nsec/full eventId); secret-scan over diff = 0 matches; no nsec1 literals in changed files (rg exit 1); mount-suite response serialization asserts no nsec1/64-hex/agentNsec; my captured vitest outputs clean]
11. Verify (f) split-brain prevention: birthed vs manual same name+domain+pubkey resolve identically; duplicate birth returns duplicate without overwriting. [DONE — convergence suite 10/10 passed in my run incl. parity-both-orders tests and duplicate-outcome no-overwrite test; full suite 12 files 196 passed | 1 pre-existing skip exit 0; mount 30/30 exit 0; tsc exit 0]
12. Produce verdict artifact wp-build05-sec-verdict.md. [DONE — written; verdict VERIFIED-WITH-CONDITIONS; conditions 1-2 met by own runs; no new finding above Info; deferred items (C9 WP-BUILD-07, live mirror deploy-gated, NIP05_ROOT_DOMAINS equality, F-SEC-04 open founder-gated, SATNAMD_ENABLE_BIRTH OFF) carried]
13. Update checkpoint, final report, return COMPLETED/INCOMPLETE-AT-STEP-N. [DONE]

childPids: []

## Step Log

- S0 2026-09-28: checkpoint created; no commands run yet.
- S1 2026-09-28: read wp-build05-plan.md (399 lines incl. AMENDMENT-BUILD05-CONDITIONS), wp-build05-sec-plan-verdict.md (92 lines), wp-build05-qa-verdict.md (130 lines, context only), agent-and-skill-security-policy.md (41 lines). Completed truncated line 29 of the plan verdict via PowerShell.
- S2 2026-09-28: (a) commit chain verified: HEAD=1eef762b601fd42b759d9f9088b0e9e09a0baf58, parent=f196bb89f4d0c61c702a913ea4c3bc9eea1808dc, diff-tree=exactly the four allow-listed paths, tracked tree clean, 20 untracked .bak-* snapshots, branch main.
- S3 2026-09-28: (b) code-read botMother.ts (610), config.ts (101), convergence tests (474), mount-test amendments (321-328, 545); parity targets re-read from preserved tree via git show ad39d7a (register-identity.ts, nip98/verify.ts) — all constants and the A-3 payload contract match.
- S4 2026-09-28: (c) own-run gates: tsc exit 0; convergence 10/10 exit 0; mount 30/30 exit 0; full suite 12 files 196 passed | 1 pre-existing skip exit 0; boot captures 1,1,1,1,0,0; 401-mapping executed check CONDITION2_OK exit 0.
- S5 2026-09-28: (d) package diff empty; CORS matches 0; src/index.ts untouched; (e) secret scan 0 matches, no nsec1 literals, log lines value-free; (f) parity both orders + duplicate-outcome passed (no-overwrite proven).
- S6 2026-09-28: verdict artifact written wp-build05-sec-verdict.md; findability grep round-trip completed (marker + footer, exit 0); checkpoint finalized.

Final checkpoint line for the handoff: `(last completed step: 13 — verdict VERIFIED-WITH-CONDITIONS written; COMPLETED returned with evidence)`
# Security Review Checkpoint — WP-BUILD-01

- Session ID: wp-build01-secreview-2026-09-28
- Plan ID: 28-plan-n424-mfa-lnbits-removal
- Role: Security Agent (independent review — own verdict, verified on disk)
- Target: WP-BUILD-01 (real AES-CMAC via @noble/ciphers 2.1.1) at commit 171043a in C:\Users\ov1kn\satnamd
- Child PIDs: []
- Started: 2026-09-28
- Constraints: no edits, no commits, no push, no installs, no live contact; do NOT open .env

## Ordered Steps

1. Write this checkpoint file
2. Read WP-BUILD-01 plan (wp-build01-plan.md, incl. Section 14 dependency-addition conditions)
3. Read QA verdict (wp-build01-qa-verdict.md) as context
4. Read agent-and-skill security policy
5. Verify commit chain: HEAD=171043a, exactly the four allow-listed paths, clean tree
6. Verify package.json pins "@noble/ciphers": "2.1.1" exact with no caret
7. Code-read nfcIssuer.ts: cmac from @noble/ciphers/aes.js; prfCmac returns cmac(key,msg); no sha256/createHash remains; no raw key material logged or returned beyond intended derived-card-keys signature
8. Verify installed package version + integrity hash match lockfile
9. Verify RFC 4493 vectors are public NIST constants; test asserts exact expected bytes
10. Verify dependency already present in node_modules at 2.1.1 and pinned; confirm against lockfile and npm ls
11. Verify no new route, CORS change, or surface broadening
12. Assess Section 14 conditions (SCA/audit, SAST, manifest-equivalent record) and F-SEC-07 (issuer crypto SHA-256 stub) downgrade/closure
13. Write verdict file wp-build01-sec-verdict.md
14. Final report with checkpoint path

## Step Log

- 2026-09-28: session started; checkpoint created (no commands run before this write)
- Step 2-4: plan (364 lines, incl. Section 14), QA verdict (110 lines), agent-and-skill security policy read in full.
- Step 5: HEAD=171043a827521cf0be7db23c3545d9b04405873b; chain 171043a->c7c82f6->5ff48e3->b977e4c->6fcc14f; clean tree (## main); commit touches exactly 4 allow-listed paths (M package-lock.json, M package.json, M src/lib/nfcIssuer.ts, A tests/wp06-aes-cmac-vectors.test.ts); 4 files, 66 insertions, 4 deletions.
- Step 6: package.json line 19 `"@noble/ciphers": "2.1.1"` exact, no caret/tilde; diff is one-line insertion only.
- Step 7: nfcIssuer.ts code-read (45 lines): line 8 import cmac from "@noble/ciphers/aes.js"; prfCmac (13-17) returns cmac(key,msg), signature unchanged, module-private; no createHash/sha256/Stub CMAC (grep exit 1 = clean); no raw key logging; deriveCardKeys returns only derived card keys (intended signature); mounts remain comments (41-45).
- Step 8: lockfile node_modules/@noble/ciphers entry (line 505) version 2.1.1, resolved registry.npmjs.org tarball, integrity sha512-bysYuiVfhxNJuldNXlFEitTVdNnYUc+XNJZd7Qm2a5j1vZHgY+fazadNFWFaMK/2vye0JVlxV3gHmC0WDfAOQw==, MIT; installed-tree .package-lock.json entry identical (version/resolved/integrity).
- Step 9: vector test asserts exact hex toBe equality + length-16; constants byte-identical to RFC 4493 Section 4 public values (Examples 1-4: bb1d6929..., 070a16b4..., dfa66747..., 51f0bebf...); independent vitest run 6/6 pass; tsc --noEmit exit 0.
- Step 10: npm ls @noble/ciphers exit 0 — direct 2.1.1 + nostr-tools@2.25.2 deduped; lockfile already pinned 2.1.1 at nostr-tools dep block (line 2496) pre-commit; no download/version change; package has no install/preinstall/postinstall scripts.
- Step 11: src/index.ts untouched; issuer mount at line 409 is a comment only; no /nfc routes wired; cors() and existing routes pre-existing; no surface broadening.
- Step 12 pending: Section 14 conditions assessment + F-SEC-07 decision.
- Step 12 done: Section 14 dependency-addition conditions assessed — provenance set MET (registry URL, tarball integrity cross-checked lockfile==installed tree, maintainer paulmillr, MIT, engines satisfied, no lifecycle scripts, exact pin, no alternate cipher, RFC 4493 conformance 4/4, stub removal proven); REMAINS as Requires Verification: live SCA/audit DB query (npm audit/OSV — no network permitted) and dedicated SAST/secret-scan tool run (gitleaks or equivalent — not installed; pattern scan of diff was clean). F-SEC-07: SHA-256-CMAC component CLOSED with re-verification evidence; length-only scan stub component remains as tracked residual under WP-BUILD-03 (deferred by design); no new findings from this change-group.
- Step 13: verdict file written (wp-build01-sec-verdict.md).
- Step 14: findability grep round-trip confirmed (171043a827521cf0be7db23c3545d9b04405873b matched in verdict + checkpoint + related artifacts); checkpoint final; ALL STEPS COMPLETE. Verdict: VERIFIED-WITH-CONDITIONS. No commit/push/install/live contact; .env never opened; no children spawned.
- Child PIDs: [] (no long-running processes spawned; no children)
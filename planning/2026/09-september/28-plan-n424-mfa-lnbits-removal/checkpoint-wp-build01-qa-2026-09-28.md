# Checkpoint — WP-BUILD-01 QA (Real AES-CMAC)

- Session id: wp-build01-qa-2026-09-28
- Plan id: 28-plan-n424-mfa-lnbits-removal
- Executor: Test-QA-Agent (independent verification)
- Artifact under test: commit 171043a in C:\Users\ov1kn\satnamd

## Ordered steps

1. Read WP-BUILD-01 plan (acceptance criteria) and implementation report (context only) in full.
2. Verify commit 171043a exists; verify exactly the four allow-listed paths changed; verify clean tree.
3. Run `tsc --noEmit` via `./node_modules/.bin/tsc.cmd`; record raw exit code.
4. Run full vitest suite; record raw summary (expect 8 files, 99 tests); confirm RFC 4493 vector file passes 6/6.
5. Code-read nfcIssuer.ts: imports cmac from @noble/ciphers/aes.js; prfCmac calls it; no sha256/createHash anywhere in that file.
6. Run `npm ls @noble/ciphers`: verify 2.1.1 direct dependency.
7. Read package.json: verify "@noble/ciphers": "2.1.1" exact, no caret.
8. Write verdict file with PASS / PASS-WITH-CONDITIONS / FAIL, evidence, conditions, Requires Verification.
9. Final report: quote last-completed-step line.

- Last completed step: 8 (verdict written to wp-build01-qa-verdict.md; verdict PASS; all six criteria a-f verified with executed evidence; finding F-1 plan-text discrepancy routed to Engineering Lead; Security review next gate; tree clean after QA; no commit/push/install/live contact; childPids [])
- childPids: []
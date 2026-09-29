# Checkpoint — WP-BUILD-03 QA Verification

- Session id: wp-build03-qa-2026-09-28
- Plan id: 28-plan-n424-mfa-lnbits-removal
- Role: Test-QA-Agent (independent verification of WP-BUILD-03 issuer wiring at d7101a5)
- Child pids: []

## Ordered steps

1. Write checkpoint file (this file).
2. Read plan docs: wp-build03-plan.md, wp-build03-sec-plan-verdict.md, wp-build03-resume-report.md.
3. Artifact identity: verify commit d7101a5 exists, parent 563a896, allow-listed paths only (5-file claim), clean tree.
4. Typecheck: run ./node_modules/.bin/tsc.cmd --noEmit, record raw exit.
5. Test suite: full vitest run raw summary (expect 10 files, 156 passed / 1 skipped), then targeted -t "scan" / "init" / "provision" / "rate" / "corrupt" / "flag" runs with raw exits.
6. Code-read: init 409 on second call; provision uid validation + never returns raw card keys; scan SUN verify (0xc7 marker + uid + ctr, AES-128 K1 decrypt, CMAC K2 verify), atomic counter monotonicity, replay rejection; wipe increments version + state reset; backup opaque enc_blob server cannot decrypt; management routes behind requireBearer, scan SUN-authenticated with per-id rate limit (429 + retryAfterMs); SATNAMD_ENABLE_ISSUER gates all five mounts default-off; C1 bounded-keys cap; C2 coarse per-IP scan cap; SEC-WPB2-01 corrupt revoke-mark fails closed; SEC-WPB2-02 fixed-reason log.
7. Dependency check: package.json / package-lock.json diff empty, no new dependency.
8. Secrets hygiene: no .env content anywhere in outputs.
9. Write verdict file wp-build03-qa-verdict.md with PASS / PASS-WITH-CONDITIONS / FAIL, evidence, conditions, Requires Verification.
10. Final report: COMPLETED or INCOMPLETE-AT-STEP-N quoting last-completed-step line.

Last completed step: 9 (verdict written wp-build03-qa-verdict.md with verdict PASS; checkpoint final)
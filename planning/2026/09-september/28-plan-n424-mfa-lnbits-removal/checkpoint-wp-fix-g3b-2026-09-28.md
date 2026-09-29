# Checkpoint — wp-fix-g3b-2026-09-28

- Session ID: wp-fix-g3b-2026-09-28
- Plan ID: 28-plan-n424-mfa-lnbits-removal
- Agent: Implementation-Agent (deepseek-v4-flash)
- Started: 2026-09-28
- Mode: Bug-Repair Loop, production-grade correction, local-only (no push, no install, no live contact)
- childPids: []

## Ordered steps

1. Write this checkpoint file (FIRST WRITE).
2. Read amended plan wp-fix-plan-2026-09-28.md in full (Group 3 with AMENDMENT-345 in force: KEEP bytesToHexLocal, do not delete lines 18-20, no edit to line 59).
3. Read prior Group-3 stop report wp-fix-g3-report.md for baseline context.
4. Verify plan directory, strict file allow-list, clean baseline state.
5. Apply Group-3 verbatim edit steps exactly as amended; strict file allow-list; no improvisation. If any step cannot be applied as written: STOP, return INCOMPLETE-AT-STEP-N with evidence.
6. Acceptance criteria:
   - AC-3.1: tsc --noEmit exit 0 (record raw output).
   - AC-3.2: targeted vitest incl. wp06 boot test (record raw output).
   - AC-3.3: boot-with-empty-env non-zero-exit proof with raw output; record child PIDs at spawn in checkpoint; reap children with evidence (SIGTERM, wait, verify, sockets free).
7. Rollback per plan (state disposition; restore if required and re-verify).
8. Boundary commit at group gate with plan-referenced message; record SHA. No push.
9. Write report wp-fix-g3b-report.md with evidence, assumptions, Requires Verification; findability footer (file-existence + one grep round-trip); deletion disposition per plan.
10. Return COMPLETED with evidence, or INCOMPLETE-AT-STEP-N with checkpoint path.

## Last completed step

- Step 2: amended plan read in full (820 lines). AMENDMENT-345 confirmed in force: Step 3.4.5 KEEPS bytesToHexLocal (no deletion of registrar.ts lines 18-20, no edit to line 59).
- Step 3: prior Group-3 stop report read in full (135 lines). Baseline context: HEAD 5ff48e3 (Group 2 boundary), clean tree, preserve SHAs 6fcc14f/b977e4c/5ff48e3, stop reason was Step 3.4.5 conflict, now resolved by AMENDMENT-345.
- Step 4: baseline verified in C:\Users\ov1kn\satnamd — HEAD=5ff48e3cbd963a242f87dabb866c7f8f8216a3e7, git status --porcelain empty, preserve SHAs all commit objects, Group-3 source files exist, new files absent. Source file contents read and match plan pre-edit expectations.
- Step 5: Group-3 verbatim edits applied and verified — config.ts full rewrite (3.4.1); verifier.ts import (3.4.2) + fail-closed throw (3.4.3); registrar.ts import (3.4.4) + bytesToHexLocal KEPT lines 18-20, line 59 untouched (3.4.5 AMENDMENT-345, no-op) + fail-closed throw (3.4.6); new files tests/setup-env.ts (3.4.7), vitest.config.ts (3.4.8), tests/wp06-fail-closed-boot.test.ts (3.4.9) written exactly per plan. Post-edit file contents re-read and match plan verbatim.
- Step 6 (acceptance gates) results so far:
  - AC-3.1 PASS: `npx tsc --noEmit` exit 0, no diagnostics.
  - AC-3.3 PASS: `rg -n "generateSecretKey|randomBytes|ephemeralKeyHex" src/lib/config.ts src/lib/nfc/verifier.ts src/lib/registrar.ts` returns 0 matches (rg exit 1 = no matches).
  - AC-3.2 FAIL (gate did not pass): `npx vitest run` = 6 files passed, 1 failed (tests/wp06-fail-closed-boot.test.ts); 92 passed, 1 failed of 93. Failing test: "exits non-zero with FATAL when registrar seckey is missing" — AssertionError: expected stderr to contain "FATAL SATNAMD_REGISTRAR_NSEC". Received stderr: "Error: [satnamd] FATAL one of SATNAMD_REGISTRAR_NSEC/SATNAMD_REGISTRAR_SECKEY is required (32 bytes hex, 64 hex chars)". The boot DID exit non-zero (r.code not.toBe(0) passed); only the substring assertion failed. Root cause: plan-internal inconsistency — Step 3.4.1 config.ts requireHexEnvAny emits "FATAL one of SATNAMD_REGISTRAR_NSEC/SATNAMD_REGISTRAR_SECKEY is required" while Step 3.4.9 wp06 test asserts "FATAL SATNAMD_REGISTRAR_NSEC" (not a substring). Both artifacts verbatim per plan. No improvisation; escalate per Deviation Protocol.
  - AC-3.4 (code-read): config.ts throws for all four missing/placeholder cases (requireToken/requireHexEnv/requirePinHash/requireHexEnvAny — no console.warn path); verifier.ts getVerifierKeyHex throws if key missing; registrar.ts throws in else branch. Verified by post-edit file reads.
- Step 6 cont: manual boot-with-empty-env non-zero-exit proof COMPLETE — SPAWN_PID=46028 (recorded at spawn), WaitForExit=True, HAS_EXITED=True, EXIT_CODE=1 (non-zero), raw stderr = "Error: [satnamd] FATAL SATNAMD_TOKEN is required (32 random bytes hex)" + stack (config.ts:8 fatal, config.ts:31 requireToken, config.ts:48), REAP_VERIFY=process-gone (no PID 46028 in process table), PORT_7778_LISTENERS=0 (socket free). Fail-closed boot mechanism proven end-to-end.
- Gate verdict: AC-3.1 PASS, AC-3.3 PASS, AC-3.4 PASS, AC-3.2 FAIL (1 assertion in wp06: registrar-missing stderr substring; plan-internal inconsistency between Step 3.4.1 config.ts message and Step 3.4.9 test assertion). GROUP GATE DID NOT PASS -> NO BOUNDARY COMMIT (Work-Package Commit Rule). Escalating per Deviation Protocol; next step is writing the stop report.
- childPids: [46028] — spawned for manual boot proof; reaped and verified (exited code 1 on its own; WaitForExit True; process-gone from table; port 7778 free). No other child processes spawned by this session.
- Step 9: stop report written at ...\wp-fix-g3b-report.md (evidence, assumptions, Requires Verification, findability footer with file-existence + grep round-trips, deletion disposition per plan, preserve SHAs, commit evidence: none created because gate did not pass).
- Step 10: returning INCOMPLETE-AT-STEP-6 (AC-3.2) with this checkpoint path. No push occurred.
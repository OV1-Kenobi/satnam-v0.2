---
type: review
date: 2026-09-28
project: satnam-v0.2
status: complete
tags: [satnam, fix-plan, f-sec-03, fail-closed, qa, verification, n424]
---

# WP FIX GROUP 3 (F-SEC-03 fail-closed boot) — TEST & QA INDEPENDENT VERIFICATION VERDICT

- Session id: wp-fix-g3-qa-2026-09-28
- Plan id: 28-plan-n424-mfa-lnbits-removal
- Plan file: `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-fix-plan-2026-09-28.md` (read in full; Group 3 at lines 462-774; AMENDMENT-345 and AMENDMENT-AC32 in force)
- Implementation report: `...\wp-fix-g3c-report.md` (read in full, context only — no executor numbers copied)
- Artifact under test: commit `c7c82f66ac8f1ef98ac644720ab35f239eb10762` (short `c7c82f6`) in `C:\Users\ov1kn\satnamd`
- Checkpoint: `...\checkpoint-wp-fix-g3-qa-2026-09-28.md` (session id wp-fix-g3-qa-2026-09-28; written as the FIRST write before any command; updated after every step)
- Verifier: Test-QA-Agent (deepseek-v4-flash), read-only plus local test runs; no edits, no commits, no push, no installs, no live contact; `.env` never opened
- Checkpoint last-completed line quoted: `- Last completed step: 9 (step f — code-read config.ts 54L, verifier.ts 60L, registrar.ts 74L: all throw, no warn-and-continue, no ephemeral generation; AMENDMENT-345 bytesToHexLocal kept (lines 18-20, used at line 58); new files match plan verbatim incl. AC32 assertion at wp06:86; all child PIDs verified gone, port 7778 free)`

# VERDICT: PASS

All four Group-3 acceptance criteria and the manual boot-with-empty-env proof are independently verified with executed, recorded evidence on the identified artifact. Conditions below are routing/deferred-verification items, not failures; none blocks this gate.

---

## 1. Change plan reference and artifact identity verified

- Plan: WP-FIX-PLAN-2026-09-28, Group 3 (F-SEC-03 fail-closed boot), amended by AMENDMENT-345-2026-09-28 (keep `bytesToHexLocal`) and AMENDMENT-AC32-2026-09-28 (registrar-missing assertion text).
- Artifact identity (my own git queries, read-only):
  - `git rev-parse HEAD` = `c7c82f66ac8f1ef98ac644720ab35f239eb10762` — matches the handoff commit `c7c82f6`.
  - `git status --porcelain` = empty (clean tree).
  - `git log --oneline -8` = `c7c82f6` (Group 3) -> `5ff48e3` (Group 2) -> `b977e4c` (Group 1) -> `6fcc14f` (baseline); preserve chain intact.
  - `git show --stat --format="%H %s" c7c82f6` = exactly **six files**, matching plan Section 3.3 allow-list:
    1. `src/lib/config.ts` (modified)
    2. `src/lib/nfc/verifier.ts` (modified)
    3. `src/lib/registrar.ts` (modified)
    4. `tests/setup-env.ts` (new, 11 lines)
    5. `tests/wp06-fail-closed-boot.test.ts` (new, 88 lines)
    6. `vitest.config.ts` (new, 7 lines)
  - `6 files changed, 156 insertions(+), 33 deletions(-)`; no non-allow-listed path present.

## 2. Test plan executed: criterion-to-test mapping

| Criterion | Independent check performed | Result |
|---|---|---|
| AC-3.1 (`tsc --noEmit` exits 0) | `& .\node_modules\.bin\tsc.cmd --noEmit; Write-Output "TSC_EXIT=$LASTEXITCODE"` | PASS — `TSC_EXIT=0`, no diagnostics |
| AC-3.2 (full vitest suite green incl. wp06) | `& .\node_modules\.bin\vitest.cmd run` with child-PID watcher | PASS — `VITEST_EXIT=0`; 7 files / 93 tests; wp06 8/8 |
| AC-3.3 (grep zero for ephemeral generation) | `rg -n "generateSecretKey\|randomBytes\|ephemeralKeyHex" src/lib/config.ts src/lib/nfc/verifier.ts src/lib/registrar.ts` | PASS — `RG_EXIT=1` (0 matches) |
| AC-3.4 (code-read: throws, no warn-and-continue, no ephemeral keys) | Full-file reads of config.ts (54L), verifier.ts (60L), registrar.ts (74L) | PASS — see Section 5 |
| Manual boot-with-empty-env proof | Fresh spawn `node --import tsx src/index.ts` with the four critical secrets present-but-empty | PASS — `EXIT_CODE=1`, FATAL on stderr, reaped, port 7778 free |

## 3. Full test inventory run (my own run, raw summary)

Command: `& .\node_modules\.bin\vitest.cmd run` (cwd `C:\Users\ov1kn\satnamd`), vitest v3.2.7.

```
 Test Files  7 passed (7)
      Tests  93 passed (93)
   Start at  00:47:55
   Duration  4.13s (transform 384ms, setup 121ms, collect 1.59s, tests 4.16s, environment 1ms, prepare 982ms)
```

Per-file green: wp01-gate 11/11, wp02-gate 11/11, wp03-gate 24/24, wp03-f1-fix 7/7, wp04-payment-broker 14/14, wp05-signer-proxy 18/18, wp06-fail-closed-boot 8/8. (11+11+24+7+14+18+8 = 93.) `VITEST_EXIT=0`.

## 4. Per-criterion verdicts with evidence

- **AC-3.1 — PASS.** Raw: `TSC_EXIT=0`; `tsc.cmd --noEmit` emitted no diagnostics.
- **AC-3.2 — PASS.** Raw: `VITEST_EXIT=0`, `Test Files 7 passed (7)`, `Tests 93 passed (93)`. wp06 8/8, including the AMENDMENT-AC32-corrected assertion at wp06:86 (`toContain("one of SATNAMD_REGISTRAR_NSEC/SATNAMD_REGISTRAR_SECKEY is required")`), which passed.
- **AC-3.3 — PASS.** Raw: `RG_EXIT=1` (ripgrep exit 1 = no matches). Zero occurrences of `generateSecretKey`, `randomBytes`, or `ephemeralKeyHex` in `src/lib/config.ts`, `src/lib/nfc/verifier.ts`, `src/lib/registrar.ts`.
- **AC-3.4 — PASS.** Code-read evidence in Section 5.
- **Manual boot proof — PASS.** Raw evidence in Section 6.

## 5. Code-read evidence (AC-3.4)

`src/lib/config.ts` (54 lines, read in full):
- `fatal()` at lines 7-9 throws `Error("[satnamd] FATAL ...")` — a module-load throw, exits non-zero before any route mounts; there is **no** warn-and-continue path for the four critical secrets.
- `requireToken()` (29-36): missing -> `FATAL SATNAMD_TOKEN is required (32 random bytes hex)`; placeholder `change-me-generate-32-bytes-hex` or length < 16 -> `FATAL SATNAMD_TOKEN is placeholder or weak`.
- `requireHexEnv("SATNAMD_NFC_VERIFIER_KEY", 32)` (line 50): missing or non-hex/wrong-length -> FATAL.
- `requirePinHash()` (38-43): missing or non-bcrypt (`$2a$/$2b$/$2y$`) -> FATAL.
- `requireHexEnvAny(["SATNAMD_REGISTRAR_NSEC","SATNAMD_REGISTRAR_SECKEY"], 32)` (line 52): missing -> `FATAL one of SATNAMD_REGISTRAR_NSEC/SATNAMD_REGISTRAR_SECKEY is required (32 bytes hex, 64 hex chars)` — matches AMENDMENT-AC32 assertion text.
- No `console.warn`, no `randomBytes`, no ephemeral generation anywhere in the file.

`src/lib/nfc/verifier.ts` (60 lines, read in full):
- Line 1 imports only `createHmac` from `node:crypto` — no `randomBytes`.
- `getVerifierKeyHex()` (20-25): throws `[satnamd] FATAL SATNAMD_NFC_VERIFIER_KEY not configured; refusing NFC verification (fail-closed boot)` if ever reached without the key; no `ephemeralKeyHex` variable remains.
- `verifyNfcResponse` computes HMAC-SHA256 inline with `createHmac` (line 41) — the generator deletion from Group 1 is present (no `generateMockTagResponse` in the object, lines 57-59).

`src/lib/registrar.ts` (74 lines, read in full):
- Line 1 imports only `getPublicKey` from `nostr-tools/pure` — no `generateSecretKey`.
- `bytesToHexLocal` KEPT at lines 18-20 and still used at line 58 (`return bytesToHexLocal(sig);`) — AMENDMENT-345 honored; deleting it would indeed break `signPayload` with TS2304.
- Ephemeral identity branch replaced (34-38): `throw new Error("[satnamd] FATAL SATNAMD_REGISTRAR_NSEC not configured; refusing identity operations (fail-closed boot)")` — no per-boot ephemeral key generation.
- `SATNAMD_REGISTRAR_PUBKEY` mismatch warning (30-32) retained — informational, non-fail-open, per plan.

New allow-listed files read in full and match plan verbatim: `tests/setup-env.ts` (11 lines, Step 3.4.7 — synthetic test-only values, `??=` never overrides, no live values), `vitest.config.ts` (7 lines, Step 3.4.8 — `setupFiles: ["tests/setup-env.ts"]`), `tests/wp06-fail-closed-boot.test.ts` (88 lines, Step 3.4.9 including AMENDMENT-AC32 assertion at line 86).

## 6. Manual boot-with-empty-env proof (my own run)

Command: PowerShell `System.Diagnostics.ProcessStartInfo` spawn of `node --import tsx src/index.ts` (cwd `C:\Users\ov1kn\satnamd`) with `SATNAMD_TOKEN`, `SATNAMD_NFC_VERIFIER_KEY`, `SATNAMD_PIN_HASH`, `SATNAMD_REGISTRAR_NSEC`, `SATNAMD_REGISTRAR_SECKEY` all set to empty strings (present-but-empty, so dotenv cannot inject live `.env` values). Raw:

```
PORT_7778_LISTENERS_PRE=0
SPAWN_PID=45532
EXIT_CODE=1
--- STDERR RAW START ---
C:\Users\ov1kn\satnamd\src\lib\config.ts:8
  throw new Error(`[satnamd] FATAL ${message}`);
        ^

Error: [satnamd] FATAL SATNAMD_TOKEN is required (32 random bytes hex)
    at fatal (C:\Users\ov1kn\satnamd\src\lib\config.ts:8:9)
    at requireToken (C:\Users\ov1kn\satnamd\src\lib\config.ts:31:11)
    at <anonymous> (C:\Users\ov1kn\satnamd\src\lib\config.ts:48:10)
    at ModuleJob.run (node:internal/modules/esm/module_job:439:25)
    at async node:internal/modules/esm/loader:643:26
    at async asyncRunEntryPointWithESMLoader (node:internal/modules/run_main:101:5)

Node.js v24.19.0
--- STDERR RAW END ---
--- STDOUT RAW START ---
(empty)
--- STDOUT RAW END ---
REAP_VERIFY=process-exited
REAP_VERIFY2=process-gone
PORT_7778_LISTENERS_POST=0
```

- Non-zero exit (1) with a FATAL line naming the missing secret (`SATNAMD_TOKEN` — the first secret validated at module load). PASS.
- Child PID `45532` recorded at spawn. The child self-exited on the module-load throw; no SIGTERM was needed (reap verification: `REAP_VERIFY=process-exited`, `REAP_VERIFY2=process-gone`).
- Port 7778: 0 listeners before and after (free).
- Additionally, the vitest boot-test children observed at spawn (PIDs 22776, 37876, 40472, 43856, 47960, 51888, 57472; parent 41372) were all verified `gone` after the run; `LINGERING_SRC_INDEX_TS_PROCESSES=NONE`.

## 7. Environment record

- OS: Windows (win32), PowerShell 7; Node.js v24.19.0 (from boot-proof stderr); vitest v3.2.7 (from suite header); TypeScript via `tsc.cmd` in `node_modules/.bin`.
- Configuration class under test: committed tree at `c7c82f6` with synthetic test secrets injected by `tests/setup-env.ts` (`??=` non-overriding); `.env` present but unread, never opened, never printed, never copied.
- Sandbox posture: local-only; no network listeners started (boot proof never reached route mounting); port 7778 confirmed free before and after; no push, no install, no live contact.

## 8. Regression sweep results

Full suite re-run (not only new tests): 7 files, 93 tests, all green (Section 3). wp01-wp05 unchanged tests all pass under the new `setup-env.ts` + `vitest.config.ts` infrastructure, confirming the Group-3 test-infrastructure additions do not break existing coverage. No regression observed.

## 9. Security-relevant test results

Group 3 is itself a security fix (F-SEC-03 fail-closed boot). Security-relevant checks executed: missing/placeholder/weak token, missing/malformed verifier key, missing/non-bcrypt PIN hash, missing registrar seckey — each proven to stop the daemon (non-zero exit, FATAL on stderr) rather than warn-and-continue. Ephemeral per-boot key generation proven absent (AC-3.3 + code-read). No secrets, PII, or live values appear in any test output, fixtures, or this report; `.env` integrity invariant intact. Security-severity assignment and final Security verdict remain with the Security Agent per plan routing.

## 10. Failures

- Change-caused failures: **none** observed.
- Pre-existing failures: **none** observed in the surfaces exercised (all 93 tests green).
- Flakiness: **none** observed. The wp06 boot tests each ran once and passed deterministically in my run; no retry-until-green was used.

## 11. Coverage statement

Tested: commit identity and allow-list scope; typecheck (tsc --noEmit); full vitest suite (7 files / 93 tests) including the 8 new wp06 fail-closed-boot tests; AC-3.3 grep zero on the three changed src files; manual boot-with-empty-env proof; code-read of all six allow-listed files; child-process reap verification and port-7778 freedom.

Not tested, with reasons:
- Live-boot success path (daemon starts and serves with valid secrets) — not exercised by design: no live contact and `.env` is unread (plan Section 8.8). The fail direction is proven by executed evidence; the success direction is exercised only through the suite's synthetic setup-env values, which is not a substitute for a real configured environment.
- Post-commit rollback path (plan Section 3.6) — not exercised.
- `src/lib/botMother.ts` uses of `generateSecretKey` (F-SEC-10, unwired birth path) — explicitly out of scope per plan AC-3.3 note.

Coverage gaps creating release risk: none gating Group 3. The live-boot success path is the only gap and it is plan-scoped to a later founder-gated surface.

## 12. Known limitations and [REQUIRES VERIFICATION] items

- [REQUIRES VERIFICATION] Live-boot success proof on a real configured environment (valid secrets in a real env; daemon starts). Needed before any deploy consideration; not available in this dispatch by design.
- [REQUIRES VERIFICATION] Post-commit rollback path (`git revert c7c82f6` + untracked-additions deletion) — plan Section 3.6 governs; not exercised here.
- [REQUIRES VERIFICATION] Security Agent re-review of the committed Group-3 state per plan Section 6 routing — required before any deploy consideration; this QA verdict does not substitute for it.
- No unverifiable acceptance criterion is treated as passing; every Group-3 criterion has executed evidence.

## 13. Release recommendation and smoke-check suggestions

- Recommendation: **Ready for Release candidate** at the Group-3 gate level — with the standing routing conditions in Section 12 (Security re-review, then founder decision on deploy/CLINK items per plan Section 6). QA evidence supports the release decision; it does not authorize deployment. No deployment authority is claimed or exercised.
- Smoke-check suggestions for DevOps & Release (post-deploy verification, QA does not touch production): verify boot succeeds with valid secrets configured in the real environment; verify HTTP 503 rail_not_configured behavior on the pay route when no rail is wired (Group 2 surface); verify a missing-secret boot returns non-zero with FATAL on stderr before any port binds.

## 14. Recommended next handoff

1. Security Agent — re-review of Group 3 committed state `c7c82f6` (plan Section 6 routing).
2. Founder — decision on deploy / CLINK wiring items (plan Section 6, Section 8); F-SEC-04 remains founder-gated and untouched.
3. Repository Steward — boundary-commit sweep confirmation (c7c82f6) at close-out.

## 15. Conditions (non-blocking, carried with the verdict)

1. Security Agent re-review is required before any deploy consideration (plan routing; not superseded by this QA verdict).
2. Live-boot success-path proof on a real configured environment is outstanding and must be completed before production use.
3. The Group-3 gate is verified on the committed artifact `c7c82f6`; any further tree changes require re-verification.

## 16. Findability footer

- File existence: this verdict exists at `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-fix-g3-qa-verdict.md`; checkpoint exists at `...\checkpoint-wp-fix-g3-qa-2026-09-28.md` (session id wp-fix-g3-qa-2026-09-28, written as the FIRST write before any command); plan exists at `...\wp-fix-plan-2026-09-28.md`; implementation report at `...\wp-fix-g3c-report.md`.
- One grep round-trip over the changed surfaces: `rg -n "generateSecretKey|randomBytes|ephemeralKeyHex" src/lib/config.ts src/lib/nfc/verifier.ts src/lib/registrar.ts` in `C:\Users\ov1kn\satnamd` returns **0 matches** (`RG_EXIT=1`). Companion keep-proof: `bytesToHexLocal` present at registrar.ts lines 18 and 58 (AMENDMENT-345 honored).
- Marker quoted: WP-FIX-PLAN-2026-09-28. AMENDMENT-345-2026-09-28 and AMENDMENT-AC32-2026-09-28 both verified in force and honored in the artifact.
- Deletion disposition: N/A (QA performed no deletions).
- Preserve artifact: N/A (QA performed no code writes; baseline and boundary commits untouched).
- Commit evidence: **no commit created** — QA does not commit. No push, no install, no live contact. `.env` never opened.

---

## Required Output Format

**Objective.** Independently verify fix-plan Group 3 (F-SEC-03 fail-closed boot) at commit `c7c82f6` in `C:\Users\ov1kn\satnamd`: artifact identity and allow-list scope, tsc, full vitest suite, AC-3.3 grep zero, my own boot-with-empty-env proof, and code-read of the three changed src files — read-only plus local test runs, with raw outputs recorded and a verdict file produced.

**Inputs used.** The 821-line amended plan (read in full; Group 3 at lines 462-774; AMENDMENT-345 and AMENDMENT-AC32 in the footer), the 220-line g3c implementation report (read in full, context only), my own git queries, tsc/vitest/rg runs, a fresh spawned boot proof, full-file reads of all six allow-listed files, and raw outputs captured in this dispatch. `.env` was never opened, printed, or copied.

**What you found, drafted, or changed.** Artifact identity confirmed (HEAD = `c7c82f66ac8f1ef98ac644720ab35f239eb10762`, clean tree, exactly the six allow-listed paths, preserve chain intact). AC-3.1 PASS (`TSC_EXIT=0`). AC-3.2 PASS (`VITEST_EXIT=0`; 7 files / 93 tests; wp06 8/8). AC-3.3 PASS (`RG_EXIT=1`, zero matches). Manual boot proof PASS (spawn PID 45532, `EXIT_CODE=1`, `FATAL SATNAMD_TOKEN is required` on stderr, process-gone, port 7778 free before and after). AC-3.4 PASS by full code-read: config.ts, verifier.ts, registrar.ts all throw instead of warn-and-continue; no ephemeral key generation remains; AMENDMENT-345 (`bytesToHexLocal` kept, used at line 58) and AMENDMENT-AC32 (assertion at wp06:86) honored. All observed child PIDs verified gone; no lingering processes or sockets. Verdict file written.

**Assumptions and conflicts.** No conflicts. I assumed the plan's amended text (AMENDMENT-345, AMENDMENT-AC32) is the governing acceptance criteria — both are verified honored in the artifact. No executor numbers were copied; all evidence is from my own runs.

**Claims requiring verification.** Live-boot success path on a real configured environment; post-commit rollback path; Security Agent re-review per plan routing (Section 12).

**Risks, blockers, or dependencies.** No blockers. No installs, no dependency or config changes were made. Residual open items per plan Section 9 (F-SEC-04 founder-gated; payment-success coverage suspended until the CLINK rail) are unchanged and outside this group.

**Recommended next action.** Security Agent re-review of `c7c82f6`, then founder decision on deploy/CLINK items (plan Section 6 routing); Repository Steward boundary-commit sweep at close-out.

**Founder approval required: Yes/No.** No — this is the independent QA verification step already routed by the approved plan (Section 6); it creates no commit and touches no protected surface. Deployment, live contact, and any real-environment success-path proof remain founder-gated.
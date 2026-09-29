---
type: review
date: 2026-09-28
project: satnam-v0.2
status: complete
tags: [satnam, qa-verdict, f-sec-01, f-sec-02, fail-closed, n424, wp-fix-g12-qa]
---

# QA Verdict — WP Fix Groups 1+2 (F-SEC-02, F-SEC-01)

- Session id: `wp-fix-qa-2026-09-28`
- Plan id: `28-plan-n424-mfa-lnbits-removal` (WP-FIX-PLAN-2026-09-28, Groups 1 and 2)
- Checkpoint: `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\checkpoint-wp-fix-qa-2026-09-28.md`
- Checkpoint line quoted per instruction: `- Last completed step: 11 (challenge endpoint capture (g): server spawned (WRAPPER_PID=49896, LISTENER_PID=8124), SERVER_READY=True, POST /agent/nfc-challenge -> PROPS=ok,challengeId,sessionId,challengeHex,expiresAt,expiresAtIso; HAS_DEMO=False; EXACT_MATCH=True; BODY captured; reaped (BEFORE_ALIVE=True -> AFTER_ALIVE=False, PORT_FREE=True); orphan scan: only pre-existing om-mcp PIDs remain, no satnamd process; wp01 dedicated run 11/11 VITEST_WP01_RAW_EXIT=0 for AC-1.2)`

## Verdict

**PASS-WITH-CONDITIONS**

All ten acceptance criteria for Groups 1 and 2 (AC-1.1 through AC-1.5, AC-2.1 through AC-2.5) PASS with executed, recorded evidence on the identified artifact (commit `5ff48e3cbd963a242f87dabb866c7f8f8216a3e7`, HEAD, working tree clean). The verdict carries non-gating conditions and one `[REQUIRES VERIFICATION]` item listed below; none of them blocks the criteria as written.

## Artifact identity verified

- HEAD = `5ff48e3cbd963a242f87dabb866c7f8f8216a3e7` — `fix(satnamd): fail-closed pay when no rail configured (F-SEC-01) [28-plan-n424-mfa-lnbits-removal]`, parent `b977e4c9531242963a5a2ea212a9725c9ad98d4e`
- `b977e4c` — `fix(satnamd): remove demo mock tag response and generator (F-SEC-02) [28-plan-n424-mfa-lnbits-removal]`, parent `6fcc14f6d98d14c0aa4b8eb95f403e0c55185e37` (preserve baseline)
- Chain matches the implementation report: `5ff48e3` → `b977e4c` → `6fcc14f`; `git status --porcelain` empty (clean tree)
- Commit b977e4c file set (git show --name-status): exactly the 4 stated paths — `D scripts/mock-nfc-tap.ts`, `M src/index.ts`, `M src/lib/nfc/verifier.ts`, `M tests/wp01-gate.test.ts` (4 files changed, 6 insertions(+), 27 deletions(-))
- Commit 5ff48e3 file set: exactly the 2 stated paths — `M src/lib/paymentBroker.ts`, `M tests/wp04-payment-broker.test.ts` (2 files changed, 41 insertions(+), 40 deletions(-))
- Tree state: `git ls-tree -r --name-only 5ff48e3` confirms `scripts/mock-nfc-tap.ts` absent; `scripts/live-wp04-test.mjs` and `scripts/mock-lnbits.ts` remain (both explicitly out of scope per plan Section 8)

## Test plan executed (criterion-to-test mapping)

| Criterion | Verification executed | Result |
|---|---|---|
| AC-1.1 tsc --noEmit exits 0 | `.\node_modules\.bin\tsc.cmd --noEmit` | PASS — TSC_RAW_EXIT=0, no diagnostics |
| AC-1.2 wp01 gate passes | `.\node_modules\.bin\vitest.cmd run tests/wp01-gate.test.ts` | PASS — 1 file, 11/11, VITEST_WP01_RAW_EXIT=0 |
| AC-1.3 full suite passes | `.\node_modules\.bin\vitest.cmd run` | PASS — 6 files, 85/85, VITEST_FULL_RAW_EXIT=0 |
| AC-1.4 grep zero (mock tag surfaces) | `rg -n "generateMockTagResponse\|_demo_mockTagResponse\|_demo_note" src tests` | PASS — 0 matches, RG_D1_EXIT=1 |
| AC-1.5 response capture, no demo field | Spawned server (test env), `Invoke-RestMethod -Method Post http://127.0.0.1:7778/agent/nfc-challenge` | PASS — PROPS=ok,challengeId,sessionId,challengeHex,expiresAt,expiresAtIso; HAS_DEMO=False; EXACT_MATCH=True |
| AC-2.1 tsc --noEmit exits 0 | Same tsc run as AC-1.1 | PASS — TSC_RAW_EXIT=0 |
| AC-2.2 wp04 passes | `.\node_modules\.bin\vitest.cmd run tests/wp04-payment-broker.test.ts --reporter=verbose` | PASS — 14/14 incl. the three `rail_not_configured 503` tests, VITEST_WP04_RAW_EXIT=0 |
| AC-2.3 targeted fail-closed proof | Dedicated wp04 tests (verbose names captured) + test-code read | PASS — valid request with no rail → `rail_not_configured` 503; `_isAlreadyPaidForTests(h)` false; replay still refused |
| AC-2.4 grep zero (mock rail patterns) | `rg -n "LNBITS_MOCK\|Number.MAX_SAFE_INTEGER\|deterministic preimage\|isMock" src/lib/paymentBroker.ts` | PASS — 0 matches, RG_E1_EXIT=1; src-wide variant also 0 matches, RG_E2_EXIT=1 |
| AC-2.5 code-read gate order | Read `src/lib/paymentBroker.ts` lines 110-149, 330-419 | PASS — `isRailConfigured()` returns false (lines 133-135); rail gate 6.5 (lines 384-387) sits after idempotency (377-382) and before balance check 7 (389-397) and pay call 8 (413-414) |

## Full test inventory run

- `tsc --noEmit`: exit 0, no output (clean)
- `vitest run tests/wp01-gate.test.ts`: 1 file passed (1), 11 tests passed (11), exit 0
- `vitest run tests/wp04-payment-broker.test.ts --reporter=verbose`: 1 file passed (1), 14 tests passed (14), exit 0 — verbose names include `valid request but no rail configured → rail_not_configured 503 (fail-closed)`, `different hashes, no rail → both refused rail_not_configured 503`, `amount at cap but no rail → rail_not_configured 503`, plus all unchanged policy tests (approval_required 401, unauthorized 403, over_budget 403, invoice_expired 400, expired 401, invalid_bolt11 400, invalid provider 400)
- `vitest run` (full): 6 files passed (6), 85 tests passed (85), exit 0 — wp01 11, wp02 11, wp03 24, wp03-f1-fix 7, wp04 14, wp05 18

## Per-criterion verdicts

Every criterion above is **Pass** with the evidence reference in the mapping table. No criterion is Fail. No criterion is Unverifiable.

## Environment record

- OS: Windows (win32), PowerShell 7.6.6, git repo `C:\Users\ov1kn\satnamd`
- Toolchain: `node_modules\.bin\tsc.cmd`, `node_modules\.bin\vitest.cmd` (vitest v3.2.7 per run banner), `rg`, `Invoke-RestMethod`, `Start-Process` (pwsh)
- Configuration class under test: test-only synthetic secrets set as process env (token 64 "a"s, verifier key 64 "b"s, PIN hash bcrypt test vector `$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy`, registrar seckey 64 "c"s) — dotenv cannot override already-present keys; `C:\Users\ov1kn\satnamd\.env` never opened, printed, or passed to any command
- Sandbox posture: local-only; no push, no install, no live contact; test server bound to 127.0.0.1:7778, spawned and reaped within this session

## Regression sweep results

Full suite 85/85 green at the current tree (both Group-1 and Group-2 commits applied). The unchanged policy tests in wp04 remain green, proving the rail gate's post-policy placement did not disturb pre-gate checks. wp01 11/11 green proves the inline-HMAC test rewrite (Group 1) preserved NFC verifier coverage.

## Security-relevant test results

- F-SEC-02 (demo mock tag response): response-capture proof — POST to `/agent/nfc-challenge` returns exactly `ok,challengeId,sessionId,challengeHex,expiresAt,expiresAtIso`; `HAS_DEMO=False`; no verifier-key material in the response (generator deleted from `src/lib/nfc/verifier.ts`; `_demo_*` fields deleted from `src/index.ts`; grep zero across `src tests`)
- F-SEC-01 (fail-closed pay): dedicated unit tests prove a valid request with no rail configured returns `rail_not_configured` with statusCode 503, records no dedup entry, and rejects replay the same way; code-read proves `isRailConfigured()` is the single false flip point and the gate precedes balance and pay execution; no `LNBITS_MOCK`, `Number.MAX_SAFE_INTEGER`, `isMock`, or deterministic-preimage fallback remains in `src`
- Secrets hygiene: no secret values in any test output, log tail, or this report; test env values are synthetic

## Failures

- Change-caused: none. All executed checks passed.
- Pre-existing observations (not caused by this change, recorded separately): registrar boot warning `[registrar] SATNAMD_REGISTRAR_PUBKEY does not match seckey-derived pubkey - using derived` (informational, non-fail-open, test env has no pubkey var; matches the G12 report). Stale comment at `paymentBroker.ts` lines 176-177 ("else derive deterministic mock") — comment-only remnant; the functional branch returns `lnbits_preimage_missing` (line 197). The degraded-proceed balance-fetch log path (lines 394-397) is present but unreachable while no rail is configured because the rail gate refuses first (plan Section 8 adjacent observation).

## Flakiness observed

None. All runs were deterministic across the suite and dedicated runs (two full-suite runs in separate sessions both 85/85; wp04 14/14 twice).

## Coverage statement

What was tested: commit existence/file sets, tsc, full vitest suite, both dedicated wp01/wp04 files, deletion greps (plan commands plus a src-wide variant), fail-closed unit behavior, rail gate code-read, and a live challenge-endpoint response capture with server spawn/reap and port-free verification.

What was not tested, and why: (1) HTTP-level pay-route 503 pass-through was not live-tested — the pay route is not exercised by the suite and the plan forbids touching it; the pass-through is code-read-proven at `src/index.ts` line 367 (unchanged mapping of `payWithPolicy` statusCode). (2) Payment-success paths (already_paid dedup, real-preimage success) are suspended by design until a rail exists (plan Section 9). (3) `scripts/live-wp04-test.mjs` content was not read — it is out of scope (F-SEC-13, plan Section 8); tree existence confirmed. (4) Group 3 (F-SEC-03 fail-closed boot) is not part of this verification; config.ts is still the pre-Group-3 warn-and-continue version, which is the expected sequenced state.

## Known limitations and [REQUIRES VERIFICATION] items

- `[REQUIRES VERIFICATION]` HTTP-level 503 surface of the pay route: guaranteed by the unchanged route mapping (code-read), unit-proven at the broker level, but not proven by a live HTTP pay-route call. A route-level test could be added in the CLINK wiring group.
- `[REQUIRES VERIFICATION]` `scripts/live-wp04-test.mjs` (F-SEC-13) is now a broken consumer of the deleted `_demo_mockTagResponse`; per plan Section 8 it blocks no gate and is routed to the CLINK/deployment-artifacts group for review, fix, or retire.
- `[REQUIRES VERIFICATION]` Payment-success coverage remains suspended until a rail is wired (plan Section 9); the code paths remain and their behavioral tests resume in the CLINK group. This is a test-coverage gap, not a fail-open.

## Conditions attached to this verdict (non-gating)

1. Stale comment at `src/lib/paymentBroker.ts` lines 176-177 still says "else derive deterministic mock" — no functional mock path remains (verified: line 196-198 returns `lnbits_preimage_missing`; greps zero). Recommend the CLINK/deployment-artifacts group remove the stale comment; it does not affect any acceptance criterion as written.
2. `scripts/live-wp04-test.mjs` (F-SEC-13, Low) remains a broken consumer and must be reviewed/fixed/retired before staging, per the assessment's staging condition and plan Section 8.
3. The degraded-proceed balance-fetch path (`paymentBroker.ts` lines 394-397) is unreachable while no rail is configured; it dies with the LNbits removal in the CLINK group per plan Section 8.
4. Group 3 (F-SEC-03 fail-closed boot) remains to be executed per plan Section 6 sequencing; this verdict covers Groups 1 and 2 only.

## Release recommendation

**Ready for Release candidate** for Groups 1 and 2 at the local gate level (all acceptance criteria passed with executed evidence). This is evidence for the release decision; it does not authorize deployment. Per plan sequencing, the next steps are: Security Agent re-review, then Group 3 dispatch, then founder gate on deploy/CLINK items. Production smoke checks for DevOps & Release (post-deploy, when authorized): (1) POST `/agent/nfc-challenge` returns exactly the six fields with no `_demo` key; (2) any POST to the pay route returns HTTP 503 with `rail_not_configured` while no rail is configured; (3) no `LNBITS_MOCK`/mock-preimage behavior in logs.

## Recommended next handoff and founder approval requirement

Next handoff: Security Agent re-review of the Groups 1+2 evidence package, then Implementation Group 3 (F-SEC-03 fail-closed boot) per plan Section 6. Founder approval required: No for local QA evidence; Yes for any deploy, push, live contact, or CLINK wiring (plan Sections 8 and 9 remain founder-gated).

## Commit evidence

No commit was created by QA. This session made no git writes, no pushes, no branch operations. QA's only writes are the checkpoint file and this verdict in the planning folder. Deletion disposition: N/A (QA performed no deletions). Preserve artifact: N/A (QA performed no edits; preserve baseline `6fcc14f` and both boundary commits verified intact).

## Modality

Text-only, Tier 0. No image, screenshot, chart, diagram, or video source was used. No vision model was invoked.

## Findability footer

- File existence: this verdict exists at `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-fix-g12-qa-verdict.md` (confirmed by successful write). Checkpoint exists at `...\28-plan-n424-mfa-lnbits-removal\checkpoint-wp-fix-qa-2026-09-28.md` (FIRST WRITE of the session, before any command; session id `wp-fix-qa-2026-09-28`, plan id `28-plan-n424-mfa-lnbits-removal`, childPids `[49896, 8124]` recorded at spawn and reaped with evidence).
- One grep round-trip over `C:\Users\ov1kn\satnamd\src` and `tests` for the fail-closed surface: `rg -n "isRailConfigured|rail_not_configured|lnbits_preimage_missing" src tests` → RG_ROUNDTRIP_EXIT=0, 11 matches: `src\lib\paymentBroker.ts` lines 133, 197, 385, 386 (helper, preimage-missing refusal, gate) and `tests\wp04-payment-broker.test.ts` lines 129, 136, 145, 150, 160, 161, 164, 171 (three rail_not_configured tests). The deletion greps (AC-1.4, AC-2.4) return zero on the removed surfaces (recorded above).

## Required output fields (AGENTS.md)

**Objective:** Independently verify fix-plan Groups 1 and 2 (F-SEC-02 demo mock tag response deletion, F-SEC-01 fail-closed pay) at commit `5ff48e3` with QA's own commands and evidence.

**Inputs used:** Amended fix plan `wp-fix-plan-2026-09-28.md` (full, 825 lines), implementation report `wp-fix-g12-report.md` (full, 198 lines, context only), security assessment `wp-satnamd-sec-assessment.md` lines 83/85, on-disk reads of `src/lib/config.ts` (34 lines) and `src/lib/paymentBroker.ts` (three regions), read-only git queries, local toolchain runs. `.env` never opened.

**What you found, drafted, or changed:** All ten acceptance criteria passed with executed evidence; the artifact is the identified commits with clean tree; challenge endpoint returns exactly six fields with no demo field; fail-closed pay returns `rail_not_configured` 503 via dedicated tests and gate-order code-read; deletion greps zero; full suite 85/85. Wrote checkpoint and verdict files only.

**Assumptions and conflicts:** No plan-vs-reality conflict arose. Assumed the amended AC-1.5 command (AMENDMENT-AC15, `-Method Post`) is operative; QA ran the corrected command and reproduced the expected shape independently. Assumed plan Section 8 out-of-scope items remain untouched (confirmed: `live-wp04-test.mjs` and `mock-lnbits.ts` still in tree).

**Claims requiring verification:** Listed above (HTTP-level 503 pass-through, live-wp04-test.mjs disposition, suspended success coverage).

**Risks, blockers, or dependencies:** None blocking. Group 3 is next per plan sequencing; deploy/CLINK remain founder-gated.

**Recommended next action:** Security Agent re-review of this evidence package, then Group 3 dispatch, then founder gate for deploy/CLINK items.

**Founder approval required:** No for this QA evidence.
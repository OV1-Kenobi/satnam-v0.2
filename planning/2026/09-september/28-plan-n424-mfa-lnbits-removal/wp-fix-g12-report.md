---
type: report
date: 2026-09-28
project: satnam-v0.2
status: complete
tags: [satnam, fix-plan, f-sec-01, f-sec-02, implementation, n424, wp-fix-g12]
---

# WP Fix Groups 1+2 (F-SEC-02, F-SEC-01) — Implementation Report (Resume)

- Session id: `wp-fix-g12-2026-09-28`
- Plan id: `28-plan-n424-mfa-lnbits-removal` (WP-FIX-PLAN-2026-09-28, Groups 1 and 2)
- Disposition: **COMPLETED** — Group 1 closed at resume (amended AC-1.5 re-run + boundary commit); Group 2 (F-SEC-01 fail-closed pay) executed verbatim and gated; both boundary commits taken. No push.
- Checkpoint: `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\checkpoint-wp-fix-g12-2026-09-28.md`
- Checkpoint line quoted per instruction: `- Last completed step: Step 7 (Part B gate: tsc 0, wp04 14/14, full suite 85/85, AC-2.4 grep zero, AC-2.5 code-read; Group-2 boundary commit 5ff48e3cbd963a242f87dabb866c7f8f8216a3e7 created; working tree clean) — 2026-09-28. Step 8 (report wp-fix-g12-report.md) IN PROGRESS.`

## Objective

Resume the verified fix plan at the Group-1 gate that was stopped by the founder dispatch stop rule (AC-1.5 command could not be applied as written; plan since amended by AMENDMENT-AC15-2026-09-28). Close Group 1 (re-verify on-disk state, re-run the corrected AC-1.5 command, re-confirm tsc/vitest, take the Group-1 boundary commit), then execute Group 2 (F-SEC-01 fail-closed pay) verbatim from the plan, run its gate, and take the Group-2 boundary commit. Local-only: no push, no install, no live contact; `C:\Users\ov1kn\satnamd\.env` never opened.

## Inputs used

- Fix plan (read in full, 825 lines, including AMENDMENT-AC15-2026-09-28 footer): `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-fix-plan-2026-09-28.md`
- Prior checkpoint (read in full): `...\checkpoint-wp-fix-g1-2026-09-28.md`
- Prior G1 report (read in full, 134 lines): `...\wp-fix-g1-report.md`
- On-disk reads (Group-2 allow-listed files, read fully): `src\lib\paymentBroker.ts` (458 lines), `tests\wp04-payment-broker.test.ts` (192 lines)
- Read-only git queries and local toolchain (tsc/vitest/tsx via `node_modules\.bin`, rg, Invoke-RestMethod) in `C:\Users\ov1kn\satnamd`
- `.env` was never opened, printed, copied, or passed to any command.

## Part A — Group 1 closed

### A.1 On-disk state verified against G1 report

- HEAD = `6fcc14f6d98d14c0aa4b8eb95f403e0c55185e37` (unchanged) — matches G1 report.
- `git status --porcelain` showed exactly the 4 allow-listed paths (3 modified, 1 deleted): `M src/index.ts`, `M src/lib/nfc/verifier.ts`, `M tests/wp01-gate.test.ts`, `D scripts/mock-nfc-tap.ts` — matches G1 report.

### A.2 Corrected AC-1.5 re-run (amended command)

Started the local test server (`node_modules\.bin\tsx.cmd src/index.ts`) with the plan's valid test env (token = 64 "a"s, verifier key = 64 "b"s, PIN hash = `$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy`, registrar seckey = 64 "c"s). Ran the amended command exactly:

```powershell
$r = Invoke-RestMethod -Method Post -Uri http://127.0.0.1:7778/agent/nfc-challenge -Headers @{ Authorization = "Bearer $('a' * 64)" }
$r.PSObject.Properties.Name -join ","
```

Raw result:

```
PROPS=ok,challengeId,sessionId,challengeHex,expiresAt,expiresAtIso
HAS_DEMO=False
EXACT_MATCH=True
BODY={"ok":true,"challengeId":"982b2074-4229-4fa5-891f-f845b27a43b3","sessionId":"d167134f-a151-4a7a-837f-4a13d5139f4f","challengeHex":"90399cb6ede954e8a2fc9ec761872301913eaea3a0e25d188f47bb7661d996a9","expiresAt":1790568527883,"expiresAtIso":"2026-09-28T04:08:47.883Z"}
```

AC-1.5 PASS. The response property list is exactly `ok,challengeId,sessionId,challengeHex,expiresAt,expiresAtIso`, contains no `_demo` key, and no verifier-key material (no HMAC output field remains by construction after the Group-1 deletion).

Resource Hygiene record (A.2): server spawned via cmd/tsx; harness killed the pwsh wrapper, the node listener survived as PID 34488. Recorded in checkpoint at spawn (`childPids: [34488]`). Reaped with `Stop-Process -Force`; verified `BEFORE_ALIVE=True` → `AFTER_ALIVE=False`; `PORT_FREE=True` on 127.0.0.1:7778. Post-reap scans for `node.exe`/`cmd.exe` with `satnamd|tsx|src[\\/]index\.ts` in command line found only pre-existing Obsidian Mind MCP infrastructure (`om-mcp.ts`, PIDs 49496/24432/41228/57648/41916) — NOT spawned by this session and untouched. No satnamd server process remained.

### A.3 Re-confirmed gate + Group-1 boundary commit

- AC-1.1 `.\node_modules\.bin\tsc.cmd --noEmit` → `TSC_EXIT=0` **PASS**
- AC-1.2 `.\node_modules\.bin\vitest.cmd run tests/wp01-gate.test.ts` → `Test Files 1 passed (1)`, `Tests 11 passed (11)`, `VITEST_WP01_EXIT=0` **PASS**
- AC-1.3 `.\node_modules\.bin\vitest.cmd run` → `Test Files 6 passed (6)`, `Tests 85 passed (85)` (wp01 11, wp02 11, wp03 24, wp03-f1-fix 7, wp04 14, wp05 18), `VITEST_FULL_EXIT=0` **PASS**
- AC-1.4 `rg -n "generateMockTagResponse|_demo_mockTagResponse|_demo_note" src tests` → `RG_AC14_EXIT=1`, zero matches **PASS** (known out-of-scope exception `scripts\live-wp04-test.mjs` is outside the searched `src tests` surfaces, per plan Section 1.5/8)
- AC-1.5 corrected command re-run → **PASS** (above)

Group-1 boundary commit created (founder-directed per dispatch):

```
b977e4c9531242963a5a2ea212a9725c9ad98d4e
fix(satnamd): remove demo mock tag response and generator (F-SEC-02) [28-plan-n424-mfa-lnbits-removal]
```

Commit contains exactly the 4 allow-listed paths (`4 files changed, 6 insertions(+), 27 deletions(-)`, `delete mode 100644 scripts/mock-nfc-tap.ts`). Working tree clean after commit.

## Part B — Group 2 (F-SEC-01 fail-closed pay) — executed verbatim

### B.1 File allow-list honored (strict)

Only `src\lib\paymentBroker.ts` and `tests\wp04-payment-broker.test.ts` were edited. `src\index.ts` was NOT touched (plan Section 2.3 explicitly excludes it; the pay route already surfaces `statusCode` from `payWithPolicy`). Verified via `git status --porcelain` before commit: only the 2 allow-listed paths.

### B.2 Verbatim edit steps applied (13/13)

- Step 2.4.1 — header comment: `*  - configured rail balance sufficient (no rail is configured today; pay refuses fail-closed)` ✓
- Step 2.4.2 — `isRailConfigured(): boolean { return false; }` helper inserted after `getLnbitsConfig`, before `lnbitsGetBalance`, with the plan's exact comment block (LNbits removal / CLINK pending / single flip point) ✓
- Step 2.4.3 — balance bypass removed: `if (!adminKey) return { ok: false, reason: "no_rail_configured" }; // fail-closed: never assume sufficient` ✓
- Step 2.4.4 — mock-success branch (isMock / LNBITS_MOCK / deterministic preimage) deleted exactly ✓
- Step 2.4.5 — deterministic preimage fallback replaced with `return { ok: false, reason: "lnbits_preimage_missing" };` ✓
- Step 2.4.6 — rail gate inserted inside `payWithPolicy` immediately after the idempotency block, before the balance check: `if (!isRailConfigured()) return { ok: false, reason: "rail_not_configured", details: "no payment rail configured; pay refused until the CLINK rail is wired", statusCode: 503 };` ✓
- Step 2.4.7 — comment `// 7) balance check (only reached when a rail is configured)` ✓
- Step 2.4.8 — comment `// 8) pay via configured rail (LNbits transition code; CLINK pending)` ✓
- Step 2.4.9 — dead `Number.MAX_SAFE_INTEGER` guard removed: `if (bal.ok && bal.balanceSats < parsed.amountSats)` ✓
- Step 2.4.10 — test header `* WP-04 Payment Broker — mandate-gated pay (fail-closed; no rail configured -> 503)` ✓
- Step 2.4.11 — replaced "valid small invoice → paid … replay → already_paid 409" block with the plan's `rail_not_configured 503` test (asserts reason, statusCode, `_isAlreadyPaidForTests` false, replay still refused) ✓
- Step 2.4.12 — replaced "different hash with same session → paid independently" block with the plan's "different hashes, no rail → both refused" test ✓
- Step 2.4.13 — replaced "amount exactly at cap (500) → allowed" block with the plan's "amount at cap but no rail → rail_not_configured 503" test ✓

Unchanged per plan instruction: the remaining policy tests (approval_required 401, unauthorized 403, over_budget 403, invoice_expired 400, expired capability 401, invalid_bolt11 400, invalid provider 400) — they exercise checks that run before the rail gate. `createHash` import kept (still used by `hashFor`). No other test touched.

### B.3 Group-2 gate — commands run and raw results

- AC-2.1 `.\node_modules\.bin\tsc.cmd --noEmit` → `TSC_EXIT=0` **PASS**
- AC-2.2 `.\node_modules\.bin\vitest.cmd run tests/wp04-payment-broker.test.ts` → `Test Files 1 passed (1)`, `Tests 14 passed (14)`, `VITEST_WP04_EXIT=0` **PASS** — the three new `rail_not_configured 503` tests AND all unchanged policy tests green
- AC-2.3 Targeted fail-closed proof — satisfied by the three new unit tests: valid request with no rail returns `rail_not_configured` with statusCode 503, `_isAlreadyPaidForTests(h)` stays false (no payment, no dedup entry), replay same hash still refused 503. Test output confirms no `[payment] paid`/balance-check log lines fired (gate refuses before balance/pay). Recorded in this ledger. **PASS**
- AC-2.4 `rg -n "LNBITS_MOCK|Number.MAX_SAFE_INTEGER|deterministic preimage|isMock" src/lib/paymentBroker.ts` → `RG_AC24_EXIT=1`, zero matches **PASS**
- AC-2.5 Code-read proof — `isRailConfigured()` returns `false` (only rail state today); the rail gate (step 6.5) sits before the balance check (step 7) and the pay call (step 8) in `payWithPolicy`. Verified in the diff (see B.2). **PASS**
- No-regression: full suite `.\node_modules\.bin\vitest.cmd run` → `Test Files 6 passed (6)`, `Tests 85 passed (85)`, `VITEST_FULL_EXIT=0` **PASS** (plan's Group-2 gate names tsc/wp04/grep; full suite run additionally to prove no regression in other groups' files).

Group-2 boundary commit created (founder-directed per dispatch):

```
5ff48e3cbd963a242f87dabb866c7f8f8216a3e7
fix(satnamd): fail-closed pay when no rail configured (F-SEC-01) [28-plan-n424-mfa-lnbits-removal]
```

Commit contains exactly the 2 allow-listed paths (`2 files changed, 41 insertions(+), 40 deletions(-)`). Working tree clean after commit (`git status --porcelain` empty).

## Preserve artifact and commit evidence

- Preserve baseline: `6fcc14f6d98d14c0aa4b8eb95f403e0c55185e37` (confirmed HEAD at start; original clean snapshot) — preserved.
- Group-1 boundary commit: `b977e4c9531242963a5a2ea212a9725c9ad98d4e` (F-SEC-02 deletion).
- Group-2 boundary commit: `5ff48e3cbd963a242f87dabb866c7f8f8216a3e7` (F-SEC-01 fail-closed pay).
- Both boundary SHAs are founder-directed (dispatch: "take the Group-1 boundary commit", "After the Group-2 gate, take its boundary commit"). No push occurred; no remote operation ran.

## Rollback (as written in the plan, not executed)

- Group 1 post-commit: `git revert b977e4c9531242963a5a2ea212a9725c9ad98d4e`.
- Group 2 post-commit: `git revert 5ff48e3cbd963a242f87dabb866c7f8f8216a3e7`.

## Assumptions

1. The plan's Section 2.2 on-disk evidence matched the repository exactly for both files (verified by full reads before editing; both files matched the plan's line-level targets).
2. The G1 report's claimed post-edit tree state was accurate (verified in A.1 before any further action).
3. The amended AC-1.5 command (AMENDMENT-AC15-2026-09-28, `-Method Post`) is the operative acceptance command for AC-1.5 at resume; the G1 report's recommendation (amend the command) was accepted by the Engineering Lead's amendment, so the gate closed without further escalation.
4. The three replaced wp04 `it` blocks were the only tests exercising the mock-success path; the full-suite green run confirms no other test depended on removed behavior.
5. Deleted material (Group 1) is fully recoverable from the preserve baseline; deletion disposition delete-from-repo per plan Section 4.

## Claims requiring verification

- `[REQUIRES VERIFICATION]` AC-2.3's "no dedup entry" assertion is proven by unit test at the broker level (`_isAlreadyPaidForTests` false); the HTTP-level route behavior (503 surface via `statusCode`) is guaranteed by the unchanged route mapping at `src\index.ts` line 367 (read in G1), but no live HTTP pay-route test was run — the route is not exercised by the suite, and the plan forbids touching it. QA may add a route-level test in the CLINK group.
- `[REQUIRES VERIFICATION]` Payment-success coverage (already_paid dedup and real-preimage success) remains suspended until a rail exists — a known test-coverage gap per plan Section 9, not a fail-open.
- `[REQUIRES VERIFICATION]` `scripts\live-wp04-test.mjs` (F-SEC-13) remains a broken consumer of the deleted `_demo_mockTagResponse`; per plan Section 8 it blocks no gate and is routed to the CLINK/deployment-artifacts group.

## Known limitations / pre-existing observations

- Server boot emitted the pre-existing informational warning `[registrar] SATNAMD_REGISTRAR_PUBKEY does not match seckey-derived pubkey - using derived` (test env has no pubkey env var; non-fail-open, noted in G1 report and plan Section 3.4 note).
- Group 2 leaves `getLnbitsConfig`, `lnbitsGetBalance`, and `lnbitsPayInvoice` (transition code) in place; per plan they die with the CLINK wiring / deployment-artifacts groups (plan Section 8.2). The degraded-proceed balance-fetch path (lines ~391-394) is unreachable while no rail is configured because the rail gate refuses first (plan Section 8 adjacent observation).
- No unrelated test failures observed; full suite green in both gate runs.

## Security-sensitive areas touched

- `src\lib\paymentBroker.ts` — payment path; mock/fallback preimage removal is a fail-closed security hardening (F-SEC-01). No secrets, keys, or credentials added; no logging change; `getLnbitsConfig` key handling unchanged (admin key never logged).
- `tests\wp04-payment-broker.test.ts` — test-only synthetic secrets (unchanged test constants).
- `.env` never opened; server for AC-1.5 ran with explicit test env values (dotenv could not override already-present keys).

## Dependency / configuration changes

None. No dependency, lockfile, script, or configuration change in either group (plan Section 7 confirmed). No install ran.

## Migration / deployment implications

None. Both groups are local code changes; no migration. Deploy, push, live contact, and CLINK wiring remain explicitly out of scope and founder-gated.

## Verification instructions for Test & QA

In `C:\Users\ov1kn\satnamd` (local-only):

1. `git log --oneline -3` → expect `5ff48e3` (Group 2), `b977e4c` (Group 1), `6fcc14f` (baseline).
2. `.\node_modules\.bin\tsc.cmd --noEmit` → exit 0.
3. `.\node_modules\.bin\vitest.cmd run` → 6 files / 85 tests passed.
4. `.\node_modules\.bin\vitest.cmd run tests/wp04-payment-broker.test.ts` → 14 tests passed including the three `rail_not_configured 503` tests.
5. `rg -n "generateMockTagResponse|_demo_mockTagResponse|_demo_note" src tests` → zero matches.
6. `rg -n "LNBITS_MOCK|Number.MAX_SAFE_INTEGER|deterministic preimage|isMock" src/lib/paymentBroker.ts` → zero matches.
7. Code-read: `isRailConfigured()` returns `false`; rail gate precedes balance check and pay call in `payWithPolicy`.
8. Optional live AC-1.5 re-run per AMENDMENT-AC15 (server with test env, `-Method Post`, bearer 64 "a"s) — see A.2 for expected output shape.

## Findability footer

- File existence: this report exists at `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-fix-g12-report.md` (confirmed by successful write). Checkpoint exists at `...\28-plan-n424-mfa-lnbits-removal\checkpoint-wp-fix-g12-2026-09-28.md` (FIRST WRITE of the session, before any command; session id `wp-fix-g12-2026-09-28`, plan id `28-plan-n424-mfa-lnbits-removal`, childPids recorded and reaped).
- One grep round-trip: `rg -n "rail_not_configured|isRailConfigured" src/lib/paymentBroker.ts tests/wp04-payment-broker.test.ts` → returns the rail gate, helper, and three new test assertions (positive proof that the fail-closed surface exists); the AC-2.4 deletion grep returns zero on the removed mock surfaces (recorded above).

## Required output fields (AGENTS.md)

**Objective:** Close Group 1 at the amended gate and execute Group 2 verbatim, both with boundary commits, local-only.

**Inputs used:** Fix plan (full read incl. amendment), G1 checkpoint and report (full reads), two Group-2 allow-listed files (full reads), read-only git queries, local toolchain (tsc/vitest/tsx/rg/Invoke-RestMethod). `.env` never opened.

**What you found, drafted, or changed:** Group 1 verified on-disk (3 modified + 1 deleted allow-listed paths, HEAD unchanged), amended AC-1.5 re-run passed (PROPS exact, HAS_DEMO=False, EXACT_MATCH=True), tsc 0 and vitest 85/85 re-confirmed, Group-1 boundary commit `b977e4c` taken. Group 2 executed verbatim (13/13 edit steps on the 2-file allow-list), gate fully green (tsc 0, wp04 14/14, AC-2.3 fail-closed proof, AC-2.4 grep zero, AC-2.5 code-read, full suite 85/85), Group-2 boundary commit `5ff48e3` taken. Working tree clean.

**Assumptions and conflicts:** Listed above. No plan-vs-reality conflict arose in this resume; the AC-1.5 defect was already amended by the Engineering Lead before this dispatch.

**Claims requiring verification:** Listed above.

**Risks, blockers, or dependencies:** None blocking. Group 3 (F-SEC-03 fail-closed boot) is the next sequential dispatch per plan Section 6, written against the post-Group-1 file state (now committed); Security Agent re-review and founder gate remain ahead for deploy/CLINK items.

**Recommended next action:** Hand off to Test & QA for independent verification per the instructions above; then dispatch Group 3 (F-SEC-03) per plan Section 6 sequencing, followed by Security Agent re-review.

**Founder approval required:** No — this dispatch executed two gated Work Packages under the standing Bug-Repair Loop plus the founder-directed resume (Part A boundary commit and Part B boundary commit were both explicitly instructed in the dispatch). No push, no install, no live contact, no deploy. Modality: text-only, Tier 0.
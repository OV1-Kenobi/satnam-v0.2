---
type: report
date: 2026-09-28
project: satnam-v0.2
status: incomplete
tags: [satnam, fix-plan, f-sec-02, implementation, n424, wp-fix-g1]
---

# WP Fix Group 1 (F-SEC-02) — Implementation Report

- Session id: `wp-fix-g1-2026-09-28`
- Plan id: `28-plan-n424-mfa-lnbits-removal` (WP-FIX-PLAN-2026-09-28, Group 1)
- Disposition: **INCOMPLETE-AT-STEP-AC-1.5** (one acceptance step cannot be applied as written; boundary commit withheld per the founder dispatch stop rule).
- Checkpoint: `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\checkpoint-wp-fix-g1-2026-09-28.md`

## Objective

Execute Group 1 of the approved fix plan verbatim: delete the demo mock tag response and its generator (F-SEC-02) — the `generateMockTagResponse` export in `src\lib\nfc\verifier.ts`, the `_demo_mockTagResponse` / `_demo_note` fields in `src\index.ts`, and `scripts\mock-nfc-tap.ts` — with deletion disposition delete-from-repo, then run the plan's acceptance commands and take the boundary commit at the group gate. Local-only; no push, no install, no live contact; `C:\Users\ov1kn\satnamd\.env` never opened.

## Inputs used

- Fix plan (read in full): `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-fix-plan-2026-09-28.md`
- On-disk reads (allow-listed files only, read fully): `src\index.ts` (412 lines), `src\lib\nfc\verifier.ts` (70 lines), `tests\wp01-gate.test.ts` (145 lines), `scripts\mock-nfc-tap.ts` (11 lines)
- Read-only git queries in `C:\Users\ov1kn\satnamd`
- `.env` was never opened, printed, copied, or passed to any command. Log files were only the server's own stdout/stderr redirected to `Temp\opencode` for the AC-1.5 capture; the server ran with explicit test env values and dotenv could not override them.

## Preserve artifact

Baseline preserved: satnamd commit `6fcc14f6d98d14c0aa4b8eb95f403e0c55185e37` (confirmed `git rev-parse HEAD` before edits; working tree confirmed clean via `git status --porcelain` empty). All deleted material is recoverable from this baseline commit.

## What was changed (deletion disposition: delete-from-repo)

Exactly the plan's 4-file allow-list; nothing else touched (`git status --porcelain` after edits: only the 4 allow-listed paths).

1. `src\lib\nfc\verifier.ts` — deleted the exported `generateMockTagResponse` generator; removed the header-comment helper line; replaced the internal call site in `verifyNfcResponse` with the inline HMAC-SHA256 computation (`const k = keyHex ?? getVerifierKeyHex(); const expected = createHmac("sha256", Buffer.from(k, "hex")).update(challengeHex, "hex").digest("hex");`); removed `generateMockTagResponse` from the `Ntag424Verifier` object.
2. `src\index.ts` — trimmed the import to `verifyNfcResponse`; deleted the `_demo_mockTagResponse` and `_demo_note` fields (the challenge response now ends with `expiresAtIso: new Date(c.expiresAt).toISOString(),` followed by `});`).
3. `tests\wp01-gate.test.ts` — trimmed the import; added `import { createHmac } from "node:crypto";` immediately after the vitest import; replaced the test computation with the inline HMAC (test key `TEST_KEY = "aa".repeat(32)` unchanged, test-only).
4. `scripts\mock-nfc-tap.ts` — file deleted (its sole purpose was calling the deleted generator).

Diff summary: `4 files changed, 6 insertions(+), 27 deletions(-)`. The full diff was reviewed and matches the plan's intended edits exactly. Post-edit whitespace was normalized within the deleted regions to the plan's described end state (response object ends with `expiresAtIso` then `});`; single blank line between top-level declarations in verifier.ts) — no content beyond the deleted regions was touched.

## Acceptance criteria — commands run and raw results

- **AC-1.1** `.\node_modules\.bin\tsc.cmd --noEmit` → `TSC_EXIT=0` **PASS**
- **AC-1.2** `.\node_modules\.bin\vitest.cmd run tests/wp01-gate.test.ts` → `Test Files 1 passed (1)`, `Tests 11 passed (11)`, `VITEST_WP01_EXIT=0` **PASS**
- **AC-1.3** `.\node_modules\.bin\vitest.cmd run` → `Test Files 6 passed (6)`, `Tests 85 passed (85)` (wp01 11, wp02 11, wp03 24, wp03-f1-fix 7, wp04 14, wp05 18), `VITEST_FULL_EXIT=0` **PASS** (no unrelated failures; no test weakened or skipped)
- **AC-1.4** `rg -n "generateMockTagResponse|_demo_mockTagResponse|_demo_note" src tests` → exit 1, zero matches **PASS** (the known out-of-scope exception `scripts\live-wp04-test.mjs` lines 69/74 is outside the searched `src tests` surfaces, exactly as the plan's exception states)
- **AC-1.5** Response-capture proof — **CANNOT BE APPLIED AS WRITTEN.** Details below.

## AC-1.5 deviation (plan-vs-reality conflict) — STOP point

The plan's exact AC-1.5 command was run against the server started with the plan's test env (token = 64 "a"s, verifier key = 64 "b"s, PIN hash = `$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy`, registrar seckey = 64 "c"s; `npx tsx src/index.ts` via local `node_modules\.bin\tsx.cmd`):

```powershell
$r = Invoke-RestMethod -Uri http://127.0.0.1:7778/agent/nfc-challenge -Headers @{ Authorization = "Bearer $('a' * 64)" }
$r.PSObject.Properties.Name -join ","
```

Raw result: `Invoke-RestMethod: Cannot GET /agent/nfc-challenge` (HTTP 404, Express default).

Repository reality: the route is declared POST-only — `src\index.ts` line 49: `app.post("/agent/nfc-challenge", requireBearer, (_req, res) => {`. `Invoke-RestMethod` defaults to the GET method, so the plan's exact command cannot reach the route. The step's acceptance assertion (property list exactly `ok,challengeId,sessionId,challengeHex,expiresAt,expiresAtIso`, no `_demo` key) is not demonstrable with the exact command as written.

Smallest viable resolution (diagnostic evidence, run read-only against the local test server): the identical command with `-Method Post` added:

```powershell
$r = Invoke-RestMethod -Method Post -Uri http://127.0.0.1:7778/agent/nfc-challenge -Headers @{ Authorization = "Bearer $('a' * 64)" }
$r.PSObject.Properties.Name -join ","
```

Raw result: `PROPS=ok,challengeId,sessionId,challengeHex,expiresAt,expiresAtIso`; `HAS_DEMO=False`; `EXACT_MATCH=True`. Response body captured: `{"ok":true,"challengeId":"dd7f6275-f98b-4a8c-8dd3-0d8d48694396","sessionId":"8c9910c9-4c24-42b7-be94-8e6c7e99a818","challengeHex":"504f59cfb67d198702de033a88b32a08496d20936fd26e0917221f95bd241885","expiresAt":1790567875293,"expiresAtIso":"2026-09-28T03:57:55.293Z"}`.

This proves the plan's intended assertion holds once the command's method is corrected to POST; the only defect is the missing `-Method Post` in the plan text.

Per the founder dispatch ("if any step cannot be applied as written, STOP and return INCOMPLETE-AT-STEP-N with evidence. No improvisation.") and the Implementation Agent deviation protocol (do not silently reinterpret the plan; escalate), execution STOPPED here. The boundary commit was **not** created.

## Resource hygiene record

For AC-1.5 the server was spawned via `Start-Process` (tsx). Child PIDs recorded in the checkpoint: `37420`, `53672` (both `node ... tsx ... src/index.ts`). Both reaped with `Stop-Process -Force`; verified `ALIVE_37420=False`, `ALIVE_53672=False`, and port 7778 free after kill. No pre-existing processes were touched. Server stdout/stderr redirected to `C:\Users\ov1kn\AppData\Local\Temp\opencode\satnamd-g1-ac15.{out,err}.log` (local-only; no secrets in the logs).

## Commit evidence

No Group-1 boundary commit was created. The plan's gate requires the acceptance criteria to pass; AC-1.5 cannot be executed as written, so the gate did not pass cleanly and the boundary commit was withheld (Work-Package Commit Rule: commit only at a passed gate). No SHA to list. Once the founder/Engineering Lead resolves the AC-1.5 plan defect (recommendation below), the same working tree can be committed with a plan-referenced message, or reverted per the plan's rollback.

## Rollback (as written in the plan, not executed)

- Pre-commit: `git restore src/index.ts src/lib/nfc/verifier.ts tests/wp01-gate.test.ts scripts/mock-nfc-tap.ts` restores every change including the deleted script (baseline is the clean commit 6fcc14f).
- Post-commit (if a commit is later made): `git revert <group-1-commit-sha>`.

## Assumptions

1. The plan's Section 1.2 on-disk evidence matched the repository exactly (verified by full reads before editing).
2. The plan's Section 6 gate names tsc 0 / wp01 green / grep zero; those three all passed, but the founder dispatch's explicit stop rule governs the outcome because AC-1.5 (a listed acceptance criterion) cannot be applied as written.
3. The deleted material is fully recoverable from the preserve baseline commit; deletion is delete-from-repo by design.
4. `scripts\live-wp04-test.mjs` (F-SEC-13, out of scope) is now a broken consumer of the deleted field; per plan Section 8 it blocks no gate and is routed to the CLINK/deployment-artifacts group.

## Claims requiring verification

- `[REQUIRES VERIFICATION]` AC-1.5's intended assertion was proven with the `-Method Post` diagnostic; the plan text has not yet been amended. Whether the founder accepts (a) the amended command, or (b) the AC-1.4 grep proof plus this diagnostic as sufficient, is a founder/Engineering Lead decision.
- `[REQUIRES VERIFICATION]` The response body captured contains no verifier-key material (verified visually: fields are ok/challengeId/sessionId/challengeHex/expiresAt/expiresAtIso only; no HMAC output field remains in the response by construction after the deletion).

## Known limitations / pre-existing observations

- The AC-1.5 plan command defect (missing `-Method Post`) is a plan-text issue, not a code defect; the Group-1 code change itself is verified correct by AC-1.1–1.4 and the diagnostic.
- Server boot emitted `[registrar] SATNAMD_REGISTRAR_PUBKEY does not match seckey-derived pubkey - using derived` with the test env — informational, pre-existing behavior, not caused by this change, non-fail-open (plan Section 3.4 note).
- No unrelated test failures observed; full suite green.

## Recommended next action

1. Engineering Lead / founder: amend plan AC-1.5 to add `-Method Post` to the capture command (smallest fix, proven), or accept the AC-1.4 grep proof + AC-1.5 diagnostic as the no-mock-field evidence.
2. On resolution, resume this session (or successor) from the checkpoint: the working tree is ready; run the boundary commit with a plan-referenced message and record the SHA.
3. Then proceed to Dispatch 2 (Group 2, F-SEC-01) per plan Section 6 sequencing.

## Findability footer

- File existence: this report exists at `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-fix-g1-report.md` (confirmed by successful write). Checkpoint exists at `...\28-plan-n424-mfa-lnbits-removal\checkpoint-wp-fix-g1-2026-09-28.md` (first write of the session; session id `wp-fix-g1-2026-09-28`, plan id `28-plan-n424-mfa-lnbits-removal`, childPids recorded and reaped).
- One grep round-trip: `rg -n "generateMockTagResponse|_demo_mockTagResponse|_demo_note" src tests` in `C:\Users\ov1kn\satnamd` returns 0 matches (exit 1) post-change — recorded above under AC-1.4.

## Required output fields (AGENTS.md)

**Objective:** Execute Group 1 (F-SEC-02 deletion) verbatim from the approved fix plan, run its acceptance commands, and take the boundary commit at the group gate.

**Inputs used:** Fix plan (full read), the four allow-listed files (full reads), read-only git queries in satnamd, local toolchain (tsc/vitest/tsx via `node_modules\.bin`, rg). `.env` never opened.

**What you found, drafted, or changed:** All 10 verbatim edit steps applied to the 4-file allow-list (3 files modified, 1 script deleted); AC-1.1, AC-1.2, AC-1.3, AC-1.4 all pass with recorded raw output; AC-1.5's exact command cannot be applied as written (404 on a POST-only route) and the corrected diagnostic proves the intended assertion. Boundary commit withheld; report written.

**Assumptions and conflicts:** Listed above; the only conflict is the AC-1.5 command defect.

**Claims requiring verification:** Listed above.

**Risks, blockers, or dependencies:** AC-1.5 plan-text correction or acceptance decision is the blocker; Groups 2 and 3 await this gate per plan sequencing.

**Recommended next action:** Founder/Engineering Lead resolves the AC-1.5 defect (add `-Method Post`), then resume for the boundary commit, then Dispatch 2.

**Founder approval required:** Yes — the AC-1.5 plan-text defect needs a decision (amend the command vs. accept grep+diagnostic evidence), and the boundary commit will be created only after that decision. No push, no install, no live contact occurred. Modality: text-only, Tier 0.
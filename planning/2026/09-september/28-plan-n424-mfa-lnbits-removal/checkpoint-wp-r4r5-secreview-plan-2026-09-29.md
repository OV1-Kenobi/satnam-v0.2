# Checkpoint — WP R4+R5 Plan-Level Security Review

- **Session id:** `wp-r4r5-secreview-plan-2026-09-29`
- **Plan id:** `28-plan-n424-mfa-lnbits-removal`
- **Role:** Security-Agent (plan-level review, read-only; no code edits, no commits, no push, no installs, no live contact)
- **Target artifact:** `wp-repair-r4r5-plan.md` (73,024 bytes, 676 lines)
- **Output artifact:** `wp-r4r5-sec-plan-verdict.md` (23,676 bytes)
- **Hard constraint:** `C:\Users\ov1kn\satnamd\.env` NEVER opened
- **Modality:** text-only, Tier 0
- **childPids:** []
- **Status:** COMPLETED
- **Last updated:** 2026-09-29

> Procedural note: two read-only recon commands (folder listing; Test-Path + first-40-lines preview) preceded the first checkpoint write. No state was changed; the checkpoint was the first write action. Recorded for transparency.

## Ordered steps

| # | Step | Status |
|---|------|--------|
| 1 | Recon: confirm folder + target file exist (read-only) | DONE |
| 2 | First write: this checkpoint file | DONE |
| 3 | Read `wp-repair-r4r5-plan.md` in full (chunked, 73KB) | DONE — 676/676 lines (chunks 1–549, 550–676) |
| 4 | Read `pre-production-build-declaration.md` | DONE — 34/34 lines |
| 5 | Read `wp-stub-mock-inventory.md` (items 7–10 focus) | DONE — 77/77 lines |
| 6 | Read `wp6-clink-trust-assessment.md` (prior "remove-until-proven" verdict) | DONE — 139/139 lines |
| 7 | Read `context/security/agent-and-skill-security-policy.md` | DONE — 41/41 lines |
| 8 | Verify registry evidence vs task-provided values (pin 1.7.3 exact no-caret, integrity sha512-zT+/...Tntju+rg==, SLSA provenance, no install scripts) | DONE — plan lines 39/98/605 carry the exact task-provided integrity; SLSA line 39; no-scripts line 38; no live re-query (condition C1) |
| 9 | Assess scope items (a)–(g) against plan; draft verdict + conditions (A–M sufficiency, 18-path allow-list) | DONE — all seven items assessed; 11 conditions (C1–C11) drafted |
| 10 | Write `wp-r4r5-sec-plan-verdict.md` (verdict first) | DONE — verdict line 20: APPROVED-WITH-CONDITIONS |
| 11 | Findability: Test-Path + one grep round-trip; record in footer | DONE — both artifacts True; grep round-trip line 20; recorded in verdict footer |
| 12 | Final report (COMPLETED + evidence, quotes checkpoint path) | DONE — delivered in this session |

## Evidence log

- (step 1) Folder listing: target plan present, `wp-repair-r4r5-plan.md` = 73,024 bytes; supporting artifacts present (`pre-production-build-declaration.md`; `wp-stub-mock-inventory.md`; `wp6-clink-trust-assessment.md`).
- (step 1) Plan header preview confirmed: plan only, no code/commits/installs/live contact; npm view registry evidence recorded; founder dependency acceptance cited.
- (steps 3–5) Full reads complete. Inventory items 7–10 = the R4+R5 targets; declaration items 2+3 = "a stub inside a guard is still a stub"; WP6 = Blocked / remove-until-proven (overridden by founder instruction — not relitigated this session).
- (step 6) WP6 assessment read in full: no Critical finding; conditions for any future acceptance (exact pin, lockfile entry, script enumeration, audit, manifest, guards); founder acceptance is the written override (2026-09-28) + 2026-09-29 direction.
- (step 7) Agent-and-skill policy read in full: §2 no capability without a manifest; §7 review triggers; §1/§5 no bypass modes; §3 staging-only testing. Reflected as condition C10.
- (step 8) Plan registry lines verified: integrity `sha512-zT+/yTHGmiGKjjAGICrT1tleIDCIZ+ufeLCiiEdRq/09iHqqQY2cr4DxR752lSn3Mj85qh5N6R5sG2Tntju+rg==` at plan lines 39, 98, 605 (matches task-provided value exactly); SLSA provenance line 39; scripts-no-preinstall/install/postinstall line 38; `--save-exact` install step; acceptance I checks no-caret + lockfile integrity + no lifecycle scripts + import smoke.
- (read-only spot-check vs satnamd HEAD `2ab29364057397cd656ea5a10daa53e5aa2eb743`; no edits, no .env, no network): HEAD matches plan baseline; untracked only `*.bak-*`; `src/lib/clink/` absent; no clink dep in package.json; `powStub|hashcashPow` = 4 hits, botMother only; `1dry` = 29 matching lines (plan labels 28 occurrences; counting-method delta, target set matches); `stub` = 18 listed lines (plan labels 17; same enumerated set); bunker.ts L227–245 stub region + normalizePubkey (null-return, non-throwing) confirmed; dryGuard.ts substring `includes` check confirmed (all legacy prefixes contain `dry_`); config.ts empty-URL deferred + https/no-query/no-fragment validation + production-dry separation confirmed; index.ts connect route behind `requireBearer` confirmed; live gate L616–618 `501 live_not_in_this_package` confirmed; botMother producers L563–567/L602–606 + pow pair L251–269 confirmed; strfry dry-deny + `connect_failed` no-throw confirmed; `.note` field read by NO consumer (grep zero) — descriptor note removal safe; old 501 string consumers = tests (wp06-birth-mount) + botMother comment only (both in plan's update set); hermes signer + signerProxy forward whole JSON (no field dependency).
- (steps 9–10) Verdict: APPROVED-WITH-CONDITIONS. Conditions C1–C11: C1 fresh registry re-confirmation; C2 bounded lockfile delta; C3 lifecycle scripts + nesting evidence; C4 installed surface + casts; C5 cross-copy id equality hard gate; C6 connect-handler adversarial-input tests; C7 surface-wiring check; C8 template hygiene; C9 high-difficulty dry failure mode pinned (Low); C10 capability manifest record; C11 vulnerability/audit record. All seven scope items (a)–(g) assessed sound/sufficient; minor count-label deltas noted as informational (no security effect).
- (step 11) Findability recorded in the verdict footer: verdict Test-Path True, 23,676 bytes; checkpoint Test-Path True; `rg -n "APPROVED-WITH-CONDITIONS"` → line 20.

## Handoff / resume notes

- Final report delivered with this checkpoint; work state for the package: plan review passed with conditions → implementation may proceed per plan §13 once conditions C1–C11 are incorporated; post-implementation Security re-review R4R5-6 remains mandatory.
- No child processes spawned (`childPids: []`).

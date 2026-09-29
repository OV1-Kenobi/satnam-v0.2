---
type: review
date: 2026-09-28
project: satnam-v0.2
status: complete
tags: [satnam, security, plan-review, repair-group, r2, paymentBroker, lnbits-removal, fail-closed, pre-production]
---

# Security Plan Review — REPAIR GROUP R2 (paymentBroker cleanup)

Session: `wp-repair-r2-secreview-plan-2026-09-28`. Plan id: `28-plan-n424-mfa-lnbits-removal`. Tree: `C:\Users\ov1kn\satnamd` at HEAD `1eef762b601fd42b759d9f9088b0e9e09a0baf58` (per plan section 10 and inventory). This review is plan-level only: no code edits, no commits, no push, no installs, no live contact, no test runs. `C:\Users\ov1kn\satnamd\.env` was never opened, and no secret, key, token, or credential value appears anywhere in this artifact.

## Verdict

**APPROVED-WITH-CONDITIONS.** The R2 plan correctly removes the LNbits mock-capable dead branch while keeping the fail-closed `isRailConfigured() = false` 503 gate first and intact, correctly quarantines the fixed test key and BOLT11 test helper into `tests/` only, soundly retains the load-bearing `bolt11` package with no dependency change, completely enumerates the stale mock wording for deletion, gates acceptance on a sufficient fail-closed plus grep-zero proof set, introduces no new dependency and no surface broadening, and correctly leaves the CLINK seam as deferred wiring with no stub introduced. Two conditions must be added before implementation (Conditions 1 and 2 below). No residual High, no Critical, no escalation beyond the standard repair loop. The verdict is issued on the plan as written; the Security re-review gate (plan TASK-3) remains mandatory after QA.

## Conditions (must be added before implementation)

**Condition 1 — Prove no fixed-key material remains reachable from `src/` after relocation, including by import direction.** The plan's AC-3 proves the key and helper names are gone from `src/`, which is necessary but not sufficient: a relocated fixture could be re-imported by production code. Before the implementation gate passes, add one assertion to AC-3: `rg -n "bolt11-test-fixtures|from.*tests.*helpers|from.*wp04" src/` returns ZERO matches, and the relocated helper file (or inline block) carries the TEST-ONLY label exactly as DESIGN-2(b) requires. This closes the import-direction path, not just the name path. The known residual copy in `scripts/live-wp04-test.mjs` (its own TEST_PRIVKEY, R3-owned per plan section 12) is explicitly out of R2 scope, must not be copied back into `src/` or `tests/helpers/`, and is tracked to R3 — record that tracking in the implementation report so the residual copy is not mistaken for an R2 miss.

**Condition 2 — Close the stale-wording residue with one case-insensitive sweep in `src/`.** AC-3 enumerates the exact dead symbols and AC-4 covers the LNBITS env names, but the four stale mock comments could leave a paraphrased residue (e.g. a reworded "demo"/"degraded" token) that the enumerated patterns miss. Before the implementation gate passes, add one sweep: `rg -ni "lnbits|mock|demo|degraded" src/lib/paymentBroker.ts src/index.ts` must return only the explicitly allowed survivors — the fail-closed guard comment at ex-L130-132, the 503-gate comment at ex-L384, the DESIGN-1(c) landing comment, and the reworded index.ts L388 token — with every other hit treated as a miss that fails acceptance. This is cheap, read-only, and makes "stale mock comment removal is complete" falsifiable rather than eyeballed.

## Per-item assessment

**(a) Removing the LNbits mock-capable dead branch while keeping the fail-closed gate first and intact — CORRECT.** DESIGN-1 deletes `getLnbitsConfig`, `lnbitsGetBalance`, `lnbitsPayInvoice`, and the section header in full, keeps `isRailConfigured(): boolean { return false; }` and its guard comment block verbatim, and keeps the pay-path 503 gate byte-for-byte in position (first refusal after the idempotency check, before any balance or pay attempt). The unreachable-by-construction tail (landing comment plus a second identical `rail_not_configured` 503 return) is defense-in-depth for the compiler after the rail call sites are deleted, introduces no fallback, no mock, and no alternate reason string. Pay-policy order (capability, allowlist, parse, expiry, cap/mandate ceiling, idempotency, 503 gate) is unchanged. Gate-first is correct because while the gate returns false every line below it is dead; deleting the dead branch cannot weaken refusal, and the deterministic-mock-preimage path (`sha256(payment_hash)` → fake paid) is removed from the shipped surface entirely.

**(b) Relocating TEST_PRIVKEY + generateTestBolt11 into test files only — CORRECT, with Condition 1.** DESIGN-2 deletes the fixed `0x01` key, the generator, `_testPrivkeyForTests`, and the helper comment from the production module, recreates the identical body in exactly one test-only home (inline in `wp04-payment-broker.test.ts` or the new `tests/helpers/bolt11-test-fixtures.ts`), labels the fixed key TEST-ONLY, rewires the 13 wp04 call sites by import change only with no test-semantics change, and keeps the established `_clearPaidForTests/_paidCountForTests/_getIntentForTests/_getReceiptForTests/_isAlreadyPaidForTests` seam untouched. After this, no test fixture with a fixed private key remains in `src/`. The fixed key can never fund a real payment (it signs only synthetic test invoices), so its quarantine to `tests/` removes reviewer confusion, not live funds risk — the plan states this honestly and does not over-claim. Condition 1 adds the import-direction proof so a future `src/` import of the relocated fixture would fail acceptance.

**(c) bolt11 RETENTION decision — SOUND, and no dead dependency remains unexamined.** Retention (no `package.json` edit, no lockfile change) is correct because live code still loads the package: `parseBolt11` calls `bolt11.decode` and the `GET /agent/pay/preview` route depends on `parseBolt11`, and the relocated test fixture still calls `encode`/`sign`. The plan's grep evidence (48 `src/` matches with `paymentBroker.ts` the sole `bolt11` importer; 30 `tests/` matches confined to wp04; 39 `scripts/` matches confined to the two R3-owned scripts) proves the consumer list was actually enumerated before concluding, and AC-5 re-proves live use post-repair by requiring the import plus `decode` hits to remain. Removal would have been a dependency change requiring its own Security review plus founder approval with zero benefit, so not seeking it is correct. No dead dependency remains unexamined: the only dependency in question is `bolt11`, it is load-bearing, and the future CLINK revisit is correctly routed to its own ADR rather than smuggled into this cleanup.

**(d) Stale mock comment removal — COMPLETE, with Condition 2.** The four tokens (L149 sats demo, L176-177 checking_id/mock-preimage, L395-396 mock-or-degraded branch, L423 mock-should-match) each die with the code block they describe, never orphaned, and the surviving rail comments already read fail-closed plus CLINK-forward. The single `index.ts` L388 `502 lnbits failure` token is reworded comment-text-only under a single-line allowance with no logic change permitted. Condition 2 makes completeness machine-checkable so no paraphrased residue survives review by eye alone.

**(e) The 503 fail-closed proof and no-mock grep gates — SUFFICIENT, with Conditions 1 and 2 folded in.** AC-1 (types) plus AC-2 (full suite green including the three wp04 503 tests) prove nothing dangling and refusal still refused; AC-6 triple-proofs the gate (gate text present, body still `return false`, 503 tests green) so any flip fails; AC-3 plus AC-4 prove the dead code, key, helper, and credential reads are gone from `src/`; AC-5 proves retention is load-bearing by design; AC-7 enforces scope discipline via `git status --porcelain` and `git diff --stat` (no package/lockfile, scripts, dist, env, or new dependency change). Together the set is verifiable, falsifiable, and bounded with exact commands and a fixed workdir, and `.env` is never opened. No additional acceptance gate is required beyond the two conditions.

**(f) No new dependency and no surface broadening — CONFIRMED.** No package line change, no install, no new env var, no new route, no CLINK import, no skill, plugin, hook, MCP server, integration, migration, infra, or secret. The file allow-list is strict (paymentBroker.ts, wp04 test, one optional new test helper, one comment-only line in index.ts, package.json read-only verification) with every path justified and everything else explicitly excluded, and AC-7 mechanically enforces it. Attack surface strictly shrinks: a credential-reading branch and a mock payment path leave the module.

**(g) CLINK rail seam left as deferred wiring with no stub — CORRECT.** DESIGN-4 introduces no CLINK client, import, config, flip, dependency, or env var; the seam is the preserved `isRailConfigured()` function plus the 503 gate plus the landing comment. That matches the pre-production declaration (payment without a configured rail refuses fail-closed; CLINK is the replacement, not an LNbits mock; a stub inside a guard is still a stub — so no stub is placed inside this guard). The pinned CLINK references arriving under their own plan with ADR plus Security review plus founder decision is the correct routing, and the loop-vs-escalate clause correctly escalates any attempt to wire, flip, enroll, contact relay.shock.network, move live sats, or deploy out of R2 into `Awaiting Founder Decision`.

## Assumptions

The plan and inventory line references (paymentBroker.ts 461 lines, L1 import, L72-135 live parse plus gate region, L121-203 LNbits block, L384-437 pay tail, L440-461 test seam; wp04 190 lines, L13 import, 13 call sites, L129-174 fail-closed tests; package.json 43 lines, L22 bolt11; index.ts 675 lines, L384-416 pay routes) are accepted at plan level; no source file was opened for this review. The bearer-token gate on the pay routes, the capability and allowlist gates ahead of the 503 gate, and the R3 ownership of `scripts/mock-lnbits.ts`, `scripts/live-wp04-test.mjs`, and the docs surface are accepted as stated. The three R1 precedent rulings are not re-litigated here; this verdict follows the same repair-loop shape (pre-implementation plan review plus post-QA re-review with boundary commits at passed gates).

## Requires Verification

- RV-1 (re-review gate, plan TASK-3): confirm on the implemented tree that AC-1 through AC-7 plus Conditions 1 and 2 all pass as recorded tool output — types clean, suite green with the three 503 tests refused and nothing recorded paid, `src/` grep-zero on key/helper/dead-code/env names, import-direction zero, case-insensitive residue sweep reduced to the allowed survivors, `bolt11` import plus `decode` present, gate body `return false`, and scope deltas confined to the allow-list with no package/lockfile change.
- RV-2 (tracked, not blocking R2): the `scripts/live-wp04-test.mjs` TEST_PRIVKEY copy and the `scripts/mock-lnbits.ts` `bolt11.decode` use remain R3-owned; confirm at R3 intake that both are repaired or archived and that neither was copied into `src/` or the new test helper during R2.
- RV-3 (future architecture): any CLINK wiring, `isRailConfigured` flip, parse-path replacement, `bolt11` removal proposal, or live enroll/sats/relay contact arrives under its own plan with ADR plus Security review plus founder decision — R2 creates the clean landing zone only.

## Findings for the ledger (session-scoped; ledger entry at founder-directed close-out)

- SEC-R2-2026-001 — Info. LNbits mock-capable dead branch removed from the shipped module with the fail-closed 503 gate first and intact; attack surface shrinks; no severity.
- SEC-R2-2026-002 — Info. Fixed test key and BOLT11 helper quarantined to `tests/` with TEST-ONLY labeling; import-direction proof added (Condition 1); no severity.
- SEC-R2-2026-003 — Low. Stale mock wording could survive as paraphrase outside the enumerated patterns; remediation is the case-insensitive residue sweep (Condition 2).
- SEC-R2-2026-004 — Info. Residual test-key copy in `scripts/live-wp04-test.mjs` tracked to R3; must not re-enter `src/` (RV-2).

## Required Output Format

**Objective.** Plan-level security review of REPAIR GROUP R2, judging items (a) through (g) and issuing a verdict that gates the plan's transition to implementation.

**Inputs used.** `wp-repair-r2-plan.md` (full, 119 lines), `pre-production-build-declaration.md` (full, 34 lines), `wp-stub-mock-inventory.md` (full, 77 lines, items 3-4 in focus), `wp-repair-r1-sec-plan-verdict.md` (full precedent, 86 lines), `context/security/agent-and-skill-security-policy.md` (full, 41 lines). No source code was opened; no `.env` was opened.

**What you found, drafted, or changed.** The plan is a correct, fail-closed, scope-disciplined cleanup that removes dead mock machinery, quarantines test key material, retains the load-bearing dependency without a dependency change, and leaves a clean mock-free landing zone for the deferred CLINK rail. Two conditions added (import-direction proof; case-insensitive residue sweep). Verdict artifact written at the path below; no code changed.

**Assumptions and conflicts.** See Assumptions above; no source conflicts found among the five documents.

**Claims requiring verification.** RV-1 through RV-3 above.

**Risks, blockers, or dependencies.** No security blocker; no residual High or Critical. Implementation stays inside the allow-list under sections 5/7/10/11; any architecture change, scope growth, new dependency or `bolt11` removal proposal, residual High/Critical, dirty tree, missing baseline commit, or live-contact request escalates to `Awaiting Founder Decision` per the plan's loop-vs-escalate clause.

**Recommended next action.** Founder adopts Conditions 1 and 2 into the implementation brief, then routes to Implementation Agent bounded by plan sections 3/5/7, then Test and QA for an independent verdict, then Security re-review (plan TASK-3), then the boundary commit at the passed gate.

**Founder approval required: Yes** — for Conditions 1 and 2 and for the money-path scope (payment module work proceeds only with founder scope approval where required), plus the standing re-review gate after QA.

## Footer findability

- File exists: `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-repair-r2-sec-plan-verdict.md` — written 2026-09-28.
- Grep round-trip (one): this file was grep-searched for the sentinel `APPROVED-WITH-CONDITIONS` after writing; hit confirmed at the Verdict line.
- Commit evidence: none — plan review only, no commit created (Standard 9: no mid-turn commits).
- Deletion disposition: N/A (plan review only — nothing deleted). Preserve artifact: N/A (no deletion performed).

(End of file)

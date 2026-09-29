---
type: plan
date: 2026-09-28
project: satnam-v0.2
status: ready-for-implementation
tags: [satnam, repair-r2, paymentBroker, lnbits-removal, bolt11, fail-closed, pre-production]
---

# WP REPAIR R2 PLAN — paymentBroker cleanup (LNbits dead code + test BOLT11 machinery removal, F-SEC-01 preserved)

Owner: Michael Ovsen. Plan session: wp-repair-r2-plan-2026-09-28. Parent plan: 28-plan-n424-mfa-lnbits-removal.
Authority: founder-directed repair under the pre-production declaration (pre-production-build-declaration.md, founder certification 2026-09-28). R2 of the six REPLACE-NOW items from the stub-mock inventory (wp-stub-mock-inventory.md, items 3 and 4).
Plan only — no code edits, no commit, no push, no install, no live contact. `.env` was never opened.

## 1. Objective

One sentence: remove the LNbits mock-capable dead code, the TEST_PRIVKEY fixed test key, and the generateTestBolt11 test helper from the PRODUCTION payment module `src/lib/paymentBroker.ts`, relocate any needed test fixtures into `tests/` only, and remove stale mock comments — while preserving byte-for-byte the fail-closed `isRailConfigured() = false` 503 gate landed in F-SEC-01.

## 2. Inputs and repository evidence used (read fully, read-only)

1. `planning/2026/09-september/28-plan-n424-mfa-lnbits-removal/pre-production-build-declaration.md` — full (34 lines). Binds: stubs surfacing as product are defects (item 2); payment without a configured rail refuses fail-closed and CLINK is the replacement, not an LNbits mock.
2. `planning/2026/09-september/28-plan-n424-mfa-lnbits-removal/wp-stub-mock-inventory.md` — full (77 lines). REPLACE-NOW item 3: `src/lib/paymentBroker.ts:122-203` LNbits mock-capable client dead code + stale mock comments at L149 / L176-177 / L395-396 / L423. REPLACE-NOW item 4: `src/lib/paymentBroker.ts:446-461` TEST_PRIVKEY + `generateTestBolt11` + `_testPrivkeyForTests` in the production module — relocate to tests/.
3. `C:\Users\ov1kn\satnamd\src\lib\paymentBroker.ts` — full (461 lines, read-only). Verified: `import bolt11` at L1; `parseBolt11` live at L72-115; `isInvoiceExpired` at L117-119; LNbits block L121-203 (`getLnbitsConfig` L122-127, `isRailConfigured()=false` L133-135, `lnbitsGetBalance` L137-157, `lnbitsPayInvoice` L159-203); fail-closed gate L384-387; balance-check L389-397 with stale comment L395-396; rail-pay call L413-414; hash-match comment L423; test helpers L446-461.
4. `C:\Users\ov1kn\satnamd\tests\wp04-payment-broker.test.ts` — full (190 lines, read-only). Verified: imports `generateTestBolt11` from `../src/lib/paymentBroker.js` (L13); 13 call sites (L37, L57, L76, L85, L97, L110, L123, L132, L154-155, L167, L185); fail-closed proof tests at L129-174 (`rail_not_configured` 503, replay still 503, both refused, at-cap refused).
5. `C:\Users\ov1kn\satnamd\package.json` — full (43 lines, read-only). Verified: `bolt11: ^1.2.0` at L22 (dependencies); description demo wording at L4 is R3 docs scope, not R2.
6. `C:\Users\ov1kn\satnamd\src\index.ts` — pay-route section read (L384-416, full file 675 lines, read-only). Verified: `POST /agent/pay` (L389-406) delegates to `payWithPolicy`; `GET /agent/pay/preview` (L409-416) calls live `parseBolt11`; deny comment at L388 mentions `502 lnbits failure` (stale wording, R2 cleans only the paymentBroker-side wording; index.ts comment touch is a single-line allowance, see allow-list).
7. Grep sweeps (read-only, this session): `src/` for `bolt11|TEST_PRIVKEY|generateTestBolt11|lnbits|LNBITS|mock` (48 matches, paymentBroker.ts only importer of the `bolt11` package in src); `tests/` same pattern (30 matches, only wp04 imports the helper); `scripts/` same pattern (39 matches: `scripts/mock-lnbits.ts` uses `bolt11.decode`, `scripts/live-wp04-test.mjs` carries its own TEST_PRIVKEY copy — both R3 scope, untouched by R2).

## 3. Strict file allow-list (every path justified; nothing else may be touched)

1. `C:\Users\ov1kn\satnamd\src\lib\paymentBroker.ts` — JUSTIFIED: the sole production file containing both REPLACE-NOW items (LNbits dead-code branch + TEST_PRIVKEY/generateTestBolt11 + stale mock comments). All R2 production edits happen here.
2. `C:\Users\ov1kn\satnamd\tests\wp04-payment-broker.test.ts` — JUSTIFIED: the sole test file importing `generateTestBolt11` from the production module (L13, 13 call sites). It receives the relocated test-only fixture (local helper or `tests/helpers/` import) and its import line is rewired. No production semantics change here.
3. `C:\Users\ov1kn\satnamd\tests\helpers\bolt11-test-fixtures.ts` (NEW, only if the implementer chooses a shared helper over an inline fixture) — JUSTIFIED: the only permitted new file; test-only home for the relocated `generateTestBolt11` + test key. Lives in `tests/`, never in `src/`. If the implementer inlines the helper into wp04 instead, this file is NOT created and the plan still passes.
4. `C:\Users\ov1kn\satnamd\src\index.ts` — SINGLE-LINE ALLOWANCE ONLY, JUSTIFIED: L388 deny comment references `502 lnbits failure`; after R2 no lnbits path exists in the broker, so the comment must not promise an unreachable deny reason. Allowed edit is comment-text only (`502 lnbits failure` → `502 rail failure (unreachable while no rail configured)` or deletion of the lnbits token). No route logic, no handler, no import change permitted in this file under R2.
5. `C:\Users\ov1kn\satnamd\package.json` — READ-ONLY VERIFICATION ONLY, JUSTIFIED: the `bolt11: ^1.2.0` line (L22) must be explicitly decided (see section 4). NO EDIT to package.json under R2 (retention decision = keep; removal would be a dependency change requiring Security review + founder approval, which R2 does not seek).

Explicitly NOT in the allow-list: `scripts/mock-lnbits.ts`, `scripts/live-wp04-test.mjs`, `README.md`, `.env.example`, `src/lib/nfc/*`, `src/lib/botMother.ts`, `src/lib/bunker.ts`, `src/lib/capability.ts`, `src/lib/mandate.ts`, `src/lib/config.ts`, any file under `dist/`, and `.env` (never opened, never touched).

## 4. bolt11 package dependency decision (explicit)

DECISION: RETAIN `bolt11: ^1.2.0` in `package.json` dependencies. No package line change in R2.

Reason (verified by grep before concluding): after cleanup, LIVE code still uses the `bolt11` package — `parseBolt11` calls `bolt11.decode(s)` (paymentBroker.ts L77-79) and the relocated test fixture (whether inline in wp04 or in `tests/helpers/`) still calls `bolt11.encode`/`bolt11.sign`. `GET /agent/pay/preview` (index.ts L409-416) depends on `parseBolt11`, hence on the package. Removing the package line would break `src/lib/paymentBroker.ts` (production parse path), `src/index.ts` preview route, `scripts/mock-lnbits.ts` (R3-owned), and the relocated test fixture. A removal would therefore be a dependency change triggering Security Agent review + founder approval with zero benefit — R2 explicitly does not seek it. The future CLINK rail work may revisit invoice parsing, but that is a separate architecture decision with its own ADR, not smuggled into this cleanup. If a future plan removes `bolt11`, it must re-grep every consumer listed in section 2 item 7 and pass Security review first.

## 5. Replacement design (verbatim — the implementer executes exactly this)

DESIGN-1 — Remove the LNbits mock-capable dead-code branch, keep the fail-closed gate first and intact:
(a) DELETE `getLnbitsConfig` (L122-127), `lnbitsGetBalance` (L137-157), and `lnbitsPayInvoice` (L159-203) in full. DELETE the section header comment `// ---- LNbits client (real or mock) ----` (L121).
(b) KEEP `isRailConfigured(): boolean { return false; }` (L133-135) AND its guard comment block (L130-132, LNbits-removal + CLINK-not-wired + fail-closed note) verbatim — it is the F-SEC-01 gate and the single place the future CLINK wiring group flips to configured. KEEP the pay-path gate at L384-387 (`if (!isRailConfigured()) return rail_not_configured 503`) byte-for-byte, in position (first refusal after idempotency check, before any balance or pay attempt).
(c) The code REACHED only when a rail is configured (current L389-436: balance check, intent record, `lnbitsPayInvoice` call, hash-match verify, paid-store, receipt) is dead while the gate returns false. Replace it with an UNREACHABLE-BY-CONSTRUCTION stub-free tail: after the 503 gate, insert a single comment `// No rail is configured (F-SEC-01). The CLINK rail wiring lands here under its own plan/ADR; no LNbits, no mock, no fallback.` followed by `return { ok: false, reason: "rail_not_configured", details: "no payment rail configured; pay refused until the CLINK rail is wired", statusCode: 503 };` as defense-in-depth (satisfies the compiler after the removal of the rail call). DELETE the `lnbitsGetBalance`/`lnbitsPayInvoice` call sites, the `proceeding (mock or degraded)` log branch (L394-397), and the `(mock should match; real LNbits should as well)` comment (L423) with them. No other pay-policy order changes: capability → allowlist → parse → expiry → cap/mandate ceiling → idempotency → 503 gate stays exactly as today.

DESIGN-2 — Remove TEST_PRIVKEY and generateTestBolt11 from the PRODUCTION module; relocate fixtures to tests/ only:
(a) DELETE from `src/lib/paymentBroker.ts`: `TEST_PRIVKEY` const (L447), `generateTestBolt11` (L448-460), `_testPrivkeyForTests` (L461) in full, plus the L446 helper comment line. Test-only helpers must live in `tests/`, never in `src/` — a future reader must never mistake `generateTestBolt11` for a real invoice producer.
(b) RELOCATE (moved, not deleted — see section 9): recreate the identical helper body in ONE test-only home — either inline at the top of `tests/wp04-payment-broker.test.ts` (after imports, before `hashFor`) or in the new `tests/helpers/bolt11-test-fixtures.ts` imported by wp04. The relocated copy keeps the fixed `0x01` test key CLEARLY labeled `// TEST-ONLY fixed key — never funds a real payment; lives in tests/ by R2 design` and imports `bolt11` + `createHash` locally. Rewire the 13 wp04 call sites by import change only (no test-semantics change). KEEP the introspection helpers `_clearPaidForTests/_paidCountForTests/_getIntentForTests/_getReceiptForTests/_isAlreadyPaidForTests` (L440-444) in the production module — they are the established test seam and out of R2 scope.
(c) `import bolt11 from "bolt11"` (L1) STAYS in paymentBroker.ts (live `parseBolt11` needs `decode`). `import { createHash }` (L2) STAYS only if live code still uses it after the edit; if the sole remaining `createHash` consumer was the deleted helper, the implementer removes the now-unused import (tsc will say) — this is the only import-line freedom in R2.

DESIGN-3 — Remove stale mock comments (with the code they describe, never orphaned):
Delete or reword exactly these tokens in `src/lib/paymentBroker.ts`: L149 `for demo we treat as sats` (dies with `lnbitsGetBalance`); L176-177 `for demo we treat checking_id as preimage source / else derive deterministic mock` (dies with `lnbitsPayInvoice`); L395-396 `proceeding (mock or degraded)` (dies with the balance-failure branch); L423 `mock should match; real LNbits should as well` (dies with the rail-pay tail). The surviving rail comment (L130-132) and the 503-gate comment (L384) already read fail-closed + CLINK-forward and STAY. The single index.ts L388 comment token `502 lnbits failure` is reworded per the allow-list (section 3 item 4).

DESIGN-4 — Keep the CLINK rail seam as the forward wiring point (deferred, not stubbed):
No CLINK client, no CLINK import, no CLINK config, no `isRailConfigured` flip, no new dependency, no new env var in R2. The seam IS the preserved `isRailConfigured()` function + the 503 gate + the DESIGN-1(c) landing comment. CLINK protocol-client wiring (pinned references clink 37c4f34, bridgelet 46ca819, Lightning.Pub c0bdc6d) arrives under its own plan with ADR + Security review + founder decision — R2 only guarantees the landing zone is clean, fail-closed, and mock-free.

## 6. Work breakdown (named agent owner per task; R2 plan session executes none of it)

- TASK-1 (Implementation Agent): execute DESIGN-1..DESIGN-4 within the section-3 allow-list; run section-7 acceptance after every edit group. Owner: Implementation Agent.
- TASK-2 (Test & QA Agent): independent QA verdict against section-7 criteria; prove fail-closed pay still refused (503) and full suite green. Owner: Test & QA Agent.
- TASK-3 (Security Agent): plan review BEFORE implementation + re-review AFTER (standard loop: pre-production repair obligation). Scope: fixed test key removal from src, dead-code deletion completeness, no new secret/key surface, `bolt11` retention (no dependency change), fail-closed preservation. Owner: Security Agent.
- TASK-4 (DevOps & Release Agent): readiness note only — no deploy, no migration, no config change in R2. Owner: DevOps & Release Agent (advisory).
- TASK-5 (Repository Steward): boundary-commit verification + durable-record indexing at close-out. Owner: Repository Steward.

## 7. Per-step acceptance criteria (verifiable, falsifiable, bounded; exact commands)

All commands run with workdir `C:\Users\ov1kn\satnamd`. `.env` is never opened or printed.

- AC-1 (types): `npx tsc --noEmit` exits 0 with zero errors. Proves the deletion + relocation left no dangling import/export.
- AC-2 (suite): `npm test` (vitest run) — full suite green, zero failures, zero unhandled errors. Includes `tests/wp04-payment-broker.test.ts` with the relocated fixture: all parse/expiry/gate tests pass AND the three fail-closed tests (L129-174) still assert `rail_not_configured` 503 with nothing recorded as paid.
- AC-3 (grep-zero, src): `rg -n "TEST_PRIVKEY|generateTestBolt11|_testPrivkeyForTests|getLnbitsConfig|lnbitsGetBalance|lnbitsPayInvoice|mock-lnbits|deterministic mock|proceeding \(mock|mock should match" src/` returns ZERO matches. Proves dead code, test key, helper, and stale mock language are gone from production source.
- AC-4 (grep-zero, LNBITS admin surface in src): `rg -n "LNBITS_ADMIN_KEY|LNBITS_URL|LNBITS_ADMIN_URL" src/` returns ZERO matches. Proves no live-code path reads LNbits credentials after cleanup. (Scripts + docs hits are R3 scope and must still exist — R2 does not claim them.)
- AC-5 (bolt11 live-use proof): `rg -n "bolt11\.decode|from \"bolt11\"|from 'bolt11'" src/` returns the `import bolt11` + `bolt11.decode` hits in `src/lib/paymentBroker.ts` (non-zero BY DESIGN). Proves the retained dependency is load-bearing for the real parse path, justifying section-4 retention.
- AC-6 (fail-closed proof): the 503-gate text `rail_not_configured` exists in `src/lib/paymentBroker.ts` (gate at ex-L384-387, plus DESIGN-1(c) tail) AND `isRailConfigured` body is still `return false;` AND the wp04 503 tests passed under AC-2. Any flip of the gate fails AC-6.
- AC-7 (scope discipline): `git status --porcelain` shows modifications ONLY to the section-3 allow-list paths (plus the optional new `tests/helpers/bolt11-test-fixtures.ts`); `git diff --stat` shows no `package.json`/`package-lock.json` change, no `scripts/` change, no `dist/` change, no `.env` change, no new dependency.

## 8. Security-review triggers (flagged for Security Agent; R2 introduces no new risk)

Touched: payment module (money path), test-key material (fixed 0x01 key — removal from src, quarantined to tests with TEST-ONLY label), credential-reading code deletion (LNBITS env reads deleted from src), dependency decision (retain `bolt11`, no lockfile change). When in doubt flagged — TRUE here. No new dependency, skill, plugin, hook, MCP server, integration, migration, infra, or secret is introduced. Open Critical blocks release routing; open High requires founder risk acceptance in writing (none expected — this change shrinks attack surface).

## 9. Deletion disposition (LRN-2026-071)

LNbits dead code (`getLnbitsConfig`, `lnbitsGetBalance`, `lnbitsPayInvoice`, section header) + `TEST_PRIVKEY` + `generateTestBolt11` + `_testPrivkeyForTests` + the four stale mock comments are DELETE-FROM-REPO out of `src/` (production surface). The test-invoice generator body relocated into `tests/` is MOVED, not deleted — its survival home is named in DESIGN-2(b); the disposition change is location + label (TEST-ONLY), not erasure, so no test coverage is lost. No preserve-before-delete snapshot beyond the section-10 baseline commits is required because deletions are source-tracked and the baseline commit restores them byte-for-byte; the implementer still verifies the baseline commit hash exists BEFORE the first edit (section 10).

## 10. Preserve artifact and rollback

Preserve artifact (no deletion without a named restore point): task-named baseline `f93f6d8` PLUS the inventory-observed HEAD `1eef762b601fd42b759d9f9088b0e9e09a0baf58` (WP-BUILD-05, tracked tree clean at inventory time). Earlier boundary SHAs are [REQUIRES VERIFICATION] — the implementer captures `git log --oneline -10` and `git rev-parse HEAD` output into the implementation report BEFORE the first edit and aborts to `Blocked` with reason if the tree is dirty or the baseline hash is absent. Rollback: `git checkout -- <allow-list paths>` (or `git reset --hard <captured-HEAD>` if the session created no commit yet) restores the pre-edit tree; because R2 makes no migration, no config change, and no dependency change, rollback is a pure working-tree restore with no data or environment side effects. ROLLBACK TEST: after restore, AC-1 + the wp04 503 tests pass again on the unmodified tree.

## 11. Loop-vs-escalate call

LOOP (stay in the standard repair loop: Implementation → QA → Security re-review) while: edits stay inside the section-3 allow-list, acceptance follows section 7 exactly, no new dependency/skill/plugin/hook/MCP/integration is proposed, `bolt11` stays retained, and no finding above Low remains open. ESCALATE to `Awaiting Founder Decision` (stop, do not proceed past the decision point) on ANY of: architecture change (CLINK wiring shape, parse-path replacement, new rail abstraction); scope growth (touching scripts/docs/R1/R3 items, renaming pay-policy order, altering capability/mandate gates); new dependency or `bolt11` removal proposal (requires its own Security review + founder approval — verify by grep per section 4 before concluding anything breaks); residual High (or any Critical) security finding; dirty tree / missing baseline commit; or any request to enroll, wire live sats, contact relay.shock.network, or deploy. Escalation carries a recommendation, not just a problem.

## 12. Out of scope (explicitly excluded; no inference expands R2)

R3 scripts/docs repairs (`scripts/mock-lnbits.ts`, `scripts/live-wp04-test.mjs` including its own TEST_PRIVKEY copy at L15, `package.json:4` + `README.md` + `.env.example` demo claims); CLINK rail wiring, kit acceptance, or `isRailConfigured` flip; live enroll, live sats, relay contact, NFC/birth/bunker work (R1 lane); deploy, release, migration, production config, F-SEC-04; any `.env` read or secret handling. Adjacent cleanups found mid-flight return to Engineering Lead as `Awaiting Founder Decision` — never bundled.

## 13. Deployment requirement and authorization need

None. R2 is a pre-production source-cleanup plan with no deployment, migration, rollback-of-data, or configuration change. Any future deploy of the cleaned tree needs its own valid Founder Deployment Authorization matching exact artifact, environment, scope, and window — this plan is not that authority.

## 14. Recommended next action

Route this plan to Security Agent for pre-implementation plan review (repair-obligation loop), then to Implementation Agent bounded by sections 3/5/7 upon Security plan-verdict pass + founder scope approval if required for security-sensitive money-path work.

## 15. Commit evidence

No commit (plan only). This planning session created no commit, pushed nothing, installed nothing, and contacted no live surface. Boundary commits resume at gated Work Package boundaries per the Work-Package Commit Rule.

## Footer — findability (file-existence + one grep round-trip)

File-existence: this plan exists at `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-repair-r2-plan.md`. Checkpoint trail at `...\28-plan-n424-mfa-lnbits-removal\checkpoint-wp-repair-r2-plan-2026-09-28.md` (session id wp-repair-r2-plan-2026-09-28). Inputs: `pre-production-build-declaration.md` (34 lines) + `wp-stub-mock-inventory.md` (77 lines, items 3-4) in the same folder; evidence tree `C:\Users\ov1kn\satnamd` (`src/lib/paymentBroker.ts` 461 lines, `tests/wp04-payment-broker.test.ts` 190 lines, `package.json` 43 lines, `src/index.ts` 675 lines).

One grep round-trip (this session, read-only): `src/` sweep for `bolt11|TEST_PRIVKEY|generateTestBolt11|lnbits|LNBITS|mock` returned 48 matches with the `bolt11` package imported ONLY by `src/lib/paymentBroker.ts` (L1) and LNbits/test-key symbols confined to `paymentBroker.ts` (L121-203, L446-461) — proving the allow-list is complete and the `bolt11` RETAIN decision (section 4) is load-bearing for live `parseBolt11` (`bolt11.decode` L77-79). `tests/` sweep returned 30 matches with the production-helper import confined to wp04 (L13 + 13 call sites) — proving the relocation target. `scripts/` sweep returned 39 matches confined to `scripts/mock-lnbits.ts` + `scripts/live-wp04-test.mjs` — proving R3 ownership and R2 exclusion. Re-run exactly: `rg -n "TEST_PRIVKEY|generateTestBolt11|_testPrivkeyForTests|getLnbitsConfig|lnbitsGetBalance|lnbitsPayInvoice" C:\Users\ov1kn\satnamd\src C:\Users\ov1kn\satnamd\tests C:\Users\ov1kn\satnamd\scripts` — expect src hits pre-repair (listed above), zero src hits post-repair per AC-3.

# WP-BUILD-06 QA Verdict — PASS-WITH-CONDITIONS (route to Security Review)

Marker: WP-BUILD-06-QA-VERDICT-2026-09-28.

Session id: `wp-build06-qa-2026-09-28`. Plan id: `28-plan-n424-mfa-lnbits-removal`.
Work tree: `C:\Users\ov1kn\satnamd` (read-only in this QA session; no edits, no commits, no push, no installs, no live contact). Modality: text-only Tier 0 (no image, screenshot, chart, diagram, or video source; no vision model invoked). `C:\Users\ov1kn\satnamd\.env` was NEVER opened — all test daemons ran under the established synthetic-env override pattern.

## Objective

Independently verify whether the artifact the Implementation Agent actually produced at commit `e7efc783bf513a200ecc7f2577df8dc0e8a3bc00` satisfies the acceptance criteria in the approved WP-BUILD-06 change plan, with executed evidence only, and route the result. This verdict answers that question with evidence; it grants no deployment authority.

## Inputs used

Read in full before any command (after the checkpoint first-write): the approved change plan `planning/2026/09-september/28-plan-n424-mfa-lnbits-removal/wp-build06-plan.md` (marker WP-BUILD-06-PLAN-2026-09-28; acceptance criteria Section 9; exit gate Section 9 line 200) and the implementation report `planning/2026/09-september/28-plan-n424-mfa-lnbits-removal/wp-build06-impl-report.md` (marker WP-BUILD-06-IMPL-2026-09-28; treated as context only, never as evidence). The Implementation Agent's reported numbers were never copied — every number below is from this session's own command runs at the identified artifact.

## 1. Change plan reference and artifact identity verified

Change plan: `wp-build06-plan.md` (WP-BUILD-06-PLAN-2026-09-28), exit gate: tsc 0, full vitest green, criteria 3/4/5/7 green by name filter, grep-zero gate clean, secret scan clean, package diff empty, ports free after the suite.

Artifact verified by own commands at `C:\Users\ov1kn\satnamd`:

- `git rev-parse e7efc783bf513a200ecc7f2577df8dc0e8a3bc00` returned `e7efc783bf513a200ecc7f2577df8dc0e8a3bc00` — commit exists.
- `git rev-list --parents -n 1 e7efc78` returned `e7efc78 558b735d7b4677d807582f7b81900b42e2375dc9` — parent is exactly the plan baseline `558b735` (REPAIR GROUP R3 boundary). `git log --oneline -3` shows `e7efc78` atop `558b735` atop `80e3c47`.
- `git diff 558b735..HEAD --name-only` returned exactly 8 paths: `src/index.ts`, `src/lib/config.ts`, `src/lib/dryGuard.ts` (NEW), `src/lib/paymentBroker.ts`, `src/lib/registrar.ts`, `src/lib/strfry.ts`, `src/lib/vault/index.ts`, `tests/wp06-consumer-guards.test.ts` (NEW). This is exactly the plan Section 4 allow-list (new dryGuard.ts plus consumer wiring plus one-spot vault C6 fix plus new guards test file); `src/lib/nfc/verifier.ts` is untouched, which the plan permits as no-change with read evidence, and the read evidence is recorded below. `git diff --stat` shows `8 files changed, 632 insertions(+), 7 deletions(-)`.
- `git status --short --untracked-files=no` (tracked tree) returned empty — clean. The untracked-only listing shows only `.bak-*` recovery snapshots (including the six `.bak-wp-build06-2026-09-28` files the implementation report declares per Standard D); none are staged, committed, or part of the boundary commit.

No artifact mismatch occurred, so testing proceeded on the identified artifact. HEAD at verification time was `e7efc78` itself.

## 2. Test plan executed: criterion-to-test mapping

Every plan Section 9 criterion was mapped to an executed check run in this session:

- Criterion 1 (typecheck gate) → `./node_modules/.bin/tsc.cmd --noEmit`, own run.
- Criterion 2 (full suite green) → `npx vitest run`, own run.
- Criterion 3 (dry-invoice-rejected-from-spend) → `npx vitest run tests/wp06-consumer-guards.test.ts -t "dry-invoice-rejected-from-spend"`, own run, plus code-read of guard order (`src/lib/paymentBroker.ts` lines 252-261 vs capability check at line 264) and named-error mapping (`src/index.ts` lines 400-406).
- Criterion 4 (dry-badge-rendered) → `-t "dry-badge-rendered"`, own run, plus code-read of preview badge (`src/index.ts` lines 415-426), intent/receipt `badge: "Live"` (`src/lib/paymentBroker.ts` lines 193 and 217), and birth dry contract.
- Criterion 5 (production-assert) → `-t "production-assert"`, own run, plus code-read of boot-FATAL (`src/lib/config.ts` lines 87-93), runtime gate (`src/index.ts` lines 620-624; `src/lib/dryGuard.ts` lines 46-48), and the fail-if-shipped test shape (`tests/wp06-consumer-guards.test.ts` lines 347-356).
- Criterion 6 (grep-zero + coverage + secret scan) → own `rg` runs for dry literals and consumer call sites, own `rg` secret scan over the diff, own package-diff gate.
- Criterion 7 (hardening gates) → `-t "hardening"`, own run, plus code-read of OBS-1 limiter (`src/index.ts` lines 442-445), OBS-2/C6 fixed reason (`src/lib/vault/index.ts` lines 171-174), and the C-1 sweep (`git grep -n -i -E "lnbits|mock|demo|degraded"`).
- Criterion 8 (no-new-dependency gate) → own `git diff <baseline>..HEAD -- package.json package-lock.json`.
- Criterion 9 (report + gate message) → this verdict file plus the quoted checkpoint line below.

## 3. Full test inventory run: suite, counts, pass/fail

Own full run `npx vitest run` at `e7efc78` (raw output recorded in session): 14 test files passed, 237 tests passed, 1 skipped, 0 failed, raw exit 0, duration about 10 seconds. The single skip is the pre-existing POSIX-only file-mode test in `tests/wp06-vault-custody.test.ts` skipped on win32, unchanged from baseline and presented as a skip, never as a pass. This matches the expected shape (14 files, 237 passed / 1 skipped) and exceeds the 13-file baseline by exactly the new `tests/wp06-consumer-guards.test.ts` (24 tests).

Own targeted filter runs at `e7efc78`, all raw exit 0:

- `-t "dry-invoice-rejected-from-spend"`: 8 passed, 16 skipped (of 24), exit 0.
- `-t "dry-badge-rendered"`: 6 passed, 18 skipped (of 24), exit 0.
- `-t "production-assert"`: 5 passed, 19 skipped (of 24), exit 0.
- `-t "hardening"`: 5 passed, 19 skipped (of 24), exit 0.

Own typecheck `./node_modules/.bin/tsc.cmd --noEmit`: empty output, raw exit 0.

## 4. Per-criterion verdicts: Pass / Fail / Unverifiable, each with evidence reference

| Criterion | Verdict | Evidence |
|---|---|---|
| 1. Typecheck gate (`tsc --noEmit` exit 0, empty) | Pass | Own run at e7efc78: empty output, `TSC_RAW_EXIT:0`. |
| 2. Full suite green (14 files incl. new file, exit 0, skip honestly presented) | Pass | Own `npx vitest run`: 14 passed files, 237 passed / 1 skipped / 0 failed, `VITEST_FULL_RAW_EXIT:0`. |
| 3. Dry-invoice-rejected-from-spend (unit prefix table + HTTP 400 `dry_value_rejected` before policy) | Pass | Own filter run 8/8 exit 0. Code-read: `src/lib/dryGuard.ts` lines 7-13 (five-prefix table), 23-26 (`isDryValue` substring `.includes`, non-strings false), 30-33 (`assertNotDryForSpend` throws `{reason: "dry_value_rejected"}`); `src/lib/paymentBroker.ts` lines 256-261 (guard first, value-free log, `{reason: "dry_value_rejected", statusCode: 400}`) positioned before the capability check at line 264 (normative order pinned); `src/index.ts` lines 400-406 (400 mapping preserved, no other mapping changed); `src/lib/registrar.ts` line 56 and `src/lib/strfry.ts` lines 81-83 (sign/publish choke points). |
| 4. Dry-badge-rendered (preview Dry/Live, birth contract, intent/receipt dry-zero) | Pass | Own filter run 6/6 exit 0. Code-read: `src/lib/dryGuard.ts` lines 38-39 (`dryBadge` two-state, no third state); `src/index.ts` lines 418-425 (preview carries additive `{dry, badge}`; dry-unparseable labeled 200 Dry at line 421 — see LOOP adjudication 2; non-dry garbage keeps 400 at line 422); `src/lib/paymentBroker.ts` lines 193 and 217 (`badge: "Live"` on intent/receipt, which exist only past the spend guard). |
| 5. Production-assert (fatal combination fails if shipped; clean boot + 403 otherwise; dev unchanged) | Pass | Own filter run 5/5 exit 0. Code-read: `src/lib/config.ts` lines 87-93 (boot FATAL on `production + ALLOW_DRY=true`, `.trim()` normalized, default-deny — see LOOP adjudication 1); `src/lib/dryGuard.ts` lines 46-48 (`allowDryExecution` false under production, `.trim()` normalized, single runtime truth); `src/index.ts` lines 620-624 (403 `dry_disabled_in_production` after the dry gate). Test-read: `tests/wp06-consumer-guards.test.ts` lines 347-356 (boot capture with `NODE_ENV=production SATNAMD_ALLOW_DRY=true` asserts non-zero exit plus the FATAL separation line — this test goes red if the combination ships, which is the assert doing its job), 358-367 (padded `" true "` also FATAL — trim pinned), 388-397 (clean production boot plus dry birth 403), 399+ (dev boot unchanged). |
| 6. Grep-zero + coverage + secret scan | Pass | Own `rg -n "noffer1dry_\|ndebit1dry_\|nmanage1dry_\|dry_delegation_" src --glob '!*.bak-*' -l` returned exactly `src/lib/dryGuard.ts` and `src/lib/botMother.ts` (vocabulary owner plus producers; zero consumer files inline a dry literal). Own consumer-coverage `rg` enumerates exactly pay (`src/lib/paymentBroker.ts:257`), preview (`src/index.ts:418`), birth gate (`src/index.ts:622`), sign (`src/lib/registrar.ts:56`), publish (`src/lib/strfry.ts:81`) plus the definitions in `dryGuard.ts` and a comment reference in `config.ts:86` — every call site maps to the plan's consumer list (pay, preview, sign, publish, birth gate) with no unmapped consumer. Own `rg` secret scan over the `src tests` diff returned zero matches (rg exit 1 = clean). |
| 7. Hardening (log whitelist, OBS-1 limiter, OBS-2/C6, C-1 sweep) | Pass | Own filter run 5/5 exit 0. Code-read: SEC-WPB2-02 completion — `src/lib/vault/index.ts` lines 171-174 (fixed `mark_clear_failed`, never the raw fs message) plus value-free guard logs (`paymentBroker.ts:259` field+reason only; `strfry.ts:82` id-prefix+reason only); OBS-1 — `src/index.ts` lines 442-445 (init limiter first action, standard 429 plus numeric `retryAfterMs`, mirroring provision at line 461); C-1 — `src/index.ts` line 385 now reads "mandate-gated pay (rail-agnostic; rail configured only under its own authorization)" and line 402 reads "never leak rail admin key or preimage" (comment text only, no logic); own C-1 sweep `git grep -n -i -E "lnbits\|mock\|demo\|degraded"` shows only baseline context (demo-era lines 72/81/82, capability-demo line 244, broker historical lines 122/326) with both C-1 tokens gone and no other diff. `src/lib/nfc/verifier.ts` read in full (48 lines): the SUN path takes hex-only `pHex`/`cHex` through `parseScanPayload`, so a `dry_`-marked value (non-hex underscore) cannot traverse it — no-change with read evidence holds, pinned by the hex-shape assertion in the consumer-coverage test. |
| 8. No-new-dependency gate (package diffs empty) | Pass | Own `git diff 558b735..e7efc78 -- package.json package-lock.json` returned empty output, exit 0. |
| 9. Report + gate message | Pass | This verdict file; checkpoint line quoted in Section 13; commit evidence stated below (no commit by QA). |

No criterion is marked Unverifiable. No criterion failed.

## 5. Environment record: OS, runtimes, dependency versions, configuration class, sandbox posture

OS: win32. Runtimes (own runs): node `v24.19.0`, vitest `3.2.7`, git `2.49.0.windows.1`. Typecheck via the repo-local `./node_modules/.bin/tsc.cmd` (no install performed). Dependencies: unchanged from baseline (package diff empty; 10 runtime deps per the plan survey, carets untouched). Configuration class: synthetic test secrets via explicit env overrides in spawned daemons plus temp vault roots on ports 18782-18785; production-like boot captures used synthetic values only. Sandbox posture: read-only workspace plus local test execution; `.env` never opened; no live endpoint, relay, or Supabase surface contacted; no network egress beyond localhost test daemons. Ports 18782/18783/18784/18785 all verified free after the suite (`TcpTestSucceeded=False` on each).

## 6. Regression sweep results

The full suite IS the regression sweep: all 13 pre-existing files re-ran green alongside the new file (14/14 files passed). Adjacent behavior explicitly observed green inside the full run: birth-mount (30 tests), birth-convergence (10 tests), payment-broker (14 tests), fail-closed-boot (8 tests), activation-fail-closed (12 tests), issuer-mounts (33 tests), vault-custody (25 tests + 1 pre-existing skip). No neighbor broke. Non-dry garbage preview still returns 400 (regression pinned inside the badge filter run).

## 7. Security-relevant test results where triggered

This package is security-sensitive (money-path settlement guard, signing/publish guards, production-separation boot assert, issuer-route limiter, vault reason-string change), so per-package Security review of this implementation runs before release routing regardless of this QA verdict. Executable evidence for the Security Agent:

- Spend guard fires before capability checks (guard at `paymentBroker.ts:257`, capability at line 264; no-capability dry test pins the order behaviorally); dry POST `/agent/pay` returns 400 `dry_value_rejected` with no settlement side effect.
- Registrar `signPayload` throws on dry payload (`registrar.ts:56`) — no signature is produced over a dry identifier.
- Relay `publishEvent` denies dry content/tags without touching the network (`strfry.ts:81-83`).
- Production + dry-true cannot boot (FATAL at `config.ts:90-91`); production with dry denied stays booted and refuses dry birth with 403 (`index.ts:622-623`).
- Init route is rate-limited (429 + numeric `retryAfterMs` at `index.ts:444-445`).
- Log lines are value-free with fixed reasons (guard logs carry field/id-prefix + `dry_value_rejected`, never the value).
- Secret scan over the diff is clean; no secret, credential, PII, payment data, or production export appears in fixtures, logs, or this report.

QA assigns no severity; these observations are supplied with file and line references for the Security Agent's verdict.

## 8. Failures: change-caused vs. pre-existing, with reproduction detail

Change-caused failures: none. Every executed check passed on the first QA run; no retries were needed and none were performed.

Pre-existing failures observed that this change did not cause: none. The single skip (`tests/wp06-vault-custody.test.ts` POSIX-only file-mode test, skipped on win32) predates this package, is unchanged, and is reported as a skip.

## 9. Flakiness observed, with evidence and routing

None observed. Each filter ran once and passed; the full suite ran once and passed. No test was retried, quarantined, or skipped on QA authority. Limiter-window behavior (11th rapid init is 429) passed deterministically in this run.

## 10. Coverage statement: what was tested, what was not, and why

Tested at the identified artifact with executed evidence: typecheck, the full 14-file suite, all four named filters, the guard-order code-read, the badge-shape code-read, the production boot-FATAL plus 403 runtime gate, the grep-zero and consumer-coverage gates, the secret scan, the package-diff gate, the C-1 sweep, the OBS-1/OBS-2 code-reads, the verifier no-bypass read, and post-suite port freedom.

Explicitly not tested, with reasons: live CLINK settlement (no rail exists; deploy-gated by plan), hardware tap-plus-PIN / NFC ceremonies (named authorizations, out of scope), backup-restore and threshold/revoke drills (named authorizations), NIP-98 end-to-end behind a real proxy (C9 posture belongs to WP-BUILD-07), cross-process rate-limit semantics (single-instance in-memory bound, unchanged and documented), and staging/production boot captures under a production-like env beyond the synthetic-secret captures (staging resolution belongs to deploy authorization). These are Requires Verification items for later gates, not gaps in this package's exit gate.

## 11. Known limitations and Requires Verification items

Known limitations carried from the implementation handoff (confirmed, not new findings): the two LOOP-class resolutions documented below (QA-adjudicated here, Security to confirm); `config.allowDry` is exported for inspectability while the runtime gate consumed is `allowDryExecution()` — both agree in all tested combinations; rate limiters remain single-instance in-memory (documented bound, unchanged).

Requires Verification (for later gates, unchanged from the plan): gate re-runs by Security with attached outputs; production-assert captures under a production-like env at deploy authorization; NIP-98 end-to-end behind a real proxy (WP-BUILD-07); live-path settlement once a rail exists (deploy-gated); cross-process limiter semantics (unchanged bound); hardware, backup, and threshold/revoke drills (named authorizations). No `.env` content was used or is needed for any of these.

## 12. Release recommendation and smoke-check suggestions for DevOps and Release

QA recommendation: PASS-WITH-CONDITIONS — the artifact satisfies every WP-BUILD-06 acceptance criterion with executed evidence, subject to the two LOOP adjudications below (which QA approves as fail-closed-preserving) and to the mandatory per-package Security review before any release routing. QA authorizes nothing; this recommendation is evidence for the release decision only.

Conditions:

- Condition A (LOOP 1 — config production default-deny): APPROVED by QA as fail-closed-preserving. The plan snippet's verbatim `(process.env.SATNAMD_ALLOW_DRY ?? "true").trim()` would FATAL production boot even with ALLOW_DRY unset, contradicting the plan's own Section 6 prose, its plan-level security condition 4, and criterion 5 (unset under production must boot clean and refuse dry at runtime with 403). The shipped form at `src/lib/config.ts` lines 87-93 (`?? (production ? "false" : "true")`, still `.trim()`ed, explicit `"true"` still FATAL at lines 90-91) resolves the contradiction in the fail-closed direction: production defaults to dry-denied, and the dangerous combination still cannot ship. Proven by the passing production-assert captures (including the padded-value trim pin). No weakening; Security to confirm.
- Condition B (LOOP 2 — preview dry-unparseable labeled 200 Dry): APPROVED by QA as fail-closed-preserving. Real BOLT11 can never contain a dry marker (bech32 charset admits no `_`-bearing `dry_` family token), so the plan line "a dry input still parses" cannot occur for a genuinely dry-marked invoice. The shipped form at `src/index.ts` lines 420-423 returns labeled 200 `{dry: true, badge: "Dry", unparseable: true}` for dry-unparseable input while non-dry garbage keeps the existing 400 — additive-only for parseable inputs, display-only on a route that never settles. Settlement stays guarded regardless of preview output. No weakening; Security to confirm.

Production-safe smoke-check recommendations (for the Release Agent post-deploy, never executed by QA): boot with `NODE_ENV=production` and ALLOW_DRY unset must succeed and must answer a dry birth attempt with 403 `dry_disabled_in_production`; boot with `NODE_ENV=production SATNAMD_ALLOW_DRY=true` must refuse before any route mounts with the FATAL separation line; POST `/agent/pay` with a dry-marked invoice must return 400 `dry_value_rejected`; GET `/agent/pay/preview` over a live-shaped invoice must return `badge: "Live"`. No smoke check touches settlement, keys, or customer data.

## 13. Recommended next handoff and founder approval requirement

Recommended next handoff: per-package Security review of this implementation (verdict condition carried from the implementation handoff), then release routing. Work state: `Ready for Review` to `Security Review` (security triggers present and all QA criteria pass). QA does not move work toward deployment authorization.

Founder approval required: Yes for package start item already granted by the implementation dispatch and for any future flag flip or deploy; No for this local verdict artifact. Any push of the boundary commit remains founder-gated and was not performed.

## Claims requiring verification

None within this verdict's scope — every Pass above cites an executed command or a read file and line. The Requires Verification items in Section 11 belong to later gates and are labeled as such.

## Risks, blockers, or dependencies

No blockers found by QA. Residual risk is the standing F-SEC-04 (live `.env` ceremony, founder-gated, untouched by this package) and the deferred items the plan records with rationale (OBS-3 status mapping, OBS-4 counter strictness, C9 trust-proxy for WP-BUILD-07, R1-lane tokens and the `:81` live string untouched). Sequencing dependency: WP-BUILD-07 consumes these guards for its readiness review.

## Assumptions and conflicts

Assumptions: the dry markers in `DRY_PREFIXES` are the complete producer vocabulary (verified by the producer grep survey — literals appear only in `botMother.ts` and `dryGuard.ts`); `bolt11` remains load-bearing and unchanged; nothing assumed about `.env` contents (never opened). Conflicts: the two plan-snippet-vs-prose contradictions above were recorded as findings and adjudicated as LOOP resolutions in Section 12 — QA did not silently reconcile them, and the file and line evidence is stated for Security to confirm.

## Deletion disposition

N/A — this QA task deletes, removes, hides, or quarantines nothing. No stub removed, no route hidden; the C-1 `:384`/`:401` edits verified here are comment amendments, not deletions.

## Preserve artifact

N/A — no new preserve artifact is created by this QA verification beyond the git chain (`e7efc78` atop `558b735`), which is referenced, not modified.

## Commit evidence, mutation report, modality

Commit evidence: no commit. No code edit, git add/commit/push, install, or live contact ran in this QA session; the sole writes are the checkpoint file and this verdict file in the Company OS planning folder. Mutation report: no file in `C:\Users\ov1kn\satnamd` was edited, added, or deleted by QA. Modality: text-only Tier 0; no vision model invoked.

## Findability footer

File existence: this verdict exists at `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-build06-qa-verdict.md`. Checkpoint exists at `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\checkpoint-wp-build06-qa-2026-09-28.md` (written FIRST, before any command; session id `wp-build06-qa-2026-09-28`, plan id `28-plan-n424-mfa-lnbits-removal`, childPids []; final line quoted here: `last completed step: 9 (code-reads done: dryGuard 49 lines marker table + .includes substring + .trim(); pay guard paymentBroker 257 before capability 264 with 400; preview index 418-425 + dry-unparseable 421 vs 400 at 422; birth 403 gate index 622-623; boot-FATAL config 87-93; registrar 56; strfry 81-83; vault C6 173; OBS-1 limiter index 444-445; C-1 reword index 385+402; badges Live paymentBroker 193+217; LOOP both preserve fail-closed; rg dry-literal only botMother+dryGuard; consumer sites pay/preview/birth/sign/publish; package diff empty exit 0; rg secret scan exit 1 clean; .env never opened)`). Grep round-trip: search for marker `WP-BUILD-06-QA-VERDICT-2026-09-28` in the plan folder returns a match in this file (marker line plus this footer line — one grep round-trip completed and recorded here).

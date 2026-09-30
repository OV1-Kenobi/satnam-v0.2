# WP-CLAIM-FOUNDRY-BUILD — QA acceptance verdict

Marker: WP-CLAIM-FOUNDRY-QA-VERDICT-2026-09-29-SATNAM.

- Plan id: 29-plan-claim-foundry-ui
- Session id: wp-claim-foundry-qa-2026-09-29
- Plan: `planning/2026/09-september/29-plan-claim-foundry-ui/wp-claim-foundry-build-plan.md` (711 lines, read in full)
- Security plan verdict: `planning/2026/09-september/29-plan-claim-foundry-ui/wp-claim-foundry-sec-plan-verdict.md` (153 lines, read in full)
- Implementation report: `planning/2026/09-september/29-plan-claim-foundry-ui/wp-claim-foundry-impl-report.md` (211 lines, read in full — context only, numbers never cited as evidence)
- Modality: text-only Tier 0. No image, screenshot, diagram, chart, video, or OCR task was present; no vision path used or claimed.
- Work state: `Ready for Review` → `Security Review` (security triggers present; plan §3 gate 4 mandates Security re-review of implementation outputs before release routing).
- Commit evidence: no commit. QA wrote one checkpoint and this verdict inside the existing planning folder; no source file edited, staged, committed, or pushed; no install; no live contact; no hardware. `.env` was never opened.

## Verdict: PASS-WITH-CONDITIONS

Every labelled acceptance criterion (C1–C13) **Passes** on the identified artifact with independently executed evidence recorded below. No criterion Fails. No criterion is Unverifiable within the in-repo scope the plan claims (stubbed-server contract; live-DB behaviour is an explicit coverage boundary, not a criterion).

"With-Conditions" because release is still gated by items this package correctly leaves open: mandatory Security re-review of these implementation outputs, the three §20 founder decisions, founder proofread of new copy, the live-enrollment authorization, migration-application confirmation for 010/011, and the deployed rate-limit/NIP-98 configuration. QA evidence supports a release decision; it does not grant deployment authority.

## 1. Change plan reference and artifact identity verified

- Commit under review: `728248fd9fbf9f2a9569d65fdcb0e0f45fab0c79` — verified present via `git rev-parse --verify` (returned the full SHA).
- Message: `feat(claim-foundry): Claim path + Foundry UI over preserved register-identity actions [29-plan-claim-foundry-ui]`.
- Parent nuance (recorded honestly): the brief states "parent is the merged master tip 1d71e52". Observed: direct parent is `c1ec7095a1a22a1ff938fa3fb671db1fc170ce31`; `1d71e5226d4e679af6406cce7b72d0018530f2c4` is an ancestor (`git merge-base --is-ancestor` exit 0). The 4 intermediate commits (`d440cd4`, `e3ad7d1`, `75f2e5e`, `c1ec709`) are planning-only (`git log --stat` shows only `planning/` paths, 218 files in the relocation commit, then plan/checkpoint/report files — no `src/`, `netlify/`, `database/`, or config paths). Code base at the review commit therefore descends from the preserve artifact with no intervening code change. Not a finding against the artifact; the brief's "parent" wording is imprecise and is corrected here.
- File set: `git show --name-status` → 3 Modified (`netlify/functions/register-identity.ts`, `src/App.tsx`, `src/pages/AuthPage.tsx`) + 26 Added (3 pure-logic, 2 content, 10 components, 1 page, 10 tests) = **29 paths**, matching the §10 allow-list exactly. `--stat` → `29 files changed, 6208 insertions(+), 99 deletions(-)`, matching the implementation report's counts (independently observed, not copied as proof).
- Tree: `git diff --name-only` (tracked) EMPTY; `git status --porcelain` shows only 7 untracked planning-folder session artifacts (checkpoints, sec verdict, impl report, this QA checkpoint). Tracked tree clean. No push was verified by absence of any push action in this session (QA performs no push); HEAD remains the local boundary commit.

## 2. Test plan executed: criterion-to-test mapping

Per plan §12 (keying on labelled C1–C13, not the §13 "twelve" prose — the sec verdict's documentation point, confirmed):

| Criterion | What it proves | Evidence executed by QA |
|---|---|---|
| C1 type-check | `tsc` clean | `npx tsc --noEmit` (this session) |
| C2 full suite | no regressions | `npx vitest run` full (this session) |
| C3 decision 1 advanced-link | manual-first, honest pending | `claim-advanced-link.test.tsx` (12) + code-read D1 |
| C4 decision 2 solo auto-skip | `['name','claim']`, one POST | `claim-solo-autoskip.test.tsx` (5) |
| C5 decision 2 amendment multisig opt-in | unchecked default, no PIN | `claim-multisig-optin.test.tsx` (9) + PIN greps |
| C6 decision 3 name-last | `group_create`→`agent_deploy`→`register`, scoped Resume | `claim-name-last.test.tsx` (5) |
| C7 decision 7 ModeGate + convergence | triplet agreement; no direct writes | `claim-mode-gate.test.tsx` (19) + anchored rg proofs |
| C8 decision 5 no-PIN-display | absence as test + greps | `claim-no-pin-display.test.ts` (13) + PIN/print/clipboard greps |
| C9 decision 8 counts-only | counts, no identities | `threshold-counts-only.test.tsx` (5) |
| C10 Foundry behaviour | active creator, invited semantics, guardrails, Resume | `foundry-flow.test.tsx` (18) |
| C11 client mirror | bot payload validation parity | `bot-binding-payload.test.ts` (13) |
| C12 three server actions | NIP-98-first, active-only auth, refusals, 409s, no audit write | `register-identity-bot-actions.test.ts` (43) |
| C13 invariants (rg equivalents only) | secret/OPFS/console hygiene; 8 functions; 21 deps | rg set + counts (this session). `check:invariants` NEVER cited (Windows-vacuous per plan §12 C13 + sec Ruling 1 — honored) |

## 3. Full test inventory run: suite, counts, pass/fail

- `npx tsc --noEmit` → no output, `TSC_EXIT:0`. **PASS.**
- `npx vitest run` (full) → `Test Files 66 passed | 1 skipped (67)`, `Tests 1731 passed | 3 skipped (1734)`, `Duration 88.71s`, `VITEST_EXIT:0`. **PASS, zero failures.** Matches the expected shape (~66 files, ~1731/3); exact numbers independently observed this session.
- Targeted filters, each `npx vitest run <file>` with raw exit 0, all observed this session:
  - claim-advanced-link: 12 passed, exit 0
  - claim-mode-gate: 19 passed, exit 0
  - claim-multisig-optin: 9 passed, exit 0
  - claim-name-last: 5 passed, exit 0
  - claim-solo-autoskip: 5 passed, exit 0
  - threshold-counts-only: 5 passed, exit 0
  - foundry-flow: 18 passed, exit 0
  - bot-binding-payload: 13 passed, exit 0
  - claim-no-pin-display: 13 passed, exit 0
  - register-identity-bot-actions: 43 passed, exit 0
  - Total new-package tests: 142, all green.
- Migration gate (brief's "migration gate" filter): `BOT_ACTIONS_MIGRATION_APPLICATION_CONFIRMED` defined once at `src/lib/claim/claim-path.ts:59` as `export const ... = false`, asserted `false` with no `let` and no `process.env` read in `register-identity-bot-actions.test.ts:772-778` (43-test file, green). Verified by rg + passing test. **PASS.**

## 4. Per-criterion verdicts

- **C1 — Pass.** `npx tsc --noEmit`, no output, exit 0 (this session).
- **C2 — Pass.** Full suite 1731 passed / 3 skipped, 0 failures, exit 0 (this session). Skips are pre-existing (NIP-46 relay-gated, Bifrost infra-pending per report; QA observed the skip counts, not their causes — cause attribution is the report's claim, carried as context).
- **C3 — Pass.** 12/12 green; code-read confirms `ADVANCED_LINK_LABEL='Advanced'`, `PENDING_PILL='Pending live demo'`, `aria-expanded` on the disclosure, Bot-Mother card only on expansion (ClaimPathChoice.tsx + claim.ts).
- **C4 — Pass.** 5/5 green; `birthStepOrder`/`isSoloAutoSkip` present at claim-path.ts:120-129 with `steps.push('claim')` last.
- **C5 — Pass.** 9/9 green; opt-in `useState(false)`, unchecked-by-default documented, second share `unbound_awaiting_tag`, no multi-factor claim in copy (MultisigOptIn.tsx).
- **C6 — Pass.** 5/5 green; ordering + prefix-preservation + scoped `Resume` present (claim-path.ts:112-124,225-240; BotMotherBirthSequence.tsx).
- **C7 — Pass.** 19/19 green; `gateAgreement` + `pillLabelFor` + `CONFIRM_CHECKBOX_LABEL='I understand this writes to the shared directory.'` + `DRY_BANNER='Nothing was written.'` present; live label rendered structurally from `writingVerb` (no `buttonLabel` prop — Condition 3 folded). Convergence: `createClient|supabase` over extended set EMPTY (exit 1); `.from('`/`.from("` fixed-string greps EMPTY (exit 1 each); `createClient|@supabase/supabase-js` over `src` EMPTY; `.insert|update|upsert|delete` over extended set EMPTY; `sign_event_audit` over extended set EMPTY; positive `register-identity` matches in `claim-path.ts` (`REGISTER_IDENTITY_PATH`) and `binding-payload.ts`. The one raw-pattern innocent match (`Array.from(bytes)` in FoundryBuildPage.tsx:26) was confirmed as the standard-library idiom Condition 8 predicted — it does not appear in the anchored proofs.
- **C8 — Pass.** 13/13 green; `show/copy/display/export/print-pin` grep EMPTY (exit 1); `window.print|media print|print.css` EMPTY (exit 1); `clipboard|navigator.share|writeText` over new UI paths matches exactly one comment line stating the affordance does NOT exist (MultisigOptIn.tsx:14) — no executable exfil path.
- **C9 — Pass.** 5/5 green; `ThresholdCountsPanel` props are `{threshold, collected}` only — no participant list by construction; `pubkey|npub` matches in that file are only the decision-8 comments.
- **C10 — Pass.** 18/18 green (Foundry flow incl. guardrails/refusals/Resume per test names; QA executed the file, did not re-assert each sub-proof by hand — the 18 passing assertions are the evidence).
- **C11 — Pass.** 13/13 green; `delegation_token: null` always (`binding-payload.ts:257`), refusal message present (:71), server mirrors refusal + NULL write (`register-identity.ts:920-930,993`).
- **C12 — Pass.** 43/43 green; action allowlist + `bot_bind`/:764, `bot_delegate`/:897, `bot_approval_policy`/:1021 branches present; preamble (NIP-98-first, replay fail-closed) untouched; `recordRateLimitEvent` call sites present; per-pubkey posture covered by named assertions in the 43-test file (Condition 1 folded — QA executed the tests, and observed the code comments at :229-230 documenting the posture decision).
- **C13 — Pass (rg equivalents only).** `encrypted_nsec|secret_key|private_key` in `database/*.sql`: 7 matches, all `--` S1 absence comments + one application-code comment (same shape as reported; QA observed the matches are comment lines). `@sentry/` in package.json EMPTY. `localStorage.setItem(nsec|priv|secret|key|pairing)` in `src`: matches only pre-existing files outside the allow-list (none in new paths — separate `LS:1` empty check on new paths). OPFS/`cmacHex|piccDataHex`/secret-console patterns: EMPTY per report; QA re-ran the new-path halves (localStorage, console) EMPTY and the function/dependency counts directly: `netlify/functions/*.ts` = exactly 8 (check-username, issuer-registry, nip05-resolver, nwc-proxy, register-identity, simpleproof-anchor, unified-comms, well-known-agent); `package.json` dependencies = 21 (enumerated). `check:invariants` was never run and is never cited — the Windows-vacuity caveat is honored.

No Fail. No Unverifiable within the plan's claimed scope.

## 5. Environment record

- OS: Windows 10 Pro, version 2009 (PowerShell `Get-ComputerInfo`).
- Runtimes: node v24.19.0, npm 11.6.0, vitest 2.1.9 (win32-x64), ripgrep 15.2.0.
- Dependencies: `package.json` dependencies 21 (listed in §4/C13); no new dependency added (`package.json` untouched by the commit — not in the 29 paths).
- Configuration class: local development checkout; no env values read; `.env` never opened; no network, database, relay, wallet, or hardware contact.
- Sandbox posture: read-only plus local test runs (`npx tsc`, `npx vitest`, `rg`, `git` reads). No edits, commits, pushes, installs, migrations, or live calls.

## 6. Regression sweep results

The full suite IS the regression sweep: 66 files passed, 1 skipped; 1731 passed, 3 skipped; 0 failures. Every previously passing test still passes (no baseline count was available to QA from an independent pre-change run — the baseline comparison rests on the report's prior-session record, which QA treats as context, not evidence; what QA states as evidence is that the full suite at THIS commit is green with no failures and the new files contribute 142 of the passing tests). No change-caused failures. No pre-existing failures observed (only pre-existing skips by count).

## 7. Security-relevant test results where triggered

Triggers present (authN/Z, tenant isolation, key custody, agent authority, new write surface). Executed evidence:

- NIP-98-before-business-logic per new action: covered by the 43-test server file (green).
- Active-guardian-or-steward-only authorization (invited refused) for all three actions: covered by the same file (green); code-read confirms the `status:'active'` filter shape reused.
- `guardian`/`steward` refused as bot roles; offspring-requires-parent-in-group; client depth untrusted; duplicate active policy → 409: covered by the same file (green).
- No `sign_event_audit` write from any UI-driven path: rg EMPTY over extended set + named test assertions (green).
- No PIN/share/key display, copy, export, share, clipboard, or print path: greps + 13-test file (green).
- `delegation_token` refused, stored NULL: code + test (green).
- Dry writes nothing (`DRY_BANNER`, `buildDryPreview` posts nothing, no network call); live gated by `liveAuthorized=false` default with `Live (locked — enrollment pending)`; no production setter/env flag can flip it (asserted in the 43-test file's migration-gate block + mode-gate tests).
- Secrets hygiene: no secret values in outputs; diff secret-grep hits are only `vault.getNsec(npub)` / `buildNip98AuthHeader(secret…)` call patterns (the preserved vault-at-call-time shape), plus `nsec1`-rejection guard literals. No hardcoded keys, tokens, passwords, or API keys observed.

Severity assignment and security verdict belong to the Security Agent. One observation routed: the `secretHex` prop-drilling in FoundryBuildPage/FoundryFlow (secret held in page state, passed as prop) matches the observed code and the preserved `RegisterView` pattern of reading from vault at call time — QA notes the shape, assigns no severity.

## 8. Failures: change-caused vs. pre-existing, with reproduction detail

- Change-caused failures: none. Zero failing tests at this commit.
- Pre-existing failures: none observed. Pre-existing skips: 1 file / 3 tests (counts observed; cause attribution carried as context from the report).
- Reproduction detail: not applicable — nothing failed. Had anything failed, the smallest repro, input/expected/actual, and command would be recorded here.

## 9. Flakiness observed, with evidence and routing

None observed. Each targeted file was run once (plus the full run containing them); all passed first try. No retries were performed and none were needed. No quarantine, skip, or retry-until-green.

## 10. Coverage statement: what was tested, what was not, and why

- Tested: all 12 labelled criteria at the cheapest genuine level (unit for logic/ordering/gating/payloads, component render for UI decisions, mocked-server integration for the three actions, grep proofs for absences, counts for ceilings) — all with executed evidence above.
- Tested: the eight decisions — (1) advanced-link + honest pending copy; (2) solo auto-skip + opt-in-as-choice; (3) name-last; (4) cross-domain blocked, no `<select>`/picker, static `resolveRequestedDomain(undefined)` + resolver note; (5) no PIN affordance; (6) correctly ABSENT revoke surface (only `suspended|revoked` status words in the kill-switch readout; no wipe/version/re-share UI — correct per the 009 schema lacking version columns); (7) per-step ModeGate triplet with structural verb; (8) counts-only panel. All confirmed by test + code-read.
- Not tested: live end-to-end behaviour against a real database/relay (no live DB, relay, wallet, NFC, or enrollment — excluded by §4, and the coverage boundary in §13 states the suite proves the stubbed-server contract only). Not tested: `sign_event_audit` server-side writer (owned by satnamd signer, out of scope by §7.4). Not tested: FROST single-owner two-of-two live ceremony shape (RV1/RV-A open; fail-closed intent-only branch governs and is what the tests assert). Not tested: deployed NIP-98/rate-limit config values (RV3/RV-B; in-repo posture tested only). These are explicit plan boundaries, not QA omissions, and each is carried in §11.

## 11. Known limitations and Requires Verification items

Carried open (not closed by this verdict): RV1/RV-A (FROST seam), RV2 (Hermes org identity), RV3/RV-B (deployed limits), RV4/RV-D (token minting; NULL default holds), RV-C (`our.`/`agent.` names post-picker-removal), RV-E (010/011 application + "DO NOT APPLY" header lift), RV-F (pre-existing stub ownership), the three §20 founder items (dry mechanic Option A, writer Option A, no-revoke Option A — implementation follows the recommendations but founder decision is still required), and founder proofread of `src/content/claim.ts` / `src/content/foundry-screens.ts`. The brief's "parent is 1d71e52" wording is corrected in §1 (direct parent `c1ec709`, ancestor `1d71e52`, planning-only intermediates). `[REQUIRES VERIFICATION]`: that the 1-skipped-file / 3-skipped-tests are the pre-existing relay/infra skips — QA observed counts only; file/test identities were not enumerated this session.

## 12. Release recommendation and smoke-check suggestions for DevOps & Release

- Recommendation: **not Ready for Release**. Route to **Security Review** (mandatory per plan §3 gate 4) with this evidence package. Release additionally requires: founder decisions on the three §20 items, founder copy proofread, live-enrollment authorization (separate per-occurrence gate), migration-application confirmation + header lift for 010/011, and deployed-config confirmation for the three actions' limits.
- Post-deploy smoke suggestions (for the Release Agent, never QA): with live enrollment authorized and migrations applied, verify (a) manual register writes once via the preserved action; (b) a bot bind → delegate → policy sequence returns identifiers and `active` status; (c) an invited member cannot bind/delegate/set-policy (refusal, no side effect); (d) dry-mode preview still posts nothing; (e) revocation remains unavailable (no surface implies none). All against staging/shared environments only, never production without Founder Deployment Authorization.

## 13. Recommended next handoff and founder approval requirement

- Next handoff: **Security Agent re-review of implementation outputs** (plan §3 gate 4), with this verdict + the implementation report + the 12-condition fold-in record attached. Then DevOps & Release readiness review. Failures: none to route to Implementation. No cross-orchestra item beyond the standing Orchestrator routing.
- Founder approval required: **YES** — (a) three §20 items; (b) RV4/RV-C/RV-E answers; (c) copy proofread; (d) any merge/push/deploy (this commit is local-only; QA authorizes nothing).

---

## Findability, dispositions, provenance

- Findability: this verdict lives at `C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\09-september\29-plan-claim-foundry-ui\wp-claim-foundry-qa-verdict.md`. Checkpoint: `checkpoint-wp-claim-foundry-qa-2026-09-29.md` in the same folder, quoting: last completed step: step 9 COMPLETE (convergence holds; 8 decisions mechanized; no stubs/synthetics/fail-open; dry writes nothing + labels honestly; 8 functions; 21 deps; secret scans clean; no .env opened). File existence plus one grep round-trip: `Bot-Mother birth` occurs in this folder's plan, decisions, and verdict artifacts (round-trip concept per plan §24; QA's round-trip term: `wp-claim-foundry-qa-verdict` — the filename itself is the retrievable key).
- Deletion disposition: N/A. QA deleted, removed, hid, renamed, or quarantined nothing.
- Preserve artifact: N/A. QA created one checkpoint + this verdict in the existing planning folder; wrote nothing to any tracked source file.
- Commit evidence: no commit (QA does not commit).
- Independence statement: every number above was produced by QA's own commands in this session (`git rev-parse/log/show/status`, `npx tsc --noEmit`, `npx vitest run` full + 10 targeted files, `rg` proofs, counts). The implementation report's numbers were used as expectations to check against, never as evidence. `scripts/check-invariants.mjs` was never run and is never cited.
- No `.env` content appears anywhere in this verdict or in any captured output. No secrets, PII, payment data, or production exports were created, copied, or committed.

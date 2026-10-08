# QA Verification Verdict — REMAINING-CODE CLEANUP (wp-leftover)

type: review
date: 2026-09-30
project: satnam-v0.2
plan id: 28-plan-n424-mfa-lnbits-removal
session id: wp-leftover-qa-2026-09-29
status: Security Review (all ACs pass with executed evidence; security triggers present so TASK-6 re-review is still required; RV-GROUPS founder decision carried as a condition)
tags: cleanup, qa-verdict, groups, clink-flag, ldk, nip26, satnam-v02
owner: Michael Ovsen
artifact: commit 7cb91ff56f8faf6b3e1b0a5ac415c6bee48db2aa (master, local only, no push)
verdict: PASS-WITH-CONDITIONS

> Independent verification. Every number below comes from commands this QA session ran itself against the identified artifact — no executor figures were copied. Read-only plus local test runs only: no code edits, no commits, no push, no installs, no live contact, no hardware. No `.env` file was opened.

## Objective

This report answers one question with evidence: does the artifact the Implementation Agent actually produced at commit 7cb91ff satisfy the eight acceptance criteria (AC-1 through AC-8) in the approved cleanup plan, and what conditions still attach before release.

## Inputs used

The approved cleanup plan at `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-leftover-cleanup-plan.md`, read in full (166 lines, AC-1 through AC-8).

The implementation report at `C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\09-september\29-plan-claim-foundry-ui\wp-leftover-impl-report.md`, read in full (119 lines, including its RV-GROUPS escalation) and treated as context only — its claims were re-proven, never trusted.

The artifact itself: the satnam-v0.2 tree at commit 7cb91ff, verified by identity before any testing.

## What you found, drafted, or changed

Nothing was changed. No code was edited, no test was altered, no commit was created. What was found is that all eight acceptance criteria pass on the identified artifact with executed evidence, and that the implementation report's RV-GROUPS escalation was handled the right way — so the gate stands, with three carried conditions named below. The full evidence, per-criterion verdicts, environment record, regression results, RV-GROUPS adjudication, coverage statement, and release recommendation follow in the sections below.

## 1. Change plan reference and artifact identity verified

Plan: `28-plan-n424-mfa-lnbits-removal`, cleanup plan `wp-leftover-cleanup-plan.md` (base commit 728248f). Artifact: boundary commit `7cb91ff56f8faf6b3e1b0a5ac415c6bee48db2aa` on `master`, local only.

Own runs (workdir `C:\Users\ov1kn\Documents\satnam-v0.2`):

1. `git rev-parse --verify 7cb91ff...` returned the SHA itself — the commit exists.

2. `git show -s --pretty=%P 7cb91ff...` returned `f1b030168cc07c74ce60a036e2940287c41eafef` — the parent is exactly the handoff's start HEAD f1b0301.

3. `git log --oneline -3` showed `7cb91ff feat(groups): remove mocks, dead clink flag, dry ldk modules [28-plan-n424-mfa-lnbits-removal]` on top of `f1b0301 docs(planning)...` — one change-group commit, message references the plan ID.

4. `git diff 7cb91ff^..7cb91ff --name-status` returned exactly the allow-listed paths and nothing else: modified `.env.example`, added impl checkpoint, modified `src/config/env.ts`, deleted all four `src/lib/ldk/` files, modified `src/pages/GroupsPage.tsx`, added the three new test files (`tests/pages/GroupsPage.test.tsx`, `tests/pages/GroupsPage-wiring.test.tsx`, `tests/lib/nip26-roundtrip.test.ts`). Stat: 11 files, 592 insertions, 72 deletions — matching the handoff's stated scope.

5. `git status --short --branch` showed `master...origin/master [ahead 8]` with one modified tracked file (the impl checkpoint) plus two untracked planning files (this QA checkpoint and the impl report). The tracked modification was verified by diff to be checkpoint progress lines only (STEP-8/STEP-9 lines appended after the boundary commit, exactly as the handoff predicted) — no source delta outside the boundary commit. Verdict on identity: VERIFIED, with that explained nuance recorded.

## 2. Test plan executed: criterion-to-test mapping

1. AC-1 (types) was verified by running `npx tsc --noEmit` directly and recording the raw exit code.

2. AC-2 (full suite green) was verified by running the full `npx vitest run` directly and recording the raw summary.

3. AC-3 (mock grep-zero) was verified by running the plan's exact probe `rg -n "MOCK_GROUPS|MOCK_CURRENT_PUBKEY" src netlify tests` and recording the exit code.

4. AC-4 (flag grep-zero) was verified by running the plan's exact probe `rg -n "isClinkEnabled|features\.clink|VITE_ENABLE_CLINK" src netlify tests`, plus a broad case-insensitive clink sweep to confirm the only residuals are the two allowed non-consumers.

5. AC-5 (ldk grep-zero plus directory gone) was verified by running the plan's symbol sweep plus a `Test-Path src/lib/ldk` directory check.

6. AC-6 (renders-without-mock) was verified by running the three new test files directly, and by reading the full GroupsPage source at the artifact commit to confirm the loading, empty, and error states are observably distinct and the creator is attributed to the real pubkey.

7. AC-7 (no-secret guards) was verified by running the plan's probe on GroupsPage plus a broader secret-pattern sweep over all five changed source and test files.

8. AC-8 (NIP-26 recorded) was verified by checking the installed `nostr-tools` version, counting the upstream `./nip26` export surface, listing build artifacts, confirming `src/lib/nip26/` is untouched by diff, and running the new round-trip tests under AC-2.

## 3. Full test inventory run: suite, counts, pass/fail

Own full-suite run on 2026-09-30: `npx vitest run` exited 0 with `Test Files 69 passed | 1 skipped (70)` and `Tests 1745 passed | 3 skipped (1748)` in 88.16 seconds. This matches the handoff's stated totals exactly (69 files, 1745 passed, 3 skipped) — but that match is noted as corroboration, not evidence; the evidence is this session's own run output quoted here.

Own targeted run: `npx vitest run tests/pages/GroupsPage.test.tsx tests/pages/GroupsPage-wiring.test.tsx tests/lib/nip26-roundtrip.test.ts` exited 0 with 3 files passed and 14 of 14 tests passed (6 plus 2 GroupsPage plus 6 NIP-26).

Own type run: `npx tsc --noEmit` exited 0 with zero output and zero errors.

## 4. Per-criterion verdicts with evidence reference

1. AC-1 (types, `npx tsc --noEmit` exit 0): Pass. Own run exited 0 with no output.

2. AC-2 (full suite green, zero failures): Pass. Own run: 69 passed and 1 skipped files, 1745 passed and 3 skipped tests, 0 failed, exit 0.

3. AC-3 (mock grep-zero): Pass. Own probe returned no hits (rg exit 1).

4. AC-4 (flag grep-zero): Pass. Own probe returned no hits (exit 1). The broad sweep returned only the two plan-allowed non-consumers (`src/hooks/useLNbits.tsx:206` error string and `src/lib/payments/scheduler.ts:13` comment), neither of which imports or calls the flag; `src/config/env.ts` and `.env.example` return zero for `clink`.

5. AC-5 (ldk grep-zero plus directory gone): Pass. Own symbol sweep returned no hits (exit 1) and `Test-Path src/lib/ldk` is false (DIR-GONE).

6. AC-6 (renders-without-mock): Pass. The 8 GroupsPage tests pass in this session's own run, and independent source reading confirms: the empty list renders the existing honest `EmptyGroups` component ("No Groups Yet" plus Create CTA), never a blank page; creation attributes the creator to the real NIP-07 pubkey and refuses fail-closed when identity is unresolved; the truncated mock marker appears nowhere in page output. Loading (`role=status` "Loading groups…"), empty ("No Groups Yet"), and error (`role=alert` plus Retry) are three structurally distinct states.

7. AC-7 (no-secret guards): Pass. Own probe `rg -n "nsec1|MOCK_CURRENT_PUBKEY" src/pages/GroupsPage.tsx` returned no hits, and the broader secret-pattern sweep over all five changed source and test files returned no hits. The page handles pubkeys only.

8. AC-8 (NIP-26 recorded): Pass. Installed version confirmed `2.23.3` from `node_modules`; upstream `./nip26` export count is 0; no `nip26` artifacts exist in `lib/esm` or `lib/types`; `src/lib/nip26/` (construct, verify, graph, types, index) is intact with an empty diff across the boundary commit, so verification-only was respected with no delegation-usage change; the 6 round-trip, chain, and negative tests pass under AC-2.

## 5. Environment record

Operating system: Microsoft Windows NT 10.0.26200.0 (win32). Runtime: Node v24.19.0. Typechecker: TypeScript 5.9.3 via npx. Test runner: vitest 2.1.9. Installed `nostr-tools`: 2.23.3 (declared `^2.15.0` in `package.json:34`). Configuration class: local development checkout; no `.env` file was opened at any point; the only configuration touch is the `.env.example` comment-line deletion. Sandbox posture: fully local runs only — no network fetch, no live surface contact, no hardware, no installs, no elevated permissions.

## 6. Regression sweep results

The full suite IS the regression sweep here: every pre-existing test file ran, not just the 3 new files. Result: zero failures, zero unhandled errors, with the single skipped file and 3 skipped tests left exactly as committed by others (untouched, unmodified). No existing test was modified, weakened, skipped, or deleted by the change-group (3 new files added; 0 existing files touched under `tests/`). No change-caused failures exist. No pre-existing failures were observed — the tree is green apart from the pre-existing skips, which are kept separate and are not attributed to this change.

## 7. Security-relevant test results where triggered

Security review was triggered by the plan (auth-adjacent role logic, flag-surface deletion, crypto-adjacent verification), and the executable evidence Security needs was independently confirmed. Unresolved identity defaults to `RoleType.Adult` (least privilege) with privileged actions disabled; the `GroupDetail` member list renders to members only, with `+ Add Member` additionally gated on Guardian or Steward; negative tests prove an unauthorized viewer and an unresolved identity see no member section, no privileged action, and no member key material. A malformed NIP-07 key throws into the distinct error state rather than being trusted. No secret material was introduced: secret scans over all changed files are zero, and the page displays pubkeys only. The flag deletion removes surface with zero callers (proven by grep), so nothing fail-opened. The NIP-26 soundness evidence (construct, verify, chain-contiguity pointers plus 4 negative tests) passes. Severity and the Security verdict itself belong to the Security Agent — this section supplies only reproducible observations.

## 8. Failures: change-caused versus pre-existing, with reproduction detail

There are no failures to reproduce. Change-caused failures: none — every suite and probe in sections 3 and 4 passed on the first and only runs. Pre-existing failures: none observed. Pre-existing skips (1 file, 3 tests) are recorded as found and were not caused by, touched by, or attributed to this change.

## 9. Flakiness observed, with evidence and routing

No flakiness was observed. Each gate ran once and passed once; nothing was retried, and no pass-then-fail or fail-then-pass behavior appeared. There is therefore nothing to route to the Engineering Lead under the flaky-test rule. If a future re-run disagrees with the counts quoted here, that disagreement itself becomes a flakiness finding — but on today's evidence the tree is stable.

## Assumptions and conflicts

One assumption was made and then discharged: the handoff's transcription of the plan's baseline evidence was assumed accurate pending re-verification, and this session re-ran every probe rather than trusting it — all probes matched. One conflict-equivalent was encountered and resolved as a finding, not by convenience: the tracked tree is not literally clean (the impl checkpoint shows modified), but the diff proves the modification is checkpoint progress lines only, exactly as the handoff disclosed — so artifact identity is verified with that nuance stated, not waived.

No source conflicted with the plan's acceptance criteria at any point; where the artifact's behavior (honest empty group list) could have been read as a gap, the plan's own fallback text governs it (see the RV-GROUPS adjudication below), so no ambiguity escalation to the Engineering Lead was needed beyond carrying the founder decision.

## 10. RV-GROUPS adjudication (independent)

The escalation asks whether shipping the honest-empty group list with a founder source decision is the right call, or whether the gate should have failed. This session adjudicates: the honest-empty call was right, and the gate stands.

The reasoning was re-proven, not inherited. The pubkey source is legitimate: NIP-07 `window.nostr.getPublicKey()` is the existing authenticated pattern already used at `src/pages/AuthPage.tsx:75-80,322-326`, and this session confirmed those lines exist. The group-list source genuinely does not exist for this page's shape: FROST `listGroups()` at `src/lib/frost/vault-storage.ts:207` returns `BfProfile` (threshold-signing domain), confirmed by this session's own grep, while GroupsPage needs `Group` plus `GroupMember` (delegation-role domain) — wiring one to the other would be new architecture, which plan section 4 explicitly forbids without stopping and returning for a founder decision and an ADR. No store was invented, no unauthenticated fetch was added, and no client-supplied pubkey is trusted (the extension is the verifier; malformed keys throw to the error state).

Failing the gate would have blocked a fully green dead-code and mock removal over a missing persistence feature that was never in this change-group's scope. The fallback the plan itself prescribes for exactly this outcome — honest empty state plus loading state plus intact create flow plus escalation — is what shipped, and the tests prove it is not a false green: the suite covers the positive branch (resolved identity, creation attributes the real pubkey via the "You" badge) and the null and failure branches (unresolved identity gets least privilege with no member leakage; errors render distinctly with Retry; unresolved creation is refused) as distinct cases with distinct expectations. RV-GROUPS is therefore carried as a condition requiring a founder source decision, not recorded as a defect and not a gate failure.

## 11. Coverage statement: what was tested, what was not, and why

Tested at the artifact commit with executed evidence: artifact identity and scope; typecheck; the full test suite including all 14 new tests; all three grep-zero probes plus the directory check; the GroupsPage source in full (identity, role default, member gate, creation attribution, three distinct states); the exact `env.ts` and `.env.example` diffs; the NIP-26 upstream surface and the untouched `src/lib/nip26/` diff; secret scans over every changed file; and the RV-1 source claims (FROST return type, NIP-07 pattern, vault hook surface).

Explicitly not tested, with reasons. No browser smoke check was performed: this QA session has no browser tooling available, so the loading state's visual distinctness rests on jsdom test evidence (`role=status` versus empty versus `role=alert`) plus source reading — a real stuck NIP-07 promise in a browser was not exercised, and that residual is carried as RV-LOADER for Security or Release to observe. NIP-26 spec standing was not assessed by rule (no network fetch performed; standing stays UNVERIFIED as the plan requires). `docs/` historical CLINK and LDK prose was not touched or verified beyond scope confirmation, because the plan places it explicitly out of scope. The 109 stale internal path references were likewise untouched as out of scope.

## Claims requiring verification

1. RV-GROUPS (carried, needs a founder decision): no canonical runtime source exists for the GroupsPage group list; the page is fail-closed on an honest empty state with session-local creation only. The founder decides whether to wire an existing store, build a new group source under an ADR, or accept session-local groups. QA cannot close this — it is an input, not a defect.

2. RV-LOADER (carried, needs a browser observer): the stuck-loader observability is proven structurally and in jsdom, but a real browser holding a pending NIP-07 promise was not exercised in this session. Security or Release should hold the loading state observable in their smoke check.

3. RV-SPEC (carried by rule): NIP-26 spec standing stays UNVERIFIED. Soundness rests on local cryptographic evidence plus passing round-trip tests only, and that is sufficient for this change-group — no spec-standing claim is made.

## Risks, blockers, or dependencies

The one release-relevant risk is scope confusion around RV-GROUPS: a reader who mistakes the honest empty list for missing functionality could either demand unplanned feature work inside this cleanup or, worse, invent a store to fill it. The guardrail is stated plainly — no store may be invented, no unauthenticated fetch may be added, and the founder source decision must land before any group-source wiring. There are no blockers to the Security Review handoff: every acceptance criterion has executed evidence, the tree is green, and the conditions above are named rather than hidden. The dependency for actual release is the TASK-6 Security re-review plus the RV-GROUPS founder decision.

## 12. Release recommendation and smoke-check suggestions for DevOps and Release

Recommendation: this artifact is a release candidate on QA evidence, but it routes to Security Review next — not to release — because the plan's security triggers (auth-adjacent role logic, flag-surface deletion, crypto-adjacent verification) require the TASK-6 re-review from the Security Agent's own run. QA's recommendation is evidence for the release decision; it authorizes nothing, and no deploy, merge, migration, or production action of any kind was taken or is authorized here.

Suggested production-safe smoke checks for the Release Agent (to run post-deploy under its own authority, never by QA): confirm the Groups page shows a loading indicator that resolves to the honest "No Groups Yet" empty state rather than a blank page; confirm no mock pubkey or mock group ever renders; confirm creating a group without a connected identity is refused with guidance rather than silently succeeding; confirm role-gated actions stay disabled for unresolved or non-member viewers. If any check disagrees with this report, the disagreement is a finding against the deployed artifact, not against this verification.

## Recommended next action

Hand this evidence package to the Security Agent for the TASK-6 re-review from its own run, with the RV-GROUPS founder source decision queued alongside — the founder decides the group-source question (wire an existing store, build a new source under an ADR, or accept session-local groups) while Security completes. After both the Security verdict and the founder decision are recorded, the work can move toward release under the normal authorization flow.

## Founder approval required: Yes (for what follows) / No (for receiving this verdict)

No founder approval is needed to receive this verification report — it is local-only evidence. Founder approval IS required for: the RV-GROUPS canonical-source decision; any new dependency, store, or surface that decision may introduce; and any future deploy (a separate Founder Deployment Authorization, which this report neither grants nor implies).

## Required QA metadata

1. Modality: text-only, Tier 0 (no visual source attached or required; all claims rest on command output and source text).

2. Deletion disposition: N/A (QA deleted nothing).

3. Preserve artifact: N/A (QA created no preserve artifact beyond this verdict and its checkpoint; the Git chain cited in the implementation report is the preserve layer and was not modified).

4. Commit evidence: no commit (this session created no commit, made no push, and edited no code; the only writes are the QA checkpoint and this verdict file, both untracked planning artifacts for close-out to fold in).

## Findability footer (file-existence plus one grep round-trip)

1. This verdict exists: `C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\09-september\29-plan-claim-foundry-ui\wp-leftover-qa-verdict.md`.

2. Companion checkpoint: `C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\09-september\29-plan-claim-foundry-ui\checkpoint-wp-leftover-qa-2026-09-29.md` (session `wp-leftover-qa-2026-09-29`, plan `28-plan-n424-mfa-lnbits-removal`, `childPids: []`, last completed step quoted in the final return).

3. One grep round-trip (satnam tree, workdir `C:\Users\ov1kn\Documents\satnam-v0.2`): `rg -n "MOCK_GROUPS|MOCK_CURRENT_PUBKEY|isClinkEnabled|MockLdkAdapter|getLdkAdapter|nativeNotBuilt" src/pages/GroupsPage.tsx src/config/env.ts tests/pages/GroupsPage.test.tsx` returns NO hits (exit 1), proving the next reader lands on a tree where the cleanup dispositions hold.

(End of verdict.)

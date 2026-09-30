# WP-CLAIM-FOUNDRY-BUILD — Implementation report (finalize session)

Marker: WP-CLAIM-FOUNDRY-IMPL-REPORT-2026-09-29-SATNAM.

- Plan id: 29-plan-claim-foundry-ui
- Plan: `planning/2026/09-september/29-plan-claim-foundry-ui/wp-claim-foundry-build-plan.md`
- Security verdict: `planning/2026/09-september/29-plan-claim-foundry-ui/wp-claim-foundry-sec-plan-verdict.md`
- This session id: wp-claim-foundry-finalize-2026-09-29 (scope: steps 11–15 only)
- Prior sessions: wp-claim-foundry-impl-2026-09-29 and wp-claim-foundry-impl-resume-2026-09-29 (steps 1–10)
- Modality: text-only Tier 0. No image reading required or performed.
- Work state: `Ready for Review`
- Commit evidence: boundary commit `728248fd9fbf9f2a9569d65fdcb0e0f45fab0c79` on master. No push. No deploy.

## 1. Prior-session pickup disclosure

Two interrupted provider-layer sessions landed all implementation work recorded in the two prior checkpoints
(`checkpoint-wp-claim-foundry-impl-2026-09-29.md` and
`checkpoint-wp-claim-foundry-impl-resume-2026-09-29.md`):
steps 1–10 COMPLETE — all 26 implementation files plus all 10 test files created,
two real defects fixed in-session (FoundryFlow's raw `writingVerb` literal;
the call-site regex that could not match children-form gates),
and Condition 10's gate name added.
This session wrote no source code and no tests; it ran only steps 11–15:
the acceptance battery, tree reconfirmation, the single boundary commit, this report, and the final return.
Any defect the battery had surfaced that lay inside the allow-list and the plan's loop-vs-escalate
(§22) would have been LOOP-fixed; none surfaced, so no fix was made.

## 2. Acceptance criteria mapping (plan §12) with raw outputs

Run from `C:\Users\ov1kn\Documents\satnam-v0.2`. `scripts/check-invariants.mjs` was NEVER cited:
per the plan's own §12 C13 finding and the security verdict Ruling 1, it shells to Unix grep/find
and reports VACUOUS passes on this Windows host. Only `npx tsc --noEmit`, `npx vitest run`,
and the plan-supplied `rg` equivalents were used as evidence.

- C1 type-check — `npx tsc --noEmit`: no output, `EXIT_CODE=0`. PASS.
  Note: `npm run type-check` is not a script in this repo (`npm error Missing script: "type-check"`);
  the plan's canonical C1 command `npx tsc --noEmit` is what was run and what passed.
- C2 full suite — `npx vitest run`: `Test Files 66 passed | 1 skipped (67)`,
  `Tests 1731 passed | 3 skipped (1734)`, `EXIT_CODE=0`, duration 95.47 s. PASS, no failures.
  (The 1 skipped file / 3 skipped tests are pre-existing skips, e.g. NIP-46 relay-gated
  integration and Bifrost infra-pending — not skips introduced by this package.)
- C3–C6, C9–C12 targeted files: all green inside the full run; per-file counts observed:
  claim-advanced-link 12, claim-solo-autoskip 5, claim-multisig-optin 9, claim-name-last 5,
  claim-mode-gate 19, foundry-flow 18, threshold-counts-only 5,
  bot-binding-payload 13, claim-no-pin-display 13, register-identity-bot-actions 43. PASS.
- C7 convergence proofs:
  - Raw plan pattern `rg -n "createClient|supabase|\.from\(" <7 new paths + FoundryBuildPage>`:
    exactly ONE match — `src/pages/FoundryBuildPage.tsx:26: return Array.from(bytes)`,
    a standard-library byte-to-hex idiom. This is the innocent match the security verdict's
    Condition 8 predicted for the unanchored pattern; it is not a table write.
  - Anchored equivalent `rg -n "\.from\(\s*['\"]" <same set + AuthPage + 2 content modules>`: EMPTY (`EXIT=1`). PASS.
  - `rg -n "createClient|@supabase/supabase-js" src`: EMPTY. No Supabase client is constructed
    anywhere in `src/`. PASS.
  - `rg -n "\.insert\(|\.update\(|\.upsert\(|\.delete\(" <extended set>`: EMPTY. PASS.
  - `rg -n "sign_event_audit" <extended set>`: EMPTY. PASS.
  - Positive half `rg -n "register-identity" src/lib/claim src/lib/foundry src/lib/bots`:
    matches in `src/lib/claim/claim-path.ts` (`REGISTER_IDENTITY_PATH =
    '/.netlify/functions/register-identity'`) and `src/lib/bots/binding-payload.ts`
    (documenting the preserved-function action set). PASS — the single writer route.
- C8 no-PIN-display:
  - `rg -n -i "show[ _-]?pin|copy[ _-]?pin|display[ _-]?pin|export[ _-]?pin|print[ _-]?pin" src`: EMPTY. PASS.
  - `rg -n "window\.print|@media print|print\.css" src`: EMPTY. PASS.
  - Condition 7 extension `rg -n -i "clipboard|navigator\.share" <new UI paths>`: exactly ONE match —
    `src/components/claim/MultisigOptIn.tsx:14`, a code COMMENT stating
    "There is no PIN readout, copy, export, share, clipboard, or print affordance".
    No executable exfil path. PASS.
- C13 invariant `rg` equivalents:
  - `rg -n "encrypted_nsec|secret_key|private_key" -g "*.sql" database`: 7 matches, ALL in `--`
    S1 invariant comments (stating absence) plus one application-code comment in 010
    ("Validation of the token is APPLICATION code"). No live secret column. PASS.
  - `rg -n "@sentry/" package.json`: EMPTY. PASS.
  - `rg -n -i "localStorage\.setItem\s*\([^)]*(nsec|priv|secret|key|pairing)" src`: 7 matches,
    ALL in pre-existing files outside this package (`note-to-self/client.ts`, `messaging/*`).
    None in any allow-list path. Pre-existing, not caused by this change. PASS for this package.
  - OPFS/FileSystem in `netlify/functions`: EMPTY. `cmacHex|piccDataHex` in `netlify/functions`: EMPTY.
    `console.(log|error)(...nsec|key|secret|share|proof...)` in `src netlify`: EMPTY. PASS.
- Counts: `netlify/functions` contains exactly 8 `.ts` files
  (check-username, issuer-registry, nip05-resolver, nwc-proxy, register-identity,
  simpleproof-anchor, unified-comms, well-known-agent). `package.json` `dependencies`
  numbers exactly 21 (verdict Condition 11 correction of the plan's "22";
  ceiling S8=22 still holds, and no new dependency was added). PASS.

No gate failed; no LOOP fix was required or applied.

## 3. Twelve-condition fold-in record (security verdict §2)

Folded during the two prior implementation sessions, verified present on disk in this session:

- C1 rate-limit posture: covered by named assertions in
  `tests/functions/register-identity-bot-actions.test.ts` (43 tests); corrected §7.3 posture text.
- C2 no client-supplied `delegation_token`: refusal + NULL-column assertions in the same file;
  no row written with a non-null token.
- C3 ModeGate live verb structural: `ModeGate` renders its own live label from `writingVerb`
  (the prior session's fixed defects — raw `writingVerb` literal, children-form call-site regex —
  were part of this); call-site enumeration asserted so an unwrapped writer fails the suite.
- C4 decisions 4 + 6 + call-site enumeration: `tests/components/claim-advanced-link.test.tsx`
  now 12 tests (4 added this workstream) proving no domain `<select>`/picker, static
  `@my.satnam.pub` line via `resolveRequestedDomain(undefined)`, the cross-domain note,
  and source-level absence of `selectedDomain`/`getWhitelistedDomains`/`<select`;
  no-revoke-affordance grep assertion present.
- C5 gate-bypass seam: ordering tests drive the orchestrator at unit level with the gate stubbed;
  a test asserts the shipped default is closed and no production parameter/env flag/exported
  setter can set `liveAuthorized` true.
- C6 unbound two-of-two honesty: opt-in renders the second share as unbound/awaiting-tag,
  makes no multi-factor claim, avoids two-device/two-factor wording (founder proofread pending).
- C7 PIN-grep tightening: clipboard/share/writeText extensions + exported-affordance positive
  assertion + date-scoped digit-run assertion in `tests/lib/claim-no-pin-display.test.ts`.
- C8 convergence precision: anchored patterns, `AuthPage.tsx` + both content modules in the swept
  set, expected writing files enumerated (see §2 raw outputs above).
- C9 AuthPage bounded edit: statement names every touched line
  (choice host, manual branch kept, domain `<select>` + `selectedDomain` + `getWhitelistedDomains`
  import/uses at old :844/:1023/:1035/:1039 removed, ModeGate wrap, ClaimConfirmation);
  diff confined to those lines (99 deletions total across the 3 edited files).
- C10 migration gate: `BOT_ACTIONS_MIGRATION_APPLICATION_CONFIRMED = false` constant in
  `src/lib/claim/claim-path.ts:59`, with a test asserting the literal `false`, no `let`,
  no `process.env` read (see §2 evidence). No test/config pretends the 010/011 tables are live.
- C11 dependency count: corrected to 21 (see §2); no new dependency (excluded by §4).
- C12 deferred ownership: decision-6 contract + three pre-existing stub clusters
  (`MOCK_GROUPS`/`MOCK_CURRENT_PUBKEY`, note-to-self crypto stubs, CLINK dry stub)
  recorded as owned follow-up work for the Engineering Lead / Repository Steward — not built here.

## 4. Files created/modified (29 = the plan §10 allow-list, nothing else)

- Modified (3): `netlify/functions/register-identity.ts` (additive `bot_bind`/`bot_delegate`/
  `bot_approval_policy` branches + allowlist string; preamble + 6 preserved actions untouched),
  `src/App.tsx` (one lazy import + one protected `/foundry/build` route),
  `src/pages/AuthPage.tsx` (bounded edit per §3-C9 above).
- New non-test (16): `src/lib/claim/claim-path.ts`, `src/lib/bots/binding-payload.ts`,
  `src/lib/foundry/foundry-flow.ts`, `src/content/claim.ts`, `src/content/foundry-screens.ts`,
  `src/components/claim/{ClaimPathChoice,BotMotherBirthSequence,ModeGate,MultisigOptIn,
  ClaimConfirmation,ThresholdCountsPanel,RoleCardPair,MemberRowEditor}.tsx`,
  `src/components/foundry/FoundryFlow.tsx`, `src/components/bots/BotBindingPanel.tsx`,
  `src/pages/FoundryBuildPage.tsx`.
- New tests (10): as listed in §2. Scope exclusions honored (§4 items 1–10, incl. no new
  dependency, no new function, no migration, no live contact, no hardware).

## 5. Assumptions

- Base preserve commit `1d71e5226d4e679af6406cce7b72d0018530f2c4` is the reviewed artifact identity
  (per plan §16; not re-verified this session beyond the prior sessions' record).
- The full-suite baseline comparison rests on the prior sessions' record (all ten test files
  passing individually; tsc 0 at the last run) plus this session's full green run
  (1731 passed / 3 pre-existing skips, exit 0).
- `check:invariants` output is not evidence on this host (plan + verdict ruling; honored).
- The three §20 founder items and the verdict's RV-A–RV-F remain open and are NOT closed by this report.

## 6. Requires Verification (carried, unresolved)

- RV1/RV-A (FROST single-owner two-of-two seam shape) — fail-closed intent-only branch governs.
- RV2 (Hermes org-identity question) — nothing here depends on it.
- RV3/RV-B (deployed NIP-98/rate-limit config for the three new actions) — in-repo posture tested only.
- RV4/RV-D (delegation-token minting; Condition 2 NULL default) — founder decision pending.
- RV-C (whether manual Claim may produce `our.`/`agent.` names post-picker-removal) — founder confirmation.
- RV-E (010/011 application + "DO NOT APPLY" header lift) — live-enrollment checklist item.
- RV-F (pre-existing stub inventory ownership) — Engineering Lead package.
- Founder proofread of new copy in `src/content/claim.ts` / `src/content/foundry-screens.ts` (per §9).

## 7. Deletion disposition

Exactly one deletion, as plan §16 specifies: the whitelisted-domain `<select>` and its
`selectedDomain` state in `RegisterView`, with the then-unused `getWhitelistedDomains` import.
Disposition: delete-from-repo. Verified post-commit:
`rg -n "selectedDomain|getWhitelistedDomains|<select" src/pages/AuthPage.tsx` → EMPTY.
Nothing quarantined, hidden, or renamed; nothing else removed.

## 8. Preserve artifacts

- Base SHA: `1d71e5226d4e679af6406cce7b72d0018530f2c4` (master merge commit, already pushed).
- Pre-edit snapshots (gitignored via `.gitignore:24 *.bak-*`, on disk, NOT committed —
  disposition: leave on disk): `src/App.tsx.bak-cfui-2026-09-29`,
  `src/pages/AuthPage.tsx.bak-cfui-2026-09-29`,
  `netlify/functions/register-identity.ts.bak-cfui-2026-09-29`,
  plus the planning-folder mirror at
  `planning/2026/09-september/29-plan-claim-foundry-ui/bak-cfui-2026-09-29/` (10 snapshot files).
- Boundary SHA: `728248fd9fbf9f2a9569d65fdcb0e0f45fab0c79`
  (`feat(claim-foundry): Claim path + Foundry UI over preserved register-identity actions [29-plan-claim-foundry-ui]`,
  29 files, +6208/−99). Gate passed, so no gate-not-passed branch applies.

## 9. Baseline vs final; pre-existing failures; security-sensitive areas; deps/migration

- Baseline (per prior checkpoints): tsc 0; ten new test files green individually.
  Final: tsc 0; FULL suite 1731 passed / 3 skipped (pre-existing skips), 0 failures.
- Pre-existing failures observed: none. Pre-existing skips noted in §2; pre-existing stub clusters
  (§3-C12) and pre-existing `localStorage.setItem` matches (§2) are untouched and not caused here.
- Security-sensitive areas touched: NIP-98-gated `register-identity.ts` (new authority-writing
  branches, Conditions 1–2 tested); AuthPage register view (auth-adjacent UI, bounded edit).
  No secrets, PII, payment data, or production exports created, copied, or committed;
  pre-commit secret scan of the diff was clean (only `nsec1`-rejection guard literals).
- Dependencies/configuration: none added or changed (`package.json`, `vitest.config.ts`,
  `netlify.toml`, `scripts/*` untouched). No migration, no deploy, no push.

## 10. Verification instructions for QA

1. `npx tsc --noEmit` → exit 0, no output. 2. `npx vitest run` → 0 failures
   (expect 1731 passed / 3 pre-existing skips at this commit).
3. Re-run the §2 `rg` proofs verbatim; expect the stated empty/non-empty results,
   including the single `Array.from` innocent match on the raw C7a pattern.
4. Key on the LABELLED criteria C1–C13 (§12), not the "twelve" count (§13 prose).
5. Do NOT cite `npm run check:invariants` / `check:invariants` output on this Windows host.
6. Confirm no push occurred: `git log --oneline -1` → `728248f`; `git status` clean
   apart from untracked planning-folder session artifacts.

## 11. Recommended next handoff

To: Test & QA Agent (acceptance verification against §12 with independent raw-output capture),
then: Security Agent re-review of implementation outputs (per plan §3 gate 4),
then: DevOps & Release readiness review. No production action is authorized by this report.

Founder approval required: YES — (a) the three §20 decision items remain open;
(b) RV4/RV-C/RV-E need founder answers; (c) new user-facing copy needs founder proofread;
(d) any merge/push/deploy needs a separate Founder Deployment Authorization (this commit is local-only).

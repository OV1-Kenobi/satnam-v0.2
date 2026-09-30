---
type: review
date: 2026-09-30
project: satnam-v0.2
status: final
tags: [satnam, claim-foundry, security-review, implementation-review, bot-mother, rbac, nostr, convergence]
---

# Security Agent — post-implementation review verdict: WP-CLAIM-FOUNDRY-BUILD

Marker: WP-CLAIM-FOUNDRY-SEC-VERDICT-2026-09-29-SATNAM.

Session id: wp-claim-foundry-secreview-2026-09-29. Plan id: 29-plan-claim-foundry-ui.

Reviewed artifact: commit `728248fd9fbf9f2a9569d65fdcb0e0f45fab0c79`
(`feat(claim-foundry): Claim path + Foundry UI over preserved register-identity actions [29-plan-claim-foundry-ui]`)
in `C:\Users\ov1kn\Documents\satnam-v0.2`.

Inputs read in full before any command: `wp-claim-foundry-build-plan.md` (711 lines),
`wp-claim-foundry-sec-plan-verdict.md` (153 lines, 12 conditions),
`wp-claim-foundry-qa-verdict.md` (150 lines, context only — no number copied as evidence),
and the agent-and-skill security policy
(`Livingry-Company-OS/context/security/agent-and-skill-security-policy.md`, v2.0, 41 lines).

Modality: text-only Tier 0. No image, screenshot, diagram, chart, video, or OCR task was present and no vision path was used or claimed.

Commit evidence: no commit. This review is read-only plus local test runs; nothing was edited, staged, committed, or pushed in any repository, and no code was installed, migrated, or live-contacted. No `.env` file was opened.

## 1. Verdict

**VERIFIED-WITH-CONDITIONS.**

The implementation at `728248f` faithfully realizes the build plan as amended by all 12 plan-level
conditions, as verified by this review's own reads, greps, and test runs — never by copying executor
or QA numbers. Every item the task charged is confirmed: the commit chain and 29-path allow-list hold
with a clean tracked tree; the eight decisions are mechanized in code as specified (advanced-link
gating with honest pending copy; solo auto-skip with multisig OPT-IN as a choice; name-last ordering;
cross-domain blocked with no picker; no PIN affordance; revoke correctly absent; per-step confirm
agreement; counts-only ceremonies); convergence holds (no direct table writes, single writer through
the preserved register-identity route, client-supplied `delegation_token` refused and stored NULL);
all 12 conditions are met in code with passing tests executed in this session; and there is no new
dependency (21 deps), no new function (exactly 8), no CORS change, no surface beyond the allow-list,
and no secret value in logs or responses.

"With-Conditions" because release is still gated by items this package correctly leaves open: the
three §20 founder decisions, founder proofread of the two new content modules, the separate
per-occurrence live-enrollment authorization, migration-application confirmation for 010/011 with
their `DO NOT APPLY` header lift, and deployed-config confirmation for the three new actions'
limits. One new Low finding (SEC-CF-IMPL-01, secret held in page state rather than read at call
time) is recorded below; it does not block. No Critical or High finding exists, so the verdict is
not REJECTED and no Blocked gate fires from this review.

## 2. Assessed scope

Artifact and identity: HEAD is `728248f` (`git rev-parse HEAD` and `--verify` both return the full
SHA). Direct parent is `c1ec709`; the preserve artifact `1d71e52` is an ancestor
(`git merge-base --is-ancestor` exit 0); the four intermediate commits are planning-only. The code
base at the review commit therefore descends from the preserve artifact with no intervening code
change.

File set: `git show --name-status` at `728248f` returns 3 Modified
(`netlify/functions/register-identity.ts`, `src/App.tsx`, `src/pages/AuthPage.tsx`) plus 26 Added
(3 pure-logic, 2 content, 10 components, 1 page, 10 tests) = 29 paths, matching the §10 allow-list
exactly. `--stat` gives `29 files changed, 6208 insertions(+), 99 deletions(-)`.

Tree: `git diff --name-only` (tracked) is EMPTY; `git status --porcelain` shows only untracked
planning-folder session artifacts. Tracked tree clean. `package.json`, `netlify.toml`, and
`vitest.config.ts` have zero diff between `1d71e52` and `728248f`.

Surfaces covered: all eight decisions' UI mechanics; the three new server branches; the ModeGate
triplet at all six call sites; convergence absences over the extended set (new modules plus
`AuthPage.tsx` and both content modules); PIN/print/clipboard absences; rate-limit posture;
token refusal; migration and enrollment gates; dependency/function/CORS ceilings; secret hygiene.
Surfaces not covered (explicit boundaries, not gaps): live end-to-end behaviour against a real
database or relay; the 011 audit writer (satnamd signer-owned); the FROST live ceremony shape
(RV1/RV-A fail-closed branch governs); deployed NIP-98/rate-limit values (RV3/RV-B).

## 3. Threat model reference

No new threat model document was required: the plan-level review already modeled assets (identity
registry rows, delegated authority, approval policy, tenant `group_id` boundaries, wrapping-PIN
custody, NIP-05 namespace), trust boundaries (browser to Netlify function via NIP-98; function to
Supabase via service role; future signer reads of `delegated_authority`), and attackers
(external caller, malicious tenant member, invited-but-unconsented member, compromised token
string). This implementation review re-validated each boundary in code: NIP-98 verification before
any business logic with the pubkey taken from the auth outcome, never the body; fail-closed replay
dedupe with 503 on store outage; active-guardian-or-steward checks with the `status:'active'`
filter on all three new branches; server-computed lineage with client depth ignored; token refusal
with NULL persistence; per-action rate limiting under a distinct counter that cannot consume the
NIP-05 budget. Residual risk is stated in §8 and carried as release conditions.

## 4. Tools used (all own runs, this session)

- `git rev-parse`, `git log`, `git show`, `git diff`, `git status`, `git merge-base` — artifact
  identity, file set, tree cleanliness, ancestry. Results inline in §2.
- `npx tsc --noEmit` — exit 0, no output. PASS.
- `npx vitest run` (10 new-package files) — 10 files, 142 tests, all passed, duration ~4s. PASS.
- `npx vitest run` (full suite) — 66 passed / 1 skipped files, 1731 passed / 3 skipped tests,
  0 failures, duration ~86s. PASS with no regressions.
- `rg` (ripgrep 15.2.0) proofs, each executed in this session: PIN-keyword grep over `src` EMPTY;
  print-pathway greps EMPTY; clipboard/share/writeText over new UI matches exactly one comment line
  stating the affordance does NOT exist (`MultisigOptIn.tsx:14`); `createClient|supabase` over the
  extended set EMPTY; fixed-string `.from('` / `.from("` over the extended set EMPTY;
  `sign_event_audit` over the extended set EMPTY; `register-identity` positive matches present in
  `claim-path.ts` and `binding-payload.ts` with `foundry-flow.ts` re-exporting the preserved
  `REGISTER_IDENTITY_PATH`; secret-pattern grep (nsec1/npub/sk_live/api-key/password assignments)
  over new UI plus server function EMPTY.
- `node -e` dependency count — 21 production dependencies, enumerated; `Get-ChildItem
  netlify/functions/*.ts` — exactly 8 files, named.
- `scripts/check-invariants.mjs` was never run and is never cited (Windows-vacuous per plan §12
  C13 and plan-verdict Ruling 1 — honored).

## 5. The 12 conditions, each verified by own evidence

1. **Rate-limit posture (was SEC-CF-PLAN-01). MET.** The three bot actions carry their own
   per-pubkey counter under endpoint `register-identity:bot` (`BOT_ACTION_ENDPOINT`,
   `checkBotActionRateLimit`/`recordBotActionRateLimitEvent`, fail-closed on store error), sharing
   the preserved threshold constants with no new tier and no interference with the NIP-05 budget.
   Named `Condition 1` tests in the 43-test server file passed in this session.
2. **Token refusal (was SEC-CF-PLAN-02). MET.** Client: `DELEGATION_TOKEN_REFUSED` error,
   `buildBotDelegatePayload` returns null when a token is supplied and always writes
   `delegation_token: null`. Server: 400 refusal plus `delegation_token: null` on every insert.
   The panel even renders a `(refused)` token input whose submit path shows the refusal instead of
   sending. Named `Condition 2` tests passed in this session.
3. **Structural live verb (was SEC-CF-PLAN-03). MET.** `ModeGate` has no `buttonLabel` prop; the
   live label is rendered from `writingVerb` (`ModeGate.tsx:121`); `gateAgreement` takes
   `writingVerb` with pill/confirm/authorization checks. Six call sites cover every live write:
   manual register (`AuthPage`), group flow (`FoundryFlow`), birth register
   (`BotMotherBirthSequence`), and the three bot sections (`BotBindingPanel`).
4. **Decision-4/6 criteria and call-site enumeration. MET.** Decision 4: no `<select>`/picker in
   `RegisterView` (only relay-selection identifiers, unrelated), `selectedDomain` and
   `getWhitelistedDomains` fully gone, static `resolveRequestedDomain(undefined)` plus the
   cross-domain note rendered. Decision 6: no wipe/version/re-share UI anywhere; only the
   `suspended|revoked` status words in the kill-switch readout. Call sites enumerated above.
5. **Test seam without a shippable gate override. MET.** `BotMotherBirthSequence` reads the
   fail-closed module constant `LIVE_ENROLLMENT_AUTHORIZED` (single definition, `= false`, no
   setter, no env read); there is deliberately no `liveAuthorized` prop. Ordering proofs drive the
   pure `runBirthSequence` orchestrator with injected transport.
6. **No unbound two-of-two presented as protection. MET.** `MULTISIG_INTENT_STATUS` states
   intent-recorded, not protection in force; `recordTwoOfTwoIntent` returns
   `protectionInForce: false`, `secondShare: 'unbound_awaiting_tag'`, null share material; no
   two-factor/two-device wording anywhere except the honesty comments. RV1 resolved against the
   happy path with the exact seam citations.
7. **Tightened PIN absence. MET.** Keyword, print, and clipboard greps as in §4; the complete
   affordance allowlist `MULTISIG_OPT_IN_AFFORDANCES` is declared; the 13-test absence file passed
   in this session.
8. **Precise convergence proofs. MET.** Anchored fixed-string greps (not unanchored patterns)
   over the extended set including `AuthPage.tsx` and both content modules; the one innocent
   raw-pattern idiom class from the plan verdict does not appear in the anchored proofs.
9. **Complete AuthPage bounded-edit statement. MET in code.** The import and all coupled state
   are gone; the diff touches only the register/claim area (one unrelated-identifier match in the
   diff is a comment line). `GroupsPage`, `note-to-self`, `payments`, `onboarding`, and
   `database/` have zero diff — correctly untouched.
10. **Migration-application gate. MET in code.** `BOT_ACTIONS_MIGRATION_APPLICATION_CONFIRMED`
    is a constant `false`, asserted false with no `let` and no `process.env` read (test green in
    this session); 010/011 still carry their `DO NOT APPLY` headers (verified by read).
11. **Dependency-count correction. MET.** 21 production dependencies counted in this session;
    `package.json` untouched by the commit; no new dependency on policy grounds (§4 exclusion).
12. **Decision-6 contract and stub ownership. MET as far as code can carry it.** No revoke
    surface exists (correct per the 009 schema lacking version columns); pre-existing stubs
    (`MOCK_GROUPS`/`MOCK_CURRENT_PUBKEY`, note-to-self crypto, payments CLINK) are present and
    byte-untouched. The remaining half — named owner and date for the stub-elimination package
    and the ledger entry for decision 6 — belongs to the Engineering Lead / Repository Steward at
    close-out, carried in §8.

## 6. Findings

Finding **SEC-CF-IMPL-01** (Low): `FoundryBuildPage.tsx` holds the vault secret in page state
(`secretHex`, `:33`, set from `vault.getNsec` at `:46`) and passes it as a prop through
`FoundryFlow` (`:52-:84`, `:141`, `:152`), whereas the preserved `RegisterView` pattern reads the
secret from the vault at call time and never holds it in state. Evidence: rg output in this
session; no log, render, or network sink for the value exists (console greps EMPTY, responses
carry identifiers only), so this is in-memory lifetime broadening, not exposure. Remediation:
prefer the call-time-read shape (pass a `getSecret`/poster closure, not the secret) in a future
bounded change; no secret rotation is indicated since nothing leaves memory. State: Reported.
Does not block release; recorded for hardening.

No other new finding exists. In particular: no Critical, no High, no Medium. The plan-level
findings SEC-CF-PLAN-01 through SEC-CF-PLAN-11 are all closed by the code verified above except
SEC-CF-PLAN-11's ownership/date half, which is carried as an open item below (Info, not a
vulnerability).

Severity was assigned by this review from the evidence above. Nothing is accepted, waived, or
downgraded here; risk acceptance remains the founder's decision alone.

## 7. Deferred items confirmed still deferred

- **Live enrollment:** still deferred. `LIVE_ENROLLMENT_AUTHORIZED = false` (constant, no setter,
  no env); birth pills render `Live (locked — enrollment pending)` with submit disabled. No code
  path in this package can enable a birth or bot-authority live write without a code change.
- **Migration application:** still deferred. 010/011 `DO NOT APPLY` headers present; the
  `BOT_ACTIONS_MIGRATION_APPLICATION_CONFIRMED = false` gate holds; tests assert the stubbed-server
  contract only. No live database behaviour is claimed or exercised.
- **F-SEC-04 ceremony:** still deferred. No `F-SEC-*` identifier occurs anywhere in the
  implementation tree (rg over planning folder, tests, and new sources returns nothing for the
  ceremony as a built surface); the only ceremony-adjacent surface is the counts-only
  `ThresholdCountsPanel` plus the intent-only multisig record, both explicitly non-ceremonies. If
  F-SEC-04 names the future tag-binding/revoke ceremony, nothing in this package builds, implies,
  or pre-empts it. [REQUIRES VERIFICATION]: confirm the F-SEC-04 identifier's owning record so
  the deferral can be linked at close-out.
- **Revoke surface (decision 6):** correctly absent, for the schema reason (009 has no version
  column). The ordered fail-safe stands as a binding contract on the future surface.
- **Audit path:** no 011 writer or reader in this package, by design; ownership sits with the
  satnamd signer path.

## 8. Open items and release conditions

1. Three §20 founder decisions (dry mechanic Option A, writer Option A, no-revoke Option A) —
   implementation follows the recommended options; the decisions themselves are still the
   founder's to record. (Plan-verdict §9 item 1 addition honored: the dry preview carries no
   headers, and in particular never the NIP-98 `Authorization` value — verified by the
   `DryPreview` shape.)
2. Founder proofread of `src/content/claim.ts` and `src/content/foundry-screens.ts` (proposed
   copy, stated in the modules).
3. Live-enrollment authorization as a separate per-occurrence founder gate (not granted by this
   verdict).
4. Migration-application confirmation for 010/011 plus the `DO NOT APPLY` header lift.
5. Deployed-config confirmation for the three new actions' limits (RV3/RV-B) and the NIP-98
   configuration.
6. RV1/RV-A (resolved against the happy path in code; close by accepting the intent-only
   resolution), RV2 (Hermes org identity, upstream), RV-C (`our.`/`agent.` names
   post-picker-removal), RV-D (token-trust question, answered fail-closed by Condition 2),
   RV-F plus SEC-CF-PLAN-11 (stub-elimination owner and date), and F-SEC-04 linkage — all routed
   to Engineering Lead / Repository Steward at close-out.
7. SEC-CF-IMPL-01 hardening (Low, non-blocking).

## 9. Capability manifest status

No new skill, plugin, MCP server, hook, or third-party agent configuration is introduced by this
commit (verified: no new dependency, no new function, no new network destination, no CI/config
change). No capability manifest is therefore due. Standing components are unchanged.

## 10. Requires Verification (this review's own)

- **RV-SEC-I1:** that the 1-skipped-file / 3-skipped-tests in the full run are the pre-existing
  relay/infra skips. This review observed counts only (66 passed / 1 skipped files; 1731 passed /
  3 skipped tests, 0 failures); file/test identities were not enumerated.
- **RV-SEC-I2:** the F-SEC-04 identifier's owning record, so the ceremony deferral can be linked
  (see §7).
- **RV-SEC-I3:** deployed rate-limit and NIP-98 values for the three new actions (RV3/RV-B
  carried); in-repo posture is proven, environment values are not readable from this session.

## 11. Recommended next handoff and founder approval requirement

Recommended next handoff: Engineering Lead to record the three §20 decisions with this verdict
attached; Repository Steward to carry decision 6, the stub inventory, and the F-SEC-04 linkage
into the log at close-out; then DevOps & Release readiness review. No remediation loop is
required before that routing — there are no failing tests and no blocking findings to send back
to Implementation.

Founder approval required: YES — (a) the three §20 items; (b) copy proofread; (c) any
merge/push/deploy of this local-only commit; (d) live-enrollment authorization and migration
application when (not before) they are sought. This verdict authorizes none of those.

---

## Findability, dispositions, provenance

- Findability: this verdict lives at `C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\09-september\29-plan-claim-foundry-ui\wp-claim-foundry-sec-verdict.md`. Checkpoint: `checkpoint-wp-claim-foundry-secreview-2026-09-29.md` in the same folder, quoting: last completed step: step 9 COMPLETE (VERIFIED-WITH-CONDITIONS; 29/29 paths; 12/12 conditions; 142 new tests + full suite green by own runs; 1 new Low finding; deferred items held; no .env opened). File existence plus one grep round-trip: `Bot-Mother birth` occurs in this folder's plan, decisions, verdict artifacts (round-trip concept per plan §24; this review's round-trip term: `wp-claim-foundry-sec-verdict` — the filename itself is the retrievable key).
- Deletion disposition: N/A. This review deleted, removed, hid, renamed, or quarantined nothing.
- Preserve artifact: N/A. This review created one checkpoint + this verdict in the existing planning folder; wrote nothing to any tracked source file.
- Commit evidence: no commit (review only — not committed, not pushed).
- Independence statement: every number and every code claim above was produced by this review's own commands in this session (`git rev-parse/log/show/diff/status/merge-base`, `npx tsc --noEmit`, `npx vitest run` full + 10 targeted files, `rg` proofs, object counts). The implementation report was never read; the QA verdict's numbers were used as expectations to check against, never as evidence. `scripts/check-invariants.mjs` was never run and is never cited.
- No `.env` content appears anywhere in this verdict or in any captured output. No secrets, PII, payment data, or production exports were created, copied, or committed.

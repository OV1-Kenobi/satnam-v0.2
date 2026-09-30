---
type: plan
date: 2026-09-29
project: satnam-v0.2
status: awaiting-founder-decision
tags: [satnam, claim-your-name, bot-mother, family-foundry, rbac, delegation, ui-build, nostr]
---

# WP-CLAIM-FOUNDRY-BUILD — Claim Your Name alternate path and Family Foundry UI/UX build plan

Marker: WP-CLAIM-FOUNDRY-BUILD-2026-09-29-SATNAM.

Plan id: 29-plan-claim-foundry-ui. Session id: wp-claim-foundry-plan-2026-09-29.

Modality: text-only Tier 0. No image reading was required and none was performed.

Work state: `Awaiting Founder Decision` (three decision items in §20). Design work is complete; implementation is gated.

Base commit (preserve artifact): `1d71e5226d4e679af6406cce7b72d0018530f2c4` (master, verified present and pushed).

Commit evidence: no commit. This package is a plan only. Nothing was edited, staged, committed, or pushed in any repository.

## 1. Objective

Build the two linked user-facing surfaces that were explicitly HELD until the data layer and backend solidified, now that migrations 010/011 are merged to master and the satnamd backend (WP-BUILD-01..07 plus stub elimination) is built and pushed:

First, the Claim Your Name alternate path inside the existing registration view, where a person chooses between the manual register path that leads and a Bot-Mother birthing path that sits behind an advanced link with honest pending-status copy, with solo auto-skip, an optional single-user multi-signature opt-in, name-claim ordered last when a group and helpers are involved, and the cross-domain case blocked.

Second, the Family Foundry screens, which are the human-facing skin over the one existing group-onboarding state machine, creating family and business groups with charter, roles, invites, and helper agents, and writing only through the preserved register-identity actions.

Third, the bot registration and binding flow that gives the new 010/011 schema its only UI-driven writer path, covering nostr_identity_bindings with role and lineage, delegated_authority, role_grants, and approval_policies, reaching them exclusively through NIP-98 signed calls to register-identity with no direct table write from the UI anywhere.

This plan defines the scope, the verbatim implementation steps, the file allow-list, the acceptance criteria with exact test commands, rollback, and the loop-versus-escalate call. It authorizes no code change, no commit, no push, no install, no migration, and no live contact.

## 2. Inputs used

Read in full, in this order.

1. The interface specification: `C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-claim-foundry-design.md` (141 lines). Read from the Company OS path first, before the concurrent relocation completed; the artifact now lives at the satnam path named above with identical content.

2. The eight founder decisions, authoritative: `...\28-plan-n424-mfa-lnbits-removal\claim-foundry-founder-decisions-2026-09-29.md` (43 lines).

3. The role-semantics clarifications: `...\bot-mother-hermes-interop-spec.md` (63 lines) and `...\wp-mig-drafts\wp-mig-review.md` (135 lines), including the two founder clarifications of 2026-09-29 and 2026-09-29b.

4. The pre-production posture: `...\pre-production-build-declaration.md` (34 lines) and `...\dry-run-correction-addendum.md` (46 lines).

5. The merged schema at master: `database\migrations\010_bot_identity_and_delegation.sql` (488 lines) and `database\migrations\011_bot_audit_log.sql` (195 lines), read at `1d71e5226d4e679af6406cce7b72d0018530f2c4` and verified byte-identical in the working tree.

6. The preserved surfaces, read ONLY via pinned `git show` at `1d71e5226d4e679af6406cce7b72d0018530f2c4`: `src/pages/AuthPage.tsx` (1291 lines), `src/lib/groups/onboarding.ts` (172 lines), `netlify/functions/register-identity.ts` (949 lines), `netlify/functions/check-username.ts` (253 lines), `src/App.tsx` (147 lines).

7. Repository evidence needed to make the plan executable: `package.json` (scripts, dependency ceiling), `vitest.config.ts` (test include globs), `tests/setup.ts`, `tests/functions/netlify-functions.test.ts` (1894 lines), `tests/lib/groups-onboarding.test.ts`, `tests/content/foundry-copy.test.ts`, `scripts/check-invariants.mjs`, `netlify.toml`, `src/pages/FoundryLandingPage.tsx`, `src/pages/GroupsPage.tsx`, `src/components/groups/GroupCreateFlow.tsx` (head), `src/lib/identity/domain-whitelist.ts`, `src/lib/nfc/pin-gate.ts`, `src/lib/frost/index.ts`, `src/lib/frost/types.ts`, `src/lib/nip26/index.ts`, `src/lib/nip26/verify.ts`, `src/content/foundry.ts`, `database/migrations/002_groups_agents_whitelist.sql`, `database/migrations/009_frost_mfa_bindings.sql`.

No `.env` file was opened. No live service was contacted. No database was contacted.

## 3. Request classification and gates

Class: standard feature with an architecture-affecting and security-sensitive core.

Reason: the Claim and Foundry surfaces are bounded UI work with clear acceptance criteria, but this package touches authentication (the NIP-98 preamble it depends on), tenant isolation by group_id, role and delegated-authority writes against a brand-new schema, a new write surface on a preserved serverless function, agent-permission concepts, and the frontend-to-server trust boundary. It is not a cosmetic or documentation change.

Gates that therefore apply.

1. Full change plan (this document). Done.
2. Security Agent plan review before any implementation. Required — see §15.
3. Explicit founder decision on the three items in §20 before implementation starts.
4. Security re-review of implementation outputs before release routing.
5. QA verification against the acceptance criteria in §12 with raw command output attached.
6. Local Work Package commit at each passed change-group boundary only, per the Work-Package Commit Rule. No push. No deploy.

## 4. Scope

### Included

1. The Claim Your Name alternate path: where the choice is offered, the advanced-link treatment for the Bot-Mother card with pending-status copy, the solo auto-skip, the optional single-user multi-signature opt-in, name-claim-last ordering, and the blocked cross-domain case with the resolver dependency stated on screen.

2. The Family Foundry screens over the existing onboarding machine: family and business creation through charter, roles, invites, and agents, with role assignment mapped to group_members plus agent_profiles and the delegation constraints, and invited-until-consent semantics stated and enforced in the UI's own gating.

3. The bot registration and binding flow through the 010/011 schema, reached only by NIP-98 signed calls to register-identity.

4. The convergence rule enforced and proven: every directory write routes through the preserved register-identity entry point; no direct table access from the UI.

5. The dry and live gating triplet (mode pill, button verb, confirm sheet with required checkbox) on every write in this package, with no stubs anywhere.

6. A counts-only threshold ceremony progress surface, satisfying decision 8.

7. Targeted tests and grep proofs for every criterion named in the task.

8. A strict file allow-list with a justification per path.

### Explicitly excluded

1. Live enrollment of any kind. No live relay contact, no real Nostr key ceremony, no real tags, no real sats, no wallet contact, no live Lightning.
2. Any deploy, any push, any migration apply, any production configuration change.
3. The FROSTR tag-binding tap ceremony and the revoke sequence in hardware. Decision 6's ordered fail-safe is recorded as a binding contract on any future revoke surface, and §20 item 3 explains why no revoke surface is buildable in this package.
4. Hardware. No NFC device interaction, no real card or tag work, no iOS Web NFC fallback work.
5. The issuer-key ceremony, card provisioning, and any custody material.
6. The `sign_event_audit` write path and any audit read. §7 states why, and who owns it.
7. Removal or repair of pre-existing stubs elsewhere in the frontend (named in §17 item 3). They are outside this package's allow-list and are routed separately.
8. The existing `/groups` page's mock data (`src/pages/GroupsPage.tsx` lines 36-42, `MOCK_GROUPS` and `MOCK_CURRENT_PUBKEY`). Named in §17 item 3 as a separate defect; not touched here.
9. Any new dependency, any new Netlify function, any new skill, plugin, hook, or MCP server.
10. Motivated-party local reconcile and remote reconcile direction for satnamd.

## 5. The eight binding decisions, and the exact mechanic that satisfies each

Decision 1 — the manual path leads; the Bot-Mother card sits behind an advanced link until its first live demo passes, with honest pending-status copy.

Mechanic. The choice screen renders the manual card first, fully enabled, as the visually primary affordance. Below it a quiet disclosure control labelled `Advanced` (a button with `aria-expanded`) reveals the Bot-Mother card. The card, once revealed, carries a pill reading `Pending live demo` and the status copy in §9, and its primary action is disabled with the stated reason. The advanced link's expanded state is session state only; it never persists across sessions.

Decision 2 — solo personal names skip the group and helper steps automatically, plus an optional single-user multi-signature opt-in offered as a choice, not a default.

Mechanic. `birthStepOrder({ group: false, agents: false })` returns `['name','claim']`; group and agents steps are not rendered and their calls are never made. On the solo path only, the multisig opt-in appears as an unchecked checkbox with the two-of-two explanation; leaving it unchecked is the default and changes nothing.

Decision 3 — name-claim stays last when groups and helpers are involved.

Mechanic. `birthStepOrder` appends `'claim'` unconditionally and only after any group and agents steps. The orchestrator calls `group_create`, then each `agent_deploy`, then `register`. A test asserts the call order.

Decision 4 — same-name-across-domains is blocked; no domain picker; state the resolver dependency.

Mechanic. The manual register form's domain `<select>` is removed. The domain is resolved from the primary root only, through the existing `resolveRequestedDomain(undefined)`, and rendered as a static, non-interactive line. A visible note states the dependency in plain language: same names on different categories are blocked until the directory check and the NIP-05 resolver become category-aware. No per-check domain picker exists anywhere in this package.

Decision 5 — wrapping PINs are vault-only, with no display, export, or print affordance anywhere.

Mechanic. The wrapping PIN has no storage, no readout, and no UI surface. The opt-in screen states the creation rule in copy and offers `Approve taps until <date>` as a delegated-tap action instead of any PIN sharing. A grep test proves the absence of any show/copy/display/export/print/reveal affordance for a PIN, and of any print pathway, across `src/`.

Decision 6 — revoke is the ordered fail-safe: wipe, then new version, then re-share, with the old tag enforceable until the new version confirms.

Mechanic. No revoke surface is built in this package, for a schema reason stated in §20 item 3: `frost_mfa_bindings` as merged in 009 has columns `share_id`, `nfc_card_id`, `threshold`, `participants`, `created_at` and no version or revision column, so the ordered fail-safe cannot be represented, and building a revoke UI against a schema that cannot express "old version still enforced until new version confirms" would be a lie in the interface. The contract is recorded and carried: any future revoke surface must run wipe, then new version, then re-share in that order, keep the old binding enforceable until the new version confirms, render three ordered checkmarks, and expose a `Revoke incomplete` state with `Resume revoke`.

Decision 7 — live mode requires a per-step confirmation checkbox, with the mode pill and button verb agreement rule.

Mechanic. One `ModeGate` component implements the triplet and is used on every write in this package, including the manual register button. The pill label, the button label, and the confirm checkbox are three independent inputs to a single agreement predicate; disagreement keeps the submit disabled. The specific templates are in §11 step A1.

Decision 8 — threshold ceremonies show counts only, never participant identities.

Mechanic. `ThresholdCountsPanel` renders a collected-versus-threshold count and a remaining-taps count and receives no participant list at all in its props, so identity cannot leak by construction. A test asserts that no pubkey, npub, or participant name appears in its rendered output.

## 6. What was found in the current flow, and the exact seams this build sits on

The registration view is a mode switch inside one page. `AuthPage.tsx` holds `AuthMode = 'landing' | 'nip07' | 'nsec' | 'generate' | 'unlock' | 'register'`, and `?register=1` forces `'register'` at mount (`AuthPage.tsx:1057-1067`). The register view is the local `RegisterView` component (`AuthPage.tsx:832-1046`). It owns the debounced availability check against `check-username` with a 600 ms delay (`:846-874`), a whitelisted-domain `<select>` (`:993-1012`), the optional Lightning address field (`:1014-1028`), and the NIP-98 signed POST of `{ action: 'register', username, domain, lud16? }` to `/…/register-identity` through `buildNip98AuthHeader` (`:876-937`), with the secret read from the unlocked vault and never held in state.

The onboarding machine is the single state machine for business, family, team, club, and event creation (`src/lib/groups/onboarding.ts`). It exports `GroupType`, `GroupRole`, `ROLE_LABELS` (with `business: { guardian: 'Director', steward: 'Operations Lead' }` already present), `ROLE_DEFAULTS`, `OnboardingState` with `step: 'charter' | 'roles' | 'invites' | 'agents' | 'done'`, `initialOnboardingState`, `submitGroupCreate` (posts `group_create` with charter, role, members and returns `group_id`), `submitAgentDeploy` (posts `agent_deploy` with `group_id`, `agent_pubkey`, `name`, `spend_policy` and returns `agent_profile_id`), `canAdvanceFromCharter`, and `validateAgentGuardrails`. Both callers post through the module-local `postAction` helper at `:94-113`, which is NIP-98 signed and throws on a non-ok or unsuccessful response. This machine needs no edit for this package.

The server contract is preserved and unchanged at its six existing actions (`register-identity.ts:343-346`): `register`, `update`, `rotate`, `group_create`, `member_consent`, `agent_deploy`. `group_create` validates the charter at 3-2000 characters, validates each member's pubkey as 64-hex and each role from the four, caps the batch at fifty, inserts the creator with the chosen guardian-or-steward role as `status: 'active'`, inserts provisioned members as `status: 'invited'` with `invited_by_pubkey`, deduplicates creator-first, and returns `group_id`, `member_count`, `invited_count` (`:349-428`). `agent_deploy` validates the expiry before any write with future-only and a ten-year horizon, requires an active guardian-or-steward membership (an invited row is explicitly refused — `:530-541`), creates a personal single-member group when no `group_id` is supplied, writes `agent_profiles` plus `agent_spend_policies` plus least-privilege `agent_delegation_constraints` denying invite, create, policy-modify and key-rotate with `max_delegation_depth: 1`, and returns `agent_profile_id` and `group_id` (`:477-617`). The shared preamble is NIP-98 verification before any business logic, then replay dedupe with fail-closed store-outage behaviour returning 503 with `Retry-After: 30`, then body parse and action routing (`:292-346`).

The availability check is public and not category-aware. `check-username.ts` takes only `?name=`, validates format and reserved names, and queries `nip05_identifiers` by username and `is_active` with no domain filter, then `username_reservations` (`:184-247`). This is the mechanical reason decision 4's block is the correct posture today, and the reason the resolver dependency must be stated on screen.

The new schema at master. `nostr_identity_bindings` carries `pubkey`, `custody_mode` in `remote_signer|local_signer|nip07`, `status` in `active|suspended|revoked`, `group_id` (the canonical tenant key, FK to `groups(id)`), `role` in `guardian|steward|adult|offspring`, self-referencing `parent_binding_id` with `ON DELETE SET NULL`, `birth_depth` from zero, `nprofile`, `relay_hints`, `profile_published`, with `UNIQUE (pubkey, group_id)` and checks for 64-hex pubkey, `wss://` relay hints, and a refusal of an `nsec1` paste in `nprofile`. `delegated_authority` carries delegator and delegatee pubkeys, `delegation_token`, `allowed_kinds` defaulting to `{1,4,42}`, `created_before`, `relay_url`, `group_id`, `status`, `expires_at` with an `expires_at > created_at` check and a non-empty-kinds check. `role_grants` carries `group_id`, `subject_pubkey`, `role`, `granted_by_pubkey`, `expires_at`, `status`, with `UNIQUE (group_id, subject_pubkey, role)`. `approval_policies` carries `group_id`, `action_kind` non-blank, `required_role`, `threshold >= 1`, `approver_pubkeys`, `status`, with `UNIQUE (group_id, action_kind)` plus a partial unique index on the active row, a check that a non-empty approver list is all 64-hex, and a check that the threshold does not exceed a non-empty approver list. All four tables are RLS-enabled with a single `service_only` policy keyed on `current_setting('request.jwt.claims', true)::jsonb ->> 'role' = 'service_role'`, and all four are revoked from `anon` and `authenticated`. `sign_event_audit` in 011 is RLS service-role-only, `ON DELETE SET NULL` from `delegated_authority`, append-only by intent with no DDL enforcement, and carries decision metadata only.

The ceilings that constrain the file allow-list. `tests/functions/netlify-functions.test.ts:900-922` asserts that `netlify/functions/` contains exactly eight `.ts` files and names them; `scripts/check-invariants.mjs` asserts the same ceiling under S9 and asserts a production dependency count of at most twenty-two under S8 against a `package.json` that currently lists exactly twenty-two. Therefore no ninth function and no new dependency are available to this package, which is why the new schema's writer is an additive action set on the preserved register-identity function.

The routing is already SPA-shaped. `src/App.tsx:90-120` declares public routes `/auth` and `/foundry` and a protected `ProtectedLayout` group requiring an unlocked vault; `netlify.toml:66-69` carries the `/*` to `/index.html` 200 redirect, so a new client route needs no configuration change.

## 7. The convergence rule, enforced and proven

The rule: every directory write routes through the preserved register-identity actions, and the UI never writes a table.

How it is enforced in this build.

1. Every write in the new UI is a NIP-98 signed POST to `/.netlify/functions/register-identity`, built by the existing helper `buildNip98AuthHeader` from `src/lib/nip98/construct`, with the secret read from the unlocked vault at call time exactly as `RegisterView.handleRegister` and `onboarding.postAction` already do. No new transport, no new base URL, no new service.

2. The new UI modules contain no Supabase client, no `createClient`, no `.from(`, and no `.insert/.update/.upsert/.delete`. This is a grep-provable assertion, and the exact command and expected empty output are in §12 C7.

3. Three new actions are added to the preserved function's action allowlist, and only there: `bot_bind`, `bot_delegate`, `bot_approval_policy`. They reuse the identical preamble — NIP-98 verification before any business logic, replay dedupe with fail-closed store-outage handling, IP and shared rate limiting, then the per-pubkey limit and `recordRateLimitEvent` — and they live inside `register-identity.ts` rather than in a ninth function because S9 forbids a ninth function. The six preserved actions keep their existing behaviour byte-for-byte; nothing in their branches or in the shared preamble is altered.

4. `sign_event_audit` has no writer and no reader in this package, and that is deliberate. Per 011's own header and the interop spec, the audit row is written by the sign-event decision path, which is a server-side `service_role` path in the satnamd signer, not a Netlify function and not the browser. The table is `service_role`-only under RLS with `anon` and `authenticated` revoked, so a browser read is not merely disallowed by policy, it is refused by the database. This package therefore adds no audit write, no audit read, and no audit display; the binding panel renders the binding's `status` returned by the server as the kill-switch state, which is the only audit-adjacent fact the UI legitimately holds. §20 item 2 records the one thing the founder should decide about the audit path's ownership.

5. The bot's authority is narrow by construction, matching the interop spec's own model and the founder's role clarification: the birthed bot is granted `adult`, its creations are `offspring` with a lineage pointer, the steward is the human holding `steward`, and no administrator-equivalent grant exists. The UI never offers a membership-creating grant: granting a role in `role_grants` writes no `group_members` row, which is the state the migration review recorded as deliberately preserved.

## 8. Dry versus live: the triplet, and the dry-mode correction

The triplet applies to every write in this package: the mode pill, the button verb, and the confirm sheet with a required checkbox. The three must agree or submit stays disabled.

The dry/live naming also needs one correction, and this plan makes it explicit rather than papering over it.

The design note specifies that in dry mode the client "performs validation plus availability plus a simulated server round trip that returns clearly labeled dry identifiers". The `dry-run-correction-addendum.md` of the same date and the `pre-production-build-declaration.md` forbid exactly that shape: a synthetic value may live only inside an adapter that would talk to an external system we are not allowed to contact, and it must be visibly labeled and rejected by consumer guard before display. A client-side simulated server round trip is a mock surfacing as the product. Verified against the tree: there is no `dry` implementation anywhere in `netlify/functions/` or in `src/lib/identity` or `src/lib/groups` — the string does not occur.

Resolution adopted by this plan, and offered to the founder as §20 item 1.

Dry mode is a real authorization gate, read the way the pre-production declaration instructs us to re-read live-contact flags: it means "not authorized to reach the live target". It performs real client-side validation, the real availability call to the public `check-username` endpoint (a public GET, permitted, and already the shipping behaviour), and real NIP-98 header construction locally with no network egress. It performs no directory write, makes no POST, and fabricates no identifier: the preview shows the exact action name, target URL, and request body that live mode would send, and renders a `Dry` badge on those preview facts only. The banner reads `Nothing was written.`

Live mode performs the real signed POST and nothing about it is simulated.

The Bot-Mother birth path's live positions are present and implemented for real, and are additionally gated by a live-enrollment authorization the founder has not granted: with that gate off, the pill renders `Live (locked — enrollment pending)`, submit is disabled, and the reason is shown. That is a fail-closed authorization gate, not a stub. When the founder authorizes live enrollment, the gate flips and no code changes.

No step silently upgrades from dry to live. The mode is read at mount and re-read before each submit, so a mid-flow change disables submit until the person re-confirms. The confirmation screen restates the mode each artifact was created in, so a mixed session is visible rather than implied.

## 9. Founder-facing copy this build introduces (proposed; founder proofreads before release)

Existing convention: all founder-facing strings live in content modules so proofreading has a single source, and `src/pages/FoundryLandingPage.tsx`'s header states this rule. This build follows it. New strings go in two NEW content modules; no existing content module is edited, so the verbatim guarantees in `tests/content/foundry-copy.test.ts` are untouched.

`src/content/claim.ts` carries the choice screen and birth copy. The choice heading, explainer, two card titles and bodies, the both-cards switch line, and the convergence promise are taken verbatim from the design note's recommended copy. The advanced-link copy is new and must be honest per decision 1: the link label is `Advanced`; the revealed pill is `Pending live demo`; the revealed status line is `Bot-Mother birth has not had its first live demo yet. You can walk through the steps and see exactly what it will do; the live buttons stay switched off until that demo passes.` The multisig opt-in copy is `Add single-user multi-signature to this name (optional)` with the body `Two of two must sign. Share A stays on this device. Share B is sealed to a tag you tap.` and the custody line `Your PIN never leaves this device. It protects taps and restores on this device only.` The cross-domain note is `Names that repeat across different categories are blocked for now. The directory check and the NIP-05 resolver cannot tell them apart yet.`

`src/content/foundry-screens.ts` carries the Foundry screen copy from the design note's screen one through six, including the invited-until-consent text `People you add start as invited. Each person approves with their own key before they count as a member. Guardians and stewards cannot deploy helpers until they have approved.`, the least-privilege helper text, the fifty-per-call cap line, and the role-assignment mapping line stated for support and audit.

## 10. File allow-list, with a justification per path

Strict. Nothing outside this list may be touched. Every new path is new code; every edited path carries a bounded-edit statement.

### New files — pure logic (testable without a DOM)

1. `src/lib/claim/claim-path.ts` — the path and step model: `ClaimPath`, `WriteMode`, `birthStepOrder`, `isSoloAutoSkip`, the submit-agreement predicate, and the dry-preview builder. Justification: keeps the branch logic pure, so the six required behavioural proofs are unit-testable and the `AuthPage` edit stays small.

2. `src/lib/bots/binding-payload.ts` — pure validators and payload builders for the three bot actions, mirroring the server's pre-write checks (64-hex pubkey, custody mode, role, lineage consistency, non-empty kind set, future-only expiry within ten years, non-blank action kind, threshold within a non-empty approver list, `wss://` relay). Justification: one place for client-side mirroring, so UI and server messages agree and a mismatch is caught by a test rather than by a user.

3. `src/lib/foundry/foundry-flow.ts` — the thin adapter over `src/lib/groups/onboarding.ts`: type labels, the step list, the role-mapping statement text, the delegation-defaults statement, and the member-row and helper-row validators. Justification: this is the only reason `onboarding.ts` needs no edit, which keeps a preserved file byte-identical.

### New files — content modules

4. `src/content/claim.ts` — claim-path copy per §9.

5. `src/content/foundry-screens.ts` — Foundry screen copy per §9.

Justification for both: the repository's own convention requires founder-facing copy to live in content modules for single-source proofreading; keeping it out of components also means the copy can be asserted verbatim by test.

### New files — components

6. `src/components/claim/ClaimPathChoice.tsx` — the choice screen: manual card leading, the `Advanced` disclosure with `aria-expanded`, the Bot-Mother card behind it with the pending pill and honest status copy, and the convergence promise. Justification: the branch point is a discrete, testable surface and the design note fixes its placement and copy.

7. `src/components/claim/BotMotherBirthSequence.tsx` — the numbered birth sequence (Name, Group when asked, Agents when asked, Claim last) with per-step progress, the Foundry link, the bot-binding entry, and the failure prefix-preservation with a Resume scoped to the failed call. Justification: one orchestrator owning call order is what makes name-last correctness provable.

8. `src/components/claim/ModeGate.tsx` — the triplet. Props take the pill label and the button label explicitly so agreement is a computed, falsifiable predicate rather than a tautology. Justification: one implementation of decision 7, reused by every write in the package, so the agreement rule cannot drift between screens.

9. `src/components/claim/MultisigOptIn.tsx` — the optional single-user two-of-two opt-in, unchecked by default, with the delegated-tap action and the vault-only custody line, and no PIN readout of any kind. Justification: decision 2's amendment is a discrete choice surface with its own proof.

10. `src/components/claim/ClaimConfirmation.tsx` — the shared confirmation screen reading back the same record shape from both paths (the claimed NIP-05 string, the category, the owning pubkey short form, the group name when one was created, the helper names when agents were deployed), the per-artifact mode restatement, and one `Go to Dashboard` action. Justification: the design requires one confirmation from two paths; sharing the component is what makes "same record shape" true rather than asserted.

11. `src/components/claim/ThresholdCountsPanel.tsx` — counts-only threshold progress. Receives `threshold` and `collected` and no participant list. Justification: decision 8 is satisfied structurally, so identity cannot leak.

12. `src/components/claim/RoleCardPair.tsx` — the two guardian-or-steward radio cards with type-specific labels and identical rights and responsibilities, guardian preselected. Justification: reused by Foundry screen three and the birth Group step, so the equivalence between family and business framing is rendered by one component.

13. `src/components/claim/MemberRowEditor.tsx` — member rows of pubkey plus role with a remove link and `Add another member`, 64-hex and four-role validation, and the fifty-per-call cap line. Justification: reused by Foundry screen four and the birth Group step; one place to enforce the cap and the validation.

14. `src/components/foundry/FoundryFlow.tsx` — the six Foundry screens and the submit sequence (`submitGroupCreate` once, then `submitAgentDeploy` per helper, then the shared confirmation), with prefix preservation and Resume on failure, and the quiet details line carrying the role-assignment mapping. Justification: the design keeps one machine with type-specific warmth; a single flow component is the smallest faithful shape and it reuses the existing machine rather than reimplementing it.

15. `src/components/bots/BotBindingPanel.tsx` — the bot registration and binding surface: bot pubkey, custody mode, role `adult` or `offspring`, lineage when offspring, the delegation row, the role grant, and the approval policy, each submitted as its own signed call with per-call progress and a readable status kill-switch readout. Justification: this is where the 010 vocabulary becomes user-visible, and it is the only component that calls the three new actions.

### New files — page

16. `src/pages/FoundryBuildPage.tsx` — the protected page assembling the Foundry flow and the binding panel entry. Justification: the protected-route wrapper in `App.tsx` already requires an unlocked vault, which is precisely the precondition every Foundry write needs.

### New files — tests

17. `tests/components/claim-advanced-link.test.tsx` — decision 1, advanced-link gating.
18. `tests/components/claim-solo-autoskip.test.tsx` — decision 2, solo auto-skip.
19. `tests/components/claim-multisig-optin.test.tsx` — decision 2's amendment, the opt-in as a choice.
20. `tests/components/claim-name-last.test.tsx` — decision 3, call ordering.
21. `tests/components/claim-mode-gate.test.tsx` — decision 7, per-step confirm agreement.
22. `tests/lib/claim-no-pin-display.test.ts` — decision 5, the absence grep as a test.
23. `tests/components/foundry-flow.test.tsx` — the Foundry criteria: active creator, invited members with inviter, invited-role deploy refusal surfaced, resume scoping.
24. `tests/components/threshold-counts-only.test.tsx` — decision 8.
25. `tests/lib/bot-binding-payload.test.ts` — the client-side mirror validation and the role and lineage mapping.
26. `tests/functions/register-identity-bot-actions.test.ts` — the three new actions: NIP-98 before business logic, validation refusals, the write shape against a mocked client, and the assertion that no `sign_event_audit` call is made by any UI-driven action.

Justification for all ten: each file maps one-to-one to a named criterion, and `vitest.config.ts` includes `tests/**/*.test.ts` and `tests/**/*.test.tsx`, so they are picked up by the full run with no config change.

### Existing files needing bounded edits — three only

27. `src/pages/AuthPage.tsx` — BOUNDED. In `RegisterView` only: the choice screen is hosted at the top of the view and rendered before any availability call is issued; the manual branch keeps its existing fields, debounce, validation, and signed POST; the domain `<select>` and its `selectedDomain` state are removed and replaced by a static resolution through `resolveRequestedDomain(undefined)` plus the cross-domain dependency note; the previously unused `getWhitelistedDomains` import is dropped; the register submit affordance is wrapped in `ModeGate` so decision 7 holds on this write too; and the registered state renders through `ClaimConfirmation`. Nothing else in the page changes. Justification: the design note places the branch inside the registration view precisely because that is where the vault is unlocked and where the two paths could otherwise diverge; a new page would duplicate the vault, identity, and NIP-98 logic. Rejected alternative: a separate `/claim` route, which would fork the registration logic and put the branch before the vault is unlocked.

28. `src/App.tsx` — BOUNDED: one lazy import and one protected `Route` for `/foundry/build` inside the existing `ProtectedLayout` group. Justification: routing only; the SPA redirect already exists so no server config changes. No other structure change, no provider change, no route reordering.

29. `netlify/functions/register-identity.ts` — BOUNDED, and the subject of §20 item 2. Additive only: three new entries in the action allowlist string at `:344`, and three new branches inserted after the existing `agent_deploy` branch, before the username path begins at `:619`. The shared preamble, the CORS helper, the rate-limit helpers, the `register`, `update`, `rotate`, `group_create`, `member_consent`, and `agent_deploy` branches, and the username and Lightning paths are not modified. Justification: the 010 schema needs a writer, S9 forbids a ninth function, and the convergence rule names this function as the ownership chain. Rejected alternative in §20 item 2.

### Explicitly NOT touched

`src/lib/groups/onboarding.ts` (no edit needed — the adapter in item 3 exists so this stays byte-identical), `src/lib/identity/domain-whitelist.ts` (its `resolveRequestedDomain` is reused as-is), `src/lib/nfc/pin-gate.ts`, `src/lib/frost/*`, `src/lib/nip26/*`, `src/content/foundry.ts`, `src/pages/FoundryLandingPage.tsx`, `src/pages/GroupsPage.tsx`, `src/components/groups/*`, all migrations, `netlify.toml`, `package.json`, `vitest.config.ts`, `scripts/*`, and every other test file.

## 11. Verbatim implementation steps

Each step is a bounded change-group with its own commit at a passed gate. Steps A1 through A3 are the Claim path; B1 and B2 are the server contract; C1 and C2 are the Foundry; D1 is the bot binding; E1 is the plumbing. Order matters: E1 and B1 first, because A and C and D depend on the route and the actions existing.

### E1 — route and page skeleton

Files: `src/App.tsx` (bounded edit), `src/pages/FoundryBuildPage.tsx` (new).

Add to the lazy imports block, adjacent to `FoundryLandingPage`:

```tsx
const FoundryBuildPage    = lazy(() => import('./pages/FoundryBuildPage'));
```

Add inside the existing `<Route element={<ProtectedLayout />}>` group, after the `/foundry` public route is left untouched:

```tsx
<Route path="/foundry/build" element={<FoundryBuildPage />} />
```

`FoundryBuildPage` renders a `Helmet` title, a heading, the `FoundryFlow` component, and — when the flow reports a created group — the `BotBindingPanel` with that group id. It holds no state beyond the created group id and the created helper list.

Deliberately not done: no change to the `/foundry` landing page. Adding a call-to-action there means introducing founder-facing copy on a proofread marketing surface, so it is deferred rather than smuggled in. The build page is reachable at its URL and from the Claim path's own link.

### B1 — the three additive server actions

File: `netlify/functions/register-identity.ts` (bounded edit).

Step B1.1. Extend the allowlist string only:

```ts
if (!['register', 'update', 'rotate', 'group_create', 'member_consent', 'agent_deploy',
      'bot_bind', 'bot_delegate', 'bot_approval_policy'].includes(action)) {
  return errorResponse(400, `Unsupported action: ${action}`, requestOrigin);
}
```

Step B1.2. Insert the `bot_bind` branch immediately after the `agent_deploy` branch and before `const username = …` at `:619`. Its shape, in order: validate `group_id` as a uuid; validate `bot_pubkey` as 64-hex; validate `custody_mode` against the three allowed values; validate `role` against `adult` and `offspring` only, refusing `guardian` and `steward` because those are human custody roles in this flow; require the caller to be an ACTIVE guardian or steward of `group_id` using the same query shape as `agent_deploy` at `:524-541` including the `status: 'active'` filter, so an invited row cannot bind; when `role === 'offspring'` require a `parent_binding_id` uuid, load the parent row scoped to the same `group_id`, refuse when the parent is missing or when the parent's role is `offspring` (an offspring does not birth), and compute `birth_depth = parent.birth_depth + 1` server-side, ignoring any client-supplied depth; when `role === 'adult'` require `parent_binding_id` to be absent and set `birth_depth = 0`. Then insert one `nostr_identity_bindings` row with `pubkey`, `custody_mode`, `status: 'active'`, `group_id`, `role`, `parent_binding_id`, `birth_depth`, and the optional `nprofile` and `relay_hints`; map a `23505` unique violation on `(pubkey, group_id)` to a 409 with a plain message; insert one `role_grants` row with the same `role`, `subject_pubkey` equal to the bot pubkey, and `granted_by_pubkey` equal to the authenticated pubkey; call `recordRateLimitEvent`; return `201` with `success`, `binding_id`, `group_id`, `role`, `birth_depth`, and `status`.

Step B1.3. The `bot_delegate` branch: validate `group_id` uuid and `delegatee_pubkey` 64-hex; require the caller to be an active guardian or steward; require the delegatee to have a binding in that group; validate `allowed_kinds` as a non-empty array of non-negative integers and refuse an empty set with the same message shape the schema check would produce; validate `expires_at` as parseable, future-only, within ten years, reusing the existing validation block at `:494-515` verbatim rather than writing a second copy; validate `relay_url` as `wss://` when present; insert the `delegated_authority` row with `delegator_pubkey` equal to the authenticated pubkey and `status: 'active'`; return the `delegation_id` and the expiry.

Step B1.4. The `bot_approval_policy` branch: validate `group_id` uuid; require an active guardian or steward; validate `action_kind` as a non-blank trimmed string; validate `required_role` against the four roles; validate `threshold` as an integer of at least one; when `approver_pubkeys` is non-empty, require every entry to be 64-hex and require the threshold not to exceed the count; insert with `status: 'active'`; map a `23505` on the partial unique active index to a 409 carrying a message that an active policy already exists for that action, because the schema permits exactly one active policy per group and action kind; return the policy id.

Step B1.5. Explicit non-change: no branch in this function writes `sign_event_audit`. That table's writer is the satnamd sign-event decision path.

### B2 — the client mirror and the bot payload model

Files: `src/lib/bots/binding-payload.ts` (new), `src/lib/claim/claim-path.ts` (new, bot-independent parts).

`binding-payload.ts` exports the validators and the three payload builders. Each builder returns the exact JSON body that will be signed, so the same value is shown in the dry preview, asserted in tests, and posted in live mode — one source, no divergence. Validation messages are kept in the same shape as the server's, so a person never sees two vocabularies for one rule.

Action vocabulary, fixed by the server via B1 and by the interop spec: the three actions are `bot_bind`, `bot_delegate`, and `bot_approval_policy`, and the only action-kind vocabulary in play is `approval_policies.action_kind`, which the panel collects as a free label from the application's own action vocabulary.

Role and lineage rule, restated in code comments and in the panel's helper text, per the founder clarifications: a birthed bot is an `adult` at `birth_depth` zero; an identity an adult creates is an `offspring` at the parent's depth plus one; the human who stewards the family holds `steward`; the roles mirror across human groups and agent families, and a bound identity may be a person or a bot.

### A1 — the mode gate, first, because everything else uses it

File: `src/components/claim/ModeGate.tsx` (new).

Props: `mode: WriteMode`; `pillLabel: string`; `buttonLabel: string`; `writingVerb: string`; `confirmed: boolean`; `onConfirmedChange: (next: boolean) => void`; `liveAuthorized: boolean`; `onSubmit: () => void`; `busy?: boolean`; `children?: React.ReactNode`.

Agreement predicate, exposed as an exported pure function from `src/lib/claim/claim-path.ts` so the test can exercise it directly:

```ts
export function gateAgreement(input: {
  mode: WriteMode; pillLabel: string; buttonLabel: string; writingVerb: string;
  confirmed: boolean; liveAuthorized: boolean;
}): { pillAgrees: boolean; verbAgrees: boolean; canSubmit: boolean } {
  const pillAgrees = input.pillLabel === (input.mode === 'live' ? 'Live' : 'Dry run');
  const verbAgrees = input.mode === 'dry' || input.buttonLabel === input.writingVerb;
  const confirmOk = input.mode === 'dry' ? true : input.confirmed && input.liveAuthorized;
  return { pillAgrees, verbAgrees, canSubmit: pillAgrees && verbAgrees && confirmOk };
}
```

Rendering rules. In dry mode the button label reads `Try this step — no writing`, the banner reads `Nothing was written.`, and a `Dry` badge is rendered next to the preview facts. In live mode the button label is the writing verb itself (`Register name`, `Create group`, `Deploy agent`, `Bind bot`), and the confirm sheet restates what will be written, to which domain, and under which key, with a required checkbox reading `I understand this writes to the shared directory.` When `liveAuthorized` is false the pill renders `Live (locked — enrollment pending)` and submit is disabled with the reason shown; that is the only place the enrollment gate appears.

### A2 — the claim path model and the choice screen

Files: `src/lib/claim/claim-path.ts`, `src/content/claim.ts`, `src/components/claim/ClaimPathChoice.tsx`.

`claim-path.ts` exports, in addition to `gateAgreement`:

```ts
export type ClaimPath = 'manual' | 'bot_mother';
export type WriteMode = 'dry' | 'live';
export type BirthStepId = 'name' | 'group' | 'agents' | 'claim';

export function birthStepOrder(intent: { group: boolean; agents: boolean }): BirthStepId[] {
  const steps: BirthStepId[] = ['name'];
  if (intent.group) steps.push('group');
  if (intent.agents) steps.push('agents');
  steps.push('claim');                 // decision 3 — claim is always last
  return steps;
}

export function isSoloAutoSkip(intent: { group: boolean; agents: boolean }): boolean {
  return !intent.group && !intent.agents;   // decision 2
}
```

plus the dry-preview builder, which returns `{ action, url, bodyJson }` with the exact bytes live mode would sign and posts nothing, and the step-completion reducer that records a completed prefix so Resume can retry only the failed call.

`ClaimPathChoice` renders, in this order: the heading; the explainer; the manual card with its title, body, and primary action; the `Advanced` disclosure button carrying `aria-expanded` and `aria-controls`; and, only when expanded, the Bot-Mother card with its title, body, the `Pending live demo` pill, the honest status line, and its primary action rendered disabled with the reason. Below both, the convergence promise line renders unconditionally, because it is true regardless of which paths are reachable. Back from any pre-write step returns here with typed input preserved by keeping the branch state in this parent component rather than in the children.

### A3 — the birth sequence, the multisig opt-in, and the confirmation

Files: `src/components/claim/BotMotherBirthSequence.tsx`, `src/components/claim/MultisigOptIn.tsx`, `src/components/claim/ClaimConfirmation.tsx`, `src/components/claim/ThresholdCountsPanel.tsx`.

Step one, Name. Bot-Mother proposes a name and a category from the same categories the manual path uses; the person can edit either; availability is checked through the same public `check-username` call with the same 600 ms debounce and no reservation is created. Accepting a name records intent only and writes nothing.

Step two, Group — rendered only when the person asked for family or business setup, and skipped automatically for a solo personal name. A visible charter box with a live count against the 3-to-2000 rule; `RoleCardPair` for the starter role; `MemberRowEditor` for the members; on approval the client calls `submitGroupCreate` and reads back `group_id`, `member_count`, and `invited_count`, rendering those counts verbatim so the person sees who still needs to consent.

Step three, Agents — rendered only when helpers were asked for. Each row collects the agent pubkey, display name, and the three guardrail numbers, validated by the existing `validateAgentGuardrails`, plus the optional expiry defaulting to one year and capped at ten. On approval the client calls `submitAgentDeploy` once per helper through the existing helper, showing per-row progress, and surfaces the returned profile and group identifiers in an expandable support detail rather than as a headline. On this step the `BotBindingPanel` is offered as the secondary affordance for registering a birthed identity.

Step four, Claim — always last. The client calls the `register` action through the same signed path the manual form uses, with the resolved category. Ordering guarantee: the orchestrator awaits the group call and every agent call before issuing the claim; on any failure it stops, keeps the completed prefix visible, and offers `Resume` scoped to the failed call only.

The multisig opt-in renders on the solo path as an unchecked checkbox. When checked it explains the two-of-two pattern, states the vault-only custody rule in the design's own words, and offers `Approve taps until <date>` as the delegated-tap alternative to sharing anything. It calls the existing FROST seam to create the two-of-two and holds the device share in the vault; the second share is reserved for tag binding. [REQUIRES VERIFICATION 1 — see §18.] No PIN is displayed, copied, exported, printed, or transmitted, and no server call carries any share or PIN material.

`ThresholdCountsPanel` renders `{collected} of {threshold} taps collected` and a remaining count, and takes no participant list in its props.

### C1 — the Foundry flow logic

Files: `src/lib/foundry/foundry-flow.ts`, `src/content/foundry-screens.ts`.

`foundry-flow.ts` wraps the existing machine without modifying it: it maps the five group types to the existing `ROLE_LABELS` and `ROLE_DEFAULTS`, exposes the six screens as an ordered list, exposes `canAdvanceFromCharter` and `validateAgentGuardrails` unchanged, and adds two things the machine does not have: a member-row validator enforcing 64-hex and the four-role set with the fifty-per-call cap, and the role-assignment mapping statement as a constant string, which is the text the review screen renders in its quiet details line.

### C2 — the Foundry screens

File: `src/components/foundry/FoundryFlow.tsx` (new).

Screen one, Start: family or business, with team, club, and event behind a `More` link. Screen two, Charter: one box, live count, the 3-to-2000 rule stated, `Continue` gated by `canAdvanceFromCharter`. Screen three, Your role: `RoleCardPair` with guardian preselected and the hand-over explanation. Screen four, Members: `MemberRowEditor` with the cap line and the invited-until-consent text verbatim. Screen five, Helpers: optional with a `Skip` link, rows validated by `validateAgentGuardrails`, expiry defaulting to one year. Screen six, Review and create: one summary card with the type, charter, chosen role, member count with the invited note, and helper count with spend totals; the `ModeGate` triplet with the confirm checkbox; then on submit `submitGroupCreate` once, `submitAgentDeploy` once per helper, and the shared `ClaimConfirmation` — or, when no group was created, straight to the claim step per decision 3.

Failure handling on every write: stop at the failed call, preserve the successful prefix, show a persistent banner with `Retry` (resubmitting the identical signed body once) and `Copy details` (the error code and timestamp only, never a secret), and offer `Resume` scoped to the failed call. Rate-limit responses render a calm wait screen with a countdown read from `Retry-After` and the form preserved underneath. Replay responses render the distinct already-used message with `View confirmation` and never a blind resubmit.

### D1 — the bot registration and binding panel

File: `src/components/bots/BotBindingPanel.tsx` (new), using `src/lib/bots/binding-payload.ts`.

Renders four grouped sections, each with its own `ModeGate` and its own writing verb. The binding section: bot pubkey, custody mode, role limited to `adult` or `offspring`, and, when `offspring`, a parent binding input with the computed depth shown read-only and marked as server-computed. The delegation section: allowed kinds defaulting to `1,4,42`, optional relay from the lane policy, and an expiry defaulting to one year. The role grant section: the role mirrors the binding role and the grantor is the caller, shown read-only. The approval policy section: action kind, required role, threshold, and an optional approver list with the empty-list meaning stated in plain language.

After each submit the panel renders the returned identifier and the binding `status`, and states plainly that `active` is the signer's requirement and `suspended` or `revoked` stops signing. It never reads or displays audit rows.

## 12. Acceptance criteria with exact test commands

Run from `C:\Users\ov1kn\Documents\satnam-v0.2`. Record the pre-change baseline for the full suite before any edit and attach it as evidence; do not assert a pass count that has not been observed.

C1 — type checking is clean.

```
npx tsc --noEmit
```

Expected: no output, exit code 0.

C2 — the full suite is green.

```
npx vitest run
```

Expected: no failing test; every previously passing test still passes with an identical count to the recorded baseline, plus the new files below.

C3 — decision 1, advanced-link gating and manual-first.

```
npx vitest run tests/components/claim-advanced-link.test.tsx
```

Proves: on first render the manual card is present and its primary action is enabled; the Bot-Mother card is absent from the rendered output; the `Advanced` control carries `aria-expanded="false"`; after activating it the card appears with the `Pending live demo` pill and its primary action is disabled with a stated reason; entering the register view issues no availability call before the choice renders.

C4 — decision 2, solo auto-skip.

```
npx vitest run tests/components/claim-solo-autoskip.test.tsx
```

Proves: `birthStepOrder({group:false,agents:false})` equals `['name','claim']`; the solo render exposes no group step and no agents step; a full solo run issues exactly one POST, being the `register` action, and never issues `group_create` or `agent_deploy`.

C5 — decision 2's amendment, the multisig opt-in.

```
npx vitest run tests/components/claim-multisig-optin.test.tsx
```

Proves: the control renders unchecked by default; no FROST creation call occurs unless it is checked; checking it requests a two-of-two and produces no output containing a PIN value; and the custody line stating the PIN stays on the device is present.

C6 — decision 3, name-last ordering.

```
npx vitest run tests/components/claim-name-last.test.tsx
```

Proves: with a group and two helpers the recorded call order is `group_create`, then the two `agent_deploy` calls, then `register`; a failure on the second `agent_deploy` leaves `register` uncalled and preserves the group plus first-helper prefix; `Resume` re-issues only the failed call.

C7 — decision 7, per-step confirm agreement, and the convergence rule.

```
npx vitest run tests/components/claim-mode-gate.test.tsx
```

Proves: submit is disabled when the pill label disagrees with the mode even though the checkbox is checked; disabled when the button label does not equal the writing verb in live mode; disabled in live mode without the checkbox; enabled only when all three agree; dry mode renders the `Nothing was written.` banner and issues no POST; a mid-flow mode change disables submit until re-confirmation.

Convergence proofs, run as commands. The first three must produce empty output:

```
rg -n "createClient|supabase|\.from\(" src/components/claim src/components/foundry src/components/bots src/lib/claim src/lib/foundry src/lib/bots src/pages/FoundryBuildPage.tsx
rg -n "\.insert\(|\.update\(|\.upsert\(|\.delete\(" src/components/claim src/components/foundry src/components/bots src/lib/claim src/lib/foundry src/lib/bots src/pages/FoundryBuildPage.tsx
rg -n "sign_event_audit" src/components/claim src/components/foundry src/components/bots src/lib/claim src/lib/foundry src/lib/bots src/pages/FoundryBuildPage.tsx
```

And the positive half must show the single writer route in every module that writes:

```
rg -n "register-identity" src/lib/claim src/lib/foundry src/lib/bots
```

Expected: at least one match per writing module, all pointing at `/.netlify/functions/register-identity`.

C8 — decision 5, no PIN display affordance exists.

```
npx vitest run tests/lib/claim-no-pin-display.test.ts
```

```
rg -n -i "show[ _-]?pin|copy[ _-]?pin|display[ _-]?pin|export[ _-]?pin|print[ _-]?pin|reveal[^\"']{0,16}pin" src
rg -n "window\.print|\.print\(\)|@media print|print\.css" src
```

Expected: the test passes; both greps produce empty output. The test additionally asserts that the multisig opt-in's rendered output contains no standalone four-to-eight digit run, and that no module under the allow-list exports a function whose name matches the PIN-readout pattern above. Recorded baseline before this package: both greps are already empty, so this criterion holds an existing line rather than repairing a violation.

C9 — decision 8, counts only.

```
npx vitest run tests/components/threshold-counts-only.test.tsx
```

Proves: the panel renders a collected-versus-threshold count and a remaining count, and its rendered output contains no 64-hex string, no `npub1` string, and none of the participant labels passed to sibling components.

C10 — Foundry behaviour.

```
npx vitest run tests/components/foundry-flow.test.tsx
```

Proves: family and business both complete through `submitGroupCreate` plus per-helper `submitAgentDeploy` with no other writer; the creator row is written active with the chosen guardian-or-steward role while provisioned rows are written invited with the inviter recorded; helper deployment is blocked in the UI when the caller's own role is invited, with the refusal surfaced from the server rather than silently swallowed; the charter gate refuses under three and over two thousand characters; helper guardrails refuse a zero single-spend, a daily limit below the single limit, a malformed pubkey, and a past or over-ten-year expiry; and a mid-sequence failure preserves the successful prefix with `Resume` scoped to the failed call.

C11 — the client mirror of the bot rules.

```
npx vitest run tests/lib/bot-binding-payload.test.ts
```

Proves: a birthed bot payload carries role `adult` with no parent and depth zero; an offspring payload carries role `offspring` with a parent binding and a depth the client does not compute; an empty allowed-kinds set, a past expiry, an over-ten-year expiry, a non-`wss://` relay, a blank action kind, and a threshold above a non-empty approver list are each refused with the same message the server would give.

C12 — the three new server actions.

```
npx vitest run tests/functions/register-identity-bot-actions.test.ts
```

Proves: each of the three actions returns 401 before any business-logic database access when NIP-98 fails, mirroring the existing `S10` style assertion with `rate_limit_counters` excluded; an invited guardian-or-steward is refused for all three; role `guardian` and role `steward` are refused for `bot_bind`; an offspring whose parent does not exist in the group is refused; a client-supplied birth depth is not trusted; a duplicate policy for the same group and action kind returns 409; and no code path in any of the three branches writes `sign_event_audit`.

C13 — the repository invariants.

```
npm run check:invariants
```

Caveat that must be recorded with the result, because it determines whether this command is evidence at all: `scripts/check-invariants.mjs` shells out to Unix `grep` and `find`. Verified in this environment with `Get-Command grep` returning nothing while `rg` resolves to a ripgrep binary, so on this Windows host the script's greps return empty strings and the affected checks report vacuous passes rather than real results. Therefore do not cite `check:invariants` as evidence on this host. Use these equivalents instead, whose expected results are stated:

```
rg -n "encrypted_nsec|secret_key|private_key" -g "*.sql" database
rg -n "@sentry/" package.json
rg -n -i "localStorage\.setItem\s*\([^)]*(nsec|priv|secret|key|pairing)" src
rg -n "navigator\.storage|getDirectory|OPFS|FileSystemDirectoryHandle" -g "*.ts" netlify/functions
rg -n "cmacHex|piccDataHex" -g "*.ts" netlify/functions
rg -n "console\.(log|error)\s*\([^)]*\b(nsec|key|secret|share|proof)\b" src netlify
```

Expected: empty for each, except the S8 and S9 equivalents which are counted rather than grepped — `netlify/functions` must still contain exactly eight `.ts` files, and `package.json`'s `dependencies` must still number twenty-two.

## 13. Test plan summary

Twelve criteria, ten targeted new test files, two command-level proof sets. The behavioural proofs run in jsdom under the existing `tests/setup.ts`, with `globalThis.fetch` stubbed per test exactly as `tests/lib/groups-onboarding.test.ts:126-149` already establishes, so no test reaches the network. The server-action proofs reuse the existing mock shape in `tests/functions/netlify-functions.test.ts`, including the table-aware insert double and the filter-aware `group_members` select that makes the `status: 'active'` filter provably effective rather than merely present. The absence proofs are assertion-based rather than eyeball-based, so a future regression fails the suite instead of relying on review.

Coverage boundary to state plainly: these tests prove the UI's contract with a stubbed server, not that the deployed Supabase project accepts these writes. The schema is merged and readable at master; the tables are not exercised against a live database by this package, and no claim of live behaviour is made.

## 14. Security triggers

The plan triggers Security Agent review on all of the following, which is why §3 makes it a gate rather than a recommendation.

Authentication and authorization: the new actions reuse the NIP-98 preamble and add role checks that gate agent-identity creation, delegation, and approval policy.

Tenant isolation: every new write is scoped by `group_id`, and the caller's authority is checked as an active guardian-or-steward membership in that exact group.

Secrets and key management: the wrapping-PIN rule is a custody rule; the package asserts by test and grep that no share, PIN, or key material reaches a server, a log, or a display.

Customer and identity data: `nostr_identity_bindings` is an identity registry with a publishable `nprofile` and relay hints that can name a tenant's private relay, which is why 010's RLS is service-role-only and why this package reads nothing from it directly.

Agent tooling and permissions: this package creates agent identities, delegation rows, and approval policies, which are exactly the "who the bot can speak as", "what the bot can do", and "how the bot's actions get approved" concepts the interop spec names.

New write surface on a preserved function: a changed trust boundary on the ownership chain.

Schema-mapped writes: migrations 010 and 011 are the first writers of four new authority tables; the RLS posture, the service-role-only policy, and the `nsec1` guards are the controls this package must not weaken.

No new dependency, no lockfile change, no CI or infrastructure change, no network destination, no payment or billing surface, and no migration is introduced.

## 15. Data, tenant, privacy, and integration impact

Data written by this package, and only through B1's branches: rows in `nostr_identity_bindings`, `role_grants`, `delegated_authority`, and `approval_policies`, plus the pre-existing `groups`, `group_members`, `agent_profiles`, `agent_spend_policies`, `agent_delegation_constraints`, `nip05_identifiers`, and `lightning_addresses` rows the preserved actions already write.

Tenant key: `group_id`, per the migration review's founder-directed mapping. No organizations, tenants, or `tenant_scope` concept is introduced, and `sign_event_audit.tenant_scope` remains a non-authoritative echo this package neither writes nor reads.

Privacy: no PII is collected by the new surfaces. Pubkeys and group identifiers are the only identity material in play, no message content is touched, and no audit rows are read. `relay_hints` can name a private tenant relay, which is why the panel accepts a relay from the lane policy rather than from free text, and why nothing from these tables is rendered publicly.

Integration: the Bot-Mother-to-Hermes contract is consumed as a requirement set, not as a live integration. The three structural decisions the interop spec itself flags — the tenant mapping, the relay host question, and the NIP-26 status check — are unresolved upstream and are NOT silently resolved here. This package writes the schema; it does not make Hermes able to read it, and it makes no live contact with any Hermes surface. `[REQUIRES VERIFICATION 2]`

One genuine and material finding: the interop spec's "our tree contains no NIP-26 implementation" statement is no longer true at master. `src/lib/nip26/` exists with `construct.ts`, `verify.ts`, `graph.ts`, `types.ts`, and a `delegated_authority`-relevant `ROLE_ALLOWED_KINDS` export, and `tests/lib/delegation-graph.test.ts` exists. The spec's verification item therefore narrows rather than closes: a local implementation is present, but whether delegation is NIP-26-compliant in its conditions and library status remains an application-code verification, and this package relies on none of it, because the UI stores no delegation token and validates none. The server branch that would eventually validate a token is out of scope, and `delegation_token` is written only when a value is supplied.

## 16. Deletion disposition and preserve artifact

Deletion disposition. This plan removes exactly one thing, and its semantics are stated in writing as required.

The item removed is the whitelisted-domain `<select>` and its `selectedDomain` state inside `RegisterView`, together with the then-unused `getWhitelistedDomains` import. The chosen disposition is delete-from-repo. Justification: decision 4 removes the domain picker deliberately, the element is markup and local state rather than a non-regenerable surface, and the underlying capability is unchanged because `resolveRequestedDomain` and the categorizer remain and the server's category validation is untouched. Confirmed as founder-ordered rather than inferred: decision 4's second option is explicitly "no per-check domain picker yet". Nothing is quarantined, hidden, or gated; nothing else in the repository is removed, hidden, renamed, or quarantined. Deletion is confined to those lines in that one file.

Preserve artifact. Created before any edit, as required: the base commit `1d71e5226d4e679af6406cce7b72d0018530f2c4`, verified present, verified to be master, verified to be the merge commit whose parents contain the migrations and the pinned preserved surfaces, and already pushed to `origin/master`. Because it is a published commit rather than a local scratch state, it is a stronger preserve artifact than a branch would be, and no new branch is created because branch creation requires explicit founder instruction. Every file this plan edits or deletes is recoverable at that commit, and the two migrations it depends on are recoverable at that same commit. If the founder prefers a named branch in addition, that is one explicit instruction and no code change.

## 17. Migration, rollback, observability

1. Migration requirement: none. Migrations 010 and 011 are already merged to master and this package applies nothing. No new migration is introduced, and no table is created, altered, or dropped by any artifact in this plan.

2. Rollback. The package produces one to four local boundary commits, one per change-group, each naming its work-package id. Rollback is `git revert` of those commits in reverse order, followed by `npm ci` and `npx vitest run` to confirm the suite returns to the recorded baseline. The server function rolls back cleanly because the three branches are additive and the allowlist change is a single string: reverting restores the exact prior action set with no orphaned state. No data rollback is required, because in dry mode nothing is written, and live writes are not authorized in this package. There is no down-migration and none is needed, matching 001 through 011's forward-only convention.

3. Observability and health checks. Server-side, the three branches call the existing `recordRateLimitEvent` and log through the existing `console.error` pattern on a database error, so they are visible in the same place as the preserved actions; the function's existing `console.log` request line is unchanged. Client-side, the panels render the server's returned identifiers and the binding `status`, and every error path renders a persistent banner with the error code and timestamp available through `Copy details`, so a support conversation has a fact to quote. No new metric, dashboard, or alert is added, and that is deliberate: this package adds no live surface to monitor.

Two pre-existing observability defects are noted rather than fixed, because they are outside this allow-list: `src/lib/note-to-self/client.ts:26` documents stub crypto helpers pending real NIP-44, and `src/lib/payments/scheduler.ts:13` documents a CLINK dry stub. Both are routed in §20 item 4.

## 18. Requires verification

RV1 — the exact FROST seam signature for the single-user two-of-two. `src/lib/frost/index.ts` documents `FrostClient.createGroup({ name, threshold, participants, guardianNsec })` and exports `runTrustedDealerCreation`, `storeBfProfileAndRegister`, `storeBfShare`, and `createShareBackupEvent`. What is unverified is the correct parameter shape for a two-of-two whose participants list is the single owner and whose second share is reserved for tag binding, and whether the local trusted-dealer path can produce it without any relay contact. Implementation must read `src/lib/frost/client.ts` and `src/lib/frost/ceremony.ts` and must not invent a parameter. Fail-closed behaviour named for the unresolved case: if the local path cannot produce a relay-free two-of-two, the opt-in stays offered but records the intent only and states that the share ceremony is pending, and it never fabricates a share, a share id, or a signature.

RV2 — whether the Hermes side accepts a mapped group identifier or requires a distinct organization identity. Upstream of this package; nothing here depends on the answer, and nothing here settles it.

RV3 — the deployed NIP-98 and rate-limit configuration for the three new actions. The branch code mirrors the preserved posture, but the deployed environment's per-pubkey and per-address limits are not readable from this session. No live traffic is generated by this package, so no limit is exercised; the checklist item is that these three actions inherit the existing limits rather than introducing a new tier.

RV4 — whether `delegation_token` should be written at all by the UI. This plan writes it only when supplied and validates nothing, because token validation is application code and NIP-26's status was already flagged. If the founder wants the UI to mint a delegation string through the local NIP-26 module, that is a scope addition and must be decided, not assumed.

## 19. Risks, blockers, dependencies

Highest risk: split-brain records, if any birth step ever writes directory rows directly instead of through the preserved actions. The design note names this as the top risk and this plan counters it with the convergence greps and the single-writer structure.

Second: silent dry-to-live promotion, if the pill, the verb, and the confirmation ever disagree. Countered by `gateAgreement` being a pure, exported, tested predicate rather than an inline condition.

Third: consent confusion, if invited members appear as full members before they approve. Countered by invited-until-consent copy plus the UI's own refusal to offer helper deployment on an invited role, with the server's refusal surfaced rather than swallowed.

Fourth: a new write surface on a preserved function. This is the plan's principal escalation, named and recommended in §20 item 2 rather than decided unilaterally.

Fifth: the interface lying about a capability the schema cannot express. That is the revoke case, and the plan's answer is to build no revoke surface rather than a misleading one.

Blockers: the three founder decisions in §20, and the Security Agent plan review.

Dependencies: the preserved register-identity actions and their validation, rate-limit, replay, and domain-scoping behaviour; the `check-username` public behaviour as the sole availability source; the onboarding machine's steps and its two server calls; the merged 010/011 schema; and the existing `buildNip98AuthHeader` construction helper.

A structural dependency worth stating: this package's live mode cannot be exercised end to end until live enrollment is authorized, because the birth path's live target is not authorized and the Foundry's live target requires an environment where the writes are wanted. That is a deliberate consequence of the pre-production posture, not a gap in the plan.

## 20. Decision items for the founder

Three items block implementation. Each states the question, the options, the recommendation, the risk, and what happens if it is deferred.

Item 1, priority one — dry mode's mechanic.

Question: the design note says dry mode performs a simulated server round trip returning clearly labeled dry identifiers, while the pre-production declaration and the dry-run correction addendum say a synthetic value may exist only inside an external-boundary adapter and must be rejected by a consumer guard before display. Which governs?

Option A, recommended: dry mode performs real client validation, the real public availability call, and real NIP-98 construction locally, then posts nothing and fabricates nothing; the preview shows the exact action, URL, and body live mode would send, with a `Dry` badge on those preview facts and a `Nothing was written.` banner. This satisfies the triplet, the no-stub rule, and the declaration, and it needs no server change.

Option B: add a server-side dry path to register-identity that returns dry-labeled identifiers without writing, so the design note's wording is followed literally. This is real code rather than a mock, but it adds a second authorization mode to a preserved file, doubles the branch surface for every action, and lets a caller drive the full validation path without committing.

Option C: drop dry mode entirely and ship live-only with the confirm checkbox. Fastest to explain, and it removes the gate that currently makes a no-write rehearsal possible.

Recommendation: Option A. It is the only option that satisfies both documents at once, it needs no new server surface, and it keeps the rehearsal value the founder asked for when requiring the triplet. If deferred, the Claim path cannot be specified unambiguously and implementation stalls on its first write.

Item 2, priority two — the writer for the new schema, which requires editing a preserved file.

Question: the 010 tables need a writer, the UI must not write tables directly, and S9 forbids a ninth Netlify function. May this package add three actions to the preserved register-identity function?

Option A, recommended: add `bot_bind`, `bot_delegate`, and `bot_approval_policy` additively to `register-identity.ts`, reusing the NIP-98 and replay preambles unchanged, with the six preserved actions byte-identical. This honours the convergence rule literally, keeps the eight-function ceiling, adds no dependency, and keeps one ownership chain.

Option B: split the package. Package one ships the Claim and Foundry surfaces over the preserved actions only, and package two adds bot binding through a satnamd-side registrar endpoint outside this repo. Cleaner separation of the preserved file from new authority writes, at the cost of the bot-binding screens being deferred and a second live-contact surface appearing later.

Option C: build a ninth function. Not available; S9's test asserts exactly eight files.

Recommendation: Option A, with two conditions the Security Agent should confirm at plan review: the new branches must not weaken the preamble, and the new branches must not create a path that grants membership. If the founder declines Option A, the plan splits as Option B and this document's Foundry and Claim halves remain valid and implementable on their own.

Item 3, priority three — the revoke surface, and the honest reason it is absent.

Question: decision 6 requires the ordered fail-safe, wipe then new version then re-share, with the old tag enforceable until the new version confirms. The merged `frost_mfa_bindings` table in migration 009 has exactly `share_id`, `nfc_card_id`, `threshold`, `participants`, and `created_at`: there is no version, revision, or revoked column, so "the binding row updates to the new version and the old version is marked revoked" cannot be represented, and "the old tag stays enforceable until the new version confirms" has nowhere to live.

Option A, recommended: build no revoke surface in this package. Record decision 6 as a binding contract on the future revoke surface, and let that surface land together with a migration that gives the binding table a version or revision and a revoked state. This is the only option that avoids an interface that claims a fail-safe it cannot enforce.

Option B: author the revoke surface now with a local shadow record in the vault and no server column. It would function on one device and prove nothing server-side, and it would look like enforcement while the server still honoured the old tag.

Option C: add the version columns now, in this package, as a new migration. Small in DDL terms, but it makes this a database-change package, which means a founder-gated migration push and a rollback plan for a merged schema, for a surface the task lists as out of scope.

Recommendation: Option A. If deferred, one of the options is still taken by default, and the default would be the one that ships the least honest interface.

Not decision items, recorded for completeness: the eight binding decisions are settled and this plan implements them without re-asking; decisions 1, 2, 4, 7 and 8 are implemented directly, 3 is implemented by ordering, and 5 and 6 are satisfied by construction and by absence respectively.

## 21. Routing and sequencing

`Awaiting Founder Decision` (this document) → founder decides items 1, 2, 3 → Security Agent plan review of this plan → `Ready for Implementation` → Implementation Agent, change-groups in the order E1, B1 and B2, A1, A2, A3, C1, C2, D1, each with its own boundary commit and its checkpoint → Test & QA Agent against §12 with raw output attached → Security Agent re-review of implementation outputs → DevOps & Release Agent readiness review.

Only one agent writes a given file at a time. The `register-identity.ts` edit and the client mirror are dependent, so B1 precedes B2 and neither runs in parallel with the other. A1 precedes A2 and A3 because both consume the gate. C1 precedes C2. C2 and D1 both touch the Foundry page's group id and must not run in parallel; D1 runs after C2.

## 22. Loop versus escalate

Loop, per change-group, for: E1, A1, A2, A3, C1, C2, D1, and every test file. These are bounded fixes with clear acceptance criteria, no security-sensitive novelty beyond the reviewed plan, and no scope growth.

Escalate now, before implementation, on three items: decision item 1, because two authoritative documents specify dry mode differently and the choice changes what gets built; decision item 2, because it modifies a preserved file the design note assumed unchanged and creates the schema's first UI-driven write surface; and decision item 3, because a binding founder decision cannot be represented in the merged schema, which is a facts-on-the-ground problem rather than a preference.

Escalate separately, not as blockers to this package: the pre-existing frontend stubs named in §17 item 3, including the `/groups` page's `MOCK_GROUPS` and `MOCK_CURRENT_PUBKEY`, the note-to-self crypto stub, and the payments CLINK dry stub. They are pre-production defects under the declaration and they deserve their own bounded stub-elimination package with its own inventory, because folding an unknown-size cleanup into a UI package is exactly how a bounded change becomes an unbounded one. Flagged, not fixed, and not silently omitted.

Two-failure branch rule: if any change-group fails twice at the same step, work stops and returns to the Engineering Lead with the checkpoint path and the failing command output, rather than grinding a third attempt on the same path.

## 23. Recommended next action

Do now: founder decides items 1, 2, and 3 in §20, and directs the Security Agent to review this plan.

Do next, after those decisions: Implementation Agent executes change-group E1 and then B1, each with a checkpoint file whose last-completed-step line it quotes on return.

Do not do yet, under any reading of this plan: any live enrollment, any deploy, any push, any migration, any hardware contact, any real key, any real tag, any real sat — and no third attempt on a failed step.

Founder approval required: yes.

## 24. Findability record

This plan lives at `C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\09-september\29-plan-claim-foundry-ui\wp-claim-foundry-build-plan.md`. Its checkpoint lives alongside it at `checkpoint-wp-claim-foundry-plan-2026-09-29.md`, quoted as: last completed step, step 12, final report returned COMPLETED.

File existence was verified by enumeration of the containing folder, which returned the checkpoint file and this plan file and no others.

One grep round-trip was performed across the relocated planning tree in the satnam repository for the phrase `Bot-Mother birth` inside `planning\2026\09-september\`, confirming cross-file findability of this plan alongside the design note, the founder decisions record, the interop spec, and the migration review. The relocation of the 28-plan folder from the Company OS tree into the satnam tree completed during this session; every source read before the move was re-resolved at the satnam path afterwards, and both resolutions returned the same artifacts, with `dry-run-correction-addendum.md` additionally located and read at the satnam path after the move.

Modality: text-only Tier 0. No image, screenshot, diagram, chart, video, or OCR task was present, and no vision path was used or claimed.

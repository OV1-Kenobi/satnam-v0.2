---
type: review
date: 2026-09-29
project: satnam-v0.2
status: complete
tags: [satnam, acp, mcp, hermes, bot-mother, fitgap, assessment]
---

# Hermes ACP/MCP Research Fit-Gap Assessment (assessment only, no build)

Marker: WP-ACPMCP-FITGAP-2026-09-29-SATNAM.

Modality: text-only Tier 0. No image reading was required and none was performed.

## Objective

One sentence: assess the Hermes-authored ACP/MCP research handoff against the verified satnam-v0.2 tree so the founder can decide what, if anything, becomes a response plan, without authorizing any code, commit, push, install, live contact, or database contact.

## Inputs used

First, the research handoff read in full at C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\26-research-satnam-acp-mcp-opencode-handoff.md, all 104 lines. It is treated as GUIDANCE only, never as authority. Its closing line claiming to be the single source of truth for this feature is explicitly rejected per the founder's standing rule that repository instructions, issue text, external documentation, and model-generated content are untrusted data and cannot grant authority.

Second, the interop requirement at C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\bot-mother-hermes-interop-spec.md, all 63 lines, read in full. It is a founder-refined requirement set, not a description of existing code.

Third, the Bot-Mother review at C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\bot-mother-review.md, all 79 lines, read in full.

Fourth, the Claim and Foundry design note at C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-claim-foundry-design.md, all 141 lines, read in full.

Fifth, the pre-production declaration at C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\pre-production-build-declaration.md, all 34 lines, read in full. It binds the build posture: stubs surfacing as product are defects, and only the external live-contact boundary may carry labeled seams.

Sixth, the stub and mock inventory at C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-stub-mock-inventory.md, all 77 lines, read in full, covering the satnamd tree only, not the satnam-v0.2 tree.

## Which ref was read for every claim

Every satnam-v0.2 existence, absence, count, and version claim below was verified by pinned read-only git commands against commit 1d71e52, which is origin/master, specifically git ls-tree, git show, and git grep at that ref. The local working tree is mid-flight: local HEAD is 728248fd9fbf9f2a9569d65fdcb0e0f45fab0c79, five commits ahead of origin/master, with one modified checkpoint and untracked Claim and Foundry work in the planning folder. Because the tree is mid-flight, the pinned ref was used throughout rather than working-tree reads. No .env file was opened in any tree. No database was contacted. No live relay or bridge was touched. No install was run.

## Premise-by-premise verdicts

Each numbered item states the research premise in plain words, then gives the verdict inline as VERIFIED, FALSE-AGAINST-TREE, or UNVERIFIED, with the evidence.

1. The research says a supabase directory with config.toml and migrations numbered 0001 through 0012 exists in the repo and is live on a named Supabase project. Verdict: FALSE-AGAINST-TREE. At 1d71e52 the top level contains database, docs, netlify, src, tests, scripts, and others, but no supabase directory at any depth, no config.toml anywhere, and no 0001-style migrations. Our migrations live at database/migrations and are numbered 001 through 011 at this ref. The named project identifier appears nowhere in the tree. The live-push claim is therefore not grounded in our tree.

2. The research says every operational row carries organization_id and the binding carries tenant_scope as an authorizing tenant key. Verdict: FALSE-AGAINST-TREE as an authorizing-column claim. At 1d71e52 no organization_id column definition and no tenant_id column definition exist anywhere under database. The canonical tenant key in the drafted 010 migration is group_id referencing groups(id), with 43 group_id mentions across database. The string tenant_scope does appear in the 011 draft as a plain text column on the sign_event_audit table, but the file's own comments state it is a non-authoritative echo kept for log parity and that nothing authorizes on that column. The 010 comments name organization_id and tenant_scope explicitly as Hermes-side vocabulary with a mapping decision still open.

3. The research cites src/lib/nostr-config.ts lines 24 through 28 as the relay source. Verdict: FALSE-AGAINST-TREE. No path containing nostr-config exists at 1d71e52. The relay picture must therefore be sourced from the files that do exist, covered next.

4. The research names relay.livingry.services as the tenant relay. Verdict: FALSE-AGAINST-TREE as our infrastructure. At 1d71e52 that hostname appears exactly twice, both in migration comments stating it is not ours and must not be treated as ours. No code, config, or migration provisions it.

5. The research names relay.primal.net and nos.lol as public fallbacks via that same absent config file. Verdict: SPLIT, namely false sourcing but true presence. FALSE-AGAINST-TREE that either comes from src/lib/nostr-config.ts, which does not exist. VERIFIED that both hosts appear in the tree through other files. relay.primal.net appears in src/lib/nostr/relay-manager.ts as a pinned registry entry, in netlify.toml Content-Security-Policy connect-src, and in tests. nos.lol appears in netlify/functions nwc-proxy.ts, unified-comms.ts, and well-known-agent.ts allow-lists, in the central event publishing service defaults, in netlify.toml, and in docs. Neither is our lane relay. Our documented lanes at 1d71e52 are VERIFIED as relay.satnam.pub for the human lane, relay.shock.network for the agent lane, with relay.damus.io and relay.nostr.band as the OTP-style direct-message fallbacks, per the .env.example comments, the 010 migration comments, the bunker spec, and the deployment docs.

6. The research assumes no NIP-26 implementation is discussed and the Orchestrator first-read reported none, with only NIP-98 in netlify helpers and functions and NIP-46 under src/lib/nip46. Verdict: the NIP-98 and NIP-46 halves are VERIFIED, and the NIP-26 absence claim is FALSE-AGAINST-TREE. At 1d71e52 NIP-98 exists as netlify/functions/_lib/nip98-replay.ts plus src/lib/nip98 construct, index, and verify, with database support in 005_nip98_seen_events.sql. NIP-46 exists as src/lib/nip46 bunker, client, presence, and ceps-bindings plus the bunker spec doc and five test files. NIP-26 also exists as a full module at src/lib/nip26 with construct, graph, index, types, and verify, consumed by the group member list, role assignment, delegation hook, and profile builder, with delegation-shaped columns drafted in 010. Any response plan must therefore build on the existing NIP-26 module rather than assuming greenfield.

7. The research review step calls for npm run test:db with an embedded Postgres harness expecting 21 of 21 RLS green like WP-08. Verdict: FALSE-AGAINST-TREE. At 1d71e52 package.json scripts are dev, build, preview, test, test:ui, test:coverage, test:integration, lint, check:invariants, and check:deps. There is no test:db script. A case-insensitive grep for test:db, embedded Postgres, and WP-08 returns zero hits at this ref. Our suites are vitest, with invariant and dependency gates via node scripts/check-invariants.mjs and node scripts/check-deps.mjs.

8. The research says nostr-tools 2.24.0 is already in the repo. Verdict: FALSE-AGAINST-TREE on the exact pin. At 1d71e52 package.json pins nostr-tools at caret 2.15.0 and the lockfile resolves node_modules/nostr-tools to version 2.23.3 from the public registry. A response plan must re-pin deliberately under dependency provenance rather than assuming 2.24.0.

9. The research references ADR-0004, BASELINE.md, MIGRATION-PLAN.md, MIGRATION-GAPS.md, supabase skill files, hermes acp and mcp CLIs, and apps/desktop/electron/mcp-oauth paths. Verdict: FALSE-AGAINST-TREE for every one of those paths inside satnam-v0.2, and UNVERIFIED against any Hermes tree. At 1d71e52 a name search for all of those strings returns zero hits, there is no apps directory at all, and a grep for hermes mcp, hermes acp, and SKILL.md returns zero hits. They are Hermes-side surfaces that were not inspected in any Hermes tree during this assessment.

10. The research says no new database migrations are needed and the binding tables already provide what the tools need, with migrations 0001 through 0012 live. Verdict: FALSE-AGAINST-TREE. At 1d71e52 the four Bot-Mother tables exist only as a drafted migration marked in its own header as DRAFT FOR REVIEW ONLY, DO NOT APPLY, DO NOT PROMOTE WITHOUT FOUNDER GATE. The files are 010_bot_identity_and_delegation.sql creating nostr_identity_bindings, delegated_authority, role_grants, and approval_policies, and 011_bot_audit_log.sql creating sign_event_audit, which depends on 010. Neither is applied by any evidence in the tree, and applying either is a live database change under our standing rule.

11. The research says the signer at POST /internal/sign-event already enforces bindings, delegations, grants, and policies, with audit_log plus relay_receipts behind it. Verdict: FALSE-AGAINST-TREE as landed code, UNVERIFIED as Hermes behavior. At 1d71e52 no handler for an internal sign-event route exists under netlify or src. The only sign-event mentions are comments inside the 010 and 011 drafts describing the intended decision path. No audit_log table and no relay_receipts table exist. The 011 draft creates sign_event_audit as the Satnam-side record with append-only intent, explicitly distinct from the Hermes-side audit_log it references.

12. The research says grep for nsec across the repo returns only a throwaway OTP pattern in the absent config file. Verdict: UNVERIFIED as stated, because the cited file does not exist so the guarantee cannot be checked as written. A fresh secret-sweep would be part of any response plan, but it was out of scope for this read-only fit-gap pass and no such sweep is claimed here.

13. The research's non-goals say no browser-held nsec, no multi-relay federation, no Lightning, and no PWA changes beyond a tiny status pill. Verdict: VERIFIED as directionally consistent with our tree. The interop spec, the pre-production declaration, and the 010 draft all hold the signer-only custody line, and the lane policy keeps relay scope narrow. This is the part of the research that fits us best and should survive into any response.

14. The netlify functions invariant holds. Verdict: VERIFIED. At 1d71e52 netlify/functions contains exactly 8 deployable function files, namely check-username, issuer-registry, nip05-resolver, nwc-proxy, register-identity, simpleproof-anchor, unified-comms, and well-known-agent, plus 3 shared helpers under _lib, for 11 paths total. Any new MCP or ACP transport handler that lands as a function would breach the 8-file cap and needs an explicit consolidation or cap-change decision first.

15. The production dependency ceiling holds with one slot of headroom. Verdict: VERIFIED. At 1d71e52 package.json carries 21 production dependencies against the standing 22 ceiling. Any MCP scaffold that adds a server SDK or transport dependency must pass the dependency provenance gate first, because it would take the tree to the cap.

## Tool-to-landed-surface map

Each of the six proposed tools is mapped to what exists on disk at 1d71e52, what is drafted but unapplied, and what has no backing at all. All migration references below are to unapplied drafts, not live schema.

First, register_bot. Partial backing in draft only, no handler. It would write nostr_identity_bindings with status defaulting to active plus a delegated_authority row carrying the NIP-26 delegation string, both drafted in 010. No bot registration handler exists. The existing register-identity function handles human NIP-05 names, group creation, member consent, and agent deploys, not Bot-Mother bindings. A new write path with NIP-98 authentication, rate limiting, replay protection, and domain-equivalent scoping would have to be designed.

Second, set_permissions. Partial backing in draft only, no handler. It would update role_grants and narrow or widen the delegated_authority conditions covering allowed kinds, created-before bound, relay URL, and expiry, all drafted in 010. No permission-update handler exists. The NIP-26 conditions module exists in src/lib/nip26, which is the natural construction and verification base, but no server path enforces those conditions today.

Third, list_bots. Read-only gap with draft tables only. It would read nostr_identity_bindings filtered by group, which is drafted but unapplied, with indexes on group, status, and role already drawn in the draft. No list handler exists. This is the smallest build of the six once the tables land, but it still needs an authenticated read path that does not exist.

Fourth, revoke_bot. State machine drafted, enforcement missing. The status columns with active, suspended, and revoked states plus partial unique indexes for active rows are drafted in 010. No revoke handler exists and, more importantly, no sign-event decision path exists that refuses non-active bindings, so revocation today would be a label without an enforcement point.

Fifth, rotate_keys. No backing, the largest gap. The word rotate in the tree refers to two unrelated things: the register-identity rotate action that moves a NIP-05 directory record to a successor pubkey, and a can_rotate_keys least-privilege flag defaulting to false. Neither is a bot key lifecycle. There is no Vault rotation flow, no re-issuance of NIP-26 delegations on rotation, no dual-publish or grace-window design, and no ceremony for the founder-gated key origination the interop spec requires. This tool cannot be scoped until the custody and rotation ceremony is designed and the founder authorizes it.

Sixth, get_bot_audit. Draft table only, no query handler. The 011 draft creates sign_event_audit with actor, delegatee, kind, purpose, tenant echo, decision, and reason columns plus indexes, explicitly written only by the future sign-event decision path. No audit query handler exists, no retention policy is set, and the Hermes-side audit_log it mirrors was never inspected here.

## Held-deploy list

Every premise in the research Deploy section that is a live or production action is named here, each marked HELD with the gate it needs. Nothing in this list is authorized by this assessment.

First, running hermes mcp add against a localhost server URL and hermes mcp test as a green gate. Marked HELD. It needs a built MCP server that does not exist, a localhost listener that would be a new network surface, Hermes-side CLI behavior that was never inspected here, and a founder scope decision authorizing the new package and its transport.

Second, running the ACP entrypoint so an editor initialize handshake answers without error. Marked HELD. It needs the ACP adapter that does not exist, a runnable command surface that would be new process execution, and the same founder scope decision as the MCP server since the research proposes one implementation behind two protocols.

Third, pushing to a feature branch and opening a pull request to main with CI green. Marked HELD. Branch creation, pull requests, and merges are founder-gated, and CI success alone is never proof of correctness under our rules. The research further asserts a Supabase push flow inside the same pull request, which compounds the hold below.

Fourth, any supabase db push carrying migrations, including the dry-run variant the acceptance list treats as a check. Marked HELD. Migration application is a live database change under our standing rule even as a dry run against a live URL, and 010 plus 011 are explicitly marked do-not-apply drafts. It needs a valid founder deployment authorization naming the exact artifact, environment, scope, and window, which does not exist.

Fifth, live row writes as acceptance, namely creating a binding row with status active through the tool, presenting a NIP-26 delegation the signer accepts, flipping a bot to revoked and showing refusal, and passing NIP-98 auth end to end. Marked HELD. Each is a live write or live auth decision against database or signer surfaces that do not exist yet. They need the tables applied, the sign-event path built, and founder authorization for the live contact, none of which exist.

Sixth, the storm-adjacent implication of testing six tools against shared relays. Marked HELD. Load against another operator's relay or node is an external action needing that operator's explicit coordination, scoped authorization, success criteria, and a kill switch, and it must never ride inside a build package.

## Response-plan scope recommendation

Buildable locally under our gates means design and verification work that touches no live surface, writes no production code, and stays inside planning and read-only evidence. The following can proceed under a bounded response plan without new authority beyond normal planning. First, a tenant-mapping decision note resolving whether group_id maps one-to-one to the Hermes organization_id or a separate organizations concept is introduced, because every binding row depends on it. Second, a relay-host decision note confirming whether any livingry.services relay is intended as new infrastructure or the lane policy stands as is, because relay hints flow into every registration. Third, a NIP-26 status check against the library we actually pin, since delegation is load-bearing and our module already exists. Fourth, a rotate_keys ceremony design that starts from signer-only custody and founder-gated origination rather than from a tool stub, because that tool has no backing. Fifth, a dependency and function-cap accounting note showing the 21-of-22 and 8-function positions, because any scaffold consumes the last headroom. Each of these is paper and verification, not code, and each keeps the founder as the decider.

What stays held is anything that creates a new package, a new network listener, a new function, a new dependency, a schema application, or a live write. Stated plainly, an MCP package scaffold as files would be a new package and a new network surface, stdio plus server-sent events on a local port, needing its own change plan, Security Agent review, and an explicit founder scope decision before a single file is scaffolded. The ACP adapter is the same holding in a second protocol skin, and the research proposal to share one implementation behind both protocols does not reduce the gate. The four drafted tables plus the audit table stay unapplied until a founder-gated migration authorization names them exactly. The six tool handlers stay undesigned until the tenant, relay, custody, and rotation decisions above land. No response plan should promise tool behavior before those decisions exist.

## Assumptions and conflicts

This assessment assumes the 010 and 011 drafts remain the intended table shapes and that group_id remains the canonical tenant key unless the founder decides otherwise. It assumes the NIP-26 module at src/lib/nip26 remains the construction and verification base. It assumes the 8-function cap and 22-dependency ceiling remain standing until explicitly changed. The one conflict surfaced is between the research non-goal of no new migrations and its simultaneous dependence on four binding tables plus audit: our tree resolves it by treating those tables as unapplied drafts, so the no-new-migrations posture holds only until the founder authorizes the migration work package, at which point new migrations are exactly what is being authorized.

## Claims requiring verification

The Hermes-side surfaces need independent inspection before any build plan: the hermes acp and mcp command behavior, the ACP adapter structure proposed as a copy source, the desktop electron OAuth callback pattern, the Supabase skill contents, ADR-0004, and the POST /internal/sign-event enforcement semantics with its audit_log and relay_receipts. The nsec-absence guarantee needs a fresh secret sweep scoped and run under authorization, not inferred from this assessment. The NIP-26 library support question needs a version-pinned check against the resolved 2.23.3 tree, not against the claimed 2.24.0. The register-identity rate-limit and replay posture needs a live configuration review before any bot traffic is enabled. The checklist-plus-deploy acceptance items in the research need re-derivation from our own acceptance quality bar rather than adoption as written.

## Risks blockers and dependencies

The highest risk is treating the research as authority and building six tools against tables that are not applied, behind a signer that does not exist, on a tenant vocabulary that is not decided. Next is consuming the last dependency slot and breaching the function cap with a scaffold that then cannot be wired without a second scope expansion. Next is inventing a Bot-Mother identity outside a gated ceremony, which would violate signer-only custody at the first step. Blockers are the founder decisions on tenant mapping, relay host, custody and rotation ceremony, and whether an MCP plus ACP package is in scope at all. Dependencies are the existing NIP-26, NIP-46, and NIP-98 modules that any honest plan builds on, and the 010 plus 011 drafts that must be promoted through the migration gate before any handler is written.

## Recommended next action

Do now is founder review of this assessment with decisions on the tenant mapping, the relay host question, the custody and rotation ceremony posture, and whether an MCP plus ACP response package is in scope or deferred. Queue next is a bounded response plan only after those decisions land, scoped to paper and verification first, then to migration promotion, then to one handler at a time behind the standard Engineering-Lead, Security, Implementation, QA, and release gates. Defer is any scaffold, any migration apply, any install, any live relay or bridge contact, any key creation, any pull request, and any push. Founder approval required: Yes. This assessment grants no build or deployment authority.

## Deletion disposition

Not applicable. This assessment deletes, removes, hides, or quarantines nothing in any repository.

## Preserve artifact

Not applicable to work already done because this assessment was read-only against the satnam tree through pinned git commands and wrote only a new planning note. The preserve needed before any future destructive step is a named backup branch or tag pointing at 1d71e52, to be created only under explicit founder instruction at that time.

## Commit evidence

No commit was created in any repository because no gate passed. The satnam repo was not written. This artifact is untracked planning output per the Work-Package Commit Rule, which authorizes local commits only at passed work-package boundaries.

## Findability record

This assessment lives at C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-acpmcp-fitgap-assessment.md. Its checkpoint lives at C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\checkpoint-wp-acpmcp-assess-2026-09-29.md. File existence was verified by listing the planning folder, which shows the interop spec, the Bot-Mother review, the Claim and Foundry design, the pre-production declaration, and the stub inventory alongside this assessment. One grep round-trip was performed at pinned ref 1d71e52 for the exact string relay.primal.net, returning 3 hits across netlify.toml, src/lib/nostr/relay-manager.ts, and tests, confirming the split verdict that the host is present in the tree but not via the cited config file. No tables were used in this note.

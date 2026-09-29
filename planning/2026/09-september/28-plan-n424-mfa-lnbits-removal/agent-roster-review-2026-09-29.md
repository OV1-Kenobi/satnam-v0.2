---
type: review
date: 2026-09-29
project: satnam-v0.2
status: active
tags: [satnam, bot-mother, agent-roster, review, planned, deployed]
---

# Full Agent Roster Review — what is planned and what is deployed

## Purpose and scope

The founder directed a full agent roster review of what is planned and what is deployed, woven together with the Bot-Mother clarifications and the agentic guidance of 2026-09-29. This review covers every agent layer that exists or is planned across the Satnam program, states its verified status at this date, and names what each layer still needs. Status claims are drawn from this session's own commits, verdicts, and on-disk checks; nothing here is inferred from a plan document alone.

## Layer one. The Company OS coordination roster — deployed and active

Fifteen agent role files exist in the Company OS repo and its runtime mirror, and they are the roles that performed the work recorded in this session. The Orchestrator coordinates, sequences, and routes. Engineering-Lead produced every change plan and both migrations' convention analysis. Implementation-Agent executed every change group and took every boundary commit. Test-QA-Agent independently verified every package with its own runs. Security-Agent reviewed every plan and every implementation output. Repository-Steward authored the migration drafts and the adoption inventory. Devops-Release-Agent produced the deployment-readiness verdict and has not yet executed any deployment. Prompt-Engineer, Teacher-Agent, Chief-Of-Staff, Research-Synthesizer, Operations-Controller, Editorial-Planner, and Video-Transcriber exist and were not engaged for this program.

The status here is deployed and working, evidenced by fifteen local commits, seven work packages, three blocker repairs, and matched QA and Security verdicts on each. The one structural note is that the roster has never been exercised under push or deploy conditions because those gates remain founder-held, so release-path roles are trained by plans and reviews rather than by live runs.

## Layer two. The satnamd service — deployed as local commits, not released

Fourteen commits sit on main in C:\Users\ov1kn\satnamd with a clean tree and no push. The service now contains fail-closed boot, fail-closed payment, real AES-CMAC, the Vault and custody module, the issuer endpoints for init, provision, scan, wipe, and backup behind a default-off flag, the birth endpoint behind a default-off flag with NIP-98 header authentication, the convergence mirror through the preserved register-identity chain, consumer dry guards with production separation, and deployment artifacts as files only. The test suite runs two hundred forty-six passing with one pre-existing platform skip, and type-check is clean.

What this layer still needs. The F-SEC-04 secrets ceremony, which is the standing deployment blocker and is founder-only. The reconcile and first push to the satnamd remote, which holds one GitHub scaffolding commit against our fourteen and awaits your direction. The CLINK kit acceptance decision before any live rail replaces the current fail-closed refusal. Hardware authorization before any activation can succeed, since activation now honestly refuses without it.

## Layer three. Bot-Mother and the agent families — semantics settled, birth dry-deployed, live pending

Bot-Mother is the agent side of a mirrored structure. The clarification of 2026-09-29 established that a birthed bot is an adult that can act on its own and can birth offspring, that every bot family is stewarded by a human, and the clarification of 2026-09-29b then established that this vocabulary is not agent-only: human groups and agent families mirror each other in the same four roles, with the Family Foundry owning the human side, meaning name claiming, business and family identity, and reputation management, while Bot-Mother owns the agent side. Not all stewards, adults, or offspring are agents.

Deployed for this layer: the birth endpoint exists in dry form, writes nothing when dry, produces dry-labeled values, enforces a per-mother rate limit, requires NIP-98 authentication, rejects replays, sanitizes labels, and holds custody in the Vault. The delegated-authority data layer is drafted as migrations 010 and 011, covering identity bindings with role and lineage, scoped delegations, role grants, approval policies, and a sign-event audit table, all mapped to our group identifier as the tenant key and to our own relays. Nothing there is promoted or applied.

Planned and not yet built: the Claim and Foundry interface package, whose plan dispatch was interrupted and remains queued, and which is where bot registration, the binding flow, and the Foundry name claiming will surface in the UI. The live enrollment path, which remains deliberately out of scope pending the kit decision and its own authorization. The reputation management surface the Family Foundry will own, which is designed nowhere yet and is named here so it does not get lost.

## Layer four. The Hermes side — external, unverified, guidance only

The Hermes-side surfaces named in the founder's relayed message, namely the identity bindings, delegated authority, role grants, and approval policies per its own decision record, plus the internal sign-event endpoint and its audit log, are not present in any tree this session inspected, and nothing from that message has been verified. The founder has since stated plainly that the Hermes artifact is not canonical and exists as informational guidance on what to weave into existing systems. This review therefore records Hermes as an external counterparty whose interfaces we must satisfy on our side of the wire, with everything on its side marked requires verification and nothing adopted by default. The specific fabricated identity it supplied is not to be used.

## Layer five. The agentic discovery and factory guidance — captured, mapped, not adopted

The discovery surfaces, the headless factory extensions, the adaptive proof-of-work, and the flagging design were captured in the guidance record of the same date with an explicit non-canonical status, a mapping against what we already have, and a safety read. The short form is that the birth endpoint, NIP-98, the per-mother limiter, the dry and live separation, and the relay lane policy already exist; the discovery surfaces, the status and public rate-limit endpoints, the global rate tiers, the adaptive difficulty, and the whole flagging and review-queue design do not exist; and the anonymous proof-of-work birth path needs its own founder decision because it conflicts with the accountable-identity posture.

## What is blocking, in priority order

First, the F-SEC-04 ceremony, because nothing deploys without it. Second, the satnamd remote reconcile direction, because the only backup of fourteen commits is one machine. Third, the migration 010 and 011 decisions and promotion, because the delegated-authority layer is drafted but not real until it is applied under its gates. Fourth, the Claim and Foundry build plan, because the interface is where the whole mirrored structure becomes visible to people. Fifth, the CLINK kit acceptance, because the live rail waits on it. Sixth, hardware authorization, because activation refuses honestly until then. Seventh, the agentic discovery package, which is additive, draftable now, and should not be published until the live path it advertises actually exists.

## Recommended sequence

Run the Claim and Foundry build plan next, since it is the human-visible half of the mirror and its inputs are now fully decided: eight founder decisions recorded, the role semantics settled, and the delegated-authority layer drafted behind it. In parallel, promote nothing and publish nothing. Then draft the agentic discovery files as placeholders under the normal gates, with the claims discipline applied to every public string. Then take the migration decisions and promotion as one gate. Deferring everything else until the ceremony and the reconcile are done keeps the deploy surface honest.

## Citation and provenance

Compiled by the Orchestrator on 2026-09-29 from this session's verified records: the build chain commits in C:\Users\ov1kn\satnamd, the QA and Security verdicts in this plan folder, the stub and mock inventory, the interop spec, the two founder clarification records, and the agentic guidance record. Related records: bot-mother-hermes-interop-spec.md, agentic-search-factory-guidance-2026-09-29.md, claim-foundry-founder-decisions-2026-09-29.md, wp-mig-drafts/wp-mig-review.md.
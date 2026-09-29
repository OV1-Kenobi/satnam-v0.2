---
type: plan
date: 2026-09-28
project: satnam-v0.2
status: in-progress
tags: [satnam, n424, clink, lnbits, phoenixd, nip05, lnaddress, plan]
---

# Orchestration Brief — N424 MFA + LNbits-removal implementation plan (founder decisions 1A/2A/3/4/5)

## Objective

Draft a precise, sequenced implementation plan that delivers the N424 physical MFA tag workflow per the satnam PRD without any LNbits dependency, preserves the historical manual-account-creation automation the founder does not want rebuilt, aligns with prior decisions and work replacing the PhoenixD LN node and LNbits use for LNaddresses and NIP-05s, lays the groundwork to delete the last NFC programming that keeps LNbits alive, and settles which CLINK kit version (if any) is trusted for the primary CLINK plus Shockwallet plus Lightning Pub money rails. Review-only planning in this phase. No code changes, no commits, no pushes, no installs, no live contact.

Founder decisions recorded 2026-09-28: 1A push blocked, keep all seven commits local. 2A revert whitespace, re-apply only the forty-two real files in small logical commits with a named backup of HEAD ad39d7a created first. 3 NFC scope confirmed as the new N424 pathway per PRD-N424-MFA-Mobile-Signing.md plus IMPLEMENTATION-PLAN-Agent-Roster.md plus the four persona explainers, old NFC work deprecated only once the new pathway proves out, historical account-creation automation preserved. 4 LNbits enforced off now, deleted later after the NFC workflow demo proves provision plus scan plus tap-plus-PIN signing plus backup restore plus threshold without LNbits. 5 CLINK kit version to be assessed by engineering plus security, prior work distrusted by default.

## Canonical sources (read fully, in this order)

- Satnam PRD at C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\09-september\27-prd-n424-mfa\PRD-N424-MFA-Mobile-Signing.md (LNbits-free deterministic provisioning plus FROSTR multisig, DB schemas, satnamd endpoints, frontend walkthroughs, acceptance criteria).
- Satnam agent-roster plan at C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\09-september\27-prd-n424-mfa\IMPLEMENTATION-PLAN-Agent-Roster.md (DB to backend to frontend to FROSTR to terminal order, gates tsc zero plus deps plus invariants plus manual tap).
- Four persona explainers at C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\09-september\27-prd-n424-mfa\Explainer-Videos-4-Personas\01-Alice-Solo-Sovereign-Script-Storyboard.md and 02-Bob-Family-Guardian-Script-Storyboard.md and 03-Carol-Group-Steward-Script-Storyboard.md and 04-Dan-Counter-Terminal-Script-Storyboard.md plus prompts at Explainer-Videos-4-Personas\00-Prompts-Graphics-and-Video.md.
- Prior audit packet at C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\27-review-satnam-v02-hermes-audit\founder-review-satnam-v02-hermes-audit.md plus WP1 through WP4 in that folder (barrel gut, scheduler reachability, synthetic money without guards, caret dependency without lockfile, whitespace split).
- Satnam working tree read-only at C:\Users\ov1kn\Documents\satnam-v0.2 for account-automation surfaces (netlify functions register-identity, check-username, nip05-resolver, issuer-registry, well-known-agent, unified-comms), LNaddress and NIP-05 paths, PhoenixD references, LNbits client plus scheduler plus cascade plus atomic-swap rails, NFC programming surfaces (ntag424, pin-gate, proof-of-life, webNfc, bridgelet reference copies).

## Work packages (review and planning only)

### WP5 — Historical account-automation plus PhoenixD plus LNaddress/NIP-05 plus NFC-programming inventory (Engineering-Lead)
Objective: inventory what exists so the new plan reuses rather than rebuilds, and name the exact deletion scope for the last LNbits-keeping NFC programming.
Inputs: satnam tree read-only, prior audit packet, PRD plus roster plan above.
Artifact: C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp5-history-inventory.md
Acceptance: per-surface table-equivalent in prose lists covering manual account-creation automation (files, entry points, preserved versus deprecated), PhoenixD replacement decisions and work found with evidence, LNbits LNaddress and NIP-05 replacement decisions and work found with evidence, NFC programming surfaces keeping LNbits alive with file and line evidence, reuse-versus-rebuild disposition per item, open gaps blocking the N424 plan.
Out of scope: code changes, migrations, endpoint builds, pushes.

### WP6 — CLINK kit version trust assessment (Security-Agent leading, engineering input)
Objective: answer which CLINK kit version (if any) should be used and trusted for the primary rails, given founder distrust of prior work.
Inputs: package.json plus lockfile state in satnam tree, src/lib/clink/* stubs, registry metadata only via explicitly authorized read-only fetch if granted, otherwise static reasoning with a cannot-verify section, Shockwallet and Lightning Pub rails as named by the founder.
Artifact: C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp6-clink-trust-assessment.md
Acceptance: version-by-version provenance (maintainers, tarball, install scripts, known vulnerabilities, capability manifest completeness), recommended exact pin or remove-until-proven verdict with conditions, Shockwallet and Lightning Pub integration points and trust boundaries, manual founder verification steps for anything not verifiable in sandbox.
Out of scope: installs, live relay contact, credential handling, pushes.

### WP7 — Sequenced implementation plan synthesis (Orchestrator assembles after WP5 plus WP6)
Objective: produce the precise path from DB migrations through backend verify through frontend alignment through FROSTR binding through terminal documentation, incorporating the whitespace split (2A), NFC deprecation timing (3), LNbits off-now delete-later (4), and the CLINK verdict (5).
Artifact: C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\28-implementation-plan-n424-mfa-lnbits-removal.md
Acceptance: ordered work packages with owners, entry and exit gates, exact file allow-lists, rollback per package, verification evidence per package, decision points where the founder must approve before proceeding.
Out of scope: execution; plan approval stays founder-gated.

## Dependencies and sequence

WP5 and WP6 run in parallel (different lenses, same read-only sources). WP7 synthesis is blocked until both land. The whitespace split (2A) is a prerequisite to any push but not to planning. The LNbits deletion executes only after the NFC workflow demo proves the five acceptance beats without LNbits. The NFC old-surface deprecation executes only after the new provision plus scan plus backup plus threshold path verifies. The CLINK kit enters the plan only at the exact pinned version the WP6 verdict accepts, otherwise the plan carries remove-until-proven.

## Systems of record

This Company OS planning folder is the planning system of record. The satnam repo stays read-only in this phase. The satnam PRD plus roster plan remain the product authority; this plan aligns to them, never rewrites them silently. Conflicts between prior PhoenixD or LNbits decisions and the new LNbits-free direction are surfaced as founder decisions, never merged by invention.

## Risks

Backgrounded Hermes work mixed logic with reformat and left claims exceeding evidence, so every reused surface needs on-disk re-verification. The scheduler LNbits rail stays reachable until enforced off. The issuer reference stub must never be mistaken for live issuance. Synthetic money without consumer guards must never render as spendable. The caret money dependency must not activate before pin plus lockfile plus scan plus approval. The account-automation history must be inventoried before any rebuild is proposed.

## Do now / Queue next / Defer / Founder decision

Do now: WP5 plus WP6 assessments in this folder, read-only. Queue next: WP7 synthesis, then founder plan approval, then the whitespace split under explicit instruction with a named backup first, then the targeted fix loop, then the N424 build in DB to backend to frontend to FROSTR to terminal order. Defer: any code change, migration apply, install, live relay or bridge contact, issuer-key creation, NFC ceremony, LNbits deletion execution, push, deploy, history rewrite. Founder decision needed: plan approval, whitespace-split authorization with backup name, CLINK version acceptance, LNbits deletion execution, live-contact and pen-test scope.

## Handoff checklist per WP

Checkpoint file created first with session id, plan id, ordered steps, childPids empty, last-completed-step updated after every step. Canonical plan file at the absolute path above read fully. Artifact at the named absolute path, no satnam-repo writes. Return states COMPLETED with evidence or INCOMPLETE-AT-STEP-N with checkpoint path. Findability by file-existence plus one grep round-trip recorded in the artifact footer. Deletion disposition not applicable (state so). Preserve artifact not applicable (state so). Commit evidence states no commit because the gate did not pass. Modality text-only Tier zero. Founder approval required yes.

## Founder approval required

Yes. Plan approval, split authorization, CLINK acceptance, LNbits deletion execution, and any live contact remain founder-gated. This brief grants no build or deployment authority.

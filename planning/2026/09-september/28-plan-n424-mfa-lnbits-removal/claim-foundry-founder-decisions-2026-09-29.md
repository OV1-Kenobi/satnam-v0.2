---
type: decision-record
date: 2026-09-29
project: satnam-v0.2
status: active
tags: [satnam, bot-mother, claim-your-name, family-foundry, founder-decisions, design-gate]
---

# Bot-Mother, Claim Your Name, and Family Foundry — founder decisions on the eight design questions

## Purpose

The design note at C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-claim-foundry-design.md closed with eight open questions. The founder answered all eight on 2026-09-29. This record fixes those decisions so the Claim and Foundry build package can be scoped without re-asking, and so the persona explainers and walkthrough copy stay aligned to one authority.

## Decisions as given

1. Entry presentation. Option B. The manual path leads the Claim Your Name flow; the Bot-Mother card sits behind an advanced link until its first live demo passes. Rationale: the birth live-enroll path is still pending, so an upfront card would advertise a path that cannot complete end to end.

2. Solo path and multi-sig. Option A, with an explicit amendment. Solo personal names skip the group and helper steps automatically, AND a solo user is offered the option to set up single-user multi-signature capability if they want it. The amendment is a deliberate opt-in, not a default: the fast path stays fast, and the hardened single-user two-of-two pattern from the product requirements (share A on device, share B tag-gated) is offered as a choice for people who want it.

3. Name-claim position. Option A. Name-claim stays last when groups and helpers are involved. Rationale: name-first would spend directory writes and rate limit on names whose group may never complete.

4. Same name across domains. Option B. Blocked until the resolver becomes domain-scoped. No per-check domain picker yet. Rationale: indistinguishable names across my, our, and agent create support burden and identity ambiguity before the server can tell them apart.

5. Wrapping PIN custody. Option A. Vault-only, with delegated tap permissions, and no display, export, or print affordance anywhere. A printable PIN would defeat device-bound multi-factor; delegated tap permissions already cover the steward need.

6. Revoke semantics. Option A. Ordered fail-safe: wipe, then new version, then re-share, with the old tag enforceable until the new version confirms. Immediate local revocation was rejected because it would tell a person they are safe while the old tag still verifies server-side.

7. Live-mode consent. Option A. Per-step confirmation checkbox required for live writes, with the mode pill and button verb agreement rule. Session-level consent alone was rejected because money and identity writes deserve per-action consent and session consent drifts across a long flow.

8. Threshold ceremony disclosure. Option A. Counts only during the ceremony, no participant identities. Rationale: ceremony screens leak social graphs; the signed record preserves identities afterward.

## Consequences for the build

The Claim and Foundry interface package is now unblocked for scoping. Item 2 adds one design element to the solo path: a single-user multi-signature opt-in surfaced as a choice, wired to the existing FROSTR bindings and tag-binding rules rather than a new mechanism. Item 1 keeps the Bot-Mother card behind an advanced link, which also means the advanced-link state must be honest about the pending live-enroll path. Item 4 removes the domain picker from the current scope and adds a dependency on the resolver becoming domain-scoped before same-name-across-domains can be offered. Items 5, 6, 7, and 8 confirm the fail-safe and vault-only postures already specified in the design note, so no design change is required for them.

## Status and provenance

Founder-directed decisions given in the current task on 2026-09-29. Recorded by the Orchestrator. This record is the authority for the Claim and Foundry build package; the design note remains the interface specification. No code, commit, push, or live contact resulted from recording these decisions.

## Citation

Design note: planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-claim-foundry-design.md. Product authority: planning\2026\09-september\27-prd-n424-mfa\PRD-N424-MFA-Mobile-Signing.md at pinned commit ad39d7a. Owner: Michael Ovsen. Status: active.
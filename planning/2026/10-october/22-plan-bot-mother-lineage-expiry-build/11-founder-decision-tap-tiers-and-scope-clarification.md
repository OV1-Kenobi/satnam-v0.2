---
type: plan
date: 2026-10-21
project: satnam-v0.2
status: active
tags: [founder-decision, tap-tiers, mandate, autonomy, high-consequence, satnam-v0.2]
plan_id: 22-plan-bot-mother-lineage-expiry-build
---

# Founder Decision — Tap Tiers and Scope Clarification

Records the founder's answer to the autonomy question, and the honest reading of one confirmation that was not explicitly given. Amends the final design's scope. Where this file and `09-design-final-engineering-lead.md` disagree, this file governs.

---

## Part 1 — Decision: Option B with C layered on

The tap requirement is **tiered by consequence**, and the subject rule sits underneath it.

**Tier 2 — high consequence, tap and PIN required.** Anything that moves money, changes authority, or writes to the spawn log. Human privilege present, card tapped, PIN entered, SUN verified, counter advancing. The card is the gate because a human must physically witness the act.

**Tier 1 — routine, unattended within mandate.** Signing inside a pre-authorised mandate with a bounded kind set and bounded value, enforced server-side by the daemon rather than by the card. No tap. This is what lets a branch act without a human in every loop.

**The subject rule layered on top.** Branches — durable adults — sign unattended within their mandate and hold a card for the high-consequence acts. Leaves — ephemeral offspring — never hold a card at all. A leaf's authority is the branch's mandate, delegated for one task, and a leaf that needed a physical tap would not be a worker.

---

## Part 2 — What this changes in the final design

Very little, and the change is a narrowing rather than a rebuild.

The design's C-6 assumed a single tier and stated that one tap and one PIN are required **per signed event**, and therefore that no unattended signing is possible. Under this decision that statement is true only of Tier 2. The acceptance criteria and the C-6 description must be read as scoped to high-consequence signing, with Tier 1 explicitly out of this change-group.

Tier 1 is not lost. It is the daemon-side value-plane enforcement already deferred as its own change-group, and it needs the mandate to carry the kind set and the bound, plus the daemon to hold a credential. Nothing about this decision adds work to the current change-group; it removes a claim from it.

One consequence should be stated plainly because it is easy to miss: **with leaves never holding a card, the card cannot be what protects a leaf.** A leaf is protected by the scope of the mandate it inherits and by the fact that its authority dies with its expiry. The card protects the branch's high-consequence acts. Those are different mechanisms guarding different subjects, and neither substitutes for the other.

---

## Part 3 — The confirmation that was not explicitly given

The second confirmation I asked for was whether the D-1 commitment signs seven facts rather than the four named in the decision. The answer given was "proceed", which does not address it directly.

**I am reading "proceed" as accepting the seven-fact commitment**, on the ground that it is a strengthening of D-1 rather than a departure from it — the three added facts are the delegation facts that determine what may be signed, and a signature covering who and how long but not what is incomplete. This reading is reversible: if it was not intended, say so and the commitment narrows to four facts with a corresponding loss of coverage.

It is recorded here rather than absorbed silently, because the difference between "the founder decided" and "the orchestrator inferred" is exactly the distinction this programme has been careful about throughout.

---

## Part 4 — Agreed sequence for what comes after

The founder's instruction: once these changes have all passed, triage the PIN-verifier and dead-token findings, then resolve the seven pre-existing defects.

That gives a clean three-stage order, and it matters that they are separate.

**Stage one — finish this change-group.** Security re-check, then Implementation, then the post-implementation security review, then QA and DevOps, then Steward close-out. Nothing from the next two stages enters this one.

**Stage two — triage the two serious findings.** The PIN verifier reportedly byte-identical to the vault wrapping key, and the PIN-bound token with no consumer. Triage means establishing whether each is true, what the exposure is, and whether it blocks the live test. It does not mean fixing them.

**Stage three — resolve the seven.** They get their own gated pass with their own security review, after the triage has sized them.

Keeping them apart is deliberate. The current change-group is already carrying six changes and a credential envelope; folding seven pre-existing defects into it would make the post-implementation review unable to tell which defect came from where.

---

## Part 5 — What this does not change

Migration `015` remains blocked on `010`'s banner, which only the founder can lift. The value plane remains the daemon's responsibility and remains deferred. The card remains not load-bearing for signing until a FROST share gated by the card lands, and the design names `seam_share_commitment` as where that attaches.

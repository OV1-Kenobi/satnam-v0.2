---
type: review
date: 2026-10-21
project: satnam-v0.2
status: awaiting-founder-review
tags: [status, pre-existing-findings, per-event-tap, dual-use, satnam-v0.2]
plan_id: 22-plan-bot-mother-lineage-expiry-build
---

# Status After G1c, Two Confirmations, and Pre-existing Findings

---

## Part 1 — Where the chain stands

Five gates have run: G1 design, G2 security design review, G1b revision against the device-custody architecture, G2b security re-review, G1c final design. The final design is 1,471 lines at `09-design-final-engineering-lead.md`.

G1c closes G2b's K1–K11 and its three High findings, implements D-1 to D-4, and designs C-6. Specifically:

**D-1** introduced a new assurance rung, `issuer-bound`, sitting between `self` and `delegated`. `delegated` now requires it by construction, so the rung ladder cannot be climbed on weaker evidence than the rung below. It adds an `issuer_pubkey` member, a nine-member server-constructed commitment, a two-phase write, and one new action `bot_authorize` on the existing function.

**The three High findings are closed, and one was closed by deletion.** The `anchored` rung no longer exists at all rather than being reordered, so it cannot be awarded. `prev_hash` is back inside the published digest formula. `suspended` has left the terminal vocabulary, so a suspend-and-reinstate no longer writes a permanent false death.

**D-2** adds the partial unique index and three marker columns, plus a single `SECURITY INVOKER` SQL function — the designer's reason is sound: a unique index and a two-statement client write cannot both be correct.

**D-3** labels the window as not-a-money-control, clamps `not_after` to both death dates, and confines grace to renewals with `G = 0` for a first trust edge.

**D-4** adds `ots` to both hardcoded lists, verified at the lines cited.

**C-6** designs the dual-use gate with one property worth highlighting: the token payload is built by the gate from the event it is about to authorise, and the gate never accepts a caller-supplied event hash. That closes the obvious forgery route. It uses a strict SUN parser, a mandatory counter store, a `CardAuthorizationVerifier` seam, and nineteen typed reasons, with the card arm placed after every cheap deterministic refusal and before the single return.

---

## Part 2 — Two confirmations G1c needs from you

**Confirmation 1 — the commitment signs seven facts, not four.** D-1 named group, role, binding identity and binding expiry. The design signs seven, adding the delegation facts that determine *what may be signed*, on the reasoning that a signature which covers who and how long but not what is incomplete. That is a defensible extension and it is the right call, but it is an extension of your decision rather than an implementation of it, which is why the designer flagged it instead of absorbing it.

**Confirmation 2 — one tap and one PIN per signed event, and therefore no unattended signing.** This is the one that matters beyond this change-group, and it is in Part 3.

---

## Part 3 — The decision that shapes Bot-Mother's autonomy

If every signed event requires a card tap and a PIN, then a leaf cannot sign anything without a human present. That is coherent for a treasury branch authorising a payment. It is incoherent for the ephemeral leaves your whole tree model is built on, because a leaf that must wait for a tap is not an autonomous worker — it is a form.

There are three ways out and they are a genuine architectural fork.

**Option A — every signature needs a tap.** Maximum assurance, minimum autonomy. Bot-Mother births leave nothing that acts alone; a human is in every signing loop.

**Option B — tiered by consequence.** Unattended signing is permitted inside a pre-authorised mandate with a bounded kind set and a bounded value, enforced server-side by the daemon rather than by the card. High-consequence acts — anything moving money, anything changing authority, anything touching the spawn log — require a tap and PIN. The card gates the exceptional; the mandate gates the routine.

**Option C — tiered by subject.** Branches (durable adults) sign unattended within mandate. Leaves (ephemeral offspring) inherit the branch's mandate and never hold a card at all.

**Recommendation: B with C layered on.** The mandate is the mechanism you already own and it is the only thing that can authorise volume; the card is the mechanism for the acts a human must physically witness. Treating the card as the gate for all signing will not survive contact with a leaf that needs to publish forty events to do its job. Option A is safe and unusable. Option C alone leaves the treasury case unguarded.

This decision is not required to close G1c, but it determines whether C-6 as designed is the final shape or the first tier of a two-tier gate. Better to settle it now than to build the single-tier version and re-open it.

---

## Part 4 — Pre-existing defects found incidentally, which are not part of this build

The design pass read the NFC and PIN modules in full because C-6 depends on them. It reported thirteen factual corrections, and seven of them are pre-existing security defects in shipped code rather than anything this change-group introduced. I have not independently verified them; they are reported by the design agent from a full read, and they need their own triage.

`verifyOperationSignature` verifies a key embedded in the signature itself. If that is accurate, the function authenticates nothing, because the signature carries its own verification key.

The stored PIN verifier is byte-identical to the vault wrapping key. If that is accurate, then anything that can read the PIN verifier has the material to unwrap the vault, which collapses the two-factor separation the whole design depends on.

The PIN-bound operation token has no consumer anywhere in the tree. The function exists, is tested, and is never called in production — which means the PIN has been gating nothing on the signing path.

The payment PIN is bcrypt and global, with no binding to the payment payload. A PIN that is not bound to the transaction authorises "some payment" rather than "this payment".

The client SUN counter check is skipped in practice.

Lockout is bypassable by reload, and the token path is an unaccounted oracle — meaning the unlock attempt can be retried without limit and without record.

The two SUN decoders disagree on the counter byte order, which means at most one of them is correct and the other silently accepts or rejects the wrong counter.

The second and third are the ones I would triage first. A PIN verifier equal to the vault wrapping key is a custody defect, and a PIN gate with no consumer means the control you believe is protecting the payment path may not be engaged at all. Neither is a finding against this change-group, and both are more serious than anything in it.

---

## Part 5 — Recommended sequence from here

**Do now:** give the two confirmations, and take the tap-tier decision in Part 3.

**Then:** one security re-check of G1c against K1–K11, then Implementation opens. That is the gate the chain has been travelling toward, and it is one dispatch away.

**Separately, and not in this change-group:** triage the seven pre-existing findings. I would not fold them into a change-group that is already carrying six changes and a credential envelope. They deserve their own small, gated pass with their own security review, and the PIN-verifier and dead-token findings should be looked at before the live test rather than after.

**Still blocked:** migration `015` depends on `010`, which carries the `DO NOT APPLY` banner. Only you can lift it. Nothing in five gates has proposed lifting it, and the existing test suite asserts the banner stays.

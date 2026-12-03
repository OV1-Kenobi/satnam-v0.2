---
type: review
date: 2026-10-21
project: satnam-v0.2
status: awaiting-founder-review
tags: [founder-decision, credential-envelope, assurance, revocation, ots, satnam-v0.2]
plan_id: 22-plan-bot-mother-lineage-expiry-build
---

# Founder Decision Surface — after G2b

The chain ran G1 (design), G2 (security design review), G1b (revision against your device-custody architecture) and G2b (security re-review of the revision). G2b returned APPROVE-WITH-CONDITIONS with eighteen findings, three High. This is the second decision surface and it is shorter than the first because most of the first round closed.

Nine of the twelve original security conditions are closed, two partially and one by deletion. That is real progress and it is worth saying before the problems.

---

## Decision 1 (revised) — How does the credential get an issuer signature?

This replaces the question I asked you last time, because G2b found a fourth path that none of us had considered and it is better than the three I offered.

The problem, stated plainly: a prior security review refused to store client-supplied NIP-26 delegation tokens, on the ground that an unvalidated token sitting in a column a signer might read is a stored, unverified authority claim. That refusal is still in force, and it is why `delegation_token` is null on every write path in the repository. So the credential's cryptographic arm is empty by construction. G2b recommends building at the lowest rung and not reversing the refusal, because device custody multiplies the readers of that token — the mint reads it, the column stores it, the device copies it, and third parties who trust neither Satnam nor a relay believe it.

But G2b also found that the reason the issuer cannot sign without a NIP-26 token is a **design coupling, not a cryptographic requirement**.

**Option A — build at `self` assurance.** The credential is self-asserted. Honest, small, and weak: it proves the holder assembled the document, not that anyone authorised it.

**Option B — design only, defer the credential's implementation.** C-1, C-3 and C-4 ship now; the envelope waits.

**Option C — reverse the prior refusal and store NIP-26 tokens.** This is the only route the revision itself considered for a stronger rung, and it trades a deliberate security decision for convenience.

**Option D — add an `issuer_pubkey` and have the delegator sign a server-constructed commitment.** The server already knows the delegator's pubkey from the NIP-98 authentication on the birth request. It constructs the commitment — group, role, binding identity, binding expiry, the facts NIP-26 cannot express — and the delegator signs those bytes rather than choosing a conditions string. That reaches a rung stronger than `self`, without accepting client-chosen conditions, and therefore **without reversing the refusal.**

**Recommendation: Option D.** It was not on my list and it is better than my list. It preserves the prior security decision rather than overriding it, it uses information the server already has, and it gives the credential an issuer signature over exactly the facts that matter. Option A is the fallback if you want to ship this week. Option C I would not do. Option B is honest but leaves the envelope empty for the live test.

---

## Decision 2 — What happens when a subject holds more than one credential?

The revision handles supersession directionally but not structurally. Two gaps matter.

Without a partial unique index, a careless insert can leave two live credentials for one subject, and the ambiguity returns on the next write. And without a marker distinguishing a routine replacement from a compromise response, an auditor cannot tell "this credential was rotated on schedule" from "this credential was replaced because the device was stolen".

**Option A — partial unique index only.** One live credential per subject, enforced by the database.

**Option B — index plus a supersession marker.** The same index, plus a recorded reason on the superseded credential so a compromise replacement is distinguishable from a rotation.

**Recommendation: Option B.** The marker costs one column and a constraint, and it is the difference between an audit trail that can answer "was this a theft" and one that cannot. Both belong in migration `015`.

---

## Decision 3 — The two policy constants

`W = 24 h` is the window within which a status fact is accepted without a freshness check. `G = 7 d` is a grace period for social attestations.

G2b's assessment is more precise than the revision's. `W = 24 h` is defensible, but it is **not a money-plane control at all** — the money bound is the daemon's twenty-minute capability, which is not designed in this change-group. So `W` governs identity status, not spending, and the design should stop implying otherwise.

`G = 7 d` G2b would not apply to a **first** trust edge. A credential that has been dead for a week should not be able to create a new relationship. The revision's justification depends on a withdrawal mechanism it does not build.

**Option A — adopt both as written.** `W = 24 h`, `G = 7 d` everywhere.

**Option B — `W = 24 h`, and `G` applies only to renewals of an existing trust edge, never to a first one.** A first edge requires a live credential.

**Recommendation: Option B.** It keeps the practical benefit of grace where trust already exists, and refuses to let a stale credential manufacture a new relationship. That is the correct default for a Circles of Trust system.

---

## Decision 4 — Do we fix the OTS backup gap now, or accept it as a recorded risk?

G2b verified something the designer found and I did not know: the vault maintains two hardcoded directory lists, both identical, and neither contains `ots`. Receipts written by `storeOtsReceipt` are therefore not carried by the vault's backup or its initialisation — a pre-existing defect that nothing in this change-group introduced.

It matters now because the credential's attestation chain is designed to anchor through exactly that data.

**Option A — fix the omission in this change-group.** Small: add one directory name to two lists.

**Option B — accept it as a recorded risk** and fix it later.

**Recommendation: Option A.** It is a two-line fix to a defect that would silently undermine the anchor story you are building toward. Accepting it as a risk means building the attestation chain on data the backup does not carry.

---

## Three High findings you should know about, because they are the kind that pass tests while being wrong

The domain-separated digest formula no longer states where `prev_hash` enters the hash. An implementer following it literally would produce rows that do not commit to their predecessors, and **every test in the test plan would still pass**, because per-row verification and the walk both check out on a construction that has stopped being a chain. The tamper-evidence is the deliverable and it would be silently absent.

The `anchored` assurance rung is defined independently of `delegated`, so a credential with no token and no issuer signature can be awarded the highest assurance level. That is the verifier inflating a document's own claim, which is the precise failure the "derived, never declared" principle exists to prevent.

A born binding placed in `suspended` and then reinstated is treated as dead, so an ordinary suspend-and-reinstate writes a permanent false death into an append-only record. The work order names only expired or revoked; the revision widened it to suspended without saying so. This is the same class of failure as the G2 finding about drafts, reappearing in a new place.

---

## What happens when you answer

I return the design for a final revision against the eleven K conditions G2b raised, G2b re-checks, and only then does Implementation open. On current pace that is one more design revision before any code is written.

Two things worth deciding now about pace. The change-group has grown from four small changes to five, because the credential envelope is genuinely new work your architecture requires. If the live test is the near-term priority, the honest alternative is to split: ship C-1, C-3 and C-4 as the record layer now, and take C-2 and C-5 as a second change-group behind the credential decision. That would put provable lineage and visible expiry in your hands sooner at the cost of leaving the signing check unwired for one more cycle. I am not recommending one over the other until you tell me which you want sooner — a working record, or an enforced check.

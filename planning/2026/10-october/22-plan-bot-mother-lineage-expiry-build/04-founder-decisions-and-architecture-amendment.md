---
type: review
date: 2026-10-21
project: satnam-v0.2
status: active
tags: [founder-decision, device-custody, delegated-authority, smart-card, nip26, proof-of-life, machine-native-economy, satnam-v0.2]
plan_id: 22-plan-bot-mother-lineage-expiry-build
---

# Founder Decisions and Architecture Amendment — 2026-10-21

Records the founder's answers to the four decisions raised at G2, and the architectural direction given in the same task. This amends the work order; it does not replace it. Where this file and `00-work-order.md` disagree, this file governs.

---

## Part 1 — Decisions taken

**Decision 2 — offspring lifetime. Answer: A.** No invented default. Every offspring birth must supply an explicit `expires_at`, and the database refuses an offspring with none. The UI may offer presets; none of them is a silent default.

**Decision 3 — proof surface. Answer: A.** The export-at-birth surface is in scope. The birth response must return the event identifier, the row hash, the parent's hash and the epoch reference, so a leaf or its steward holds four values it can later present for verification. No new read policy, no new table access, no new credential.

**Decision 4 — findings ledger. Answer: A.** The nineteen G2 findings stay plan-local in the verdict file and merge at close-out, once.

**Decision 1 — the bunker. Answer: none of A, B or C. A fourth architecture, given directly.**

The founder's words: the user's device-side memory that holds their nsecs should also hold the `delegated_authority`. Users retain custody of their nsec keys and their authorising credential. Multiple sub-accounts with varying authorisation, one per delegated account sub-key. The proof-of-concept direction is to load multiple key/sub-keys onto a single NFC-compatible smart card, because N424 tags do not hold enough memory for the flexibility required. The intent is for the credentials to be as self-authenticating as possible, able to reference NIP-03 events carrying whatever OTS proofs they need for their attestation chains. A second goal is peer-to-peer in-person handshake ceremonies producing timestamped attestations that build Circles of Trust through Proof of Life ceremonies carried on OTS-notarised NIP-03 events.

---

## Part 2 — Why this is the right instinct, and what it fixes

The G2 security review found that the client bunker could never be the enforcement point, for three reasons: it has no database client; the authority tables are service-role-only and revoked from browser roles; and its pairing state carries no binding or group identity, so it cannot even name the row it would check.

Device-side custody dissolves all three at once, and it does so without weakening anything.

The bunker no longer needs a database client, because it reads its own vault. The authority tables need not be readable from the browser, because the browser holds a credential rather than a query. And the bunker knows exactly which binding it is, because it is holding that binding's credential — the identity problem disappears because identity is now carried rather than looked up.

A second consequence is that the `bot_authority_snapshot` action the design proposed becomes unnecessary. That action was the single most serious finding in the review — an unauthorised cross-tenant read of tenant authority metadata. Removing it removes the finding rather than mitigating it. That is a materially better outcome than any of the three options I put to you.

A third consequence is that offline operation becomes possible, which is not a convenience but a requirement for the in-person ceremonies you describe. A card that must reach a server to know whether it may act is not a self-authenticating card.

There is a fourth consequence that matters more than the others and is easy to miss: **it makes `expires_at` load-bearing rather than bookkeeping.** When authority is a local copy, expiry is the only revocation mechanism that works without a network. Your Decision 2 answer — no invented default, an explicit lifetime at every birth — is exactly the right answer for this architecture, not merely a tidy one. The two decisions fit together.

---

## Part 3 — Four problems this architecture creates, which the design must solve rather than discover

These are not objections to the direction. They are the load the direction has to carry.

**3.1 Revocation latency becomes unbounded unless it is bounded by design.**

If a sub-key's authority lives on the device, revoking it on the server does not reach the device until the device next syncs. A revoked sub-key can therefore still act. The only mechanisms that work without connectivity are a short validity window, an epoch counter the credential carries, or a status list the verifier consults when it is able. This means every credential needs a stated maximum age, and the system needs a policy for what a verifier does when it cannot check freshness: fail closed and refuse, or accept within a stated window and record the risk.

The design must pick one and say which. My recommendation is a short validity window with a fail-closed verifier for anything involving money, and a stated grace window for social attestations where refusing is worse than accepting stale.

**3.2 NIP-26 cannot express a spending limit, so authority has two planes.**

`src/lib/nip26` can constrain which event kinds a delegate may sign and when, but it has no notion of value. It cannot say "may spend at most fifty dollars a day". So a sub-key carrying a NIP-26 delegation can prove it is permitted to sign kind 1, 4 or 42 until a date; it cannot prove it is permitted to spend.

That means there are two enforcement planes and they must not be conflated. The cryptographic plane is the sub-key's delegation conditions, enforced locally by the card or vault. The value plane is the mandate, enforced by the payment broker in `satnamd` before a payment is released. A sub-key that satisfies the first plane can still be refused by the second. The design must state this split explicitly, because a reader will otherwise assume the card's credential is a complete authority and it is not.

**3.3 A Proof of Life attestation proves existence by a time, not presence now.**

An OTS-anchored NIP-03 event proves that a specific event existed no later than a Bitcoin block height. It does not prove that the person holding the card is present at this ceremony. Without a freshness binding, an attestation from last year is a valid proof of life forever, and a photograph of a card is as good as the card.

The fix is that every ceremony attestation must commit to a **fresh challenge issued by the peer**, so the attestation is non-transferable to any other ceremony and non-replayable into any later one. This is the same anti-replay discipline your N424 work already applies through the SUN counter, carried into the social layer. It is the single most important security property in the Circles of Trust concept and it is not present in the current `proof-of-life.ts` shape as I understand it — the design must confirm or correct that.

**3.4 Moving from N424 to a smart card trades away anti-clone, not just memory.**

The N424 tag's security value is not its storage. It is the SUN and CMAC: the tag proves cryptographic originality, so a copied tag cannot impersonate the real one. That is why your current Tier 3 flow is meaningful.

A general-purpose smart card is chosen for capacity, but many card form factors do not provide that same originality primitive. If the card is simply a container for keys, a cloned container may be indistinguishable. The replacement is a challenge-response from a key the card holds and never releases, which most secure elements can do — but it is a different mechanism and it must be specified rather than assumed.

The design must state, for the card path, what replaces SUN, or state plainly that the card path is a lower-assurance container than the N424 path.

**A fifth, smaller problem worth recording:** a card holding several sub-keys has the blast radius of the whole card. One theft compromises every role on it at once. Per-role cards, or a root-key revocation ceremony that can kill all sub-keys at once, should be considered before the card layout is fixed.

---

## Part 4 — The BlackRock framing, and where this differs

The Library carries the paper at `knowledge/livingry-library/the-machine-native-economy-blackrock-2026-09-17.md` — BlackRock Digital Assets Research, 2026-09-17, "The Machine-Native Economy: How Digital Assets Connect Intelligence, Commerce, and Compute". Its argument is that AI is machine-native intelligence and digital assets are machine-native money, that agentic commerce needs payment rails suited to high-frequency machine-to-machine settlement, that stablecoins are likely to lead, and that compute is becoming an asset class. It names the protocol stack as MCP, A2A, x402, ACP, MPP/AP2 and Visa's Trusted Agent Protocol, and cites stablecoin circulation above three hundred billion dollars and eleven trillion in 2025 adjusted volume.

The observation that matters for your design is what the paper concedes rather than what it claims: existing ACH and card networks are poorly suited to this pattern **because of human onboarding and fee economics**. Your architecture removes the onboarding intermediary rather than adapting it.

So the shared problem is identical — how does a machine prove it is authorised to move value. The answers diverge on two axes, and they are worth stating plainly because they are the wedge. The first is **who issues the authorisation**: an institution that has onboarded you, or a key that you hold. The second is **who can verify it**: a counterparty inside a regulated perimeter, or any peer with the card, the challenge and the anchor.

That is a defensible difference in deployment and ownership, and it is exactly the difference you named. It also sets a design constraint: if the attestation chain depends on an institutional issuer at any point, the wedge disappears. The credential must be verifiable by someone who trusts neither Satnam nor any relay.

This is the one paragraph in this file I would flag as strategic framing rather than verified engineering fact. The BlackRock figures are as the Library records them; the characterisation of their posture is my reading of the paper as filed.

---

## Part 5 — What this does to scope

The change-group stays small by separating what must be designed now from what must be built later.

**In scope for the revised design.** C-1 `expires_at` on the binding, now explicitly the revocation bound. C-3 the spawn log with `birth` and `tombstone`. C-4 the `spec_hash` over a canonical birth specification. C-2 revised: the bunker validates against the credential held in the local vault rather than against a database row, and states its freshness rule. A new **C-5**: the credential envelope itself — what the device holds, how a sub-key is attenuated from its parent, how the verifier validates it offline, and how the validity window bounds revocation lag.

**Designed for but not built.** The smart-card carrier, the NIP-03 and OTS attestation chain, the in-person ceremony protocol, and the Circles of Trust integration. The credential envelope must be shaped so these can attach without redesign, and the design must say where each attaches. Building them now would triple the change-group and delay the live test.

**Explicitly deferred.** The daemon-side enforcement in `satnamd`, which remains the correct home for the value plane and which needs its own gated change-group and its own security review.

**One consequence to accept.** With C-2 now a local check against a locally held credential, a compromised device can still ignore it — but the same is true of every offline-capable credential, and the answer is expiry plus revocation, not a server round trip. The acceptance criteria must say "on a device that honours its own credential store" rather than claiming an enforcement boundary. The G2 condition C1 on stating this honestly still applies, with a different subject.

---

## Part 6 — Open questions for the revised design

Which store holds the credential: the existing OPFS vault, a separate encrypted store, or a derivation from the vault key. The vault already exists and already holds key material under argon2id, so reuse is the obvious answer, but the design must confirm the vault can hold an authority envelope and not only keys.

What the credential's canonical form is, and whether it is signed by the issuing authority or by the parent sub-key or both.

How a sub-key is attenuated, given that NIP-26 constrains kinds and time but not value.

What the verifier does when it cannot check freshness, per plane.

What replaces SUN on the card path, or the honest statement that nothing does.

Whether the ceremony challenge is a nonce, a timestamp, or a hash of both, and where it is recorded so a third party can check the binding.

Whether the attestation chain anchors the credential itself, the ceremony event, or both.

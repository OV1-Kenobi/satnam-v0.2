---
type: plan
date: 2026-10-21
project: satnam-v0.2
status: active
tags: [founder-decision, ntag424, pin-gate, dual-use, boltcard, sun, frostr, satnam-v0.2]
plan_id: 22-plan-bot-mother-lineage-expiry-build
---

# Founder Decisions and N424 Dual-Use Scope — 2026-10-21

Records decisions one to four from the G2b surface, and scopes the dual-function N424 requirement. Amends the work order and the architecture amendment. Where this file disagrees with either, this file governs.

---

## Part 1 — Decisions taken

**D-1. Answer: as recommended — the fourth path.** The credential carries an `issuer_pubkey`. The server, which already knows the delegator's pubkey from the NIP-98 authentication on the birth request, constructs the commitment covering group, role, binding identity and binding expiry, and the delegator signs those server-constructed bytes. This reaches an assurance rung above `self` without accepting a client-chosen conditions string, and therefore without reversing the prior refusal to store delegation tokens.

**D-2. Answer: B.** A partial unique index so only one credential is live per subject, plus a supersession marker so a scheduled rotation is distinguishable from a compromise replacement. Both in migration `015`.

**D-3. Answer: as recommended.** `W = 24 h` for identity status, explicitly stated as not a money-plane control. Grace applies only to renewals of an existing trust edge and never to a first one.

**D-4. Answer: fix now.** The vault's hardcoded directory lists gain `ots`, so OTS receipts are carried by backup and initialisation. This is a two-line change to pre-existing defect, not new scope.

---

## Part 2 — The dual-use requirement

The founder's instruction, verbatim in substance: the N424 tags are to perform **two functions — remote signing of events and authorising payments — with both PIN protected**. Current BoltCard implementations do not use the PIN as the "something you know" fencing layer. This may need creating and wiring, and may not exist in the codebase except possibly in planning documents. Both NFC and smart-card capability are to be enabled, and both are available for testing.

---

## Part 3 — What actually exists, verified on disk

The founder's suspicion was correct on the signing half and wrong on the payment half. These are not hypotheticals; they are separate, working modules.

**Payment-side NFC verification exists and is substantial.** `satnamd/src/lib/nfcIssuer.ts` derives a 16-byte `IssuerKey` into a card key and then five card keys `K0`–`K4` through AES-CMAC as a PRF, following NIST 800-38B. `K1` decrypts the encrypted PICC data, `K2` verifies the SUN MAC, and the counter is required to be monotonic. The file's own header records the intended order: SUN verification first, then the PIN overlay.

**PIN handling exists in two places, deliberately split.** `src/lib/nfc/ntag424.ts` hashes a PIN with PBKDF2-SHA256 through Web Crypto and verifies it with a constant-time comparison, and holds `pinHash` on its card settings interface alongside the SUN key, which comes from the OPFS vault. `src/lib/nfc/pin-gate.ts` constructs a PIN-bound operation token as HMAC-SHA256 over an operation payload using a PIN-derived key.

**The vault already carries the PIN authority.** `satnamd/src/lib/nfcIssuer.ts` line 5 states that the PIN overlay remains in the vault as argon2id plus `xorWrappingKeys` after the SUN check succeeds.

**The signing side has no NFC or PIN path at all.** I searched both bunkers for NFC, NTAG, PIN, CMAC and SUN references. The client bunker returned exactly one hit, and it was the word "expiresAt" matching "pin" inside it. The daemon bunker returned nothing. So the bunker — the component that authorises event signing — is completely unaware of cards and PINs.

**That is the gap, and it is precisely the one the founder described.** The components exist on the payment path and are absent on the signing path. Nothing unifies them.

**A correction to the framing that matters for the threat model.** The N424 tag does not store or verify a PIN. It has no PIN primitive. What it has is AES-128 keys, counters, and Secure Dynamic Messaging producing a per-read unique value with a CMAC.

So "a PIN-protected tag" is precisely this: the **tag proves physical possession and uniqueness** through the SUN value and the monotonic counter, and the **vault proves knowledge** through the argon2id-hashed PIN used as an HMAC key. Neither half is usable alone. A cloned tag without the PIN produces a valid SUN and still cannot produce a valid operation token. A stolen PIN without the tag cannot produce a passing SUN.

That is a genuine two-factor construction and it is stronger than a BoltCard. But it should be described accurately, because a reader who believes the tag verifies the PIN will build the wrong threat model.

---

## Part 4 — The design direction for dual use

The clean construction is **one gate, two consumers**, and it requires no new cryptography.

`pin-gate.ts` already produces a PIN-bound operation token over an arbitrary payload. That generality is the opening. The payload differs by use and the mechanism does not.

For a payment, the payload is the invoice, the payee and the amount. For a signing request, the payload is the event hash and the event kind. Both are HMAC'd under the PIN-derived key, and both are refused unless a fresh SUN from the same card verifies against the vault-held SUN key with an advancing counter.

The bunker's new delegated path is exactly where the signing consumer attaches. So C-6 is not a new subsystem; it is a new caller of an existing gate, in the component that was missing one. That is why it can stay in this change-group while everything else about cards stays deferred.

---

## Part 5 — The problem that decides whether the card is a factor or a ceremony

This is the most important thing in this file and it should shape the next design round.

If the sub-key that signs lives in the vault and the card merely authorises the use of it, then a compromised device bypasses the card entirely. The card becomes a ceremony — a good ceremony, but not a factor. The attacker does not defeat the tap; he does not perform it.

For the card to be **load-bearing** on the signing path, the signing key must be unusable without a value only the card can produce. There are three ways to get there and they are not equivalent.

**Store the sub-key on the card and sign there.** Not possible on the N424, which is AES-only and has no Schnorr signing primitive. Possible on a smart card that supports secp256k1, which is exactly the assurance the founder is unwilling to accept until SUN-equivalent anti-cloning exists there.

**Split the key with FROST so the card holds a share.** Card plus device reaches threshold; card alone is nothing; device alone is nothing. This is the construction that works on the N424 today, because the N424 does not need to sign — it needs to contribute a secret only it can produce, from which the card's share is derived.

**Let the card key decrypt the sub-key in the vault.** No tap, no key. Simpler than threshold, and weaker: it collapses to a single factor the moment the vault is unlocked and the derived key is in memory.

The middle option is the one that makes the founder's dual-function ambition real on the hardware he already has, and it composes with the FROSTR work already in the tree. It is **not** in this change-group. The credential envelope must be shaped so a card-held share can gate it later without redesign, and the design must name the seam.

A second honest limit: an N424 cannot be a FROST signer. It can hold key material and gate access to a share, but the Schnorr operation happens off-card. So the card's contribution is availability gating, not signature production. That distinction should be stated wherever the card's assurance is described.

---

## Part 6 — Hardware posture

**N424 remains the primary carrier.** Its value is the SUN and CMAC originality property, which no smart card in this stack has been shown to provide. The founder's preference — use N424, stay with N424, and revisit smart cards only when SUN-equivalent anti-cloning exists there — is technically the right call on present evidence.

**Smart card capability stays enabled but deferred.** The instruction is to enable both. The design should keep the card seam generic enough that a smart card appears as a different carrier with a different assuror, not a different credential.

**The rumoured higher-memory, 256-bit N424 is `[REQUIRES VERIFICATION]`.** I have no source for a shipping product and will not design against one. Current N424 is AES-128, which is confirmed by the 16-byte key derivation in `nfcIssuer.ts`. If a 256-bit variant ships, the credential and gate design should already accommodate it because the key length is a parameter rather than a constant in the design.

**One consequence of staying on N424 that should be accepted deliberately:** the tag holds no signed-event capability, so a card-only signing ceremony is impossible. Every signing ceremony requires the device. That is a real limitation of the dual-function ambition and it is better stated now than discovered at the demo.

---

## Part 7 — Revised scope

**In scope, added:** **C-6 — dual-use PIN gate.** The bunker's delegated authorisation path requires a PIN-bound operation token from the existing `pin-gate`, bound to the specific event being signed, alongside a fresh SUN verification with an advancing counter. Reuses existing modules; no new dependency; no new Netlify function.

**Still in scope, unchanged:** C-1 `expires_at`; C-2 the revised bunker predicate against the local credential; C-3 spawn log with `birth` and `tombstone`; C-4 `spec_hash`; C-5 the credential envelope at the D-1 fourth path, with the D-2 supersession marker and the D-3 constants; D-4 the vault `ots` fix.

**Designed for, not built:** the card-held FROST share that would make the card load-bearing rather than ceremonial; the smart-card carrier; the NIP-03 and OTS attestation chain; the in-person ceremony protocol; the Circles of Trust integration. The design must name where each attaches.

**Deferred:** daemon-side value-plane enforcement in `satnamd`; any change to the 20-minute capability model.

---

## Part 8 — The honest scope statement

This is no longer a small change-group. It began as four tweaks and it is now six changes plus a credential envelope, on an architecture that moved from server-held to device-held authority mid-flight. Two design rounds and two security rounds have been spent, and G2b expects one more revision before Implementation opens.

That is not a failure of process — the security gates have caught three defects that would each have produced a false record, and the founder's architecture change removed the worst finding outright. But it is worth saying plainly that the next gate is the last design gate before code, and that anything which arrives after it becomes a new change-group rather than an addition to this one.

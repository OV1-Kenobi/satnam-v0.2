---
type: review
date: 2026-10-21
project: satnam-v0.2
status: awaiting-founder-review
tags: [evidence, lineage, clock, expiry, bot-mother, satnamd, satnam-v0.2, verification]
---

# Evidence Verdict — the lineage and clock claim, tested against the code

You asked me to prove or disprove my own claim rather than defend it. This is the result. I ran the check adversarially: for each assertion I looked for the strongest available counter-evidence first, and where I found it I say so plainly.

The claim under test, quoted from the previous turn, had five parts: there is no hash, no parent signature, no specification hash, the edge is `ON DELETE SET NULL` so it can be erased, and the clock does not exist at all.

**Verdict in one line: three parts are confirmed, one is partly disproved, and one — the clock — is substantially wrong and I am withdrawing it.**

---

## 1. Method and scope

I searched all fourteen migrations for `hash`, `signature`, `sig`, `signed_by` and `attest`. I read `src/lib/bots/binding-payload.ts` in full (333 lines) because that is where a birth payload would be constructed if one were. I read the relevant regions of `netlify/functions/register-identity.ts` through targeted search, and I inspected the expiry and sweep behaviour of both `src/lib/nip46/bunker.ts` in the Satnam tree and the entire `src` tree of the `C:\Users\ov1kn\satnamd` daemon.

I did not read every line of `register-identity.ts` (it exceeds 1,400 lines). Claims about it rest on the matched regions and are labelled accordingly. This is a targeted verification, not a full audit, and the engineering pass still owns the full audit.

---

## 2. Claim one — "there is no hash"

**Confirmed at the level that matters; misleading if read as a capability statement.**

Across all fourteen migrations there is not one column named `hash`, or containing `hash`, in any table. Zero matches. So no spawn record, no binding, no delegation and no audit row carries a digest of anything.

But the codebase is saturated with hashing capability, and saying "there is no hash" without that qualification would be unfair to your own work. SHA-256 is used for NIP-98 payload hashing in `src/lib/nip98/verify.ts` and `construct.ts`, for OpenTimestamps digests in `src/lib/ots`, for card-UID and ceremony binding in `src/lib/nfc/proof-of-life.ts`, for the PIN-bound operation token in `src/lib/nfc/pin-gate.ts`, and for `manifest_hash` in `src/lib/nip-skl/skill-registration.ts`.

The `manifest_hash` case is the important one. Line 82 of that file computes a hash from a canonical tag payload — which means **the exact idiom this design needs already exists in your codebase**, applied to skill manifests, and has simply never been applied to births. That is a reuse opportunity, not a build item.

**Precise restatement:** no birth, delegation or audit record stores or computes a digest. The hashing machinery is present, proven and in use elsewhere.

---

## 3. Claim two — "there is no parent signature"

**Partly disproved. I overstated this one.**

`src/lib/bots/binding-payload.ts` states in its own header that "the only transport is a NIP-98 signed POST to `REGISTER_IDENTITY_PATH`", and every builder function returns "the exact JSON body live mode would sign". So a birth request **is** signed, with a real Nostr signature, and that signature is verified server-side by `verifyNip98` before anything is written.

So a signature over the birth does exist. What I got wrong was implying it does not.

What is still true, and is the actual gap:

The signature is not persisted. There is no `signature` column anywhere. NIP-98 verification happens, the request is admitted, and the signature is discarded except for a replay-dedup row in `nip98_seen_events`.

The signature is the caller's, not necessarily the parent's. In the `bot_bind` flow the signer is whoever holds the session — in practice the human steward in the PWA. It proves "a human authorised this request at this moment". It does not prove "this mother bot birthed this child", which is the relationship your tree needs to demonstrate.

Nothing binds the signature to the resulting row. There is no field that says "row X exists because signature Y authorised it". Reconstructing that link later is impossible from the database alone.

**Precise restatement:** the birth request is authenticated and authorised by a NIP-98 signature at request time, and that signature is neither persisted nor bound to the created row, and it is not the parent's signature.

---

## 4. Claim three — "no specification hash"

**Confirmed.**

`buildBotBindPayload` emits exactly `action`, `group_id`, `bot_pubkey`, `custody_mode`, `role`, optionally `parent_binding_id`, optionally `nprofile`, optionally `relay_hints`. There is no declared capability set, no prompt or behaviour specification, and no digest of anything. The payload records *who* and *in what role*, and nothing about *what the child was configured to do*.

That matters for your tree more than it first appears. Without a specification hash, two children born to the same mother with different capabilities are indistinguishable in the record apart from their role and their pubkey. You cannot later prove what a leaf was authorised to be.

**Precise restatement:** confirmed, and the `manifest_hash` precedent in the skills module shows the fix is a known pattern rather than new invention.

---

## 5. Claim four — "the edge is `ON DELETE SET NULL` so it can be erased"

**Confirmed verbatim.**

`database/migrations/010_bot_identity_and_delegation.sql` line 159 reads `parent_binding_id uuid REFERENCES nostr_identity_bindings(id) ON DELETE SET NULL`. The comment on the column states the intent: removing a creator never cascades away the created identity.

That intent is correct for operational deletion and I still recommend leaving it alone. The evidentiary consequence stands: deleting a parent silently nulls the child's lineage, and no record survives of what the parent was. The edge is mutable and its removal is not itself recorded.

I found no code path that *updates* `parent_binding_id`, so it cannot be repointed in normal operation — only nulled by deletion. That narrows the attack surface but does not make the tree evidentiary.

**Precise restatement:** confirmed. The edge can be destroyed by deleting the parent, and the destruction leaves no trace. It cannot otherwise be repointed.

---

## 6. Claim five — "the clock does not exist at all"

**Substantially disproved. I withdraw it.**

I was wrong, and the counter-evidence is strong and in two places.

**In `satnamd`, the Bot-Mother daemon, there are real clocks.** `setInterval` sweeps run in at least five modules — `pinVerifier.ts`, `capability.ts`, `mandate.ts`, `paymentBroker.ts` and `nfc/challenge.ts`. `isCapabilityValid` returns a typed `expired` reason. `isMandateValid` returns `expired` or `revoked`. `payWithPolicy` gates on an active capability that is documented as twenty minutes and not revoked. `index.ts` denies with a 401 on `expired` before any payment proceeds. That is a functioning expiry system with fail-closed enforcement at the decision point.

**In the Satnam bunker there is a correctly hardened expiry check.** `src/lib/nip46/bunker.ts` lines 163 to 176 implement an expiry gate positioned deliberately between the presence check and the method check, with the explicit rule that an expired pairing must never fall through to a user-facing approval prompt, and a security fix (SEC-008) that treats an **unparseable** `expiresAt` as expired. That is better than most production code does — it is fail-closed against malformed input, which is exactly the right instinct.

So the honest position is not that the clock is absent. It is this:

**Expiry is already enforced at the decision point in both tiers, and it is never recorded.** The enforcement prevents the act. Nothing writes a durable state change, so the record never shows that it happened. `delegated_authority.status` accepts `'expired'` in its CHECK constraint, and I could find no code anywhere in Satnam that writes that value for a delegation. The only writes of `status: 'expired'` are in `sig4sats/bond-manager.ts`, which is a different domain.

**There is a latent defect that follows from this.** `src/components/dashboards/DelegationHealthPanel.tsx` line 351 counts nodes where `status === 'expired'`. Since nothing ever writes that status for a delegation, that count is structurally always zero. The panel will report a clean bill of health for delegations that stopped working months ago. That is worth a ticket regardless of the Bot-Mother work, because it is a monitoring surface that cannot fire.

**Precise restatement:** there is no scheduler that transitions durable authority rows, and no record of expiry is ever written. There *is* working, fail-closed expiry enforcement at the decision point in the daemon and in the bunker, plus a functioning `setInterval` sweep idiom in `satnamd` and a proven request-driven purge idiom in the Netlify functions.

---

## 7. What this changes in the design

It changes it materially, and for the better.

**You do not need a reaper to make an expired leaf powerless.** The decision-point check already achieves that, and it is strictly better than a sweep for security because it fails closed on the very next request rather than at the next tick. The bridge is to extend the existing pattern to `nostr_identity_bindings`, which means adding `expires_at` and adding one check at the bind and sign decision point, in the same shape as the bunker's pairing gate including the "unparseable means expired" rule.

**You do need something to make expiry visible and provable.** That is a different requirement and it is the lineage requirement wearing a different hat. A leaf that expires without a tombstone event leaves a gap in the chain exactly where its death was. So the tombstone belongs in the spawn log, emitted either by a sweep or lazily on the next touch of that row — and the lazy version is cheaper and already has a precedent in `nip98-replay.ts` and `rate-limit.ts`, both of which purge opportunistically at most once per minute per instance.

**The reaper becomes a reconciliation job, not a security control.** That reframing lowers its criticality and means a delayed or missed run is a reporting defect rather than an authority leak. It also removes the pressure to put a clock somewhere fragile.

**The existing `setInterval` sweeps in `satnamd` are in-memory.** They do not survive a restart and they do not reach Supabase. That is the boundary to be precise about: the daemon's clock governs the daemon's memory; nothing governs the durable rows.

---

## 8. The Treasury work and the clock

Your instinct is directionally right, and I would refine it in one respect.

The Treasury branch introduces a genuine new requirement for server-side time: a hard fifty-dollar daily cap with a UTC reset. A daily cap is a time-bucketed budget, and bucketing by UTC day is the first place in this system where the server must reason about a calendar boundary rather than an instant. That is real new machinery, and it lives in `satnamd`, which already owns `setInterval` sweeps, capability expiry and mandate validity. So the Treasury work does create a natural home for time-windowed policy.

The refinement: **a cap checked on request is not a clock that can expire an idle leaf.** A leaf that dies mid-task stops making requests, so a request-driven check will never observe it. The Treasury cap and the leaf reaper are two different mechanisms that can share a home but must not be conflated.

The practical consequence is a clean split. Treasury's daily cap needs a day-keyed counter and a request-time check, which is straightforward and belongs in the Treasury mandate work you have already scoped as G1 and WP-T2. Leaf expiry needs `expires_at` on the binding, a decision-point check, and a tombstone in the spawn log. Neither depends on the other, and neither requires Marmot, FROSTR or Bitcoin.

If you want one place where they meet, it is the Treasury mandate: a Treasury branch is a durable adult with a budget, and the same mandate object that carries `daily_cap` can carry `expires_at`. That is worth designing once rather than twice — but it is a design decision, not something I am asserting.

---

## 9. What remains unverified

I have not read `src/lib/nip46/bunker.ts` in full, only the expiry region, so I cannot say whether the bunker consults `delegated_authority` at all as against its own pairing store. If it does not, then expiry of a *delegation* is not enforced anywhere at decision time, and the bunker's check covers pairings only. That distinction is load-bearing for the design and the engineering pass should resolve it first.

I have not read `satnamd/src/lib/capability.ts` or `mandate.ts` beyond the matched lines, so I know they sweep and return typed expiry reasons but not what they sweep or for how long.

I have not established whether `register-identity.ts`'s `bot_delegate` branch checks an existing delegation's expiry before issuing a new one.

And I have not verified whether any of the `setInterval` sweeps are guarded against overlapping runs, which matters if one is extended to reach Supabase.

---

## 10. Net position

Three of my five assertions survive: no digest on any record, no specification hash, and an erasable edge. One is overstated and corrected: a signature exists at request time but is neither persisted nor bound to the row nor the parent's. One is withdrawn: the clock exists, in two tiers, and is well built — what is missing is the *record* of expiry, not the *enforcement* of it.

The design that follows from the corrected picture is smaller than the one I proposed yesterday, and it is mostly reuse.

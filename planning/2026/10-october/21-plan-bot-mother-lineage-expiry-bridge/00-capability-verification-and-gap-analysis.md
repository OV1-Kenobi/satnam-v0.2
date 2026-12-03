---
type: review
date: 2026-10-21
project: satnam-v0.2
status: awaiting-founder-review
tags: [bot-mother, lineage, merkle, expiry, gap-analysis, satnam-v0.2, frostr, rbac, live-gate]
---

# Capability Verification and Gap Analysis — Bot-Mother lineage and expiry

Prepared by the Orchestrator for founder review before the live-testing gate. This assesses what Satnam v0.2 actually contains today against the two properties you named — lineage that survives an ephemeral leaf, and expiry enforced from a durable tier — and sizes the crevice between them.

Everything here is grounded in files read on disk on 2026-10-21. Where I read a file name and not its implementation, I say so. Nothing in this document is a design; the design is in the companion file.

---

## 1. Headline

The crevice is narrower than you may think in one dimension and wider than you may think in another.

**Narrow:** you do not need to build cryptography. FROST threshold signing, NIP-26 delegation, OTS/NIP-03 anchoring, Cashu, MLS types, an agent-state model, a trust engine and an approval-policy table with a threshold field are all already present in the tree. That is most of the hard work and it is done.

**Wide:** your lineage is the wrong *shape*. It is a relational parent pointer — state, not an event — with no hash, no parent signature and no proof you can hand to anyone. And the clock that would enforce expiry does not exist anywhere in the system today.

So the two properties you want to prove are not "mostly there". One is half-there in the wrong shape, and the other is absent.

---

## 2. What I verified on disk

**Repository state.** `C:\Users\ov1kn\Documents\satnam-v0.2`, branch `master`, HEAD `fb72356`, last commit 2026-10-08, remote `OV1-Kenobi/satnam-v0.2`. Twenty-seven planning files sit untracked from the 2026-10-08 schema work. The tree is otherwise clean.

**Platform.** Vite and React 18 PWA on Netlify, Supabase for public data only, OPFS vault with WebCrypto, eight Netlify Functions using NIP-98 instead of JWTs, Pylon relay as primary Nostr transport. Fourteen migrations, `001` through `014`. Twelve CI invariants, `S1` through `S12`.

**Bot-Mother exists and is substantial.** `src/components/claim/BotMotherBirthSequence.tsx` (6.3 KB), `src/lib/bots/binding-payload.ts` (13.5 KB), `src/components/bots/BotBindingPanel.tsx`, and the birth path branching from the Claim Your Name flow. Migrations `010_bot_identity_and_delegation.sql` and `011_bot_audit_log.sql` define the server side.

**Lineage exists as a self-referencing foreign key.** Migration `010` gives `nostr_identity_bindings` a `parent_binding_id uuid REFERENCES nostr_identity_bindings(id) ON DELETE SET NULL` plus `birth_depth int`. The migration comment states the intent plainly: the whole family tree is queryable without a separate lineage table. It is a correct relational tree and it will answer "who is this leaf's parent" today.

**RBAC exists, with a mirrored four-role vocabulary.** `guardian`, `steward`, `adult`, `offspring`, present in both `role_grants` and `nostr_identity_bindings.role`, mirroring the vocabulary `group_members` already uses. Your founder clarification of 2026-09-29 is recorded in the migration itself: a birthed bot is an adult and may birth offspring; the human who stewards a bot family holds steward. A "developer" role was explicitly superseded and does not appear.

**MFA exists as a binding table plus a ceremony.** `009_frost_mfa_bindings.sql`, with FROST machinery in `src/lib/frost/` — `node.ts`, `client.ts`, `ceremony.ts`, `vault-storage.ts`, `types.ts` and `useFrost.tsx` — and `@frostr/bifrost` in the manifest.

**Approval policy is already multi-signature aware.** `approval_policies` carries `required_role`, `threshold` and `approver_pubkeys`, with a constraint that threshold must be achievable within a non-empty approver list, and a partial unique index allowing one active policy per action kind per group. That is a threshold-approval primitive you already own.

**Grants already have expiry.** `delegated_authority.expires_at` is `NOT NULL` with a constraint that it must post-date creation, and `role_grants.expires_at` is nullable. Kill switches are `status` with `active`, `suspended`, `revoked`.

**Anchoring primitives already exist.** `src/lib/ots` (OpenTimestamps), `netlify/functions/simpleproof-anchor.ts` (NIP-03), and `src/lib/cashu` (eCash). You are closer to a publishable commitment than you may realise.

**A prior Security assessment already settled the Marmot question.** `planning\2026\09-september\30-plan-relay-data-architecture\wp-marmot-assessment.md`, dated 2026-09-30, is a thorough Security-Agent review pinned to Marmot commit `07da8ff`. Its verdict is directly relevant and I am adopting its conclusion rather than re-deriving it: Marmot and White Noise are reference only, no library adopted, and MLS supplies no ordering, no append-only evidence, no TTL, no atomicity and no uniqueness. It states explicitly that a group's own transcript is not an audit trail and that `sign_event_audit` cannot be replaced by MLS. It also names NIP-03 OpenTimestamps as the correct external commitment mechanism, with the honest limit that it attests existence-by-time and not authority.

**What I did not verify.** I read file names and sizes for the `frost`, `cashu`, `ots`, `messaging/mls-types`, `nip-sa`, `nip-skl`, `circle-of-trust` and `sig4sats` modules. I did not read their implementations, so I am asserting that the modules exist, not that they work or that they do what their names suggest. The engineering pass is what closes that gap.

---

## 3. The gaps, in severity order

**G-01 — Lineage is referential, not cryptographic. Severity: high.**

`parent_binding_id` is an assertion by the database, not by the parent. There is no signature over the birth, no hash of the child's specification, and no commitment to the parent's own history. Anyone with service-role access can repoint a child. Nothing binds a leaf to a mother in a way a third party can check without full read access to your database.

**G-02 — The lineage pointer is designed to be erasable. Severity: high.**

`ON DELETE SET NULL` on `parent_binding_id` is defensible in isolation — deleting a creator should not cascade away the created identity. But for a lineage that must *survive* an ephemeral leaf, it means the edge can be removed. A tree whose edges can be nulled is not tamper-evident.

**G-03 — The identity has no expiry. Severity: high, and this is the life-span gap.**

`nostr_identity_bindings` has no `expires_at`. Expiry exists on the *grant* (`delegated_authority.expires_at`, `role_grants.expires_at`) but not on the *identity*. So today you can expire what a leaf may do, but you cannot expire the leaf. A birthed bot is permanent unless a human revokes it.

**G-04 — Nothing transitions lifecycle state. Severity: high.**

`status` moves between `active`, `suspended` and `revoked` only when application code moves it. There is no trigger and no scheduled process that demotes a row when `expires_at` passes. An expired delegation stays `active` until something notices.

**G-05 — There is no durable clock anywhere in the system. Severity: high.**

Satnam has no scheduler in the tree. The eight Netlify Functions contain no scheduled function, and `S9` caps the function count at eight, all of which are used. Hermes has cron and Bot routines, but Hermes appears in exactly one code file in the whole repository — `netlify/functions/register-identity.ts` — so there is no Hermes-to-Satnam call path today. The property "expiry enforced from the durable tier" currently has no tier to be enforced from.

**G-06 — The audit log is append-ordered but not tamper-evident. Severity: medium-high.**

`sign_event_audit` uses a `bigserial` primary key, which gives insertion order. It has no `prev_hash`, no row hash, and no signature. Migration `014` adds append-only enforcement, which is real and good, but it stops honest `UPDATE` and `DELETE` through the API — it gives no external verifiability and does not bind the log to the actor's key.

**G-07 — The Bot-Mother migrations cannot be applied as committed. Severity: blocking.**

`008`, `009`, `010` and `011` all still carry a `DO NOT APPLY` header. The Bot-Mother schema is committed but unapplyable. Whatever else is true, no live test of bot lineage or bot expiry can run until those banners are lifted in writing — which is exactly condition `C6` of the 2026-10-08 live gate.

**G-08 — The live gate is still the governing envelope. Severity: blocking.**

The 2026-10-08 decision surface lists eighteen conditions and a recommended six-step sequence, with the founder-only actions being the push, the project deletion and creation, the credentials, the Netlify environment variables, the `pg_dump`, and any live migration apply. Migrations `012`, `013` and `014` landed after that surface was written and appear to close `C10` and `C12`, but I have not seen a record closing the rest. Treat the gate as open until someone re-derives it.

**G-09 — The Bot-Mother runtime is not under version control. Severity: blocking, and it is the largest single risk I found.**

The review of 2026-09-28 records that `C:\Users\ov1kn\satnamd` holds `botMother.ts`, `capability.ts`, `mandate.ts`, `registrar.ts`, `signerProxy.ts`, `paymentBroker.ts`, `strfry.ts` and `bunker.ts` — the actual birthing daemon — and that the tree is not a git repository. No history, no blame, no backup branch, no push target. That was flagged then and is unresolved in what I read. Going to production on top of an unversioned runtime is the risk I would fix before any of the interesting work.

**G-10 — There is no spawn *event*. Severity: high.**

A binding row is state, not an event. There is no record that reads "at time T, parent P, under delegation D, with specification hash H, birthed child C." Rotation, re-birth or re-binding overwrites rather than appends. A tree built from mutable state cannot give you inclusion proofs, because the thing you would prove may not exist tomorrow.

**G-11 — The function cap collides with the reaper. Severity: medium, and it will bite late.**

`S9` caps Netlify Functions at eight. All eight are in use. Any new server-side endpoint — a reaper, a spawn-log writer — breaks a CI invariant that has been enforced on every push since the beginning. The options are to repurpose an existing function, amend `S9` with founder approval and a security review, or put the reaper outside Netlify. This must be decided before implementation, not discovered during it.

**G-12 — The dependency cap constrains the obvious implementation. Severity: low-medium.**

`S8` caps production dependencies at twenty-two. A Merkle or hash-chain library would be a new dependency in a trust-boundary position. SHA-256 over canonical JSON needs no library — WebCrypto already provides it — so implement the chain in-repo and spend no dependency budget.

---

## 4. The two properties, assessed against what exists

**Property A — lineage survives an ephemeral leaf. Today: not provable.**

`parent_binding_id` survives in the ordinary case, so in the weakest sense a child still points at a parent after the child is gone. But there is no signature, no hash, no specification record, and the edge is nulled by deletion. You cannot show a third party that leaf L descended from mother M, and you cannot show it to yourself with any confidence that the record was not edited. This is the gap the hash chain and Merkle roots close.

**Property B — expiry enforced from the durable tier. Today: impossible.**

There is no `expires_at` on the identity, no lifecycle transition, no scheduler in Satnam, and no call path from Hermes. Every component of this property is missing. It is not a refinement; it is new construction.

**The one thing that is already right.** Your `approval_policies` threshold field plus the FROST ceremony gives you the *authorisation* half of a birth. What is missing is the *record* half. That is a smaller build than it sounds, because you are adding evidence to an authorisation that already exists.

---

## 5. What the prior work already settled, so we do not relitigate it

Three conclusions are already on file and I am treating them as binding rather than reopening them.

The first is that Marmot is reference material only and no MLS library is adopted. Therefore the spawn log must not live in relays expecting MLS to give it order or append-only semantics. It lives in Supabase, and the external commitment is by anchoring, not by group membership.

The second is that `sign_event_audit` cannot be replaced by a group transcript, and that append-only evidence needs a decider-written server-side record. That is precisely why the spawn log belongs next to it in the same database, written by the same service-role path.

The third is that NIP-03 OpenTimestamps is the correct mechanism for an external, third-party-checkable commitment to a published head, and that it attests existence by time and nothing more. You already have `simpleproof-anchor.ts` and `src/lib/ots`. The Merkle root is what you would anchor, and you would not build a new anchoring path to do it.

---

## 6. What this means for the live test

You cannot pass a lineage-and-expiry demo on the current committed state, and the reason is not the missing design — it is `G-07`. The bot tables are bannered. Until `008` through `011` are lifted and applied through the greenfield sequence, there is no bot table in any live database for a leaf to be born into.

So the honest order is: close the version-control hole on the runtime, lift the banners, run the greenfield apply, then prove the two properties. The design work can proceed in parallel with the first step and does not block on any of it.

One thing I could not assess, and will not guess at: the demo test you have been planning. I searched the planning and docs trees and found references to a five-beat NFC demo plus threshold proof, but nothing I can identify as the demo test you mean. I need either its definition or its path before I can design to pass it, because a design that satisfies my reading of your intent and not your test is a wasted build. That is decision one in the companion file.

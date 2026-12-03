---
type: plan
date: 2026-10-21
project: satnam-v0.2
status: awaiting-founder-review
tags: [bot-mother, spawn-log, merkle, hash-chain, expiry, orchestration, bridge-design, satnam-v0.2]
---

# Orchestration Plan and Bridge Design — lineage and expiry

Companion to `00-capability-verification-and-gap-analysis.md` in this folder. This file decomposes the work, maps dependencies, names the roster routing, and specifies the design that closes the gaps. It authorises nothing and dispatches nothing yet; the two blocking answers are in section 7.

---

## 1. Objective

Make two properties true and provable on Satnam v0.2, with the smallest safe change-group, before live testing: a leaf's lineage survives the leaf's death and can be proven to a third party, and a leaf's expiry is enforced by a durable tier that does not depend on the leaf's cooperation.

---

## 2. What the design has to be, stated plainly

Your lineage today is a pointer. A pointer tells you who the parent is if you trust the database. It cannot tell anyone *else* anything, and it can be rewritten. A hash-chained spawn log replaces an assertion with evidence: each birth is a signed event that commits to the event before it, so the history is ordered, append-only and checkable, and a Merkle root over a prefix of that chain is a single small value you can publish or anchor so that "this tree existed in this state by this time" becomes externally verifiable.

The important correction to how this is usually described: **the signature and the Merkle proof do different jobs and you need both.** The parent's Schnorr signature over the spawn event is what proves *authority* — that this mother authorised this child. The Merkle path is what proves *inclusion and time* — that this event was in the log before a root that was anchored at block N. Neither substitutes for the other.

---

## 3. Design

**3.1 A new append-only table, `spawn_events`.**

One row per lifecycle event, never updated, never deleted. The event types are `birth` (Bot-Mother births an adult), `offspring` (an adult births a dependent), `retire` (voluntary end), `expire` (the reaper ended it), and the two states your `status` column already has, `suspend` and `revoke`.

The columns that matter are the child pubkey, the parent pubkey, the parent event hash, a specification hash, the capability envelope granted, the delegation it relies on, the actor's signature, `created_at`, the previous row hash, and this row's hash.

**3.2 The chain is per group, not global.**

`row_hash = SHA-256(prev_hash || canonical_json(payload))`. The canonicalisation must be pinned to a real standard — RFC 8785 JSON Canonicalisation Scheme — because a hash chain over a serializer that reorders keys is not a chain, it is a random number generator. This is the single most common way this design fails silently.

The chain is per `group_id`, not global, for two reasons. A single global chain serialises every write in the system. And `group_id` is already your canonical tenant key, so a per-group chain gives you per-tenant roots, which is what you actually want to publish.

**3.3 Concurrency is the hard part and has a clean answer.**

Two births in the same group will race for the same `prev_hash`. Put a unique index on `(group_id, prev_hash)` and let the losing insert fail, then retry with a bounded attempt count. That is deterministic, testable, and gives you a negative test — which is exactly the kind of thing your codebase already does well.

**3.4 Roots, and how they become externally checkable.**

At an epoch boundary — every N events per group, or daily, whichever you prefer — compute a Merkle root over the ordered `row_hash` values in that range and store it in a `spawn_roots` row. Anchor that root through the path you already have: `netlify/functions/simpleproof-anchor.ts` and `src/lib/ots`. Do not build a new anchoring mechanism.

State the limitation honestly, because the prior Security assessment already did: OpenTimestamps attests that a digest existed by a time. It says nothing about whether the tree is correct or whether the mother was authorised. That is the signature's job.

**3.5 The proof has to be exported at birth, because the leaf dies.**

This is the consequence that makes the design work or fail. A leaf that has been reaped cannot later ask the server for its own proof. So the birth response must return the leaf's event id, its row hash, its parent's hash, and the epoch reference its proof will be built against. The leaf, or more usefully its steward, keeps those four values. Anyone with the log can then rebuild the path and verify it against an anchored root.

**3.6 Expiry, and the order of operations.**

Add `expires_at` to `nostr_identity_bindings`. My recommendation is a nullable column where a null means permanent — that keeps adults and Bot-Mother herself permanent by default — and a `NOT NULL` requirement for anything born as `offspring`. That single constraint is what turns your role vocabulary into a life-span policy.

The reaper's order of operations matters more than its code. Emit the tombstone event *first*, then revoke the delegations, then flip the status. If the process dies halfway, the log already says the leaf was due to expire and its authority is already gone. The reverse order can leave a live authority with no record of why.

**3.7 Where the clock lives.**

This is the architectural decision I cannot make for you, and it is decision five below. Three real options.

A Hermes Bot routine calling a Satnam endpoint over NIP-98 is the option that literally satisfies "expiry enforced from the durable tier", because Hermes cron is the durable tier you already run and the requirement came from that framing. Its cost is that Satnam's correctness then depends on a Hermes gateway being up.

A Netlify scheduled function keeps the clock on the same platform as the rest of the server code and removes the Hermes dependency. Its cost is that it collides with `S9`, which is gap `G-11`.

Postgres `pg_cron` inside Supabase would be the most robust and is the only option where the database enforces its own invariants. Whether the extension is available on your project tier is unverified and I will not assert it.

My recommendation for the demo is the Hermes routine, because it proves the property you actually named, with the Netlify scheduled function as the production hardening step so that Satnam does not depend on a laptop. Whichever is chosen, the reaper must be idempotent, must claim rows with a lease so two reapers cannot double-emit, must never trust the leaf, and must write its own audit row.

**3.8 The split-brain guard.**

Block's Buzz discovered this the expensive way: one identity running in two places produced duplicate replies and double billing, and their fix was a guard at the spawn point rather than the stop point. Your reaper must do the same. Revoking authority and marking the row is not enough if a leaf process is still alive and still holds a local key. The guard belongs where a leaf would start or resume, and the presence check should be treated as advisory evidence rather than a precondition for revoking.

**3.9 What I am deliberately not doing.**

I am not changing `parent_binding_id` or its `ON DELETE SET NULL`. That behaviour is correct for operational deletion and changing it is a migration risk you do not need. Instead the spawn log becomes the authoritative lineage record and the foreign key becomes a convenience index. That resolves `G-02` without touching a working schema.

---

## 4. Work packages, owners and gates

**WP-0 — Current-state re-verification. Owner: Engineering-Lead. Dispatchable now.**

Re-run the test suite, typecheck, build and the twelve invariants, capturing output paths rather than asserting results. Re-derive which of the eighteen live-gate conditions have actually closed since 2026-10-08, and confirm the banner state of `008` through `011` and the committed state of `012` through `014`. Gate: evidence report with real output, no inherited claims.

**WP-1 — Spawn-log schema and canonicalisation specification. Owner: Engineering-Lead, Security plan-review.**

Migration `015` draft plus a written canonicalisation and chain specification, including the concurrency rule and the retry bound. Gate: Security plan verdict before implementation.

**WP-2 — Threat model. Owner: Security-Agent. Runs parallel with WP-1.**

Attacks to answer explicitly: rewriting the chain, truncating the tail, forging a birth without the parent's key, replaying a signature across groups or tenants, suppressing a tombstone, DoS against the reaper, split-brain on expiry, and compromise of a parent's key. Gate: verdict with findings ledger.

**WP-3 — Implementation of the spawn log and proof export. Owner: Implementation-Agent.**

Depends on WP-1 and WP-2. Gate: handoff to QA with build and test evidence, no self-certification.

**WP-4 — Implementation of expiry, the reaper and the durable routine. Owner: Implementation-Agent, DevOps-Release for the routine.**

Depends on WP-1. Gate: handoff to QA.

**WP-5 — The two-property proof harness. Owner: Test-QA-Agent.**

Two leaves, one killed by timer mid-task, asserting that lineage is provable after death and that expiry revoked authority from the durable tier without leaf cooperation. Gate: independent verdict, PASS, PASS-WITH-CONDITIONS or FAIL.

**WP-6 — Security gate on the implementation. Owner: Security-Agent.**

Independent of WP-5. Gate: verdict on the delivered diff.

**WP-7 — Live application and deployment. Founder-only actions plus DevOps-Release under explicit authorisation.**

Blocked by the live gate and by every decision in section 7. No agent performs the credential, environment, or migration-apply steps.

---

## 5. Dependency map and sequence

WP-0 stands alone and can run immediately. WP-1 and WP-2 run in parallel once WP-0 reports. WP-3 and WP-4 run in parallel once WP-1 clears and WP-2 has no blocking finding. WP-5 follows both. WP-6 follows WP-5 and is deliberately independent of it. WP-7 is the founder's sequence and nothing upstream of it authorises it.

The critical path is WP-0 to WP-1 to WP-3 to WP-5. Nothing on that path requires Marmot, FROSTR threshold signing, Bitcoin, or eCash. That is the point of doing it this way: the two properties are proven on Hermes and Supabase alone, and every protocol decision stays open while you learn whether your lineage model actually holds.

---

## 6. Routing and modality

Every work package here is text-only, Tier 0 under the multimodal routing policy, with no visual source and no visual deliverable. No escalation is justified and the local vision path is irrelevant. The roster routing is Engineering-Lead for WP-0 and WP-1, Security-Agent for WP-2 and WP-6, Implementation-Agent for WP-3 and WP-4, Test-QA-Agent for WP-5, and DevOps-Release for the routine in WP-4 and the gated deployment in WP-7.

Each dispatch brief will carry the absolute path of this file, the plan id, the artifact output directory, a checkpoint file named before the first command, and the requirement that the return states either completed-with-evidence or incomplete-at-step-N. No dispatch proceeds against an unstated path.

---

## 7. Decisions I need from you

**1. What is the demo test?** I searched the planning and docs trees and found a reference to a five-beat NFC demo plus threshold proof, but nothing I can confidently identify as the test you mean. A design built to my reading of your intent rather than to your actual test is wasted work. Give me the file path or the acceptance criteria.

**2. Does `satnamd` get version control first?** The Bot-Mother runtime at `C:\Users\ov1kn\satnamd` is not a git repository, per the 2026-09-28 review. I would not put a live test on top of an unversioned runtime. Options are to initialise a repo with a first backup commit, or to consciously accept the risk in writing. My recommendation is the former, before anything else in this plan.

**3. Do you lift the `DO NOT APPLY` banners on `008` through `011`?** The Bot-Mother tables cannot exist in any live database until you do, and that is condition `C6`. This is founder-only and it is the hard precondition for the live test.

**4. Which live-gate conditions are actually closed?** Eighteen were open on 2026-10-08. `012` through `014` appear to close the read-posture and append-only items in code. I have not seen a record for the rest. WP-0 re-derives this, but if you already know which are closed, say so and I will scope WP-0 down.

**5. Where does the clock live?** Hermes Bot routine, Netlify scheduled function, or Supabase `pg_cron`. My recommendation is the Hermes routine for the demo because it proves the property as stated, with a Netlify scheduled function as the production path so Satnam does not depend on your laptop.

**6. Do you amend `S9`?** All eight Netlify Functions are in use and `S9` caps them at eight. A reaper endpoint needs either a repurposed function, an amended invariant with a security review, or a home outside Netlify. My recommendation is a ninth function with `S9` amended to nine and the amendment reviewed — the cap was a discipline, not a law, and a silent workaround is worse.

**7. Do `offspring` bindings get a mandatory `expires_at`?** My recommendation is yes, mandatory for offspring and nullable for adults, so that the life-span rule is enforced by the database rather than by whoever remembers.

**8. Do you authorise the roster to start?** WP-0 can start immediately and needs nothing from the above. WP-1 and WP-2 need answers 1 and 3. If you say go, WP-0 dispatches now and WP-1 and WP-2 follow on your answers.

---

## 8. Risks and blockers

The blocking risks, in order: the demo test is undefined, so design cannot converge; `satnamd` is unversioned, so a live test rests on a runtime with no recovery; the bot tables are bannered, so no live test can run; and the live gate is partially unverified, so "ready for production" is currently an assertion rather than a finding.

The design risks, in order: canonicalisation drift silently breaking the chain; concurrency producing forks if the unique-index retry is not implemented; the reaper's ordering leaving authority live with no tombstone; and split-brain if the guard is placed at the stop rather than the start.

The honest scope risk: this is a real change-group in a production-adjacent repo that is simultaneously going through a greenfield database replacement. Adding a migration and a new endpoint during that window increases the blast radius of the existing gate. I would sequence the database work first and land the spawn log immediately after, not concurrently, unless you want them combined.

---

## 9. Handoff checklist

Before any dispatch: this file's absolute path in the brief, the plan id, the artifact output directory under `planning\2026\10-october\21-plan-bot-mother-lineage-expiry-bridge\`, a checkpoint file created before the first command, the modality classification, and the two-failure branch rule acknowledged.

Before any gate message: commit evidence stated or explicitly absent, findability record with the retrieval check performed, deletion disposition for anything removed, and preserved artifacts named for anything non-regenerable.

Before any live step: founder authorisation recorded in the current task, the live gate re-derived, and the credentials touched by no agent.

---

## 10. What has not happened

No subagent has been dispatched. No commit was created. No database was contacted, no credential read, no migration applied, no relay touched. No file in the Satnam source tree was modified. The only writes are this file, its companion, and a session log in this folder. The three files read for prior state were read read-only.

I have deliberately not started WP-0 without your word, because running a full test suite and build inside a repository that is four days from a production gate is a decision with a blast radius, and it is yours rather than mine.

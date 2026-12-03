---
type: plan
date: 2026-10-21
project: satnam-v0.2
status: active
tags: [bot-mother, spawn-log, expiry, bunker, manifest-hash, work-order, satnam-v0.2]
plan_id: 22-plan-bot-mother-lineage-expiry-build
---

# Work Order — Bot-Mother lineage and expiry build

Founder-authorised 2026-10-21 in the current task. This is the single canonical work order for the change-group. Every role reads this file rather than a restated brief.

**Authority:** the founder instructed these four changes by name. That instruction authorises the design, the code changes, the migration draft, and local commits at a passed gate. It does **not** authorise: applying any migration to any database, lifting the `DO NOT APPLY` banners on `008`–`011`, pushing to any remote, creating or switching branches, touching credentials, deploying to Netlify, or any live testing.

**Predecessor analysis in the same planning tree:** `../21-plan-bot-mother-lineage-expiry-bridge/00-capability-verification-and-gap-analysis.md`, `01-orchestration-plan-and-bridge-design.md`, `02-evidence-verdict-lineage-and-clock.md`. The evidence verdict supersedes the earlier design where they differ — specifically, expiry is already enforced at the decision point in the bunker, and what is missing is the record.

---

## 1. Objective

Make four changes that together make Bot-Mother lineage provable and leaf expiry visible, with the smallest safe diff.

## 2. The four changes, in scope

**C-1 — `expires_at` on the binding.** Add `expires_at timestamptz` to `nostr_identity_bindings` in a new migration `015`. Nullable means permanent. The design must state whether `offspring` bindings require a non-null value and justify the choice; the prior recommendation was mandatory for offspring, optional for adults. Include an index if the query pattern warrants it.

**C-2 — Decision-point expiry check in the bunker's shape.** The founder has confirmed the bunker **should read `delegated_authority`**. Extend the existing `src/lib/nip46/bunker.ts` expiry gate so that signing authority is refused when: the pairing has expired (existing behaviour, do not regress), the delegation row is absent, revoked, or past `expires_at`, or the binding row is not `active` or is past its `expires_at`. Match the existing house style exactly — typed reason strings, the check positioned at the same point in the sequence, and the SEC-008 rule that an **unparseable** date is treated as expired. Do not add a user-facing approval prompt on any expiry path.

**C-3 — Tombstone in the spawn log.** Introduce the minimal append-only `spawn_events` table and write two event types: `birth` and `tombstone`. Each row commits to the previous row's hash within its group. The tombstone is written when a binding is expired, revoked or suspended, and by a lazy sweep on next touch rather than by a scheduler. No Merkle roots, no anchoring, no reaper in this change-group — those are deferred and must be listed as deferred.

**C-4 — `manifest_hash` idiom applied to births.** Apply the canonical-payload hashing pattern already proven in `src/lib/nip-skl/skill-registration.ts` to the birth payload, so each `birth` event carries a `spec_hash` over a canonical serialisation of what the child was authorised to be. The canonicalisation must be named explicitly in the design. Reuse the existing pattern; do not add a dependency.

## 3. Explicitly out of scope

No Merkle root computation, no OTS or NIP-03 anchoring, no scheduled reaper, no Netlify scheduled function, no new Netlify function, no change to `parent_binding_id` or its `ON DELETE SET NULL`, no lifting of `008`–`011` banners, no live database contact, no migration apply, no push, no branch creation, no credential handling, no Netlify deployment, no live test.

## 4. Constraints that bind the design

`S8` caps production dependencies at twenty-two and all are used — **no new dependency**. `S9` caps Netlify Functions at eight and all are used — **no new function**. `S1` forbids any key-material column. `S10` requires NIP-98 verification on every function. Migrations follow the house convention recorded at the head of `010`: forward-only `BEGIN`/`COMMIT`, `CREATE TABLE IF NOT EXISTS`, named constraints with an abbreviation prefix, `COMMENT ON` for tables and key columns, service-role-only RLS with the `request.jwt.claims` policy shape, `REVOKE` from `anon, authenticated`, no down-migration.

The migration set is **not idempotent**; `015` inherits that and must be a clean single ordered pass.

`015` depends on `010`, which is still bannered. The design must state this dependency plainly. It does not unblock it.

## 5. Roles, sequence and gates

**G1 — Design.** Engineering-Lead produces the design. Output: `01-design-engineering-lead.md` in this folder. No code.

**G2 — Security design review.** Security-Agent reviews G1 against the analysis, the constraints, and the threat model. Output: `02-security-design-verdict.md`, verdict APPROVE, APPROVE-WITH-CONDITIONS, or REJECT. Conditions must be actionable.

**G3 — Implementation.** Only after G2 passes. Implementation-Agent executes the approved design verbatim on the current branch, local commit only at the gate. Output: `03-implementation-report.md` plus the code and `database/migrations/015_*.sql`.

**G4 — Security implementation review.** Independent of G3's self-report. Output: `04-security-implementation-verdict.md`.

**G5 — QA and DevOps review.** Test-QA-Agent verifies against the acceptance criteria below with its own runs and returns PASS, PASS-WITH-CONDITIONS or FAIL. DevOps-Release-Agent reviews the migration's deployability, ordering and rollback posture without deploying. Output: `05-qa-verdict.md` and `06-devops-review.md`.

**G6 — Steward close-out.** Repository-Steward records the close-out, verifies commit evidence and findability, and writes `07-closeout.md`.

## 6. Acceptance criteria

The design is acceptable only if all of these hold, and QA must test each one independently.

An expired `delegated_authority` row cannot sign, and the refusal carries a typed reason rather than a generic error.

A revoked `delegated_authority` row cannot sign.

An absent `delegated_authority` row cannot sign.

A binding whose `expires_at` has passed cannot bind or sign.

A binding whose status is not `active` cannot sign.

An unparseable `expires_at` is treated as expired, matching SEC-008.

A `birth` writes exactly one `spawn_events` row carrying a `spec_hash` and a `prev_hash` that matches the prior row in its group.

A tombstone is written when a binding is expired or revoked, and is written at most once per binding per lifecycle termination.

Two concurrent births in one group cannot both claim the same `prev_hash`; the loser fails deterministically rather than corrupting the chain.

The existing pairing-expiry behaviour in the bunker is unchanged and its tests still pass.

No new production dependency and no new Netlify function.

`npm run typecheck`, `npm test` and `npm run build` pass, with output captured as evidence.

## 7. Non-negotiable working rules for every role

Create the checkpoint file before the first command, at `checkpoint-<role>-<date>.md` in this folder, and update it after every completed step.

State every artifact's absolute path in the return, and state commit SHAs or state that none was created.

Never claim a test, build or typecheck result you did not run; paste the real output or its saved path.

Never touch a credential, a `.env` file, a live database, a relay, or a remote.

If blocked, return INCOMPLETE-AT-STEP-N with the checkpoint path rather than a bare failure.

## 8. Open questions the design must answer, not defer

Whether `offspring` expiry is mandatory or optional, with a reason.

Which canonicalisation is used for `spec_hash`, named explicitly.

Where exactly in the bunker sequence the delegation and binding checks sit relative to the existing pairing, presence and method checks, and why that order is correct.

What the lazy tombstone trigger point is, and what happens if a row is never touched again.

Whether `spawn_events` is service-role-only like `010` and `011`, and what that means for a browser-side proof later.

How the chain avoids a second writer, given `S10` and the single-writer posture.

## 9. Decision surface for the founder

The design may return one or more of these. They stop the chain and come back as decisions rather than being resolved by an agent.

Mandatory versus optional offspring expiry, if the design cannot justify one on present evidence.

Any proposal to exceed `S8` or `S9`.

Any need to lift a banner or apply a migration to proceed.

Any change in shape to the approach rather than detail.

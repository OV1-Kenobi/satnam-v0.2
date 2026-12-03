---
type: review
date: 2026-10-21
project: satnam-v0.2
status: awaiting-founder-review
tags: [founder-decision, bot-mother, bunker, expiry, lineage, proof-surface, satnam-v0.2]
plan_id: 22-plan-bot-mother-lineage-expiry-build
---

# Founder Decision Surface — Bot-Mother lineage and expiry build, after G2

The chain has run G1 (design) and G2 (security design review). G2 returned APPROVE-WITH-CONDITIONS and stopped the build. This file is the four decisions it needs from you before the design can be revised and G3 opened.

Nothing here is an agent's call. Each item states the question, the options with what each actually means, and a recommendation.

One thing to read first, because it governs everything else: **your instruction "the bunker should read `delegated_authority`" cannot be satisfied in the bunker you were probably thinking of.** The client-side bunker in the PWA has no database client at all, and the authority tables are service-role-only with explicit revocation from the browser roles. On top of that, the client bunker does not know which binding or group a signing request belongs to — its pairing state carries no binding identifier and no group identifier. So it cannot address the row it would need to check. That is a structural fact, not a missing feature.

---

## Decision 1 — Which bunker is the enforcement point?

This is the decision that changes what "done" means for C-2, so it comes first.

There are two artefacts named "bunker" in your system. The **client bunker** at `src/lib/nip46/bunker.ts` is a pure function with no database access, and it is currently not called from production anywhere — only from its own tests. The **daemon bunker** at `C:\Users\ov1kn\satnamd\src\lib\bunker.ts` is the one that actually holds the signing key and makes the real sign-or-deny decision, and it is server-side, so it could hold a database credential.

**Option A — record the daemon bunker as the authoritative enforcement point and open a separate change-group for it.** This change-group keeps C-2 as a tested client-side pre-check with its limitation stated plainly. The daemon work becomes its own gated effort later, and it needs four things this change-group does not authorise: a database client and service-role credential inside `satnamd`, a change to the `Capability` object so it carries the group and delegation it belongs to, a fail-closed policy for what happens when the database is unreachable at signing time, and its own security review in that repository. Note the consequence of that last point: the daemon would then hold both the registrar secret key and the service-role key, which is a materially larger blast radius than it has today.

**Option B — treat the client pre-check as though it were enforcement.** This delivers the stated security property only against an honest client. A modified client does not defeat the check, it simply does not run it. The acceptance criteria would be marked met against the wrong layer.

**Option C — drop C-2 from this change-group entirely** and ship only C-1, C-3 and C-4. The record work lands; expiry enforcement waits for the daemon work. This is the smallest diff and the least risk, but it means an expired leaf can still act until the daemon gate is done.

**Recommendation: Option A.** It preserves the useful part of the work now, states the limitation honestly rather than overclaiming, and puts the real enforcement where the key is. Option B I would not do under any circumstances because it records a security property that was not delivered. Option C is defensible if you want the smallest possible change before the live test, but it leaves the expiry hole open for longer.

---

## Decision 2 — What lifetime does an offspring get by default?

The design makes `expires_at` mandatory for offspring bindings and optional for adults, enforced by a database constraint rather than a form field. That much is settled and I agree with it. What is not settled is whether there is a default.

Your own codebase refuses to invent a lifetime for a delegation — `binding-payload.ts` says so explicitly and makes the caller supply one — so inventing one for a child would be inconsistent.

**Option A — no default.** The call site must supply an explicit expiry for every offspring, and the database refuses an offspring with none. The UI can offer preset buttons (an hour, a day, a week) without any of them being the silent default.

**Option B — a named default,** for example twenty-four hours, applied when the caller supplies nothing.

**Option C — a default by role or by task class,** for example short for task leaves and longer for research leaves.

**Recommendation: Option A.** It costs one extra required field at birth and it keeps the policy visible at the moment the decision is made. Option B quietly makes every unconsidered birth a one-day identity, which is a policy you did not choose. Option C is worth doing later once you know what leaf classes actually exist.

---

## Decision 3 — Does the proof surface belong in this change-group?

This is the decision that determines whether you actually get what you asked for.

As designed, this change-group produces an **operator-verifiable audit log**. A human with database access can read the chain, verify the hashes, and see that a birth happened and when. It does **not** produce a **leaf-provable lineage**, because the leaf has no read access to the table, cannot query it, and is not given anything at birth that it could later present.

The predecessor design had this right and the current design dropped it: the proof has to be handed to the leaf at birth, **because the leaf dies and cannot come back for it later**. The birth response currently returns the expiry, a sequence number and a row hash — one of the four values that would be needed, and a hash the leaf has no way to check against anything.

**Option A — add the export-at-birth surface.** The birth response returns the event identifier, the row hash, the parent's hash and the epoch reference. No new read policy, no new table access, no new credential. The leaf or its steward keeps four values and anyone with the log can later verify the path. This is a small addition to a response your write path already builds.

**Option B — add a read action plus a row-level read policy** so a leaf can query its own lineage later. Larger, needs its own security review, and it partly defeats the point because the leaf is not meant to outlive the task.

**Option C — accept the audit log and restate the objective** to say the record is operator-verifiable only.

**Recommendation: Option A.** It is the smallest change that preserves the entire point of the change-group, and it costs almost nothing because the values already exist at write time. Option C is honest but leaves you with a record that cannot answer the question you started with, which was whether a leaf's descent survives the leaf.

---

## Decision 4 — Do you want the security findings written to the Company OS ledger?

G2 recorded nineteen findings under plan-local identifiers in the verdict file. Nothing was written to the Company OS lesson ledger or decision log, because that is a durable-store write that requires your direction.

**Option A — leave them plan-local** in the verdict file, where they are already complete and traceable.

**Option B — direct a close-out merge** so they become numbered ledger entries.

**Recommendation: Option A for now.** The findings are fully recorded and will be re-checked at G4 anyway. A ledger merge is better done once, at close-out, than twice.

---

## What happens when you answer

On your answers I return the design to Engineering-Lead for revision against the twelve G2 conditions, and G2 re-checks it before G3 opens. The twelve conditions are design revisions, not implementation work: C-2's status stated correctly and the permissive path removed from the default argument; the snapshot action authorised or dropped per Decision 1; a reproducible rendering rule for every hashed column; the sweep forbidden from tombstoning an unborn binding; `bot_delegate` refusing a dead delegatee; a per-domain string grammar that admits real relay URLs; `spec` given a write-path allowlist; the foreign-key and trigger interaction declared; the completion path bound to the request; two ambiguous acceptance criteria restated; the verifier asserting connectedness; and the canonicalisation standard named accurately.

Three of those deserve your attention because they are the ones that would have produced a false record rather than a broken one. The design as written would have written a **permanent false tombstone** for a child that was still being born, because the draft state and the terminal state are both `suspended` and a concurrent sweep cannot tell them apart — and once written it could never be corrected or replaced. The design's `created_at` hashing has **no rendering rule**, so every row would fail its own verification. And `spec` as designed is an unconstrained content store that could hold a secret permanently and undeletably, which your `S1` invariant would not catch because `S1` checks column names, not contents.

---

## Two corrections I owe you from my own earlier work

The G2 review contradicted two things I told you, and both corrections are mine to own.

`C:\Users\ov1kn\satnamd` now has a `.git` directory. My earlier finding that the Bot-Mother runtime is not under version control appears to be stale. The security review did not inspect its history, remotes or depth, so I am not claiming it is fully under control — only that the specific finding I repeated twice is no longer accurate as stated.

Satnam has 21 production dependencies against a cap of 22, not 22 against 22. My work order said "twenty-two and all are used"; that was wrong by one and the design caught it. There is one slot of headroom.

There is a third, smaller error: my work order said the design must answer eight open questions. It lists six. The design answered all six and added the two it found implied.

---

## Process note

The G2 reviewer disclosed that it created its checkpoint file after three read-only commands rather than before the first command, which is a deviation from the working rule in the work order. It disclosed the deviation rather than correcting it quietly, which is the right behaviour. It is a process defect, not a finding, and it is recorded so it is not repeated.

---
type: review
date: 2026-10-21
project: satnam-v0.2
status: awaiting-founder-review
tags: [founder-decision, close-out, banner, apply-authority, ci, qa-conditions, satnam-v0.2]
plan_id: 22-plan-bot-mother-lineage-expiry-build
---

# Founder Decision Surface — Close-Out

The implementation chain is complete and both downstream gates have run. QA returns PASS-WITH-CONDITIONS. DevOps returns NOT READY. This file is what those two results require from you.

The code itself is sound enough that neither gate found a Critical or a High. What stops the change-group is not the code — it is a contradiction in your own records about whether a gate is open, and a missing record that would authorise the new migration.

---

## Decision 1 — Your own records disagree about whether the 008–011 gate is open

This is the first thing to settle because everything downstream depends on it.

`planning\2026\10-october\08-plan-supabase-schema-replacement\founder-decisions-2026-10-08.md` at D5.2 states that the gate on migrations `008`–`011` **is lifted**.

Four things contradict that. The four migration files still carry `DRAFT FOR REVIEW ONLY — DO NOT APPLY — DO NOT PROMOTE WITHOUT FOUNDER GATE` in their headers. `docs/DEPLOYMENT.md` at line 87 says the banner must be lifted before apply. The existing test suite asserts the banners are still present, so a lift would fail a test. And the G4 security verdict records `010`'s banner as remaining.

So two authoritative-looking records say opposite things, and a reader can reach either conclusion honestly.

**Option A — the gate is lifted**, and the 2026-10-08 record governs. Then the file banners are stale documentation and must be corrected in a gated edit, together with the test that asserts them, and `DEPLOYMENT.md`.

**Option B — the gate is not lifted**, and the later papers and the file state govern. Then the 2026-10-08 D5.2 record is wrong or was superseded and must be corrected in writing.

**Recommendation: B, then A as a separate explicit step.** The file banners and the test are the stronger evidence of what was actually intended, because they were written to be enforced rather than recorded. But whichever you choose, one of the two records is wrong and should be corrected in the same action — because a gate whose state cannot be read from the file that carries it is the failure mode this programme has spent all day avoiding.

---

## Decision 2 — Nothing authorises `015`

`015` is itself bannered. No record anywhere — not the work order, not the G2c or G2d verdicts, not the 2026-10-08 decisions — names `015` for apply authority. So even if Decision 1 resolves in favour of lifting the old gate, the new migration still has no authorisation.

**Option A — extend whatever lifting action you take at Decision 1 to cover `015` explicitly**, naming it in the record.

**Option B — hold `015` separately** and authorise it as its own bounded decision after its pre-apply check runs.

**Recommendation: A, with the pre-apply check as a condition of the same record.** One authorisation that names all five migrations is cleaner than two, and the pre-apply check is the evidence the authorisation should rest on anyway.

---

## Decision 3 — The pre-apply checklist cannot be executed as written

DevOps found two defects in the very checklist that is supposed to prove the migration before it touches a database.

The dependency chain in step 10(a) names `008, 013, 011, 014, 010`. But `011` and `010` both require `groups` from `002` and `update_updated_at_column()` from `001`, and neither is in the list. The chain dies at its fourth element, and an operator following it would then log a failure against a healthy prerequisite.

Worse, the assertion list is enumerated by prefix — "every `se_*` and `da_*` CHECK" — and the headline constraint of this entire change-group is `nib_offspring_expiry_required`. It is a `nib_*` constraint. It, its companion, and `idx_nib_expiry` are asserted nowhere. **The checklist would pass with the headline rule missing.**

This is fixable and should be, before anyone runs anything.

**Recommendation: fix both before the apply decision.** It is a documentation change to a checklist, not a code change, and it is the difference between a pre-apply check and a ritual. I would also add the positive controls DevOps named: that `service_role` is still permitted after the revocation, and that the deferrability assertion runs inside a real transaction, because a deferred and an immediate constraint raise the same error in autocommit.

---

## Decision 4 — Two acceptance criteria have no executed test

QA verified nine of twelve criteria with its own runs. Two have none.

**Criterion 8, the tombstone write.** The sweep is executed by no test. The failure-injection facility built for the concurrency path is dead code — its existence is the footprint of the missing case.

**Criterion 9, concurrent births.** No executed test claims the same predecessor; it rests on unexecuted SQL.

Criterion 4 is executed for signing and unexecuted for binding.

**Option A — accept them as unproven** and close the change-group with that recorded plainly.

**Option B — build the two missing tests** before close-out.

**Recommendation: B.** These are the two headline properties of the change-group. Lineage that survives an ephemeral leaf and expiry that is visible both depend on the tombstone firing and the chain not forking. Closing with them unproven means the two things you built the record for are asserted rather than demonstrated.

---

## Decision 5 — A genuine defect QA found that nobody else did

The replacement-reason requirement is enforced by a read *before* the RPC, while the write defaults to `'superseded'`. Two concurrent requests can therefore supersede a delegation and label it a routine rotation without the operator ever choosing that reason — which defeats exactly the distinction D-2 exists to create.

**Option A — fix it** by moving the reason requirement into the SQL function so it is enforced atomically.

**Option B — accept it** with a recorded residual, noting that it requires concurrent same-delegatee writes.

**Recommendation: A.** It is the second time in this programme that a requirement enforced by a read has failed under concurrency, and the fix is in the same function that already carries the supersession logic.

---

## Decision 6 — CI has never run on this code, and the first push is predicted red

Nineteen commits are unpushed, so GitHub Actions has never seen any of this work. DevOps predicts the first push fails on the new code: `register-identity.ts` around line 2002 contains the standalone word `proof` inside a `console.error(`, which invariant `S11` matches. The pattern is deliberately crude — it flags a variable name — and the fix is to reword the message.

This has a larger implication worth naming. Because the local invariant checker is fail-open in two independent ways, **CI is the only place those twelve invariants are genuinely enforced.** So the first push is not a formality; it is the first real execution of the security invariant layer against this change.

**Recommendation: fix the log string, then push and get CI green on `ubuntu-latest` before any apply.** The push is yours to authorise, and so is the decision to treat a red first push as information rather than as a problem.

---

## What is genuinely done

Five implementation slices, one remediation slice, seven commits, 2,087 tests passing, lint and build clean, both security gates approving in substance. The chain caught, across the day: a permanent false-tombstone path, a digest that stopped committing to its predecessor while every test passed, an assurance rung awardable on no evidence, an unauthorised cross-tenant read, a self-referencing foreign key that made every rotation fail, a SUN grammar that was half a real tag, a `row_version` with no column, a relay-hint validation landing after the write, and a pre-apply checklist that would pass with its headline constraint unasserted.

That is a good day's work by any measure, and none of it required the code to be wrong in an obvious way.

---

## Recommended order of operations

Answer Decision 1 and 2 first, because they gate everything. Then I fix the checklist, the log string and the replacement-reason race, build the two missing tests, and route the result back through QA and Security for a final confirmation. Then the Repository Steward closes out with the corrected records.

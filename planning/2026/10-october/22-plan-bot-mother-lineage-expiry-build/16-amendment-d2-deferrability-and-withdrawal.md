---
type: plan
date: 2026-10-21
project: satnam-v0.2
status: active
tags: [amendment, d2, supersession, foreign-key, withdrawn, satnam-v0.2]
plan_id: 22-plan-bot-mother-lineage-expiry-build
---

# D-2 Amendment — Deferrable Self-Reference and Withdrawal Semantics

Founder-directed 2026-10-21 in the current task. This amends the D-2 supersession objects in `09-design-final-engineering-lead.md` and `13-design-patch-engineering-lead.md`. Where this file and those disagree, this file governs.

Both changes were found by the WP-A implementer, which stopped rather than inventing a resolution. Both are recorded here because they change an object the G2c gate approved.

---

## B1 — The self-foreign-key becomes deferrable

**The defect.** The design specifies `delegated_authority.superseded_by` as a self-referencing foreign key with a plain, non-deferrable constraint. The `da_supersede_and_insert` function updates the superseded row to point at `v_new_id`, then inserts the row carrying that id in the next statement.

PostgreSQL checks immediate constraints at the end of each statement. The update therefore fires its foreign-key check before the referenced row exists, raising `23503` on every call. Since the ordinary rotation case is the primary purpose of D-2, the function could never have completed.

**The amendment.** The self-reference is declared `DEFERRABLE INITIALLY DEFERRED`. The constraint is then checked at commit, by which time both statements have run and the referenced row exists. `ON DELETE RESTRICT`, every index, every check and the function body are unchanged.

**Why this is a correction rather than a decision.** The design's intent — point the old row at its successor, then create the successor — is unambiguous and correct. Only the constraint's timing was wrong. Deferring it implements the stated intent; changing the sequence would not.

**What must not change.** The column stays `ON DELETE RESTRICT`. The deferred constraint must still refuse a dangling reference at commit. A test must pin both: that a rotation succeeds, and that a reference to a non-existent successor is still refused at commit.

---

## B2 — The function refuses withdrawal

**The defect.** `da_supersede_and_insert` accepted `p_reason = 'withdrawn'`, which the design defines as the operator ending the authority without a replacement. But the function inserts a successor unconditionally. A withdrawal therefore left the old row asserting there is no successor while a live successor existed for the same delegatee — the precise ambiguity D-2 exists to eliminate.

**The amendment, as directed: Option A.** The function refuses `'withdrawn'` with a typed error and writes nothing. Withdrawal becomes its own path in a later change-group, where it can be built as a revoke-only operation with no insert.

**Why refusal rather than a new branch.** Adding a revoke-only branch widens a function the security gate has just approved, and the gate approved it for a replace-with-successor contract. Refusal narrows the contract, cannot write a wrong row, and leaves the distinction intact: `'superseded'` means replaced, `'revoked'` means ended by compromise, and withdrawal is deferred rather than mislabelled.

**What must be stated in the migration.** That `'withdrawn'` is not supported by this function, what error it returns, and that withdrawal is deferred. A reader must not conclude that withdrawal is supported because the vocabulary contains the word.

---

## Consequences for WP-A

The migration gains the deferrability clause and the withdrawal refusal. The two vault lines, the fifty-five migration assertions and the three vault tests already written stand as they are. The slice is re-dispatched from its checkpoint.

Nothing else in the design changes. `expires_at`, `spawn_events`, the append-only objects, the partial unique index, the supersession marker columns and the twelve-member commitment are unaffected.

---

## One evidence correction carried alongside this amendment

The WP-A return reported "All 12 invariants passed, exit code 0". That result was hollow on this host, for the reason set out in `15-explainer-windows-vacuity-caveat.md`. Gate language from here should say "invariants verified in CI on `ubuntu-latest`" rather than "invariants pass", until the checker is made fail-closed and given a canary.

---
type: plan
date: 2026-10-21
project: satnam-v0.2
status: active
tags: [amendment, r-wpb-1, row-version, migration-015, read-back, satnam-v0.2]
plan_id: 22-plan-bot-mother-lineage-expiry-build
---

# R-WPB-1 Closure — `row_version` becomes a column

Founder-directed 2026-10-21 in the current task. Amends migration `015`, committed at `e3329db` and still unapplied.

---

## The problem

`row_version` is a member of the hashed spawn row. The published `row_hash` composition covers it, and the design states it exists so that a future change to the member set is a new version with a new digest domain.

Migration `015` has fourteen columns and `row_version` is not among them. A verifier rebuilding a row from stored columns therefore cannot obtain a value that the hash commits to. WP-B handled this correctly by requiring the field explicitly with no default, so a wrong value fails loudly as `row-hash-mismatch` rather than verifying wrongly — but the field had no source.

This matters because third-party read-back verification is the entire point of the chain. A record that can only be verified by the process that wrote it is an audit log with extra steps.

---

## The decision

**Add the column.** `row_version` is added to `spawn_events` as a small integer, not-null, constrained to the value `1` for this version, with a comment stating that a future version bump requires a new digest domain and a widened constraint rather than a silent default.

`015` is committed but has never been applied to any database, so the cost is one column and one constraint now rather than a migration of live rows later. This is the option that makes read-back verification real. The alternatives — a documented constant, or version-trial parsing — either orphan prior rows at the first version bump or add complexity to solve a problem a column removes.

---

## What must accompany it

The verifier must read `row_version` from the column rather than being told it, and a test must prove a row with a version other than the stored one fails rather than verifying under the current rule.

The operator checklist must gain the constraint to its apply-step assertions, since a CHECK on a new column is a database fact no text assertion can prove.

The commit message and the migration header must record that this is a founder-directed amendment closing R-WPB-1, so the Steward's close-out can trace it.

---

## What this does not change

No other column changes. The twelve-member commitment, the append-only objects, the chain constraints, the supersession objects and the `expires_at` additions are untouched. `row_version` is a spawn-row member and is unrelated to the credential's `cred_version`, which WP-E correctly kept separate.

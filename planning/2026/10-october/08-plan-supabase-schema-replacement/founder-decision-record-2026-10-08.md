---
type: decision-record
date: 2026-10-08
project: satnam-v0.2
status: active
tags: [founder-decision, greenfield-supabase, schema-replacement, mission]
---

# Founder Decision Record — Greenfield Supabase + Four Adopted Practices (2026-10-08)

Recorded by the Orchestrator from the founder's instruction in the current task. No live action is authorized or taken by this record; it captures the decision so the plan can be revised against it.

## Decision 1 — The v0.2 database will be greenfield

Founder statement, 2026-10-08: no migration script was ever run for the v0.2 migrations on Supabase, because the previous version is still running there. The founder will delete that project — nothing but testing was ever done and there are no users — so the v0.2 database will be created fresh and empty.

Effects on the plan:

1. The "replace the leftover" question is resolved. There is no legacy schema to reconcile against and no first-version data to preserve. Migrations `001` through `011` are applied once, in order, to a NEW empty Supabase project. The drop-vs-additive choice recorded in the plan is moot: it is a clean fresh apply.

2. No live pre-check of the OLD database's applied state is needed, because the old project is deleted. The pre-check becomes: confirm the NEW project is truly empty and has the Supabase role set before applying.

3. Preserve artifact: the old project is founder-deleted, which is a destructive action on a non-regenerable surface under LRN-2026-071. The founder's basis is that it holds only testing data and no users. Recommendation recorded for the founder's call: a final `pg_dump` of the old project before deletion is cheap insurance; if the founder is content that nothing there matters, no preserve is required. This is the founder's decision alone.

4. The two confirmed code/schema mismatches are NOT fixed by going greenfield. They are properties of the shipped code versus the committed migration DDL, independent of any existing database: migration `002`'s `issuer_registry` columns do not match `netlify/functions/issuer-registry.ts`, and the code selects `pubkey` from `username_reservations` while migration `001` defines `reserved_by_pubkey` and no `pubkey`. Both remain and must be reconciled before go-live.

5. The migration set is not idempotent (unguarded `ADD CONSTRAINT`, `CREATE POLICY`, `CREATE TRIGGER`). A greenfield single ordered pass is the intended application and does not require idempotency for the first apply, but any re-run or partial apply would fail; the rehearsal must establish the exact pass.

## Decisions 2–5 — Four practices adopted by the founder (answers to the lesson candidates)

1. Perform a functional smoke test of every shipped read and write path, not just a shape diff — adopted.

2. Re-verify the inherited "dead code / unreachable branch" characterization at the code-path level rather than inheriting it — adopted.

3. Make migration rehearsals role-faithful (anon, authenticated, service_role present) so `REVOKE` and RLS assertions are genuinely exercised — adopted.

4. The invariant-checker / Windows vacuity caveat (a checker that shells out to Unix `grep`/`find` and swallows errors passes vacuously on Windows) — acknowledged.

These are folded into the revised plan as binding requirements.

## Status

Planning record only. No database was contacted, no credential handled, no migration run, no commit made. The revised plan and the code-reconciliation change plan are produced by the Engineering-Lead; a Security re-review follows before any founder go on live application.

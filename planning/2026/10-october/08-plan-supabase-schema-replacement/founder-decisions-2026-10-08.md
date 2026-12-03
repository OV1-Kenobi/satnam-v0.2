---
type: decision-record
date: 2026-10-08
project: satnam-v0.2
status: active
tags: [founder-decision, live-gate, answers, satnam-v0.2, read-posture, append-only]
---

# Founder Decisions — Live Gate Answers (2026-10-08)

Recorded by the Orchestrator from the founder's instruction in the current task. These are the durable written records the Security plan review (conditions C-RP-1 and C-RP-2) required before migrations `013`/`014` may be implemented.

## D1 — Reconciliation change-group

Decision: Option A — authorize the change-group through the standard loop. Status: DELIVERED. Plan, Security plan review, implementation (commit `2ab71bb`), independent QA (PASS-WITH-CONDITIONS), and Security re-review (APPROVED-WITH-CONDITIONS) are all complete. The two shipped-code/schema mismatches are reconciled in code; the applied-shape and functional proofs are carried to the founder-executed rehearsal.

## D2 — Delete the old Supabase project; create the greenfield project

Decision: acknowledged, founder will do (founder-manual). Recommendation recorded: take a final `pg_dump` of the old project first (Security condition C18), or record a written decline, given the founder states it holds only testing data and no users.

## D3 — Push

Decision: Option B — push after the reconciliation fixes land. The fixes are now committed locally (`2ab71bb`); the push itself remains a founder action.

## D4 — Netlify wiring and environment switchover

Decision: acknowledged. Founder-manual in the Netlify dashboard; the environment variables must point at the NEW greenfield project (Security condition C13).

## D5 — Data-posture choices

Decision: Option A — adopted as recommended. In writing, that is:

1. Read posture: service-only for the public-read tables. This ENACTS the decision the read-posture migration `013` requires; condition C3 is resolved by this record, and C12 is satisfied in form by the named migration.
2. "DO NOT APPLY" gate on migrations `008`-`011`: adopted — the gate is lifted, to be applied as part of the greenfield set `001`-`014`.
3. Append-only enforcement on `sign_event_audit`: adopted — a `BEFORE UPDATE OR DELETE` trigger that raises (condition C10), with the two named foreign-key cascade consequences (`groups` ON DELETE CASCADE; `delegated_authority` ON DELETE SET NULL) acknowledged: while armed, deleting a group or a delegation is blocked rather than silently erasing audit rows; no shipped code deletes either.

Two sub-items the Security review surfaced: CONFIRMED by the founder 2026-10-08 ("confirm both"), and enacted in migration `013` at commit `0f65ee8`:

- The `nip05_public_read` rider: DROP — the NIP-05 document is served by the service-role function, so no DB-level anon read is needed. Enacted: `nip05_public_read` is dropped with the other seven.
- The `REVOKE` belt-and-braces (condition C-RP-5): ADD — enacted as eight `REVOKE ALL ON TABLE ... FROM anon, authenticated` statements mirroring the `007`/`010`/`011` precedent, with `service_role` excluded.

## D6 — Reconcile `docs/DEPLOYMENT.md`

Decision: yes. A separate documentation-only change-group to correct the stale section 3.2 to match the migrations. Queued; it should be executed after `013`/`014` land so the document reflects the final schema set `001`-`014`.

## Status

Planning records only. No database contact, no credentials, no live action. Migrations `013`/`014` are IMPLEMENTED and committed locally at `0f65ee8`; independent QA returned PASS-WITH-CONDITIONS and the Security re-review returned APPROVED-WITH-CONDITIONS (both carrying the applied and functional proofs to the founder-executed rehearsal). The two sub-items above are confirmed and enacted. Remaining founder actions: the execution-level sequence (pg_dump, project recreation, role-faithful rehearsal, push, Netlify environment switchover), a reinforced `C6` declaration naming the exact target project, and the queued D6 documentation change-group.

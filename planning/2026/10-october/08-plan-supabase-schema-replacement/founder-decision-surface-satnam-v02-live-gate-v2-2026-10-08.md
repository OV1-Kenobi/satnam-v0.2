---
type: review
date: 2026-10-08
project: satnam-v0.2
status: awaiting-founder-review
tags: [founder-decision, live-gate, greenfield-supabase, reconciliation, netlify, satnam-v0.2]
---

# Founder Decision Surface v2 — Satnam v0.2 Live Gate (2026-10-08)

Prepared by the Orchestrator, 2026-10-08. This supersedes the v1 decision surface, now that you have made the database greenfield. It is self-contained: every decision below states the question, the options, and a recommendation, and does not require opening another document.

## What changed since v1

Your greenfield decision removed the risky half of the database work: there is no legacy schema to reconcile, no first-version data to preserve on the database side, and the drop-versus-additive question is gone. What remains is code, not data. Two confirmed code-versus-schema mismatches would break shipped functions the moment migrations `001` through `011` are applied to the new database, so they are now the real go-live blocker. The revised plan is at `C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\10-october\08-plan-supabase-schema-replacement\supabase-schema-replacement-plan-v2-2026-10-08.md`, the reconciliation plan is at `C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\10-october\08-plan-supabase-schema-replacement\schema-code-reconciliation-plan-2026-10-08.md`, and the security verdict on both is at `C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\10-october\08-plan-supabase-schema-replacement\supabase-schema-replacement-security-verdict-v2-2026-10-08.md`.

## Decision 1 — Implement the two reconciliation fixes (the go-live blocker)

The question is whether to authorize a bounded code change-group that does two things: it adds a new migration `012_issuer_registry_reconciliation.sql` that reshapes the `issuer_registry` table to the columns the shipped `netlify/functions/issuer-registry.ts` actually reads and writes, and it changes two lines in `netlify/functions/register-identity.ts` so the username-reservation check reads `reserved_by_pubkey` instead of the non-existent `pubkey`. Without both, applying the schema leaves the issuer endpoint desynchronized and every registration failing closed with a server error.

Option A is to authorize the change-group through the standard loop (change plan, security plan review, implementation, independent QA, security re-review). Option B is to hold. The recommendation is Option A. Security has already plan-reviewed both fixes and found each sound in the direction chosen — the issuer table fix is a migration because the shipped function is the table's only consumer, and the reservation fix is a code change because the schema name is the correct one and a second consumer already uses it. This is a code change, so it stops at the protected surface and needs your authorization to implement.

## Decision 2 — Delete the old Supabase project and create the greenfield one

This is founder-manual. The recommendation is to take a final `pg_dump` (schema plus data) of the old project before deleting it, as cheap insurance — the security review makes this condition C18, or a recorded written decline. You have stated the old project holds only testing data and no users, so a decline is defensible; the dump is simply recoverability you cannot get back afterward.

## Decision 3 — Push the local commits

The question is when to push local `master` (currently nine commits ahead of `origin/master`) to `https://github.com/OV1-Kenobi/satnam-v0.2.git`. Option A is to push now (safe; the secret scan is clean); Option B is to push after Decision 1's fixes land so the remote's first v0.2 state is coherent. The recommendation is Option B for coherence, though either is acceptable.

## Decision 4 — Wire Netlify and switch the environment variables

The question is when to create or link the Netlify site and set its environment variables. Security added condition C13: the environment variables (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_ANON_KEY`, and the `VITE_*` set) must be pointed at the NEW project, or the deployed application will never use the migrated database. These are credentials and account actions, so the step is founder-manual in the Netlify dashboard. The recommendation is to wire Netlify after the greenfield project exists and Decision 1's fixes are deployed.

## Decision 5 — Three data-posture choices

The first is the read posture for the public-read tables. Option A is service-only wherever no shipped public read path exists, and tightening the two NFC mirror tables (the security recommendation); Option B is to keep a documented public-read set. The recommendation is Option A, service-only. Note that enacting it requires a named migration that drops the public-read policies the committed migrations create (condition C12), or the recommendation is inert.

The second is lifting the "DO NOT APPLY" banner on migrations `008` through `011` (condition C6), which is required in writing before any apply.

The third is append-only enforcement for the `sign_event_audit` table (condition C10): the recommendation is a `BEFORE UPDATE OR DELETE` trigger that raises, rather than relying on application-only enforcement.

## Decision 6 — Reconcile the stale deployment document

The question is whether to authorize a separate documentation-only change-group to fix `C:\Users\ov1kn\Documents\satnam-v0.2\docs\DEPLOYMENT.md` section 3.2, whose hand-applied SQL block is stale and is the likely origin of both code/schema mismatches. The recommendation is yes, as its own gated change-group. (Note the security review found that same old block is the authoritative record of the correct column types for `issuer_registry`, so it should be mined for the fix, then corrected.)

## The safety envelope (conditions C1–C18)

The security review approves the plans and the two fixes as designed, but blocks the LIVE APPLY until these close. In plain terms: the two fixes land (C1, C2, with the `012` precision riders C12c); a founder read-posture decision is made and enacted by a named migration (C3, C12); the rehearsal is role-faithful and the posture is decided before its baseline (C5, C5b); the `008`–`011` promotion gate is lifted in writing (C6); the applied shape is recorded (C7); the S1 assertion rests on direct evidence, not the Windows-vacuous checker (C8); the append-only decision is made (C10); the credential boundary holds (C11); the Netlify environment switchover is included (C13); a carried low hardening item is addressed (C14); two functional unknowns are decided before the schema freezes (C15, C16); an assertion is extended (C17); and the old-project `pg_dump` is taken or declined (C18).

## What remains founder-only

The push (Decision 3), the old-project deletion and new-project creation (Decision 2), all database credentials, the Netlify environment variables (Decision 4), the `pg_dump`, and any live migration apply are founder-only actions. No agent performs them.

## Recommended sequence

First, authorize and run Decision 1's reconciliation change-group through the standard loop. Second, take the `pg_dump`, delete the old project, and create the greenfield project. Third, confirm the new project is empty and role-faithful, run the role-faithful rehearsal with the fixes applied, and smoke-test every shipped read and write path. Fourth, apply migrations `001` through `012` to the new project and verify. Fifth, push and wire Netlify with the environment variables pointed at the new project. Sixth, reconcile the deployment document. Each step reports back before the next one needs your go.

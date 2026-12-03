---
type: review
date: 2026-10-08
project: satnam-v0.2
status: awaiting-founder-review
tags: [founder-decision, live-gate, netlify, supabase-schema, push, satnam-v0.2]
---

# Founder Decision Surface — Satnam v0.2 Live Gate (2026-10-08)

Prepared by the Orchestrator, 2026-10-08. This is the single decision surface you asked for: the push, the Netlify wiring, and the Supabase schema replacement, each with its question, its options, and a recommendation, all readable here without opening another document. Every consequential item is still yours to authorize in writing; nothing below has been executed.

## Where things stand

The Satnam v0.2 repository at `C:\Users\ov1kn\Documents\satnam-v0.2` is clean and committed, with local `master` nine commits ahead of `origin/master` and nothing behind. Its state picture is in the map at `C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\10-october\08-review-satnam-v02-state-catchup\satnam-v02-repository-state-map-2026-10-08.md`. The Supabase schema replacement plan is at `C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\10-october\08-plan-supabase-schema-replacement\supabase-schema-replacement-plan-2026-10-08.md`, and its security review is at `C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\10-october\08-plan-supabase-schema-replacement\supabase-schema-replacement-security-verdict-2026-10-08.md`. The net position: the code is ready to push, the hosting is a founder click-path, and the database work is plan-approved but explicitly blocked from live application until eleven safety conditions close.

## Decision 1 — Push the nine local `master` commits to `origin/master`

The question is whether to push the nine local commits now sitting on `master` in `C:\Users\ov1kn\Documents\satnam-v0.2` to the GitHub remote `https://github.com/OV1-Kenobi/satnam-v0.2.git`. The nine commits contain the Claim and Foundry UI, the leftover cleanup (mock and dead-flag removal), and the planning records; a security-side secret scan over the committed change-set is clean.

Option A is to push now. Option B is to hold the push until after you review the database decisions below. The recommendation is Option A, because the push is the single prerequisite for wiring Netlify, it exposes nothing sensitive, and it makes the work recoverable off this machine. This is a live, externally visible action and I have not performed it; it needs your explicit go.

## Decision 2 — Wire Netlify to the v0.2 repository

The question is whether to create the Netlify site and connect it to `https://github.com/OV1-Kenobi/satnam-v0.2.git`, with the build settings `netlify.toml` already declares (build `npm run build`, publish `dist`, functions `netlify/functions`), and to set the site's environment variables in the Netlify dashboard. Three things must be true first: the push in Decision 1 must be done; a site must be created and linked; and the environment variables (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `NIP05_DOMAIN`, and the feature-flag variables) must be set. Those environment-variable values are credentials and account actions, so this step is founder-manual in the Netlify dashboard — no agent will handle the keys.

Option A is to proceed with the Netlify wiring after the push. Option B is to hold hosting until the database work in Decision 3 is settled, so the first live deploy points at a database whose schema matches the deployed code. The recommendation is Option B with the ordering folded in: do the push now (Decision 1), do the Supabase schema work's pre-check and rehearsal (Decision 3), then wire Netlify so the first deploy lands against a known-good database rather than the stale one. If you prefer to stand up a preview sooner, Option A is safe as a dry pointer, but the site will not function until the schema matches.

## Decision 3 — Supabase schema replacement (the substantive one)

The question is how to bring the live Supabase database, which still carries the first-version shape, up to the v0.2 schema defined by the committed migrations `001` through `011` in `C:\Users\ov1kn\Documents\satnam-v0.2\database\migrations\`. The plan and its security review have done the work; what remains is your approval to proceed and four specific choices.

The first choice is whether to approve the plan to proceed to its two mandatory safety steps: a read-only pre-check that reads the live database's actual applied schema (this is what resolves the contradiction between the doc saying "first-version" and two migration headers saying they were already applied out of band), and a disposable-copy rehearsal that applies the migrations to a throwaway database and smoke-tests every shipped read and write path. Option A is approve those two steps only — no live change — and report back. Option B is hold entirely. The recommendation is Option A, because both steps are non-destructive on the live database and they are the only way to know the real starting state.

The second choice is the semantics of "replace": Option A is the bounded clean-slate path, which drops five named first-version tables and rebuilds, and is the only path that guarantees a match to the committed schema; Option B is the additive path, which tries to layer the migrations over what exists. The plan's own finding is that the additive path cannot work as written, because the migrations are not idempotent — they use unguarded `ADD CONSTRAINT`, `CREATE POLICY`, and `CREATE TRIGGER`, so an additive re-apply fails at migration `001`. The recommendation is Option A, the bounded clean-slate path, executed only after a verified restorable `pg_dump` snapshot of the live database exists.

The third choice is the application method. The options are the manual Supabase SQL editor (what the deployment doc describes), the `supabase db push` command-line path (which requires a database password and therefore credential handling), or a new CI step (which would be a workflow and dependency change). The plan recommends manual, founder-executed, one migration file at a time; the security review concurred. The recommendation is Option A, manual and founder-executed one file at a time, because it keeps every credential in your hands and makes each step observable and reversible. No agent will touch a database credential or open `.env`.

The fourth choice is the read posture for the public-read tables and the two NFC mirror tables. The security review recommends service-only access wherever no shipped public read path exists (which is all of them, since the functions use the service-role key), and tightening the two NFC mirror tables to service-only. Option A is to accept that recommendation; Option B is to keep a documented public-read set. The recommendation is Option A, service-only, since it is the narrower and safer posture.

Two Medium findings must be resolved before the rehearsal, because they would otherwise break shipped functions the moment the schema is applied. The first is that migration `002` defines `issuer_registry` with columns that do not match the shipped `netlify/functions/issuer-registry.ts`, so applying `002` leaves the issuer endpoint desynchronized; the fix is a reconciling migration `012` or your written acceptance that the endpoint is non-functional after apply. The second is that the code selects a `pubkey` column from `username_reservations` that the target schema does not have (it has `reserved_by_pubkey`), so every registration would fail closed with a server error after apply; the fix is a reconciling migration or a code correction, verified in the rehearsal. The recommendation is to fix both with a reconciling migration `012` before the rehearsal, so the rehearsal tests the shape that will actually ship.

One further gating item: migrations `008` through `011` each carry a "DO NOT APPLY" banner from their drafting session. Applying them live requires you to lift that promotion gate in writing. The recommendation is to lift it only after the pre-check, the reconciling migration, and the rehearsal all pass.

## Decision 4 — Reconcile the stale `docs/DEPLOYMENT.md` schema section

The question is whether to fix `C:\Users\ov1kn\Documents\satnam-v0.2\docs\DEPLOYMENT.md` section 3.2, whose hand-applied SQL block is headed "4 retained tables" but creates five and matches neither the repo schema nor the migrations. Option A is to authorize a separate bounded documentation change-group to rewrite that section to match the committed migrations; Option B is to leave it and treat migration application as the only source of truth. The recommendation is Option A, as a separate documentation-only change-group with its own gate, because leaving a stale schema in the deployment guide is how the first-version shape got applied in the first place.

## The safety envelope (security conditions C1–C11)

The security review passes the plan as a planning artifact but blocks any live apply until eleven conditions close. In plain terms, they require: reconciling or accepting the two code/schema mismatches above; a founder decision on public-read posture; a pre-check that counts rows per-table rather than in one fragile query; a rehearsal environment that has the real Supabase roles so the access rules are actually exercised; your written lifting of the `008`–`011` promotion gate; a recorded picture of the actual applied shape including any divergences; an S1 assertion based on direct evidence rather than the invariant script (which passes vacuously on Windows); a snapshot verified restorable plus confirmed backup retention; an append-only decision for the `sign_event_audit` table; and the credential boundary reaffirmed. None of these is a defect in the plan; they are the terms on which a live apply becomes safe.

## What remains founder-only

The push (Decision 1), the Netlify site creation and environment variables (Decision 2), the database pre-check and any apply (Decision 3), and the database credentials throughout are founder-only actions that no agent may perform. The three artifacts produced today — this decision surface, the plan, and the security verdict — sit on disk uncommitted; the Repository Steward can fold them in at your next commit boundary on instruction.

## Recommended sequence

Push first, then approve the pre-check and rehearsal and let them report the true starting state, then fix the two mismatches with a reconciling migration, then rehearse green, then decide the live apply with the snapshot in place, then wire Netlify, then reconcile the deployment doc. Each step reports back before the next one needs your go.

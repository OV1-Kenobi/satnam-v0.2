---
type: plan
date: 2026-10-08
project: satnam-v0.2
status: awaiting-founder-approval
tags: [supabase-schema, migrations, deployment-gate, rls-posture, live-database, satnam-v0.2]
---

# WP-EL-SUPABASE-SCHEMA-01 — Plan: Bring the Live Supabase Database to the Satnam v0.2 Schema

Prepared by the Engineering Lead, 2026-10-08. This is a plan for your review and approval. It executes nothing: no database was contacted, no credential was opened or handled, no migration was run, and no file in the satnam repo was changed. Every claim below either cites a file I read in full or is labelled as something still to be verified.

Repository under review: `C:\Users\ov1kn\Documents\satnam-v0.2`, branch `master`, commit `e31bd39` (9 commits ahead of `origin/master`). One note on that pin: the state map you gave me as the starting picture (`C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\10-october\08-review-satnam-v02-state-catchup\satnam-v02-repository-state-map-2026-10-08.md`) was written at commit `7cb91ff`; that package's own artifacts were subsequently committed as `e31bd39`. The difference is the state-map commit itself, not drift in the code or migrations. All migration and config reads below are from the working tree at `e31bd39`, whose migration files are unchanged from `7cb91ff`.

Companion file for this package: the checkpoint at `C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\10-october\08-plan-supabase-schema-replacement\checkpoint-engineering-lead-2026-10-08.md`. This plan is the second artifact in the same folder.

---

## 1. Objective, and the exact decision this plan supports

The objective is a bounded, reviewable way to bring the LIVE Supabase database — the one the deployed Netlify functions write to — from whatever shape it has today to the shape the repository's committed migrations define, so that live testing can begin without the application and its database disagreeing about the schema.

The repository's committed schema is the eleven SQL files in `C:\Users\ov1kn\Documents\satnam-v0.2\database\migrations\`, named `001_v2_schema.sql` through `011_bot_audit_log.sql`. I read every one in full. They are committed in Git. The database those files describe has never been applied by anything in the repository: I confirmed with my own eyes that the only CI workflow, `C:\Users\ov1kn\Documents\satnam-v0.2\.github\workflows\ci.yml`, runs exactly four jobs (the S1–S13 security invariants, a TypeScript typecheck, the Vitest suite, and the production build) and contains no migration, `psql`, or `supabase db push` step; that `C:\Users\ov1kn\Documents\satnam-v0.2\netlify.toml` contains no migration step (its only Supabase mention is `https://*.supabase.co` inside the Content-Security-Policy browser connection allowlist); and that `C:\Users\ov1kn\Documents\satnam-v0.2\package.json` has no database or migration script. A repository-wide file search also found no `supabase/` directory anywhere — the only path with "supabase" in it is `netlify\functions\_lib\supabase-client.ts`, which is the client library, not a migrations tree.

Separately, `C:\Users\ov1kn\Documents\satnam-v0.2\docs\DEPLOYMENT.md` is stale with respect to the repository. Its section 3.2, "Run the Schema Migration", still instructs a reader to paste a hand-written SQL block into the Supabase SQL editor, and that block is headed "Satnam v2 Schema — 4 retained tables". The block actually creates five tables, and the shape it creates does not match migrations 001 through 011. That document fix is treated as a separate bounded change-group later in this plan (section 10) and is not edited here.

The decision this plan supports is therefore: whether and how to apply migrations 001 through 011 to the live database, what "replace the leftover" should mean for data that already exists, which application method to use, and what must be true before anything touches the live database. The plan recommends; you decide. Applying migrations to the live database is a founder-gated live action, stated plainly in section 11.

---

## 2. The migration inventory, and the table count

The inventory below is the schema as the eleven committed files actually define it. The table count the earlier inventory established is 22 tables in total: 20 that must stay server-side and 2 that are mirror candidates. That 20/2/22 count comes from `C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\09-september\30-plan-relay-data-architecture\wp-eval1-data-inventory.md`, and it counts applied plus committed-draft migrations; the two mirror candidates are `agent_profiles` (display fields only) and `issuer_registry` (metadata only). For the purpose of this plan, all 22 tables are live-schema targets, because the mirror split is a future read-path design, not a reason to omit a table now.

Migration 001, `C:\Users\ov1kn\Documents\satnam-v0.2\database\migrations\001_v2_schema.sql`. It creates four tables: `nip05_identifiers`, `lightning_addresses`, `rate_limits`, and `username_reservations`. It also creates the shared helper function `update_updated_at_column()` and the utility function `cleanup_expired_reservations()`, adds the constraints and indexes on those four tables, enables row-level security on all four, and creates the first four RLS policies. It has no dependency on any other migration; everything else depends on it.

Migration 002, `C:\Users\ov1kn\Documents\satnam-v0.2\database\migrations\002_groups_agents_whitelist.sql`. It adds the `domain` column (and its format constraint) to the two 001 tables, then creates seven tables: `groups`, `group_members`, `group_invitations`, `agent_profiles`, `agent_spend_policies`, `agent_delegation_constraints`, and `issuer_registry`. It enables row-level security on all seven and creates their policies. It depends on 001, both for the `update_updated_at_column()` trigger function it reuses and because it alters the two 001 tables.

Migration 003, `C:\Users\ov1kn\Documents\satnam-v0.2\database\migrations\003_separate_group_agent_nip05.sql`. It creates four tables: `group_nip05_identifiers`, `group_lightning_addresses`, `agent_nip05_identifiers`, and `agent_lightning_addresses`. It depends on 002 for the `groups` and `agent_profiles` foreign keys. Critically, this is the one migration whose tables do not survive: migration 004 drops all four. So 003 contributes four tables that are created and then removed, and a partial application that stops between 003 and 004 leaves four tables the final schema does not want.

Migration 004, `C:\Users\ov1kn\Documents\satnam-v0.2\database\migrations\004_unified_subdomain_categorizer.sql`. It creates no tables. It converts `nip05_identifiers` and `lightning_addresses` to the unified categorizer: it adds `subdomain_prefix` (constrained to `my`, `our`, `agent`) and `root_domain` (whitelisted to `satnam.pub`, `openagents.com`, `sovereignhybridcompute.com`), backfills them, drops the old `domain` column and its constraint, adds `is_imported` to `lightning_addresses`, replaces the unique index with `idx_nip05_unique_per_categorizer` on `(username, subdomain_prefix, root_domain) WHERE is_active = true`, and drops the four 003 tables with `DROP TABLE IF EXISTS ... CASCADE`. It depends on 001, 002, and 003. In the final schema, `nip05_identifiers` and `lightning_addresses` are the only NIP-05 and Lightning directory tables — there is no separate group or agent directory table. This is the "our" = group/family, "my" = individual human, "agent" = agent model.

Migration 005, `C:\Users\ov1kn\Documents\satnam-v0.2\database\migrations\005_nip98_seen_events.sql`. It creates one table, `nip98_seen_events` (the NIP-98 replay-dedupe store, keyed on the auth event id, roughly five-minute retention). Its row-level security is enabled with NO policies, which is the stricter posture: only the service-role key can read or write it. It has no dependency on the other migrations.

Migration 006, `C:\Users\ov1kn\Documents\satnam-v0.2\database\migrations\006_group_member_consent.sql`. It creates no tables. It adds the `status` column (`active` or `invited`) to `group_members`, grandfathers existing rows to `active`, and adds an index. It depends on 002.

Migration 007, `C:\Users\ov1kn\Documents\satnam-v0.2\database\migrations\007_shared_rate_limiting.sql`. It creates one table, `rate_limit_counters`, plus the atomic `increment_rate_limit(...)` function that the Netlify rate-limit adapter calls. Row-level security is enabled with no policies; `EXECUTE` is revoked from the public and granted to `service_role`. It has no dependency on the other migrations.

Migration 008, `C:\Users\ov1kn\Documents\satnam-v0.2\database\migrations\008_nfc_issuer_and_counters.sql`. It creates three tables: `nfc_issuer`, `nfc_cards`, and `nfc_backups`. No key material is stored (the IssuerKey and card keys live only in the satnamd Vault). This file carries a "DRAFT FOR REVIEW ONLY — DO NOT APPLY" header even though it is committed. It enables row-level security and, as committed, proposes public read on the two discovery mirrors (`nfc_issuer`, `nfc_cards`) and service-role-only on `nfc_backups`. That public-read choice is the RLS open item in section 9. It has no dependency on the other migrations.

Migration 009, `C:\Users\ov1kn\Documents\satnam-v0.2\database\migrations\009_frost_mfa_bindings.sql`. It creates one table, `frost_mfa_bindings`, the link between a FROSTR share and an NFC card, with the `threshold <= participants` check, service-role-only RLS. It depends on 008, because `nfc_card_id` references `nfc_cards(id)`. It also carries a "DRAFT FOR REVIEW ONLY" header.

Migration 010, `C:\Users\ov1kn\Documents\satnam-v0.2\database\migrations\010_bot_identity_and_delegation.sql`. It creates the helper predicate `text_array_all_match(...)` and four tables: `nostr_identity_bindings`, `delegated_authority`, `role_grants`, and `approval_policies`. It is service-role-only on all four (the founder-ratified resolutions of 2026-09-29 are present in the committed copy: the `UNIQUE (group_id, action_kind)` constraint, the partial unique index `idx_apol_active_unique` on the active row, and the `apol_threshold_within_approvers` check). It depends on 002 for the `groups` foreign keys and on 001 for the trigger function. It carries a "DO NOT APPLY — DO NOT PROMOTE WITHOUT FOUNDER GATE" header.

Migration 011, `C:\Users\ov1kn\Documents\satnam-v0.2\database\migrations\011_bot_audit_log.sql`. It creates one table, `sign_event_audit`, the append-by-intent record of sign-event allow/deny decisions, with a `bigserial` primary key, the rule that a denial must carry a reason and an allow must not, defensive guards against an `nsec1` string in its free-text columns, service-role-only RLS, and a delegation foreign key that is `ON DELETE SET NULL` so audit evidence survives a delegation deletion. It depends on 010 (the `delegated_authority` foreign key) and on 002 (the `groups` foreign key). It also carries a "DO NOT APPLY" header.

The ordering dependencies, stated as a single sequence: 001 first; then 002; then 003; then 004 (which removes the 003 tables); then 005, 006, 007 in any order after 002; then 008; then 009 after 008; then 010 after 002 and 001; then 011 after 010. The committed filenames sort in exactly this order, which is why they are applied by numeric prefix.

One property of these files matters a great deal to section 3 and I state it here rather than bury it. The files are NOT idempotent. Several of them use `CREATE TABLE IF NOT EXISTS`, which is safe to re-run, but 001, 002, 008, 009, 010, and 011 each contain at least one unguarded `ALTER TABLE ... ADD CONSTRAINT`, unguarded `CREATE POLICY`, or unguarded `CREATE TRIGGER`. A second application over a database that already has any of those objects fails at the first unguarded statement (for example, 001 will fail with "constraint already exists" on `nip05_pubkey_hex_format`). Each file is wrapped in its own `BEGIN; ... COMMIT;`, so a failure aborts that one file cleanly rather than half-written — but it still aborts, which is why "just re-run them" is not a valid additive strategy. Migrations 004, 005, 006, and 007 are the exception: 004 deliberately drops before it adds, and 005–007 have no policies or constraints that collide, so those four are effectively re-runnable.

---

## 3. The core semantics question — what "replace the leftover" should mean

This is a founder decision, stated first as the question and then with the two options and my recommendation.

The question: when we say "replace the leftover", do we mean option A — drop the old schema and create a clean v0.2 schema in its place — or option B — apply migrations 001 through 011 additively and idempotently on top of whatever is already present, so nothing existing is dropped?

Option A, drop and recreate. Risk profile: it is the simplest way to guarantee the final schema exactly matches the repository, and it is the fastest to reason about. Against a live database that currently carries first-version data, however, it destroys that data. The first-version tables would be dropped and recreated empty. If any row in them is not regenerable — a username a person has already claimed, a lightning address, a rate-limit history, an issuer registration — that row is gone. Recovery is only possible from a database snapshot taken beforehand. Option A is therefore only safe under two conditions that must both be proven, not assumed: the pre-check in section 5 must show the first-version tables hold no non-regenerable data (a pre-launch alpha could well satisfy this), and a verified snapshot of the whole database must exist before any drop.

Option B, additive. Risk profile: nothing is dropped, so nothing is lost to a destructive statement. But, as section 2 established, option B as literally stated ("apply 001–011 additively over whatever is present") cannot succeed against the first-version shape that `docs\DEPLOYMENT.md` §3.2 describes. The reason is concrete. Migration 001 begins with `CREATE TABLE IF NOT EXISTS nip05_identifiers`, `lightning_addresses`, `rate_limits`, `username_reservations`. If those tables already exist in the first-version shape, the creates are silent no-ops and the migration proceeds to `ALTER TABLE ... ADD CONSTRAINT`, which assumes the columns its own creates would have produced. The first-version `lightning_addresses` has a `lud16` column and no `lnurl_callback`, `min_sendable_msats`, `max_sendable_msats`, or `metadata_json`; migration 001 immediately adds `la_sendable_range CHECK (min_sendable_msats > 0 ...)`, which fails because `min_sendable_msats` does not exist. So option B does not merely risk a mismatch — it errors on the very first migration. Additive application is only meaningful once the pre-check proves the tables are either absent or already in the v0.2 shape.

My recommendation, with the reasoning about data loss. I recommend the standing disposition be Option B — never drop data-bearing objects — executed along whichever of three concrete paths the pre-check proves, because that is the only disposition that cannot silently destroy data:

The first path, which I expect to be the likely one given you described the live schema as "still carrying the first-version shape": the pre-check shows the first-version directory tables hold no non-regenerable data (pre-launch alpha, no real users). In that case the fastest safe route is the bounded clean-slate variant: drop only the named first-version tables (the five that `docs\DEPLOYMENT.md` §3.2 creates), leave everything else in the database untouched, then apply 001 through 011 in order. This is still Option A in mechanism, but scoped to five named tables rather than "the schema", and it is the only form of Option A I would recommend. It is conditional on the snapshot and on the founder confirming the data is disposable.

The second path: the pre-check shows 001 through 007 (or more) are already correctly applied — which is plausible given that the headers of 006 and 007 themselves say "applied OUT-OF-BAND by the founder against the operational Supabase project", and given that the earlier analysis at `...\wp0a-migration-drafts\wp0a-migrations-actual-state.md` records a founder correction that a 001–014 set had already run. In that case nothing is dropped; apply only the migrations the pre-check shows are missing, and verify the already-applied ones match the repository shape with the checks in section 8 before applying anything further.

The third path: the pre-check shows the first-version tables hold real, non-regenerable data AND the v0.2 shape is not yet present. Then neither A nor a naive B is acceptable, and the work stops and returns to you. The correct next step would be a new, separately-gated migration that maps the old columns to the new ones and transforms the data (for example, carrying `lud16` into `lnurl_callback`, or mapping `pubkey`/`ip_address`/`action` into `identifier`/`endpoint`), which is a different and larger piece of work than this plan covers.

Two things follow from this recommendation and I want them explicit so they are not discovered later. First, the literal reading of "replace" as "delete everything and start over" is not what I recommend, and under the standing deletion-disposition rule I will not execute a destructive reading of that word without your written confirmation of what survives — the wording is ambiguous and this plan resolves it by asking rather than by the most literal interpretation. Second, whichever path the pre-check selects is itself a founder decision before anything is applied; this plan does not choose the path on your behalf, it only recommends the logic above.

There is one more material finding I must surface, because it affects whether the target schema is even internally consistent. The repository's committed migration 002 defines `issuer_registry` with columns `issuer_pubkey`, `type`, `base_url`, and `added_by_pubkey`, but the repository's shipped function `netlify\functions\issuer-registry.ts` reads and writes `pubkey`, `about`, `capabilities`, `credential_types`, and `metadata` — and it is those later column names that the stale block in `docs\DEPLOYMENT.md` §3.2 actually creates. This is the DDL-versus-code mismatch the 2026-09-30 inventory recorded as RV2. The practical consequence for this plan is that applying the committed migrations as-is will produce an `issuer_registry` table that the shipped function cannot query, and it will be broken until a reconciling migration lands. This is not in the stated scope of this work package, but it means "bring the live database to the committed v0.2 schema" would, on its own, leave one shipped endpoint non-functional. I am flagging it as a decision and a dependency rather than silently expanding scope (see sections 6, 9, and 11).

---

## 4. The application-method decision

No application method exists in the repository today — that is a confirmed fact, not an inference (section 1). So this is a choice among three options that would each have to be created or performed manually.

The first option is manual application in the Supabase SQL editor, which is what `docs\DEPLOYMENT.md` §3.2 currently instructs. You paste each migration file's SQL and run it, one file at a time, in order. What each means: no new tooling, no new dependency, no credential handed to any agent, and you remain the single applier and the human gate for every file. Each file already begins with `BEGIN;` and ends with `COMMIT;`, so it commits or aborts as one unit. The weaknesses are that it is manual and not recorded automatically — you would need to keep a written note of which files have been applied — and that it depends on the pasted SQL being the exact file content.

The second option is the Supabase CLI, `supabase db push`, driven by you on your own machine against a linked project. What each means: it tracks applied migrations in a `supabase_migrations` table, so applied-versus-pending is recorded in the database rather than in a note. But it requires the project to be linked, which requires a database password or pooler connection string — a credential handled only by you, never by an agent — and it implies a new dependency (the Supabase CLI, not currently installed or declared) and a directory-layout change, because the CLI by default reads `supabase/migrations/` with timestamped filenames while this repository keeps `database/migrations/NNN_name.sql`; a `supabase/config.toml` migration-path setting or a mirrored directory would be needed. It would also create a `supabase_migrations` tracking table in the live database.

The third option is a CI step that applies migrations on push. I recommend against this one. It would add a workflow change and store a database credential in GitHub, and — more importantly — it would remove the human gate: any of the nine local commits currently ahead of `origin/master`, or any future push that happens to carry a migration file, would change the live database with no second approval. The earlier analysis at `...\wp0a-migrations-actual-state.md` §5 already adopted the rule that pushing migration files must be treated as a live database change; a CI auto-apply would contradict that rule's whole purpose.

My recommendation: manual, founder-executed, one migration file at a time, in the Supabase SQL editor (or in your own linked `psql` session), with a written applied-state record. The reasons are that it needs no new dependency, no CI change, and no credential in any agent session; it keeps you as the only actor who touches the live database; and it is the smallest safe change. The Supabase CLI is a reasonable future choice once you specifically want database-side tracking and are willing to own the credential handling and the directory-layout decision — but that is its own bounded package and its own Security review, not part of this one. CI auto-apply is not recommended.

On credentials, this is non-negotiable and applies to every option: the service-role key and any database password or pooler string are founder-only. No agent opens `.env`, requests those values, or handles them in any form. If the CLI path is ever chosen, you link and run it; the agent writes only the checklist and records the output you hand back.

---

## 5. Mandatory read-only PRE-CHECK — the step that must happen first

The state map and the 2026-09-30 inventory both record that the live database's actual applied state is unknown and cannot be established from the repository. The inventory marks this as RV9, a database-contacting check outside the task boundary. This check is itself live contact, so it stays founder-gated: this plan specifies exactly what to run and what to capture; it does not run it. The pre-check is read-only — every statement below reads catalogs, not data, and changes nothing.

Run these in the Supabase SQL editor against the live project (the editor runs with a privileged role, which is what makes the catalog reads complete). Capture the raw result of each as a file or screenshot.

The first query lists every table currently in the public schema:

```sql
select table_schema, table_name
from information_schema.tables
where table_schema = 'public'
order by table_name;
```

The second query lists every column, which is what distinguishes the first-version shape from the v0.2 shape:

```sql
select table_name, ordinal_position, column_name, data_type, is_nullable, column_default
from information_schema.columns
where table_schema = 'public'
order by table_name, ordinal_position;
```

The third query lists constraints, and it is how you confirm the unique and check constraints exist or do not:

```sql
select conrelid::regclass as table_name, conname, contype, pg_get_constraintdef(oid) as definition
from pg_constraint
where connamespace = 'public'::regnamespace
order by table_name, conname;
```

The fourth query lists indexes:

```sql
select tablename, indexname, indexdef
from pg_indexes
where schemaname = 'public'
order by tablename, indexname;
```

The fifth query reports whether row-level security is enabled on each table:

```sql
select relname as table_name, relrowsecurity as rls_enabled, relforcerowsecurity as rls_forced
from pg_class
where relnamespace = 'public'::regnamespace and relkind = 'r'
order by relname;
```

The sixth query lists the RLS policies, which is how you see the difference between the "public read" posture and the service-role-only posture:

```sql
select tablename, policyname, cmd, roles, qual
from pg_policies
where schemaname = 'public'
order by tablename, policyname;
```

The seventh query lists functions, which should show whether `update_updated_at_column`, `cleanup_expired_reservations`, `increment_rate_limit`, and `text_array_all_match` exist:

```sql
select proname, pg_get_function_identity_arguments(oid) as args, prosecdef as security_definer
from pg_proc
where pronamespace = 'public'::regnamespace
order by proname;
```

The eighth query checks for the S1 invariant — the presence of any key-material column — and is expected to return zero rows:

```sql
select table_name, column_name
from information_schema.columns
where table_schema = 'public'
  and column_name in ('encrypted_nsec','nsec','user_salt','private_key','secret_key');
```

The ninth query checks whether the four tables that migration 003 created and 004 dropped are present (they should not be in the final schema, but their presence tells you a partial legacy apply happened):

```sql
select table_name
from information_schema.tables
where table_schema = 'public'
  and table_name in ('group_nip05_identifiers','group_lightning_addresses','agent_nip05_identifiers','agent_lightning_addresses');
```

The tenth query checks whether the v0.2 target tables exist at all — this is the direct answer to "which of 001–011 is applied":

```sql
select table_name
from information_schema.tables
where table_schema = 'public'
  and table_name in (
    'nip05_identifiers','lightning_addresses','rate_limits','username_reservations',
    'groups','group_members','group_invitations','agent_profiles','agent_spend_policies',
    'agent_delegation_constraints','issuer_registry','nip98_seen_events','rate_limit_counters',
    'nfc_issuer','nfc_cards','nfc_backups','frost_mfa_bindings','nostr_identity_bindings',
    'delegated_authority','role_grants','approval_policies','sign_event_audit'
  )
order by table_name;
```

The eleventh query checks whether a Supabase CLI migration ledger exists (it is expected to error with "relation does not exist" if the CLI has never been used, which is itself a useful result):

```sql
select version, name, statements
from supabase_migrations.schema_migrations
order by version;
```

The twelfth, and the most important for section 3, establishes whether the first-version tables hold data. Row counts only — do not select row contents, to keep this within the maximum-privacy rule:

```sql
select 'nip05_identifiers' as table_name, count(*) as rows from public.nip05_identifiers
union all select 'lightning_addresses', count(*) from public.lightning_addresses
union all select 'rate_limits', count(*) from public.rate_limits
union all select 'username_reservations', count(*) from public.username_reservations
union all select 'issuer_registry', count(*) from public.issuer_registry;
```

What to capture, and where. Capture the raw output of every query above with a timestamp, as a text or CSV file, and write one short paragraph stating which of 001 through 011 this evidence shows are applied, which tables are missing, which tables have the first-version shape, and whether any first-version table holds rows. Store the schema metadata (table and column names, constraints, policies) in this task's planning folder: `C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\10-october\08-plan-supabase-schema-replacement\`. Keep any row counts and any data-bearing output local and out of Git — do not commit row-level information or data exports. The signature is the safety mechanism: this plan cannot select the section 3 path until the pre-check result exists.

---

## 6. Mandatory disposable-copy rehearsal

No live apply may happen until migrations 001 through 011 have been applied end-to-end to a throwaway database — a separate free-tier Supabase project, or a local Postgres instance in Docker that you operate. This is where the schema is proven before it is trusted.

The rehearsal runs in this order. First, build the disposable copy empty, and record it as the "clean baseline". Second, apply 001 through 011 in numeric order, one file at a time, capturing the output of each. Third, if the pre-check showed the first-version shape is present on live, also build a second disposable copy that first reproduces that first-version shape (using the SQL block in `docs\DEPLOYMENT.md` §3.2), then attempt 001 through 011 against it, and capture exactly where each fails — this is how the section 3 recommendation is proven rather than asserted. Fourth, run the full verification set from section 8 against the clean-baseline copy and capture the result; that captured output becomes the known-good reference that the live database will later be diffed against. Fifth, exercise the rollback drops from section 7 in the disposable copy only, and capture the result, so the reverse path is proven before it is needed.

The output of the rehearsal is the shape comparison: the exact `information_schema.columns` output for the clean v0.2 schema, saved as the reference file. Everything the live apply produces is compared against it.

Two boundaries on the rehearsal. It is founder-executed or founder-authorized, because it needs credentials and a database, both founder-only. And the disposable database is disposable by design; its deletion is not a governed deletion, but its SQL output is retained as evidence in the planning folder.

---

## 7. Rollback, and what is not reversible

None of the eleven migrations ships a down-migration section; they are forward-only, and the earlier review at `...\wp0a-migration-drafts\wp0a-migration-review.md` records that rollback for 008 through 011 was documented as "migration-down plus table-drop in a disposable copy only", never embedded as a DOWN block. So rollback is a manual set of statements, in reverse order, and it must be proven in the disposable copy first (section 6).

The per-migration reverse path, newest first. Migration 011 reverses by dropping `sign_event_audit`. Migration 010 reverses by dropping `approval_policies`, `role_grants`, `delegated_authority`, and `nostr_identity_bindings`, then the helper function `text_array_all_match(text[], text)`. Migration 009 reverses by dropping `frost_mfa_bindings`. Migration 008 reverses by dropping `nfc_backups`, then `nfc_cards`, then `nfc_issuer` (that order, because `nfc_backups` and `frost_mfa_bindings` reference `nfc_cards`). Migration 007 reverses by dropping `rate_limit_counters` and the `increment_rate_limit` function. Migration 006 reverses by dropping the `status` column and its index from `group_members`. Migration 005 reverses by dropping `nip98_seen_events`. Migration 004 is the hardest to reverse, because it dropped the four 003 tables and the `domain` column: reversing it means recreating those four tables and the `domain` column, which is possible but is a rebuild, not an undo. Migration 003 reverses by dropping its four tables. Migration 002 reverses by dropping the seven tables it created and the `domain` column and constraint it added. Migration 001 reverses by dropping its four tables and the functions and triggers it created.

The full-schema rollback, stated plainly: the only dependable way to undo an applied schema on a database that held data before the apply is to restore from the snapshot taken before the apply. The per-table DROP statements above reverse the schema, but they cannot bring back data that was transformed or a table that was dropped. Therefore the pre-apply snapshot is the real rollback, and it must be verified as restorable, not just taken.

What is NOT reversible, explicitly. Any row written after the snapshot cannot be recovered by the snapshot. If the bounded clean-slate path (section 3, first path) is chosen, the first-version table data is not recoverable except from the snapshot. The state of RLS policies and grants at a point in time is only recoverable from a full schema dump, not from the migration files. And a Supabase free-tier project's backup retention is limited — the free plan's automatic backup window is short — so a manual `pg_dump` (schema plus data) taken immediately before the apply is the reliable artifact, not reliance on the platform's automatic backup. I mark the exact retention window of the live project's plan as [REQUIRES VERIFICATION] for you to confirm before the apply.

---

## 8. Verification — the exact checks that prove the live schema matches the migrations

These are the assertions that must pass, with the exact query and the exact expected result, so a verifier can run them without inventing criteria.

The first assertion is completeness: exactly the 22 v0.2 tables exist in `public`, and no stale-only table remains. Run the tenth query from section 5 and compare the returned set against the 22 names listed there. It passes only if all 22 are present and the four 003-era tables are absent. It fails if any of the 22 is missing or any dropped table is present.

The second assertion is shape: the live `information_schema.columns` output matches the rehearsal's known-good output exactly. Run the second query from section 5 against live, save it, and diff it against the reference file captured in section 6. It passes only on a zero difference. This single diff is the strongest assertion in this list, because it catches every column-level mismatch at once — including the ones that matter most here: that `nip05_identifiers` has `subdomain_prefix` and `root_domain` and NOT `domain`; that `lightning_addresses` has `lnurl_callback`, `min_sendable_msats`, `max_sendable_msats`, `metadata_json`, and `is_imported` and NOT `lud16` and NOT `domain`; that `rate_limits` has `identifier`, `endpoint`, `window_start`, `request_count` and NOT `pubkey`, `ip_address`, `action`; and that `username_reservations` has `reserved_by_pubkey` and NOT `pubkey`.

The third assertion is the categorizer constraints. Run the third query from section 5 and confirm `nip05_subdomain_check` exists with `subdomain_prefix` constrained to `my`, `our`, `agent`; that `nip05_root_domain_whitelist` exists with the three whitelisted roots; that `la_subdomain_check` and `la_root_whitelist` exist (the latter including the `OR is_imported = true` allowance); and that the partial unique index `idx_nip05_unique_per_categorizer` exists on `(username, subdomain_prefix, root_domain) WHERE is_active = true`. It fails if any is absent.

The fourth assertion is the consent lifecycle. Confirm `group_members` has `gm_status_check` with values `active` and `invited`, and `UNIQUE (group_id, member_pubkey)`.

The fifth assertion is the shared rate limiter. Confirm `rate_limit_counters` has a primary key on `(identifier, endpoint, window_start)`, that the `increment_rate_limit` function exists and is `security_definer` with `search_path = public`, and that `service_role` has EXECUTE on it while `public` does not:

```sql
select has_function_privilege('service_role',
  'public.increment_rate_limit(text,text,timestamptz,integer)', 'EXECUTE') as service_role_can_execute,
  has_function_privilege('anon',
  'public.increment_rate_limit(text,text,timestamptz,integer)', 'EXECUTE') as anon_can_execute;
```

The expected result is true then false.

The sixth assertion is the 010 approval-policy controls, which the plan brief names specifically. Confirm the `UNIQUE (group_id, action_kind)` constraint exists on `approval_policies`; the partial unique index `idx_apol_active_unique` exists on `(group_id, action_kind) WHERE status = 'active'`; the `apol_threshold_within_approvers` check exists with the definition `cardinality(approver_pubkeys) = 0 OR threshold <= cardinality(approver_pubkeys)`; `threshold >= 1` is enforced; and the three 010 tables plus `approval_policies` all have their `*_service_only` policies.

The seventh assertion is the 011 audit controls. Confirm `sign_event_audit` has a `bigserial` primary key; the `sea_denial_reason_required` check (a denial must carry a non-blank reason); the `sea_denial_reason_absent_when_allowed` check; the delegation foreign key is `ON DELETE SET NULL`; and the `group_id` foreign key is `ON DELETE CASCADE`.

The eighth assertion is RLS coverage. Run the fifth query from section 5 and confirm `rls_enabled` is true for all 22 tables. It fails if any table has row-level security off.

The ninth assertion is RLS policy posture, table group by table group. Run the sixth query from section 5. For `nip98_seen_events` and `rate_limit_counters`, the expected result is ZERO policies — service-role-only by absence. For `username_reservations`, `group_invitations`, `agent_spend_policies`, `agent_delegation_constraints`, `nfc_backups`, `frost_mfa_bindings`, `nostr_identity_bindings`, `delegated_authority`, `role_grants`, `approval_policies`, and `sign_event_audit`, the expected result is a single `*_service_only` policy and no policy readable by `anon` or `authenticated`. For the discovery tables (`nip05_identifiers`, `lightning_addresses`, `groups`, `group_members`, `agent_profiles`, `issuer_registry`), the expected result is the public-read policy plus the service-write policy. For `nfc_issuer` and `nfc_cards`, the expected result depends on the section 9 decision — either public-read plus service-write (as 008 is committed) or service-only (the stricter and recommended posture).

The tenth assertion is the S1 invariant. Run the eighth query from section 5; the expected result is zero rows. Also confirm by inspection that no migration file contains a key-material column, which the S1 CI invariant already checks in the pipeline.

The eleventh assertion is the belt-and-braces grants. Confirm the `REVOKE ALL ... FROM anon, authenticated` statements from 007, 010, and 011 took effect: for `rate_limit_counters`, `nostr_identity_bindings`, `delegated_authority`, `role_grants`, `approval_policies`, and `sign_event_audit`, `has_table_privilege('anon', 'public.<table>', 'SELECT')` returns false.

The twelfth assertion is the reserved check for the known repository inconsistency: confirm whether `issuer_registry` ends up with the migration-002 column set or the code's column set, and record the result, because section 3 flags that the committed migrations and the shipped `issuer-registry.ts` function disagree and one of them must be reconciled before that endpoint works.

A verifier — the Test & QA Agent reviewing the captured evidence, per the routing in section 11 — confirms all twelve assertions against the captured outputs. If the schema metadata is captured as a saved file, an independent pass can be done without touching the database again.

---

## 9. The RLS posture decision, and the secrets rule

The RLS open item, carried from 2026-09-30 and named in the plan brief, is this. Migration 008 as committed proposes public read on the two NFC discovery mirrors (`nfc_issuer`, `nfc_cards`) and service-role-only on the opaque backup blobs (`nfc_backups`). That follows the older 001/002 convention. But migrations 005 and 007 set a stricter precedent — row-level security enabled with NO policies at all, so only the service-role key can touch the table — and 010 and 011 follow that stricter precedent for every authority-bearing table. The 2026-09-28 review at `...\wp0a-migration-drafts\wp0a-migrations-actual-state.md` §3 flags this explicitly and defers it to you and the Security Agent.

My recommendation is to tighten `nfc_issuer` and `nfc_cards` to service-only (no public-read policy), matching the 005/007 stricter convention, because a public-read policy on a table that nothing in the shipped function surface reads publicly is an unnecessary exposure, and because if discovery ever needs those rows the safer shape is a restricted view exposing only the public fields for active pre-published records, not an open table. The counter-argument — that 008 was drafted following the 001/002 discovery pattern and the mirror rows are public identifiers — is real, and this is genuinely your call; either way it is a security-relevant posture decision that the Security Agent must review before apply, because migrations are security-sensitive work under the engineering role rules.

The second RLS-adjacent open item is the append-only enforcement for `sign_event_audit`. Migration 011 documents append-only as intent and enforces nothing in the schema; the 2026-09-29 promotion report records that the enforcement question was referred to the Security Agent and remains intentionally unimplemented. That decision — defer to application code, or add a database rule/trigger — remains open and is listed as a founder decision point in section 11.

One technical note to verify rather than assume: the policies in these migrations test the service role with `current_setting('request.jwt.claims', true)::jsonb ->> 'role' = 'service_role'`. The service-role key bypasses RLS regardless, so the policy is belt-and-braces on top of the `REVOKE` statements, not the primary control; but I am marking [REQUIRES VERIFICATION] that this legacy setting pattern still behaves as intended on the target Supabase version before treating the policy text as meaningful evidence, and the Security Agent should confirm it during review.

The secrets rule, stated plainly and applying to every step in this plan: the service-role key and any database password or pooler connection string are founder-only. No agent opens `.env`, requests those values, or handles them in any form. No secret is committed to the repository, and none is added to Netlify environment variables as part of this plan. Any credential-bearing step — the CLI link, the rehearsal connect, the live apply — is performed by you, and the agent works only from the output you hand back. This is the same rule the repository already follows (the 006 and 007 headers record that they were applied out-of-band by you), and this plan extends it unchanged.

---

## 10. `docs\DEPLOYMENT.md` reconciliation — a separate bounded change-group

`C:\Users\ov1kn\Documents\satnam-v0.2\docs\DEPLOYMENT.md` is stale and must be fixed, but not in this package. I read it in full, and the specific defect the brief names is real: section 3.2, headed "Run the Schema Migration", instructs the reader to paste a hand-written SQL block into the Supabase SQL editor, and that block is headed "Satnam v2 Schema — 4 retained tables" while it actually creates five tables (`nip05_identifiers`, `lightning_addresses`, `rate_limits`, `username_reservations`, and `issuer_registry`), creates them with columns that do not match migrations 001 through 011, and omits every other table in the committed schema. The document also says in its Overview that Supabase holds "4 tables for public data", which is now wrong by 18 tables.

I propose this as a SEPARATE bounded doc-edit change-group with its own gate, because a documentation change to a deployment guide is a different risk class from a live database migration and should not be bundled with it. That group would, when authorized: replace section 3.2's hand-applied SQL block with a reference to the eleven committed files in `database/migrations/` and the chosen application method; correct the Overview's table count and description to match the v0.2 schema; and correct section 3.3's "Verify Schema" block if the S1 query needs widening. It must NOT change the environment-variable section, the Netlify section, or the security-verification section except where they directly restate the stale table count. I recommend it run after the live schema decision is made, so the document describes the method that was actually chosen.

I did not edit the document in this package. Its own gate is founder approval, its own change-group is a single file edit (`C:\Users\ov1kn\Documents\satnam-v0.2\docs\DEPLOYMENT.md`), and it routes implementation-agent then test-qa-agent before its gate.

---

## 11. Execution allow-list, acceptance criteria, decision points, and risks

The exact file allow-list for any future execution of this plan. If the chosen path needs no new SQL, no repository file changes at all — the apply is performed by you in the SQL editor. If a reconciling migration (for example, for the `issuer_registry` mismatch in section 3, or for a data transform in the third section-3 path) is needed, the only new file permitted is `C:\Users\ov1kn\Documents\satnam-v0.2\database\migrations\012_<name>.sql`, created as a new file and never by editing 001–011. If the documentation change-group is authorized, the only file permitted is `C:\Users\ov1kn\Documents\satnam-v0.2\docs\DEPLOYMENT.md`. Evidence files for this package go under `C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\10-october\08-plan-supabase-schema-replacement\`. Explicitly OUTSIDE the allow-list and not to be touched by this work: `C:\Users\ov1kn\Documents\satnam-v0.2\netlify.toml`, `C:\Users\ov1kn\Documents\satnam-v0.2\package.json`, `C:\Users\ov1kn\Documents\satnam-v0.2\.github\workflows\ci.yml`, anything under `src\`, anything under `netlify\functions\`, `.env` or any credential file, and migrations 001 through 011 themselves.

The acceptance criteria, each verifiable and each able to fail. One: the pre-check from section 5 has been run and its raw output is captured in the planning folder with a written statement of which of 001 through 011 are applied; it fails if the output is missing or the statement is absent. Two: the disposable-copy rehearsal from section 6 has applied 001 through 011 in order with the S1 check returning zero rows and the shape-diff against the reference returning zero differences; it fails if any migration errored, if the S1 check returned rows, or if the diff is non-zero. Three: a founder decision is recorded on which section-3 path applies (additive over an already-applied schema, bounded clean-slate over disposable first-version tables, or stop for a reconciling migration) BEFORE any live change; it fails if any live change precedes the record. Four: a founder decision is recorded on the RLS posture for `nfc_issuer` and `nfc_cards`, with a Security Agent verdict; it fails if the posture is left undecided or the Security review is absent. Five: a verified pre-apply snapshot exists and is recorded; it fails if the snapshot is missing or unverified. Six: the live apply is executed only under a Founder Deployment Authorization naming the exact migration files, the exact target project, and the window; it fails if any file is applied without one. Seven: the post-apply verification set from section 8 passes all twelve assertions with captured output; it fails if any assertion fails. Eight: an applied-state record naming each migration and its apply time is written. Nine, if the doc change-group is authorized: `docs\DEPLOYMENT.md` §3.2 no longer contradicts the repository, verified by reading the file, with its own gate.

The founder decision points, each of which you must approve before the plan proceeds past it. First, whether to run the pre-check now — it is read-only but it is live contact and so it is gated. Second, which section-3 path applies, once the pre-check is in hand, including the explicit confirmation that any data to be dropped is disposable. Third, the application method (manual SQL editor, or CLI). Fourth, the RLS posture for the NFC mirrors. Fifth, whether append-only for `sign_event_audit` is deferred to application code or enforced in the database. Sixth, whether the two carried carve-outs are resolved now: the `issuer_registry` DDL-versus-code mismatch, which will otherwise leave a shipped endpoint broken, and the still-open "final numbering and promotion confirmation for migrations 010/011" that the state map lists among your open items despite the files already being committed. Seventh, whether the documentation change-group is authorized. Eighth, any push. I recommend resolving them in that order, after the pre-check.

The risks. The largest is data loss from choosing the wrong section-3 path, which is why the pre-check is mandatory and the snapshot is mandatory before any drop. The second is that the live state is genuinely unknown and the two sources disagree — the brief describes the live schema as "still carrying the first-version shape", while the 006 and 007 file headers say they were already applied out-of-band and the earlier analysis records a founder correction that a 001–014 set had already run; I am not reconciling that conflict silently, and the pre-check is how it gets resolved. The third is that the migrations are not idempotent (section 2), so a partial or repeated apply fails, and a partial apply that stops between 003 and 004 leaves four stray tables. The fourth is the code-versus-schema drift the 2026-09-30 inventory recorded: `issuer_registry` (RV2) will be wrong for the shipped function after apply, `username_reservations` is write-dead and the code reads a column that does not exist (RV1), and `register-identity.ts` already writes the four 010 tables whose migrations carry "DO NOT APPLY" headers (RV3) — so bot actions may be live-broken today and are fixed by applying 010/011, not by ignoring them. The fifth is that a file's presence in `database/migrations` does not mean it was applied, and conversely that 008 and 009 carry "DRAFT FOR REVIEW ONLY — DO NOT APPLY" headers despite being committed, so "what is committed" and "what is applied" must be tracked separately. The sixth is the NIP-26 delegation token, whose validation is application-side and still unverified per the promotion report. The seventh is backup retention on the live project's plan. Routing and sequencing: this plan routes to you for the pre-check and the decisions; any migration file it spawns routes to the implementation-agent, then the test-qa-agent, then the security-agent, then back to you for the apply under a Founder Deployment Authorization; the live apply is performed by you and the post-apply evidence is reviewed by the test-qa-agent; the doc change-group routes implementation-agent then test-qa-agent then its own gate; and durable-record updates are the Repository Steward's, at a founder-directed close-out. The Engineering Lead does not implement, does not apply, and does not self-authorize.

Applying migrations to the live database is a founder-gated live action. This plan authorizes nothing. It cannot be executed by any agent; the pre-check, the rehearsal, and the apply are all founder-executed or founder-authorized, under credentials no agent touches.

---

## 12. Deletion disposition, preserve artifact, findability, and commit evidence

Deletion disposition. This plan deletes, removes, hides, or quarantines nothing. That said, the drop-versus-additive question in section 3 directly affects what survives, so the disposition semantics are recorded explicitly rather than left implicit. The plan does NOT propose repo-level deletion of any file, and the drop-vs-additive question does not touch the repository at all — it concerns rows in the live database. If, and only if, the pre-check selects the bounded clean-slate path, the disposition of that path is "delete-from-live-database" and it applies to exactly five named first-version tables (`nip05_identifiers`, `lightning_addresses`, `rate_limits`, `username_reservations`, `issuer_registry`), not to "the schema", and only after you confirm in writing that their contents are disposable and only after the snapshot in the next paragraph exists. Under the standing rule, the destructive-sounding word "replace" is not resolved by its most literal reading; it is resolved by an explicit recorded reading, which is this: "replace" means "bring to the v0.2 shape", and any drop of a data-bearing table requires your separate written confirmation. The three section-3 path candidates that the earlier analysis named as "could leave the schema" (`username_reservations`, the legacy `rate_limits`, and `group_invitations`) are named, not executed, and remain future founder-gated migrations with their own disposition statements.

Preserve artifact. No destructive path is executed by this plan, so the plan itself creates no preserve artifact; the only artifacts it creates are the checkpoint and this plan. If any destructive path is authorized, the preserve artifact is mandatory and must exist BEFORE the first drop: a full `pg_dump` (schema plus data) of the live project, verified as restorable by restoring it into the disposable copy from section 6, with its location and restore-test result recorded. That artifact is what makes a wrong path interpretation recoverable. The repository already has a standing preserve for the code tree (`preserve/satnam-seven-stack-2026-09-28` at `ad39d7a`, recorded in the state map), but that preserves code, not database data, and is not a substitute for the database snapshot.

Findability record. This plan is at `C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\10-october\08-plan-supabase-schema-replacement\supabase-schema-replacement-plan-2026-10-08.md` and its checkpoint is at `C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\10-october\08-plan-supabase-schema-replacement\checkpoint-engineering-lead-2026-10-08.md`. Both are in the project's own planning tree under the correct day-led folder (`08-plan-supabase-schema-replacement`). A grep round-trip for a distinctive string in this plan is recorded in the gate message that accompanies this file.

Commit evidence. No commit was created. This is a planning-only package; no file in the satnam repository was modified, the artifacts are new planning files in the project's own planning tree, and the gate is founder approval, which does not yet exist. Under the Work-Package Commit Rule a local commit would be authorized only at a passed gate; this package's gate is your approval, so no commit and no push occurred. Evidence: `git status` against `C:\Users\ov1kn\Documents\satnam-v0.2` was clean before this package; this package adds only the two untracked planning files named above and modifies no tracked file.

---

## Decision Required

It is not needed, stated as the question, the options, and my recommendation.

The decision: whether to proceed to the pre-check (section 5) and then resolve the section-3 path from its result.

The options. Proceed to the pre-check now, which is read-only live contact, and return its output to me so the path and the apply method can be decided from evidence. Or defer the whole thing and keep this plan as documentation of the gap. Or, if you prefer not to run the pre-check, authorize a founder-run disposable-copy rehearsal first and defer the live decision entirely.

My recommendation: run the pre-check now, because it is read-only, it is the single input that resolves the disagreement between "the live schema is first-version" and "001–014 already ran", and every later decision in this plan is blocked on it. Do not run any apply before the pre-check and the rehearsal both exist.

Founder approval required: Yes — for this plan itself, for the pre-check (live contact), and for any future application of migrations to the live database.

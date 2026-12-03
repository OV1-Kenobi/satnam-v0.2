---
type: plan
date: 2026-10-08
project: satnam-v0.2
status: awaiting-founder-approval
tags: [supabase-schema, greenfield-database, migrations, rls-posture, functional-smoke-test, satnam-v0.2]
---

# WP-EL-SCHEMA-REVISION-01 — Revised Plan (v2): Greenfield Supabase Schema Apply

Prepared by the Engineering Lead, 2026-10-08. This is a plan for your review and approval. It executes nothing. No database was contacted, no credential was opened or handled, no `.env` was opened, no migration was run, no SQL was issued, no file in the satnam repository was changed, and no commit or push was made. Every factual claim below either cites a file I read in full or is labelled as something still to be verified.

This document supersedes `C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\10-october\08-plan-supabase-schema-replacement\supabase-schema-replacement-plan-2026-10-08.md` (the v1 plan) **as the operative plan**, and that v1 file is deliberately left in place and unedited as the preserve of the prior state. The v1 plan's drop-versus-additive analysis is now moot because the decision it asked you to make has been made: the database is greenfield. This v2 folds in the four practices you adopted and re-states the security verdict's conditions against the greenfield sequence.

Repository under review: `C:\Users\ov1kn\Documents\satnam-v0.2`, branch `master`, commit `e31bd39515e37fcd7791c5d125572da2e8e47909`. I confirmed that commit, the branch, and the working-tree state with git reads this session: the only untracked entries are the planning folders, the eleven migration files and the eight deployable Netlify functions are all tracked, and no tracked file was modified by this package.

Companion artifacts for this package: the checkpoint is `C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\10-october\08-plan-supabase-schema-replacement\checkpoint-engineering-lead-revision-2026-10-08.md`; the second deliverable of this Work Package is `C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\10-october\08-plan-supabase-schema-replacement\schema-code-reconciliation-plan-2026-10-08.md`.

---

## 1. Objective, and what exactly changed from v1

The objective is a bounded, reviewable way to stand up the v0.2 Supabase schema on a brand-new empty project so that live testing can begin without the application and its database disagreeing about the schema.

The repository's schema is the eleven committed SQL files in `C:\Users\ov1kn\Documents\satnam-v0.2\database\migrations\`, named `001_v2_schema.sql` through `011_bot_audit_log.sql`. I read all eleven in full. They define twenty-two tables in the target state. I confirmed they are all tracked in git and that no pipeline in the repository applies them: the only CI workflow is `C:\Users\ov1kn\Documents\satnam-v0.2\.github\workflows\ci.yml`, and I re-read `C:\Users\ov1kn\Documents\satnam-v0.2\package.json` this session — its scripts are `dev`, `build`, `preview`, `test`, `test:ui`, `test:coverage`, `test:integration`, `lint`, `check:invariants`, and `check:deps`. There is no migration or database script.

What changed from v1, stated plainly. First, the whole section-3 question — "should 'replace the leftover' mean drop-and-recreate or apply additively?" — is deleted, because it no longer exists. Your 2026-10-08 decision record (`C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\10-october\08-plan-supabase-schema-replacement\founder-decision-record-2026-10-08.md`) establishes that the old project held nothing but testing data and no users, and that you will delete it and create a new empty project; the eleven migrations are then applied once, in order, to that empty project. There is no legacy data at risk because there is no legacy database remaining, and the drop-versus-additive mechanism question disappears.

Second, four practices you adopted are now binding requirements of this plan rather than optional checks: a functional smoke test of every shipped read and write path (section 3); a code-path-level re-verification of the inherited "dead code / unreachable branch" characterisation rather than inheriting it (section 4); a role-faithful rehearsal so the `REVOKE` and row-level-security statements are genuinely exercised (section 5); and the invariant-checker Windows-vacuity caveat treated as a live constraint on what may be cited as evidence (section 6).

Third, and most important for go-live, going greenfield does **not** fix the two confirmed code-versus-schema mismatches. They are properties of the shipped code against the committed migration DDL, not of any existing database. Applying `001`–`011` to a fresh project still produces an `issuer_registry` table the shipped `issuer-registry.ts` cannot query, and still produces a `username_reservations` table whose shape makes the shipped `register-identity.ts` return a 500 before it inserts. Those two mismatches are now the critical path, and they are planned in the companion document `C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\10-october\08-plan-supabase-schema-replacement\schema-code-reconciliation-plan-2026-10-08.md`.

The decision this plan supports is therefore narrow: whether and how to create the new empty project, apply `001`–`011` in order, verify the resulting schema, and functionally smoke-test every shipped path — and whether the two reconciling changes in the companion plan are authorised before the apply so that the rehearsal and the live project test the shape that will actually ship.

---

## 2. The greenfield sequence

This is the exact ordered sequence. Every database-contacting step is founder-executed or founder-authorised; no agent touches the database or a credential at any point.

### 2.1 Step 0 — the old project, and the preserve decision (yours alone)

You will delete the old first-version Supabase project. That is a destructive action on a database surface, and under the standing deletion rule the plan must name the disposition and, where a wrong reading could lose something non-regenerable, name a preserve artifact created **before** the destructive step.

My recommendation, recorded for your call and not assumed: take one final `pg_dump` (schema plus data) of the old project before you delete it. It is cheap insurance, and it is the only thing that makes a wrong "nothing there mattered" belief recoverable. If you are content that the old project holds only throwaway testing rows and nothing you would ever want back, then no preserve is required and you record that decision; the decision is yours, and this plan does not make it for you. The disposition semantics are stated in section 18.

### 2.2 Step 1 — create the NEW empty Supabase project

You create a new Supabase project, empty, with no schema applied. This is a founder-only action; the plan names it, it does not perform it. No agent opens `.env`, requests the service-role key, requests a database password or pooler string, or holds any credential in any form. This is unchanged from v1's credential boundary and is restated in section 7.

### 2.3 Step 2 — confirm the new project is empty, and confirm the Supabase role set exists

This replaces v1's read-only pre-check of an unknown legacy state. The pre-check's purpose changes from "discover what is already there" to "prove the start is genuinely clean and that the role-faithful preconditions exist". Run these two read-only catalogue queries in the new project's SQL editor, and capture the raw output with a timestamp into the planning folder.

The first query confirms emptiness — it lists every table in the `public` schema, and the expected result is **zero rows**:

```sql
select table_schema, table_name
from information_schema.tables
where table_schema = 'public'
order by table_name;
```

It passes only if zero rows are returned. If any table is present, stop: the project is not empty, and the greenfield premise is not satisfied. (Supabase's own internal schemas such as `auth` and `storage` exist in every project; the check is scoped to `public`, which is the only schema these migrations write to.)

The second query confirms the Supabase role set the migrations depend on is actually present, because `007`, `010`, and `011` execute `REVOKE ... FROM anon, authenticated` and grant `EXECUTE` to `service_role`, and the RLS policies are written against these role names. The expected result is three rows:

```sql
select rolname
from pg_roles
where rolname in ('anon', 'authenticated', 'service_role')
order by rolname;
```

It passes only if all three of `anon`, `authenticated`, and `service_role` are returned. On a real Supabase project they will be, by construction — which is precisely why using a real project (rather than a bare local Postgres) is the role-faithful choice (section 5).

### 2.4 Step 3 — apply `001` through `011` in order, one file at a time

You apply the eleven files in numeric order, one file at a time, in the new project's SQL editor or in your own linked `psql` session. The application method and the credential boundary are stated in section 7.

The ordering dependency, stated as one sequence: `001` first; then `002`; then `003`; then `004` (which drops the four tables `003` created); then `005`, `006`, and `007` in any order after `002`; then `008`; then `009` after `008`; then `010` after `002` and `001`; then `011` after `010`. The committed filenames sort in exactly that order, which is why they are applied by numeric prefix.

You keep an applied-state record as you go: for each file, the file name, the time it was applied, and the result (success, or the exact error text). This record is the only reliable answer to "which files have actually run" if something fails partway, and section 8 explains why that record matters more here than idempotency would.

Two files carry banners that matter. `008` and `009` carry "DRAFT FOR REVIEW ONLY — DO NOT APPLY"; `010` and `011` carry "DO NOT APPLY — DO NOT PROMOTE WITHOUT FOUNDER GATE". Applying them is intended under this greenfield plan, but it requires you to lift those gates explicitly and in writing — that is security condition C6 and it is unchanged by greenfield (section 9). In particular, the shipped `register-identity.ts` writes the four tables `010` creates (in its `bot_bind`, `bot_delegate`, and `bot_approval_policy` actions), so those gates are load-bearing for the bot actions being functional rather than only present.

### 2.5 Step 4 — verify the applied schema

The verification set is the adjusted version of the v1 plan's twelve assertions, restated in full in section 12. In short: exactly the twenty-two target tables exist and no stale-only table remains; the live `information_schema.columns` output matches the rehearsal's known-good output with a zero difference; the categorizer, consent, rate-limiter, approval-policy, audit, and RLS assertions all pass; row-level security is enabled on all twenty-two tables; the policy posture matches whatever read-posture decision you record; the S1 invariant (no key-material column) holds on direct evidence; and the belt-and-braces grants from `007`, `010`, and `011` took effect.

### 2.6 Step 5 — the functional smoke test

After the shape verification passes, you run the functional smoke test of every shipped read and write path. This is the practice you adopted and it is the step whose absence the security verdict identified as the reason "shape matches" is not "behaviour matches". The full inventory and the per-path assertions are in section 3. My recommendation is that the full functional smoke test is executed against the role-faithful throwaway rehearsal project (section 5), because that is where the shipped code and the target schema actually meet; and that the live project gets the shape verification, the public read-path smokes, and one end-to-end registration you accept as the first real identity (or delete afterwards). Whether to run the full write-path smoke test against the live project as well, and clean up the test rows afterwards, is a founder decision (section 16).

---

## 3. Requirement (i) — a functional smoke test of every shipped read and write path

This is the inventory of every Supabase read and write path in the shipped code, established by reading all eight deployable functions and all three `_lib` helpers in full this session. Each entry names the function, the tables it reads, the tables it writes, and the assertion that proves the path works. The eight deployable functions live in `C:\Users\ov1kn\Documents\satnam-v0.2\netlify\functions\`; the three helpers live in `C:\Users\ov1kn\Documents\satnam-v0.2\netlify\functions\_lib\`.

Two framing notes before the list. First, the four functions that look like "pure pass-throughs" (`nwc-proxy`, `unified-comms`, `simpleproof-anchor`, and, for its POST leg, `issuer-registry`) still touch the database, because they call the shared `_lib` replay and rate-limit helpers; the smoke test must exercise those helper paths too. Second, six of the twenty-two tables have no shipped read or write path at all; they are named at the end of this section so that "not smoke-tested" is a recorded decision and not an omission.

**1. `check-username.ts` (GET, public).** The function is `C:\Users\ov1kn\Documents\satnam-v0.2\netlify\functions\check-username.ts`. It reads `nip05_identifiers` (selecting `username` filtered on `is_active = true`, at line 188–193) and reads `username_reservations` (selecting `username, expires_at` filtered on `expires_at > now`, at line 213–218). It writes nothing. The assertion: a GET with a username that is already active returns `{"available":false,"reason":"Username already registered"}` with HTTP 200; a GET with a username that is free returns `{"available":true}` with HTTP 200; and the `username_reservations` select must not error, because both columns it selects (`username`, `expires_at`) exist in migration `001`. This function is deliberately included because it is the control case that proves the reservation-table column mismatch is specific to `register-identity.ts` and not a schema problem (section 4).

**2. `nip05-resolver.ts` (GET, public).** It reads `nip05_identifiers` (selecting `username, pubkey` filtered on `username`, `subdomain_prefix`, `root_domain`, and `is_active = true`, at line 191–198). It writes nothing, and its rate limiting is in-process memory only (it imports no `_lib` helper). The assertion: after an identity is registered as `alice@my.satnam.pub`, a GET with `?nip05=alice@my.satnam.pub` returns HTTP 200 with the NIP-05 document `{"names":{"alice":"<64-hex pubkey>"}}`; an unregistered name returns HTTP 404; a name under a root domain that is not whitelisted returns HTTP 404.

**3. `well-known-agent.ts` (GET, public).** This function queries a Nostr relay over WebSocket and touches **no** Supabase table — it imports neither `@supabase/supabase-js` nor any `_lib` helper. The assertion: it is not a schema smoke test, and the smoke run records explicitly that its only dependencies are the relay and its in-memory cache. One observation I am carrying rather than asserting: this file uses a bare `require('ws')` (line 210) inside a project whose `package.json` declares `"type": "module"`; whether Netlify's bundler supplies a CommonJS shim so that works at runtime is `[REQUIRES VERIFICATION]`, and the smoke run is the place to find out. It is named here so that a relay-time failure during the smoke test is not mistaken for a database failure.

**4. `register-identity.ts` (POST, NIP-98 required).** This is the largest surface; it is a single monolith carrying the registration path plus `update`, `rotate`, `group_create`, `member_consent`, `agent_deploy`, `bot_bind`, `bot_delegate`, and `bot_approval_policy`. It reads `nip05_identifiers` (availability check line 1299–1306; pubkey check line 1318–1323; rotate ownership line 1170–1178; update ownership line 1237–1245), `group_members` (line 340–347, 581–586, 665–675), `nostr_identity_bindings` (line 820–825, 973–978), `username_reservations` (line 1338–1343 select; line 1403–1406 delete) and `rate_limits` (line 168–173, 198–204, 243–248, 271–277). It writes `nip05_identifiers` (insert line 1355–1362), `lightning_addresses` (insert line 1383–1394; upsert line 1264–1275), `rate_limits` (update line 207–212, insert line 214–219, and the bot-action twin at line 280–292), `groups` (insert line 515–519 and line 688–692), `group_members` (insert line 549–551 and line 698–700; update line 598–602), `agent_profiles` (line 709–719), `agent_spend_policies` (line 726–736), `agent_delegation_constraints` (line 743–750), `nostr_identity_bindings` (line 842–856), `role_grants` (line 869–875), `delegated_authority` (line 987–1001), `approval_policies` (line 1066–1077), and `username_reservations` (delete line 1403–1406).

The per-action assertions: the default `register` action, on a free username with a valid NIP-98 header, returns HTTP 201 with a `nip05` value and writes one `nip05_identifiers` row; with `lud16` provided it also writes one `lightning_addresses` row. **Before the F-02 code fix this action returns HTTP 500 at the reservation select (line 1345–1348) and no row is written; after the fix it returns 201.** The `update` action returns 200 and upserts a `lightning_addresses` row. The `rotate` action returns 200 and moves the `pubkey` on the owned `nip05_identifiers` row. The `group_create` action returns 201 and writes one `groups` row plus one `group_members` row for the creator (status `active`) and one per provisioned member (status `invited`). The `member_consent` action returns 200 and flips the caller's `group_members.status` to `active`. The `agent_deploy` action returns 201 and writes `groups`, `group_members`, `agent_profiles`, `agent_spend_policies`, and `agent_delegation_constraints`. The `bot_bind` action returns 201 and writes `nostr_identity_bindings` and `role_grants` (and returns 409 on a duplicate binding). The `bot_delegate` action returns 201 and writes `delegated_authority` (with `delegation_token` always NULL — a client-supplied token is refused with 400). The `bot_approval_policy` action returns 201 and writes `approval_policies` (and returns 409 on a duplicate active policy). Every one of these write-path assertions depends on the corresponding tables existing, which is why the `010` promotion gate (C6) is carried.

**5. `issuer-registry.ts` (GET public; POST NIP-98 required).** It reads `issuer_registry` (select line 142–147 with the filter on `pubkey` at line 145) and writes `issuer_registry` (upsert line 298–312 with `onConflict: 'pubkey'` at line 311), and via `_lib` it touches `nip98_seen_events` (fail-closed) and `rate_limit_counters`. The assertion: **before the F-01 reconciliation this path is broken — the GET returns HTTP 500 from the unknown-column filter and the POST returns HTTP 500 from the upsert conflict target that does not exist; after the reconciliation, a GET by a registered pubkey returns HTTP 200 with the issuer's `name`, `about`, `capabilities`, `credential_types`, and `metadata`, and a NIP-98 POST returns HTTP 200 with `{"registered":true,"pubkey":"<hex>"}`.**

**6. `nwc-proxy.ts` (POST, NIP-98 required).** It touches no table directly, but through `_lib/nip98-replay.ts` it inserts into and TTL-deletes from `nip98_seen_events` with a **fail-open** outage policy, and through `_lib/rate-limit.ts` it calls the `increment_rate_limit` RPC on `rate_limit_counters` (also fail-open). The assertion: a POST with a valid NIP-98 header and a valid signed kind-23194 event, with an allowed relay URL, returns HTTP 200 with `{"relayed":true}`; the replay insert must succeed against the live table (or degrade fail-open without surfacing a 500); and the shared rate-limit RPC must return a numeric count. (This function uses a dynamic `import('ws')` at line 163 to stay ESM-safe.)

**7. `unified-comms.ts` (POST, NIP-98 required).** Same `_lib` touch profile: `nip98_seen_events` (fail-open) and `rate_limit_counters` (fail-open). The assertion: a POST with a valid NIP-98 header and a structurally valid kind-1059 gift-wrap event returns HTTP 200 with `relayed: true` and a `relay_count` of at least 1. One carried observation: this file uses a bare `require('ws')` at line 199 inside the ESM project, the same `[REQUIRES VERIFICATION]` item as `well-known-agent.ts`; the smoke run resolves it.

**8. `simpleproof-anchor.ts` (POST, NIP-98 required).** Same `_lib` touch profile, but the replay store is **fail-closed**: `nip98_seen_events` with the fail-closed outage policy, plus `rate_limit_counters` (fail-open). The assertion: a POST with a valid NIP-98 header and a non-empty array of 64-hex event ids returns HTTP 202 with the digest list; and, specifically to prove the fail-closed posture, when the `nip98_seen_events` insert cannot be recorded the function returns HTTP 503 with a `Retry-After`, not a silent success.

**9. The shared helper `_lib/nip98-replay.ts`.** This is the single writer and reader of `nip98_seen_events` (insert at line 245–248, TTL delete at line 276). It is consumed by `register-identity.ts`, `issuer-registry.ts`, `nwc-proxy.ts`, `unified-comms.ts`, and `simpleproof-anchor.ts`. The assertion: send the same NIP-98-signed request twice; the first succeeds, and the second returns HTTP 401 with `replay_detected` on a fail-closed endpoint — which proves the primary-key conflict is being raised by the database as designed.

**10. The shared helper `_lib/rate-limit.ts`.** This is the single caller of the `increment_rate_limit` RPC on `rate_limit_counters` (RPC at line 185–190, TTL delete at line 213). The assertion: the RPC returns an increasing integer for repeated calls in the same window; `service_role` holds `EXECUTE` on the function and `anon` does not (this is the assertion carried from the v1 verification set).

**11. The six tables with no shipped code path, named so their absence from the smoke test is a decision and not an omission.** `group_invitations` has DDL but no writer or reader in any shipped function. `nfc_issuer`, `nfc_cards`, and `nfc_backups` (migration `008`) have no shipped reader or writer. `frost_mfa_bindings` (migration `009`) has no shipped reader or writer. `sign_event_audit` (migration `011`) has no shipped reader or writer; its writer is described as a not-yet-existing sign-event decision path. The assertion for these six is a schema assertion only: each exists with the expected shape, row-level security enabled, and the expected policy posture, and the smoke run records explicitly that none was functionally exercised because no shipped code touches it.

---

## 4. Requirement (ii) — re-verifying the "dead code / unreachable branch" characterisation at the code-path level

The v1 plan and the 2026-09-30 inventory characterised the `username_reservations` read in `register-identity.ts` as a write-dead table whose "409 already-reserved" branch is simply unreachable, and they advised relying on the `23505` unique-violation catch instead. The security verdict (finding F-02) said that characterisation is wrong in the direction that matters. You adopted the practice of re-verifying such an inherited claim at the code-path level rather than inheriting it. I have now done that re-verification by reading the code, and the corrected finding is stated here with its line evidence.

What is true and unchanged: no shipped function ever **inserts** into `username_reservations`. `register-identity.ts` only selects from it (line 1338–1343) and deletes from it (line 1403–1406); `check-username.ts` only selects from it (line 213–218). So under the shipped code the table can never contain a row, and the table is properly described as write-dead. That part of the inherited claim stands.

What is wrong and must be corrected: the claim that the reservation read is harmless because its branch is "unreachable". The read is not skipped. At line 1338–1343 the function issues `select('pubkey, expires_at')` against `username_reservations`. Migration `001` (lines 140–145) defines that table with columns `username`, `reserved_by_pubkey`, `reserved_at`, and `expires_at` — there is no `pubkey` column, and no later migration adds one. PostgREST therefore returns an error for the unknown column; the code assigns it to `resCheckErr`; and line 1345–1348 returns `errorResponse(500, 'Internal server error', ...)`. So the real consequence is not a branch that is never taken — it is that **every registration that reaches line 1338 returns a 500 and fails closed before the insert at line 1355**. The branch at line 1350 (`if (reservation && reservation.pubkey !== pubkey)`) is indeed unreachable, but for a different reason than the inherited claim gave: it is unreachable because the query above it errors first.

There is also a second defect in the same block that the "rely on 23505" framing hid: even if the select were valid, line 1350 reads `reservation.pubkey`, so any fix that changes only the selected column name but not the field compared would leave the comparison reading `undefined`. A correct fix must change both the selected column and the compared field.

The practical consequence for this plan, and the reason your adopted practice matters: the v1 verification set's assertion about `username_reservations` ("confirm the target shape has `reserved_by_pubkey` and not `pubkey`") would **pass** on a correctly applied greenfield database while the core registration path is broken. Shape verification is necessary and not sufficient. That is exactly why the functional smoke test of section 3 exists, and why the register action's assertion in item 4 is written as "201 after the fix, 500 before it". The fix itself, and the choice between a schema change and a code change, is planned in `C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\10-october\08-plan-supabase-schema-replacement\schema-code-reconciliation-plan-2026-10-08.md`.

---

## 5. Requirement (iii) — a role-faithful rehearsal, and the trade-off between the two ways to get one

No live apply may happen until `001` through `011` have been applied end-to-end, in order, to a throwaway environment and the schema has been verified and functionally smoke-tested there. That was already true in v1. What you adopted — and what the security verdict's finding F-07 and condition C5 require — is that the rehearsal environment must be **role-faithful**: the roles `anon`, `authenticated`, and `service_role` must actually exist with Supabase-equivalent privileges before the migrations run, because `007`, `010`, and `011` execute `REVOKE ALL ... FROM anon, authenticated`, `007` grants `EXECUTE` to `service_role`, and every RLS policy is written against those three role names. In a plain local Postgres image none of those roles exists, so those statements error and the posture assertions cannot be exercised as they will exist on Supabase.

The two ways to get a role-faithful rehearsal, and the trade-off, stated plainly.

The first option is a **throwaway Supabase project** — a second free-tier project created only for rehearsal and deleted afterwards. This is the faithful option in the strong sense: it has the real `anon`, `authenticated`, and `service_role` roles with Supabase's real default privileges; it has the real PostgREST layer; and, crucially for these two mismatches, it reproduces the real PostgREST error shape that F-01 and F-02 are about. F-01 and F-02 are not "a column is missing" in the abstract — they are "PostgREST returns an error, and the shipped function turns that error into a 500". Only an environment with PostgREST in front of the schema proves that empirically. The trade-off: it needs your Supabase account to create and delete a project, and it is a second cloud project you have to own and later remove.

The second option is a **local Postgres instance with the Supabase role set pre-created** — you create `anon`, `authenticated`, and `service_role` and their default privileges before running the migrations. The trade-off, and it is a real one: this is only role-faithful if the roles and default privileges are set up to mirror Supabase's, which is itself work that can be got wrong; and it is **not** PostgREST-faithful — a local Postgres with `psql` will surface a missing-column error differently from how PostgREST surfaces it to the Supabase client library, so the F-01 and F-02 failure modes cannot be reproduced the way they will actually occur. It also cannot exercise the `current_setting('request.jwt.claims', true)` pattern the policies test, because nothing in a bare Postgres sets that setting the way Supabase's PostgREST does. Its advantages are that it needs no cloud credential and iterates faster.

My recommendation: use the **throwaway Supabase project as the primary rehearsal**, because it is the only option that faithfully reproduces the PostgREST column-mismatch failures at the centre of F-01 and F-02 and the RLS/`REVOKE` posture at the centre of the security review; and use a local Postgres only as a secondary DDL dry run if you want faster iteration on the SQL itself, explicitly accepting that it cannot prove the two mismatches. Whichever is used, the rehearsal is founder-executed or founder-authorised, because it needs credentials and a database, both of which are founder-only.

The rehearsal runs in this order. First, build the environment empty and record it as the clean baseline. Second, apply `001` through `011` in numeric order, one file at a time, capturing the output of each. Third, run the full verification set of section 12 against the clean baseline and capture the result — that captured output becomes the known-good reference the live project will later be diffed against. Fourth, run the full functional smoke test of section 3 and capture the results. Fifth, exercise the rollback statements of section 11 in the rehearsal only, so the reverse path is proven before it is needed. The output of the rehearsal is the reference shape file plus the function-path results, retained as evidence in the planning folder. The throwaway database itself is disposable by design; its deletion is not a governed deletion, but its output is retained.

One item the rehearsal must explicitly settle because the plan currently rests on the files' stated intent rather than on observed behaviour: each migration file wraps its statements in its own `BEGIN; ... COMMIT;`. The intent is that a file either applies completely or aborts completely, so a failure inside a file leaves no partial objects and you re-run only that file. Whether the Supabase SQL editor honours an explicit `BEGIN`/`COMMIT` inside a pasted multi-statement script, or splits the script in a way that changes that behaviour, is `[REQUIRES VERIFICATION]` and the rehearsal is where it is settled by observation. If the editor does not honour it, the applied-state record and the rollback plan in section 11 must be adjusted before the live apply.

---

## 6. Requirement (iv) — the invariant-checker Windows-vacuity caveat

The repository has `C:\Users\ov1kn\Documents\satnam-v0.2\scripts\check-invariants.mjs`, which claims to check the S1–S12 security invariants. It must not be cited as evidence on a Windows host without confirming that it actually ran, and here is the specific reason, from reading the file.

The checker shells out to Unix `grep` and `find`. Its `grepFiles` helper (lines 51–69) catches **every** error and returns an empty string, including the error you get when `grep` is not installed; its `countFiles` helper (lines 88–102) catches every error and returns `0`. Both callers then treat an empty or zero result as "no matches → pass". So on a Windows machine without `grep` and `find` on `PATH`, the S1 key-material check (lines 127–144) passes **vacuously** — it reports "no key-material columns" because the search never ran — and, worse for this plan, the S9 Netlify-function-count check (lines 253–262) reports **zero functions**, which is also "≤ 8" and so passes vacuously. The checker's exit code cannot be distinguished from a genuine pass.

The consequences for this plan are three, and they are obligations rather than observations.

The first is that the S1 assertion (that no migration file carries a key-material column) must rest on **direct evidence**, not on the checker. The direct evidence is the explicit catalogue query over `information_schema.columns` for the forbidden column names (restated in section 12), plus independent inspection of the eleven files — I inspected all eleven this session and found no key-material column, and the security verdict independently reached the same conclusion by direct inspection and a credential-pattern grep.

The second is that the function-count claim this plan and the companion plan rely on must be established by direct enumeration, not by the checker. I established it directly this session: `C:\Users\ov1kn\Documents\satnam-v0.2\netlify\functions\` contains exactly eight deployable TypeScript files (`check-username.ts`, `issuer-registry.ts`, `nip05-resolver.ts`, `nwc-proxy.ts`, `register-identity.ts`, `simpleproof-anchor.ts`, `unified-comms.ts`, `well-known-agent.ts`) plus three helper files under `_lib/`, all confirmed as tracked by git. The S9 ceiling is eight, so the cap is exactly full. The companion plan depends on this fact.

The third is that if a CI run is cited at any point as evidence that S1 or S9 passed, the run log must be inspected to confirm the checks executed non-vacuously on a Unix runner. If the runner is Windows, the pass is not evidence. CI-run inspection is `[REQUIRES VERIFICATION]` and is not something this plan asserts.

---

## 7. Application method, and the credential boundary

No application method exists in the repository today — that is a confirmed fact, not an inference. My recommendation is unchanged from v1 and remains the smallest safe change: **manual, founder-executed, one migration file at a time, in the Supabase SQL editor or your own linked `psql` session, with a written applied-state record.** The reasons are that it needs no new tooling, no new dependency, no CI change, and no credential in any agent session; it keeps you as the only actor who touches the database; and each file's own `BEGIN`/`COMMIT` makes it a single unit if the editor honours it (section 5).

The Supabase CLI (`supabase db push`) is a reasonable future choice once you specifically want database-side applied-state tracking, but it requires linking the project with a database password or pooler connection string, implies a new dependency and a directory-layout decision (the CLI reads `supabase/migrations/` with timestamped names, while this repository keeps `database/migrations/NNN_name.sql`), and would create a `supabase_migrations` tracking table in the live database. That is its own bounded package and its own security review, not part of this one. A CI step that applies migrations on push is not recommended: it would remove the human gate, and any future push carrying a migration file would change the live database with no second approval.

The credential boundary is non-negotiable and applies to every step of this plan. The service-role key, and any database password or pooler connection string, are founder-only. No agent opens `.env`, requests those values, or handles them in any form. No secret is committed to the repository and none is added to Netlify environment variables as part of this plan. Every credential-bearing step — creating the project, the rehearsal connect, the apply, the smoke test — is performed by you, and the agent works only from the output you hand back.

---

## 8. The idempotency finding, and what greenfield changes about it

The eleven files are **not** idempotent as a set. `001`, `002`, `008`, `009`, `010`, and `011` each contain at least one unguarded `ALTER TABLE ... ADD CONSTRAINT`, unguarded `CREATE POLICY`, or unguarded `CREATE TRIGGER`. A second application over a database that already has any of those objects fails at the first unguarded statement — for example, `001` will fail with "constraint already exists" on `nip05_pubkey_hex_format`. Migrations `004`, `005`, `006`, and `007` are the exception and are effectively re-runnable, because `004` deliberately drops before it adds and `005`–`007` have no colliding policies or constraints. The security verdict confirmed this finding by reading all six cited files.

The greenfield implication, stated precisely. A **single ordered pass over an empty project is exactly the intended application and does not require idempotency** — the files were written to be applied once, in order, and that is what this plan does. But **any re-run fails**, and the practical consequences are these. If a file fails partway, its own `BEGIN`/`COMMIT` is intended to abort that file cleanly so nothing from it persists, and the correct recovery is to fix the cause and re-run **only that file** — never the ones before it, which would fail on their already-applied constraints. If the corpus is partially applied (say `001`–`005` applied and `006` failed), the recovery is to re-run `006` onward, not from the start. This is why the applied-state record from section 2.4 is load-bearing: it, not the repository, is the record of what has actually run, and it is what keeps a failed apply recoverable without a project rebuild.

One dependency-ordering risk the idempotency finding creates, carried from v1 and still true under greenfield: a corpus that stops between `003` and `004` leaves the four tables `003` created (`group_nip05_identifiers`, `group_lightning_addresses`, `agent_nip05_identifiers`, `agent_lightning_addresses`) present, because `004` is what drops them. If the apply stops there, those four tables must be dropped before continuing, and the verification set's "no stale-only table remains" assertion is what catches it.

---

## 9. Security-verdict conditions C1–C11, re-stated against greenfield

The security verdict recorded eleven conditions (C1–C11) that must close before any live apply. Greenfield resolves some of them and leaves others exactly where they were. Here is the one-by-one disposition: which **drop** (replaced by a greenfield equivalent), which **remain**, and — answering the "which change" part honestly — that no condition falls into a separate third category, because every surviving condition keeps its own substance and the two that drop are replaced one-for-one.

**C1 — reconcile or accept `issuer_registry` before apply: REMAINS.** Greenfield does not touch it, because it is a property of migration `002` against the shipped function, not of any existing database. It is now handled by the companion plan's F-01 recommendation (a reconciling migration `012`).

**C2 — reconcile or accept the `register-identity` reservation column before apply: REMAINS.** Same reasoning; handled by the companion plan's F-02 recommendation (a code change to `register-identity.ts`). This is the condition that currently makes the core registration path return 500, so it is the sharpest go-live blocker.

**C3 — founder decision, in writing, on the read posture of every public-read table: REMAINS, and greenfield makes it cheaper to get right.** Greenfield makes this the one moment where the posture can be set before there is any data to expose. The tables the security verdict's finding F-03 flagged as unnecessarily public — `groups`, `group_members`, and `agent_profiles`, each carrying a `USING (true)` public-read policy in migration `002` — are created by the apply itself, so applying `002` as committed *introduces* anonymous read of group charters, membership lists with roles, and agent-profile metadata on the fresh project. I carry the security verdict's recommendation unchanged: tighten `nfc_issuer` and `nfc_cards` to service-only, and extend the same reasoning to `groups`, `group_members`, and `agent_profiles`; keep `nip05_identifiers` (and, if a published NIP-05 document requires it, `lightning_addresses`) public only where a shipped public read path actually needs them. Because the project is empty, choosing the tighter posture before the apply costs nothing and avoids a later migration.

**C4 — make the pre-check data-loss query robust: DROPS.** It existed to make a row-count query tolerate the absence of a first-version table so the data-loss decision stayed decidable. Under greenfield there is no first-version data and no data-loss decision, so the condition is replaced one-for-one by the **confirm-the-new-project-is-empty** query in section 2.3, which is simpler and strictly stronger for its purpose: it proves the start is clean rather than proving how much data is at risk.

**C5 — make the rehearsal environment role-faithful: REMAINS, and is now a binding requirement.** It is section 5 of this plan, and it is one of the four practices you adopted. Its re-verification is the same as before: the rehearsal log shows all eleven migrations applied with zero errors and the RLS and privilege assertions executed.

**C6 — founder lifts the promotion gate on `008`–`011`: REMAINS.** Greenfield applies `008`–`011`, so the gate must be lifted explicitly and in writing, naming the four files. It now carries slightly more weight than in v1, because the shipped `register-identity.ts` writes the four tables `010` creates, so the bot actions are only functional if `010` and `011` are promoted and applied.

**C7 — record the actual applied shape, including divergences: REMAINS.** Its substance is unchanged but its content changes with greenfield: because the project starts empty and every file applies once, the divergence risk is no longer "a pre-existing table silently no-op'd a create" (the F-01 concern under additive apply) but "did any file error, and did the applied shape match the rehearsal reference". The applied-state record from section 2.4 plus the shape diff in section 12 satisfy it.

**C8 — base the S1 assertion on direct evidence: REMAINS.** It is section 6 of this plan, and it is the same finding (F-09): do not rely on the invariant checker on Windows; use the direct key-material query plus independent inspection.

**C9 — snapshot verified restorable before apply: DROPS.** It was the rollback control for a data-bearing database. Under greenfield the new project starts empty, so its greenfield equivalent is the pair of facts stated in section 11: the start is empty (verified, section 2.3), and the dependable rollback is a fresh empty project — with the post-apply verification standing in for the snapshot's role as the "known-good reference". The one place a preserve artifact is still required is the **deletion of the old project**, and that is covered separately as the subject of section 2.1 and the preserve-artifact statement in section 18, not as C9.

**C10 — append-only decision for `sign_event_audit`: REMAINS.** The decision — whether the audit table's append-only intent is enforced in the schema (a `BEFORE UPDATE OR DELETE` trigger that raises) or accepted in writing as application-only — must still be made before or with the `011` apply. The security verdict's recommendation stands: enforce it in DDL.

**C11 — credential boundary reaffirmed: REMAINS, unchanged.** It is section 7 of this plan: no agent opens `.env` or handles the service-role key or any database password at any step, and the apply record names you as the sole executor.

---

## 10. Carried open findings under greenfield (named, and outside this Work Package's two-mismatch scope)

Three security findings from the verdict are not resolved by greenfield and are **not** in the scope of the companion code-reconciliation plan, which is bounded to the two mismatches F-01 and F-02. I name them here so they are carried knowingly rather than discovered later, and so the founder can decide whether to fold any of them into the apply.

The first is finding **F-03** — the public-read policies on `groups`, `group_members`, and `agent_profiles`. It is carried by condition C3 and discussed in section 9.

The second is finding **F-04** — `cleanup_expired_reservations()` in migration `001` is `SECURITY DEFINER` with no pinned `search_path` and with the default PUBLIC execute privilege. The impact is bounded, but it is a hardening defect the migrations carry as-is. A one-line fix (pin `SET search_path = public` and `REVOKE EXECUTE ... FROM PUBLIC`, granting to `service_role`, matching the `007` precedent) could be folded into the reconciling migration if the founder chooses; it is not in this Work Package's two-mismatch scope.

The third is finding **F-05** — migration `001` declares `username TEXT NOT NULL UNIQUE` on `nip05_identifiers` (line 28), and migration `004` adds the categoriser-aware partial unique index without ever dropping that inline global unique (I read both files and confirmed `004` drops only the `domain` column and the non-existent `idx_nip05_username_domain` index). The practical effect on the fresh database is that the categoriser design cannot hold the same username under two different prefixes or roots — a username claimed under `my.` cannot be claimed under `our.`. This is a functional defect, it will be realised exactly once by the greenfield apply, and the section-3 smoke test should assert the intended categoriser behaviour so that it is found deliberately rather than as a later "the categories don't work" bug. It is outside the two-mismatch scope of the companion plan, and whether to drop the residual global unique is a founder decision.

---

## 11. Rollback, adjusted for greenfield

None of the eleven migrations ships a down-migration section; they are forward-only. Under greenfield this is materially simpler than it was in v1, and the simplification should be stated plainly rather than carried over as if the old complexity still applied.

The primary rollback for a failed or unsatisfactory apply against the **empty** new project is to **delete the new project and create another empty one**. Because it starts empty and has no users, this costs nothing that is not regenerable — the schema is the migration files, which are in git, and the project holds no data worth preserving at that point. This is the dependable rollback while the project is still empty, and it is cheaper and more certain than a reverse-migration sequence. The surgical alternative, if you prefer not to rebuild, is the per-migration reverse path from v1 (drop `sign_event_audit` for `011`; drop the four `010` tables and `text_array_all_match` for `010`; drop `frost_mfa_bindings` for `009`; drop `nfc_backups` then `nfc_cards` then `nfc_issuer` for `008`; drop `rate_limit_counters` and `increment_rate_limit` for `007`; drop the `status` column and its index for `006`; drop `nip98_seen_events` for `005`; `004` reverses only by rebuilding the four `003` tables and the `domain` column; and so on). These reverse statements must be proven in the rehearsal first, per section 5.

The point at which the rollback stops being cheap is the moment the project holds data you care about: the first real identity, the first real group, or any test data you decide to keep. From that point the dependable rollback is a verified `pg_dump` snapshot taken before the change you might need to undo, not a reverse migration and not reliance on the platform's automatic backup window. I mark the exact retention behaviour of your project plan as `[REQUIRES VERIFICATION]` for you to confirm before the apply, and I recommend a manual `pg_dump` immediately before the apply as the reliable artifact rather than the platform's automatic backups.

---

## 12. Verification — the exact checks that prove the live schema matches the migrations

These are the assertions that must pass, with the exact query and the exact expected result, so a verifier can run them without inventing criteria. They are the v1 set adjusted for greenfield: the v1 pre-check's catalogue queries are not discarded, they move from "discover unknown legacy state" to "verify the fresh project after apply", and v1's assertion 12 (the reserved check for the `issuer_registry` inconsistency) is replaced by the reconciliation check.

The first assertion is **completeness**. Exactly the twenty-two target tables exist in `public`, and no stale-only table remains. The twenty-two are `nip05_identifiers`, `lightning_addresses`, `rate_limits`, `username_reservations`, `groups`, `group_members`, `group_invitations`, `agent_profiles`, `agent_spend_policies`, `agent_delegation_constraints`, `issuer_registry`, `nip98_seen_events`, `rate_limit_counters`, `nfc_issuer`, `nfc_cards`, `nfc_backups`, `frost_mfa_bindings`, `nostr_identity_bindings`, `delegated_authority`, `role_grants`, `approval_policies`, and `sign_event_audit`. It passes only if all twenty-two are present and the four `003`-era tables are absent. It fails if any of the twenty-two is missing or any dropped table is present.

The second assertion is **shape**. The live `information_schema.columns` output matches the rehearsal's known-good output with a zero difference. This single diff is the strongest structural assertion in the list, because it catches every column-level mismatch at once — including that `nip05_identifiers` has `subdomain_prefix` and `root_domain` and not `domain`; that `lightning_addresses` has `lnurl_callback`, `min_sendable_msats`, `max_sendable_msats`, `metadata_json`, and `is_imported` and not `lud16` and not `domain`; that `rate_limits` has `identifier`, `endpoint`, `window_start`, and `request_count`; and that `username_reservations` has `reserved_by_pubkey`. Note explicitly that this assertion passing does **not** prove the shipped code works — that is the smoke test's job (section 4).

The third assertion is the **categoriser constraints**: `nip05_subdomain_check` exists with `subdomain_prefix` constrained to `my`, `our`, `agent`; `nip05_root_domain_whitelist` exists with the three whitelisted roots; `la_subdomain_check` and `la_root_whitelist` exist (the latter including the `OR is_imported = true` allowance); and the partial unique index `idx_nip05_unique_per_categorizer` exists on `(username, subdomain_prefix, root_domain) WHERE is_active = true`. This assertion should be paired with the smoke-tested categoriser behaviour described under F-05 in section 10, so the residual global unique is either confirmed absent (if you choose to drop it) or its restriction is confirmed as intended.

The fourth assertion is the **consent lifecycle**: `group_members` has `gm_status_check` with values `active` and `invited`, and `UNIQUE (group_id, member_pubkey)`.

The fifth assertion is the **shared rate limiter**: `rate_limit_counters` has a primary key on `(identifier, endpoint, window_start)`; the `increment_rate_limit` function exists and is `security_definer` with `search_path = public`; and `service_role` has `EXECUTE` on it while `anon` does not.

The sixth assertion is the **`010` approval-policy controls**: the `UNIQUE (group_id, action_kind)` constraint exists on `approval_policies`; the partial unique index `idx_apol_active_unique` exists on `(group_id, action_kind) WHERE status = 'active'`; the `apol_threshold_within_approvers` check exists with the definition `cardinality(approver_pubkeys) = 0 OR threshold <= cardinality(approver_pubkeys)`; `threshold >= 1` is enforced; and the four `010`-created tables all carry their `*_service_only` policies.

The seventh assertion is the **`011` audit controls**: `sign_event_audit` has a `bigserial` primary key; the `sea_denial_reason_required` check and the `sea_denial_reason_absent_when_allowed` check exist; the `delegation_id` foreign key is `ON DELETE SET NULL`; and the `group_id` foreign key is `ON DELETE CASCADE`.

The eighth assertion is **RLS coverage**: `rls_enabled` is true for all twenty-two tables.

The ninth assertion is **RLS policy posture**, table group by table group. For `nip98_seen_events` and `rate_limit_counters`, the expected result is zero policies — service-role-only by absence. For `username_reservations`, `group_invitations`, `agent_spend_policies`, `agent_delegation_constraints`, `nfc_backups`, `frost_mfa_bindings`, the four `010` tables, and `sign_event_audit`, the expected result is a single `*_service_only` policy and no policy readable by `anon` or `authenticated`. For the discovery tables, the expected result is whatever read-posture decision you record (C3) — and if you take the tighter recommendation, `groups`, `group_members`, `agent_profiles`, `nfc_issuer`, and `nfc_cards` move to `*_service_only` rather than public-read.

The tenth assertion is the **S1 invariant on direct evidence**: the `information_schema.columns` query for the forbidden column names (`encrypted_nsec`, `nsec`, `user_salt`, `private_key`, `secret_key`) returns zero rows, and independent inspection of the eleven files confirms no key-material column. As section 6 states, do not substitute the invariant checker's exit code for this.

The eleventh assertion is the **belt-and-braces grants**: for `rate_limit_counters`, `nostr_identity_bindings`, `delegated_authority`, `role_grants`, `approval_policies`, and `sign_event_audit`, `has_table_privilege('anon', 'public.<table>', 'SELECT')` returns false.

The twelfth assertion is the **reconciliation check**, replacing v1's reserved check: `issuer_registry` carries the reconciled column set that the shipped `issuer-registry.ts` actually queries, and the `register-identity` registration path returns 201 rather than 500 — both proven by the section-3 functional smoke test, and not by a shape diff alone.

A verifier — the Test & QA Agent reviewing the captured evidence — confirms all twelve assertions against the captured outputs. Because the schema metadata and the smoke results are captured as saved files, an independent pass can be done without touching the database again.

---

## 13. `docs/DEPLOYMENT.md` reconciliation — still a separate bounded change-group

`C:\Users\ov1kn\Documents\satnam-v0.2\docs\DEPLOYMENT.md` is stale and must eventually be fixed, but not in this package and not by this Work Package. Its section 3.2 still instructs a reader to paste a hand-written SQL block into the Supabase SQL editor, headed "Satnam v2 Schema — 4 retained tables", and that block creates five tables whose shape does not match migrations `001` through `011`. I did not re-read it in this Work Package (it is outside the authorised input list), so I make no new claim about its contents beyond what the v1 plan and the security verdict already recorded; the security verdict cites its section 3.2 at lines 124 and 131–142 and, notably, records that the stale block creates the **code** shape of `issuer_registry` and the `username_reservations.pubkey` column. That is directly relevant to the companion plan, because it is the likely origin of both mismatches — the code was written against the stale block, not against the committed migrations. That is one more reason the two mismatches are properties of the code/DDL pair and not of any database.

I propose this document fix as a SEPARATE bounded doc-edit change-group with its own gate, single file (`C:\Users\ov1kn\Documents\satnam-v0.2\docs\DEPLOYMENT.md`), routed implementation-agent then test-qa-agent, and run after the schema decision is settled so the document describes the method actually chosen. Its own implementation should read the file in full and confirm the exact column widths and types of the legacy block, since the companion plan's reconciling migration should be consistent with whatever shape the code's payloads actually produce.

---

## 14. Execution allow-list

The exact file allow-list for any future execution of this plan. If the chosen path needs no new SQL, there are no repository file changes at all — the apply is performed by you in the SQL editor. If the reconciling migration from the companion plan is authorised, the only new file permitted is `C:\Users\ov1kn\Documents\satnam-v0.2\database\migrations\012_<name>.sql`, created as a new file and never by editing `001`–`011`. If the F-02 code fix is authorised, the only function file permitted is `C:\Users\ov1kn\Documents\satnam-v0.2\netlify\functions\register-identity.ts`. If the documentation change-group is authorised, the only file permitted is `C:\Users\ov1kn\Documents\satnam-v0.2\docs\DEPLOYMENT.md`. Evidence files for this package go under `C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\10-october\08-plan-supabase-schema-replacement\`.

Explicitly OUTSIDE the allow-list and not to be touched by this work: migrations `001` through `011`, `C:\Users\ov1kn\Documents\satnam-v0.2\netlify.toml`, `C:\Users\ov1kn\Documents\satnam-v0.2\package.json`, `C:\Users\ov1kn\Documents\satnam-v0.2\.github\workflows\ci.yml`, anything under `src\`, the other seven `netlify\functions\` files, the three `_lib\` files, `.env` or any credential file, and the satnamd tree at `C:\Users\ov1kn\satnamd`.

---

## 15. Acceptance criteria

Each criterion is verifiable and each can fail.

One: the empty-project confirmation of section 2.3 has been run and its raw output captured, showing zero `public` tables and all three Supabase roles present; it fails if the output is missing or shows any table present.

Two: the role-faithful rehearsal of section 5 has applied `001` through `011` in order with zero errors, the S1 check returning zero rows, and the shape diff against the reference returning zero differences; it fails if any migration errored, if the S1 check returned rows, if the diff is non-zero, or if the environment was not role-faithful.

Three: the full functional smoke test of section 3 has been executed, and every named path returns its asserted result, including the register path returning 201 and the issuer-registry GET and POST returning 200; it fails if any path returns 500 or fails its assertion.

Four: the two reconciliation changes are either landed or explicitly risk-accepted in writing, before the live apply; it fails if the apply proceeds with a broken `issuer_registry` or a 500-returning registration path and no written acceptance.

Five: a founder decision is recorded on the read posture of every public-read table (C3), with a Security Agent verdict; it fails if the posture is left undecided or the review is absent.

Six: the founder's promotion of `008`–`011` is recorded in writing, naming the four files (C6); it fails if the apply proceeds without it.

Seven: the append-only decision for `sign_event_audit` is recorded (C10); it fails if `011` is applied with the question left open and unaccepted.

Eight: the live apply is executed only under a Founder Deployment Authorization naming the exact migration files, the exact target project, and the window; it fails if any file is applied without one.

Nine: the post-apply verification set of section 12 passes all twelve assertions with captured output; it fails if any assertion fails.

Ten: an applied-state record naming each migration and its apply time is written; it fails if the record is absent.

Eleven: the credential boundary of section 7 held throughout — no agent opened `.env` or handled any credential; it fails if the apply record does not name you as the sole executor.

---

## 16. Founder decision points

Each of these you must decide, and I give a recommendation for each.

The first is whether to take the optional final `pg_dump` of the old project before deleting it (section 2.1). My recommendation: take it, unless you are certain nothing there is worth recovering; the cost is trivial and it removes the only irreversibility.

The second is which rehearsal environment to use (section 5). My recommendation: the throwaway Supabase project as primary, because only it reproduces the PostgREST error shapes the two mismatches turn on.

The third is the read posture for every public-read table (C3, section 9). My recommendation: tighten `groups`, `group_members`, `agent_profiles`, `nfc_issuer`, and `nfc_cards` to service-only, and keep public read only where a shipped public read path genuinely needs it. Because the project is empty, this is free today and costly later.

The fourth is whether to promote `008`–`011` for this apply (C6, section 2.4). My recommendation: yes, explicitly and in writing, because the shipped bot actions write the `010` tables and are otherwise live-broken.

The fifth is the append-only decision for `sign_event_audit` (C10). My recommendation: enforce it in DDL with a `BEFORE UPDATE OR DELETE` trigger that raises.

The sixth is whether to fold the two carried hardening findings F-04 and F-05 into the reconciling migration while the schema is fresh (section 10). My recommendation: fold F-04 (pin the `search_path` and revoke PUBLIC execute on `cleanup_expired_reservations`) because it is one line and the schema is about to freeze; and decide F-05 (the residual global `UNIQUE(username)`) deliberately, because it is a functional design question about whether the same username may exist under different categorisers.

The seventh is whether the two reconciliation changes in the companion plan are authorised before the apply, so the rehearsal and the live project test the shipping shape (section 1). My recommendation: authorise them first, because otherwise the rehearsal proves a shape the application is known to be broken against.

The eighth is whether to run the full write-path smoke test against the live project as well as the rehearsal, and how to clean up the test rows (section 2.6). My recommendation: run the full smoke test on the rehearsal; on live, run the read-path smokes plus one registration you accept as the first real identity, and treat that as the live functional proof; do not leave disposable test rows in the fresh project without a cleanup decision.

The ninth is whether to authorise the `docs/DEPLOYMENT.md` change-group (section 13). My recommendation: yes, but after the schema method is settled, as its own gate.

The tenth is any push. Push is founder-gated and this plan performs none.

---

## 17. Risks, blockers, and dependencies

The first and largest is that the two confirmed mismatches remain the go-live blocker. Greenfield removes the data-loss risk entirely and there is nothing to preserve, but it does nothing about F-01 and F-02; if the apply proceeds without the companion plan's fixes, the issuer endpoint and the core registration path are broken on the fresh database, and the shape verification will pass while they are broken. This is the reason the companion plan exists and the reason condition C1 and C2 REMAIN.

The second is that the six dormant tables have no shipped writer, so a greenfield apply produces a schema that is broader than any shipped code exercises. That is not a defect — it is the intended target state — but it means "the schema applied cleanly" says nothing about whether the product works, which is again the smoke test's job.

The third is the idempotency finding (section 8): any re-run of `001`, `002`, `008`, `009`, `010`, or `011` fails, the applied-state record is the mitigation, and a corpus that stops between `003` and `004` leaves four stray tables.

The fourth is the file-banner gate: `008`–`011` are committed with DO-NOT-APPLY banners, and applying them requires your explicit written promotion (C6). "What is committed" and "what is applied" must be tracked separately throughout.

The fifth is the carried hardening findings F-03, F-04, F-05 (section 10), and the carried code-readiness observations about the bare `require('ws')` in `well-known-agent.ts` and `unified-comms.ts`, which are `[REQUIRES VERIFICATION]` and are resolved by the smoke run.

The sixth is the backup-retention question (section 11), which is `[REQUIRES VERIFICATION]` and must be closed before any point at which the project holds data.

Routing and sequencing: this plan routes to you for the empty-project confirmation, the rehearsal, and the decisions; the reconciling migration and the code fix — if authorised — route to the implementation-agent, then the test-qa-agent, then the security-agent, then back to you for the apply under a Founder Deployment Authorization; the live apply is performed by you. Applying migrations to a database is a founder-gated live action. This plan authorises nothing.

---

## 18. Deletion disposition, preserve artifact, findability, and commit evidence

**Deletion disposition.** This plan deletes, removes, hides, or quarantines nothing. It records two destructive actions that are yours to take, and it names the disposition semantics of each explicitly rather than leaving them implicit. The first is the deletion of the OLD first-version Supabase project: its disposition is **delete-from-live-database, whole project**, on your stated basis that it held only testing data and no users; this plan does not perform it and does not authorise it, and it is conditioned on your decision in section 2.1. The second is the possible reshape of `issuer_registry` by a future reconciling migration `012`, whose disposition is **replace-table-shape-on-an-empty-greenfield-database**; because the table has zero rows in the greenfield project, nothing is lost, and `001` and `002` are never edited. No repository file is deleted or edited by this plan. The residual global `UNIQUE` finding (F-05) and the dormant-table candidates named in the inventory are *named only*, not executed; any future removal is a founder-gated migration with its own disposition statement.

**Preserve artifact.** No destructive path is executed by this plan, so the plan itself creates none; the only artifacts it creates are its own checkpoint and this plan (and the companion plan). If you authorise the deletion of the old project and you want the insurance, the preserve artifact is a final `pg_dump` (schema plus data) of the old project taken **before** the deletion, with its location recorded; the code preserve that already exists at `preserve/satnam-seven-stack-2026-09-28` (commit `ad39d7a`) preserves code, not database data, and is not a substitute. If a future change is applied after the project holds data, the preserve artifact for that change is a `pg_dump` taken immediately before it.

**Findability record.** This plan is at `C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\10-october\08-plan-supabase-schema-replacement\supabase-schema-replacement-plan-v2-2026-10-08.md`, and its checkpoint is at `C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\10-october\08-plan-supabase-schema-replacement\checkpoint-engineering-lead-revision-2026-10-08.md`, and the companion plan is at `C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\10-october\08-plan-supabase-schema-replacement\schema-code-reconciliation-plan-2026-10-08.md`. All three are in the project's own planning tree under the correct day-led folder (`08-plan-supabase-schema-replacement`). A grep round-trip for a distinctive string in these files is recorded in the gate message that accompanies this Work Package. The v1 plan remains at `C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\10-october\08-plan-supabase-schema-replacement\supabase-schema-replacement-plan-2026-10-08.md` as the preserve of the prior state.

**Commit evidence.** No commit was created. This is a planning-only package; no tracked file in the satnam repository was modified, and the artifacts are new planning files in the project's own planning tree. Under the Work-Package Commit Rule a local commit is authorized only at a passed gate; this package's gate is your approval of the plans, and that approval does not yet exist, so no commit and no push occurred. Evidence: `git status` against `C:\Users\ov1kn\Documents\satnam-v0.2` shows the working tree at commit `e31bd39` on branch `master` with only the planning folders untracked, and no tracked file modified.

---

## 19. Decision Required

The decision: whether to adopt this revised greenfield plan, resolve the carried decisions in section 16, and authorise the companion code-reconciliation plan's two fixes **before** the rehearsal and the live apply so the tests exercise the shape that will actually ship.

The options. Adopt this plan and the companion plan together, resolve the section-16 decisions, and proceed to the empty-project confirmation and the role-faithful rehearsal; or adopt this plan but defer the two reconciliation fixes, accepting that the rehearsal and the live apply will demonstrate the known breakage; or keep both plans as documentation and take no action.

My recommendation: adopt both plans together and resolve the section-16 decisions in order, with the reconciliation fixes authorised first, because going greenfield has removed every obstacle except the two code-versus-schema mismatches, and those two are meaningfully cheaper to fix now — on an empty database, before any data exists — than at any later point.

**Founder approval required: Yes** — for this plan, for the companion code-reconciliation plan, for the empty-project confirmation and the rehearsal (database contact), for the deletion of the old project, for the read-posture decisions, and for any future application of migrations under a Founder Deployment Authorization. No approval is required for the drafting of these plans, which is what this Work Package did.

---

## Required Output Format

**Objective.** Revise the Supabase schema-replacement plan for a greenfield database — replacing the drop-versus-additive discussion with the create-empty-project, confirm-empty-and-roles, apply-in-order, verify, smoke-test sequence — and fold in the four founder-adopted practices, while re-stating the security verdict's conditions C1–C11 against greenfield.

**Inputs used.** The founder decision record of 2026-10-08; the v1 plan (read in full, including its tail); the security verdict (read in full, all findings F-01 to F-11 and conditions C1 to C11); all eleven migrations `001`–`011` (read in full); `netlify/functions/issuer-registry.ts` and `netlify/functions/register-identity.ts` (read in full), plus the other six shipped functions and the three `_lib` helpers (read in full) to build the read/write inventory; `wp-eval1-data-inventory.md` and `wp-eval4-nip-minimal-placement.md` (read in full); the 2026-10-08 repository state map (read in full); `scripts/check-invariants.mjs` and `package.json` (read in full); and git reads (HEAD, branch, status, tracked-file listings).

**What I found, drafted, or changed.** The greenfield decision removes the drop-versus-additive question and the legacy-data risk, and it replaces the legacy pre-check with a confirm-empty check and the snapshot with a verified-empty start plus post-apply verification. It does not fix F-01 or F-02, which remain the critical path and are planned separately. Two of the eleven security conditions drop (C4 becomes the empty-project confirmation, C9 becomes the verified-empty start) and nine remain (C1, C2, C3, C5, C6, C7, C8, C10, C11); no condition falls into a third category. The functional smoke test inventory names every shipped read and write path and its assertion; the "unreachable branch" characterisation is corrected to a 500 that fails registration closed; the role-faithful rehearsal trade-off is stated with a recommendation; and the invariant-checker Windows-vacuity caveat is made an obligation with direct-evidence substitutes. This plan is a new file; the v1 plan is preserved unedited.

**Assumptions and conflicts.** Assumption: the eleven files I read are the artifact this plan applies, and the repository state is commit `e31bd39` on `master`, both confirmed by git reads. Conflict surfaced, not silently reconciled: the shipped code's `issuer_registry` and `username_reservations` shapes agree with the stale `docs/DEPLOYMENT.md` §3.2 block rather than with the committed migrations, which the security verdict already recorded and the companion plan resolves. Conflict carried: `nip05-resolver.ts`'s header claims Supabase-backed rate limiting but its implementation is in-process memory only; `well-known-agent.ts` and `unified-comms.ts` use a bare `require('ws')` under a `"type": "module"` project, marked `[REQUIRES VERIFICATION]`.

**Claims requiring verification.** Whether the Supabase SQL editor honours the migrations' explicit `BEGIN`/`COMMIT` so a failed file aborts cleanly (resolved in the rehearsal); the live project plan's backup retention and restorability; whether the PostgREST error shapes for F-01 and F-02 are exactly as read from the code (resolved by the rehearsal smoke test); whether the bare `require('ws')` calls execute under Netlify's bundler; and whether the CI runner executes S1 and S9 non-vacuously on a Unix runner.

**Risks, blockers, dependencies.** Blockers to go-live: F-01 and F-02 (critical path, in the companion plan), the `008`–`011` promotion gate (C6), and the read-posture decision (C3). Dependencies: the empty-project confirmation, the rehearsal, and the apply are all founder-executed or founder-authorised and all require database contact, which is founder-gated. Highest residual risk if the mismatches are ignored: a greenfield database that passes shape verification while the issuer endpoint and the core registration path are broken.

**Recommended next action.** Approve both plans; resolve the section-16 decisions in order; authorise the two reconciliation fixes first; then run the empty-project confirmation and the role-faithful rehearsal.

**Founder approval required: Yes.**

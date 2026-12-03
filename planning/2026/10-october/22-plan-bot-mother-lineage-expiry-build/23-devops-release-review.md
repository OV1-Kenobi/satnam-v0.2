---
type: review
date: 2026-10-21
project: satnam-v0.2
status: complete
gate: G5-DevOps — deployability and release-posture review (no deploy, no apply)
role: devops-release-agent
plan_id: 22-plan-bot-mother-lineage-expiry-build
verdict: NOT READY — for apply
range: fb72356..79d1073
head: 79d1073449e8d95a85e67728fb32104de22c277f
tags: [devops, release-posture, migration-015, apply-order, rollback, operator-checklist, netlify, ci, greenfield, g5, satnam-v0.2]
---

# DevOps & Release Review — G5

## Readiness verdict

**NOT READY — apply is not authorised today, and the migration's own mandatory pre-apply evidence step cannot be executed as written; both are fixable, and neither is a defect in the DDL's design.**

One line, stated exactly: 015 cannot be applied now, because it carries its own `DO NOT APPLY` banner and lies outside every founder lift that exists on the record, and because operator checklist step 10 — the step the file says is required before apply — names a dependency chain that fails at its third file and omits the assertion of the feature this change-group exists to add.

---

## 1. Artefact identity and method

**Assessed artefact.** `C:\Users\ov1kn\Documents\satnam-v0.2`, branch `master`, HEAD `79d1073449e8d95a85e67728fb32104de22c277f`. Change-group `fb72356..79d1073`: 29 files, +14,583 / −318. The migration under review is `database/migrations/015_bot_lineage_and_expiry.sql`, 714 lines, 41,702 bytes, added at `e3329db` and amended at `dd8f4a4` (R-WPB-1).

**What I read, in full.** `00-work-order.md`; `08-founder-decisions-and-n424-dual-use-scope.md`; `16-amendment-d2-deferrability-and-withdrawal.md`; `18-amendment-r-wpb-1-row-version.md`; `19-security-implementation-verdict.md` (all 319 lines); `015_bot_lineage_and_expiry.sql` (all 714 lines); the full text of `008`, `009`, `011`, `013`, `014` and the full text of `010` (488 lines, because 015's dependency on it is the whole question); `012`'s header; `.github/workflows/ci.yml` (299 lines); `netlify.toml` (79 lines); `15-explainer-windows-vacuity-caveat.md`; `20-birth-sequence-order-wpf.md`; `21-wp-f-change-group-record.md`; `tests/database/migration-015.test.ts` (header, helpers, test names and the gate-posture block); the two 2026-10-08 founder records that bear on the greenfield decision and the banner lift; `scripts/check-deps.mjs`; `package.json`; `.gitignore`; `docs/DEPLOYMENT.md` §3.2.

**What I executed.** Read-only repository inspection only: `git rev-parse`, `git log`, `git diff --stat`, `git diff --name-status`, `git status`, `git check-ignore`, `git ls-files`, file reads and greps. I ran no build, no test, no database, no Netlify command. I emulated CI's invariant patterns with `rg` over the tree (§7); an emulation is not a CI run and is labelled as such.

**Boundaries honoured.** No deployment. No migration apply. No database, relay, `.env` or credential contact. No banner lift proposed. No code change, no commit, no push. I created no commit; the only files I wrote are this review and its checkpoint.

**Independence.** This review is written without the QA verdict: the plan folder holds `checkpoint-qa-g5-2026-10-21.md` but no `05-qa-verdict.md` as of this writing. Nothing here relies on QA's result, and nothing here should be read as replacing it — the acceptance criteria that require `npm run typecheck`, `npm test` and `npm run build` are QA's to evidence, not mine.

**The limit that binds every SQL statement in this document.** I did not contact PostgreSQL, so **every claim I make about what the SQL will do is a reading of documented PostgreSQL semantics, not an observation** — exactly the standard the migration applies to itself. Where a finding depends on that distinction I say so. Where it depends only on hard DDL references (a table that a `REFERENCES` clause names), no engine is needed and I say that too.

---

## 2. The dependency graph, and the apply order

### 2.1 The true graph

Fifteen files, and the edges are not the numeric sequence. Verified by reading the objects each file creates and consumes:

- `001_v2_schema.sql` creates `nip05_identifiers`, `lightning_addresses`, `rate_limits`, `username_reservations`, and `update_updated_at_column()` (line 56).

- `002_groups_agents_whitelist.sql` creates `groups` (line 39), `group_members`, `group_invitations`, `agent_profiles`, `agent_spend_policies`, `agent_delegation_constraints`, `issuer_registry`; its triggers call `update_updated_at_column()`, so **002 → 001**.

- `003` creates four directory tables; **004 drops those four with `CASCADE`**, so **004 → 003** (and 003 must not be re-run after 004 without recreating them).

- `005` creates `nip98_seen_events`; `006` alters `group_members` (created by 002) to add `status`, its `gm_status_check` and an index, so **006 → 002**; `007` creates `rate_limit_counters`. None of the three is a dependency of `013`–`015`.

- `008` creates `nfc_issuer`, `nfc_cards`, `nfc_backups`.

- `009` creates `frost_mfa_bindings` with `REFERENCES nfc_cards(id)` → **009 → 008**.

- `010` creates `nostr_identity_bindings`, `delegated_authority`, `role_grants`, `approval_policies`; all four carry `REFERENCES groups(id)` and two triggers call `update_updated_at_column()` → **010 → 002, 001**.

- `011` creates `sign_event_audit` with `group_id uuid NOT NULL REFERENCES groups(id)` and `delegation_id uuid REFERENCES delegated_authority(id)` → **011 → 002, 010**.

- `012` reshapes `issuer_registry` by `ALTER` → **012 → 002**.

- `013` drops policies and revokes privileges **on tables** across 001, 002 and 008 → **013 → 001, 002, 008**.

- `014` installs triggers on `sign_event_audit` → **014 → 011**.

- `015` alters `nostr_identity_bindings`, alters `delegated_authority`, drops `idx_da_active` (010:266) and creates `spawn_events` with `REFERENCES groups(id)`, `REFERENCES nostr_identity_bindings(id)`, `REFERENCES delegated_authority(id)` → **015 → 002, 010**.

The three edges the file itself records (`015:82-85`) are correct and are a subset: `008 → 013`, `011 → 014`, `010 → 015`. The edges the file does **not** record are the ones that matter for an operator, because they cross the bannered/un-bannered line: **011 → 010 → 002 → 001**, and **013 → 001, 002**.

### 2.2 The only correct apply order

One topological order, and it is the numeric one:

```
001 → 002 → 003 → 004 → 005 → 006 → 007 → 008 → 009 → 010 → 011 → 012 → 013 → 014 → 015
```

Stated precisely, because the file's own phrasing (`015:82-85`, "Numeric order is NOT a valid apply order while the banners stand") is a statement about the *bannered subset*, not about the full set: the numeric sequence is a valid topological order of the graph above and is the only one that should be used, because it is the order that will be rehearsed and recorded. The graph tolerates a few permutations (007 before 003, 012 anywhere after 002); an operator should not exercise that freedom, because the rehearsal and the apply must be the same pass or the rehearsal proves nothing about the apply.

The file's sentence becomes true the moment the bannered files are skipped, which is the only thing an operator can do while they are bannered: `013` needs the tables from 001/002/008, `014` needs the table from 011, `015` needs the tables from 010. So the executable order today is: **001, 002, 003, 004, 005, 006, 007, 012** — and stop. Nothing after 012 can run.

### 2.3 The banner position — stated plainly, and the conflict in the record

**No apply can happen at all until the banners are lifted.** That is true and it is not a formality: four of the fifteen steps (`008`, `009`, `010`, `011`) carry `DO NOT APPLY`, and three later files have those four as hard prerequisites, so the tail of the set is unreachable. `015` carries a fifth banner of its own.

Three facts the founder needs, none of which I will resolve:

1. **The banners are still in the files.** `008:2`, `009:2`, `010:2`, `011:2` each read `DRAFT FOR REVIEW ONLY — DO NOT APPLY`. `015:2` reads `DRAFT FOR REVIEW ONLY — DO NOT APPLY — DO NOT PROMOTE WITHOUT FOUNDER GATE`. No file in the set has been de-bannered; the migration test asserts this (`tests/database/migration-015.test.ts`, `does not lift, edit or reorder the banners on 008 through 011`).

2. **A 2026-10-08 founder record says the gate is lifted.** `planning/2026/10-october/08-plan-supabase-schema-replacement/founder-decisions-2026-10-08.md`, D5 item 2: *"'DO NOT APPLY' gate on migrations `008`-`011`: adopted — the gate is lifted, to be applied as part of the greenfield set `001`-`014`."* That record is `status: active`, and it says D5 is "in writing", which is the form DEPLOYMENT.md requires.

3. **Everything written since treats the banners as standing.** `docs/DEPLOYMENT.md:87` (committed in this repo) says the founder "must lift those gates explicitly and in writing before applying them". The 2026-10-21 work order (line 14) excludes banner-lifting from this task's authority. `19` condition 7 says "`015` stays unapplied and `010`'s banner stays in place". `21` §4 repeats it.

**That is a contradiction between two governing records, and it is the first blocker.** I am not proposing which way it resolves, and I am not proposing a lift. The operational consequence is unambiguous either way:

- If D5.2 governs, then the four files still carry stale text that will be read as a prohibition by whoever applies them, and the lift covers `001`–`014` **only** — it does not cover `015`, which did not exist on 2026-10-08.

- If D5.2 does not govern (superseded, or descriptive rather than operative), then no banner has been lifted at all, and `008`–`011` and `015` are all blocked.

- **Under both readings, `015` has no apply authority.** No record anywhere names it. Its own banner, its own header (`015:32-36`, "THIS FILE IS STILL NOT APPLY-READY"), and `19` condition 7 all say so.

I record this as finding **DEV-G5-01 (blocking, founder-only)** in §8.

### 2.4 A premise in my own brief that the artefact contradicts

My brief describes `012`–`015` as "the un-bannered tail". **`012`, `013` and `014` are un-bannered. `015` is not** — it carries the strongest banner form in the set (`015:2`, three prohibitions rather than one). Anyone treating 015 as part of an un-bannered tail would be treating a bannered file as cleared. Correcting this in the review record is the point of raising it.

And the substantive answer to the question behind it: **no, the tail cannot be applied to a fresh project without the bannered files.** There is no subset of `012`–`015` that executes on an empty database:

- `012` alters `issuer_registry`, which 002 creates.

- `013` drops policies and revokes privileges on tables created by 001, 002 and 008; a `DROP POLICY ... ON <absent table>` or `REVOKE ... ON TABLE <absent table>` cannot succeed (documented semantics: `IF EXISTS` covers the policy, not the relation).

- `014` triggers `sign_event_audit`, which 011 creates; 011 itself needs `groups` (002) and `delegated_authority` (010).

- `015` alters two tables that only 010 creates and references `groups`, which 002 creates.

So "apply the un-bannered ones now, the rest later" is not available. The set is one pass or nothing.

---

## 3. Rollback posture

**House convention: forward-only, no down-migration.** 015 ships none (`015:94`, and the test asserts the absence). `008`'s header records rollback as "migration-down + table-drop in disposable copy only"; `014` carries a four-line per-file rollback comment; 015 carries none.

**What is genuinely safe: a failed apply.** The whole file is one `BEGIN;` … `COMMIT;` block (`015:195`, `015:714`). PostgreSQL DDL is transactional, so an error anywhere in the file rolls the entire file back and leaves the pre-apply schema. There is no partial-application state to clean up, and no half-created table to reason about. This is worth stating positively because it is the strongest rollback property the migration has, and it is a property of the file's shape rather than of anyone's discipline.

**What is not safe: an applied-and-then-found-wrong migration.** Once committed, recovery is one of two things, and they are not equivalent.

**(a) On the greenfield database — the current posture — recovery is: drop what 015 created and re-apply a corrected file.** The compensating sequence is short and it works because the database is empty:

1. `DROP TABLE spawn_events;` — takes its six indexes, its primary key, its two triggers, its RLS policy and every `se_*` CHECK with it.

2. `DROP FUNCTION spawn_events_append_only();` — a trigger function is not dropped with its table.

3. `DROP INDEX da_one_active_per_delegatee;` and **re-create the non-unique `idx_da_active`** on `(group_id, delegatee_pubkey) WHERE status = 'active'` that 015 deleted at line 456, or the "rolled back" schema is not 010's schema.

4. `ALTER TABLE delegated_authority DROP COLUMN superseded_by, DROP COLUMN superseded_at, DROP COLUMN revocation_reason;` — this drops the auto-named self-FK and the six CHECKs that reference those columns.

5. `ALTER TABLE delegated_authority DROP CONSTRAINT da_revoked_at_required;` — **this one does not come with the columns.** It references only `status` and `revoked_at`, both pre-existing, so it survives step 4 and would silently remain as a constraint stricter than 010. It is the one asymmetry in the compensation.

6. `DROP FUNCTION da_supersede_and_insert(uuid, text, text, integer[], timestamptz, text, text);`

7. `ALTER TABLE nostr_identity_bindings DROP COLUMN expires_at;` — takes `nib_offspring_expiry_required`, `nib_expiry_after_creation` and `idx_nib_expiry` with it.

Cost: zero rows lost, because a correct greenfield apply leaves `spawn_events` empty until a bot is actually birthed. That is the whole difference from a live database, and it is the reason 015's cost is "one column and one CHECK now" (`18`, section "The decision").

**(b) On a live database — not the current posture — the honest answer is: restore from a pre-apply snapshot, and only that.** An in-place compensation script is not a restore and should not be described as one:

- It destroys `spawn_events`, which is the lineage evidence the table exists to make immutable. Every birth and death recorded since the apply is gone, and gone silently — the `se_append_only` triggers refuse `UPDATE`/`DELETE`/`TRUNCATE`, so the only way to remove rows is for the table owner to disable or drop the triggers, an act that leaves no trace in the database at all.

- It cannot reconstruct anything the corrected migration would have written instead.

- It is an approximation of 010's schema, not an inverse of it (step 3 and step 5 above).

So the recovery substrate for a live database is a **pre-apply `pg_dump` of the target project, taken and verified before the apply**, restored into a replacement project. I did not inspect the target project's plan or its backup/PITR capability and make no claim about it; whether a managed backup exists is a founder-confirmed precondition, not something this review can assert. On a database with users, "restore from snapshot" also means "lose every write between the snapshot and the discovery" — which is why the only defensible posture for 015 is the one it has: apply it to an empty database first, and treat the first live apply as a separate decision with its own authorisation.

**One further property worth naming, because it cuts against rollback.** The append-only design means a wrong row cannot be corrected in place; it can only be corrected by adding a row, or by the owner removing the guard. A migration that is "found wrong" in its *constraints* is cheap to fix on greenfield and expensive on live. 015 should therefore be applied to a database whose emptiness is a checked fact, not an assumption.

---

## 4. The pre-apply evidence requirement — operator-checklist assessment

This is the heart of the gate. 015 has never been parsed or executed by PostgreSQL; the unit suite reads it as text (`tests/database/migration-015.test.ts` says so explicitly and defers nine classes of fact to the apply step); `19` §11 and §12 say the same. WP-A and WP-D put a numbered parse-and-execute check at `015:166-191` (step 10) and both the work order and the security verdict treat it as the named pre-apply evidence.

**My assessment: the checklist is well-conceived, correctly scoped, and not yet sufficient or fully executable.** Its strengths are real and should not be lost in the list of gaps: it separates file facts from database facts without hedging; it requires the observed SQLSTATEs recorded verbatim; it names the pre-existing-row validation problem (`015:151-161`) that a naive operator would miss; it says in terms that the two B1 assertions and the B2 refusal cannot be replaced by a green `npm test`; and item 3 correctly refuses the "trigger pair" shorthand in favour of all three append-only objects.

Nine gaps follow. Each names what is wrong and the step that closes it. None requires a design decision; all are edits to the header of a bannered file, which is why they are conditions rather than actions I take.

### DEV-G5-02 (blocking, executability) — step 10(a) names a chain that cannot execute

Step 10(a) says: *"apply the declared dependency chain in its stated order (008, 013, 011, 014, 010 — see DEPENDENCY above), then this file"*.

That chain fails at its fourth element, and the failure needs no engine to predict:

- `011` creates `sign_event_audit` with `group_id uuid NOT NULL REFERENCES groups(id)`. `groups` is created by `002`. Without 002, the `REFERENCES` has no target and 011 cannot be created.

- `010` creates four tables, each with `REFERENCES groups(id)`, and two triggers with `EXECUTE FUNCTION update_updated_at_column()`. `groups` is 002:39 and the function is 001:56. Without 001 and 002, 010 cannot be created.

- `013` (documented semantics, not observation) drops policies and revokes privileges on `nip05_identifiers` and `lightning_addresses` (001), `groups`/`group_members`/`agent_profiles`/`issuer_registry` (002) and `nfc_issuer`/`nfc_cards` (008). If `DROP POLICY ... ON <absent relation>` raises `42P01` — which is what the documentation says, because `IF EXISTS` qualifies the policy and not the relation — then 013 fails at its first statement.

The consequence is worse than a wasted run. The checklist's own instruction for a prerequisite failure is *"record that as a finding and route it — do not edit this file to work around it"* (`015:174-176`). An operator following the checklist literally would therefore raise a finding against a prerequisite that is not defective, and the real state — that the checklist's chain is wrong — would go into the record as a database finding. That is how a rehearsal produces a false negative.

**Closing step.** Replace the parenthetical in 10(a) with the full order of §2.2 (`001 → … → 015`), or, if the rehearsal is deliberately scoped to the minimum, with `001 → 002 → 008 → 013 → 010 → 011 → 014 → 015` and a sentence stating that 003–007, 009 and 012 are omitted *for this check only* and are still part of the production pass. Pass criterion: the chain as written applies to a fresh instance with no errors.

### DEV-G5-03 (blocking, completeness) — the checklist never asserts the change-group's headline constraint

This is the most serious gap, because it is silent.

Item 2 asserts *"Every `se_*` and `da_*` CHECK named in this file exists"*. It names two prefixes. 015 also adds **two `nib_*` constraints on `nostr_identity_bindings`** — `nib_offspring_expiry_required` (`015:213-215`) and `nib_expiry_after_creation` (`015:218-220`) — and one index, `idx_nib_expiry` (`015:224-226`). None of the three appears in any assertion in the checklist. The only place `nib_offspring_expiry_required` is mentioned is item 8, and item 8 is a *pre-check on rows that already exist* ("else `nib_offspring_expiry_required` fails"), not proof that the constraint is present or that it fires.

So the migration's C-1 rule — the reason this change-group exists: **an offspring cannot exist without a death date** — could be absent from the applied database, and every step of the checklist would pass. `spawn_events` would be perfect; the parent rule would be unverified.

**Closing step.** Add to item 2, as three assertions on the rehearsal instance:

1. `INSERT INTO nostr_identity_bindings (…, role => 'offspring', expires_at => NULL)` → refused `23514` naming `nib_offspring_expiry_required`.

2. The same insert with `role => 'adult'` and `expires_at => NULL` → **accepted** (the constraint must not over-reach; an adult with a death date nobody set is the failure mode the design names).

3. `expires_at = created_at` (or earlier) → refused `23514` naming `nib_expiry_after_creation`.

And add `idx_nib_expiry` to item 1's index list. Pass criterion: three observed SQLSTATEs plus the accepted adult row, recorded verbatim.

### DEV-G5-04 (high, executability) — the rehearsal's role set is unspecified, and three assertions depend on it

Step 10(a) says "throwaway instance (local container or ephemeral branch)". A vanilla `postgres` container has no `anon`, `authenticated` or `service_role`. That breaks the rehearsal in three places: 013's `REVOKE ALL ON TABLE … FROM anon, authenticated` needs those roles to exist; item 7's `has_table_privilege('anon', 'spawn_events', 'SELECT')` errors without them; and a behavioural RLS check run as a superuser proves nothing, because a superuser bypasses RLS regardless of the policy.

This is not a new requirement — the founder adopted it on 2026-10-08 (`founder-decision-record-2026-10-08.md`, Decisions 2–5 item 3: *"Make migration rehearsals role-faithful (anon, authenticated, service_role present) so `REVOKE` and RLS assertions are genuinely exercised"*). The checklist simply does not carry it.

**Closing step.** Add to step 10(a): the instance must be created with `anon`, `authenticated` and `service_role` present before any file is applied, and the rehearsal and the production apply must use the same role set; record how the roles were created. Pass criterion: 013 completes, and item 7's two `has_table_privilege` calls return `false` rather than erroring.

### DEV-G5-05 (high, completeness) — no positive control on the privilege revocation

Item 7 asserts the negative side only: anon and authenticated are denied. Nothing asserts that **`service_role` still has access**. A transcription that accidentally included `service_role` in the `REVOKE` at `015:667` would pass every existing assertion and break every writer in the application — the failure would surface as a production 500 on the first birth, not in the rehearsal.

**Closing step.** Add to item 7: `has_table_privilege('service_role', 'spawn_events', 'SELECT') = true` and `…, 'INSERT') = true`. Pass criterion: both true, alongside the two falses.

### DEV-G5-06 (high, executability) — the B1 assertions do not specify the transaction shape that makes them meaningful

Steps 10(c) and 10(d) are the right assertions, and the wording is right in intent: the rotation must commit, and a dangling reference must still be refused **at COMMIT**. But a deferred constraint can only be distinguished from an immediate one by *where* the error appears, and the checklist does not say how to make that observable:

- In autocommit, the `UPDATE` in 10(d) is its own transaction, so the `23503` appears at the statement — which is exactly what an immediate constraint produces. The operator would see the expected SQLSTATE and conclude deferral works, having proved the opposite.

- In 10(c), the pass criterion must include the *absence* of an error at the `UPDATE` statement, not just a returned id. "RETURNS a new id and COMMITs" is satisfied by an implementation that never deferred anything, provided the insert happened first.

**Closing step.** Specify both as explicit blocks and state where the error must appear:

```sql
BEGIN;
UPDATE delegated_authority SET superseded_by = gen_random_uuid() WHERE id = '<old id>';  -- must SUCCEED inside the block
COMMIT;                                                                                   -- must FAIL 23503 here
```

and for 10(c): the `UPDATE` inside the function must succeed with no error, and the `COMMIT` must succeed. Add a cheap catalog assertion that proves the declaration independently of behaviour: query `pg_constraint` for the self-FK on `delegated_authority` and assert `condeferrable = true` and `condeferred = true`. Pass criterion: the deferred-block error appears at `COMMIT` and nowhere earlier, and the catalog shows both booleans true.

### DEV-G5-07 (medium) — the self-FK is the one constraint in 015 with no name, so no assertion can cite it

The house convention this file claims to match (`015:89-90`, and the work order §4) is "named constraints with an abbreviation prefix". Every other constraint in 015 follows it — twenty-two named constraints in all: thirteen `se_*`, seven `da_*` and two `nib_*`. The D-2 self-reference does not:

```sql
ADD COLUMN superseded_by uuid REFERENCES delegated_authority(id) ON DELETE RESTRICT DEFERRABLE INITIALLY DEFERRED,
```

There is no `CONSTRAINT da_…` clause, so PostgreSQL generates `delegated_authority_superseded_by_fkey`. Consequences, all practical rather than theoretical:

- The operator cannot write `… WHERE conname = 'da_superseded_by_fkey'`; the checklist step I propose in DEV-G5-06 must discover the constraint by `conrelid`/`confrelid` instead, which is more error-prone.

- A rollback or repair script cannot drop it by a stable name.

- The text-level test asserts the clause's text, so nothing catches the deviation.

The constraint is correct and deferrable; the name is the gap. **Closing step:** name it `da_superseded_by_fkey` in the `ALTER TABLE`, and cite that name in the assertion. Pass criterion: `pg_constraint` shows the explicit name with `condeferrable`/`condeferred` true.

### DEV-G5-08 (medium, executability) — no fixture recipe, so the operator must invent the data being asserted on

Six assertions need rows to exist, and the checklist never says how to create them:

- 10(c)/(e) need a `groups` row and an **active** `delegated_authority` row to supersede or to fail to withdraw.

- Item 3 needs at least one `spawn_events` row, or the `BEFORE … FOR EACH ROW` trigger never fires and no `restrict_violation` can be raised.

- Item 4 needs a binding or delegation that a spawn event references.

- Item 5 needs a successor row and a predecessor naming it.

Every one of those rows has to satisfy hard constraints: 64-lowercase-hex pubkeys, `se_created_at_shape`'s exact millisecond grammar, 64-hex `prev_hash` and `row_hash`, `row_version = 1`, the birth/tombstone shape CHECKs, `da_expiry_after_creation`. An operator inventing values will hit those constraints, and a `23514` from a badly-chosen fixture is indistinguishable — in a recorded log — from a `23514` that means the migration is wrong. That is a false-positive factory, and it is the same class of defect the programme has already corrected twice: an assertion whose failure cannot be attributed.

**Closing step.** Add a literal fixture block to step 10 giving one valid group, one active delegation, one binding, and one birth row that satisfy every CHECK in the file, plus the statement that these rows are inserted **after** 015 is applied and are not part of it. Pass criterion: the fixtures insert cleanly on a correct schema, and every subsequent assertion is attributable to the object under test.

### DEV-G5-09 (medium, method fidelity) — the rehearsal mechanism is not required to match the apply mechanism

Step 10 says to record "the exact commands used", which is necessary and not sufficient. DEPLOYMENT.md:79 says the founder applies migrations "in the Supabase SQL editor or a linked `psql` session". 015 carries its own `BEGIN;`/`COMMIT;`. Applied through a client that already opens a transaction, or with `psql --single-transaction`, the inner `BEGIN` produces "there is already a transaction in progress" and the inner `COMMIT` ends the *outer* transaction — which changes when errors are observed and can leave later statements outside the intended boundary. None of that is fatal, but a rehearsal run one way and an apply run another has not rehearsed the thing that will happen.

**Closing step.** State the mechanism for both, and make them the same: either `psql -v ON_ERROR_STOP=1 -f 015_bot_lineage_and_expiry.sql` with no additional transaction flag, or the SQL editor with a note that it wraps statements itself. Record which, and run the rehearsal with that one. Pass criterion: the recorded rehearsal command and the recorded apply command differ only in the connection string.

### DEV-G5-10 (low, completeness) — two assertions are under-specified

- Item 2 says an INSERT that omits `row_version` "must be refused" without naming `23502` (`not_null_violation`). Name it, and add the direct catalog proof that there is no default: `pg_attribute.atthasdef = false` for `spawn_events.row_version`. The omission test proves the behaviour; the catalog proves the declaration, and the amendment's whole point (`18`) is that a silent default must be impossible.

- Item 7 asserts the policy is the only policy and that anon lacks the privilege, but not the behavioural result. Add: from a non-superuser connection presenting a non-`service_role` claim, `SELECT count(*) FROM spawn_events` returns 0 rather than erroring; and, if it cannot be run as a non-superuser, state in the record that the behavioural half is unproven by the apply session.

### What the checklist must additionally assert, in one list

The task names six areas. Each is covered or not, and the residual is:

| Area | Covered today | What must be added |
|---|---|---|
| `DEFERRABLE INITIALLY DEFERRED` self-reference | 10(c)/(d) behaviourally | transaction shape (DEV-G5-06), catalog booleans, explicit constraint name (DEV-G5-07) |
| `'withdrawn'` refusal | 10(e), 0A000 + unchanged row counts — **adequate** | re-run 10(c) after 10(e) to prove the guard did not break rotation |
| `row_version` with no default | item 2 (partial) | `23502` named; `atthasdef = false` (DEV-G5-10) |
| Append-only triggers | item 3, all three objects, correct | a seeded row so the row trigger can fire (DEV-G5-08) |
| RLS policies | item 7, catalog side, correct | behavioural check from a non-superuser (DEV-G5-10); role set (DEV-G5-04) |
| Privilege revocations | item 7, negative side | the positive `service_role` control (DEV-G5-05) |
| *(not named in the task, but absent)* | — | the C-1 constraints themselves (DEV-G5-03) |

**Verdict on the checklist: sufficient in structure, insufficient in content, and executable today only by an operator who already knows the dependency graph better than the file does.** That is the wrong way round: the checklist exists so that the person applying the file does not have to know more than the file says.

---

## 5. Deployment impact

### 5.1 Netlify function count — at the cap, no new function

`netlify/functions/` contains exactly eight deployable entry points, which is the cap: `check-username`, `issuer-registry`, `nip05-resolver`, `nwc-proxy`, `register-identity`, `simpleproof-anchor`, `unified-comms`, `well-known-agent`. **No file was added in the range** (`git diff --name-status fb72356..HEAD` has no `A` under `netlify/`).

`bot_authorize` is a new action **inside** `register-identity.ts`: the diff changes one array from `'bot_bind', 'bot_delegate', 'bot_approval_policy'` to `'bot_bind', 'bot_delegate', 'bot_authorize', 'bot_approval_policy'`. S9's file count is unchanged at 8/8, and there is **no headroom** — the next function-shaped idea has to be an action on an existing function or it exceeds the cap.

Hygiene note, low severity: six `.bak-*` siblings sit in `netlify/functions/` (`register-identity.ts.bak-cfui-2026-09-29`, `.bak-recon-2026-10-08`, `.bak-wpd-2026-10-21`, `.bak-wpf-2026-10-21`, plus two `.bak-depdoc-2026-10-08` files for other functions). They are gitignored (`.gitignore:24`: `*.bak-*`), untracked, and their names do not end in `.ts`, so S9 does not count them and they are not function entry points. A git-connected Netlify site never sees them. A **local-directory** deploy would upload the folder contents; I did not verify how Netlify's bundler treats a file whose extension is `.bak-wpd-2026-10-21`, and I am not asserting it does anything harmful. If the founder deploys from a local directory rather than from git, remove them first.

### 5.2 Production dependencies — unchanged, one slot spare

`package.json` and `package-lock.json` are **not in the change range** (`git diff --name-only … -- package.json package-lock.json` returns nothing). Production dependencies number **21** against the cap of 22, so `S8` has one slot of headroom and this change-group consumes none of it. The new code imports only pre-existing packages — `@supabase/supabase-js`, `@noble/curves/secp256k1.js`, `@noble/hashes` — plus repository modules. No dependency was added.

### 5.3 Environment variables, secrets and configuration — no change required

**No `process.env` or `import.meta.env` line was added anywhere in `netlify/` or `src/` in the range.** The function's environment reads are the pre-existing set (`SUPABASE_URL` / `VITE_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `NIP05_DOMAIN`, `NIP05_ROOT_DOMAIN`, `NIP05_ROOT_DOMAINS`/`NIP05_DOMAINS`, and their `VITE_` fallbacks). No new secret, no new variable, no new Netlify setting, and `netlify.toml` is untouched — so no redirect, header, CSP or `[context.production.environment]` change is required for this change-group to function.

**What *is* required, and it is not an environment variable: the schema.** The new bot actions read `spawn_events` and the new `delegated_authority` columns on every path (`bot_bind` appends; `bot_delegate` sweeps tombstones before its RPC; `bot_authorize` loads the birth row in both modes). Until 015 is applied, those actions fail — with a missing-relation error mapped to the generic 500 body, so **fail-closed, not silently permissive**, but unusable.

That gives the deploy ordering, and it matters:

- **Schema before code: safe.** 015 is additive on objects that only 010/011 create, and those tables are empty on the greenfield project; nothing currently deployed writes them, so the new constraints cannot reject a write from shipped code.

- **Code before schema: safe for everything except the four bot actions**, which return 500 until 015 lands. The allowlist change does not alter any existing action's behaviour, and no other branch was removed.

- **What must not happen:** announcing the bot actions as available on the strength of a code deploy.

### 5.4 The site build carries live client changes, not just dormant modules

This change-group also modifies `src/lib/nfc/pin-gate.ts` (+443 lines), `src/hooks/useNfc.tsx`, `src/lib/nip46/bunker.ts`, `src/lib/nip46/presence.ts`, `src/lib/vault/vault.ts` and `src/lib/vault/types.ts`, and adds `src/lib/nfc/card-authorization.ts`, `src/lib/nfc/card-counter.ts` and `src/lib/authority/*`.

`pin-gate` is imported by `src/pages/AuthPage.tsx` and `src/lib/messaging/direct-chat.ts`, not only by NFC-gated screens, so it is in the production bundle on a user-facing path. `VITE_ENABLE_NFC` is `"true"` in `[context.production.environment]` (`netlify.toml:76`). I did not trace the runtime conditions under which each path executes, and I make no claim about them; the point is narrower and sufficient: **this is not a server-only change-group. Shipping it requires a site build and deploy that changes client code on paths users reach.** QA's build evidence proves the bundle compiles; it cannot prove how it behaves. `19` §7 confirms `authorizeDelegatedRequest` has no production caller, so the card arm itself is unreachable — but the code around it is not the only thing that shipped.

### 5.5 New cross-boundary imports — a first-deploy check, not a gate condition

`register-identity.ts` now imports from `src/lib/bots/spawn-log.ts`, `src/lib/canonical/json.ts`, `src/lib/authority/credential.ts` and (type-only) `src/lib/vault/types.ts`. I checked those four for browser-only APIs (`window`, `document`, `navigator`, `localStorage`, `indexedDB`) and found none in code — only in comments. `tsc` typechecks `netlify/` and passed per WP-F §5, and the local build passed. The residual, which no gate here can close, is Netlify's own bundler resolving those `.js`-suffixed `@noble` subpaths and the `src/` graph at deploy time. Low risk; check it in the first deploy's build log.

---

## 6. Environment posture — how the greenfield decision interacts with `001`–`015`

**The decision, as recorded.** `founder-decision-record-2026-10-08.md`, Decision 1: no migration script was ever run for v0.2 because the previous version is still running; the founder will delete that project (testing data, no users) and the v0.2 database will be created fresh and empty. `founder-decisions-2026-10-08.md`, D2: acknowledged, founder-manual. **I have no evidence in the tree that the deletion or the creation has happened, and I did not inspect any project.** That is a founder action and it is unverified here.

**What it changes about applying 001–015.** Everything, in the direction of making it cheaper:

1. **The apply is a fresh single pass to an empty project.** There is no legacy schema to reconcile and no data to preserve, so the non-idempotency of the set is not a hazard on the first pass — but it is a hazard on every pass after it. A partial apply cannot be resumed by re-running the failed file if that file already inserted some objects, because the unguarded `ADD CONSTRAINT` / `CREATE POLICY` / `CREATE TRIGGER` statements in `001`, `002`, `008`, `009`, `010`, `011` and `015` will fail on the second attempt. 015's own transaction protects *it*; nothing protects the set.

2. **015 must be in the same pass as `001`–`014`, or a later pass of its own — not a mixture.** Applying `001`–`014` now and `015` in three weeks is safe, because 015 is purely additive over objects 001–014 create and nothing it touches is changed by it. Applying `001`–`015` now and then discovering that `009` was wrong is not: correcting a file in `001`–`014` after the apply means dropping the project and starting again, because those files cannot be re-run. **015 is the last file that can still be corrected cheaply, and it is the one under review.** That is the argument for holding the pass until 015's checklist has been fixed and executed, and it costs nothing — the database is not in use.

3. **The reconciliation items the greenfield does not fix** (`founder-decision-record-2026-10-08.md`, Decision 1 item 4) are already discharged in code at `2ab71bb`, and `012` is the migration half. They are outside this change-group and I did not re-verify them.

4. **The `pg_dump` recommendation on the old project is still open** (Decision 1 item 3; D2's recorded recommendation). It is not needed for 015 and it is not mine to decide, but it is the only snapshot that will ever exist of the old project, and the decision is destructive under LRN-2026-071.

**Can the tail be applied to a fresh project without the bannered files? No** — §2.4. There is no executable subset of `012`–`015` on an empty database, and `015` is bannered besides.

---

## 7. CI reality

### 7.1 What CI actually runs, and where

Four jobs, **all on `ubuntu-latest`** (`.github/workflows/ci.yml`):

| Job | Runner | What it does |
|---|---|---|
| `security-invariants` (S1–S13) | `ubuntu-latest` | inline bash steps, one per invariant, plus `node scripts/check-deps.mjs` for S8. **No `npm ci`.** |
| `typecheck` | `ubuntu-latest`, node 20 | `npm ci` → `npx tsc --noEmit` |
| `test` | `ubuntu-latest`, node 20 | `npm ci` → `npm test -- --run --reporter=verbose` |
| `build` | `ubuntu-latest`, node 20 | `npm ci` → `npm run build` → uploads `dist/` |

Triggers: `push` to `master`, and every `pull_request`; `concurrency` cancels a superseded run. **No job applies, parses or contacts a database.** `docs/DEPLOYMENT.md:79` says so too, and it is correct: "there is no automatic migration application".

### 7.2 The invariants are genuinely enforced in CI — and the Windows checker is not the gate

The fail-open local checker does not reach CI, and this is the important structural point: **CI does not run `scripts/check-invariants.mjs` at all.** It runs its own inline implementations, on Ubuntu, where `grep` and `find` exist and bash honours the single quotes that Windows `cmd.exe` splits. So the Windows vacuity described in `15-explainer-windows-vacuity-caveat.md` is confined to local runs, exactly as that document says, and the gate language it recommends — "invariants verified in CI on `ubuntu-latest`" rather than "invariants pass" — is the correct discipline.

Two honest qualifications, because "CI enforces them" is not the same as "CI proves them":

- **CI's checks share the same vacuity shape.** Every grep step ends in `|| true` and decides on whether the output is non-empty; a `grep` that fails to run produces no output and the step passes. S9 counts with `find … | wc -l` and compares to a ceiling, so a failed `find` yields `0` and passes. Only S8 takes its authority from an exit code (`check-deps.mjs` exits 1 on a cap breach or a parse failure — it is genuinely fail-closed). No check is canary-tested, so nothing in CI asserts that the checks ran. A real violation of a matched pattern does fail the build; a broken invocation does not.

- **S10 in CI is better than S10 locally.** CI excludes `--exclude-dir=_lib`, which is precisely the local false positive `15` §5 describes. I emulated it: five functions reference NIP-98 and all five call `verifyNip98(`.

### 7.3 CI has never run on this change-group, and when it does, S11 fails

`master` is **19 commits ahead of `origin/master`**. Nothing in `fb72356..79d1073` has been pushed, so **no CI run exists for HEAD `79d1073`**, and the only executed evidence for this change-group is local Windows runs, as `21` §5 records them (focused suite 38 tests, full suite 2,087 passed / 3 skipped, `tsc` clean, `npm run build` clean). Those are WP-F's reported numbers; I did not re-run them, and the QA verdict that would independently re-execute them was not present in the plan folder when I wrote this. The phrase "verified in CI on `ubuntu-latest`" cannot be used for this HEAD today.

And the first push will be red. `ci.yml:205` defines S11 as:

```
-E 'console\.(log|error)\s*\([^)]*\b(nsec|key|secret|share|proof)\b'
```

`netlify/functions/register-identity.ts:2002`, added by WP-F (`79d1073`), reads:

```ts
console.error('[register-identity] birth recorded but proof not exportable', {
```

The word `proof` is a standalone token inside the `console.error(` call, so the pattern matches, the step echoes `::error::S11 FAILED — console logging of sensitive variable`, and the `security-invariants` job exits 1. I confirmed the match with `rg` over the working tree and confirmed it is the **only** such line in `src/` and `netlify/`.

This is a **false positive in substance** — the log line carries `code`, `binding_id` and `spawn_seq`, which is exactly what the security verdict approved — and a **real, deterministic build failure** in effect. It cannot be waved through: S11 is one of the invariants the programme treats as load-bearing, and "the check is wrong here" is how checks get weakened. The fix is a wording change to the log message: `birth recorded but the proof export failed` still matches and would still be red, while `birth recorded but evidence export failed` does not match. That is a code change, it is not mine to make, and it belongs to Implementation as a G5 condition.

### 7.4 What CI cannot do for this migration, ever

`npm test` in CI runs `tests/database/migration-015.test.ts`, which reads the file as text and says so in its own header. **A green CI would prove that the file contains the right clauses. It would not prove that PostgreSQL can parse the file, that any constraint fires, that the deferral defers, or that the withdrawal refusal refuses.** No CI job can, by design. That is why step 10 exists, and it is why a green CI must never be cited as evidence that 015 is correct — the same conclusion `19` condition 7 reaches, from the other direction.

---

## 8. Founder-gated actions that remain

Each is a step someone can execute. None of them is proposed as a decision by me; the first two are the founder's alone, and I take no position on their content.

1. **Resolve the banner record (founder, blocking).** State in writing which record governs: whether `founder-decisions-2026-10-08.md` D5.2's lift is operative, and what it covers. Until that is settled, an operator reading the files sees a prohibition and an operator reading the record sees a clearance, and neither can act. **This review does not propose lifting any banner.**

2. **Authorise the apply of 015, or decline it (founder, blocking).** A separate, explicit, bounded authorisation naming the target project, the apply order of §2.2, and the evidence required before it. No record in the tree covers 015.

3. **Fix operator checklist step 10 (Implementation, blocking, then re-reviewed).** DEV-G5-02 (chain), DEV-G5-03 (the `nib_*` assertions), DEV-G5-04 (role set), DEV-G5-06 (transaction shape), DEV-G5-08 (fixtures). DEV-G5-05, -07, -09, -10 are the same edit pass. This is an edit to a bannered migration file, so it needs its own authorisation and a re-read of the header by this gate.

4. **Correct the S11 log line (Implementation, blocking for a green CI).** One word in `register-identity.ts:2002`; run `npx vitest run tests/functions/register-identity-bot-actions-lineage.test.ts` afterwards, since a test asserts the response shape and may assert the message.

5. **Push (founder).** D3 records that the push is a founder action. Until it happens, no CI evidence exists for this change-group and the invariants are unverified in the only environment that verifies them.

6. **Take the pre-apply snapshot and confirm emptiness (founder).** Before any apply: confirm the target project is empty and role-faithful, and take a verified `pg_dump` of whatever is targeted. On the greenfield this is cheap insurance; it is also the only rollback substrate that will exist if the first apply is to a database with users.

7. **Confirm the backup/PITR posture, or record the absence (founder).** §3(b) says the only recovery for an applied-and-wrong live migration is a restore. If the project has no managed backup, that is a written risk, not an assumption.

**What I recommend, as the release path.** Hold the pass. Fix the checklist and the log line, push, get CI green on `ubuntu-latest`, run step 10 on a role-faithful disposable instance and record the SQLSTATEs, then put the apply to the founder as one bounded decision. The cost of holding is zero — the database is not in use and 015 is the last file that can still be corrected for free — and the cost of not holding is a project re-create if any of `001`–`014` turns out wrong after the pass.

---

## 9. Required output format

**Objective.** Execute G5-DevOps: review the deployability, ordering, rollback posture and release readiness of change-group `fb72356..79d1073` at HEAD `79d1073`, without deploying or applying anything, and return one verdict plus the conditions that would make an apply safe.

**Inputs used.** The governing set read in full and in the mandated order (`00-work-order`, `08`, `16`, `18`, `19`); `015_bot_lineage_and_expiry.sql` in full (714 lines); the full text of `008`, `009`, `010`, `011`, `013`, `014` and `012`'s header; `.github/workflows/ci.yml`; `netlify.toml`; `15-explainer-windows-vacuity-caveat.md`; `20` and `21` (the WP-F remediation records, read so that a closed condition is not reported as open); `tests/database/migration-015.test.ts`; `scripts/check-deps.mjs`; `package.json`; `.gitignore`; `docs/DEPLOYMENT.md` §3.2; the two 2026-10-08 founder records; and repository facts from `git` (HEAD, range, name-status, status, check-ignore, ls-files) and `rg`.

**What I found, drafted or changed.** Found: the dependency graph and the fact that the executable prefix stops at 012; a contradiction between a 2026-10-08 founder record that says the 008–011 gate is lifted and four files that still say `DO NOT APPLY`, with 015 covered by no lift at all; a step-10(a) dependency chain that cannot execute because 010 and 011 require `groups` and `update_updated_at_column()` from 002 and 001; a checklist that never asserts the C-1 constraints or `idx_nib_expiry`; no positive control that `service_role` keeps its privileges; B1 assertions whose transaction shape cannot distinguish deferred from immediate; no fixture recipe; the one unnamed constraint in 015; a rehearsal whose role set is unspecified against an adopted founder practice; `015` incorrectly describable as un-bannered; function count at 8/8 with no new function; 21 dependencies with no change; no new environment variable; a client-bundle change on user-facing paths; a greenfield interaction that makes 015 the last cheaply-correctable file; CI on `ubuntu-latest` that does not run the local checker and has never run on this HEAD; and a deterministic S11 failure at `register-identity.ts:2002`. Drafted: this review and the checkpoint. Changed: nothing in the repository's code, migrations, tests, configuration, database, relay, `.env` or credentials.

**Assumptions and conflicts.** The greenfield decision is recorded but the deletion and creation are unverified — I state the posture without asserting the project state. The banner lift is contradicted across two records; I report the contradiction and take no position. My brief described `012`–`015` as un-bannered; 015 is bannered, and I correct that in §2.4. Every SQL behaviour claim in this document is documented PostgreSQL semantics, not observation, because I did not contact a database. My CI invariant findings are `rg` emulations, not a CI run.

**Claims requiring verification.** All of §4's SQLSTATE expectations, and the `42P01` behaviour of `DROP POLICY … ON <absent relation>`, are unproven until step 10 runs on a disposable instance — including the chain finding in DEV-G5-02, whose conclusion rests on hard `REFERENCES` and `EXECUTE FUNCTION` dependencies for 010/011 and on documented semantics for 013. The S11 failure is a prediction from reading the pattern, not an observed red build. Netlify's bundler behaviour on the `.bak-*` files and on the new `src/` import graph is unverified.

**Risks, blockers or dependencies.** Two blockers, neither engineering-only: no apply authority for 015, and a standing banner contradiction that only the founder can settle. Two engineering blockers behind them: the checklist cannot be executed as written, and the first push fails CI. The rollback position is safe on the greenfield and is "restore from snapshot" the moment the database has users. `docs/DEPLOYMENT.md` still describes `001`–`014` and 22 tables, so the operator runbook does not yet mention this migration at all — a documentation deferral, not an apply blocker, because the checklist travels inside the file.

**Recommended next action.** Hold the pass. Authorise the two-file correction (015's checklist header, `register-identity.ts:2002`), then push and get CI green on `ubuntu-latest`; then run the corrected step 10 on a role-faithful disposable instance and record the SQLSTATEs; then bring the apply to the founder as one bounded decision. Do not describe 015 as verified, do not apply it, and do not lift a banner.

**Founder approval required: Yes** — for the banner-record resolution (action 1), for any apply of 015 (action 2), for the push (action 5), and for the pre-apply snapshot and emptiness confirmation (action 6). The checklist corrections and the log-line fix are engineering actions within a passed gate and do not each need a separate founder approval, but the checklist edit touches a bannered migration and should carry the authorisation of action 1's record.

**Commit.** No commit was created. This review and its checkpoint are uncommitted planning files; the task's boundary forbids a commit, which overrides the standing Work-Package Commit Rule for this gate.

---

## 10. Lesson candidates (staged inline, not written to any ledger)

**2026-10-21 — A pre-apply checklist that names a dependency chain must be executed against the chain before it is published as the chain to execute.** Step 10(a) named five files in an order that fails at the fourth, because the two files it put last depend on two files it omitted. A checklist is itself an artefact that needs the parse check it is asking for. Source: satnam G5-DevOps, DEV-G5-02.

**2026-10-21 — An assertion list that enumerates by prefix will silently omit the feature the change-group exists to add.** The checklist asserted "every `se_*` and `da_*` CHECK" and the headline rule was `nib_*`. Enumerate the objects the file creates, not the prefixes that come to mind. Source: satnam G5-DevOps, DEV-G5-03.

**2026-10-21 — A revocation needs a positive control.** Asserting that `anon` cannot read does not assert that `service_role` still can. Every deny assertion should be paired with the allow it is not supposed to affect, or a REVOKE that swallowed the service role passes the whole checklist. Source: satnam G5-DevOps, DEV-G5-05.

**2026-10-21 — A deferrability assertion is meaningless without the transaction shape.** In autocommit, a deferred foreign key and an immediate one raise the same SQLSTATE at the same visible moment. State where the error must appear, or the test proves the opposite of what it claims. Source: satnam G5-DevOps, DEV-G5-06.

**2026-10-21 — A check whose failure cannot be attributed is a false-positive factory.** Six assertions needed rows that the checklist did not provide, and every row had to satisfy several CHECKs; a fixture error and a migration defect produce the same SQLSTATE. Ship the fixture with the assertion. Source: satnam G5-DevOps, DEV-G5-08.

**2026-10-21 — Two records can both be "active" and disagree about whether a gate is open.** A founder decision said the banner was lifted; the files said it was not; four later documents said it stood. The state of a gate must be readable from one place, and the file that carries the gate is the natural one. Source: satnam G5-DevOps, §2.3.

**2026-10-21 — A word inside a log string can fail a security invariant.** S11's word-boundary pattern matched "proof" in a message that carried no secret. The invariant is right and the message is wrong; but the lesson is that a grep-based invariant treats prose as evidence, so the prose has to be written for it. Source: satnam G5-DevOps, §7.3.

---

*Path created by this task: `C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\10-october\22-plan-bot-mother-lineage-expiry-build\23-devops-release-review.md`. Checkpoint: `checkpoint-devops-g5-2026-10-21.md` in the same folder, created before the first command. No deployment, no migration apply, no database, relay, `.env` or credential contact, no banner lift proposed, no code change, no commit, no push. Read-only evidence: `git rev-parse` / `log` / `diff` / `status` / `check-ignore` / `ls-files`, file reads, and `rg` emulations of the CI invariant patterns (labelled as emulations, not CI runs).*

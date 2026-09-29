---
type: review
date: 2026-09-29
project: satnam-v0.2
status: draft-for-founder-review
tags: [satnam, bot-mother, hermes, rbac, delegation, nostr, migration, ddl, review]
---

# WP MIG-010 — Bot-Mother delegated-authority data layer: migration draft review

## What this note is

This note accompanies two drafted migration files for the Bot-Mother delegated-authority data layer. Both files are drafts for review only. Neither has been applied, executed, promoted into the satnam repository, or committed anywhere. This note records what was aligned to existing convention, what was deliberately left out, the one real structural decision the draft had to make, and the decisions that remain yours.

The three artifacts live in the Company OS planning folder at `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-mig-drafts\`:

1. `010_bot_identity_and_delegation.sql` — the four delegated-authority tables.

2. `011_bot_audit_log.sql` — the sign-event decision audit table.

3. `wp-mig-review.md` — this note.

Nothing was written into `C:\Users\ov1kn\Documents\satnam-v0.2`. No database was contacted. No connection string, credential, or `.env` file was opened. No command was run against any database, and no test suite is claimed — the only verification performed was reading files.

## What I read, and from exactly where

The requirement came from `bot-mother-hermes-interop-spec.md` in this same plan folder, read in full. It supplies the four table names, the sign-event audit requirement, the custody and kill-switch model, and the three structural gaps it already flags (tenant vocabulary, relay host, NIP-26 status).

The convention sources were read read-only through pinned `git show` against `C:\Users\ov1kn\Documents\satnam-v0.2`, with no checkout and no working-tree change. At commit `ae314df` I read `001_v2_schema.sql`, `002_groups_agents_whitelist.sql`, `005_nip98_seen_events.sql`, `006_group_member_consent.sql`, and `007_shared_rate_limiting.sql`.

There is a discrepancy you should know about, and I did not paper over it. The task said migrations 001 through 009 live at the split branch tip `ae314df`. They do not. `git ls-tree ae314df` lists only 001 through 007. Migrations 008 and 009 do not exist at that commit. They exist only at `a3110d4`, whose commit message is the migration 008/009 commit for this plan. I confirmed with `merge-base --is-ancestor` that `ae314df` is an ancestor of `a3110d4`, and that the working tree is on branch `split/clean-42-2026-09-28` at `a3110d4`, not at `ae314df`. I therefore read 008 and 009 at `a3110d4` and read the rest at `ae314df`. The numbering conclusion is unchanged — next is 010 — but the reference point in the task was one commit stale, and that is worth correcting in the plan record.

One more observation from reading 008 and 009: both carry the header line "DRAFT FOR REVIEW ONLY — DO NOT APPLY" while being committed into `database/migrations`. So the repository already contains migration files that are drafts. That matters for how you want 010 and 011 promoted, because being a file in that directory evidently does not by itself mean "applied".

## Convention alignment, file by file

For `010_bot_identity_and_delegation.sql`, every column you specified is present with the type, nullability, default, and allowed values you gave. On top of that, the file follows the observed house style. It opens with a forward-only `BEGIN` and closes with `COMMIT`, uses `CREATE TABLE IF NOT EXISTS`, names tables in snake_case plural, uses `uuid` primary keys with `DEFAULT gen_random_uuid()`, and uses index names in the `idx_<abbrev>_<col>` form (abbreviations chosen: `nib`, `da`, `rg`, `apol` — `ap` was already taken by `agent_profiles` in 002). Named `CHECK` constraints follow the `<abbrev>_<description>` pattern used in 001 and 002. Every pubkey column carries the 64-character lowercase hex check that 001 and 002 use. Tables that carry `updated_at` get the `update_updated_at_column()` trigger already defined in 001. Every table gets `COMMENT ON` on the table and on the columns whose meaning is not obvious from the name. There is no down-migration section, matching 001 through 009.

For `011_bot_audit_log.sql`, the same style applies, with two deliberate departures that I want you to see rather than discover later. First, the primary key is `bigserial` as you specified, not the `uuid` default used elsewhere; an audit log is append-ordered, so a monotonic integer is genuinely the right key and it keeps the composite indexes narrow. Second, the foreign key to `delegated_authority` uses `ON DELETE SET NULL` instead of the `ON DELETE CASCADE` this tree uses for `group_id`. The reason is that the audit row is the evidence that a decision happened; if a delegation row were ever deleted, cascading would delete the audit trail with it, which is the opposite of what an audit log is for. The `group_id` foreign key keeps `ON DELETE CASCADE` per convention.

## The tenant mapping decision

This is the one structural decision the draft had to make, and I made it the way you directed. The Hermes guidance binds rows to `organization_id` and carries a `tenant_scope`. Our schema has no organization, tenant, or tenant_scope concept. Our grouping concept is `groups`, with `group_members`, and `group_id` everywhere.

The draft treats `group_id` as the canonical tenant key on all five tables, as a foreign key to `groups(id)` with `ON DELETE CASCADE`, exactly as `group_members`, `agent_profiles`, and the other group-scoped tables in 002 do. Every table is scoped by it, every index that matters for tenant isolation leads with it, and every authorization-relevant lookup is keyed on it. No organizations table, no tenants table, and no tenant_scope column is created in `010` or `011`, with one deliberate exception described next.

The exception is `sign_event_audit.tenant_scope`, which your column list named and which I kept as a plain text column. It is documented as a non-authoritative echo of the Hermes-side vocabulary, present for log-line parity so that a Hermes record and a Satnam record can be lined up when debugging a denial. Nothing authorizes on it, nothing joins on it, and the comment on the column says so explicitly. If you would rather not carry the vocabulary at all, dropping the column is a one-line change and removes the last trace of the Hermes tenant wording from our schema.

The consequence you should be aware of is that the interop spec's own gap — whether Hermes needs a real organizations concept on its side, or whether it accepts a mapped group identifier — is still open. What this draft settles is only our side of it: `group_id` is the tenant key here, and if Hermes needs a distinct organization identity later, the mapping from `organization_id` to `group_id` belongs in the integration layer, not in a renamed column here.

## What was deliberately left out

Four things are absent on purpose, each for a specific reason.

First, no `livingry.services` relay host appears anywhere in either file. There is no such host in a default, a check constraint, a comment, or a comment string. Our documented lanes are the human lane at `wss://relay.satnam.pub` and the agent lane at `wss://relay.shock.network`, with `wss://relay.damus.io` and `wss://relay.nostr.band` as public fallbacks for OTP-style direct messages only. Those hosts appear only as documentation in a column comment, and no relay host is hard-coded as a constraint, so adding a relay later is a data change rather than a migration.

Second, no nprofile value is referenced or seeded. The Hermes nprofile artifact is not used. Both files contain zero `INSERT` statements, deliberately: the interop spec is explicit that the binding row and its nprofile fall out of the founder-gated key ceremony, and a migration that seeded an identity would be inventing one.

Third, no organizations or tenants table is created, for the reason given in the mapping decision above.

Fourth, no NIP-26 token validation logic appears. The `delegation_token` column is typed and commented, and a defensive check rejects an obvious secret-key paste, but whether a presented delegation actually validates — signature, conditions, kind scope, created-before bound, issuer-to-subject match — is application code. Putting that in DDL would be the wrong layer and would freeze a still-unverified primitive into the schema.

## S1 and S6 compliance statement

For S1: neither file contains a column named or shaped like `nsec`, `secret_key`, `private_key`, or `encrypted_nsec`. There is no column anywhere in the draft intended to hold key material of any kind. Custody is recorded as a mode — `remote_signer`, `local_signer`, or `nip07` — which describes the route to a signer, not the key itself. The one free-text field that a careless caller might paste a secret into, `delegation_token`, plus the two other free-text fields in the audit table, carry defensive checks that reject a value beginning with `nsec1`, so a paste mistake fails loudly instead of storing a live key in the clear. Those guards are additions beyond your column list and are listed in the decisions below.

For S6: neither file contains `cmacHex`, `piccDataHex`, or any NFC-related column, and neither file is in a code path that touches NFC data. Neither has any relationship to the 008 and 009 NFC tables.

No ciphertext, no NIP-44 or NIP-04 message payload, no DM content, and no Lightning credential is stored in either file. `011` records decision metadata about signing requests, never message content or signing material.

## Rollback

There is no down-migration section, matching 001 through 009, which are forward-only. Rollback follows the precedent already recorded for this plan's earlier work: migration-down plus table-drop, executed only in a disposable copy of the database, never against the operational project. For this pair the rollback order is `011` first and `010` second, because `sign_event_audit.delegation_id` depends on `delegated_authority`; the audit table drops before the four authority tables, and the helper function in `010` drops last. Dropping in the other order would require dropping the foreign key first. The specific mechanism and the disposable-copy procedure are a founder-gated operational step and are not drafted here.

## Application-side concerns that this DDL does not settle

Several things the interop spec describes are implementation concerns and are explicitly out of scope for both migrations. The signer must refuse `sign-event` unless the binding's status is `active` — that is a code path, and the schema only stores the status. Relay AUTH and per-tenant isolation are runtime behavior. Mapping a verified Nostr pubkey to a Supabase auth identity is the NIP-98 path that already exists, and the spec's prohibition on using `user_metadata` for authorization decisions is a code-review rule, not a schema rule. The NIP-42 and NIP-46 halves are likewise code.

The NIP-26 question is the important one to restate. Our tree contains no NIP-26 implementation at all; only NIP-98 exists. The interop spec already flags that NIP-26's current status and library support need verification before delegation is built on it, because delegations are load-bearing for the whole authority model. This draft does not resolve that and does not assume it. It stores a delegation string and an allowed-kind set, which is what a delegation mechanism needs regardless of whether the specific mechanism turns out to be NIP-26 or something narrower and better supported. If NIP-26 turns out to be deprecated or poorly supported, the schema survives the change and only the validation code moves. I recommend verifying that before the implementation package is scoped, not after.

## Decisions I need from you

These are numbered in priority order. The number is the reply key. Each one tells you the question, what each option means, and what I recommend.

1. Should `nostr_identity_bindings` be readable by the public, or service-role only? The draft makes all four tables service-role only, with a single named policy carrying the service-role claim check. The alternative is to follow the 002 pattern used for `nip05_identifiers`, `groups`, and `agent_profiles`, which allows public `SELECT` before a service-role write, on the reasoning that a bot identity registry is directory data that NIP-05 discovery needs. I recommend service-role only, because the interop spec's central rules are the status kill switch and no cross-tenant read or write, and because `relay_hints` can name a tenant's private relay, which means a public read could expose relay topology that discovery does not actually require. If you later decide discovery needs a public read, the safe shape is a restricted view exposing only `pubkey`, `nprofile`, and `profile_published` for rows that are `active` and published, rather than opening the table.

2. Should `approval_policies` allow more than one policy per group and action kind? Your column list specified uniqueness for `nostr_identity_bindings` and `role_grants` but not for `approval_policies`, so I did not add one. That means the table as drafted permits two active policies for the same action in the same group, and the code that evaluates them would have to pick, which is exactly the kind of ambiguity that produces a permissive-by-accident outcome. I recommend adding `UNIQUE (group_id, action_kind)` unless you specifically want tiered or time-boxed policies, in which case the resolution rule needs to be stated and the uniqueness should instead be a partial unique index on the active row.

3. Should an approval threshold be constrained against the approver list? The draft checks that `threshold` is at least 1 and that the approver list contains only well-formed pubkeys, but it does not require that the threshold be achievable from the named approvers. A policy demanding two approvals from an empty or single-entry list is unusable and would look like a control while behaving like a stall. I recommend a check that the threshold does not exceed the size of a non-empty approver list, but only after you confirm whether an empty list means "anyone holding the required role", because that semantics has to be fixed first. Until then the draft leaves it unconstrained and says so on the column comment.

4. Do you want the audit table enforced as append-only in the database, or in application code only? The draft documents the append-only intent but enforces nothing. Enforcing it in DDL means a rule or trigger that blocks updates and deletes, which is stronger evidence but adds a mechanism this schema does not currently use anywhere. I recommend deciding this with the Security Agent rather than locking it into the draft, because an audit table that can be rewritten from the same credentials that write it is a weaker control than it looks, and the right answer depends on whether the audit path shares credentials with anything else.

5. Should a granted role also create or update a `group_members` row? The two vocabularies are now the SAME vocabulary (guardian, steward, adult, offspring) — this was corrected by the founder clarification of 2026-09-29, which superseded the earlier "Developer" naming. The migration still touches neither the membership table nor its existing check constraint, so granting a role here does not create a membership row. I recommend keeping that separation, because the bot's reach should come from a narrow delegation rather than from a membership row. If you want a bot to appear in member listings for visibility, that should be a separate, explicit decision.

6. Do you accept the two small departures from house convention in the audit file, and the defensive additions? Specifically: `bigserial` as the audit primary key, `ON DELETE SET NULL` on the delegation foreign key, the three checks that reject an `nsec1` paste in free-text fields, the requirement that a denial carry a reason and an allow carry none, the `group_id NOT NULL` on every table, the expiry-after-creation check, and the empty-kind-set check. Each is defensible on its own and each is one line to remove. I recommend keeping all of them; the ones I would drop first if you want the draft as close to your literal column list as possible are the three `nsec1` guards, since S1 is already satisfied by the absence of such a column.

7. Two drafting mechanics worth a moment. The draft adds one helper function, `text_array_all_match`, because PostgreSQL forbids subqueries inside check constraints and the array-element guards on `relay_hints` and `approver_pubkeys` need one; it is a pure immutable predicate that reads no table. The draft also uses `COMMENT ON INDEX` on the two audit indexes, which no migration in 001 through 009 does. Both are removable if you prefer the draft to introduce only the mechanisms already present in the tree.

## Findings and anomalies, stated separately from the draft

One finding, already described above and repeated here so it is not lost: the task's stated pinned reference for the convention sources was wrong. `ae314df` contains migrations 001 through 007 only. Migrations 008 and 009 exist only at `a3110d4`, which is the working-tree HEAD on branch `split/clean-42-2026-09-28`, and `ae314df` is its ancestor. Nothing in the draft depends on resolving this, and the numbering conclusion is unaffected, but the plan record should point at the right commit.

One observation, not an anomaly but worth recording: migrations 008 and 009 are committed while carrying "DO NOT APPLY" headers, so repository presence and applied state are already decoupled in this tree.

No conflict between the interop spec and our conventions was silently reconciled. The two genuine conflicts the spec itself names — the tenant vocabulary and the relay host — were resolved the way you directed for the tenant key, and the relay host was resolved by simply not including any foreign host and documenting only our own lanes.

## Provenance and status

Drafted 2026-09-29 by the Repository Steward for the plan `28-plan-n424-mfa-lnbits-removal`, work package MIG-010, under the founder directive of the same date. Requirement authority is `bot-mother-hermes-interop-spec.md` in this plan folder. Convention authority is the read-only set of migration files listed above at the pinned refs stated. Static DDL review only: no database was contacted, no hook, script, or build command was executed, and no suite is claimed beyond file reads.

## FOUNDER CLARIFICATION 2026-09-29 — role semantics (supersedes the "Developer" naming)

The founder clarified the founding semantics in these words: "The Bot identities being 'birthed' by Bot-Mother are effectively 'Adults' able to act on their own and to create 'Offspring' if/when needed, with them all 'Stewarded' by a Human."

Three things changed in the drafts as a result, and one thing did not.

The vocabulary correction. Every check list containing 'developer' was replaced with our existing vocabulary, (guardian, steward, adult, offspring). There is no developer role; a Bot-Mother-birthed identity is an adult. The earlier "Developer" naming in the first drafting directive is SUPERSEDED and is retained nowhere as a live value.

The founding semantics, now documented in both the SQL header and the table comments. A steward is the Human who stewards a bot family. An adult is a Bot-Mother-birthed identity that acts on its own and may birth offspring. An offspring is an identity created by an adult and is dependent on its creator. A guardian keeps its existing highest-custody meaning from migration 002. In short, the birthed bot is an adult and its creations are offspring.

The lineage design. `nostr_identity_bindings` gained `role`, `parent_binding_id` (self-referencing, ON DELETE SET NULL so removing a creator never cascades away the created identity), and `birth_depth`, with indexes `idx_nib_parent` and `idx_nib_role`. Depth zero means birthed directly by Bot-Mother; depth one means created by an adult; and so on. The family tree is therefore queryable without a separate lineage table.

What did not change. Stewardship needed no new column: the binding's `group_id` plus a `role_grant` of steward for the Human expresses it, and that is stated explicitly rather than implied. The tenant mapping to `group_id`, the S1 and S6 invariant compliance, the relay lane policy, the deliberately-excluded list (the foreign relay host, the Hermes-supplied nprofile artifact, and any organizations table), and the rollback order all stand as drafted.

## FOUNDER CLARIFICATION 2026-09-29b — roles mirror across human and agent groups

Second clarification, same day: "NOT ALL Stewards/Adults/Offspring will be agents, many will be human groups, I just want them to internally mirror each other, with the Family Foundry claiming the names and founding the business/family identity and reputation management system."

What this adds. The four roles are NOT an agent-only vocabulary. They describe human groups and agent families equally, and the two sides mirror each other by design. A family, a business crew, and a bot family all carry guardian, steward, adult, and offspring. The Family Foundry is the human side: it claims names and founds the business or family identity plus the reputation management system. Bot-Mother is the agent side: it births agent identities into the same mirrored structure. A bound Nostr identity in `nostr_identity_bindings` may therefore be a person or a bot, and the role column carries the shared vocabulary for both.

What this changes in the drafts. Only the semantic documentation: the SQL header block and the role comments on `nostr_identity_bindings.role` and `role_grants` were broadened to state the mirroring explicitly and to remove any reading that the roles are agent-only. No column, check, index, or constraint changed. The lineage design (parent_binding_id, birth_depth) remains correct and now reads naturally for human family trees as well as agent birth trees.

What this does not change. The table remains the Nostr-identity binding registry; it is not a membership table, and granting a role here still writes no `group_members` row. The reputation management surface the Family Foundry will own is a downstream design concern and is explicitly not modelled in these two migrations.

Neither draft file is a migration until you say so. Promoting them into `database/migrations` on the satnam tree is a separate, founder-gated step, and any push carrying migrations is gated as a live database change under the standing rule.

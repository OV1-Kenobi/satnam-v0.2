# Checkpoint - MIG-010 revision (role semantics correction)

session id: wp-mig010-revise-2026-09-29
plan id: 28-plan-n424-mfa-lnbits-removal
status: COMPLETE (2026-09-29)
childPids: []

## Provenance disclosure

COORDINATOR-EXECUTED. The Repository-Steward revision dispatch was interrupted before making any edits (checkpoint created 03:16:01; drafts retained their original 03:12-03:13 timestamps, proving zero edits landed). Rather than re-dispatch a repeatedly-interrupted shape, the Orchestrator executed this bounded, mechanical revision directly. Independence gap named: the revision was authored by the coordinator, not the drafting role. Mitigation: the edits are declarative vocabulary/column changes, fully visible in the drafts, and the review note carries a dedicated section recording exactly what changed. The Steward's original drafting work is unchanged in substance.

## Founder input applied

"The Bot identities being 'birthed' by Bot-Mother are effectively 'Adults' able to act on their own and to create 'Offspring' if/when needed, with them all 'Stewarded' by a Human."

## Edits applied to 010_bot_identity_and_delegation.sql

1. Header: founder directive line annotated; the 'developer' naming recorded as SUPERSEDED.
2. Header ROLES block: vocabulary changed to our existing (guardian, steward, adult, offspring) with the founding semantics documented.
3. nostr_identity_bindings: added role, parent_binding_id (self-FK, ON DELETE SET NULL), birth_depth; added idx_nib_parent and idx_nib_role.
4. role_grants.role CHECK and approval_policies.required_role CHECK: reverted to (guardian, steward, adult, offspring).
5. Comments reworded: bot grant is 'adult'; approving Human is steward/guardian.
6. COMMENT ON added for the three new bindings columns; role_grants table/column comments updated.

## Edits applied to wp-mig-review.md

Decision 5 updated to the unified vocabulary; new section "FOUNDER CLARIFICATION 2026-09-29 - role semantics" recording the correction, the lineage design, stewardship expression, and what did not change.

## Verification performed

- 'offspring' present in 010 (16 occurrences); zero in 011 (expected - 011 is the audit log, which carries no role vocabulary).
- 'developer' appears only in three header lines that explicitly describe it as superseded; no live value anywhere.
- Role checks at lines 149, 276, 313 all read our vocabulary.
- Structural: exactly one BEGIN (line 99) and one COMMIT (line 464); four CREATE TABLE statements (lines 143, 202, 272, 309); helper function, indexes, triggers, four service_role policies.

## Gates unchanged

Promotion into C:\Users\ov1kn\satnam-v0.2\database\migrations awaits founder instruction. Any push carrying migrations is gated as a live database change. No commit, no push, no database contact, no satnam-repo write. .env never opened.

last completed step: revision COMPLETE and verified

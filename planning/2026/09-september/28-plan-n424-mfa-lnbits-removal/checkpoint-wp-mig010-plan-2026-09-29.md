---
title: Checkpoint — WP MIG-010/011 Bot-Mother delegated-authority data layer (DRAFT)
session_id: wp-mig010-plan-2026-09-29
plan_id: 28-plan-n424-mfa-lnbits-removal
owner_role: Repository-Steward
date: 2026-09-29
status: in_progress
mode: draft-only
childPids: []
---

# Checkpoint — wp-mig010-plan-2026-09-29

Plan: `28-plan-n424-mfa-lnbits-removal`
Task class: draft-only DDL specification + review note (NOT applied, NOT committed, NOT promoted).
Founder direction 2026-09-29: spec to existing relays and naming schemas, draft new migration,
Developer role plus narrow delegation scoping.

## Hard boundaries for this session

- Drafts land ONLY in `planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-mig-drafts\`.
- NEVER write into `C:\Users\ov1kn\Documents\satnam-v0.2`.
- No database contact. No commits. No push. No installs. No live contact.
- NEVER open `.env`.
- No up-probe, no migration run, no `psql`, no network.

## Ordered steps

1. DONE — Verify plan folder exists (read-only).
2. DONE — Write this checkpoint file (first write).
3. Read interop spec `bot-mother-hermes-interop-spec.md` in full.
4. Read convention sources via pinned `git show ae314df:` in `satnam-v0.2` (read-only, no checkout):
   `database/migrations/001_v2_schema.sql`, `002_groups_agents_whitelist.sql`,
   `005_nip98_seen_events.sql`, `006_group_member_consent.sql`, `007_shared_rate_limiting.sql`,
   `008_nfc_issuer_and_counters.sql`, `009_frost_mfa_bindings.sql`.
5. Verify `wp-mig-drafts\` parent exists; create `wp-mig-drafts` only.
6. Draft `010_bot_identity_and_delegation.sql`.
7. Draft `011_bot_audit_log.sql`.
8. Draft `wp-mig-review.md`.
9. Findability: file-existence check for all three files + one grep round-trip for
   `nostr_identity_bindings`.
10. Final report (COMPLETED with evidence, or INCOMPLETE-AT-STEP-N).

## Step log

- Step 1 DONE — plan folder exists (True).
- Step 2 DONE — checkpoint written.
- Step 3 DONE — interop spec read in full (63 lines), including the three flagged structural
  decisions (tenant mapping, relay host, NIP-26 status) and the two founder asks.
- Step 4 DONE — convention sources read via pinned `git show`, read-only, no checkout:
  - At `ae314df`: 001_v2_schema.sql, 002_groups_agents_whitelist.sql,
    005_nip98_seen_events.sql, 006_group_member_consent.sql, 007_shared_rate_limiting.sql.
  - DISCREPANCY: `ae314df` does NOT contain 008/009. `git ls-tree ae314df` lists 001-007 only.
    008/009 exist only at `a3110d4` (HEAD, branch split/clean-42-2026-09-28). Read at `a3110d4`.
    `ae314df` is an ancestor of HEAD (verified).
  - Working tree HEAD is `a3110d4`, NOT `ae314df` as the task stated.
- Step 5 DONE — `wp-mig-drafts\` created (did not previously exist; parent verified).
- Step 6 DONE — `wp-mig-drafts\010_bot_identity_and_delegation.sql` written (21,774 bytes).
  Four tables, 5 indexes per table family, 4 named service-only RLS policies, COMMENT ON,
  S1/S6 statements, one helper function `text_array_all_match` (PostgreSQL forbids
  subqueries in CHECK constraints; needed for the array-element guards).
  Defect found and fixed before finalising: the first draft used `NOT EXISTS (SELECT ...)`
  inside CHECK constraints, which PostgreSQL rejects. Rewritten to use the helper.
- Step 7 DONE — `wp-mig-drafts\011_bot_audit_log.sql` written (9,139 bytes).
  sign_event_audit, bigserial PK, two required composite indexes plus three supporting,
  service-only RLS (`sea_service_only`), COMMENT ON, no key material.
- Step 8 DONE — `wp-mig-drafts\wp-mig-review.md` written (18,911 bytes). Covers convention
  alignment per file, the group_id tenant mapping decision, deliberate omissions
  (livingry.services relay, Hermes nprofile artifact, organization tables, NIP-26
  validation logic), S1/S6 compliance, rollback as migration-down plus table-drop in a
  DISPOSABLE copy only, application-side delegation validation as a separate concern,
  and 7 numbered founder decisions.
- Step 9 DONE — findability: all three files exist in `wp-mig-drafts\`; grep round-trip for
  `nostr_identity_bindings` returned 21 matches across 010 and the review note.
- Step 10 DONE — final report (COMPLETED with evidence).

## Boundary verification

- `git status --porcelain` in `satnam-v0.2` shows ONE pre-existing untracked file,
  `planning/2026/09-september/27-prd-n424-mfa/BOT-MOTHER-Summary-for-OpenCode-Review.md`,
  LastWriteTime 2026-09-27 21:20:15 — BEFORE this session (checkpoint created
  2026-09-29 03:08:54). Not created by this session. Flagged, not touched.
- No write of any kind was made into `C:\Users\ov1kn\Documents\satnam-v0.2`. All satnam
  commands were read-only: `ls-tree`, `cat-file`, `log`, `show`, `rev-parse`,
  `merge-base --is-ancestor`, `status`.
- No commit. No push. No database contact. No installs. `childPids` remains `[]` — no
  child processes were spawned.

## Notes

- `childPids: []` — no child processes spawned; all steps are in-session read/draft operations.
- Nothing deleted this session: deletion disposition N/A.
- Preserve artifact N/A (no destructive or mutable action on existing artifacts).

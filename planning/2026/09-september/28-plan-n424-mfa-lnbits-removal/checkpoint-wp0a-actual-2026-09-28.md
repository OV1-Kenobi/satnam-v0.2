# Checkpoint — WP0A Actual Migration State Review

session_id: wp0a-actual-2026-09-28
plan_id: 28-plan-n424-mfa-lnbits-removal
checkpoint_path: C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\checkpoint-wp0a-actual-2026-09-28.md
childPids: []
status: STARTED
created: 2026-09-28

## Ordered Steps

- [ ] Step 0 — Checkpoint created (this file)
- [ ] Step 1 — Read prior draft review wp0a-migration-review.md (conventions baseline)
- [ ] Step 2 — Read PRD section 4.2 PRD-N424-MFA-Mobile-Signing.md (schema authority)
- [ ] Step 3 — List database/migrations in working tree, at origin/master (24c50d1a8bcbd1b9d0bf2b7cbbe81b23b3240b73), at HEAD (ad39d7a8ae0f1fc6e5d3299088d8ad70bbe115bf), local branches (branch --list only, no fetch); reconcile 001-007 vs 001-014
- [ ] Step 4 — Read 008-014 (or equivalent) migrations; collision analysis vs nfc_issuer, nfc_cards, nfc_backups, frost_mfa_bindings
- [ ] Step 5 — Determine next numbers; copy-renames to 015/016 (or correct numbers) in Company OS drafts folder only; originals untouched
- [ ] Step 6 — Assess auto-run-on-push claim via repo CI/CD config (paths + exact steps or NOT-FOUND)
- [ ] Step 7 — Write wp0a-migrations-actual-state.md with required sections
- [ ] Step 8 — Findability checks (file-existence + one grep round-trip for nfc_cards) + final report

## Step Log

- 2026-09-28 — Step 0 DONE: checkpoint file created first, before any other command.
- 2026-09-28 — Step 1 DONE: prior draft review wp0a-migration-review.md read fully (109 lines); both 0xx draft SQL files read fully (122 + 71 lines); drafts folder contains exactly 3 files.
- 2026-09-28 — Step 2 DONE: PRD read fully via git show ad39d7a:planning/2026/09-september/27-prd-n424-mfa/PRD-N424-MFA-Mobile-Signing.md (141 lines; §4.2 SQL is schema authority). Note: working-tree PRD path from task is NOT-FOUND (folder holds only BOT-MOTHER summary); canonical PRD lives at ad39d7a commit, also on master + preserve branch.
- 2026-09-28 — Step 3 DONE: working tree database/migrations = 001-007; HEAD(current 24c50d1) = 001-007; origin/master (24c50d1) = 001-007; master (ad39d7a) = 001-007; preserve (ad39d7a) = 001-007; split/clean-42 = 001-007; repairs/core-flows = 001-002 only; stash branches = 001-003/001-004. 008-014 NOT-FOUND in any ref searched.
- 2026-09-28 — Step 4 DONE: 005 (nip98_seen_events, service-only RLS), 006 (ALTER group_members, no new table), 007 (rate_limit_counters + increment_rate_limit RPC, service-only RLS) read via git show at 24c50d1. git grep for nfc_issuer/nfc_cards/nfc_backups/frost_mfa_bindings in database/migrations at ad39d7a = zero matches (no collision). No *down*/*rollback* files; forward-only BEGIN/COMMIT holds for 005-007.
- 2026-09-28 — Step 6 DONE: CI evidence collected (ci.yml = S1-S13/typecheck/test/build, no migration-apply; netlify.toml = build only; DEPLOYMENT.md §3.2 = manual SQL editor apply; §4.3 push-to-main = Netlify frontend auto-deploy, not DB migration auto-run).
- 2026-09-28 — Step 5 DONE: parent verified (Test-Path True); copies written as 015_nfc_issuer_and_counters.sql + 016_frost_mfa_bindings.sql in Company OS drafts folder; originals untouched; header-only copy-notice changes recorded, zero DDL changes.
- 2026-09-28 — Step 7 DONE: wp0a-migrations-actual-state.md written (ref-by-ref lists, reconciliation, collision analysis, numbering 015/016 with rule, auto-run NOT-FOUND evidence + live-change implication, founder manual steps, assumptions, Requires Verification).
- 2026-09-28 — Step 8 DONE: findability verified — all 6 drafts-folder files exist (015 6122 B, 016 4067 B, actual-state 17726 B + 3 originals); grep nfc_cards round-trip = 57 matches; no k0..k4 columns (S1 comments only). No commit, no push, no satnam-repo write. Status: COMPLETE.

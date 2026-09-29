# Checkpoint — WP Migrations 010/011 Promotion into satnam working tree

- Session ID: wp-mig010-promote-2026-09-29
- Plan ID: 28-plan-n424-mfa-lnbits-removal
- Date: 2026-09-29
- Role: Repository-Steward
- childPids: []
- Status: COMPLETE

Founder directive (2026-09-29): promote reviewed drafts 010/011 into the satnam
working tree so the database layer solidifies; "The Claim and Foundry build
should NOT be done until the database and backend have solidified."
Files-only promotion. NO database apply (apply is gated as a live database
change), no push, no installs, no live contact, no .env opened.

## Ordered steps

| # | Step | Status |
|---|------|--------|
| 1 | Verify satnam tree state (read-only) | DONE — branch `split/clean-42-2026-09-28`; HEAD `a3110d4b7e0eae6ce034861e29d266441a6fcdf9`; clean tracked tree; sole untracked file BOT-MOTHER summary; migrations 001–009 only |
| 2 | Byte-exact copy + SHA256 + zero delta | DONE — 010 `BA055CBA67D06906DC5AB8450C913E9A42AC63DBABD8B3A9FC235FEAE6FDFEAD`, 011 `58DBBFC44BE2E2C2871291CE14947F1DE39525E240EC3AB9980D6F4685EF114A`; source = placed; SequenceEqual True/True; delta 0/0 |
| 3 | Founder-ratified defaults applied to promoted copies only | DONE — 7 edits; change log below |
| 4 | Static sanity only (no DB contact) | DONE — 1/1 BEGIN/COMMIT each; no ROLLBACK/DROP; absence-comments + guards only; sorts after 009. Post-edit SHA256: 010 `BF4B917109BFA1807B1FAB5280D9683972D507B96652B4F92FA837ADBBB4F27A`, 011 `C37555572BCA953EAB18B0BC87391458602919C3C4DEC753B9A5483AC3D63C1A` |
| 5 | Single boundary commit (founder-directed; no push) | DONE — `50fdf594e86b276779f5c3b847635d5adeddfb66` on `split/clean-42-2026-09-28`; staged exactly the 2 files; BOT-MOTHER kept `??` unstaged; post-commit status clean apart from BOT-MOTHER |
| 6 | Write report `wp-mig-promotion-report-2026-09-29.md` | DONE — report written; post-write findability pass executed (file existence ×4 = True; one grep round-trip = 4 SHA hits); footer results filled; typo scan clean |

## Step 3 change log (promoted copies only)

1. **Decision 1** — `010` RLS block comment: resolved in place — service-role only for all four tables, no public read; founder-ratified resolution (2026-09-29).
2. **Decision 2a** — `010` `approval_policies`: inline `UNIQUE (group_id, action_kind)` added to CREATE TABLE.
3. **Decision 2b** — `010`: partial unique index `idx_apol_active_unique ON approval_policies (group_id, action_kind) WHERE status = 'active'` added.
4. **Decision 3a** — `010`: named CHECK `apol_threshold_within_approvers` added (`cardinality(approver_pubkeys) = 0 OR threshold <= cardinality(approver_pubkeys)`); old "no CHECK ties threshold…" NOTE removed.
5. **Decision 3b** — `010` comments: empty approver list = "ANY HOLDER OF THE REQUIRED ROLE may approve"; threshold + table comments updated.
6. **Decision 4** — `011` APPEND-ONLY note: enforcement referred to the Security Agent; intentionally unimplemented in DDL (documented note).
7. **Decision 6** — `011` departures header: "kept per founder-ratified resolution 2026-09-29".
8. **Decision 5** and **Decision 7**: left as documented notes; no schema change (recorded here).

## Step 5 evidence (boundary commit, founder-directed)

- Add staged the two migration paths only; post-add status `A` ×2 with BOT-MOTHER still `??` (not staged). Cached diff: exactly 2 files, 683 insertions (488 + 195).
- Commit message (exact): `feat(db): bot identity bindings, delegated authority, role grants, approval policies, and sign-event audit (migrations 010/011) [28-plan-n424-mfa-lnbits-removal]`
- Commit SHA: `50fdf594e86b276779f5c3b847635d5adeddfb66` (short `50fdf59`), branch `split/clean-42-2026-09-28`. No push.
- Post-commit verification: worktree-vs-HEAD diff for migrations dir empty; committed blobs 010 `85dc85cd31f52d10a3f225e0b8a05c8c03b06e58`, 011 `1aec6436da05590ccce18dfd0a29a07ba8710fb2`; drafts re-hash unchanged; status shows only BOT-MOTHER untracked.

## Step 6 evidence (report + findability)

- Report: `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-mig-promotion-report-2026-09-29.md` (status COMPLETED; quotes the checkpoint's `childPids: []` line).
- Post-write findability pass: report exists = True; checkpoint exists = True; both placed migrations exist = True; one grep round-trip (full commit SHA in the report) = 4 hits.
- Self-check caught and corrected one mistyped hash fragment in the report (`EFF114A` → `5EF114A`, 2 occurrences); final typo scan clean.

## Preserved artifacts (pre-promotion state)

- Drafts folder (untouched; not edited in Step 3; re-hash confirmed unchanged after commit): `…\28-plan-n424-mfa-lnbits-removal\wp-mig-drafts\`
  - `010_bot_identity_and_delegation.sql` — `BA055CBA67D06906DC5AB8450C913E9A42AC63DBABD8B3A9FC235FEAE6FDFEAD` (25,912 bytes)
  - `011_bot_audit_log.sql` — `58DBBFC44BE2E2C2871291CE14947F1DE39525E240EC3AB9980D6F4685EF114A` (9,139 bytes)
  - `wp-mig-review.md` (review note; not modified)
- Pre-promotion branch state: branch `split/clean-42-2026-09-28`; HEAD `a3110d4b7e0eae6ce034861e29d266441a6fcdf9`; sole untracked file the BOT-MOTHER summary; migrations 001–009 only.

## Progress log

- 2026-09-29 — Checkpoint created (first write). childPids=[]. No commands executed yet.
- 2026-09-29 — Step 1 DONE (read-only verification).
- 2026-09-29 14:21 (local) — Step 2 DONE (byte-exact copy; hashes recorded).
- 2026-09-29 — Step 3 DONE (seven edits to promoted copies only; change log above).
- 2026-09-29 — Step 4 DONE (static sanity only; no database contacted).
- 2026-09-29 — Step 5 DONE (founder-directed boundary commit `50fdf59…`; no push).
- 2026-09-29 — Step 6 DONE (report written; findability pass executed; footer filled). Session COMPLETE. Nothing deleted. No push, no apply, no live contact, no .env opened, BOT-MOTHER untouched.

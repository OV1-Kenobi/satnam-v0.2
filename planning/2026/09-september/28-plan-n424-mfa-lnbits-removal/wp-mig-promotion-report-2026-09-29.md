# WP Migrations 010/011 Promotion Report — satnam working tree

session_id: wp-mig010-promote-2026-09-29
plan_id: 28-plan-n424-mfa-lnbits-removal
date: 2026-09-29
role: Repository-Steward
status: COMPLETED
modality: text-only Tier 0

Checkpoint file (written before any satnam command, updated after every step): `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\checkpoint-wp-mig010-promote-2026-09-29.md` — its header records the session id line `- Session ID: wp-mig010-promote-2026-09-29` and the line `- childPids: []` (no child processes were spawned; none require reaping).

Founder directive (2026-09-29): promote the reviewed migration drafts 010 and 011 into the satnam working tree so the database layer solidifies — "I need this done... The Claim and Foundry build should NOT be done until the database and backend have solidified." This was a files-only promotion: no database apply (apply is gated as a live database change), no push, no installs, no live contact, no `.env` opened.

## 1. Checkout verification (STEP-1 PASS)

- Workdir: `C:\Users\ov1kn\Documents\satnam-v0.2`
- Branch: `split/clean-42-2026-09-28` (expected; no branch switch performed).
- HEAD pre-promotion: `a3110d4b7e0eae6ce034861e29d266441a6fcdf9` (short `a3110d4` — the migrations 008/009 commit for this plan; satisfies "a3110d4 or later").
- `git status --porcelain=v1 -uall --branch` pre-promotion: `## split/clean-42-2026-09-28...origin/master [ahead 10]` plus exactly one untracked entry, the known BOT-MOTHER summary file, left untouched and never staged:

  `?? planning/2026/09-september/27-prd-n424-mfa/BOT-MOTHER-Summary-for-OpenCode-Review.md`

- Tracked tree was clean; no modified or staged entries.
- `database/migrations/` pre-promotion: `001_v2_schema.sql` through `009_frost_mfa_bindings.sql` present; `010` and `011` absent.

## 2. Byte-exact copy, hashes, zero delta (STEP-2 PASS)

Sources (reviewed migration drafts, untouched; SHA256 at promotion time):

- `...\28-plan-n424-mfa-lnbits-removal\wp-mig-drafts\010_bot_identity_and_delegation.sql` — `BA055CBA67D06906DC5AB8450C913E9A42AC63DBABD8B3A9FC235FEAE6FDFEAD` (25,912 bytes)
- `...\28-plan-n424-mfa-lnbits-removal\wp-mig-drafts\011_bot_audit_log.sql` — `58DBBFC44BE2E2C2871291CE14947F1DE39525E240EC3AB9980D6F4685EF114A` (9,139 bytes)

Destinations (satnam working tree):

- `C:\Users\ov1kn\Documents\satnam-v0.2\database\migrations\010_bot_identity_and_delegation.sql`
- `C:\Users\ov1kn\Documents\satnam-v0.2\database\migrations\011_bot_audit_log.sql`

Copy method: `Copy-Item -LiteralPath <draft> -Destination <migration>` after confirming both destinations were absent (Test-Path returned False/False — no overwrite risk).

Verification immediately after copy:

- SHA256 placed = SHA256 source for both files (both `BA055CBA…DFEAD` and `58DBBFC4…5EF114A` as above) — match.
- Byte lengths equal: 25,912 = 25,912; 9,139 = 9,139.
- `[System.Linq.Enumerable]::SequenceEqual` on full byte arrays: True / True.
- `Compare-Object` with `-SyncWindow 0` on full byte arrays: delta counts 0 / 0.
- Migrations listing post-copy: 001…009, then `010_bot_identity_and_delegation.sql`, then `011_bot_audit_log.sql`.

Final content hashes (after the founder-ratified edits of Section 3, which intentionally diverge the promoted copies from the drafts):

- Working-tree SHA256 post-edit: 010 `BF4B917109BFA1807B1FAB5280D9683972D507B96652B4F92FA837ADBBB4F27A`; 011 `C37555572BCA953EAB18B0BC87391458602919C3C4DEC753B9A5483AC3D63C1A`.
- Committed git blobs at HEAD: 010 `85dc85cd31f52d10a3f225e0b8a05c8c03b06e58`; 011 `1aec6436da05590ccce18dfd0a29a07ba8710fb2`.
- Drafts re-hashed after the commit: unchanged at `BA055CBA…DFEAD` and `58DBBFC4…5EF114A` (drafts folder untouched).

## 3. Founder-ratified decision resolutions applied to the promoted copies (STEP-3 PASS)

Four resolutions were applied in the promoted copies (drafts NOT edited):

1. Decision 1 — service-role only, no public read, for all four tables (`nostr_identity_bindings`, `delegated_authority`, `role_grants`, `approval_policies`). The four `*_service_only` RLS policies and REVOKE statements were already as resolved; the RLS commentary in `010` was updated to state the founder-ratified resolution in place and to record that a restricted discovery view (pubkey, nprofile, profile_published for active+published rows) remains a possible future decision, not opened by this migration.

2. Decision 2 — `UNIQUE (group_id, action_kind)` added to `approval_policies` (inline in the CREATE TABLE, matching the inline-UNIQUE style of the two sibling tables).

3. Decision 2, companion — partial unique index added: `idx_apol_active_unique ON approval_policies (group_id, action_kind) WHERE status = 'active'` (at most one ACTIVE policy per group and action kind).

4. Decision 3 — `CHECK` constraint added: `apol_threshold_within_approvers` (`cardinality(approver_pubkeys) = 0 OR threshold <= cardinality(approver_pubkeys)`); the empty-list semantics are documented on the column ("an empty array means ANY HOLDER OF THE REQUIRED ROLE may approve") and the threshold and table comments were updated accordingly.

Decisions left as documented notes (no schema enforcement added, as directed):

1. Decision 4 — append-only enforcement: the `011` note now records the founder-ratified disposition (referred to the Security Agent; intentionally unimplemented in DDL here).

2. Decision 5 — role grants do not create or update `group_members` rows: kept; the existing note in `010` stands unchanged.

3. Decision 6 — the audit-table departures (bigserial PK, `ON DELETE SET NULL` on the delegation FK) and the defensive additions are kept; the `011` departures header now says "kept per founder-ratified resolution 2026-09-29".

4. Decision 7 — the helper function `text_array_all_match` and the `COMMENT ON INDEX` usage are kept; existing notes stand unchanged.

All seven edits were applied for the seventh time only to the promoted copies under `C:\Users\ov1kn\Documents\satnam-v0.2\database\migrations\`. The drafts folder was not modified (re-hash confirms).

## 4. Static sanity only — no DB contact (STEP-4 PASS)

- BEGIN/COMMIT balance: `010` = 1 `BEGIN;` / 1 `COMMIT;`; `011` = 1/1. Forward-only confirmed.
- No `ROLLBACK` and no `DROP` statements anywhere in either file (zero matches).
- Key-material check: `nsec`/`secret_key`/`private_key`/`encrypted_nsec` appear only in S1 absence-documentation comments and in the four deliberate defensive `'nsec1'` paste guards on free-text fields. No column named or shaped like key material exists in either file.
- NFC check: `cmacHex`/`piccDataHex` appear only in the S6 absence-documentation comment lines. No such column exists.
- Sort order: `database/migrations` lists 001…009, 010, 011 — `010`/`011` sort after `009`.
- Edit-presence spot checks: `apol_threshold_within_approvers` ×2; `idx_apol_active_unique` ×1; `UNIQUE (group_id, action_kind)` ×1; `CREATE POLICY` ×4 (`010`) and ×1 (`011`); kept-marker ×1 (`011`).
- No database was contacted at any point; no file was executed.

## 5. Boundary commit (STEP-5 PASS, founder-directed)

- Pre-add status: `?? database/migrations/010…`, `?? database/migrations/011…`, `?? planning/…BOT-MOTHER-Summary-for-OpenCode-Review.md`.
- Staged with `git add -- database/migrations/010_bot_identity_and_delegation.sql database/migrations/011_bot_audit_log.sql` — two paths only.
- Post-add status: `A  database/migrations/010…`, `A  database/migrations/011…`, BOT-MOTHER still `??` — verified NOT staged.
- `git diff --cached --name-only` = exactly the two migration paths; `--stat`: 2 files changed, 683 insertions (488 + 195).
- Commit message (exact): `feat(db): bot identity bindings, delegated authority, role grants, approval policies, and sign-event audit (migrations 010/011) [28-plan-n424-mfa-lnbits-removal]`
- Commit SHA: `50fdf594e86b276779f5c3b847635d5adeddfb66` (short `50fdf59`), branch `split/clean-42-2026-09-28`.
- Post-commit status: only the untouched BOT-MOTHER file remains untracked. Worktree-vs-HEAD diff for the migrations dir: empty. No push performed.

## 6. Standing rule

Any push carrying migrations is gated as a live database change. The promotion commit `50fdf594e86b276779f5c3b847635d5adeddfb66` must not be pushed, and the placed 010/011 files must not be applied to any database, without an explicit founder authorization under that gate. This report does not grant it. Apply was NOT performed; no live database was touched.

## 7. Assumptions

- The drafts folder content at promotion time was the founder-reviewed 010/011 pair; verified by SHA256 against the versions recorded in this session, not by re-reviewing the review history.
- The founder-ratified resolutions applied are those stated in the promotion directive of 2026-09-29. No separate on-disk ratification record existed at promotion time (see Requires Verification item 1).
- The BOT-MOTHER summary file's identity was taken from its path; its content was never opened, and it was neither staged nor modified.
- Git reported "LF will be replaced by CRLF the next time Git touches it" for both files at staging (informational under this repo's autocrlf configuration); the committed blob content is the LF content as staged.

## 8. Requires Verification

1. [REQUIRES VERIFICATION] No prior on-disk record of the founder's ratification of review decisions 1–3 exists (the resolutions were applied from the promotion directive text). Recommend recording the resolutions in the review note addendum or a decision record so future readers find them without this report. Owner: founder / Repository Steward.

2. [REQUIRES VERIFICATION] Decision 2 as directed yields both a table-level `UNIQUE (group_id, action_kind)` and a partial unique index on the active row; the partial index is logically subsumed by the constraint. Kept exactly as directed — confirm the intended combination (or whether the partial unique index alone was intended, which would allow multiple disabled rows per group+action). Owner: founder.

3. [REQUIRES VERIFICATION] NIP-26 delegation-token validation remains application-side and unverified (carried from wp-mig-review.md); verify the primitive before the implementation build is scoped. Owner: Engineering Lead.

4. [REQUIRES VERIFICATION] Per-repo numbering check at push time: 010/011 assume no parallel migration lands those numbers first on another branch. Re-verify absence at push time. Owner: Repository Steward at push gate.

5. [REQUIRES VERIFICATION] LF/CRLF behavior (Assumptions item 4): if byte-exact working copies must persist, check `.gitattributes`/autocrlf before future edits. Owner: Engineering Lead / Repository Steward.

## 9. Deletion disposition

Nothing deleted. No renames, moves, overwrites, or prunes were performed. The BOT-MOTHER summary file was left exactly as found; the drafts folder was not modified; no backup files were created or removed. The only satnam-tree changes are the two new migration files and the founder-directed commit.

## 10. Preserve artifact

- Pre-promotion branch state: branch `split/clean-42-2026-09-28`, HEAD `a3110d4b7e0eae6ce034861e29d266441a6fcdf9`; sole untracked file the BOT-MOTHER summary; migrations 001–009 only. Recorded in the checkpoint (Step 1 evidence).
- Drafts preserved untouched: `...\wp-mig-drafts\010_bot_identity_and_delegation.sql` (SHA256 `BA055CBA67D06906DC5AB8450C913E9A42AC63DBABD8B3A9FC235FEAE6FDFEAD`) and `...\wp-mig-drafts\011_bot_audit_log.sql` (SHA256 `58DBBFC44BE2E2C2871291CE14947F1DE39525E240EC3AB9980D6F4685EF114A`).
- Checkpoint: `...\checkpoint-wp-mig010-promote-2026-09-29.md` (session `wp-mig010-promote-2026-09-29`, `childPids: []` throughout).

## 11. Commit evidence

Founder-directed promotion commit (gate passed, local only, no push): `50fdf594e86b276779f5c3b847635d5adeddfb66` — `feat(db): bot identity bindings, delegated authority, role grants, approval policies, and sign-event audit (migrations 010/011) [28-plan-n424-mfa-lnbits-removal]`. No other commits were created. No push, no apply, no live contact.

## 12. Findability footer

- File existence (post-write pass): see verified results below.
- One grep round-trip (post-write pass): `Select-String -Pattern "50fdf594e86b276779f5c3b847635d5adeddfb66"` on this report — see verified results below.

Verified results (post-write pass, executed against the written report after its creation): report exists = True; checkpoint exists = True; `database/migrations/010_bot_identity_and_delegation.sql` exists = True; `database/migrations/011_bot_audit_log.sql` exists = True. Grep round-trip: the full commit SHA shown in Section 5 was located in this report by a single `Select-String` invocation — 4 hits (count at check time).

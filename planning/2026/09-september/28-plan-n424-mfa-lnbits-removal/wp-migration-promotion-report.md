# WP Migration Promotion Report — 008/009 to satnam working tree

session_id: wp-promote-2026-09-28
plan_id: 28-plan-n424-mfa-lnbits-removal
date: 2026-09-28
role: Repository-Steward
status: COMPLETED
modality: text-only Tier 0

Checkpoint file (written before any satnam command, updated after every step, childPids [] throughout):

`C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\checkpoint-wp-promote-2026-09-28.md`

Founder directive: "those migrations need to be added to the Satnam work tree now". Per-repo numbering stands (008 plus 009). RLS posture stays as drafted (flagged amendable pre-push). No push, no database apply, no live contact.

## 1. Checkout verification (STEP-1 PASS)

- Workdir: `C:\Users\ov1kn\Documents\satnam-v0.2`
- `git rev-parse --abbrev-ref HEAD` = `split/clean-42-2026-09-28` (expected; no branch switch performed).
- `git status --short` pre-promotion = clean tracked tree plus one known untracked file, left untouched and uncommitted:
  - `?? planning/2026/09-september/27-prd-n424-mfa/BOT-MOTHER-Summary-for-OpenCode-Review.md`
- `git log --oneline -3` head pre-promotion = `ae314df [28-plan-n424-mfa-lnbits-removal split 9/9] package.json dep line flagged`.

## 2. Destination absence (STEP-2 PASS)

- `Test-Path database/migrations/008_nfc_issuer_and_counters.sql` = False
- `Test-Path database/migrations/009_frost_mfa_bindings.sql` = False
- Existing listing pre-copy: 001_v2_schema.sql, 002_groups_agents_whitelist.sql, 003_separate_group_agent_nip05.sql, 004_unified_subdomain_categorizer.sql, 005_nip98_seen_events.sql, 006_group_member_consent.sql, 007_shared_rate_limiting.sql. No overwrite risk.

## 3. Byte-exact copy + hash + zero-delta diff (STEP-3 PASS)

Sources (reviewed migration drafts, untouched):

- `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp0a-migration-drafts\008_nfc_issuer_and_counters.sql`
- `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp0a-migration-drafts\009_frost_mfa_bindings.sql`

Destinations:

- `C:\Users\ov1kn\Documents\satnam-v0.2\database\migrations\008_nfc_issuer_and_counters.sql`
- `C:\Users\ov1kn\Documents\satnam-v0.2\database\migrations\009_frost_mfa_bindings.sql`

Copy method: `Copy-Item -LiteralPath <draft> -Destination database/migrations/<same-name>` (byte-exact).

SHA256 (Get-FileHash):

- 008 draft = `840FB714B62F7AF4304712702A8AD250A9FAFBB5B212DFCEE3FDBCD39DFCA75E`
- 008 placed = `840FB714B62F7AF4304712702A8AD250A9FAFBB5B212DFCEE3FDBCD39DFCA75E` — match.
- 009 draft = `6D8B5E3A5C32C10F5F51F8D4DED42E8C34A512869430A19B36A4A2C51E63AA07`
- 009 placed = `6D8B5E3A5C32C10F5F51F8D4DED42E8C34A512869430A19B36A4A2C51E63AA07` — match.

Zero-delta diff:

- `git diff --no-index --stat <draft-008> database/migrations/008_nfc_issuer_and_counters.sql` exit 0, no output.
- `git diff --no-index --stat <draft-009> database/migrations/009_frost_mfa_bindings.sql` exit 0, no output.
- `Compare-Object (Get-Content draft) (Get-Content placed)` Count 0 for both files.

## 4. Static sanity only — no DB contact (STEP-4 PASS)

- Sort order: post-copy `database/migrations` lists 001..007 then 008_nfc_issuer_and_counters.sql then 009_frost_mfa_bindings.sql. Sorts after 007 confirmed.
- Forward-only BEGIN/COMMIT by inspection:
  - 008: `BEGIN;` line 28, `COMMIT;` line 134 (134 lines total). Creates: nfc_issuer, nfc_cards, nfc_backups (all `CREATE TABLE IF NOT EXISTS`).
  - 009: `BEGIN;` line 24, `COMMIT;` line 77 (77 lines total). Creates: frost_mfa_bindings (`CREATE TABLE IF NOT EXISTS`). Header declares dependency on 008 (nfc_cards must exist first).
  - No `DROP TABLE`, no `ROLLBACK` statements. Only documentation mentions: "NO down-migration section in 001-007 (forward-only)" comments (008:15-16, 009:12-13), "Rollback is documented in wp0a-migration-review.md" comments, and "stored for user download" column comment (008:76). No live database contacted at any step.
- No k0..k4 columns: `\bk[0-4]\b` search hits only absence-documentation comments (008:19 `S1: No k0..k4 columns in Supabase`, 008:129 `No k0..k4 key material (S1)`), zero column definitions. 009 has zero `k[0-4]` hits. S1 posture preserved: key material lives in satnamd Vault only; Supabase holds mirrors/links plus opaque AES-GCM blobs.

## 5. Boundary commit (STEP-5 PASS, founder-directed)

- Pre-commit `git status --short`: `?? database/migrations/008...`, `?? database/migrations/009...`, `?? planning/.../BOT-MOTHER-Summary-for-OpenCode-Review.md`.
- `git add database/migrations/008_nfc_issuer_and_counters.sql database/migrations/009_frost_mfa_bindings.sql` — only these two paths.
- Post-add `git status --short`: `A database/migrations/008...`, `A database/migrations/009...`, `?? planning/.../BOT-MOTHER-Summary-for-OpenCode-Review.md` — BOT-MOTHER verified NOT staged.
- `git diff --cached --stat`: 2 files changed, 211 insertions (008: 134 lines, 009: 77 lines). `git diff --cached --name-only`: only the two migration paths.
- Commit message (exact): `feat(db): N424 issuer plus counters plus FROSTR bindings migrations 008/009 [28-plan-n424-mfa-lnbits-removal]`
- Commit SHA (founder-directed promotion commit): `a3110d4b7e0eae6ce034861e29d266441a6fcdf9` (short `a3110d4`, branch `split/clean-42-2026-09-28`).
- Post-commit `git status --short`: only `?? planning/2026/09-september/27-prd-n424-mfa/BOT-MOTHER-Summary-for-OpenCode-Review.md`. Tracked tree otherwise clean.
- No push performed for any reason. No migration applied. No live database touched.

## 6. RLS-as-drafted flag with amendability note

RLS posture stays exactly as drafted, flagged amendable pre-push per founder directive:

- 008 header: "Row Level Security - draft proposal following 001/002 pattern (service_role write; public read on issuer/cards discovery mirrors)". Policies placed: nfc_issuer_public_read, nfc_issuer_service_write, nfc_cards_public_read, nfc_cards_service_write (ENABLE RLS on nfc_issuer, nfc_cards), plus nfc_backups_service_only (ENABLE RLS on nfc_backups, service_role-only).
- 009 header: "Row Level Security - draft proposal following 001/002 pattern (service_role only; bindings gate signing authority)". Policy placed: fmb_service_only (ENABLE RLS on frost_mfa_bindings, service_role-only).
- Both files carry an inline RLS NOTE (008:20, 009:18) recording that 005/007 use service-only RLS with NO policies — i.e., the placed 008 public-read-on-mirrors choice is knowingly looser than the 005/007 stricter posture and is amendable to service-only before any push/apply on Security + founder review. No RLS change made during promotion; hashes prove content unchanged from drafts.

## 7. Standing rule

Any push containing migrations is gated as a live database change. The promotion commit `a3110d4b7e0eae6ce034861e29d266441a6fcdf9` must not be pushed, and the placed 008/009 files must not be applied to any database, without an explicit founder push/apply authorization under that gate. This report does not grant it.

## Assumptions

- Drafts folder content at promotion time was the founder-reviewed 008/009 pair; verified by SHA match, not by re-reviewing review history.
- `split/clean-42-2026-09-28` at `ae314df` pre-promotion was the intended base; no base diff performed beyond branch-name + log-head record.
- Untracked BOT-MOTHER file identity taken from path name match to the known file; content never opened.

## Requires Verification

- [REQUIRES VERIFICATION] RLS amendability decision pre-push: confirm whether 008 issuer/cards mirrors stay public-read (001/002 pattern as drafted) or tighten to service-only (005/007 pattern) — owner: founder + Security Agent.
- [REQUIRES VERIFICATION] Down-migration/rollback coverage for 008/009 lives only in wp0a-migration-review.md per file headers; no down section in placed files matches 001-007 convention but is untested against a live database.
- [REQUIRES VERIFICATION] Per-repo numbering 008/009 assumes no parallel migration lands 008/009 first on another branch; re-verify absence at push time.

## Deletion disposition

Nothing deleted. No renames, moves, overwrites, or prunes performed.

## Preserve artifact

- Pre-promotion split-branch state: `ae314df [28-plan-n424-mfa-lnbits-removal split 9/9] package.json dep line flagged` (plus `afba572`, `f619109` in log tail), branch `split/clean-42-2026-09-28`, recorded in checkpoint step log.
- Drafts preserved untouched at `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp0a-migration-drafts\008_nfc_issuer_and_counters.sql` (SHA256 `840FB7...CA75E`) and `.../009_frost_mfa_bindings.sql` (SHA256 `6D8B5E...AA07`).
- Checkpoint: `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\checkpoint-wp-promote-2026-09-28.md` (session wp-promote-2026-09-28, childPids []).

## Commit evidence

Founder-directed promotion commit (gate passed, local only, no push): `a3110d4b7e0eae6ce034861e29d266441a6fcdf9` — `feat(db): N424 issuer plus counters plus FROSTR bindings migrations 008/009 [28-plan-n424-mfa-lnbits-removal]`. No other commits created. No push, no apply, no live contact.

## Findability footer

- File existence: `Test-Path wp-migration-promotion-report.md` = True (this file); `Test-Path database/migrations/008_nfc_issuer_and_counters.sql` = True; `Test-Path database/migrations/009_frost_mfa_bindings.sql` = True (verified post-commit in satnam tree).
- Grep round-trip: `Select-String -Pattern "a3110d4b7e0eae6ce034861e29d266441a6fcdf9" wp-migration-promotion-report.md` = 4 hits (Sections 5, 7, Commit evidence, this footer); `Select-String -Pattern "CREATE POLICY" database/migrations/008_nfc_issuer_and_counters.sql, database/migrations/009_frost_mfa_bindings.sql` = 6 hits (5 in 008, 1 in 009) confirming RLS-as-drafted placement.

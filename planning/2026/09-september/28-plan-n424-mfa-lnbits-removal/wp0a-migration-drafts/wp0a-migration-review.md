# WP-0A Migration Review — DRAFT FOR REVIEW ONLY (2026-09-28)

session_id: wp0a-migrations-2026-09-28
plan_id: 28-plan-n424-mfa-lnbits-removal
scope: Phase 0 WP-0A only. Drafts for review; NOT for apply. No database contacted. No suite claimed beyond file reads.
product_authority: C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\09-september\27-prd-n424-mfa\PRD-N424-MFA-Mobile-Signing.md §4.2 (lines 55-91)
plan_authority: C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\28-implementation-plan-n424-mfa-lnbits-removal.md (Phase 0 WP-0A)
satnam_refs_readonly: base 24c50d1a8bcbd1b9d0bf2b7cbbe81b23b3240b73 / HEAD ad39d7a8ae0f1fc6e5d3299088d8ad70bbe115bf via `git show <sha>:<path>` only
modality: text-only Tier 0

## Drafts under review (Company OS planning folder; never in satnam repo)

1. `wp0a-migration-drafts/0xx_nfc_issuer_and_counters.sql`
2. `wp0a-migration-drafts/0xx_frost_mfa_bindings.sql`
3. This file: `wp0a-migration-drafts/wp0a-migration-review.md`

## 1. Convention alignment (from 001-004 via git show at both SHAs)

- Naming: existing files are `NNN_snake_case.sql` (`001_v2_schema.sql`, `002_groups_agents_whitelist.sql`, `003_separate_group_agent_nip05.sql`, `004_unified_subdomain_categorizer.sql`; `005-007` present with same list at base and HEAD). Drafts use `0xx_` prefix as PRD §4.2 line 91 directs (`0xx_nfc_issuer_and_counters.sql` + `0xx_frost_mfa_bindings.sql`); final numbering assigned at promotion time by the authorized step.
- Down-migration pattern: 001-004 carry NO down-migration section. They are forward-only `BEGIN; ... COMMIT;` files. `git ls-tree` at HEAD shows no `*down*` / `*rollback*` files under `database/`. Drafts match: forward-only `BEGIN; ... COMMIT;` with no DOWN section. Rollback is documented below (disposable copy only), not embedded as a DOWN block, matching the existing convention.
- Index style: `CREATE INDEX IF NOT EXISTS idx_<table>_<col> ON <table> (<col>);` throughout 001-004 (e.g. `idx_nip05_pubkey`, `idx_gm_group`, `idx_group_nip05_domain`, `idx_nip05_categorizer`). Drafts follow: `idx_nfc_cards_owner`, `idx_nfc_cards_group`, `idx_nfc_cards_state`, `idx_fmb_nfc_card`.
- Constraint style: `ALTER TABLE ... ADD CONSTRAINT <name> CHECK (...)` plus inline `CHECK`/`UNIQUE` as in PRD text. Drafts preserve PRD inline `CHECK (state IN ('configured','reset'))` and `UNIQUE (uid, version)` verbatim, and add named `CHECK (threshold >= 1)`, `CHECK (participants >= 1)`, `CHECK (threshold <= participants)` for the FROSTR binding table.
- RLS + comments: 001/002 enable `ROW LEVEL SECURITY` with `service_role` write policies and `COMMENT ON TABLE/COLUMN`. Drafts do the same (policies proposed; founder + Security to confirm the public-read choice on issuer/cards mirrors).
- Whitespace note: `git diff --stat base HEAD -- database/migrations/` shows `001` + `002` changed with equal insertions/deletions (whitespace-only churn from the parallel split execution). Drafts were therefore scoped from PRD text, with conventions confirmed via `git show` at fixed SHAs (immune to checkout churn), not from working-tree reads.

## 2. PRD 4.2 fidelity (exact match)

`0xx_nfc_issuer_and_counters.sql`:

- `nfc_issuer`: `id` + `pubkey` (+ `created_at` housekeeping per PRD). Matches PRD lines 57-61.
- `nfc_cards`: `id` + `uid` + `version` + `state` + `owner_pubkey` + `group_id` + `last_ctr` (+ `created_at`), with `UNIQUE(uid, version)` and `CHECK(state IN ('configured','reset'))`. Matches PRD lines 63-73.
- `nfc_backups`: `id` + `enc_blob` (+ `created_at`), `id` references `nfc_cards(id)`. Matches PRD lines 75-79.

`0xx_frost_mfa_bindings.sql`:

- `frost_mfa_bindings`: `share_id` + `nfc_card_id` + `threshold` + `participants` (+ `created_at`). Matches PRD lines 82-88.

No columns added beyond PRD definitions except `created_at` housekeeping already in PRD text, indexes, RLS, and comments. Seed: none (per plan WP-0A).

## 3. S1 compliance — no k0..k4 columns stated

S1 (per 001 header + 002 header + PRD §4.2 invariants line 93): no `encrypted_nsec`, `nsec`, `secret_key`, `private_key` — and for this work package specifically, no `k0..k4` columns in Supabase. Key material (IssuerKey, card keys K0-K4) lives in the satnamd Vault only (`nfc/issuer.key`, `nfc/cards/{id}.json`), never in shared tables.

Both draft files contain zero `k0`, `k1`, `k2`, `k3`, `k4` column definitions. `grep` for `k0..k4` over the drafts is expected to return no column lines (verification below records the round-trip for `nfc_cards`; the S1 statement here is a static file-content claim, not a database assertion). Any future `ALTER TABLE ... ADD COLUMN k0` would be an S1 violation and must be routed to the Security Agent.

## 4. S5 note

S5 (per PRD §4.2 invariants line 93): no OPFS in Netlify functions. These migrations create Supabase shared-truth mirrors only. They introduce no OPFS path, no Vault access, and no Netlify function change. OPFS paths (`nfc/issuer.key`, `nfc/cards/{id}.json`, `nfc/counters/{id}.json`, `nfc/backups/{id}.json` per PRD §4.1) remain device-local Vault concerns for the backend work packages (1A/1B), out of scope for WP-0A. Static review only; S5 pass for the migration layer means: nothing in these two `.sql` drafts references OPFS.

## 5. Atomic counter pattern (specified for backend use, not executed here)

PRD §4.2 invariants require the counter update to be atomic (`SELECT FOR UPDATE` in PRD text). For backend implementation (WP-1B, authorized step only), the specified pattern is:

```sql
UPDATE nfc_cards
  SET last_ctr = <incoming_ctr>
  WHERE id = <card_id> AND last_ctr < <incoming_ctr>
  RETURNING id, last_ctr;
```

Zero rows returned means replay (`ctr <= lastCtr`) → reject with tap-again guidance per PRD §6.3. This statement is NOT run in WP-0A; it is recorded here so the backend step has the exact compare-and-set shape. No database was contacted to validate it.

## 6. Rollback — migration-down plus table-drop in disposable copy only

Matching the plan WP-0A gate: rollback is `migration down` plus table drop **in the disposable copy only**, with commands and output paths recorded at execution time. Draft rollback sketch (for the authorized application step, not executed here):

```sql
DROP TABLE IF EXISTS frost_mfa_bindings;
DROP TABLE IF EXISTS nfc_backups;
DROP TABLE IF EXISTS nfc_cards;
DROP TABLE IF EXISTS nfc_issuer;
```

Order matters: bindings first (references `nfc_cards`), then backups, then cards, then issuer. Execution happens only via an authorized step in a disposable copy; never against a shared or production database from this draft task.

## 7. Application — deferred to an authorized step

These drafts are NOT applied. Application is deferred to an authorized step that runs, in order: `supabase migration up` in a disposable copy, then `psql` describe verification (e.g. `\d nfc_cards`, `\d frost_mfa_bindings`), then check-invariants S1 + S5, with raw output paths recorded. Promotion of these drafts into the satnam tree (`database/migrations/`) awaits founder instruction. No commit, no push, no write into the satnam repo occurred in this task.

## 8. Static review only

No database was contacted. No migration was applied. No test suite beyond file reads is claimed. Evidence for this review consists solely of: the canonical plan file read (102 lines), the PRD file read (205 lines, §4.2 lines 55-91), and `git show` reads of `001-004` at the two fixed SHAs plus `git ls-tree` / `git diff --stat` metadata quoted in the checkpoint log.

## Deletion disposition

N/A. This task deletes nothing. No branch, worktree, or file deletion is proposed or executed.

## Preserve artifact

N/A. No preserve branch or tag was created in this task. The preserve noted in the plan (`preserve/satnam-seven-stack-2026-09-28` pointing at `ad39d7a`) is created only under a future explicit instruction at split time.

## Commit evidence

No commit because the gate did not pass. These are drafts for review; promotion into the satnam tree awaits founder instruction. Do NOT commit, push, or write into the satnam repo. The Company OS planning folder drafts are untracked working material for founder review.

## Findability / verification footer

- File-existence (all three files in `wp0a-migration-drafts/`): VERIFIED — see verification outputs below.
- Grep round-trip for `nfc_cards`: RECORDED — see verification outputs below.

Verification outputs (2026-09-28, static file checks only — actual tool results):

- `Test-Path 0xx_nfc_issuer_and_counters.sql` → True
- `Test-Path 0xx_frost_mfa_bindings.sql` → True
- `Test-Path wp0a-migration-review.md` → True
- `Get-ChildItem wp0a-migration-drafts/` → 3 files: 0xx_frost_mfa_bindings.sql (3656 B), 0xx_nfc_issuer_and_counters.sql (5290 B), wp0a-migration-review.md
- `grep nfc_cards` over `wp0a-migration-drafts/` → 28 matches across all 3 files (nfc migration DDL + frost REFERENCES + review text + this footer)

Founder approval required: Yes — to promote these drafts into `satnam-v0.2/database/migrations/` with final numbering and to authorize any `supabase migration up` + `psql` describe step in a disposable copy.

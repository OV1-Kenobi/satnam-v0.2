# WP-0A Migrations — Actual State (2026-09-28)

session_id: wp0a-actual-2026-09-28
plan_id: 28-plan-n424-mfa-lnbits-removal
scope: Phase 0 WP-0A only. Read-only on the satnam repo (git show at fixed refs, git ls-tree, git grep, git branch --list; no fetch, no commit, no push). No database contacted. No credentials handled. No live network. Draft revisions land in this Company OS planning folder only, never in the satnam repo.
product_authority: PRD §4.2 read via `git show ad39d7a8ae0f1fc6e5d3299088d8ad70bbe115bf:planning/2026/09-september/27-prd-n424-mfa/PRD-N424-MFA-Mobile-Signing.md` (141 lines; §4.2 SQL block is the schema authority)
conventions_baseline: `wp0a-migration-drafts/wp0a-migration-review.md` (read fully, 109 lines)
fixed_refs: HEAD ad39d7a8ae0f1fc6e5d3299088d8ad70bbe115bf / origin/master 24c50d1a8bcbd1b9d0bf2b7cbbe81b23b3240b73
modality: text-only Tier 0

## 1. Ref-by-ref file lists (database/migrations)

Working tree (`Get-ChildItem database\migrations`, current checkout `split/clean-42-2026-09-28` at 24c50d1 with uncommitted split work + untracked planning/):

- 001_v2_schema.sql (11290 B)
- 002_groups_agents_whitelist.sql (11998 B)
- 003_separate_group_agent_nip05.sql (6234 B)
- 004_unified_subdomain_categorizer.sql (6229 B)
- 005_nip98_seen_events.sql (2386 B)
- 006_group_member_consent.sql (2376 B)
- 007_shared_rate_limiting.sql (3419 B)

At `origin/master` (24c50d1, via `git ls-tree -r --name-only origin/master -- database/migrations`): exactly the same 7 files, 001 through 007.

At `HEAD` fixed ref ad39d7a (via `git ls-tree -r --name-only ad39d7a -- database/migrations`): exactly the same 7 files, 001 through 007.

At local `master` (rev-parse = ad39d7a): exactly the same 7 files, 001 through 007.

At local `preserve/satnam-seven-stack-2026-09-28` (rev-parse = ad39d7a): exactly the same 7 files, 001 through 007.

At local `split/clean-42-2026-09-28` (rev-parse = 24c50d1 + uncommitted changes): exactly the same 7 files, 001 through 007.

At local `repairs/core-flows`: 001, 002 only (older snapshot branch).

At local `stash/preserve-003-separate-tables-2026-08-25`: 001, 002, 003 only (older snapshot branch).

At local `stash/preserve-vault-passphrase-only-2026-08-25`: 001, 002, 003, 004 only (older snapshot branch).

Local branches discovered via `git branch --list` (no fetch): master, preserve/satnam-seven-stack-2026-09-28, repairs/core-flows, split/clean-42-2026-09-28 (current `*`), stash/preserve-003-separate-tables-2026-08-25, stash/preserve-vault-passphrase-only-2026-08-25.

008–014 search: `git ls-tree -r --name-only master | Select-String "008|009|010|011|012|013|014|015|016|supabase/migrat"` returned ZERO matches. `git ls-tree ad39d7a | Select-String "supabase/"` returned only `netlify/functions/_lib/supabase-client.ts` plus ops/bridgelet and scripts/ paths — there is NO `supabase/` directory, NO `supabase/config`, NO `supabase/migrations` folder at any ref. Recursive working-tree `*.sql` search returned only the 7 files under `database/migrations/`. Verdict: 008–014 are NOT-FOUND anywhere in the satnam repo at any ref searched.

## 2. Reconciliation of the 001-007 versus 001-014 discrepancy

The repo evidence is unanimous: every ref (working tree, origin/master, ad39d7a, master, preserve, split branch) holds exactly 001–007. No ref holds 008–014. No stash or repairs branch holds anything above its snapshot ceiling (002/003/004/007).

The founder correction states a different 001–014 set was already run successfully, with auto-run on push to main. That claim describes REMOTE database state (the live Supabase project), not repo state — and remote state cannot be verified from here: no database was contacted, no credentials were handled, no Supabase dashboard was opened, no linked `supabase migration list` was run.

Reconciliation: treat the repo 001–007 as the verified file baseline and the founder's 001–014 as the claimed remote baseline. The two baselines differ by 7 migrations (008–014) whose contents are UNKNOWN to this task — they exist (per founder) only outside the repo. Consequences drawn in this file: (a) final numbering must clear BOTH baselines (see §4); (b) collision analysis against repo files is complete but collision against the unseen remote 008–014 is open (see §3 and Requires Verification); (c) the prior draft review's "001–007 present with same list at base and HEAD" statement remains accurate for the repo but is superseded by the founder correction for numbering purposes — the repo is NOT the full migration history.

Side note: the prior review cited the PRD as 205 lines; the PRD read at ad39d7a via `git show` is 141 lines (the 205 figure matches that commit's insertion stat, not the file length). Schema authority is unaffected: §4.2 SQL block (nfc_issuer, nfc_cards, nfc_backups, frost_mfa_bindings + 0xx filenames + invariants) is present and was read in full. The task-path working-tree PRD location is NOT-FOUND (that folder holds only `BOT-MOTHER-Summary-for-OpenCode-Review.md`); the canonical PRD lives at the ad39d7a commit on master and preserve branches. No PRD content was invented to fill the gap — the §4.2 SQL quoted in the prior review matches the git-show read.

## 3. Collision analysis (proposed nfc_issuer, nfc_cards, nfc_backups, frost_mfa_bindings)

Name collisions: `git grep -n "nfc_issuer|nfc_cards|nfc_backups|frost_mfa_bindings" ad39d7a -- database/migrations/` returned ZERO matches. None of 001–007 creates or references any of the four proposed tables. Full CREATE TABLE inventory at 24c50d1: 001 creates nip05_identifiers, lightning_addresses, rate_limits, username_reservations; 002 creates groups, group_members, group_invitations, agent_profiles, agent_spend_policies, agent_delegation_constraints, issuer_registry; 003 creates group_nip05_identifiers, group_lightning_addresses, agent_nip05_identifiers, agent_lightning_addresses; 005 creates nip98_seen_events; 006 alters group_members (ADD COLUMN status, no new table); 007 creates rate_limit_counters plus the increment_rate_limit RPC. The closest name is 002's `issuer_registry` (NIP-CA issuer registry: id, pubkey UNIQUE, name, about, capabilities, credential_types, metadata, is_active) — conceptually adjacent (both hold a registrar pubkey) but a DIFFERENT table with a different name and shape; no collision, no FK overlap. No frost/* tables exist in 001–007 at all, so `frost_mfa_bindings.share_id` references only the future `nfc_cards(id)` plus the PRD-described external frost ceremony shares — nothing in-repo to conflict with.

RLS posture: 001/002 use `ENABLE ROW LEVEL SECURITY` with `service_role` write policies and public-read SELECT policies on discovery tables (nip05_identifiers, lightning_addresses, issuer_registry); rate_limits and username_reservations have RLS with no public read. 005 (nip98_seen_events) and 007 (rate_limit_counters) use the STRICTER posture: RLS enabled with NO policies at all, so only service_role (which bypasses RLS) can read/write — anon/authenticated are denied. The NFC drafts propose public-read on nfc_issuer/nfc_cards (discovery mirrors, following the 001/002 pattern) and service-only on nfc_backups/frost_mfa_bindings. The drafts therefore match the OLDER (001/002) convention, not the NEWER (005/007) strict convention. This is flagged — not changed — for founder + Security decision: if discovery reads always go through Netlify functions with the service key (as 005/007 assume), the public-read policies should be dropped in favor of no-policy service-only; if direct anon client reads of issuer/cards are intended, the public-read proposal stands. Either way the DDL below is unchanged from the reviewed 0xx originals.

Index conventions: 001–007 use `CREATE INDEX IF NOT EXISTS idx_<table>_<col> ON <table> (<col>)` (e.g. idx_nip05_pubkey, idx_nip98_seen_events_inserted_at, idx_rlc_window_start, idx_group_members_status). The drafts follow exactly: idx_nfc_cards_owner, idx_nfc_cards_group, idx_nfc_cards_state, idx_fmb_nfc_card. Match confirmed, including the 005/007 single-column pattern.

Down-migration availability: NONE at any ref. `git ls-tree ad39d7a | Select-String "down|rollback"` returned zero matches; 005–007 are forward-only `BEGIN; ... COMMIT;` files like 001–004 (006 even backfills with an unconditional UPDATE). Rollback for the NFC drafts stays as documented in the prior review: `DROP TABLE IF EXISTS frost_mfa_bindings, nfc_backups, nfc_cards, nfc_issuer` (bindings first for the FK) in a disposable copy only — no DOWN block embedded, matching convention.

008–014 caveat: because the remote 008–014 contents are unseen, collision with them CANNOT be asserted from here. Requires Verification item: the founder must confirm the remote 008–014 do not already create nfc_* or frost_mfa_bindings tables (or conflicting constraints/functions) before these drafts are promoted or applied.

## 4. Final numbering

Rule used: next = max(repo_max, claimed_remote_max) + 1, sequential, preserving the PRD's two-file split (issuer+cards+backups first, bindings second since it FK-references nfc_cards).

Repo_max = 007 (verified at every ref). Claimed_remote_max = 014 (founder correction, unverified from here). max(007, 014) + 1 = 015 for the first draft, 016 for the second.

Final numbers: `015_nfc_issuer_and_counters.sql` (copy of `0xx_nfc_issuer_and_counters.sql`) and `016_frost_mfa_bindings.sql` (copy of `0xx_frost_mfa_bindings.sql`), both in `wp0a-migration-drafts/` in this Company OS planning folder. If the founder later shows the remote claim was mistaken and only 001–007 ever ran, 015/016 remain safe (sequential gap 008–014 simply stays empty in the repo; Supabase applies by filename order and `IF NOT EXISTS` guards the DDL). If the remote 001–014 claim holds, 015/016 slot exactly after 014 with no overwrite risk. Numbering DOWN to 008/009 on the repo-only hypothesis was rejected: it would collide with the claimed remote 008/009 filenames if the founder's correction is correct.

Content changes in the copies: header copy-notice lines only (new number, rule citation, RLS note from the 005–007 read, 008–014 NOT-FOUND record). ZERO DDL changes — no columns, constraints, indexes, policies, or comments altered — because the 008–014 read (NOT-FOUND) forced nothing and the 005–007 RLS observation is a founder+Security decision, not a unilateral edit. Originals `0xx_nfc_issuer_and_counters.sql` and `0xx_frost_mfa_bindings.sql` are untouched as the audit trail.

## 5. Auto-run-on-push evidence and implication

Searched (all via read-only `git show`/`git grep`/`git ls-tree` at ad39d7a and 24c50d1): `.github/workflows/ci.yml` (the ONLY workflow file), `netlify.toml`, `package.json` scripts, `docs/DEPLOYMENT.md`, `IMPLEMENTATION-PLAN-Agent-Roster.md`, plus repo-wide greps for `supabase db push`, `migration apply`, `supabase link`, `supabase/migrations`.

Evidence, file by file:

- `.github/workflows/ci.yml` triggers on `push: branches: [master]` and `pull_request`, with exactly 4 jobs: security-invariants (S1–S13 checks), typecheck, test (vitest), build (upload dist artifact). There is NO job and NO step that runs `supabase db push`, `supabase migration up`, `psql`, or any SQL apply. CI validates; it does not migrate.
- `netlify.toml` builds (`npm run build` → `dist`, functions `netlify/functions`) and sets headers/redirects. No migration step.
- `package.json` has no migration script; the only Supabase reference is the `@supabase/supabase-js` client dependency.
- `docs/DEPLOYMENT.md` §3.2 instructs manual application: "Apply this SQL in the Supabase SQL editor". §4.3's "Or push to your main branch (auto-deploy if connected) / git push origin main" sits in the NETLIFY Deployment section — it describes Netlify frontend auto-deploy, NOT database migration auto-run.
- `IMPLEMENTATION-PLAN-Agent-Roster.md` (Phase 0 WP-0A) says: "Seed: none. Apply via `supabase migration up` locally, verify `psql \d`." — a LOCAL manual apply, not a CI step.
- 006 header: "applied OUT-OF-BAND by the founder against the operational Supabase project (standing session pattern)"; 007 header: "applied OUT-OF-BAND by the founder" — the repo's own convention is founder-applied migrations, consistent with no automation found.

Auto-run-on-push claim verdict: NOT-FOUND in repo CI/CD configuration. Nothing in the repo auto-applies `database/migrations/` on push to main/master. The founder's "auto-run on push to main" most plausibly describes either (a) a Supabase-linked GitHub integration configured OUTSIDE the repo (dashboard-side branch linking), or (b) Netlify auto-deploy being conflated with migration apply — but neither is evidenced in-repo, and (a) cannot be checked from here without dashboard access.

Implication (adopted for all downstream planning regardless of mechanism): pushing migration files MUST be treated as a LIVE DATABASE CHANGE. If any integration — in-repo or dashboard-side — applies migrations on push, then the moment 015/016 reach the connected branch, the shared/remote database changes without a second human gate. Therefore every future push containing migration files requires deployment authorization treating migrations as live change: founder gate BEFORE push, confirmation of remote 008–014 contents first, disposable-copy `supabase migration up` + `psql \d` verification before promotion, and S1/S5 invariant re-checks. This file does not authorize any push; promotion into the satnam tree itself awaits founder instruction with confirmed numbers.

## 6. Manual founder steps to confirm remote database state

Remote database state cannot be verified from here — no credentials are handled in this task and none are requested. The founder (or an explicitly authorized database step) confirms the live state by either path:

1. Supabase dashboard path: open the project → Database → Migrations (or Table Editor confirming absence/presence of `nfc_issuer`, `nfc_cards`, `nfc_backups`, `frost_mfa_bindings`) → record which of 001–014 show as applied and whether any nfc_*/frost_mfa_* tables already exist.
2. Linked-CLI path (founder runs, founder's machine, founder's credentials): against the linked project, run the equivalent of `supabase migration list` (shows applied vs pending) and `\dt nfc_*` / `\dt frost_*` in psql → record raw output paths.

Either way, record: the 008–014 filenames + one-line purpose each (so the repo gap can be documented), and explicit confirmation that no remote table collides with the four proposed tables. Feed that back as the authorizing reference for promotion; until then 015/016 stay drafts in this folder.

## 7. Assumptions

- The founder's 001–014 correction is taken as the working remote truth for numbering safety, though its contents are unverified from here.
- `git show`/`git ls-tree`/`git grep` at pinned SHAs are immune to the concurrent split work's uncommitted working-tree changes (verified: working tree is dirty on split/clean-42, but all ref reads bypass the checkout).
- ad39d7a (local master + preserve branch, AHEAD of origin/master 24c50d1 by the N424 docs/feature commits) is the latest committed state; no newer committed migration exists above it.
- The PRD §4.2 SQL block is the complete schema authority; no columns beyond it plus created_at/indexes/RLS/comments are proposed.
- No suppression: the stale- exile branches (repairs 001–002, stash 001–003/001–004) are historical snapshots, not competing histories.

## 8. Requires Verification

- [REQUIRES VERIFICATION] Remote 008–014 filenames, purposes, and full contents — founder to supply via §6 before promotion or apply.
- [REQUIRES VERIFICATION] That remote 008–014 create no nfc_issuer/nfc_cards/nfc_backups/frost_mfa_bindings table or conflicting constraint/index/function.
- [REQUIRES VERIFICATION] The auto-run-on-push mechanism: if a Supabase dashboard branch-link exists, record its connected branch and apply policy; if none exists, the claim resolves to manual/out-of-band applies and this file's §5 NOT-FOUND stands as the repo truth.
- [REQUIRES VERIFICATION] RLS posture decision (public-read on nfc_issuer/nfc_cards vs service-only no-policy per 005/007) — founder + Security Agent.
- [REQUIRES VERIFICATION] Whether the 141-line ad39d7a PRD is the final PRD revision or a later working-tree revision exists elsewhere (the task-path working-tree file is absent).

## Deletion disposition

N/A. This task deletes nothing. No branch, worktree, or file deletion is proposed or executed. Cleanup of abandoned branches is never unilateral.

## Preserve artifact

N/A. No preserve branch or tag was created in this task. The preserve noted in the plan (`preserve/satnam-seven-stack-2026-09-28` pointing at ad39d7a) already exists locally and was used as a read ref only.

## Commit evidence

No commit (gate not passed; promotion into the satnam tree awaits founder instruction with confirmed numbers). Do NOT commit, push, or write into the satnam repo. The Company OS planning folder drafts (015, 016, this file, checkpoint) are untracked working material for founder review.

## Findability / verification footer

- File-existence for the new files plus one grep round-trip for nfc_cards recorded below (static file checks only, run after this file is written).
- Verification outputs: PENDING — see Step 8 tool results in the checkpoint log and final report.

Founder approval required: Yes — to confirm remote 008–014 state, to decide the RLS posture, and to promote numbered drafts into `satnam-v0.2/database/migrations/` with any authorized push gated as live database change.

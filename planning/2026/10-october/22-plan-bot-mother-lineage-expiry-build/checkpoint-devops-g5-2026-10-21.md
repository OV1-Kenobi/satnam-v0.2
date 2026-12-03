# Checkpoint — G5-DevOps Deployability & Release-Posture Review

- Role: DevOps & Release Agent
- Date: 2026-10-21 (work performed into 2026-10-22 local time)
- Gate: G5-DevOps (review only — no deploy, no apply, no DB/relay/env/credential contact, no banner lift proposed, no code change, no commit, no push)
- Repo: C:\Users\ov1kn\Documents\satnam-v0.2
- Branch/HEAD verified: `master` @ `79d1073449e8d95a85e67728fb32104de22c277f` (unchanged at end)
- Change-group verified: `fb72356..HEAD` — 29 files, +14,583 / −318
- `master` is ahead of `origin/master` by 19 commits (nothing in this range pushed)

## STATUS: COMPLETE

Output: `23-devops-release-review.md` (472 lines before the last three edits; final on disk), in this folder.

## Verdict

**NOT READY — for apply.**

## Step log

| # | Step | Status |
|---|---|---|
| 0 | Checkpoint created before first command | DONE |
| 1 | Read 00-work-order.md | DONE |
| 2 | Read 08-founder-decisions-and-n424-dual-use-scope.md | DONE |
| 3 | Read 16-amendment-d2-deferrability-and-withdrawal.md | DONE |
| 4 | Read 18-amendment-r-wpb-1-row-version.md | DONE |
| 5 | Read 19-security-implementation-verdict.md (319 lines, full) | DONE |
| 6 | Read 015_bot_lineage_and_expiry.sql (714 lines, full) | DONE |
| 7 | Read 008/009/010/011/012/013/014 headers + dependency statements (008/009/010/011/013/014 read in full) | DONE |
| 8 | Read .github/workflows/ci.yml (299 lines) + netlify.toml (79 lines) | DONE |
| 9 | Read 15-explainer-windows-vacuity-caveat.md; 20 and 21 WP-F records; migration-015 test header | DONE |
| 10 | Verify repo facts (HEAD, diff, function count, deps, env, push state, banners) | DONE |
| 11 | Write 23-devops-release-review.md | DONE |

## Verified facts

- Function count 8 of 8 (cap reached, zero headroom). No file added under `netlify/functions/`.
- `bot_authorize` added to the existing action allowlist in `register-identity.ts` (three bot actions → four).
- `package.json` + `package-lock.json` untouched in range; 21 production deps (cap 22).
- No `process.env` / `import.meta.env` line added in the range.
- `.github/workflows/ci.yml` and `netlify.toml` untouched in range.
- Banners present on 008, 009, 010, 011 **and 015**; 012/013/014 un-bannered.
- `update_updated_at_column()` created by 001:56; `groups` created by 002:39; `idx_da_active` by 010:266.
- 22 named constraints in 015; the `superseded_by` FK is the only unnamed one.
- CI S11 regex matches `register-identity.ts:2002` → first push would be red.
- `docs/DEPLOYMENT.md` still describes 001–014 / 22 tables; does not mention 015.
- 6 gitignored `.bak-*` files in `netlify/functions/`; none counted by S9.

## Findings raised (DEV-G5-01 … -10)

Blocking: no apply authority for 015 (banner contradiction between `founder-decisions-2026-10-08.md` D5.2 and the four files + DEPLOYMENT.md + the 2026-10-21 gates); step 10(a) chain cannot execute; checklist never asserts the C-1 `nib_*` constraints or `idx_nib_expiry`.

High: rehearsal role set unspecified (against an adopted founder practice); no positive `service_role` privilege control; B1 assertions lack the transaction shape that distinguishes deferred from immediate.

Medium/low: unnamed self-FK; no fixture recipe; rehearsal mechanism ≠ apply mechanism; `23502`/behavioural-RLS under-specified.

Also raised: CI has never run on this HEAD and would fail S11 on push; greenfield makes 015 the last cheaply-correctable file; the site deploy carries live client changes.

## Corrections I made to my own draft (recorded for honesty)

1. My brief called `012`–`015` "the un-bannered tail"; `015` is bannered. Corrected in §2.4.
2. Six `.bak-*` files in `netlify/functions/`, not five.
3. `006` alters `group_members` (002) — an edge I had not established at first drafting.
4. "Fourteen constraints" → twenty-two named constraints (counted from the file).

## Child processes spawned

None. Read-only task; no long-running process required. No database, relay, `.env` or credential contact. No commit created; HEAD unchanged.

## Files written by this task

- `checkpoint-devops-g5-2026-10-21.md` (this file)
- `23-devops-release-review.md`

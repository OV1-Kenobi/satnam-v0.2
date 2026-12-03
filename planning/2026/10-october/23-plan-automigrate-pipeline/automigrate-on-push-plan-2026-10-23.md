---
type: plan
date: 2026-10-23
project: satnam-v0.2
status: awaiting-founder-approval
tags:
  - supabase
  - migrations
  - ci-cd
  - github-actions
  - netlify
  - greenfield
  - failure-atomicity
  - founder-gated
---

# Automigrate on Push — Implementation Plan (WP-EL-AUTOMIGRATE-01)

Planner: Engineering Lead. Planning only. No database was contacted, no credential was handled, no file other than this plan and its checkpoint was written, and no commit or push was made.

## 1. Objective

Give Satnam v0.2 the same automatic, in-order migration application on push that already works in `livingry-ops`, so that a founder-authored migration lands on `master` and reaches the Supabase project without a manual SQL-editor session — and so that the first push against a brand-new, empty Supabase project seeds the whole committed schema set in dependency order and nothing else.

The operating problem this solves is stated plainly. Today the migrations are applied by hand, one file at a time, in numeric order, in the Supabase SQL editor or a linked `psql` session. That produces four specific failures: a file can be skipped, a file can be applied out of order, the applied state is recorded nowhere except in a human's memory, and the only continuous integration in the repository (`C:\Users\ov1kn\Documents\satnam-v0.2\.github\workflows\ci.yml`) validates code but never touches the database, so a commit that ships code expecting a table no migration creates passes CI cleanly.

## 2. Scope

### Included

1. A recommendation, with justification, on the migration directory structure (whether `database/migrations` stays canonical and is mirrored, or `supabase/migrations` becomes canonical).
2. The complete specification of the migration workflow: trigger, path filters, branch guard, concurrency, secret handling, validation, apply, and the exact step order adapted from the precedent.
3. A supply-chain pinning recommendation for the GitHub Actions used.
4. A failure-atomicity finding covering all fifteen committed migrations, plus a recommendation on how to contain a mid-apply failure.
5. A secret least-privilege assessment and recommendation.
6. The `supabase/config.toml` requirement analysis and a placeholder-plus-fill recommendation.
7. A clean separation of what is code (agent-executable) from what is founder-manual (Netlify site creation/linking, environment variables, project deletion/creation).
8. The end-to-end sequence from "automation merged" to "seeded greenfield database, verified".
9. Acceptance criteria, the disable/rollback path, risks, and the founder decision points.

### Explicitly excluded

1. No database contact of any kind. No `psql`, no `supabase` CLI invocation, no connection string, no query.
2. No creation or edit of `supabase/`, `supabase/migrations/`, `supabase/config.toml`, `.github/workflows/supabase-migrate.yml`, or any code, CI, or configuration file. This document is the only deliverable.
3. No commit and no push.
4. No handling of `DATABASE_URL`, the database password, the anon key, the service-role key, or any Netlify or Supabase credential. Every credential in this plan is founder-provisioned and is named only as a placeholder.
5. No change to `netlify.toml`, no Netlify site action, no Supabase project action.
6. No `seed.sql` and no seed data. The greenfield database is seeded with schema only.

## 3. Inputs used

The precedent, read in full:

1. `C:\Users\ov1kn\Documents\Livingry Services\livingry-ops\.github\workflows\supabase-migrate.yml` (117 lines).
2. `C:\Users\ov1kn\Documents\Livingry Services\livingry-ops\supabase\config.toml` (59 lines).
3. `C:\Users\ov1kn\Documents\Livingry Services\livingry-ops\.github\workflows\ci.yml` (176 lines), for the contrast job and for its pinned-action style.

Satnam repository evidence, read in full:

4. `C:\Users\ov1kn\Documents\satnam-v0.2\.github\workflows\ci.yml` (299 lines).
5. `C:\Users\ov1kn\Documents\satnam-v0.2\netlify.toml` (79 lines).
6. `C:\Users\ov1kn\Documents\satnam-v0.2\.gitignore` (39 lines).
7. `C:\Users\ov1kn\Documents\satnam-v0.2\package.json` (scripts block).
8. All fifteen migrations, `C:\Users\ov1kn\Documents\satnam-v0.2\database\migrations\001_v2_schema.sql` through `C:\Users\ov1kn\Documents\satnam-v0.2\database\migrations\015_bot_lineage_and_expiry.sql`, read in full individually.
9. `C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\10-october\08-plan-supabase-schema-replacement\founder-decisions-2026-10-08.md` (48 lines).
10. `C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\10-october\08-plan-supabase-schema-replacement\founder-decision-record-2026-10-08.md` (43 lines).

Repository-wide searches, read-only:

11. `git grep` across the tracking tree for `database/migrations` (37 tracked files), for `supabase/migrations` / `db push` / `supabase/config.toml`, and for `GitHub Actions` / `.github/workflows`.
12. `git log`, `git rev-list`, `git rev-parse`, `git symbolic-ref refs/remotes/origin/HEAD`, `git ls-files`, `git remote -v`.

Company OS governing context, read in full per the standing mandate:

13. `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\AGENTS.md`.
14. `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\agents\engineering\engineering-lead.md`.
15. `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\context\canonical-operating-swipe-file.md` (792 lines, read in two passes).
16. `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\context\current-priorities.md`.
17. `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\context\current-tool-stack-and-launch-plan.md` (391 lines).

## 4. What I found — verified facts

These are facts I established by reading the repository or running a read-only git command in this session. Each is stated with the evidence that proves it.

1. **The default branch is `master`, not `main`.** `git symbolic-ref refs/remotes/origin/HEAD` returns `refs/remotes/origin/master`. The Satnam CI workflow triggers on `push: branches: [master]`. The remote is `https://github.com/OV1-Kenobi/satnam-v0.2.git`. Any workflow copied from the precedent that keeps `branches: [main]` would never fire.

2. **There are fifteen migrations, not fourteen.** `git ls-files "database/migrations"` lists `001_v2_schema.sql` through `015_bot_lineage_and_expiry.sql`. The set is `001, 002, 003, 004, 005, 006, 007, 008, 009, 010, 011, 012, 013, 014, 015`. This corrects the work-package brief and matches neither `docs/DEPLOYMENT.md` (which says `001`–`014`) nor the founder decision record (which says `001`–`011`).

3. **All fifteen migrations are individually transactional.** Every file contains an explicit `BEGIN;` near the top and a matching `COMMIT;` at the end. The exact line numbers are given in section 9. This is a better result than the brief anticipated and it changes the shape of the atomicity answer: the danger is not a half-applied file, it is a half-applied *set*.

4. **There is no `supabase/` directory at any depth, and no `supabase/config.toml`.** Confirmed again this session by directory listing and by `git grep`. The previous review of the same question (`wp0a-migrations-actual-state.md:41`) reached the identical verdict.

5. **`database/migrations` is the only migration tree and it is heavily referenced.** Thirty-seven tracked files mention the path. The references are not incidental: `docs/DEPLOYMENT.md` (the operator instruction), `gitbook/developer-reference/configuration/deployment.md` (the published developer doc), `netlify/functions/_lib/nip98-replay.ts` (a shipping source comment), `tests/database/migration-008-009-readiness.test.ts`, `tests/database/migration-015.test.ts`, `tests/functions/register-identity-bot-actions.test.ts`, and roughly thirty planning records.

6. **`database/` contains nothing but the migrations directory.** No README, no apply script, no installer. The tree has exactly one purpose today.

7. **`package.json` has no migration or database script.** The scripts are `dev`, `build`, `preview`, `test`, `test:ui`, `test:coverage`, `test:integration`, `lint`, `check:invariants`, `check:deps`.

8. **The `.bak-*` sidecar files in the migrations directory are untracked and already ignored.** `.gitignore` carries `*.bak-*` and `*.bak`. `git ls-files "database/migrations"` returns the fifteen `.sql` files and nothing else, while the working tree also contains `008…`, `009…`, `010…`, `011…` and `015….sql.bak-wpg-2026-10-22` style files. This matters for the mirror step and for the drift guard, both of which must be built on the *tracked* set.

9. **`netlify.toml` builds with `npm run build` and contains no database step.** Its only Supabase reference is `https://*.supabase.co` inside the Content-Security-Policy `connect-src` allowlist, which is a browser connection rule and not a database operation. Its `[context.production.environment]` block holds non-secret feature flags only.

10. **The Satnam CI workflow validates but never migrates.** Four jobs: `security-invariants` (S1–S13), `typecheck`, `test`, `build`. No step runs `supabase`, `psql`, or any SQL. Every action in it is referenced by a mutable tag (`actions/checkout@v4`, `actions/setup-node@v4`, `actions/upload-artifact@v4`), unlike the precedent's `ci.yml`, which pins `checkout`, `setup-node`, `cache` and `gitleaks-action` to commit SHAs.

11. **`docs/DEPLOYMENT.md:79` states the current manual practice explicitly.** It says there is no automatic migration application, that CI applies no SQL, that `package.json` carries no migration script, that there is no `supabase/` migrations directory, and that migrations are applied manually by the founder one file at a time in numeric order.

12. **`HEAD` is `7601c2e793860d19189332428c49019a7270244f`, and twenty commits are unpushed.** `git rev-list --count origin/master..master` returns `20`; `origin/master` is at `1d71e5226d4e679af6406cce7b72d0018530f2c4`. The three change-groups named in the brief — `2ab71bb`, `0f65ee8`, `fb72356` — are all inside that range, but they are three of twenty. The range also contains the seven WP-A…WP-G commits of `22-plan-bot-mother-lineage-expiry-build`, which are what added migration `015`.

13. **Migration `015` still carries a `DO NOT APPLY` banner.** Line 2 reads `-- DRAFT FOR REVIEW ONLY — DO NOT APPLY — DO NOT PROMOTE WITHOUT FOUNDER GATE`. Line 32 states the file "has never been through a PostgreSQL engine". Its operator checklist item 10 makes a disposable-instance parse-and-execute check a *required pre-apply step*, and it lists two live assertions (B1) and one refusal (B2) that only an engine can prove. `015` also declares its own dependency chain: `008 → 013`, `011 → 014`, `010 → 015`, and warns that numeric order is not a valid apply order while the banners stand.

14. **Migration `008`, `009`, `010` and `011` carry an operational condition C1 in their headers.** The wording is: `008` is never applied without `013` in the same window, because `008` creates `nfc_issuer_public_read` and `nfc_cards_public_read` and `013` drops them; an apply that stops between `011` and `013` leaves card inventory, owner pubkeys and group ids readable with the anon key.

15. **The `008`–`011` gate was lifted by recorded founder decision.** `founder-decisions-2026-10-08.md` D5.2 states the gate is lifted and the migrations are to be applied as part of the greenfield set. `HEAD` (`7601c2e`) is the commit that lifted the review banners.

## 5. Conflicts between the brief and the repository

I am not silently reconciling these. Each is a decision item in section 17.

1. **Migration count.** The brief says `001`–`014`; there are `001`–`015`. Practical impact: a workflow that seeds the whole tree will also apply `015`, which is still bannered `DO NOT APPLY` and has never been parsed by an engine.

2. **The unpushed set.** The brief names three change-groups; there are twenty unpushed commits. Practical impact: "push" is not a three-commit event. The action also carries the bot-lineage work and the two new migrations.

3. **The precedent uses the transaction pooler.** Its own header comment instructs the operator to copy the Transaction pooler URI (port 6543) with a percent-encoded password. That is a defensible choice for a pooler that only needs to serve application traffic, but it is the wrong default for `db push`, which issues DDL and relies on session semantics. I recommend the Session pooler or direct connection instead and give the reasoning in section 13.

4. **The brief frames the atomicity question as "which migrations are transactional".** The repository answer is "all of them", which makes the brief's option (a) a non-control. I say so directly in section 9 rather than answering a question whose premise would produce false comfort.

## 6. Decision 1 — Directory structure

### The two options

**Option A — keep `database/migrations/` canonical, add `supabase/migrations/` as a byte-identical mirror.** The CLI consumes the mirror. The canonical tree stays where it is, where the docs, the tests and thirty-seven files already point. A deterministic drift guard fails the workflow if the two trees ever differ by one byte or by one filename.

**Option B — make `supabase/migrations/` canonical and retire or mirror `database/migrations/`.** The CLI consumes the canonical tree. Every existing reference points at a mirror, which must then be kept correct, and `docs/DEPLOYMENT.md` plus the published GitBook developer page both become wrong until they are rewritten.

### What the precedent actually does

The precedent's `supabase/config.toml` header is explicit that its CLI tree is canonical and its second tree is the mirror: "This repo uses `supabase/migrations/` as the canonical migration source for the hosted project … `sql/supabase/migrations/` is kept as a byte-identical mirror for the local embedded-postgres harness." So the precedent's *shape* is "two trees plus a drift guard", but its *direction* is the opposite of what Option A gives us. Copying the direction without the reasoning would be copying the accident rather than the decision.

### Recommendation: Option A

I recommend Option A, for four reasons, in order of weight.

1. **The canonical tree should be the one humans and tests already read.** Thirty-seven tracked files reference `database/migrations`, including the operator instruction in `docs/DEPLOYMENT.md`, the published GitBook page, three test files that read migration files as text, and a comment in a shipping Netlify function. Making the CLI tree canonical converts all thirty-seven into references to a derivative. That is a large, spread-out, silent-invalidation risk for zero functional gain.

2. **Option B makes the drift guard fail in the wrong direction.** Under Option A, a developer who edits the canonical tree and forgets to copy fails the guard with a message that says "re-copy from `database/migrations`", which is the correct instruction. Under Option B, the same developer edits the mirror by habit and the guard tells them to edit the other tree — the opposite of muscle memory built over months of the current layout.

3. **The precedent's own guard is asymmetric and one-directional, and it is the guard that rots.** Its first loop warns when a `supabase/migrations` file has no mirror rather than failing, and only the second loop fails on a missing file. The Satnam guard I specify below is symmetric and fails on any difference in either direction, which is the correct construction and is easier to write against a stable canonical tree.

4. **Preserve-before-delete.** Option B, executed literally, means either retiring a tree or moving it. Both touch a non-regenerable surface (the only copy of the schema history) and both require a preserve artifact and a founder decision that this work package has no mandate to make. Option A deletes nothing, moves nothing, renames nothing, and leaves every existing path resolving exactly as it does today.

### The exact drift-guard command

The guard must be built on `git ls-files`, not on a directory listing, so that the untracked `.bak-*` files can never enter the mirror or trip the guard. It must fail in both directions: a file in the mirror with no source, and a file in the source with no mirror, are both failures. And it must compare bytes, not lines, because two files differing only in line endings or a trailing newline would still be different to the CLI and to a future reader.

```bash
set -euo pipefail
echo "Checking database/migrations <-> supabase/migrations byte identity (tracked *.sql only)…"

mapfile -t SRC < <(git ls-files 'database/migrations/*.sql' | xargs -r -n1 basename | LC_ALL=C sort)
mapfile -t DST < <(git ls-files 'supabase/migrations/*.sql' | xargs -r -n1 basename | LC_ALL=C sort)

echo "canonical files: ${#SRC[@]}   mirror files: ${#DST[@]}"

if ! diff <(printf '%s\n' "${SRC[@]}") <(printf '%s\n' "${DST[@]}"); then
  echo "::error::Filename sets differ between database/migrations and supabase/migrations."
  echo "::error::Fix by re-copying: the mirror must contain exactly the tracked canonical *.sql set."
  exit 1
fi

errs=0
for f in "${SRC[@]}"; do
  if ! cmp -s "database/migrations/$f" "supabase/migrations/$f"; then
    echo "::error file=supabase/migrations/$f::Drift: differs from database/migrations/$f — keep the mirror byte-identical."
    errs=$((errs+1))
  fi
done

if [ "$errs" -gt 0 ]; then
  echo "Drift detected in $errs file(s). Re-copy from database/migrations to supabase/migrations."
  exit 1
fi
echo "Mirror check passed: ${#SRC[@]} files byte-identical."
```

`cmp -s` is the exact byte-comparison command and returns non-zero on the first differing byte. `git ls-files` is what makes the guard structurally immune to the `.bak-*` files. The count echo is there so a vacuous pass — zero files on both sides, which is the Windows vacuity failure mode this repository has already been burned by — is visible in the log rather than silently green.

### The exact mirror command (for the implementer and for a future human)

```bash
mkdir -p supabase/migrations
git ls-files -z 'database/migrations/*.sql' | while IFS= read -r -d '' f; do
  cp "$f" "supabase/migrations/$(basename "$f")"
done
```

PowerShell equivalent for a local Windows session:

```powershell
New-Item -ItemType Directory -Path .\supabase\migrations -Force | Out-Null
git ls-files -z 'database/migrations/*.sql' | ForEach-Object {
  Copy-Item -LiteralPath $_ -Destination (Join-Path .\supabase\migrations (Split-Path $_ -Leaf)) -Force
}
```

No sync script is proposed. A script is a third artifact that can itself drift from the guard, and the copy is a one-liner. If sync errors recur, a script becomes worth having; that is an "evaluate later" item, not a "do now" item.

## 7. Decision 2 — The workflow, specified exactly

Target file: `C:\Users\ov1kn\Documents\satnam-v0.2\.github\workflows\supabase-migrate.yml`. Not created by this package.

### Trigger and filters

```yaml
on:
  push:
    branches: [master]
    paths:
      - "supabase/migrations/**"
      - "supabase/config.toml"
      - "database/migrations/**"
      - ".github/workflows/supabase-migrate.yml"
  workflow_dispatch:
```

Two deliberate differences from a literal copy of the precedent, each justified.

The branch is `master`, because that is the default branch here (verified fact 1). The precedent's `main` would make the workflow dead code.

`database/migrations/**` is in the path list because under Option A that is the canonical tree, and a canonical-tree edit that does not also touch the mirror is precisely the event that must fail loudly. Without that path entry, the very drift the guard exists to catch would not trigger the guard. `supabase/migrations/**` stays in the list because a mirror-only edit is also allowed to fire, and firing means the guard runs and fails. This is deliberate: both edit paths converge on "the guard runs".

`supabase/seed.sql` is omitted. There is no seed file and this package deliberately defines none; seeding a greenfield project with data is a separate decision with separate data-protection consequences.

The paths list is not a security boundary and must not be described as one. `workflow_dispatch` deliberately bypasses path filters, which is why the branch guard below is on the job, not on the trigger.

### The complete job

```yaml
name: Supabase — migrate on master

# Applies supabase/migrations/ (001 → 015, lexicographic) to the hosted project
# whenever the canonical tree lands on master. Supabase tracks applied files in
# supabase_migrations, so a re-push only runs files it has not seen.
#
# Required GitHub secret (Settings → Secrets and variables → Actions):
#   DATABASE_URL — the Session pooler URI (port 5432) for the NEW greenfield
#                  project, with a strict percent-encoded password.
# No PAT and no `supabase link` are needed: --db-url pushes straight to Postgres.
#
# The FIRST push against an empty project seeds the whole committed set. Every
# push after that applies only the new files.

concurrency:
  group: supabase-migrate-${{ github.ref }}
  cancel-in-progress: false

jobs:
  migrate:
    name: db push (in order)
    runs-on: ubuntu-latest
    # Never run on forks or PRs; only on a push to the canonical branch.
    if: github.ref == 'refs/heads/master'
    permissions:
      contents: read
    steps:
      - uses: actions/checkout@<SHA-PINNED> # resolved at implementation, see §8
        with:
          fetch-depth: 0

      - name: Guard — database/migrations drift vs supabase/migrations
        run: |
          <the drift-guard script from §6, verbatim>

      - name: Check Supabase secret present
        id: secrets
        run: |
          if [ -z "${{ secrets.DATABASE_URL }}" ]; then
            echo "present=false" >> "$GITHUB_OUTPUT"
            echo "::notice::Skipping db push — set GitHub secret: DATABASE_URL. Migrations stay local-only until then. Nothing will break."
          else
            echo "present=true" >> "$GITHUB_OUTPUT"
          fi

      - uses: supabase/setup-cli@<SHA-PINNED> # see §8
        if: steps.secrets.outputs.present == 'true'
        with:
          version: <FIXED-SEMVER>               # see §8

      - name: Validate DATABASE_URL format
        if: steps.secrets.outputs.present == 'true'
        env:
          DATABASE_URL: ${{ secrets.DATABASE_URL }}
        run: |
          set -euo pipefail
          echo "Checking DATABASE_URL can be parsed (no spaces, percent-encoded)…"
          if [[ "$DATABASE_URL" != postgresql://* ]]; then
            echo "::error::DATABASE_URL must start with postgresql:// — got '${DATABASE_URL:0:20}…'"
            exit 1
          fi
          if [[ "$DATABASE_URL" == *" "* ]]; then
            echo "::error::DATABASE_URL contains a space — the DB password has a space or unencoded special chars. Percent-encode the password segment only (space→%20 !→%21 *→%2A)."
            exit 1
          fi
          node -e "try{new URL(process.env.DATABASE_URL); console.log('URL parse OK')}catch(e){console.error('URL parse failed:', e.message); process.exit(1)}"
          echo "DATABASE_URL format OK"

      - name: Pre-flight — refuse to push onto a non-empty or already-tracked project
        if: steps.secrets.outputs.present == 'true'
        env:
          DATABASE_URL: ${{ secrets.DATABASE_URL }}
        run: |
          <the pre-flight check from §9.4>

      - name: Push migrations via direct DB URL (no org Admin needed)
        if: steps.secrets.outputs.present == 'true'
        env:
          DATABASE_URL: ${{ secrets.DATABASE_URL }}
        run: |
          set -euo pipefail
          echo "Pushing migrations direct to Postgres via DATABASE_URL (lex order, skipping already-applied)…"
          supabase db push --db-url "$DATABASE_URL" --yes
          echo "Migrations pushed. History is in supabase_migrations."

      - name: Post-apply assertions
        if: steps.secrets.outputs.present == 'true'
        env:
          DATABASE_URL: ${{ secrets.DATABASE_URL }}
        run: |
          <the post-apply checks from §9.6>

      - name: Skipped — secrets not configured
        if: steps.secrets.outputs.present != 'true'
        run: |
          echo "No DATABASE_URL secret configured — db push skipped (intentional until you add it)."
          echo "To enable: Supabase dashboard → Project Settings → Database → Connection string (Session pooler, 5432) → copy. Then GitHub → Settings → Secrets and variables → Actions → New repository secret: DATABASE_URL."
```

### Step order, and where it differs from the precedent

The precedent's order is: checkout, drift guard, secrets-present check, setup-cli, URL validation, push, skipped-notice. That order is correct and I keep it, for a reason worth writing down: the secrets check must come *after* the drift guard so a drift failure is reported even when no secret is configured, and it must come *before* `setup-cli` so a repository that has not been wired yet does not pay for a CLI download on every doc-adjacent push. The URL validation sits after `setup-cli` because it is cheap and idempotent, and before the push because a malformed URL that reaches `db push` produces a driver-level error that is harder to act on than a named one.

Three steps are additions, and each is justified rather than decorative.

`permissions: contents: read` is added at job level. The precedent inherits whatever the repository default `GITHUB_TOKEN` permissions happen to be. The job needs to read the repository and nothing else — it never comments, never opens a PR, never uploads an artifact. Stating the minimum turns a repository-wide default into a per-workflow fact.

The **pre-flight** step is added because the precedent has no equivalent and Satnam's set has a hazard the precedent's set does not: the `008`→`013` pairing. Section 9 specifies it.

The **post-apply assertions** step is added for the same reason at the other end. If the run stops between `008` and `013`, the pre-flight cannot help — it already ran. A post-apply check that reads the actual policy state turns a silent exposure into a red workflow. This is the single most valuable line of defence in the whole design and it costs one short read-only query.

## 8. Decision 3 — Supply-chain hardening with pinned actions

### The finding

The precedent pins `actions/checkout` to a commit SHA (`11d5960a326750d5838078e36cf38b85af677262`) and annotates it `# v4`. It then uses `supabase/setup-cli@v1` — a mutable major-version tag — with `version: latest`. The combination is internally inconsistent: the repository has decided that a mutable reference is not trustworthy for GitHub's own action, and then grants a third-party action both a mutable tag *and* a floating tool version.

The Satnam repository is worse than the precedent on this axis today, not better. Its `ci.yml` pins nothing: `actions/checkout@v4`, `actions/setup-node@v4`, `actions/upload-artifact@v4`. The new workflow should not inherit that.

### Recommendation

1. Pin every `uses:` in the new workflow to a full 40-character commit SHA, with a trailing comment naming the human version it corresponds to. This is the practice the precedent's `ci.yml` already follows.

2. Pin `supabase/setup-cli` to a commit SHA as well — not merely down to `v1`.

3. Replace `version: latest` with a fixed three-part semantic version, for example `version: X.Y.Z`, chosen once and bumped deliberately. The reason is not aesthetic. `latest` means the tool that applies irreversible DDL to a production database changes silently between two pushes to the same branch. A migration runner is exactly the kind of dependency where "the version moved and nobody noticed" is an incident, not an upgrade.

4. Do not pin `node-version` in this workflow. There is no Node build step; the only Node use is the inline URL-parse check, and the runner image provides Node. Adding `setup-node` here would be a cache-miss cost for nothing.

### What must be verified before the SHAs and the version go in

I will not invent a SHA or a version number. An invented pin is worse than no pin, because it looks resolved. The implementer must resolve and record all four of the following, and the resolution must be recorded in the commit message or the plan addendum:

1. **That each SHA actually corresponds to the tag claimed in its comment.** Verify with `git ls-remote --tags https://github.com/<owner>/<repo>` and match the forty characters exactly. A SHA that does not match its comment is a supply-chain defect that a reader cannot see.

2. **That the pinned `supabase/setup-cli` SHA predates or equals the fixed CLI version it installs, and that the fixed version exists.** Verify against the action's release notes and the CLI's published release list.

3. **That the fixed CLI version can do the three things this design depends on.** (a) `db push --db-url "<uri>"` without a prior `link` and without a PAT; (b) a migrations directory whose filenames start with a three-digit prefix (`001_…`), sorted correctly; (c) a `supabase/config.toml` that has no real `project_id`, or has one the CLI does not insist on for `--db-url`. Item (b) is the one most likely to surprise: `supabase migration new` writes fourteen-digit timestamps, and while the CLI is documented to accept a numeric version prefix of any length, "documented" is not "observed here". Prove it with `supabase db push --dry-run` against a disposable instance before enabling the workflow.

4. **That the fixed CLI version is compatible with the new project's Postgres major version.** The founder reads the major version from the new project's dashboard when it is created; the plan's `[db] major_version` field and the CLI's expectations must agree with it. This is RV-3 in section 21.

## 9. Decision 4 — Failure atomicity (the highest-risk item)

### 9.1 The field-by-field finding

I read all fifteen files. Every one of them is wrapped in a single explicit transaction. The opening and closing statements, by file:

`001_v2_schema.sql` — `BEGIN;` at line 18, `COMMIT;` at line 267. Transactional.

`002_groups_agents_whitelist.sql` — `BEGIN;` at line 16, `COMMIT;` at line 209. Transactional.

`003_separate_group_agent_nip05.sql` — `BEGIN;` at line 16, `COMMIT;` at line 104. Transactional.

`004_unified_subdomain_categorizer.sql` — `BEGIN;` at line 15, `COMMIT;` at line 93. Transactional.

`005_nip98_seen_events.sql` — `BEGIN;` at line 29, `COMMIT;` at line 49. Transactional.

`006_group_member_consent.sql` — `BEGIN;` at line 30, `COMMIT;` at line 47. Transactional.

`007_shared_rate_limiting.sql` — `BEGIN;` at line 27, `COMMIT;` at line 82. Transactional.

`008_nfc_issuer_and_counters.sql` — `BEGIN;` at line 46, `COMMIT;` at line 221. Transactional.

`009_frost_mfa_bindings.sql` — `BEGIN;` at line 36, `COMMIT;` at line 150. Transactional.

`010_bot_identity_and_delegation.sql` — `BEGIN;` at line 118, `COMMIT;` at line 498. Transactional.

`011_bot_audit_log.sql` — `BEGIN;` at line 79, `COMMIT;` at line 205. Transactional.

`012_issuer_registry_reconciliation.sql` — `BEGIN;` at line 45, `COMMIT;` at line 91. Transactional.

`013_read_posture_service_only.sql` — `BEGIN;` at line 36, `COMMIT;` at line 59. Transactional.

`014_sign_event_audit_append_only.sql` — `BEGIN;` at line 41, `COMMIT;` at line 77. Transactional.

`015_bot_lineage_and_expiry.sql` — `BEGIN;` at line 195, `COMMIT;` at line 714. Transactional.

Fifteen for fifteen. There is no non-transactional migration in the committed set.

### 9.2 Why that finding does not make the set safe — three hazards

**H1, the pairing hazard, is the one that matters.** `008` creates two public-read policies and `013` drops them. Their own headers say this in operational terms: an apply that stops between `011` and `013` leaves `nfc_issuer` and `nfc_cards` readable with the anon key, which exposes card inventory, owner pubkeys and group ids. A per-file transaction cannot protect against this, because the boundary being crossed is between files. A run that dies inside `009`, `010`, `011` or `012` — for any reason: a network blip, a lock timeout, a runner eviction, a constraint that fails on a value nobody anticipated — commits everything before it and leaves the database in a state that is both partially built and *less private* than either end state.

**H2, the non-idempotency hazard.** Files `002`, `003`, `004`, `008`, `009`, `010` and `011` contain unguarded `ADD CONSTRAINT`, `CREATE POLICY`, `CREATE TRIGGER`, `ALTER TABLE … ADD COLUMN` and, in `004`'s case, `DROP TABLE … CASCADE`. `012`, `013`, `014` and most of `008`/`009` are guarded with `IF EXISTS` / `IF NOT EXISTS`, which is why the set looks inconsistent when skimmed. The practical consequence: `db push` will not re-run a file it has a history row for, so the steady state is safe — but any repair that re-executes a file manually collides with the objects that file already created, and a file that fails partway has no history row, so the next scheduled run re-attempts it from the top and hits its own leftovers. Repair is therefore not "run it again"; it is diagnosis first.

**H3, the CLI-wrapping unknown, decides whether H2's intra-file atomicity actually holds.** Each file carries its own `BEGIN`/`COMMIT`. If the CLI also wraps each file in a transaction of its own, then the file's `BEGIN` is a no-op nested start and, critically, the file's `COMMIT` can end the CLI's transaction early — at which point the remainder of the file runs outside any transaction and the file is *not* atomic at all, despite looking atomic. If the CLI does not wrap, the file's own transaction governs and the file is atomic. I do not know which is true for the pinned version, and I will not guess: it is RV-2, and it has a named proving step (run a deliberately failing copy against a disposable instance and observe whether the objects created before the failure survived). This unknown must be closed before the workflow is enabled, because the answer changes the recovery procedure.

### 9.3 The recommendation, answering the brief's (a) / (b) / (c) directly

**I reject (a) as a control.** "Require every migration to be transactional" is already satisfied — fifteen for fifteen — so adopting it would change nothing while reading as though a risk had been addressed. Worse, it addresses the wrong boundary: the exposure is between files, and file-level transactions are structurally incapable of closing it. Adopting (a) and calling the matter handled is exactly the kind of false comfort this plan exists to avoid.

**I recommend (c) first and (b) as the containment for what (c) cannot reach, and I recommend the single-transaction bootstrap as a separate founder decision that removes the residual entirely.** Concretely:

1. **Pre-flight check (c), mandatory, before `db push`.** It cannot prevent an inter-file stop, but it removes an entire class of failure that would otherwise be indistinguishable from a real one: pushing `001` onto a project that already has objects, or onto a project whose `supabase_migrations` history does not match the local set. Without it, the first symptom of a wrong target is a `relation already exists` error from `001`, which reads like a migration bug and is actually a targeting bug.

2. **Documented recovery (b), written before the workflow is enabled, not after the first failure.** The recovery must be specific to H1 and must be rehearsed. The two-line version is: if the run fails with `013` unapplied, run `013` immediately — it is idempotent (`DROP POLICY IF EXISTS` plus idempotent `REVOKE`) and its whole job is to close the window — then diagnose the failure before re-running anything. Section 9.5 gives the full procedure.

3. **Single-transaction bootstrap for the first apply, as founder decision D-1.** Because the first apply is the one where H1 is live and the database is empty, applying `001`–`014` in a *single* transaction (`psql --single-transaction`) makes the first apply all-or-nothing: either the project has the full set or it has nothing, and the `008`→`013` window cannot exist. The cost is that the CLI's history table must then be populated so future `db push` runs see the set as applied, and that must be exactly right. Because the founder's stated intent is that the workflow seeds the database, I present this as a decision rather than substituting it silently — but I recommend it, and if the founder declines it, the pre-flight and the post-apply assertion become correspondingly more important.

### 9.4 The pre-flight check, specified

Read-only. It must pass in exactly two cases and fail in every other case.

```bash
set -euo pipefail
PSQL_URI="$DATABASE_URL"

echo "Pre-flight: inspecting target project (read-only)…"

# 1. Can we connect at all?
psql "$PSQL_URI" -v ON_ERROR_STOP=1 -tAc "select 1" >/dev/null

# 2. Does the tracking table exist, and if so, what does it say?
HISTORY_EXISTS=$(psql "$PSQL_URI" -v ON_ERROR_STOP=1 -tAc \
  "select to_regclass('supabase_migrations.schema_migrations') is not null")

if [ "$HISTORY_EXISTS" = "f" ]; then
  # Case A: never migrated. The public schema must hold nothing but Supabase's own objects.
  OBJECTS=$(psql "$PSQL_URI" -v ON_ERROR_STOP=1 -tAc \
    "select count(*) from information_schema.tables
      where table_schema = 'public'
        and table_name not in ('spatial_ref_sys')")
  echo "public tables present: $OBJECTS"
  if [ "$OBJECTS" -ne 0 ]; then
    echo "::error::Target project is NOT empty ($OBJECTS table(s) in public) and has no migration history."
    echo "::error::Refusing to push 001 onto a schema that already exists. Confirm the target project, or clean it by founder decision."
    exit 1
  fi
  echo "Pre-flight OK: empty project, no migration history. This run will seed the full set."
else
  # Case B: already migrated. Local must not be BEHIND remote, and must not contain
  # versions the remote has not seen that are numerically older than the newest applied.
  APPLIED=$(psql "$PSQL_URI" -v ON_ERROR_STOP=1 -tAc \
    "select version from supabase_migrations.schema_migrations order by version")
  echo "applied versions on target:"; printf '%s\n' "$APPLIED"
  NEWEST=$(printf '%s\n' "$APPLIED" | tail -n1)
  echo "newest applied: $NEWEST"
  # A gap check is deliberately left to `db push`, which refuses on history mismatch.
fi
echo "Pre-flight complete."
```

Two design notes. The `supabase_migrations.schema_migrations` table name and its `version` column are the CLI's own; the exact schema must be confirmed for the pinned CLI version before this is written into a workflow (RV-4), because a wrong table name makes the whole check vacuous by returning `f` and taking Case A every time — which would then *refuse* a legitimate incremental push. The `spatial_ref_sys` exclusion exists because a project with the PostGIS extension carries it in `public` and would otherwise look non-empty.

### 9.5 The recovery procedure, written now

If the workflow fails, the database is in one of three states. The operator determines which before doing anything, and writes down what they found.

**State 1 — nothing applied.** No `supabase_migrations` table, no satnam tables. Recovery is: fix the cause, re-run the workflow by `workflow_dispatch`. Nothing to repair.

**State 2 — applied up to and including `012`, `013` not applied.** This is the H1 window and it is the only urgent case. Recovery: run `013` alone against the project immediately, by hand, under founder authorization. `013` is idempotent by construction (`DROP POLICY IF EXISTS` for all eight policies, then `REVOKE`, which is repeatable), so running it early is harmless and running it twice is harmless. Confirm afterwards that `nfc_issuer_public_read` and `nfc_cards_public_read` are gone from `pg_policies`. Then diagnose the failure. Do not re-run the workflow until the cause is known.

**State 3 — applied past `013` but the set is incomplete.** The privacy window is closed; the database is merely incomplete. Recovery: diagnose the failing file, then either fix and re-run (the failing file has no history row, so `db push` will re-attempt it — and if H3 resolved as "the CLI does not wrap", the file's own transaction rolled back and a re-run is clean) or, if the file partially applied, repair the specific objects before re-running.

In every state, the rule is the same: read the actual database state before writing to it. The instruction "just re-run it" is wrong here for the reason given in H2.

### 9.6 The post-apply assertions, specified

Read-only, and deliberately few. Each one corresponds to a hazard named above rather than to a general wish for confidence.

```bash
set -euo pipefail

echo "Post-apply assertions…"

# A. The migration count on the target equals the number of local files.
LOCAL_COUNT=$(git ls-files 'supabase/migrations/*.sql' | wc -l | tr -d ' ')
REMOTE_COUNT=$(psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -tAc \
  "select count(*) from supabase_migrations.schema_migrations")
echo "local files: $LOCAL_COUNT   recorded migrations: $REMOTE_COUNT"
[ "$LOCAL_COUNT" = "$REMOTE_COUNT" ] || {
  echo "::error::Recorded migration count ($REMOTE_COUNT) does not match local files ($LOCAL_COUNT) — the run did not complete."
  exit 1
}

# B. The 008->013 pairing held: no public-read policy on nfc_issuer / nfc_cards.
LEAKED=$(psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -tAc \
  "select count(*) from pg_policies
    where schemaname='public' and tablename in ('nfc_issuer','nfc_cards')
      and policyname in ('nfc_issuer_public_read','nfc_cards_public_read')")
echo "residual public-read policies on nfc tables: $LEAKED"
[ "$LEAKED" = "0" ] || {
  echo "::error::013 did not close the 008 public-read window — card inventory is anon-readable. Run 013 now."
  exit 1
}

# C. The append-only guards exist (014 and 015).
GUARDS=$(psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -tAc \
  "select count(*) from pg_trigger
    where tgname in ('sea_append_only','sea_no_truncate','se_append_only','se_no_truncate')
      and not tgisinternal")
echo "append-only triggers present: $GUARDS"

echo "Post-apply assertions passed."
```

Check C is an echo rather than a hard failure on purpose: when `015` is excluded from the set (decision D-2), two of the four triggers do not exist, and the count is legitimately `2`. Making it a hard `4` would bake a decision into a check. The count is printed so the operator sees which world they are in, and the check that actually blocks is A and B.

`psql` is present on `ubuntu-latest` runner images. That is a claim to re-confirm at implementation, not a fact established here (RV-5). If it is absent, `apt-get install -y postgresql-client` is the fallback and adds about ten seconds.

### 9.7 What this plan does not claim

It does not claim the set will apply cleanly. `015`'s own header says the file has never been through a PostgreSQL engine and lists three behaviours (B1 positive, B1 negative, B2 refusal) that only an engine can prove. `docs/DEPLOYMENT.md` records that the whole set was applied by hand, one file at a time — which means the *order* has been exercised, but not the single-pass behaviour, and not through the CLI. A rehearsal against a disposable instance, applying the set in order and recording the engine version and every observed SQLSTATE, is a precondition of enabling the workflow. That rehearsal is the founder's or an authorized operator's step; it involves a database, so this package cannot perform it.

## 10. Decision 5 — Secret least privilege

### What the precedent does

The precedent stores a single repository secret, `DATABASE_URL`, holding the Transaction-pooler URI complete with the database password, and its header comment tells the operator to build it from the Supabase dashboard connection-string panel. The role inside that URI is `postgres` — the project's owning role.

### Assessment

The credential is not "a database user"; it is the project's owner. A leak of it is not a scoped compromise, it is full control of every table, every policy, and every grant — including the ability to read the service-only tables that migration `013` went to some trouble to close, and the ability to drop the append-only triggers that migrations `014` and `015` install. It is also, by construction, a long-lived credential sitting in a place that every workflow in the repository can read if it is misconfigured.

At the same time, the honest counter-argument matters: a dedicated migration role is *not* free. These migrations create tables, own them, enable row-level security, drop policies, revoke from `anon` and `authenticated`, and grant execute to `service_role`. A non-owner role cannot `ALTER TABLE … ENABLE ROW LEVEL SECURITY` on a table it does not own, and cannot `DROP POLICY` on one either. So a migration role must be the role that *creates* the objects — which means it has to be in place from the very first apply. Greenfield is the only moment this is cheap, and it is right now.

### Recommendation

**Recommend a dedicated migration role, created once by the founder, used from the first apply — and record plainly that this is a founder-provisioned secret that no agent touches.**

The shape, stated as a specification rather than as SQL to be run by an agent:

1. The founder creates a login role in the new project, for example `satnam_migrator`, with a generated password. This is done in the Supabase SQL editor, by the founder, once.

2. The role owns the objects the migrations create. That happens automatically if the migrations run as that role from the first file, because `CREATE TABLE` makes the creating role the owner.

3. The role needs `CREATE` on schema `public`, and the ability to create extensions if any migration requires one. It does not need superuser, it does not need `BYPASSRLS`, and it must not be a member of `service_role` or `anon`.

4. The connection string stored as the GitHub secret uses that role. On Supabase's pooler the username carries the project ref in the form `role.projectref`; the exact form for a custom role must be confirmed against the pooler documentation for the project's region (RV-6).

5. If any step of the role setup proves impractical — for example the pooler refuses a non-`postgres` user in session mode — the fallback is the precedent's approach: the `postgres` role's connection string, with the risk stated and accepted in writing by the founder. That fallback is decision D-3.

Two things this plan states flatly and will not soften. The secret is provisioned by the founder and exists only in GitHub's secret store and the founder's own password manager; no agent reads it, writes it, prints it, or asks for it. And `--db-url` means no `SUPABASE_ACCESS_TOKEN` and no PAT is needed at all, which removes an entire second credential from the design — a real least-privilege gain over any design that would `supabase link`.

### A note on which URI to copy

I recommend the **Session pooler (port 5432)**, not the Transaction pooler (port 6543) the precedent names. The reasoning, stated as reasoning because part of it is unverified: `db push` issues DDL and may use session-level features including advisory locks to serialise concurrent runs. PgBouncer in transaction mode does not support session state, and an advisory lock taken in transaction mode is released at the end of the transaction that took it, which is not what a migration guard wants. The Session pooler preserves session semantics and is the drop-in replacement for Supabase's direct connection, which is now IPv6-only by default and may not be reachable from a GitHub runner. This is RV-7 and it is closed the same way as the others: by a rehearsal, observed, not assumed.

## 11. Decision 6 — `supabase/config.toml`

### What the file is for, under `db push --db-url`

`supabase db push` reads the project's `supabase/config.toml` for its working context — the migrations directory, the seed settings, and the database settings such as `major_version`. With `--db-url` supplied, the CLI is told where to connect directly, which is precisely why the precedent can avoid `supabase link` and a personal access token.

### Is `project_id` required?

**This is genuinely unknown and I will not assert either way.** The precedent's file has `project_id = "livingry-ops"` — a human name, not a twenty-character project ref — which is not the form the CLI writes when you `supabase link`. That suggests either that the field is tolerated as free text, or that the value is not consulted on the `--db-url` path at all. Both are plausible and neither is evidence.

What I can say with confidence is what the field is *for*: it is written by `supabase link` and it identifies which remote project the local directory is attached to. A `db push --db-url` run does not consult a link, so the field is very unlikely to be load-bearing — but "very unlikely" is not a plan.

**Recommendation: a placeholder plus a founder-fill step, and prove the requirement in the rehearsal.** Commit the file with the field present and obviously unfilled:

```toml
# Supabase CLI config — satnam v0.2.
# The CLI consumes supabase/migrations/ (a byte-identical mirror of
# database/migrations/, enforced by the drift guard in
# .github/workflows/supabase-migrate.yml). database/migrations/ is canonical.
#
# project_id is filled by the FOUNDER after the new greenfield project exists
# (Dashboard → Project Settings → General → Reference ID). It is a placeholder
# until then. --db-url is what carries the connection for `db push`; no
# `supabase link` and no personal access token are used by this repo.
project_id = "[REQUIRES FOUNDER INPUT: new project ref]"

[db]
# Must match the new project's Postgres major version (Dashboard → Settings → Infrastructure).
major_version = [REQUIRES FOUNDER INPUT]

[db.seed]
# Deliberately disabled: this repo ships schema only, no seed data.
enabled = false
```

Two things to note. `project_id` is left as an obvious unreplaced token rather than a plausible-looking fake, so a reviewer who sees it in a diff cannot mistake it for a real ref — that is the same discipline the migrations themselves use for `[REQUIRES VERIFICATION]`. And `[db.seed] enabled = false` is stated explicitly rather than left to the default, because a greenfield first push is exactly the moment a seed file would be most tempting and least examined.

If the rehearsal shows the CLI refuses to run with an unparseable `project_id`, the fix is to record the real ref at creation time, which the founder does anyway. If the rehearsal shows the field is ignored, it can be dropped in a follow-up. Either way the rehearsal decides it, not this plan.

## 12. Decision 7 — Netlify: code versus founder-manual

### Why migrations must not run in the Netlify build

This is worth stating fully, because "just add it to the build command" is the obvious wrong answer and the reasoning is not obvious from reading `netlify.toml`.

1. **The Netlify build runs on every deploy, not every merge.** A repository connected to Netlify builds on the production branch *and* on deploy previews for pull requests *and* on branch deploys. Under the default settings, opening a pull request against `master` produces a deploy preview that runs `npm run build`. If the build command carried a migration step, reviewing a pull request would mutate the production database. That inverts the entire point of review.

2. **Builds run concurrently.** Two open pull requests, or a push during a preview build, produce two builds that would each try to apply DDL. The CLI's own history table is a guard against double application, but it is a guard against *sequential* double application; concurrent DDL against the same objects produces lock contention and deadlock retries, and the losing build fails for a reason that has nothing to do with the code it was testing.

3. **It widens the secret surface twice.** The database password would have to exist in Netlify's build environment as well as GitHub's. Netlify build environments are readable by any build script in the repository and are inherited by deploy previews built from forks or untrusted branches, depending on configuration. One credential in one place is a design; the same credential in two places is a decision to double the exposure for no benefit.

4. **A failed migration would block every deploy.** Netlify fails a deploy when the build command exits non-zero. Coupling "the schema did not apply" to "the site cannot be published" means a migration problem becomes a site outage, when the correct behaviour is that they are independent concerns with independent failure handling.

5. **`netlify.toml` sets `publish = "dist"` and `functions = "netlify/functions"`; the build is `tsc && vite build`.** There is no build step that knows anything about Postgres, and adding one would put a database client into a front-end build image for a single command.

The correct separation is the one the precedent already uses: Netlify builds the site, GitHub Actions migrates the database, and neither knows about the other.

### CODE changes — what an agent can do

1. Create `C:\Users\ov1kn\Documents\satnam-v0.2\supabase\migrations\` as the byte-identical mirror of the tracked `database/migrations/*.sql` set.

2. Create `C:\Users\ov1kn\Documents\satnam-v0.2\supabase\config.toml` with the placeholder content in section 11.

3. Create `C:\Users\ov1kn\Documents\satnam-v0.2\.github\workflows\supabase-migrate.yml` per section 7, with the pins from section 8 resolved and recorded.

4. Update `C:\Users\ov1kn\Documents\satnam-v0.2\docs\DEPLOYMENT.md` so the sentence at line 79 no longer says there is no automatic migration application, and so the schema set is described as `001`–`015` rather than `001`–`014`, subject to decision D-2. This is a documentation change to a shipping operator document; it belongs in the same change-group because leaving it stale is how the next reader concludes the automation does not exist.

5. Update `C:\Users\ov1kn\Documents\satnam-v0.2\gitbook\developer-reference\configuration\deployment.md` for the same reason, if it repeats the manual-only claim. (It is listed among the files that mention GitHub Actions and `database/migrations`; whether it repeats the claim must be read before editing.)

6. **No change to `netlify.toml`.** The feature flags in `[context.production.environment]` are unrelated to this work, and the Supabase URL and anon key are not added there — they go in the Netlify UI as environment variables, per the next block.

### FOUNDER-MANUAL steps — what an agent cannot do

These are stated plainly because they are the parts of the founder's request that no agent can carry out, and pretending otherwise would produce a plan that cannot complete.

1. **Deleting the old testing-only Supabase project and creating the new empty one** (decision D2 of the 2026-10-08 record). This is a destructive action on a non-regenerable surface and it is the founder's alone. An agent can describe the sequence; it cannot click it, and should not.

2. **Creating the GitHub Actions secret `DATABASE_URL`.** Repository Settings → Secrets and variables → Actions → New repository secret. The value never passes through an agent.

3. **Creating the Netlify site, linking it to the repository, and choosing the production branch.** Site creation, repository connection, and the deploy-branch configuration all happen in the Netlify UI under the founder's account.

4. **Setting the Netlify environment variables to point at the new project** (security condition C13). Specifically the Supabase URL and the anon key the client uses, and the service-role key the functions use, all re-issued by the *new* project. The old values point at a project that will no longer exist; a deploy that keeps them will build successfully and fail at runtime on every function that touches the database. This is the single most likely way to have a green deploy and a broken site, which is why it is called out as its own step rather than folded into "wire Netlify".

5. **Reading the new project's reference ID and Postgres major version** so the `project_id` placeholder and `[db] major_version` can be filled. These are visible in the dashboard and nowhere else.

6. **Deciding whether to take a final `pg_dump` of the old project before deleting it** (security condition C18), or recording a written decline.

## 13. Decision 8 — The end-to-end sequence to a seeded greenfield database

The sequence below is ordered so that no step depends on a value that a later step produces. Steps marked AGENT are executable by the implementation role under the change plan; steps marked FOUNDER cannot be.

1. **AGENT — resolve the pins.** Resolve the two commit SHAs and the fixed CLI version per section 8, and record each with the evidence that proves the SHA matches its tag. This comes first because it is the only step whose output the workflow file cannot be written without.

2. **AGENT — create the mirror.** Copy the fifteen tracked `*.sql` files from `database/migrations/` to `supabase/migrations/` using the tracked-set command in section 6. Verify with the drift-guard command, which must print `15` on both sides and exit zero.

3. **AGENT — create `supabase/config.toml`** with the placeholders in section 11.

4. **AGENT — create the workflow** per section 7, with the resolved pins, the pre-flight, and the post-apply assertions.

5. **AGENT — update `docs/DEPLOYMENT.md`** and the GitBook deployment page so they describe the new behaviour and the correct migration range.

6. **GATE — Security plan review of this plan** (mandatory, section 19). No implementation merge before the verdict is recorded.

7. **GATE — QA of the change-group**: the drift guard fails when a byte is changed in the mirror and passes when it is restored; the workflow YAML parses; `actionlint` or equivalent reports no errors; the pre-flight and post-apply SQL parse against a disposable instance. These are local, no-database checks and are QA-executable.

8. **FOUNDER — decide `015`** (decision D-2). If `015` is to be excluded from the automated set, the exclusion mechanism must be part of the workflow as written in step 4, because a path-filter or a `--include-all` flag is not the right tool; the honest mechanism is to not have `015` in the mirror until its banner is lifted, and to let the drift guard carry an explicit, named allowance. This is the one place where the drift guard needs a documented exception, and it must be written as code with a comment naming the decision, not as a silence.

9. **FOUNDER — take the final `pg_dump` of the old project (or record a written decline)** per C18.

10. **FOUNDER — delete the old Supabase project and create the new empty one.** Record the new reference ID and the Postgres major version.

11. **FOUNDER — fill `supabase/config.toml`**: replace the `project_id` placeholder with the new ref, and `[db] major_version` with the observed version. This is a one-line diff on each and must be committed to `master` before the first push that is meant to seed, because the CLI reads this file.

12. **FOUNDER — provision the migration credential** per decision D-3, and store its connection URI as the GitHub Actions secret `DATABASE_URL`.

13. **FOUNDER — rehearsal.** Apply the set against a disposable instance (a Supabase branch, a local container, or another throwaway project — never the live new project) in the declared order, and record: the engine version, whether the CLI accepted the three-digit version prefixes, whether each file committed, whether the CLI wrapped each file in its own transaction, and the observed SQLSTATEs for `015`'s B1/B2 assertions if `015` is in the set. This closes RV-1 through RV-5 and decides RV-7. **The workflow must not be enabled before this step is recorded**, because the recovery procedure in section 9.5 depends on its answers.

14. **FOUNDER — push the twenty unpushed commits to `master`.** This is the first push that carries the workflow. Note the ordering requirement: the workflow is enabled by its own presence on `master`, so the push that first introduces it may or may not trigger a run, depending on whether the path filter matches the push's file set — it will match, because the push includes `.github/workflows/supabase-migrate.yml`. Therefore step 13 must be complete and the secret must already be set, or the first run will take the graceful-skip path (which is safe, but means the founder's intent is achieved on the *next* migration push, not this one).

15. **AGENT OR FOUNDER — observe the first run.** The expected outcome is a single run of `db push` that applies fifteen files in lexicographic order, prints each as it goes, writes fifteen rows to `supabase_migrations.schema_migrations`, and then passes the post-apply assertions.

16. **Verification after the first run** — the specific checks are listed in section 14.

17. **FOUNDER — Netlify**: create the site, link the repository, set the production branch, and set the environment variables against the new project (C13). Then trigger a deploy and confirm the site's functions reach the new database.

## 14. Acceptance criteria

Each criterion is stated so that a named check proves it and so that it can fail.

1. **The mirror is complete and byte-identical.** `git ls-files 'database/migrations/*.sql' | wc -l` and `git ls-files 'supabase/migrations/*.sql' | wc -l` both print the same number, and the drift guard from section 6 exits zero. Falsifiable by changing one byte in `supabase/migrations/001_v2_schema.sql` and observing a non-zero exit naming that file.

2. **The guard is not vacuous.** With `supabase/migrations/` emptied, the guard exits non-zero and prints `mirror files: 0`. This criterion exists specifically to catch the failure mode where a file-reading checker passes on an empty set.

3. **The guard ignores untracked sidecars.** With a `supabase/migrations/001_v2_schema.sql.bak-test` file created locally and left untracked, the guard still exits zero. Proves the guard is built on `git ls-files`.

4. **The workflow cannot fire on a non-master branch.** The job carries `if: github.ref == 'refs/heads/master'`, and a `workflow_dispatch` run against a non-master ref is skipped rather than applied.

5. **A missing secret is a skip, not a failure.** With `DATABASE_URL` unset, the run completes green, the `Skipped — secrets not configured` step runs, and no CLI is downloaded.

6. **A malformed `DATABASE_URL` fails before the CLI runs.** With a value containing a literal space, the `Validate DATABASE_URL format` step exits non-zero and the push step never executes.

7. **The pre-flight refuses a non-empty untracked target.** Against a disposable database that has one table in `public` and no `supabase_migrations`, the pre-flight exits non-zero naming the table count.

8. **The post-apply assertions catch the pairing failure.** Against a disposable database where `001`–`012` were applied but `013` was not, the post-apply check exits non-zero naming the residual public-read policies. This is the check that must be *proven to fail*, not merely written.

9. **First-run seeding produces fifteen recorded migrations.** After the first successful run against the new project, `select count(*) from supabase_migrations.schema_migrations` returns `15`, and `select version from supabase_migrations.schema_migrations order by version` returns `001` through `015` in order.

10. **The full schema exists.** The table count in `public` matches the number `docs/DEPLOYMENT.md` states for the set actually applied — `22` if the set is `001`–`014`, or the recomputed number if `015` is included. The number must be recomputed from the applied set, not copied, because `015` adds `spawn_events`.

11. **The read posture is closed.** `select count(*) from pg_policies where schemaname='public' and policyname in ('nip05_public_read','la_public_read','groups_public_read','gm_public_read','ap_public_read','ir_public_read','nfc_issuer_public_read','nfc_cards_public_read')` returns `0`.

12. **The append-only guards are armed.** A `DELETE` against `sign_event_audit` as a role that can bypass RLS raises `restrict_violation`. This is the check `014`'s own header describes and it is a database fact, so it is a manual post-run check with its result recorded, not an automated assertion.

13. **A subsequent migration applies only itself.** Push a no-op sixteenth migration to a branch, merge it to `master`, and observe that the run applies exactly one file and that `plan` shows nothing else pending. Falsifiable, and it is the property that makes the whole design worth having.

14. **The documentation no longer contradicts the automation.** A grep of `docs/DEPLOYMENT.md` for "no automatic migration application" returns no match after the doc change, and the migration range stated there matches the files on disk.

## 15. Rollback and disable

The workflow must be stoppable in under a minute by a founder who has not read this plan in a month. Four mechanisms exist, listed from fastest to most durable. All four are founder actions or founder-authorized actions.

1. **Disable the workflow in the GitHub UI.** Repository → Actions → `Supabase — migrate on master` → the "…" menu → Disable workflow. Effect is immediate and repository-wide; scheduled and dispatched runs stop too. Nothing in the repository changes, so re-enabling is one click.

2. **Delete the secret.** Repository → Settings → Secrets and variables → Actions → delete `DATABASE_URL`. The next run takes the graceful-skip path and completes green with a notice. This is the gentlest stop because it is visible in the run log rather than silent, and it does not require anyone to remember to re-enable anything.

3. **Remove the trigger.** Delete the `on:` block, or change `branches: [master]` to a branch that does not exist. This requires a commit and a push, so it is slower than the two above and should not be the first response.

4. **Revert the change-group.** `git revert <the automation commit>`, which restores the pre-automation state exactly. Use this when the intent is to remove the automation rather than pause it.

**What rollback does not do.** None of these undo an already-applied migration. The migration set is forward-only by convention — there is no down-migration in `001`–`015`, and `008`'s header states that rollback is documented in a review document as "migration-down + table-drop in disposable copy only". Reverting the workflow therefore stops future application; it does not return the database to an earlier state. If the database must be returned, the honest answer is that the greenfield project is cheap to recreate — delete and re-seed — and that is a founder decision, not a rollback.

## 16. Risks

1. **`015` is applied automatically despite its banner.** Highest-likelihood defect in this plan if decision D-2 is not answered. A push-triggered `db push` applies every file in the mirror, and the mirror would contain `015` unless it is deliberately excluded. Its own header says it is not apply-ready and has never met an engine.

2. **The run stops inside the `008`→`013` window.** The `nfc_issuer` and `nfc_cards` tables become anon-readable for the duration between the failure and the manual `013`. This is the exposure the migrations themselves name, and it is why the post-apply assertion exists.

3. **The CLI's transaction wrapping is not what the files assume (RV-2).** If the CLI wraps each file and the file's own `COMMIT` ends that wrapper early, then files that look atomic are not, and a mid-file failure leaves partial objects with no history row. The recovery procedure changes materially depending on the answer.

4. **The CLI rejects three-digit version prefixes (RV-1).** If `001_…` is not an accepted version form, the mirror must be renamed — and renaming changes the applied version strings, which changes the drift guard, the docs, and the history rows. This is cheap to discover in a rehearsal and expensive to discover in production.

5. **The secret is the project owner.** Under the precedent's approach, a leak is total. Under the recommended approach it is bounded but the role setup has its own failure modes.

6. **The Netlify environment variables still point at the deleted project (C13).** A green deploy with a runtime-broken site. Likely, because the two actions are in different consoles and nothing in the build would fail.

7. **Two writers.** If someone applies a migration by hand in the SQL editor while the automation is live, the history table and reality diverge, and the next `db push` either refuses on a history mismatch or applies a file whose objects already exist. The pre-flight's Case B is a partial guard; the durable guard is a written rule that the SQL editor is no longer an apply path once the workflow is enabled.

8. **The push carries twenty commits, not three.** The push that enables the automation also lands the bot-lineage work. If the founder wants the automation's first run to be attributable, the push ordering matters.

9. **`psql` availability and the exact `supabase_migrations` schema (RV-4, RV-5).** A wrong table name makes the pre-flight vacuous in the dangerous direction — it would report "empty project" and refuse a legitimate incremental push.

10. **The plan's own documentation change is a second surface.** `docs/DEPLOYMENT.md` is the operator instruction; making it wrong is worse than leaving it silent. It is in the change-group for that reason, not as an afterthought.

## 17. Decision points for the founder

Each item states the question, the options and what they mean, and my recommendation, so that no other document is needed to decide it. The number is the reply key.

**1. Which migration range should the automation seed — `001`–`014`, or `001`–`015`?**

Option A: seed `001`–`015`. This applies everything committed, including `015_bot_lineage_and_expiry.sql`. It is the simplest rule ("the mirror is the committed set") and the drift guard needs no exception. But `015` still carries `DO NOT APPLY — DO NOT PROMOTE WITHOUT FOUNDER GATE` at its line 2, states at line 32 that it has never been through a PostgreSQL engine, and makes a disposable-instance check a required pre-apply step that has not been recorded as done.

Option B: seed `001`–`014` only, and hold `015` out of the mirror until its banner is lifted by a separate decision. This needs one explicit, commented allowance in the drift guard naming the decision and the date, so the exception is visible rather than silent. It also means `docs/DEPLOYMENT.md`'s "`001`–`014`" sentence stays correct, and `015`'s own dependency warning (`010 → 015`) does not arise.

I recommend **Option B**, and I recommend it strongly. The founder's instruction was about wiring automation, not about promoting a migration that its own author marked do-not-apply. Coupling the two turns a plumbing change into a schema release. Holding `015` out costs one commented line and defers nothing that the founder asked for.

**2. Should the first apply be a single transaction, or should the workflow seed the database as the precedent does?**

Option A: the workflow seeds, exactly as the founder described and exactly as the precedent works. Simple, one mechanism, the founder's stated intent. Risk: the `008`→`013` window is live during the first apply, and a failure inside it needs a hand-run of `013`.

Option B: the founder applies `001`–`014` once in a single transaction with `psql --single-transaction`, then writes the matching rows into `supabase_migrations.schema_migrations` so the CLI sees them as applied; the workflow then handles every migration after that. All-or-nothing on the dangerous run. Cost: a manual step, a history table that must be written exactly right, and the automation is not "proven" by the first apply.

I recommend **Option A, with the post-apply assertion from section 9.6 proven to fail before it is relied on**. The founder asked for the workflow to do the seeding, the precondition (empty project) makes the window short, and `013` is idempotent so the recovery is two commands. If the founder prefers Option B, nothing else in this plan changes except step 14 of section 13.

**3. Which credential should the automation use?**

Option A: the project-owner connection string the precedent uses. Fastest, zero role work, and a leak is total control of the database.

Option B: a dedicated `satnam_migrator` login role that owns the objects from the first apply, with its own generated password. Bounded blast radius, and greenfield is the only cheap moment to do it. Cost: one founder-run SQL step, one pooler-compatibility question, and the role must be used from `001` or ownership is split.

I recommend **Option B**, created in the same session as the project creation. If the pooler refuses a custom role, fall back to Option A and record the accepted risk in writing.

**4. Session pooler or transaction pooler for the connection URI?**

Option A: the transaction pooler on port 6543, which is what the precedent's instructions say. Option B: the session pooler on port 5432. I recommend **Option B** because `db push` issues DDL and may use session-level locking, and transaction-mode pooling does not preserve session state. This is decided by the rehearsal rather than by argument, which is why it is a decision and not a fact.

**5. Should the workflow require a manual approval before each run?**

Option A: no — a plain repository secret, applied automatically on push, as the founder asked. Option B: put the secret in a GitHub Environment with required reviewers, so every run waits for a click. Option B converts the automation into a semi-manual process and defeats the stated intent. I recommend **Option A**, and I record Option B here only so that the choice is visible rather than unavailable.

**6. Should `docs/DEPLOYMENT.md` and the GitBook page be updated in the same change-group?**

Option A: yes, same change-group. The operator instruction stops contradicting reality at the moment the automation lands. Option B: a separate documentation work package, as the queued D6 reconciliation did. I recommend **Option A** for the specific sentence at line 79 and the migration range, and Option B for any wider reconciliation of the document — the narrow correction belongs with the code, the wider sweep does not.

## 18. Work breakdown and routing

The work splits into five bounded change-groups. They are sequenced, not parallel, because three of them touch the same two files.

1. **WP-A — mirror and config.** Owner: Implementation Agent. Creates `supabase/migrations/` (fifteen files, or fourteen under decision 1 Option B) and `supabase/config.toml` with placeholders. Deliverable: both trees identical per the guard.

2. **WP-B — the workflow.** Owner: Implementation Agent. Creates `.github/workflows/supabase-migrate.yml` with resolved pins, the guard, the pre-flight, and the post-apply assertions. Depends on WP-A because the guard reads the mirror.

3. **WP-C — documentation.** Owner: Implementation Agent (documentation-only change). Updates `docs/DEPLOYMENT.md` line 79 and the migration range, and checks the GitBook deployment page. Depends on decisions 1 and 6.

4. **WP-D — QA.** Owner: Test & QA Agent. Executes acceptance criteria 1 through 6 and 14 locally, including the two negative tests (criterion 2's vacuity check and criterion 3's untracked-sidecar check). Criteria 7 through 13 require a database and are founder-executed at rehearsal; QA records them as carried conditions, not as passes.

5. **WP-E — Security review.** Owner: Security Agent. Mandatory before any merge, per section 19. Reviews the credential design, the pin resolution, the exposed-window analysis, and the post-apply assertion's completeness.

The rehearsal (section 13 step 13) and every founder-manual step are outside these work packages and are not delegated. They involve a database and a credential, and no agent performs them.

## 19. Protected-surface declaration

**This is a CI/CD, credentials, and automated-production-schema change.** It alters how and when irreversible DDL reaches a production database, it introduces a long-lived database credential into a GitHub secret store, and it makes an automated process the author of the schema. Under the Engineering Lead's classification table that is simultaneously security-sensitive and infrastructure, and under the non-negotiable boundaries it is a production change that no plan can authorize.

Three consequences follow and none of them is negotiable.

1. **Founder authorization is required before implementation.** This plan is `awaiting-founder-approval`. The six decision points in section 17 are the substance of what is being approved; approving the plan without answering them would leave the implementer to choose, which is not a decision an implementer has the standing to make.

2. **A mandatory Security plan review precedes implementation.** The review must map each of the six `[REQUIRES VERIFICATION]` items in section 21 to a condition, must assess the `008`→`013` window and the adequacy of the post-apply assertion, and must record a verdict. An APPROVE-WITH-CONDITIONS verdict carries its conditions into the acceptance criteria.

3. **No deployment authorization exists yet and none is created here.** When the founder is ready for the first apply, a Founder Deployment Authorization must name the exact artifact, the exact target project, the exact migration range, and the window. An approved plan is not deployment authority, and a merged workflow is not deployment authority. The workflow applying on push is itself the founder's authorization for *future, unspecified* migrations — which is why decision 5 exists and why the disable path in section 15 must be known before the first run.

## 20. Deletion disposition, preserve artifact, and commit evidence

**Deletion disposition.** This work package deletes, removes, hides, or quarantines nothing. No code, route, content, or surface is removed. The mirror is an addition; the config file is an addition; the workflow is an addition; the documentation change is an edit, not a removal. The drift guard fails on a missing mirror file — it does not delete one — and no step in the plan calls `rm`, `Remove-Item`, or `git rm` against any tracked path.

The one destructive action anywhere in the sequence is **not in this package**: the founder's deletion of the old testing-only Supabase project (decision D2 of the 2026-10-08 record). Its disposition semantics are stated for the record as **delete-remote-project at the provider, irreversible, with no repository deletion and no effect on any tracked file**. The repository keeps every migration that ever described it.

**Preserve artifact.** Three answers, because there are three different things that could be lost.

For the repository: **none is required and none is created.** Nothing is deleted or renamed, so the pre-delete preserve rule does not trigger. The change-group's own commit *is* the preserve artifact for the workflow in the sense that `git revert` restores the prior state exactly.

For the founder's project deletion: **the preserve artifact is a final `pg_dump` of the old project taken before deletion**, which is Security condition C18. The plan recommends taking it and records that the founder may instead record a written decline on the stated basis that the project holds only testing data and no users. Either way the decision is the founder's and the artifact, if taken, is the preservation of a non-regenerable surface.

For the mirror: the canonical tree is the preserve. The mirror is derivative by construction, regenerable with one command, and losing it costs a copy, not a file.

**Commit evidence.** **No commit was created by this work package, and no push was made.** The work-package brief forbids both, and both remain forbidden until the gates in section 19 pass. For the record of where the repository stood when this plan was written: `HEAD` was `7601c2e793860d19189332428c49019a7270244f`, `origin/master` was `1d71e5226d4e679af6406cce7b72d0018530f2c4`, and twenty commits were unpushed. The two files this package wrote are `C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\10-october\08-plan-automigrate-pipeline\checkpoint-engineering-lead-automigrate-2026-10-08.md` and `C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\10-october\08-plan-automigrate-pipeline\automigrate-on-push-plan-2026-10-08.md`. Nothing else on disk was created or modified.

## 21. Requires-verification register

Each item is genuinely unknown and material. Each names the evidence that closes it. None is closed by assumption.

1. **RV-1 — Does the CLI accept three-digit version prefixes (`001_…`) and sort them correctly?** Closes by running `supabase db push --dry-run` (or a rehearsal apply) against a disposable instance with the mirrored names, and reading the plan it prints. The answer decides whether the mirror needs renaming and whether the applied version strings will be `001` or something else.

2. **RV-2 — Does the pinned CLI wrap each migration file in its own transaction, or execute the file's own `BEGIN`/`COMMIT`?** Closes by applying a deliberately failing copy against a disposable instance and observing whether the objects created earlier in the same file survive. The answer changes the recovery procedure in section 9.5 and it is the single most important unknown in this plan.

3. **RV-3 — Which fixed CLI version, and does that version's `setup-cli` SHA match its tag?** Closes by resolving `git ls-remote --tags` and the CLI release list, recording both, and reading the action's release notes for the version it can install.

4. **RV-4 — What is the exact schema and table name of the CLI's migration history (`supabase_migrations.schema_migrations`)?** Closes by inspecting a database the CLI has pushed to. A wrong name makes the pre-flight's Case A the only reachable case.

5. **RV-5 — Is `psql` present on `ubuntu-latest` without installation?** Closes by reading the runner image manifest. If not, add the client install to the pre-flight step.

6. **RV-6 — Does the Supabase pooler accept a custom login role, and in what username form (`role.projectref`)?** Closes by attempting a connection with the new role at rehearsal.

7. **RV-7 — Session pooler (5432) or transaction pooler (6543) for `db push`?** Closes by attempting the push on each at rehearsal and recording which one completed. Recommendation is 5432; the rehearsal decides.

8. **RV-8 — The new project's Postgres major version**, which must populate `[db] major_version` and which constrains RV-3's version choice. Closes when the founder creates the project and reads the dashboard.

## 22. Recommended next action

**Do now.** The founder answers the six decision points in section 17 — in the order given, because item 1 (the `015` question) changes what the mirror contains and therefore changes what the implementer builds. Nothing else can safely start first: WP-A cannot be built without knowing whether the mirror holds fourteen files or fifteen, and WP-B cannot be written without knowing the pins.

**Then.** Dispatch WP-A through WP-E in the sequence in section 18, with the Security plan review as a hard gate before any merge.

**Evaluate later.** A sync script for the mirror (only if manual copy errors recur); a GitHub Environment with required reviewers around the workflow (decision 5 Option B, only if the founder later wants a per-run gate).

**Do not do yet.** Do not enable the workflow before the rehearsal in section 13 step 13 is recorded. Do not add a migration step to `netlify.toml` under any framing. Do not apply `015` on the strength of this plan alone. Do not apply any migration by hand in the SQL editor once the workflow is live — that is the one-writer rule and it is what keeps the history table honest.

---

## Appendix — the precedent, mapped to this plan

For the reviewer's convenience, the precedent's seven steps and what became of each. Checkout — kept, pinned harder. Drift guard — kept, made symmetric and made `git ls-files`-based so untracked sidecars cannot move the result. Secrets-present check — kept verbatim in behaviour, because it is the step that makes an unwired repository fail soft rather than red. `setup-cli` — kept, with the mutable tag and `latest` replaced by a SHA and a fixed version. `DATABASE_URL` format validation — kept verbatim, because the percent-encoding trap it guards against is the most likely first-run failure and its existing message is already the right one. `db push --db-url --yes` — kept. Skipped-notice — kept, because it is what tells a future reader why nothing applied. Three steps added: `permissions: contents: read`, the pre-flight, and the post-apply assertions. Two things deliberately not inherited: `main` as the branch, and the transaction pooler.

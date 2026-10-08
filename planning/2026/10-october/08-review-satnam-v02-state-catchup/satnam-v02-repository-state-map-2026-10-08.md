---
type: review
date: 2026-10-08
project: satnam-v0.2
status: awaiting-founder-review
tags: [repo-hygiene, branch-topology, netlify-readiness, supabase-schema, satnam-v0.2, satnamd]
---

# Satnam v0.2 — Repository State Map (2026-10-08)

## Where things stand

Both Satnam trees are healthy and nothing is at risk, but the v0.2 work tree was carrying an uncommitted tail from the 2026-09-29/30 session that this package now commits. The primary tree, `C:\Users\ov1kn\Documents\satnam-v0.2`, sits on branch `master` at commit `7cb91ff`, which is eight commits ahead of `origin/master`; before this package it had two modified and twenty-seven untracked planning artifacts left over from the 09-29/30 session. The secondary tree, `C:\Users\ov1kn\satnamd`, is clean on branch `main` at `1a9f9f5` and its locally recorded remote-tracking branch `origin/main` equals that same commit, so — as of the last recorded fetch or push in that working copy — the satnamd remote now carries the real build commits rather than only the LICENSE scaffolding (this corrects the older assumption in the package brief; see the satnamd section). Netlify hosting for v0.2 is not yet wired, and the Supabase migrations `001` through `011` are committed in the repo but no pipeline in the repo applies them. No push, branch operation, deletion, or live action was performed in producing this map.

## satnam-v0.2 branch topology

This tree is at `C:\Users\ov1kn\Documents\satnam-v0.2`, remote `https://github.com/OV1-Kenobi/satnam-v0.2.git`. The current HEAD (the branch you are standing on) is `master`. All six local branches and all remote branches are listed below with their commit and their purpose.

`master` — local, current HEAD, commit `7cb91ff56f8faf6b3e1b0a5ac415c6bee48db2aa`, eight commits ahead of `origin/master`. This is the integration line. It carries the whole real v0.2 codebase plus all planning work, and it already received the clean 42-file split through GitHub pull request #1 (merge commit `1d71e52` is the tip of `origin/master`). Because it is the current branch, is already the most complete line, and has every prior state preserved elsewhere, it is the branch best positioned to become the single Netlify source. Recommendation only — I performed no branch operation.

`preserve/satnam-seven-stack-2026-09-28` — local, commit `ad39d7a`, and an identical remote branch `origin/preserve/satnam-seven-stack-2026-09-28` also at `ad39d7a`. This is the safety net. It preserves the original seven-commit stack together with the roughly 366 files of whitespace churn that the clean split was created to remove. It has no locally configured upstream, but its remote counterpart exists at the same commit. Do not delete it.

`split/clean-42-2026-09-28` — local, commit `96f0884`, and remote `origin/split/clean-42-2026-09-28` at the same `96f0884`. This is the clean 42-file split. It has already been merged into the remote through pull request #1. Note a small configuration quirk: the local copy's upstream is set to `origin/master` (so Git reports it as "behind 1"), not to `origin/split/clean-42-2026-09-28`. This does not affect the work; it only affects what the "behind" label compares against.

`repairs/core-flows` — local, commit `c5c744c`, and remote `origin/repairs/core-flows` at the same `c5c744c`, in sync. This is a core-flow repair line from the project's history and is already on the remote.

`stash/preserve-003-separate-tables-2026-08-25` — local, commit `736d0d2`, and remote at the same commit. An August preservation snapshot for the separate NIP-05/Lightning directory work.

`stash/preserve-vault-passphrase-only-2026-08-25` — local, commit `84865cb`, and remote at the same commit. An August preservation snapshot for the vault passphrase-only work.

On the remote, `origin/HEAD` points at `origin/master`, and `origin/master` is at `1d71e52` (the merge of pull request #1). The other remote branches are exactly the five preservation/split/repair branches named above. There are no stashes in this repository (`git stash list` is empty).

Recommendation for the single Netlify source: use `master`. It is already the current branch, it already contains the clean split, and it is eight commits ahead of the remote with the newest work. Pointing Netlify at any other branch would either use stale content or reintroduce the whitespace churn. This is a recommendation only; no branch was created, switched, renamed, or deleted.

## Unpushed work on master

`master` is exactly eight commits ahead of `origin/master`, and nothing is behind. The eight unpushed commits, newest first, are:

`7cb91ff` feat(groups): remove mocks, dead clink flag, dry ldk modules [28-plan-n424-mfa-lnbits-removal]

`f1b0301` docs(planning): finalize wp-tree-clean checkpoint with HEAD and clean-tree proof [28-plan-n424-mfa-lnbits-removal]

`cb71226` docs(planning): session records for Claim/Foundry verification and ACP-MCP assessment [28-plan-n424-mfa-lnbits-removal]

`728248f` feat(claim-foundry): Claim path + Foundry UI over preserved register-identity actions [29-plan-claim-foundry-ui]

`c1ec709` docs(planning): mark wp relocation close-out checkpoint complete [28-plan-n424-mfa-lnbits-removal]

`75f2e5e` docs(planning): add wp relocation close-out report and close-out checkpoint [28-plan-n424-mfa-lnbits-removal]

`e3ad7d1` docs(planning): add Claim and Foundry UI/UX build plan and relocate checkpoint [29-plan-claim-foundry-ui]

`d440cd4` docs(planning): relocate satnam v0.2 planning artifacts into the owning project tree [28-plan-n424-mfa-lnbits-removal]

These include one real code commit (`728248f`, the Claim/Foundry UI) and `7cb91ff` (leftover cleanup that removed mocks and the dry LDK modules); the rest are planning and relocation records. Pushing them is founder-gated and was not done.

## The outstanding planning artifacts this package commits

Before this package, on-disk status was two modified tracked files and twenty-seven untracked files, all under `planning\2026\09-september\`, exactly the tail left by the 09-29/30 session. The two modified files are the 09-28 orchestrator checkpoint (updated during the 09-29 session with the step-62/63 records) and the 09-29 leftover-implementation checkpoint (updated during the 09-30 session with steps 8–10). They are part of the same outstanding set and are committed together. The full list:

`C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\checkpoint-orchestrator-2026-09-28.md` (modified)

`C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\09-september\29-plan-claim-foundry-ui\checkpoint-wp-leftover-impl-2026-09-29.md` (modified)

`C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\09-september\29-plan-claim-foundry-ui\checkpoint-wp-leftover-qa-2026-09-29.md`

`C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\09-september\29-plan-claim-foundry-ui\checkpoint-wp-leftover-secreview-2026-09-29.md`

`C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\09-september\29-plan-claim-foundry-ui\wp-leftover-impl-report.md`

`C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\09-september\29-plan-claim-foundry-ui\wp-leftover-qa-verdict.md`

`C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\09-september\29-plan-claim-foundry-ui\wp-leftover-sec-verdict.md`

`C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\09-september\30-plan-relay-data-architecture\checkpoint-orchestrator-2026-09-30.md`

`C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\09-september\30-plan-relay-data-architecture\checkpoint-wp-closeout-ledger-2026-09-30.md`

`C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\09-september\30-plan-relay-data-architecture\checkpoint-wp-eval1-inventory-2026-09-30.md`

`C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\09-september\30-plan-relay-data-architecture\checkpoint-wp-eval2-design-2026-09-30.md`

`C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\09-september\30-plan-relay-data-architecture\checkpoint-wp-eval2-secreview-2026-09-30.md`

`C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\09-september\30-plan-relay-data-architecture\checkpoint-wp-eval3-threat-2026-09-30.md`

`C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\09-september\30-plan-relay-data-architecture\checkpoint-wp-eval4-nip-minimal-2026-09-30.md`

`C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\09-september\30-plan-relay-data-architecture\checkpoint-wp-eval4-nip-minimal-retry-2026-09-30.md`

`C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\09-september\30-plan-relay-data-architecture\checkpoint-wp-marmot-assess-2026-09-30.md`

`C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\09-september\30-plan-relay-data-architecture\checkpoint-wp-marmot-assess-retry-2026-09-30.md`

`C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\09-september\30-plan-relay-data-architecture\checkpoint-wp-safebox-fit-2026-09-30.md`

`C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\09-september\30-plan-relay-data-architecture\checkpoint-wp-teacher-capture-2026-09-30.md`

`C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\09-september\30-plan-relay-data-architecture\session-log-orchestrator-2026-09-30.md`

`C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\09-september\30-plan-relay-data-architecture\wp-closeout-ledger-report-2026-09-30.md`

`C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\09-september\30-plan-relay-data-architecture\wp-eval1-data-inventory.md`

`C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\09-september\30-plan-relay-data-architecture\wp-eval2-mirrors-design.md`

`C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\09-september\30-plan-relay-data-architecture\wp-eval2-sec-review.md`

`C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\09-september\30-plan-relay-data-architecture\wp-eval3-threat-review.md`

`C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\09-september\30-plan-relay-data-architecture\wp-eval4-nip-minimal-placement.md`

`C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\09-september\30-plan-relay-data-architecture\wp-marmot-assessment.md`

`C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\09-september\30-plan-relay-data-architecture\wp-safebox-backup-fit.md`

`C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\09-september\30-plan-relay-data-architecture\wp-teacher-lesson-capture-2026-09-30.md`

Committed together with these, in the same boundary commit, are the three artifacts this package creates in its own folder:

`C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\10-october\08-review-satnam-v02-state-catchup\checkpoint-repository-steward-2026-10-08.md`

`C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\10-october\08-review-satnam-v02-state-catchup\satnam-v02-repository-state-map-2026-10-08.md`

`C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\10-october\08-review-satnam-v02-state-catchup\session-log-repository-steward-2026-10-08.md`

## Netlify readiness

Satnam v0.2 hosting is not yet wired. No Netlify site was created, no site was linked to the repository, and no deploy was run. What already exists in the repository is the configuration file `C:\Users\ov1kn\Documents\satnam-v0.2\netlify.toml`, which sets the build command to `npm run build`, the publish directory to `dist`, and the functions directory to `netlify/functions`, and configures the security headers, the `.well-known` redirects, and the production feature flags.

For the site to be linked to this repository, all of the following must be true, and none has been done:

The single clean source branch must be `master` (recommendation above), and the eight local commits currently ahead of `origin/master` must be pushed to the remote. Push is founder-gated and was not performed.

A Netlify site must be created and connected to `https://github.com/OV1-Kenobi/satnam-v0.2.git` with the build settings that `netlify.toml` already declares.

The required environment variables (for example `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `NIP05_DOMAIN`, and the optional feature-flag variables documented in `docs\DEPLOYMENT.md`) must be set in the Netlify dashboard. That is a live action and is founder-gated.

This section is a read-only recommendation. I did not perform any branch operation, create any site, or touch Netlify.

## Supabase schema status

The repository's committed schema is the eleven migrations in `C:\Users\ov1kn\Documents\satnam-v0.2\database\migrations\`, tracked in Git: `001_v2_schema.sql`, `002_groups_agents_whitelist.sql`, `003_separate_group_agent_nip05.sql`, `004_unified_subdomain_categorizer.sql`, `005_nip98_seen_events.sql`, `006_group_member_consent.sql`, `007_shared_rate_limiting.sql`, `008_nfc_issuer_and_counters.sql`, `009_frost_mfa_bindings.sql`, `010_bot_identity_and_delegation.sql`, and `011_bot_audit_log.sql`.

The repository contains no pipeline that applies these migrations. I verified this directly. The only continuous-integration workflow is `C:\Users\ov1kn\Documents\satnam-v0.2\.github\workflows\ci.yml`, and it runs four jobs — the S1–S13 security invariants, a TypeScript typecheck, the Vitest suite, and the production build. A search of that workflow for migration, Supabase, `psql`, `db push`, or apply steps returned no matches at all; there is no migration job. The file `C:\Users\ov1kn\Documents\satnam-v0.2\netlify.toml` likewise contains no migration step — its only mention of Supabase is the `https://*.supabase.co` entry inside the Content-Security-Policy header, which is a browser connection allowlist, not a database operation. The `package.json` scripts are `dev`, `build`, `preview`, `test`, `test:ui`, `test:coverage`, `test:integration`, `lint`, `check:invariants`, and `check:deps`; there is no migration or database script. The negative result is therefore confirmed across the CI workflow, the Netlify config, and the package scripts.

Separately, `C:\Users\ov1kn\Documents\satnam-v0.2\docs\DEPLOYMENT.md` is stale with respect to the repository schema. Its section 3.2, "Run the Schema Migration," still tells the reader to paste a hand-written SQL block into the Supabase SQL editor, and that block is headed "Satnam v2 Schema — 4 retained tables." The block actually creates five tables (`nip05_identifiers`, `lightning_addresses`, `rate_limits`, `username_reservations`, and `issuer_registry`), and it does not reflect the structure in migrations `001` through `011`. This document does not describe any automated migration path, and applying migrations to the live database is a founder-gated live action that is outside this package. I am reporting the discrepancy and deliberately did not reconcile or edit `docs\DEPLOYMENT.md`.

## satnamd state (read-only, nothing written)

This tree is at `C:\Users\ov1kn\satnamd`, remote `https://github.com/OV1-Kenobi/satnamd.git`. It is on branch `main` at commit `1a9f9f578e6a1561ef396f33db4314954ca243c7`. The tracked working tree is clean: `git status --short --untracked-files=all` returns nothing, and there is no stash. The only ignored entries present are `.env`, `dist/`, `node_modules/`, `satnamd.err.log`, and `satnamd.log`; no backup files remain, and the repository's ignore file now excludes the `*.bak-*` pattern.

One correction to the package brief is required by the on-disk evidence. The brief states that the satnamd remote's `main` holds only the LICENSE scaffolding commit while local `main` holds the real commits. That is no longer what the working copy records. The locally stored remote-tracking branch `origin/main` is at `1a9f9f5`, identical to local `main`, with zero commits ahead and zero behind. Because `1a9f9f5` sits on top of `710aa48` (the commit that reconciled the GitHub LICENSE scaffolding commit into the real history) and all of the build commits, this means that, as of the last fetch or push recorded in this working copy, the satnamd remote now carries the real build commits, not only the LICENSE commit. I did not contact the remote — no fetch and no push were run — so this reflects the on-disk remote-tracking state, not a live network confirmation. The earlier assessment in `work-tree-layout-2026-09-29.md` (remote held only the LICENSE scaffolding) is superseded by this observation.

## Open items still on the founder's desk

These are carried forward exactly as recorded; none was resolved by this package.

The 2026-09-30 session log records a lost source file that was never recovered: `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\26-research-satnam-acp-mcp-opencode-handoff.md` no longer exists on disk and was never committed, so no Git recovery exists. The Orchestrator offered to restore it into the Satnam planning tree from context; it has not been restored.

Founder decisions still open from the same session: the mirrors-only design approval; the offline-requirement re-scope; the three MCP/ACP inputs (relay host, tenant mapping, custody ceremony); the backup-key section; the ten Safebox questions; the final numbering and promotion confirmation for migrations `010`/`011`; and the RLS posture.

Live gates still untouched: the F-SEC-04 secrets ceremony, VPS provisioning, feature-flag enables, hardware authorization, live-enrollment staging, migration application, and every push.

Carried engineering items: the RV-GROUPS canonical group-list source; the 109 stale internal path references; the LRN-2026-006 superseding note; the four schema discrepancies found by the inventory; the `scripts/check-invariants.mjs` Windows vacuous-pass defect; and a review of the satnamd remote reconciliation result.

Finally, the push decision for the eight local commits now sitting on `master`, and the stale-schema reconciliation in `docs\DEPLOYMENT.md`, both remain for the founder.

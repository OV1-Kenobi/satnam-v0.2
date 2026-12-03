# STEP 1 Inventory — 03-review-satnam-v02-phase0-commit-grouping (2026-12-03)

Command: `git -C "C:\Users\ov1kn\Documents\satnam-v0.2" status --porcelain -uall` → **82 entries** (1 modified, 81 untracked).

**Founder-stated state vs on-disk state (difference recorded verbatim):** founder stated 20 unpushed commits + 441 modified/untracked files. On-disk: 20 unpushed commits (matches), **82 modified/untracked entries (does NOT match 441)**. Work proceeds from what is actually on disk.

## Groups

| Group | Count | What it appears to be |
|---|---|---|
| src | 1 | `src/lib/authority/to-w3c-vc.ts` (untracked) — x401 DCQL query + W3C VC view mapper for SatNam authority credential; header comment says "DRAFT for founder review"; imports `AuthorityCredential` from `./types.js`; referenced nowhere else in src (grep verified). No work package attributable. |
| netlify/functions | 0 | — |
| database/migrations | 0 | — |
| docs | 1 | `docs/x401-dcql-header-pair.md` (untracked) — "draft for review" design note for the x401 + DCQL header pair; explicitly references the src file above as a pair. No work package attributable. |
| gitbook | 0 | — |
| tests | 0 | — |
| scripts | 0 | — |
| planning/2026/10-october/08-plan-supabase-schema-replacement | 25 (1 modified + 24 untracked) | Checkpoints (implementation/engineering-lead/qa/security), founder decision records, read-posture + reconciliation plans, schema-replacement plans v1/v2, security verdicts v1/v2, WP readposture/reconciliation verdicts — close-out records of the already-committed WP-IMPL-READPOSTURE-01 / WP-IMPL-SCHEMA-RECONCILIATION-01 / deployment-doc-reconcile commits. |
| planning/2026/10-october/08-review-satnam-v02-state-catchup | 1 | `founder-decision-surface-satnam-v02-live-gate-2026-10-08.md` — founder live-gate decision surface (v1; the v2 counterpart sits in the 08-plan group). |
| planning/2026/10-october/21-plan-bot-mother-lineage-expiry-bridge | 4 | Capability verification + gap analysis, orchestration/bridge design, evidence verdict, orchestrator session log. |
| planning/2026/10-october/22-plan-bot-mother-lineage-expiry-build | 45 (CORRECTED — original said 44; git commit 52895fb shows "45 files changed"; recount: 26 numbered records 00–25 + 19 checkpoints) | Numbered records 00–25 (work order → devops release review → founder close-out surface → migrations 008-009 readiness review) + 19 role checkpoints (impl WP-A..WP-G, security gates design/008-009/G2b/G2c/G2d/G4, QA, DevOps, engineering leads ×4). Close-out records of the 8 already-committed WP-A..WP-G commits. |
| planning/2026/10-october/23-plan-automigrate-pipeline | 4 | Automigrate-on-push plan + engineering-lead/security checkpoints + security plan verdict. No matching code commit found in recent history (plan-only group). |
| planning/2026/12-december/03-review-satnam-v02-phase0-commit-grouping (this session) | 1 | This session's checkpoint file. Session log + final report will join this directory during the effort. |
| config/root | 0 | — |

Total: 82 (81 non-session files + 1 session checkpoint).

## Flagged / cannot classify

- `src/lib/authority/to-w3c-vc.ts` and `docs/x401-dcql-header-pair.md`: self-labelled "draft for founder review"; no plan ID identifiable from commit history or file content. Not unclassifiable as to content (clearly the x401/DCQL draft pair), but **unattributed to any work package** — flagged.
- `planning/2026/10-october/23-plan-automigrate-pipeline/`: plan-only group; no corresponding implementation commit found in the last 25 commits. Flagged for founder awareness (not deleted, not reconciled).

## Excluded-by-ignore check (tracked)

`git ls-files` scan for `\.env`, `auth.json`, `*.bak-*`, `node_modules/`, `dist/`: only `**.env.**example**` matched (tracked, non-secret template). No tracked `.env`, `auth.json`, `*.bak-*`, `node_modules/`, `dist/` files exist.

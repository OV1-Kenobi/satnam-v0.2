# Checkpoint — Claim and Foundry Implementation (RESUME)

- session id: wp-claim-foundry-impl-resume-2026-09-29
- plan id: 29-plan-claim-foundry-ui
- childPids: []
- created: 2026-09-29

## Ordered steps

1. Create this checkpoint file (FIRST WRITE)
2. Read prior checkpoint (checkpoint-wp-claim-foundry-impl-2026-09-29.md) fully
3. Read plan wp-claim-foundry-build-plan.md fully
4. Read security verdict wp-claim-foundry-sec-plan-verdict.md fully
5. Re-verify on-disk state: tsc, file existence, allow-list inventory, git status
6. Step 10: create the ten test files (Conditions fold-in), allow-list only
7. Step 11: run acceptance criteria with raw outputs
8. Step 12: reap child PIDs, reconfirm tree state
9. Step 13: single boundary commit at passed gate (no push)
10. Step 14: write wp-claim-foundry-impl-report.md
11. Step 15: final report

## Last completed step

Step 10 COMPLETE — all ten allow-list test files now exist and pass individually.
- CREATED `tests/functions/register-identity-bot-actions.test.ts` (43 tests, green):
  C12 + Conditions 1, 2, 10, 11, plus a preserved-actions regression guard.
  Table-aware Supabase double with a FILTER-AWARE `group_members` select (an
  invited row under status='active' yields null, as PostgREST would) so the
  authority filter is provably effective, not merely present.
- ADDED 4 tests to `tests/components/claim-advanced-link.test.tsx` (now 12, green)
  closing Condition 4's decision-4 gap: no domain <select>/picker in the rendered
  register view, static non-interactive `@my.satnam.pub` line from
  `resolveRequestedDomain(undefined)`, the cross-domain note, and the source-level
  absence of `selectedDomain` / `getWhitelistedDomains` / `<select`.
- Two real defects fixed this session (see previous interim note): FoundryFlow's
  raw `writingVerb` literal, and the call-site regex that could not match
  children-form gates.
- Condition 10's gate name added: `BOT_ACTIONS_MIGRATION_APPLICATION_CONFIRMED`.
Next: step 11, run the acceptance criteria with raw outputs.

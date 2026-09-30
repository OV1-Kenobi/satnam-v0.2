# Checkpoint — wp-claim-foundry-impl-2026-09-29

- session id: wp-claim-foundry-impl-2026-09-29
- plan id: 29-plan-claim-foundry-ui
- base commit: 1d71e5226d4e679af6406cce7b72d0018530f2c4 (master)
- started: 2026-09-29
- childPids: []
- checkpoint file (absolute): C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\09-september\29-plan-claim-foundry-ui\checkpoint-wp-claim-foundry-impl-2026-09-29.md
- snapshot root: planning\2026\09-september\29-plan-claim-foundry-ui\bak-cfui-2026-09-29\

## Picked-up state (verified on disk, not assumed)

- Prior session left 16 of the 26 new allow-list files present and UNTRACKED, and 2 of the 3
  existing-file edits made (src/App.tsx, netlify/functions/register-identity.ts).
- netlify/functions/register-identity.ts had the additive helpers + the three allowlist
  entries, but NOT the three action branches (so the helpers were unread and `tsc` failed
  with 9 TS6133 errors there).
- src/pages/AuthPage.tsx was NOT yet edited.
- None of the 10 test files existed.
- src/pages/FoundryBuildPage.tsx:33 had a real type error (getNsec returns Uint8Array).

## Recorded baselines (before this session's edits)

- `npx tsc --noEmit` -> exit 2, 10 errors (9 x TS6133 unused in register-identity.ts from the
  incomplete prior work, 1 x TS2345 in FoundryBuildPage.tsx).
- `npx vitest run` -> 56 passed | 1 skipped (57 files); 1589 passed | 3 skipped (1592 tests);
  exit 0. This is the observed baseline; it is fair as a base because no repo test file
  references any of the new modules (verified by rg), and the two tracked edits are additive.

## Ordered steps

1. Checkpoint file created (this file).
2. Read plan (711 lines, 24 sections) and security verdict (153 lines, 12 conditions) in full.
3. Verified picked-up repo state, base commit presence, allow-list paths, rg availability.
4. Pre-implementation trust checks: package.json scripts read; no install/lifecycle hook run;
   no .env opened; workspace confined to the satnam-v0.2 repo.
5. Recorded baselines: tsc (10 errors) and full vitest (1589/3 skipped, exit 0).
6. Snapshot before each edit under bak-cfui-2026-09-29\ (Standard D).
7. Implement the three additive server branches in netlify/functions/register-identity.ts
   (bot_bind / bot_delegate / bot_approval_policy) with Condition 1 per-pubkey limit and
   Condition 2 delegation_token refusal.
8. Fix the FoundryBuildPage.tsx type error; client one-year delegation default.
9. Implement the src/pages/AuthPage.tsx bounded edit (choice screen hosted, domain select
   removed + static line + cross-domain note, ModeGate on the manual register write,
   ClaimConfirmation on success).
10. Create the 10 test files in the allow-list, with the Condition 1/2/3/4/5/6/7/8 proofs folded
    into them (no path outside the 29-path allow-list).
11. Run the acceptance criteria C1-C13 with raw outputs (tsc 0, full suite green, convergence
    greps, no-PIN-display greps, invariant rg equivalents, function/dependency counts).
12. Reap child PIDs; reconfirm clean tree.
13. Boundary commit (single) at the passed gate.
14. Write wp-claim-foundry-impl-report.md.
15. Final: quote last completed step; COMPLETED or INCOMPLETE-AT-STEP-N.

## Last completed step

Step 9 — src/pages/AuthPage.tsx bounded edit complete (choice screen hosted first, domain
select + selectedDomain removed, static `resolveRequestedDomain(undefined)` line + cross-domain
note, ModeGate on the manual register write, ClaimConfirmation on success), plus:
- Step 7 — the three additive server branches are written (bot_bind at line 764,
  bot_delegate at 897, bot_approval_policy at 1021), each with the Condition 1 per-pubkey
  limit (`checkBotActionRateLimit` / endpoint `register-identity:bot`), Condition 2's token
  refusal + `delegation_token: null`, and no audit-table write.
- Step 8 — FoundryBuildPage type error fixed (bytes→hex, one explicit conversion);
  binding-payload now applies the documented one-year delegation default so every composed
  payload carries `expires_at`.
- Condition 5 closed by construction: the `liveAuthorized` prop was REMOVED from
  BotMotherBirthSequence / FoundryFlow / BotBindingPanel; each reads the fail-closed module
  constant instead, so no call site or export can open the gate. Resume in FoundryFlow now
  re-issues only the failed call (no second group).
- `npx tsc --noEmit` -> exit 0.
Next: step 10, the ten test files.

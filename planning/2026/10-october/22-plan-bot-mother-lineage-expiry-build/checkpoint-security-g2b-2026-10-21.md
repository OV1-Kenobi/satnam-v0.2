# Checkpoint — Security G2b (design re-review after architecture amendment)

- Task: gate G2b, security re-review of the revised design under device-side credential custody.
- Created: 2026-10-21, BEFORE first command (per working rule; addressing the late-checkpoint defect self-disclosed at G2).
- Scope: DESIGN REVIEW ONLY. No code, no migration, no database or relay contact, no credential access.
- Output target: `06-security-design-verdict-g2b.md` in the task planning folder.

## Step log

- Step 0 — checkpoint created. Pending: read the four mandated inputs in order.

- Step 1 — read the Company OS authority set (AGENTS.md, security-agent.md, agent-and-skill-security-policy.md, production-change-policy.md) in full. No findings-ledger entry carries SEC-G2-BM (the series is plan-local to the satnam verdict file); Company OS ledger grep returned zero matches.

- Step 2 — read the four mandated inputs in full: `04-founder-decisions-and-architecture-amendment.md` (122 lines), `05-design-revision-engineering-lead.md` (933 lines, two reads), `02-security-design-verdict.md` (413 lines, two reads), `00-work-order.md` (124 lines).

- Step 3 — independent source verification, claim by claim:
  - `vault.ts:636` and `:1047` hardcoded dir lists: CONFIRMED identical, nine entries, neither contains `ots`.
  - `storeOtsReceipt` → `'ots'` (`vault.ts:1005`): CONFIRMED. `types.ts:597-599` promises "entire vault contents": CONFIRMED. Designer's §2.7 defect is real.
  - `getNip46Pairing` (`vault.ts:863-885`) returns a 7-field literal, dropping `pairingSecret`, `declaredMethods`, `signEventKinds`; `storeNip46Pairing` spreads the whole object (`:851-859`): CONFIRMED. Designer said "eight fields" — count is seven; substance stands.
  - `verifyPairingEcho` calls the getter and refuses on `pairingSecret === undefined` (`bunker.ts:98-103`): CONFIRMED — the getter defect makes echo verification unreachable through the vault. Neither function has a non-test caller.
  - `authorizeRequest` call sites: 9, all `tests/lib/nip46-bunker.test.ts`: CONFIRMED (no production call site).
  - `nip26/verify.ts:100-101` silently skips unknown conditions: CONFIRMED verbatim. `nip98/verify.ts:246-249` returns false: CONFIRMED verbatim.
  - `verifyDelegationChain` (`nip26/verify.ts:214-247`) never compares scopes: CONFIRMED.
  - `delegation_token`: exactly one write path, `register-identity.ts:988-1001` insert with `:993` null; refusal at `:923-934`; client mirror `binding-payload.ts:257`: CONFIRMED. No other `delegated_authority` writer in src/netlify.
  - No `status = 'revoked'|'expired'` writer on bindings or delegations: CONFIRMED (only sig4sats `bond-manager.ts:609,612`, different domain).
  - `POL_EVENT_KIND = 30078` (`proof-of-life.ts:156`); `ots/nip03.ts` is kind 1040, `e`/`p`/`alt`, structural-only verifier (`:70-91`): CONFIRMED.
  - `PolCeremony` has no challenge/nonce field (`:93-153`); `welcomeMessageHash` fabricated (`:482-483`); `bilateral: true` literal (`:489`, `:502`); `created_at = ceremony.timestamp` (`:514`); `getNfcKey(cardUid, 'pubkey' as any)` (`:795`) against a union of `'k1'|'k2'` (`types.ts:443,453`): CONFIRMED.
  - `014` trigger raises `restrict_violation` via `ERRCODE` (`014:52`): CONFIRMED — the design's §3.2.3 claim is accurate (I had suspected otherwise; checked and withdrawn).
  - `validateExpiry('')` returns `{ok:true}` (`binding-payload.ts:112`); `isWssRelay` is `/i` (`:103`): CONFIRMED.
  - Tests: absent `expiresAt` = never expires pinned (`nip46-bunker.test.ts:239-244`); empty `requestedKinds` allowed (`:264-269`): CONFIRMED.
  - `requestedKinds[0]` only (`bunker.ts:189-199`): CONFIRMED.
  - `package.json` has no `typecheck` script; `lint` = `tsc --noEmit`: CONFIRMED.
  - `idx_da_active` is non-unique (`010:266-267`); `delegated_authority` has no `binding_id`; status vocabulary includes `revoked`/`expired`: CONFIRMED.
  - `vault.test.ts:340-356` constructs a pairing literal and asserts four fields: CONFIRMED (cannot detect the getter drop; the test name overstates).
  - OPFS `resolveDir` creates intermediate directories (`vault.ts:130-141`): CONFIRMED.

- Step 4 — findings drafted: 18 new findings (SEC-G2-BM-20 through -37), three of them High. Conditions K1–K11 drafted, each with a QA-runnable test.

- Step 5 — verdict written to `06-security-design-verdict-g2b.md`. Verdict: APPROVE-WITH-CONDITIONS.

- Step 6 — no processes spawned, no PIDs to reap.

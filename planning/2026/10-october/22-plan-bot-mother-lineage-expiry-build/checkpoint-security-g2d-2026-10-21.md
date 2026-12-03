# Checkpoint — Security Agent — Gate G2d

- Gate: **G2d** — security re-check of the G1e patch; last gate before Implementation may open.
- Mode: design review only. No code, migration, database, relay, `.env` or credential contact.
- Date: 2026-10-21
- Reviewer: Security Agent (author of G2, G2b, G2c). This is a verification pass, not a new review.

## Disclosure

The first two shell commands were run before this file was written: a `Test-Path` on the planning
directory and a `Get-ChildItem` listing of that directory's files (name and byte length only).
They touched nothing else and read no file contents. Recording the deviation rather than
silently backdating the checkpoint. No other command ran before this file existed.

## Objective

Verify the G1e patch (`13-design-patch-engineering-lead.md`) against my own six blocking
conditions (C-G2c-1..6) and seven Low corrections (SEC-G2-BM-43..49) from
`12-security-gate-verdict-g2c.md`; confirm the patch is bounded and did not regress anything I
approved at G2c; assess the new read-only `bot_authorize` prepare mode; confirm Tier 1 is stated
as ungated and is not contradicted; then either open the gate or name exactly what remains.

## Inputs (to be read in full, in this order)

1. `13-design-patch-engineering-lead.md` — the patch under review.
2. `12-security-gate-verdict-g2c.md` — my checklist (six conditions, seven Lows).
3. `09-design-final-engineering-lead.md` — the design being patched (sections the patch touches).
4. `11-founder-decision-tap-tiers-and-scope-clarification.md` — founder tier decision.

Settled by founder, not to be re-opened: Option A twelve-hour window for this change-group;
Option C deferred until the ceremony protocol exists; Tier 1 (kind 1/4/42) routine event signing
unattended within mandate and explicitly not card-gated in this change-group; card gates money,
authority changes and spawn-log writes.

## Progress log

| # | Step | State |
|---|------|-------|
| 0 | Checkpoint created | done |
| 1 | Read patch (13) in full — 824 lines | done |
| 2 | Read G2c verdict (12) in full — 400 lines | done |
| 3 | Read design (09) in full — 1,471 lines | done |
| 4 | Read founder decision (11) — 68 lines | done |
| 5 | Verify commitment member counts 9->12, credential 27 (design tables) | done |
| 6 | Verify PIN-6 grammar claim against AuthPage.tsx:615,653 and keygen.ts:62-64,133 | done |
| 7 | Six-condition closure assessment | done |
| 8 | Seven Low corrections | done |
| 9 | Regression check (anchored absent, prev_hash in digest, suspended outside terminal vocab, issuer-bound requires commitment) | done |
| 10 | Prepare-mode assessment (new auth surface / oracle / refuses authority writes) | done |
| 11 | Tier 1 ungated: present, accurate, uncontradicted | done |
| 12 | Write `14-security-verdict-g2d.md` | done |

## Outcome

Verdict written to `14-security-verdict-g2d.md` (276 lines): **APPROVE**. All six G2c conditions
closed; all seven Lows present; four regression points hold; the PIN-6 grammar correction is
confirmed and my own G2c example grammar is corrected; the prepare mode is assessed as a
group-scoped read, not an authority write or a signature oracle; Tier 1 is stated as ungated
in the operative sections, with two stale summaries named as R2. Implementation may open.
No blocking condition remains; R1–R4 are non-blocking G3 corrections.

## Findings so far

- All six G2c conditions are closed on the patch text; the load-bearing source citations were
  re-read and hold (AuthPage 615/653-655, keygen 62-64/133/19, 010:156/166/220/286/290/306-307,
  register-identity 238-261/769/873/881/898/990/1007, bunker 201, pin-gate 269-270/341,
  useNfc 159-166/180, tests 82/253).
- Commitment count: 09 §3.2 has nine rows; the patch's table has twelve; credential §8.5 has
  27 numbered rows, with the three added members at 5, 10 and 12. 9 + 3 = 12; 11 credential
  members + `commit_version` = 12. Correct.
- PIN-6: my G2c example `^vault:[0-9a-f]{64}$` was wrong. `derivedNpub` is a bech32 npub
  (63 chars, 58 after `npub1`); the pinned sample matches the patch's software grammar and
  fails both the hex grammar and the card grammar. The patch's correction is right; record
  the correction to my own verdict. Also record that SEC-G2-BM-45's "§7.11 row" was
  §8.5 row 22 — the patch's correction is right.
- Non-blocking residuals found: R1 (3d does not state the `not_after` equality or the
  future-`issued_at` bound that §8.6/tests assert; 30 min vs `05` §4.6.4's 5 min); R2 (two
  stale blanket Tier 1 statements at 09:1420 and 09:1448); R3 (SEC-G2-BM-43's "clear both
  columns" remedy is insufficient while `revocation_reason='superseded'`); R4 (prepare runs
  steps 1-6, so it does not enforce step 9's issuer equality; any active guardian/steward can
  prepare — a group-scoped read, not a write; also omits step 11 and does not record the rate
  limit).
- No child processes spawned.

## Child processes spawned

None. This task is read-only design review; no browsers, servers, or long-running processes.

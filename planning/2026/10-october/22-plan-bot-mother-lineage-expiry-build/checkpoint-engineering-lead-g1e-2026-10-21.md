# Checkpoint — Engineering Lead, Gate G1e (design patch)

**Session:** G1e design patch — close six blocking conditions from G2c security gate
**Plan id:** 2026-10-22 plan-bot-mother-lineage-expiry-build
**Started:** 2026-10-21
**Executor:** Engineering Lead (coordinator direct execution)

## Ordered steps

1. Create this checkpoint file.
2. Read `12-security-gate-verdict-g2c.md` in full — extract C-G2c-1..6 and SEC-G2-BM-43..49.
3. Read `11-founder-decision-tap-tiers-and-scope-clarification.md` in full — extract Tier 1 / Tier 2 definitions verbatim.
4. Read `09-design-final-engineering-lead.md` in full — locate every place the six conditions touch.
5. Verify the pre-existing registration PIN at `AuthPage.tsx:653-655` first-hand (C-G2c-6 claim check).
6. Verify commitment member count and every place it appears in the design.
7. Write `13-design-patch-engineering-lead.md`.
8. Self-check: all 6 conditions + 7 Lows covered; each with identifier, change, revised text/rule, QA-runnable test.
9. Report COMPLETED or INCOMPLETE-AT-STEP-N.

## Last completed step

STEP 9 — patch written and self-checked: `13-design-patch-engineering-lead.md` (824 lines). All six conditions and all seven Lows have an identifier, the change, the exact revised text or rule, and a QA-runnable test. Member count (9 → 12 commitment; 27 credential unchanged) stated with every occurrence in `09`. Tier 2 closed list stated. "What this patch did not change" stated. No code, migration, database, relay, `.env` or credential contact; no commit, branch or push.

## Verification performed

- Read `12` (400 lines), `11` (68 lines), `09` (1,471 lines) in full.
- Verified `AuthPage.tsx:615, 653-655`; `keygen.ts:19, 62-64, 133`; `pin-gate.ts:88-91, 259-271, 341`; `useNfc.tsx:159-166, 180`; `bunker.ts:201`; `register-identity.ts:238-261, 335, 439-445, 484-487, 769/881, 792-796, 806-809, 869-875, 898/1007, 967-970, 990, 1021-1094, 1061-1064, 1088`; `010:155-166, 281-307`; `05:624, 719`; `tests/lib/nfc-pin-gate.test.ts:82, 253`.
- Found the verdict's `^vault:[0-9a-f]{64}$` suggestion to be wrong for this tree (registration uid is `vault:` + bech32 npub) and corrected it with evidence.
- Found a second non-hex uid (`'default'`) in `useNfc.tsx:180` and scoped it.
- Found that a refresh cannot re-run `bot_bind`/`bot_delegate` (unique collision / supersession), so the patch specifies a read-only `prepare` mode.
- Found that `seam_share_commitment` was claimed as a commitment member but absent from §3.2's table; corrected the two sentences without adding a member.

## Notes / constraints observed

- Design only. No code, no migration file, no database/relay/.env/credential contact.
- No commit, branch or push.
- No banner lifted. Nothing G2c approved to be re-opened.

# Checkpoint — Engineering Lead, gate G1c

- Session: g1c-2026-10-21
- Plan: 2026/10-october/22-plan-bot-mother-lineage-expiry-build
- Executor: engineering-lead
- Mode: design only. No code, no migration file, no DB/relay/.env/credential contact, no commit/branch/push.

## Ordered steps

1. Create this checkpoint. (done)
2. Read `08-founder-decisions-and-n424-dual-use-scope.md` in full. (governs)
3. Read `06-security-design-verdict-g2b.md` in full. (K1–K11 primary checklist)
4. Read `05-design-revision-engineering-lead.md` in full. (revise, do not restart)
5. Read `02-security-design-verdict.md` in full. (C1–C12; do not regress)
6. Read `src/lib/nfc/pin-gate.ts` in full.
7. Read `src/lib/nfc/ntag424.ts` in full.
8. Read `src/lib/vault/vault.ts` around lines 636 and 1047 (verify `ots` absence).
9. Locate and read the delegated-authorisation sequence (`authorizeDelegatedRequest`) in full.
10. Read the existing credential envelope / lineage type definitions in full.
11. Read migration 014 (and 015 slot) + credential store to ground the D-2 index proposal.
12. Verify each claim I intend to make, with file+line.
13. Write `09-design-final-engineering-lead.md`.
14. Update this checkpoint's last-completed line.

## Last completed step

Step 12 — verification complete. Evidence gathered:
- 08, 06, 05, 02, 00, 04 read in full.
- `src/lib/nfc/pin-gate.ts` (349 lines) and `src/lib/nfc/ntag424.ts` (525) read in full.
- `src/lib/vault/vault.ts` regions 410-449, 553-597, 600-680, 820-891, 990-1079; confirmed
  `ots` absent at :636 and :1047, `storeOtsReceipt` -> 'ots' at :1005, getter drops 3 fields at :876-884.
- `src/lib/nip46/bunker.ts` (306) read in full; sequence at :156-201; duplicated comment :163-170.
- `src/lib/nip46/presence.ts` :65-77 (union spelled at :67 and :70).
- `satnamd/src/lib/nfcIssuer.ts` (123), `satnamd/src/lib/nfc/verifier.ts` (48),
  `satnamd/src/lib/vault/pinGate.ts` (29), `satnamd/src/lib/auth/pinVerifier.ts` (97) read in full.
- `database/migrations/010` delegated_authority block + line numbers; `014` in full (77 lines).
- `src/lib/ots/nip03.ts` in full; `nip26/verify.ts` parser + verifier; `nip98/verify.ts` :224-252;
  `nip26/construct.ts` :96-116.
- `tests/lib/nfc-pin-gate.test.ts` in full; `tests/lib/nip46-bunker.test.ts` grep of the 9 calls.
- `package.json` scripts + counts (21 prod / 22 dev, no typecheck); `check-invariants.mjs` S8/S9.
- Caller search: `createOperationToken` has one hook export and no consumer; `setCounterStore` has no caller.

Step 13 - wrote 09-design-final-engineering-lead.md (1471 lines, 148 KB): K1-K11 closed, three High findings closed, D-1 to D-4 implemented, C-6 designed, digest composition restated, diff/test/deferral plans revised. Step 14 - verified the file structure (18 sections, 11 K headings, 17 C-6 test rows) and that no file outside the planning folder was touched.

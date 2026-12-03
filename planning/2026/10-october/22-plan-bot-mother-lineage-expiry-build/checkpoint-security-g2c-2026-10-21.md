# Checkpoint — Security Gate G2c (2026-10-21)

Status: COMPLETE — verdict written.
Gate: G2c — decide whether Implementation may open.
Mode: Design review only. No code, no migration, no DB, no relay, no `.env`, no credential contact.

## Required read order — all read in full

1. [x] `11-founder-decision-tap-tiers-and-scope-clarification.md` (68 lines) — governs
2. [x] `09-design-final-engineering-lead.md` (1,471 lines)
3. [x] `06-security-design-verdict-g2b.md` (414 lines) — K1–K11 + 3 High findings
4. [x] `08-founder-decisions-and-n424-dual-use-scope.md` (116 lines)
5. [x] `00-work-order.md` (124 lines)
6. [x] `04-founder-decisions-and-architecture-amendment.md` (122 lines)

## Source verification performed (not taken from citations)

- `src/lib/nfc/pin-gate.ts` (349 lines, full): lockout tested at :132 before `_loadAttemptState` at :138; `createOperationToken` at :176 takes PIN and has no attempt accounting; `_deriveKey` returns `_deriveVerifier` (:250-252); `setupPin` persists attempt state (:113); `_persistAttemptState` writes truncated k1 blob + real k2 (:282-299); `_loadAttemptState` catch resets to zero (:309-312).
- `src/lib/nfc/ntag424.ts` (regions 100-459): `setCounterStore` (:133) has no caller; `verifySUNMessage` replay branch only when a floor exists (:239-247); decode little-endian (:319-322); `verifyOperationSignature` parses `publicKey` out of the signature envelope (:344-369); `verifySunCmac` exists in `cmac.ts:115`.
- `src/lib/vault/vault.ts`: `initialize` list at :636 and `exportEncryptedBackup` list at :1047 both nine elements, no `ots`; `storeOtsReceipt` writes `ots/` (:1005); `deriveNfcWrappingKey` = argon2id(pin, uid, m65536/t3/p4, dkLen32) (:423-428); `ARGON2_PARAMS` identical (:74); NFC unlock uses the 32-byte value directly as wrapping key (:586-593); `path` unsanitised (:512-514); `storeNfcKey` unvalidated (:829-840); pairing getter returns seven fields (:876-884).
- `netlify/functions/register-identity.ts` (regions 320-499, 755-1014): NIP-98 at :439-445; `requireActiveGuardianOrSteward` at :335-361; allowlist at :484-487; `bot_bind` role set adult/offspring (:303, :792); binding insert status active (:847); `role_grants.granted_by_pubkey: pubkey` (:873); `bot_delegate` token refusal (:923-934); delegatee lookup selects only id (:973-978); delegation insert `delegator_pubkey: pubkey` (:990).
- `database/migrations/010_bot_identity_and_delegation.sql` (130-359): binding columns — **no birthing-authority column**; `role` admits guardian/steward (:158); `delegated_authority` columns (:211-224); `idx_da_active` non-unique (:266-267); `role_grants` `granted_by_pubkey` + UNIQUE(group,subject,role) (:281-291).
- `src/lib/nip46/bunker.ts` (140-249): `authorizeRequest` presence, pairing expiry, `declaredMethods &&` skip, `signEventKinds &&` skip, `requestedKinds[0]` only, empty array allowed.
- `src/lib/nip46/presence.ts` (55-84): union spelled at :67 and :70.
- `src/lib/ots/nip03.ts` (60-100): `verifyAttestationBinding` structural only; no signature, no block height.
- `database/migrations/014_sign_event_audit_append_only.sql` (full): function + row trigger + statement TRUNCATE trigger, `restrict_violation`.
- `tests/lib/nip46-bunker.test.ts` (190-279): pinned empty-kinds test at :264-269; absent-expiry at :239-244.
- `package.json` (full): 21 prod deps, 22 dev; no `typecheck`; `test` = vitest watch; `lint` = tsc --noEmit.
- `05-design-revision-engineering-lead.md` (125-244, 600-719): `spawn_events` DDL; `se_terminal_status_vocab` includes 'suspended' at :205-207; pair index at :219-220; 05:719 keeps an `anchored` test bullet that 09 deletes.

## Findings summary

- Blocking: SEC-G2-BM-38 (High, unsigned window/status), -39 (High, tier gap), -40 (Medium, bot_authorize issuer + delegatee mismatch + rate limit), -41 (Medium, cross-member null fail-open), -42 (Medium, verification→signing handoff + ceremony-key seam), -50 (Medium, PIN-6 breaks the registration `vault:` uid).
- Non-blocking: -43 (supersede CHECK three-valued logic), -44 (K7 item 4 vs §11.3/§11.5), -45 (K9/K2 §12 vs §13 references), -46 (commitment member set/date rendering/genesis), -47 (PIN-5 over-claim), -48 (verifyOperationSignature/05 anchored bullet), -49 (carried -33 and -36).

## Verdict

APPROVE-WITH-CONDITIONS — 11/11 K conditions and 3/3 High findings genuinely closed; six conditions before Implementation opens.

## Artifact

`C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\10-october\22-plan-bot-mother-lineage-expiry-build\12-security-gate-verdict-g2c.md`

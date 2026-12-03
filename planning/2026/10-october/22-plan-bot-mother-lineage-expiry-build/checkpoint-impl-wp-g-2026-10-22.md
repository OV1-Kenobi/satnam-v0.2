# Checkpoint — Implementation slice WP-G (2026-10-22)

- Session: impl-wp-g-2026-10-22
- Plan ID: 22-plan-bot-mother-lineage-expiry-build
- Slice: WP-G — close out 008/009 readiness conditions C2–C5 and lift review banners on 008–011
- Specification: `planning/2026/10-october/22-plan-bot-mother-lineage-expiry-build/25-review-migrations-008-009-readiness.md`
- Founder decision surface: `.../24-founder-decision-surface-close-out.md` (Decision 1 = Option A, conditional on the 008/009 review)
- Executor: Implementation Agent (deepseek-v4.1-flash)

## Ordered step list

1. Read governance files (AGENTS.md, implementation-agent.md, engineering-lead.md, production-change-policy.md, agent-and-skill-security-policy.md)
2. Read specification review file 25 (findings SEC-G2-BM-59..-79, conditions C1–C5) and 24 (founder decision surface)
3. Read the four migration files 008–011 in full
4. Establish consumer facts from `satnamd` code (nfc_issuer id producer, key version column, card id/version derivation, share_id / groupPubkey, participant set, threshold semantics) — DO NOT GUESS
5. Read DEPLOYMENT.md:87, tests/database/migration-015.test.ts:171, tests/functions/register-identity-bot-actions.test.ts:18-22
6. Record baseline: `npm test -- --run`, `npm run lint`, `npm run build` (or record pre-existing state)
7. Back up 008, 009, 010, 011, DEPLOYMENT.md, migration-015.test.ts, register-identity-bot-actions.test.ts as `.bak-wpg-2026-10-22`; confirm `.gitignore` excludes `*.bak-*`
8. Task 1 — C2: six shape defects in 008 (findings 59, 60, 61, 62, 63, 65)
9. Task 2 — C3: correct the untrue enforcement comment (finding 64)
10. Task 3 — C4: four semantic defects in 009 (findings 72, 73, 74, 75)
11. Task 4 — C5: 009 re-run safety + missing REVOKE (findings 76, 77)
12. Task 5 — lift banners in 008, 009, 010, 011 (leave 015 untouched)
13. Task 6 — bring artifacts into line: migration-015.test.ts:171, register-identity-bot-actions.test.ts header, DEPLOYMENT.md:87
14. Write text assertions per fix (C2's six, C4's four), marker-present test, 015-still-bannered test
15. Verify: `npm test -- --run`, `npm run lint`, `npm run build` — record real tails and exit codes
16. Self-review diff against scope; stage only changed files; local commit referencing `22-plan-bot-mother-lineage-expiry-build WP-G`; report SHA

## Last completed step

Step 16 — COMMITTED. SHA `7601c2e793860d19189332428c49019a7270244f` (message references `22-plan-bot-mother-lineage-expiry-build WP-G`). 8 files, +516/−45. Verified in the commit: no change to 015, 012, 013, 014, 001-007; no change under `src/` or `netlify/`; backups remain ignored (not staged, not tracked).

### Step 15 verification detail (run on the committed content)

- `npm test -- --run` → exit 0. Tail: `Test Files 79 passed | 1 skipped (80)`, `Tests 2104 passed | 3 skipped (2107)`. Baseline was 78 files / 2087 tests; the delta is the new 17-test file, no test removed or weakened.
- `npm run lint` (`tsc --noEmit`) → exit 2, with exactly ONE error line: `src/lib/authority/to-w3c-vc.ts(13,42): error TS2307: Cannot find module './types.js' or its corresponding type declarations.` This is the same single error as the pre-edit baseline (recorded at Step 6), in an untracked file outside this slice. My slice adds no type error; `tsconfig.json` includes only `src`, `types`, `netlify`, so no test or migration change can contribute one.
- `npm run build` (`tsc && vite build`) → exit 2, identical single error; `vite build` never runs behind the failing `tsc`. Same pre-existing cause.

## Detail of completed work

Backups created (`.bak-wpg-2026-10-22`) for: 008, 009, 010, 011, docs/DEPLOYMENT.md, tests/database/migration-015.test.ts, tests/functions/register-identity-bot-actions.test.ts. `.gitignore:24` (`*.bak-*`) confirmed by `git check-ignore`.

Task 1 (C2, 008):
- 59: `nfc_issuer.id` → `text PRIMARY KEY` (consumer: `nfc-issuer-${pubkey.slice(0,16)}` at satnamd/src/index.ts issuer-init) + `nfi_id_shape` CHECK.
- 60: `ver int NOT NULL DEFAULT 1` (consumer: `ver: stored.ver`; `loadIssuerKey(): { ver: number }`; seal.ts seeds 1, rejects < 1) + `nfi_ver_positive`.
- 61: `group_id uuid REFERENCES groups(id) ON DELETE CASCADE` (consumer: groups.id uuid in 002; 010 precedent) — kept NULLABLE because the daemon card record carries no group.
- 62: `UNIQUE (uid, version)` → `UNIQUE (uid)` (consumer: deriveCardId takes no version; wipe rewrites the same id in place with version+1).
- 63: `last_ctr int NOT NULL DEFAULT 0` + `nfc_last_ctr_non_negative`.
- 65: named guards `nfi_pubkey_hex`, `nfc_id_shape`, `nfc_uid_hex`, `nfc_owner_pubkey_hex`, `nfc_owner_pubkey_not_key_material`.
- Added `Depends on: 002` header line (the new FK creates a real ordering dependency).

Task 2 (C3, 008): COMMENT ON TABLE nfc_cards rewritten — states the database does NOT enforce monotonicity, names the Vault compare-and-set and the client Web Lock, and states the future writer's obligation.

Task 3 (C4, 009):
- 72: `fmb_threshold_at_least_two CHECK (threshold >= 2)` (consumer: ceremony.ts throws below 2).
- 73: PK `group_pubkey` (consumer: BfProfile.groupPubkey, vault paths keyed by groupPubkey); share_id removed; stale comment removed.
- 74: `total_shares int NOT NULL` (code field totalShares) + `participant_pubkeys text[] NOT NULL DEFAULT '{}'`; no array/count equality CHECK because the DKG path sets participants [] with totalShares populated.
- 75: `status active|revoked` + `revoked_at` + `fmb_status_valid` + `fmb_revoked_at_required`; `ON DELETE SET NULL` → `ON DELETE RESTRICT`.

Task 4 (C5, 009): `DROP CONSTRAINT IF EXISTS` guards retained on all 5 ADDs (verified by test); `DROP POLICY IF EXISTS fmb_service_only` added before CREATE POLICY; `REVOKE ALL ON TABLE frost_mfa_bindings FROM anon, authenticated;` added (service_role excluded). No trigger exists in 009, so no CREATE TRIGGER to guard.

Task 5: identical approval marker in 008/009/010/011 replacing the banner lines; 015 untouched.

Task 6: migration-015.test.ts banner assertion flipped to the marker; register-identity-bot-actions.test.ts header comment and Condition 10 test updated (code constant unchanged, still false); DEPLOYMENT.md:85 list loses 009 (now re-run safe) and :87 rewritten (lift + C1 + 015 still held).

## Consumer facts established from code (all read, not assumed)

- `satnamd/src/index.ts` POST /nfc/issuer/init: `const id = \`nfc-issuer-${pubkey.slice(0, 16)}\`` — 27-char text; response `{ ok, id, pubkey, ver: stored.ver }`.
- `satnamd/src/lib/registrar.ts`: `getRegistrarPubkey()` returns `getPublicKey()` → 64 lowercase hex.
- `satnamd/src/lib/nfc/verifier.ts:26`: `loadIssuerKey(): Promise<{ ok: true; key; ver: number }>`; counter state `{ lastCtr: number; version: number; state; uid }` (line 27).
- `satnamd/src/lib/vault/seal.ts`: `ver: 1` on seal; `parseEnvelope` rejects `ver < 1`. `vault/index.ts` `storeIssuerKey` returns `envelope.ver`; `rotateSecret` increments it.
- `satnamd/src/lib/nfcIssuer.ts` `deriveCardId`/`deriveCardKeys`: id = PRF(issuerKey, 0x2d003f7b || uid)[:16 hex], NO version input; `version` used only for the card key.
- `satnamd/src/index.ts` POST /nfc/provision: uid validated `^[0-9a-f]{14}$` (line 464); POST /nfc/wipe/:id rewrites the SAME id in place with `version + 1` (lines 566-576); card id validated `^[0-9a-f]{16}$` (lines 550, 584).
- `src/lib/frost/types.ts`: `BfProfile.groupPubkey`, `threshold`, `totalShares`, `participants: string[]` (share-index order); `BfShare.groupPubkey`.
- `src/lib/frost/vault-storage.ts`: storage keyed by `groupPubkey` (`frost/{groupPubkey}.bfprofile` / `.bfshare`); no share_id producer anywhere.
- `src/lib/frost/ceremony.ts:309-311` and `:483-485`: `threshold < 2` throws 'FROST threshold must be at least 2'; `participants.length < threshold` throws. Line 450 (DKG finalize): `participants: []` with `totalShares: group.members.length` — so no equality CHECK between the array length and total_shares is valid.

Read: DEPLOYMENT.md:60-119; tests/database/migration-015.test.ts; tests/functions/register-identity-bot-actions.test.ts (header + Condition 10 block); 007 (REVOKE precedent); 012 (DO-block guard precedent); 013 (DROP POLICY IF EXISTS precedent, C1 statements); 014 (DROP TRIGGER IF EXISTS precedent); 002 (groups.id uuid, pubkey CHECKs).
`.gitignore:24` = `*.bak-*`; `git check-ignore` confirms the backup names are excluded.

## Child process manifest (spawn-and-reap)

- No long-running process spawned. `npm test`, `npm run lint`, `npm run build`, `npx vitest` are short-lived and exited; nothing to reap.

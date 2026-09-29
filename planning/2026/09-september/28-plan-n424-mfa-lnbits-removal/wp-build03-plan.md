---
type: plan
date: 2026-09-28
project: n424-mfa-lnbits-removal
status: draft
tags: [satnamd, build-plan, issuer, nfc, wp-build-03, vault, n424, rate-limit]
---

# WP-BUILD-03 — Issuer mounts wiring (init, provision, scan with atomic counter plus replay rejection, wipe, backup) behind flags (verbatim change-group implementation plan)

Marker: WP-BUILD-03-PLAN-2026-09-28.

This is the verbatim WP-BUILD-03 change-group plan. Scope authority is Section 5 WP-BUILD-03 of the approved build plan at `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-satnamd-build-plan.md` (marker WP-SATNAMD-BUILD-PLAN-2026-09-28), the WP-BUILD-03 verdict and conditions of the plan-level security review at `...\wp-satnamd-build-plan-secreview.md` (marker WP-SATNAMD-BUILD-PLAN-SECREVIEW-2026-09-28), the founder dry-run correction addendum at `...\dry-run-correction-addendum.md` (build order item 4: "Issuer wiring: init, provision, scan with atomic counter plus replay rejection, wipe, backup, all behind real auth and rate limits. Provision never returns raw card keys"), the PRD endpoint table at `C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\09-september\27-prd-n424-mfa\PRD-N424-MFA-Mobile-Signing.md` Section 5 (read via `git show ad39d7a:...`; the endpoint table is the endpoint authority), and the WP-BUILD-02 implementation security verdict at `...\wp-build02-sec-verdict.md` (marker WP-BUILD-02-SEC-VERDICT-2026-09-28) whose two Low carries SEC-WPB2-01 (revoke-mark fail-closed handling) and SEC-WPB2-02 (log-whitelist audit) attach to this package and are folded into Steps 1 and 4. The Vault module at commit `563a89616a86804c6d197efe4fa312f608fb2ed7` is the foundation this package wires; its exact function signatures are cited in Section 6 so the implementer wires to real APIs and never re-implements them. Founder-directed package start confirmed in the current task: this plan is produced verbatim; plan only, no code edits, no commit, no push, no install, no live contact, `.env` never opened.

## 1. Objective

Wire the five issuer surfaces in `C:\Users\ov1kn\satnamd` behind an explicit default-off flag with bearer authentication (four management routes) plus SUN-cryptographic authentication with rate limiting and replay rejection (scan), real AES-CMAC key derivation, the Vault's monotonic counter handle for atomic replay rejection, fail-closed behavior on every path, and the two WP-BUILD-02 Low carries folded in: SEC-WPB2-01 (a corrupt revoke-mark file must DENY release, never release) and SEC-WPB2-02 (release-path catches log a fixed reason set, never raw `error.message`). Provision never returns raw card keys. Scan enforces `ctr > lastCtr` atomically via the Vault counter and rejects replay with a named deny. Wipe resets card state and increments the card version. Backup stores an opaque client-side-encrypted blob the server cannot decrypt. Every sketched TODO in `nfcIssuer.ts` (the commented mounts and the `verifyScanStub` length-only stub) is resolved as NEW code — the commented sketches are never uncommented directly.

Request class: Security-sensitive (new authenticated surfaces, key-derivation path, counter persistence, backup descriptor) within an already security-reviewed build plan. Minimum flow retained: change plan + Security review of this plan + founder scope decisions (Section 14) before implementation dispatch.

## 2. Inputs used (evidence)

All reads were read-only. `.env` was never opened. No code was edited, no install ran, no live surface was contacted.

- `wp-satnamd-build-plan.md` (291 lines, full) — WP-BUILD-03 scope, allow-list, tasks, exit gate, rollback, founder gates. WP-BUILD-03 tasks: init creates issuer-key reference returning identifier plus version only, never key material; provision derives K0-K4 server-side returning non-secret card profile only, never raw card keys; scan verifies SUN plus atomic counter monotonicity returning accept or named deny with stale on replay; wipe revokes capability plus mandate plus session plus card profile; backup exports wrapped descriptor only; all five behind Bearer plus flags with input validation (uid hex), per-route rate limiting, 400/401/403/404/409/429/502 semantics matching pay/sign conventions.
- `wp-satnamd-build-plan-secreview.md` (85 lines, full) — WP-BUILD-03 verdict APPROVED-WITH-CONDITIONS; conditions: init returns identifier plus version only; provision returns non-secret profile only; scan enforces atomic counter monotonicity with stale on replay; wipe revokes capability plus mandate plus session plus card profile; backup exports wrapped descriptor only; flag-default-off boot log plus 429 evidence attached; issuer-key creation never in this package (see Section 14 D2 for the task-vs-plan conflict and resolution); hardware tap drill stays deferred.
- `dry-run-correction-addendum.md` (46 lines, full) — item 4: "Issuer wiring: init, provision, scan with atomic counter plus replay rejection, wipe, backup, all behind real auth and rate limits. Provision never returns raw card keys." Stub rule: a stub is allowed only at the external-boundary seam; the issuer logic itself is real.
- `wp-build02-sec-verdict.md` (135 lines, full) — VERIFIED-WITH-CONDITIONS on `563a896`; SEC-WPB2-01 Low: `isRevoked()` returns false on ANY error, so a corrupt mark releases with a correct PIN; remediation: treat non-ENOENT mark-read errors as revoked/blocked (fail closed) with a distinct `reason=revoke_mark_corrupt` log and a corrupt-mark denial test. SEC-WPB2-02 Low: generic catch in `releaseWithPin` logs `error.message`; remediation: continue the log-whitelist audit, prefer the fixed reason set. Both fold into this package (Steps 1, 4).
- `wp-build02-impl-report.md` (162 lines, full) — the vault module (directory of five files) replaced the single-file `src/lib/vault.ts`; `initVault()`/`createVault()` are the single import surface; `nfc/issuer.key` sealed via `storeIssuerKey` with `createOnly` (second store → `{ ok:false, reason:"exists" }`).
- PRD Section 5 endpoint table (full PRD, 141 lines, via `git show ad39d7a:...`) — `POST /nfc/issuer/init` (auth NIP-98 guardian, body `{}`, returns `{ id, pubkey }`, generates IssuerKey → `nfc/issuer.key` Vault, once, fail if exists); `POST /nfc/provision` (auth NIP-98, body `{ uid: "04..", version?: number }`, returns `{ id, uid, version, k0..k4 (hex), uri, state }`); `GET /api/nfc/scan?p=<32hex>&c=<16hex>` (auth none/SUN, returns `{ ok, uid, id, ctr, lastCtr }` or `{ ok:false, reason }`, decrypt `p` with K1 AES, check `0xc7`, verify `c` CMAC(K2), enforce `ctr > lastCtr`); `POST /nfc/backup/{id}` (auth NIP-98 + tap+PIN, body `{ encBlob }`, stores `nfc_backups.enc_blob`, client-side AES-GCM, NOT server-decryptable); `POST /nfc/wipe/{id}` (auth NIP-98 + tap, body `{}`, returns `{ ok, newVersion }`, ResetCard + increment version, state=reset, new K0..K4 on next provision same UID). Crypto note: `prfCmac(key,msg)` = AES-CMAC via `@noble/ciphers`; Keys 16B; IssuerKey never leaves Vault.
- `C:\Users\ov1kn\satnamd\src\lib\nfcIssuer.ts` (45 lines) — real `cmac` import from `@noble/ciphers/aes.js` (WP-BUILD-01); `prfCmac`, `generateIssuerKey`, `deriveCardKeys` (CardKey = CMAC(IssuerKey, 0x2d003f75 ‖ uid ‖ le(version)); K0 = CMAC(CardKey, 0x2d003f76); K1 = CMAC(IssuerKey, 0x2d003f77); K2 = CMAC(CardKey, 0x2d003f78); K3 = CMAC(CardKey, 0x2d003f79); K4 = CMAC(CardKey, 0x2d003f7a); id = CMAC(IssuerKey, 0x2d003f7b ‖ uid) hex slice 0..16); `verifyScanStub` (length-only) at lines 34-39; commented Express mounts at lines 41-44.
- `C:\Users\ov1kn\satnamd\src\lib\vault\index.ts` (197 lines) — public Vault client; exact signatures in Section 6; `isRevoked` (lines 63-74) is the SEC-WPB2-01 site; `releaseWithPin` catch at line 102 is the SEC-WPB2-02 site; `advanceCounter` delegates to `atomicIncrementCounter`.
- `C:\Users\ov1kn\satnamd\src\lib\vault\storage.ts` (161 lines) — `atomicIncrementCounter` (lines 133-160) seals `{ lastCtr: expectedNext }` on advance (drops any other field — integration hazard fixed in Step 2); temp+rename single-instance atomicity; `readVaultFile`/`writeVaultFile`/`vaultPathExists`/`removeVaultFile`/`initVaultRoot`.
- `C:\Users\ov1kn\satnamd\src\lib\vault\paths.ts` (61 lines) — `issuerKeyPath()` → `nfc/issuer.key`; `cardPath(id)` → `nfc/cards/{id}.json`; `counterPath(id)` → `nfc/counters/{id}.json`; `backupPath(id)` → `nfc/backups/{id}.json`; `agentNsecPath(label)`; `assertSafeRelativePath(rel)`; card id `/^[0-9a-f]{16}$/`.
- `C:\Users\ov1kn\satnamd\src\lib\vault\seal.ts` (87 lines) — `seal(secret, aad, key): SealedEnvelope`, `unseal(envelope, aad, key): Uint8Array`, `parseEnvelope(json)`, `UnsealError` carrying only `unseal_failed`; XChaCha20-Poly1305, path-bound AAD.
- `C:\Users\ov1kn\satnamd\src\lib\vault\pinGate.ts` (29 lines) — `requirePinRelease(pin, bucketKey): Promise<PinGateResult>` wrapping `verifyPin`.
- `C:\Users\ov1kn\satnamd\src\index.ts` (419 lines) — 13 live routes (GET /health; POST /agent/nfc-challenge; POST /agent/activate; POST /agent/sign; POST /agent/bunker/connect; GET /capability/:sessionId; POST /capability/:sessionId/revoke; POST /mandate; GET /mandate/:mandateId; GET /mandate/agent/:agentPubkey; POST /mandate/:mandateId/revoke; POST /agent/pay; GET /agent/pay/preview); `requireBearer` at lines 28-35 (401 `invalid_or_missing_bearer` on mismatch); `app.use(cors())` at line 18 (allow-all; F-SEC-05 is WP-BUILD-06 remit, untouched here); `express.json({ limit: "64kb" })` at line 19 (covers the issuer JSON bodies); `const vault = await initVault()` inside `async function main()` at line 393 (fail-closed FATAL exit 1 on failure); commented mount markers at lines 417-419 (replaced by real mounts in Step 4, never uncommented).
- `C:\Users\ov1kn\satnamd\src\lib\config.ts` (57 lines) — fail-closed env (`requireToken`, `requireHexEnv`, `requirePinHash`, `requireHexEnvAny`); `SATNAMD_VAULT_KEY` 32-byte hex required; `vaultRoot` default `data/vault` under cwd. No edit in this package (flag and scan-base are read directly from `process.env` in Step 3/4 to keep config.ts out of the allow-list).
- `C:\Users\ov1kn\satnamd\src\lib\auth\pinVerifier.ts` (97 lines) — `verifyPin(pin, bucketKey)`, 5-try/5-min lockout, Map bucket + window + GC interval. This is the "existing rate-limit pattern" the issuer rate limiter reuses (Step 3).
- `C:\Users\ov1kn\satnamd\src\lib\nfc\challenge.ts` (75 lines) — challenge store; scan is p/c-based (PRD), NOT challenge-based; no edit expected (allowed by the build-plan allow-list, no change planned).
- `C:\Users\ov1kn\satnamd\src\lib\nfc\verifier.ts` (60 lines) — HMAC demo simulation for `/agent/activate`; untouched by this package (real SUN migration for the agent flow is separate/future).
- `C:\Users\ov1kn\satnamd\src\lib\capability.ts` — `revokeCapability(sessionId: string): boolean` (line 98). `C:\Users\ov1kn\satnamd\src\lib\mandate.ts` — `revokeMandate(mandateId: string): boolean` (line 193). Wipe uses both (Step 4).
- `C:\Users\ov1kn\satnamd\tests\` listing — 11 files including `wp06-vault-custody.test.ts` (404 lines, temp-root fake vault conventions: `mkdtemp` + `TEST_KEY = hexToBytes("ee".repeat(32))` + `TEST_PIN_HASH` mutation in `beforeEach` + `_clearPinBucketsForTests()` + the spawn-boot pattern) and `wp06-fail-closed-boot.test.ts` (spawn `src/index.ts` with env overrides). New mount tests use the same conventions (Step 5).
- `C:\Users\ov1kn\satnamd\tests\setup-env.ts` (12 lines) — synthetic test env; NO edit in this package (mount tests spawn with explicit env like the boot tests; unit tests pass keys as parameters).
- `C:\Users\ov1kn\satnamd\package.json` (43 lines) — `@noble/ciphers` pinned exact `2.1.1`; no supertest (HTTP tests use the spawn+fetch pattern, Node 20 global fetch); scripts `type-check = tsc --noEmit`, `test = vitest run`.
- `C:\Users\ov1kn\satnamd\node_modules\@noble\ciphers\aes.d.ts` (231 lines, full) — verified exports: `ecb((key, opts?: BlockOpts) => CipherWithOutput) & { blockSize }` with `BlockOpts = { disablePadding?: boolean }`; `cmac((key, message) => Uint8Array)`; NO exported raw AES block-cipher factory in 2.1.1 (the single-block AES-128 decrypt of `p` uses `ecb(k1, { disablePadding: true }).decrypt(block)` on exactly one 16-byte block).
- Git read-only checks at `C:\Users\ov1kn\satnamd` — HEAD `563a89616a86804c6d197efe4fa312f608fb2ed7` (WP-BUILD-02 boundary commit), chain `6fcc14f` → `b977e4c` → `5ff48e3` → `c7c82f6` → `171043a` (WP-BUILD-01) → `563a896`; working tree clean of tracked modifications; only the ten `.bak-vault-2026-09-28` snapshots untracked (never staged; Standard F close-out governs). Verified 2026-09-28 (see Section 15).

Baseline gates are taken as extended, not re-proved (per build plan Section 12 assumption): local tsc exit 0; vitest 123 passed / 1 skipped across 9 files (per WP-BUILD-02 sec verdict own run) including the WP-BUILD-01 RFC 4493 vector file. Gate re-run at implementation start is RV-1 (Section 16).

## 3. Scope

Included (this package):

- `src/lib/nfcIssuer.ts` rewrite: remove `verifyScanStub` and the commented mounts; add real SUN scan verification (`parseScanPayload`, `verifyScanMac`, `deriveCardId`) using `ecb` + `cmac` from the installed noble-ciphers 2.1.1; add the in-process rate limiter reusing the pinVerifier Map-bucket-window pattern; add the scan-base constant. All real crypto; no stub logic behind the seam.
- `src/index.ts` issuer mounts: five routes behind the `SATNAMD_ENABLE_ISSUER` flag (default off), four behind `requireBearer`, scan SUN-authenticated, with the 400/401/403/404/409/429/502 semantics mapped in Section 8; flag-default-off boot log.
- `src/lib/vault/index.ts` edits: SEC-WPB2-01 fail-closed `isRevoked`; SEC-WPB2-02 fixed-reason catch; new server-side read `loadIssuerKey()`; new `getCounterState(id)`; new `clearRevokeMark(rel)` (vault-path additions justified in Section 5).
- `src/lib/vault/storage.ts` edit: `atomicIncrementCounter` preserves extra sealed fields (version/state/uid) when advancing.
- New `tests/wp06-issuer-mounts.test.ts`.

Explicitly out of scope (each deferred to its named follow-up):

- Birth wiring (`POST /bot-mother/birth`, NIP-98 mother verification, per-mother 10/hr, NIP-26 delegation, mirror receipt) — WP-BUILD-04. NIP-98 guardian auth on issuer routes is likewise NOT introduced here (Section 7).
- CLINK rail: no CLINK protocol client, no `clink-sdk` install, no rail wiring (pay stays fail-closed per F-SEC-01 as already landed).
- Hardware: real NFC tags, real tap, PN532, Web NFC, NDEF writing, real NTAG424 hardware conformance of the SUN layout — deferred to the named hardware drill authorization (RV-5). This package implements and vector-tests the server-side SUN contract only.
- Live secrets: no real issuer key is created, imported, exported, or backed up under production ceremony semantics (AUTH-ISSUER-KEY). The init endpoint's local 16-byte generated key is scoped and flagged in Section 14 D2.
- Deploy: no deployment, migration, merge, push, or production configuration change.
- `config.ts`: no edit (flag/scan-base read from `process.env` in Step 3/4).
- `verifier.ts`, `challenge.ts`, `pinVerifier.ts`, `botMother.ts`, `paymentBroker.ts`, `capability.ts`, `mandate.ts`, `registrar.ts`, `bunker.ts`, `signerProxy.ts`, `strfry.ts`: no edits (revoke helpers are imported, not modified).
- Supabase mirror rows (`nfc_issuer`, `nfc_cards`, `nfc_backups`, `frost_mfa_bindings`), migrations, and the PRD's Supabase schema: not in this package (satnamd has no Supabase wiring here; any schema change requires an ADR plus separate authorization).
- CORS allow-all (F-SEC-05), global route throttling beyond the issuer routes (F-SEC-06 remainder), pinning of the remaining caret-float deps (F-SEC-08), mock-removal already landed (F-SEC-01/02), log preimage removal (F-SEC-12) — WP-BUILD-06 remit.
- FROSTR tag bindings, wrapping-PIN holders, threshold revoke across birthed shares — design records only, out of this package.

## 4. Exact file allow-list (every path justified)

Implementation dispatches may touch ONLY these paths. Any other path requires a plan revision and stops under production-change stop conditions. The build-plan WP-BUILD-03 allow-list named `src/lib/vault.ts`; per the founder-approved WP-BUILD-02 module-directory amendment, the vault's files live at `src/lib/vault/*` and the two files edited here are the two that require it.

| # | Path | Action | Justification |
|---|---|---|---|
| 1 | `C:\Users\ov1kn\satnamd\src\lib\nfcIssuer.ts` | edit | The issuer crypto core the build plan names. Replace `verifyScanStub` with real SUN verify (`parseScanPayload`, `verifyScanMac`, `deriveCardId`); add the rate limiter and scan-base constant; delete the commented mounts (they move to real mounts in index.ts). |
| 2 | `C:\Users\ov1kn\satnamd\src\index.ts` | edit | Route mounts per build plan ("index.ts wiring"). Five issuer routes behind the flag inside `main()` after `const vault = await initVault()` (routes need the vault handle); four behind the existing `requireBearer`; flag-default-off log. |
| 3 | `C:\Users\ov1kn\satnamd\src\lib\vault\index.ts` | edit | SEC-WPB2-01 fail-closed `isRevoked` (non-ENOENT mark errors block release) + SEC-WPB2-02 fixed-reason catch; new server-side `loadIssuerKey()` (provision/scan need the issuer key internally; the PIN-gated `releaseIssuerKey` is for callers and cannot be used by the daemon); new `getCounterState(id)` (scan needs the card version to derive K2; wipe needs version/uid/state); new `clearRevokeMark(rel)` (wipe marks the old card profile revoked; re-provision must clear the mark so the new profile is releasable). All four are additive to the existing public surface; none weakens the PIN-gated release path. |
| 4 | `C:\Users\ov1kn\satnamd\src\lib\vault\storage.ts` | edit | `atomicIncrementCounter` currently seals `{ lastCtr: expectedNext }` on advance, which would ERASE the `version`/`state`/`uid` fields the counter file must carry for version-aware K2 derivation and the wipe→re-provision lifecycle. Fix: preserve parsed fields with a spread. |
| 5 | `C:\Users\ov1kn\satnamd\src\lib\nfc\challenge.ts` | no-change expected | Permitted by the build-plan WP-BUILD-03 allow-list. Scan is p/c-based (PRD), not challenge-based; no edit is planned. If an edit becomes necessary it must be justified in the implementation report before touching. |
| 6 | `C:\Users\ov1kn\satnamd\src\lib\auth\pinVerifier.ts` | no-change expected | Permitted by the build-plan allow-list. The issuer rate limiter REUSES its Map-bucket-window pattern (Step 3) but lives in nfcIssuer.ts; no edit planned. Any required edit must be justified in the implementation report. |
| 7 | `C:\Users\ov1kn\satnamd\tests\wp06-issuer-mounts.test.ts` | new | Mount test file per build plan naming: unit tests (rate limiter, SUN vectors, corrupt-mark denial, counter preserve-fields) + HTTP spawn tests (init-twice-409, provision-never-returns-keys, scan accept/replay, 429, flag-off 404). Synthetic secrets only. |

Invariants enforced across every file: no raw card key (k0..k4) and no issuer key byte is ever returned by any route; no secret VALUE is written to any response, log, or error (logs carry 8-char prefixes and fixed reasons); the Vault's existing seal/storage/monotonic-counter APIs are USED, never re-implemented; no new dependency is introduced by this package.

## 5. Vault-path additions (justified) and exact existing signatures to wire to

### 5.1 Exact existing signatures (verified on disk at commit `563a896`; the implementer wires to THESE)

From `src/lib/vault/index.ts`:

- `export type Vault = { root: string; storeSecret(...); releaseWithPin(...); storeIssuerKey(...); releaseIssuerKey(...); storeCardObject(...); releaseCardObject(...); storeNsec(...); releaseNsec(...); getCounter(...); advanceCounter(...); revokeMark(...); isRevoked(...); rotateSecret(...) }` (lines 29-44)
- `export async function createVault(opts: { root: string; key: Uint8Array }): Promise<Vault>` (line 46)
- `export async function initVault(): Promise<Vault>` → `createVault({ root: config.vaultRoot, key: hexToBytes(config.vaultKey) })` (lines 195-197)
- `storeSecret(rel: string, secret: Uint8Array, opts?: { createOnly?: boolean }): Promise<{ ok: true; path: string; ver: number } | { ok: false; reason: string }>` (line 31; impl 51)
- `releaseWithPin(rel: string, pin: string, bucketKey: string): Promise<{ ok: true; secret: Uint8Array; ver: number } | { ok: false; reason: string; retryAfterMs?: number; attemptsLeft?: number }>` (line 32; impl 76)
- `storeIssuerKey(key: Uint8Array): Promise<StoreResult>` — `createOnly: true`; second store → `{ ok: false, reason: "exists" }` (line 33; impl 107)
- `releaseIssuerKey(pin: string, bucketKey: string): Promise<ReleaseResult>` (line 34; impl 111)
- `storeCardObject(id: string, cardJson: string): Promise<StoreResult>` (line 35; impl 115)
- `releaseCardObject(id: string, pin: string, bucketKey: string): Promise<ReleaseResult>` (line 36; impl 119)
- `getCounter(id: string): Promise<number | null>` (line 39; impl 132)
- `advanceCounter(id: string, nextCtr: number): Promise<{ ok: true; value: number } | { ok: false; reason: "stale" | "not_found" | "invalid" | "unseal_failed" }>` (line 40; impl 145 → `atomicIncrementCounter`)
- `revokeMark(rel: string, reason: string, by: string): Promise<{ ok: true } | { ok: false; reason: string }>` (line 41; impl 149)
- `isRevoked(rel: string): Promise<boolean>` (line 42; impl 63-74 — SEC-WPB2-01 edit site)
- `rotateSecret(rel: string, newSecret: Uint8Array): Promise<{ ok: true; ver: number } | { ok: false; reason: string }>` (line 43; impl 163)

From `src/lib/vault/storage.ts`:

- `atomicIncrementCounter(storage: VaultStorage & { key: Uint8Array }, rel: string, expectedNext: number): Promise<{ ok: true; value: number } | { ok: false; reason: "stale" | "not_found" | "invalid" | "unseal_failed" }>` (line 133; impl 133-160 — Step 2 edit site: line 158 seals `{ lastCtr: expectedNext }`)
- `writeVaultFile(storage, rel, data: Uint8Array, opts?: { createOnly?: boolean }): Promise<void>`; `readVaultFile(storage, rel): Promise<Uint8Array>`; `vaultPathExists(storage, rel): Promise<boolean>`; `removeVaultFile(storage, rel): Promise<void>`; `initVaultRoot(root: string): Promise<VaultStorage>` (lines 22, 66, 95, 103, 113)

From `src/lib/vault/seal.ts`:

- `seal(secret: Uint8Array, aad: string, key: Uint8Array): SealedEnvelope` (line 35); `unseal(envelope: SealedEnvelope, aad: string, key: Uint8Array): Uint8Array` (line 49); `parseEnvelope(json: string): SealedEnvelope` (line 64); `UnsealError` carries only `reason: "unseal_failed"` (line 27)

From `src/lib/vault/paths.ts`:

- `issuerKeyPath(): string` → `"nfc/issuer.key"`; `cardPath(id): string` → `nfc/cards/${id}.json`; `counterPath(id): string` → `nfc/counters/${id}.json`; `backupPath(id): string` → `nfc/backups/${id}.json`; `agentNsecPath(label): string`; `assertSafeRelativePath(rel): void` (id regex `/^[0-9a-f]{16}$/`)

From `src/lib/vault/pinGate.ts`: `requirePinRelease(pin: string, bucketKey: string): Promise<PinGateResult>` (line 23). From `src/lib/auth/pinVerifier.ts`: `verifyPin(pin: string, bucketKey: string): Promise<PinVerifyResult>` (line 48).

From `src/lib/nfcIssuer.ts`: `generateIssuerKey(): IssuerKey` (line 19); `deriveCardKeys(issuerKey: IssuerKey, uid: Uint8Array, version = 0): CardKeys` (line 21); `prfCmac(key, msg)` = `cmac(key, msg)` (line 13).

From `src/index.ts`: `requireBearer(req, res, next)` (lines 28-35). From `src/lib/capability.ts`: `revokeCapability(sessionId: string): boolean` (line 98). From `src/lib/mandate.ts`: `revokeMandate(mandateId: string): boolean` (line 193). From `@noble/ciphers/aes.js` (installed 2.1.1): `ecb(key: Uint8Array, opts?: { disablePadding?: boolean }) => CipherWithOutput` (blockSize 16); `cmac(key: Uint8Array, message: Uint8Array): Uint8Array`.

### 5.2 New vault public-surface additions (Step 1; justified)

| Addition | Signature | Why |
|---|---|---|
| `loadIssuerKey` | `loadIssuerKey(): Promise<{ ok: true; key: Uint8Array; ver: number } | { ok: false; reason: "revoked" | "not_found" | "unseal_failed" }>` | Provision and scan must derive keys server-side. The PIN-gated `releaseIssuerKey` cannot be used by the daemon (the PIN is a human secret). `loadIssuerKey` is the server-side read: checks `isRevoked` first (fail closed), reads+unseals on demand, returns bytes to the CALLING ROUTE ONLY — no route ever returns them. It preserves the custody model: release-to-callers stays PIN-gated; internal use is the vault's purpose. |
| `getCounterState` | `getCounterState(id: string): Promise<{ lastCtr: number; version: number; state: string; uid: string } | null>` | Scan needs the card version to derive K2 (cardKey = CMAC(IssuerKey, 0x2d003f75 ‖ uid ‖ le(version))); wipe needs version+uid+state to increment and rewrite. Counter file shape becomes `{ lastCtr, version, state, uid }` (PRD's `{ lastCtr: number }` extended — Section 14 D4). Strict parse: any deviation → `null` → route denies (fail closed). |
| `clearRevokeMark` | `clearRevokeMark(rel: string): Promise<{ ok: true } | { ok: false; reason: string }>` | Wipe marks the old card profile revoked (build-plan requirement). Re-provision of the same id must clear the mark or the NEW profile would be permanently release-blocked. Uses existing `removeVaultFile`; only meaningful at provision time behind bearer on a card in `reset` state. |

No other vault API changes. `getCounter`, `advanceCounter`, `revokeMark`, `isRevoked`, `rotateSecret`, `storeSecret`, `storeCardObject` keep their exact existing shapes.

### 5.3 Counter-file contract (extended PRD shape)

`nfc/counters/{id}.json` plaintext = `{ "lastCtr": number, "version": number, "state": "configured" | "reset", "uid": "<14-hex>" }`, sealed at rest with `aad = counterPath(id)` exactly like today. Provision writes `{ lastCtr: 0, version, state: "configured", uid }`. Wipe writes `{ lastCtr: 0, version: v+1, state: "reset", uid }`. Scan reads version+state; `advanceCounter(id, ctr)` writes the same object with `lastCtr = ctr` (all other fields preserved via Step 2).

## 6. Wire-to-real-API map (the implementer must call these, never re-implement)

| Route need | Real API to call |
|---|---|
| Boot vault handle | `const vault = await initVault()` (already in `main()`, line 393) |
| init: create issuer key once | `vault.storeIssuerKey(generateIssuerKey())` → `{ ok:false, reason:"exists" }` ⇒ 409 |
| init: owner pubkey | `getRegistrarPubkey()` (already imported in index.ts) |
| provision/scan: server-side issuer key | `vault.loadIssuerKey()` (new, Step 1) |
| provision: derive K0..K4 + id | `deriveCardKeys(issuerKey, uidBytes, version)` (nfcIssuer.ts) — real CMAC |
| provision: write card object | `vault.storeCardObject(id, cardJson)` (storeSecret without createOnly; self-healing overwrite on retry) |
| provision: write counter object | `vault.storeSecret(PATHS.counterPath(id), utf8ToBytes(JSON.stringify({ lastCtr: 0, version, state: "configured", uid })))` |
| provision: clear prior wipe mark | `vault.clearRevokeMark(PATHS.cardPath(id))` (new, Step 1) |
| scan: decrypt p with K1 | `ecb(k1, { disablePadding: true }).decrypt(pBytes)` (noble-ciphers 2.1.1) |
| scan: verify c with K2 | `cmac(k2, plainBlock)` first 8 bytes, constant-time compare |
| scan: id from uid | `deriveCardId(issuerKey, uidBytes)` (new, Step 3) = `prfCmac(issuerKey, 0x2d003f7b ‖ uid)` hex slice 0..16 |
| scan: version + state | `vault.getCounterState(id)` (new, Step 1) |
| scan: atomic counter | `vault.advanceCounter(id, ctr)` → `stale` ⇒ 409 replay |
| wipe: card profile revoke | `vault.revokeMark(PATHS.cardPath(id), "wiped", "issuer")` |
| wipe: capability/session revoke | `revokeCapability(sessionId)` (existing) |
| wipe: mandate revoke | `revokeMandate(mandateId)` (existing) |
| wipe: counter reset | `vault.storeSecret(PATHS.counterPath(id), utf8ToBytes(JSON.stringify({ lastCtr: 0, version: newVersion, state: "reset", uid })))` |
| wipe: card object reset | `vault.storeSecret(PATHS.cardPath(id), utf8ToBytes(JSON.stringify({ uid, version: newVersion, id, state: "reset", createdAt })))` (no keys until re-provision) |
| backup: opaque blob store | `vault.storeSecret(PATHS.backupPath(id), utf8ToBytes(encBlob))` — server never parses/decrypts |
| all four management routes | `requireBearer` (existing) |
| rate limit | `issuerRateLimiter.check(key)` (new, Step 3; pinVerifier Map-bucket-window pattern) |

## 7. Authentication decision (with reasoning)

- **`POST /nfc/issuer/init`, `POST /nfc/provision`, `POST /nfc/wipe/:id`, `POST /nfc/backup/:id`: `requireBearer`.** Reasoning: (1) the build plan's WP-BUILD-03 tasks say "all five behind Bearer plus flags"; (2) every one of the 13 existing management routes uses `requireBearer` — the issuer management surface inherits the identical convention, so the 401 `invalid_or_missing_bearer` semantics and the redacted-log middleware already apply; (3) NIP-98 verification machinery is WP-BUILD-04's remit (its entry gate requires founder-approved NIP-98 verifier selection, a per-mother rate limit, and mirror-receipt shape); introducing NIP-98 here would preempt that founder-gated selection and expand this package's surface. The PRD's "NIP-98 guardian" column is carried as a PRD-vs-implementation delta (Section 14 D3) for a later founder decision; bearer is the security-review-blessed gate for this package.
- **`GET /api/nfc/scan`: NO bearer — SUN-cryptographic authentication** (PRD table: auth "none (SUN)"; the endpoint table is the authority). Reasoning: the scan is the redeem path executed by a physical tag/terminal reading the NDEF URI `…/api/nfc/scan?p=…&c=…`; a bearer requirement would make real-tag redemption impossible and contradict the PRD. SUN auth is real authentication: `p` must decrypt with K1 and `c` must verify with K2 under the current card version; failure is a named deny (400/401/404/409). Defense-in-depth: 10/min per-id rate limit (task-fixed), strict format validation, fail-closed on any vault read error, and 403 on `state !== "configured"`. This is the plan's interpretation of the build plan's "all five behind Bearer" (four management surfaces behind bearer; scan behind SUN + rate limit), flagged as D3.

## 8. HTTP semantics (matching pay/sign conventions; 400/401/403/404/409/429/502 vocabulary)

| Code | Meaning | Used by |
|---|---|---|
| 400 | malformed input: bad uid format, bad version, bad p/c format/marker, missing encBlob, bad card id | init(n/a), provision, scan (bad_len/bad_format/marker/uid), wipe, backup |
| 401 | bearer missing/invalid (`invalid_or_missing_bearer`) or SUN verification failed (`cmac_mismatch`) | all four management routes; scan |
| 403 | card state is `reset`/revoked on scan (`reason: "revoked"`) | scan |
| 404 | card/counter not found (`card_not_found`), unknown session/mandate is NOT fatal on wipe (best-effort revoke) | scan, wipe, backup |
| 409 | init already exists (`already_initialized`), provision already configured (`already_provisioned`), provision version mismatch (`version_mismatch`), issuer not initialized (`issuer_not_initialized`), scan replay (`stale`) | init, provision, scan |
| 429 | rate limited (`rate_limited` with `retryAfterMs`) | all five |
| 500 | server-side integrity failure: unseal_failed, invalid counter, store failure, revoke failure | init, provision, scan, wipe, backup |
| 502 | reserved for future upstream failure (pay conventions); NOT used in this package (no upstream) | — |

Scan success: `{ ok: true, uid, id, ctr, lastCtr }` (ctr = scanned counter; lastCtr = stored value after advance, equal to ctr on success). Scan deny: `{ ok: false, reason: <named> }` with the status above. Management successes: init `{ ok: true, id, pubkey, ver }`; provision `{ ok: true, id, uid, version, uri, state }`; wipe `{ ok: true, newVersion, state: "reset", revoked: true, id }`; backup `{ ok: true, id, stored: true }`. All failures `{ ok: false, error: <snake>, reason: <named> }`.

## 9. Implementation steps (verbatim)

Run strictly in order. All commands run from `C:\Users\ov1kn\satnamd`. Steps 1-2 are vault edits (small, gated first); Step 3 is the crypto core; Step 4 is the route wiring; Step 5 is the test file proving the whole package. `.bak-*` snapshots of every touched file are created BEFORE any edit (Standard D).

### Step 1 — `src/lib/vault/index.ts` (SEC-WPB2-01, SEC-WPB2-02, three additions)

1a. **SEC-WPB2-01 fix — `isRevoked` (lines 63-74) becomes fail-closed.** Replace the whole-function body with:

```ts
async function isRevoked(rel: string): Promise<boolean> {
  const markRel = `${rel}.revoked`;
  let data: Uint8Array;
  try {
    data = await readVaultFile(storage, markRel);
  } catch (e) {
    const code = (e as NodeJS.ErrnoException).code;
    if (code === "ENOENT") return false; // ONLY a missing mark means "not revoked"
    console.log(`[vault] revoke mark corrupt rel=${rel}`);
    return true; // any other read error fails closed: treat as revoked
  }
  try {
    const envelope = parseEnvelope(bytesToUtf8(data));
    const plain = unseal(envelope, markRel, key);
    const obj = JSON.parse(bytesToUtf8(plain)) as { revoked?: boolean };
    return obj.revoked === true;
  } catch {
    console.log(`[vault] revoke mark corrupt rel=${rel}`);
    return true; // corrupt/partial mark fails closed: block release
  }
}
```

Acceptance Step 1a: corrupt-mark denial test (Step 5) — a garbage `.revoked` file yields release DENIED with `reason: "revoked"` even with the correct PIN, and the console spy captures `[vault] revoke mark corrupt`.

1b. **SEC-WPB2-02 fix — `releaseWithPin` catch (line 102) logs the fixed reason set, never raw `error.message`.** Replace lines 102-103 with:

```ts
console.log(`[vault] release deny rel=${rel} reason=unexpected`);
return { ok: false, reason: "unexpected" };
```

Acceptance Step 1b: the no-secret-in-logs whitelist in the existing `wp06-vault-custody.test.ts` still passes (its regex allows `reason=\S+`), and the new test file's log-shape assertions accept only fixed reasons.

1c. **Add `loadIssuerKey`** to the `Vault` type and implementation:

```ts
loadIssuerKey(): Promise<{ ok: true; key: Uint8Array; ver: number } | { ok: false; reason: "revoked" | "not_found" | "unseal_failed" }>;
```

Implementation (inside `createVault`, using the closure `key`; never logs key bytes):

```ts
async function loadIssuerKey() {
  const rel = PATHS.issuerKeyPath();
  if (await isRevoked(rel)) return { ok: false, reason: "revoked" };
  try {
    const data = await readVaultFile(storage, rel);
    const envelope = parseEnvelope(bytesToUtf8(data));
    const k = unseal(envelope, rel, key);
    return { ok: true, key: k, ver: envelope.ver };
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return { ok: false, reason: "not_found" };
    return { ok: false, reason: "unseal_failed" };
  }
}
```

1d. **Add `getCounterState`** to the `Vault` type and implementation:

```ts
getCounterState(id: string): Promise<{ lastCtr: number; version: number; state: string; uid: string } | null>;
```

Implementation — strict parse, `null` on ANY deviation (fail closed):

```ts
async function getCounterState(id: string) {
  const rel = PATHS.counterPath(id);
  try {
    const data = await readVaultFile(storage, rel);
    const envelope = parseEnvelope(bytesToUtf8(data));
    const plain = unseal(envelope, rel, key);
    const obj = JSON.parse(bytesToUtf8(plain)) as { lastCtr?: unknown; version?: unknown; state?: unknown; uid?: unknown };
    if (typeof obj.lastCtr !== "number" || !Number.isInteger(obj.lastCtr)) return null;
    if (typeof obj.version !== "number" || !Number.isInteger(obj.version) || obj.version < 0) return null;
    if (obj.state !== "configured" && obj.state !== "reset") return null;
    if (typeof obj.uid !== "string" || !/^[0-9a-f]{14}$/.test(obj.uid)) return null;
    return { lastCtr: obj.lastCtr, version: obj.version, state: obj.state, uid: obj.uid };
  } catch {
    return null;
  }
}
```

1e. **Add `clearRevokeMark`** to the `Vault` type and implementation:

```ts
clearRevokeMark(rel: string): Promise<{ ok: true } | { ok: false; reason: string }>;
```

Implementation (uses the existing `removeVaultFile`; ENOENT is OK = nothing to clear):

```ts
async function clearRevokeMark(rel: string) {
  try {
    PATHS.assertSafeRelativePath(rel);
    const markRel = `${rel}.revoked`;
    try {
      await removeVaultFile(storage, markRel);
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e;
    }
    console.log(`[vault] revoke cleared rel=${rel}`);
    return { ok: true };
  } catch (e) {
    return { ok: false, reason: (e as Error).message };
  }
}
```

Export all three on the returned `Vault` object alongside the existing methods. Keep the log whitelist: add `[vault] revoke cleared rel=<rel>` and `[vault] revoke mark corrupt rel=<rel>` to the value-free whitelist (Section 9 of vault/index.ts comment).

Acceptance Step 1 (all): `npm run type-check` exit 0; the existing vault custody suite stays green (`npx vitest run tests/wp06-vault-custody.test.ts`); the new-file unit tests for `loadIssuerKey` (not_found before init, revoked after mark, round-trip), `getCounterState` (round-trip, null on tamper/invalid shape), and `clearRevokeMark` (clears, ENOENT ok) pass.

Command: `npm run type-check && npx vitest run tests/wp06-vault-custody.test.ts`

### Step 2 — `src/lib/vault/storage.ts` (preserve counter fields on advance)

In `atomicIncrementCounter`, change the parse and the seal so the advanced file keeps `version`/`state`/`uid`. Replace the current parse + seal lines (148-158 region) with:

```ts
let parsed: Record<string, unknown>;
try {
  envelope = parseEnvelope(bytesToUtf8(data));
  const plain = unseal(envelope, rel, storage.key);
  parsed = JSON.parse(bytesToUtf8(plain)) as Record<string, unknown>;
  lastCtr = parsed.lastCtr;
} catch {
  return { ok: false, reason: "unseal_failed" };
}
if (typeof lastCtr !== "number" || !Number.isInteger(lastCtr)) {
  return { ok: false, reason: "invalid" };
}
if (lastCtr >= expectedNext) return { ok: false, reason: "stale" };
const nextEnvelope = seal(utf8ToBytes(JSON.stringify({ ...parsed, lastCtr: expectedNext })), rel, storage.key);
await writeVaultFile(storage, rel, utf8ToBytes(JSON.stringify(nextEnvelope)));
return { ok: true, value: expectedNext };
```

Acceptance Step 2: new test in the mount file — seed a counter `{ lastCtr: 5, version: 2, state: "configured", uid: "04…" }`, advance to 6, then `getCounterState` returns `{ lastCtr: 6, version: 2, state: "configured", uid }` (fields preserved); the existing monotonic/replay tests in `wp06-vault-custody.test.ts` still pass (5→6 ok, 6→5 stale, 6→6 stale).

Command: `npx vitest run tests/wp06-vault-custody.test.ts -t "monotonic" && npx vitest run tests/wp06-vault-custody.test.ts -t "storage"`

### Step 3 — `src/lib/nfcIssuer.ts` (real SUN scan verify + rate limiter; remove the stub)

Imports to add (installed 2.1.1, verified `aes.d.ts`):

```ts
import { cmac, ecb } from "@noble/ciphers/aes.js";
```

3a. **Delete `verifyScanStub` (lines 34-39) and the commented Express mounts (lines 41-44).** Deletion disposition stated in Section 15: replaced-in-place; recoverable via the preserve artifact; no route or surface is removed.

3b. **Add `deriveCardId`:**

```ts
export function deriveCardId(issuerKey: IssuerKey, uid: Uint8Array): string {
  const idRaw = prfCmac(issuerKey, Buffer.concat([Buffer.from([0x2d, 0x00, 0x3f, 0x7b]), uid]));
  return Buffer.from(idRaw).toString("hex").slice(0, 16);
}
```

(Matches the id derivation already inside `deriveCardKeys`, factored for scan use.)

3c. **Add `parseScanPayload`** — decrypt `p` with K1, check the 0xc7 marker, extract uid+ctr:

```ts
export type ScanPayload =
  | { ok: true; uid: Uint8Array; ctr: number; plain: Uint8Array }
  | { ok: false; reason: "bad_len" | "bad_format" | "marker" | "uid" };

export function parseScanPayload(issuerKey: IssuerKey, pHex: string): ScanPayload {
  if (pHex.length !== 32) return { ok: false, reason: "bad_len" };
  if (!/^[0-9a-f]{32}$/.test(pHex)) return { ok: false, reason: "bad_format" };
  const k1 = prfCmac(issuerKey, Buffer.from([0x2d, 0x00, 0x3f, 0x77])); // K1 is issuer-derived
  let plain: Uint8Array;
  try {
    plain = ecb(k1, { disablePadding: true }).decrypt(Buffer.from(pHex, "hex"));
  } catch {
    return { ok: false, reason: "bad_format" };
  }
  if (plain[0] !== 0xc7) return { ok: false, reason: "marker" };
  const uid = plain.subarray(1, 8); // 7 bytes
  const ctr = Buffer.from(plain).readUIntBE(8, 3); // 3 bytes big-endian
  return { ok: true, uid, ctr, plain: Buffer.from(plain) };
}
```

Contract (server-side SUN layout this package implements and vector-tests; hardware conformance is the deferred drill): plaintext block = `[0xc7] ‖ uid(7B) ‖ ctr(3B BE)` = 11 bytes, zero-padded to the 16-byte AES block; `p` = AES-128(K1) single block; `c` = first 8 bytes of CMAC(K2, plaintext-block).

3d. **Add `verifyScanMac`** — verify `c` with K2 under the card version:

```ts
export function verifyScanMac(issuerKey: IssuerKey, version: number, uid: Uint8Array, plain: Uint8Array, cHex: string):
  { ok: true } | { ok: false; reason: "bad_len" | "cmac_mismatch" } {
  if (cHex.length !== 16) return { ok: false, reason: "bad_len" };
  if (!/^[0-9a-f]{16}$/.test(cHex)) return { ok: false, reason: "cmac_mismatch" };
  const le = new Uint8Array(4);
  new DataView(le.buffer).setUint32(0, version, true);
  const cardKey = prfCmac(issuerKey, Buffer.concat([Buffer.from([0x2d, 0x00, 0x3f, 0x75]), uid, le]));
  const k2 = prfCmac(cardKey, Buffer.from([0x2d, 0x00, 0x3f, 0x78]));
  const expected = Buffer.from(cmac(k2, plain)).subarray(0, 8);
  const given = Buffer.from(cHex, "hex");
  let diff = 0;
  for (let i = 0; i < 8; i++) diff |= expected[i] ^ given[i];
  if (diff !== 0) return { ok: false, reason: "cmac_mismatch" };
  return { ok: true };
}
```

3e. **Add the in-process rate limiter** (reuses the pinVerifier Map-bucket-window pattern — the "existing rate-limit pattern"):

```ts
export type RateLimitResult = { ok: true } | { ok: false; reason: "rate_limited"; retryAfterMs: number };

export function createRateLimiter(limit: number, windowMs: number) {
  const buckets = new Map<string, { count: number; windowStart: number }>();
  function check(key: string): RateLimitResult {
    const now = Date.now();
    let b = buckets.get(key);
    if (!b || now - b.windowStart >= windowMs) {
      b = { count: 0, windowStart: now };
      buckets.set(key, b);
    }
    if (b.count >= limit) {
      return { ok: false, reason: "rate_limited", retryAfterMs: Math.max(0, b.windowStart + windowMs - now) };
    }
    b.count += 1;
    return { ok: true };
  }
  function _clearForTests() { buckets.clear(); }
  return { check, _clearForTests };
}

// Task-fixed: 10/min per id on scan; the four management routes share the limiter keyed by route+ip.
export const issuerRateLimiter = createRateLimiter(10, 60_000);
export function _clearIssuerRateLimitsForTests(): void { issuerRateLimiter._clearForTests(); }
```

3f. **Add the scan base constant** (no config.ts edit; env-read with PRD default):

```ts
const SCAN_BASE = process.env.SATNAMD_SCAN_BASE ?? "https://bridge.satnam.pub";
export function scanUri(): string { return `${SCAN_BASE}/api/nfc/scan`; }
```

Keep `generateIssuerKey`, `prfCmac`, `deriveCardKeys`, and the `IssuerKey`/`CardKeys` types exactly as they are.

Acceptance Step 3: `npm run type-check` exit 0; new-file unit tests: `parseScanPayload` accepts a synthetic valid `p` and rejects bad_len/bad_format/marker; `verifyScanMac` accepts a valid `c` and rejects a flipped `c` (cmac_mismatch) and wrong-version `c`; `createRateLimiter` allows 10 then returns `rate_limited` with `retryAfterMs` on the 11th.

Command: `npm run type-check`

### Step 4 — `src/index.ts` (five issuer mounts behind the flag)

Imports to add alongside the existing ones:

```ts
import { generateIssuerKey, deriveCardKeys, deriveCardId, parseScanPayload, verifyScanMac, issuerRateLimiter, scanUri, _clearIssuerRateLimitsForTests } from "./lib/nfcIssuer.js";
import { PATHS as IssuerPaths } from "./lib/vault/paths.js"; // or import * as PATHS from "./lib/vault/paths.js"
import { revokeCapability } from "./lib/capability.js"; // already imported
import { revokeMandate } from "./lib/mandate.js"; // already imported
```

Inside `main()`, immediately after `const vault = await initVault();` (line 393), add the flag gate and the five mounts. Flag name and default-off posture are founder-gated (Section 14 D1); anything other than the exact string `"true"` is OFF (fail-closed):

```ts
const issuerEnabled = process.env.SATNAMD_ENABLE_ISSUER === "true";

if (issuerEnabled) {
  // POST /nfc/issuer/init — create the issuer key once; 409 if exists; NEVER returns key material
  app.post("/nfc/issuer/init", requireBearer, async (_req, res) => {
    const stored = await vault.storeIssuerKey(generateIssuerKey());
    if (!stored.ok) {
      if (stored.reason === "exists") {
        return res.status(409).json({ ok: false, error: "already_initialized", reason: "exists" });
      }
      return res.status(500).json({ ok: false, error: "issuer_init_failed", reason: stored.reason });
    }
    const pubkey = getRegistrarPubkey();
    const id = `nfc-issuer-${pubkey.slice(0, 16)}`;
    console.log(`[issuer] init ok id=${id.slice(0, 24)}... ver=${stored.ver}`);
    res.json({ ok: true, id, pubkey, ver: stored.ver });
  });

  // POST /nfc/provision — derive K0..K4 via real CMAC; write card + counter vault objects; NEVER returns raw card keys
  app.post("/nfc/provision", requireBearer, async (req, res) => {
    const rl = issuerRateLimiter.check(`provision:${req.ip ?? "unknown"}`);
    if (!rl.ok) return res.status(429).json({ ok: false, error: "rate_limited", reason: "rate_limited", retryAfterMs: rl.retryAfterMs });
    const { uid, version } = (req.body ?? {}) as Record<string, unknown>;
    if (typeof uid !== "string" || !/^[0-9a-f]{14}$/.test(uid)) {
      return res.status(400).json({ ok: false, error: "invalid_uid" });
    }
    let explicitVersion: number | null = null;
    if (version !== undefined) {
      if (typeof version !== "number" || !Number.isInteger(version) || (version as number) < 0) {
        return res.status(400).json({ ok: false, error: "invalid_version" });
      }
      explicitVersion = version as number;
    }
    const issuerRes = await vault.loadIssuerKey();
    if (!issuerRes.ok) {
      return res.status(409).json({ ok: false, error: "issuer_not_initialized", reason: issuerRes.reason });
    }
    const uidBytes = Buffer.from(uid, "hex");
    const id = deriveCardId(issuerRes.key, uidBytes);
    const state = await vault.getCounterState(id);
    if (state && state.state === "configured") {
      return res.status(409).json({ ok: false, error: "already_provisioned", reason: "configured" });
    }
    const v = explicitVersion !== null ? explicitVersion : (state ? state.version : 0);
    if (state && state.state === "reset" && explicitVersion !== null && explicitVersion !== state.version) {
      return res.status(409).json({ ok: false, error: "version_mismatch", reason: "reset_version" });
    }
    const card = deriveCardKeys(issuerRes.key, uidBytes, v);
    const cardJson = JSON.stringify({
      uid, version: v, id: card.id,
      k0: Buffer.from(card.k0).toString("hex"),
      k1: Buffer.from(card.k1).toString("hex"),
      k2: Buffer.from(card.k2).toString("hex"),
      k3: Buffer.from(card.k3).toString("hex"),
      k4: Buffer.from(card.k4).toString("hex"),
      state: "configured",
      createdAt: new Date().toISOString(),
    });
    const storedCard = await vault.storeCardObject(id, cardJson);
    if (!storedCard.ok) return res.status(500).json({ ok: false, error: "card_store_failed", reason: storedCard.reason });
    const storedCounter = await vault.storeSecret(
      IssuerPaths.counterPath(id),
      Buffer.from(JSON.stringify({ lastCtr: 0, version: v, state: "configured", uid }), "utf8"),
    );
    if (!storedCounter.ok) return res.status(500).json({ ok: false, error: "counter_store_failed", reason: storedCounter.reason });
    const cleared = await vault.clearRevokeMark(IssuerPaths.cardPath(id));
    if (!cleared.ok) return res.status(500).json({ ok: false, error: "mark_clear_failed", reason: cleared.reason });
    console.log(`[issuer] provision ok id=${id.slice(0, 8)}... uid=${uid.slice(0, 8)}... version=${v}`);
    res.json({ ok: true, id, uid, version: v, uri: scanUri(), state: "configured" });
  });

  // GET /api/nfc/scan — SUN auth; decrypt p with K1, check 0xc7, verify c with K2, atomic counter monotonic
  app.get("/api/nfc/scan", async (req, res) => {
    const p = typeof req.query.p === "string" ? req.query.p : "";
    const c = typeof req.query.c === "string" ? req.query.c : "";
    const issuerRes = await vault.loadIssuerKey();
    if (!issuerRes.ok) {
      return res.status(409).json({ ok: false, error: "issuer_not_initialized", reason: issuerRes.reason });
    }
    const parsed = parseScanPayload(issuerRes.key, p);
    if (!parsed.ok) {
      return res.status(400).json({ ok: false, error: "bad_scan", reason: parsed.reason });
    }
    const uidHex = Buffer.from(parsed.uid).toString("hex");
    const id = deriveCardId(issuerRes.key, parsed.uid);
    const state = await vault.getCounterState(id);
    if (!state) return res.status(404).json({ ok: false, error: "card_not_found" });
    if (state.state !== "configured") return res.status(403).json({ ok: false, error: "revoked", reason: "card_reset_or_revoked" });
    const rl = issuerRateLimiter.check(`scan:${id}`);
    if (!rl.ok) return res.status(429).json({ ok: false, error: "rate_limited", reason: "rate_limited", retryAfterMs: rl.retryAfterMs });
    const mac = verifyScanMac(issuerRes.key, state.version, parsed.uid, parsed.plain, c);
    if (!mac.ok) {
      return res.status(401).json({ ok: false, error: "nfc_failed", reason: mac.reason });
    }
    const adv = await vault.advanceCounter(id, parsed.ctr);
    if (!adv.ok) {
      if (adv.reason === "stale") return res.status(409).json({ ok: false, error: "stale", reason: "replay" });
      if (adv.reason === "not_found") return res.status(404).json({ ok: false, error: "card_not_found" });
      return res.status(500).json({ ok: false, error: "counter_failed", reason: adv.reason });
    }
    console.log(`[issuer] scan ok id=${id.slice(0, 8)}... ctr=${adv.value}`);
    res.json({ ok: true, uid: uidHex, id, ctr: parsed.ctr, lastCtr: adv.value });
  });

  // POST /nfc/wipe/:id — reset state, increment version, revoke capability+mandate+session+card profile
  app.post("/nfc/wipe/:id", requireBearer, async (req, res) => {
    const id = (req.params.id as string).toLowerCase();
    if (!/^[0-9a-f]{16}$/.test(id)) return res.status(400).json({ ok: false, error: "invalid_card_id" });
    const rl = issuerRateLimiter.check(`wipe:${req.ip ?? "unknown"}`);
    if (!rl.ok) return res.status(429).json({ ok: false, error: "rate_limited", reason: "rate_limited", retryAfterMs: rl.retryAfterMs });
    const state = await vault.getCounterState(id);
    if (!state) return res.status(404).json({ ok: false, error: "card_not_found" });
    const { sessionId, mandateId } = (req.body ?? {}) as Record<string, unknown>;
    if (typeof sessionId === "string" && sessionId) {
      const capOk = revokeCapability(sessionId);
      console.log(`[issuer] wipe revoke capability sessionId=${sessionId.slice(0, 8)}... ok=${capOk}`);
    }
    if (typeof mandateId === "string" && mandateId) {
      const manOk = revokeMandate(mandateId);
      console.log(`[issuer] wipe revoke mandate mandateId=${mandateId.slice(0, 8)}... ok=${manOk}`);
    }
    const mark = await vault.revokeMark(IssuerPaths.cardPath(id), "wiped", "issuer");
    if (!mark.ok) return res.status(500).json({ ok: false, error: "revoke_failed", reason: mark.reason });
    const newVersion = state.version + 1;
    const ctr = await vault.storeSecret(
      IssuerPaths.counterPath(id),
      Buffer.from(JSON.stringify({ lastCtr: 0, version: newVersion, state: "reset", uid: state.uid }), "utf8"),
    );
    if (!ctr.ok) return res.status(500).json({ ok: false, error: "counter_reset_failed", reason: ctr.reason });
    const card = await vault.storeSecret(
      IssuerPaths.cardPath(id),
      Buffer.from(JSON.stringify({ uid: state.uid, version: newVersion, id, state: "reset", createdAt: new Date().toISOString() }), "utf8"),
    );
    if (!card.ok) return res.status(500).json({ ok: false, error: "card_reset_failed", reason: card.reason });
    console.log(`[issuer] wipe ok id=${id.slice(0, 8)}... newVersion=${newVersion}`);
    res.json({ ok: true, newVersion, state: "reset", revoked: true, id });
  });

  // POST /nfc/backup/:id — opaque enc_blob store the server cannot decrypt
  app.post("/nfc/backup/:id", requireBearer, async (req, res) => {
    const id = (req.params.id as string).toLowerCase();
    if (!/^[0-9a-f]{16}$/.test(id)) return res.status(400).json({ ok: false, error: "invalid_card_id" });
    const rl = issuerRateLimiter.check(`backup:${req.ip ?? "unknown"}`);
    if (!rl.ok) return res.status(429).json({ ok: false, error: "rate_limited", reason: "rate_limited", retryAfterMs: rl.retryAfterMs });
    const { encBlob } = (req.body ?? {}) as Record<string, unknown>;
    if (typeof encBlob !== "string" || encBlob.length === 0) {
      return res.status(400).json({ ok: false, error: "missing_encBlob" });
    }
    const state = await vault.getCounterState(id);
    if (!state) return res.status(404).json({ ok: false, error: "card_not_found" });
    const stored = await vault.storeSecret(IssuerPaths.backupPath(id), Buffer.from(encBlob, "utf8"));
    if (!stored.ok) return res.status(500).json({ ok: false, error: "backup_store_failed", reason: stored.reason });
    console.log(`[issuer] backup ok id=${id.slice(0, 8)}...`);
    res.json({ ok: true, id, stored: true });
  });

  console.log("[satnamd] issuer mounts ENABLED (SATNAMD_ENABLE_ISSUER=true)");
} else {
  console.log("[satnamd] issuer mounts DISABLED (flag off; default)");
}
```

Notes: `encBlob` is stored VERBATIM as an opaque string — the server never parses, decrypts, or validates its content (client-side AES-GCM per PRD; the server cannot decrypt by design). Log lines use the fixed `[issuer]` whitelist with 8-char prefixes only — never keys, never full p/c, never uid beyond 8 chars (SEC-WPB2-02 audit). The `_clearIssuerRateLimitsForTests` import is used by the test file only; if unused in production it may be omitted from the import list to keep `tsc --noEmit` clean under strict settings (the current tsconfig has no `noUnusedLocals`, so it is safe either way).

Acceptance Step 4: `npm run type-check` exit 0; flag-off boot log `[satnamd] issuer mounts DISABLED`; flag-on boot log `[satnamd] issuer mounts ENABLED`.

Command: `npm run type-check`

### Step 5 — `tests/wp06-issuer-mounts.test.ts` (package proof)

Conventions (mirror `wp06-vault-custody.test.ts`): vitest describe/it/expect; temp vault roots via `mkdtemp(join(tmpdir(), "issuer-test-"))` in `beforeEach`, `rm` in `afterEach`; `_clearPinBucketsForTests()` and `_clearIssuerRateLimitsForTests()` in `beforeEach`; synthetic secrets only — `TEST_VAULT_KEY = hexToBytes("ee".repeat(32))`, `TEST_ISSUER_KEY = hexToBytes("ab".repeat(16))`, `TEST_PIN_HASH` (verified bcrypt("123456")), `TEST_TOKEN = "a".repeat(64)`, card uid `"04c0ffee000000"` (14-hex, test-only); bucket keys unique per test; HTTP spawn pattern from `wp06-fail-closed-boot.test.ts` with `PORT` override (e.g., `"18778"`) to avoid the dev daemon port, and `SATNAMD_VAULT_ROOT` pointing at a temp dir.

Test-only tag simulator (builds valid p/c for a KNOWN issuer key + version + ctr, using the same crypto as production — vector-level, no hardware):

```ts
function buildScanPayload(issuerKey: Uint8Array, version: number, uidHex: string, ctr: number): { p: string; c: string } {
  const uid = Buffer.from(uidHex, "hex");
  const plain = Buffer.alloc(16); // [0xc7][uid 7][ctr 3 BE] zero-padded
  plain[0] = 0xc7;
  uid.copy(plain, 1);
  plain.writeUIntBE(ctr, 8, 3);
  const k1 = cmac(issuerKey, Buffer.from([0x2d, 0x00, 0x3f, 0x77]));
  const p = Buffer.from(ecb(k1, { disablePadding: true }).encrypt(new Uint8Array(plain))).toString("hex");
  const le = new Uint8Array(4);
  new DataView(le.buffer).setUint32(0, version, true);
  const cardKey = cmac(issuerKey, Buffer.concat([Buffer.from([0x2d, 0x00, 0x3f, 0x75]), uid, le]));
  const k2 = cmac(cardKey, Buffer.from([0x2d, 0x00, 0x3f, 0x78]));
  const c = Buffer.from(cmac(k2, new Uint8Array(plain))).subarray(0, 8).toString("hex");
  return { p, c };
}
```

Test cases (exact describe names — the acceptance commands filter on these):

- `describe("issuer rate limit")` — unit: `createRateLimiter(10, 60_000)` allows 10, 11th → `{ ok:false, reason:"rate_limited", retryAfterMs }`; `_clearIssuerRateLimitsForTests()` resets.
- `describe("issuer scan vectors")` — unit: `parseScanPayload(TEST_ISSUER_KEY, p)` accepts the simulator payload and returns uid+ctr; rejects bad_len (31-hex), bad_format (non-hex), marker (plaintext with first byte ≠ 0xc7); `verifyScanMac` accepts valid c, rejects flipped c (`cmac_mismatch`), rejects c built for a different version.
- `describe("vault counter state")` — unit: `createVault` on a temp root; seed `nfc/counters/{id}.json` via `storeSecret` with `{ lastCtr: 5, version: 2, state: "configured", uid }`; `getCounterState(id)` returns it; `advanceCounter(id, 6)` returns ok and the file retains version/state/uid (Step 2 preserve proof); `getCounterState` returns `null` on tampered/invalid shape.
- `describe("vault loadIssuerKey and clearRevokeMark")` — unit: `loadIssuerKey` → `not_found` before store; round-trip after `storeIssuerKey`; `revoked` after `revokeMark`; `clearRevokeMark` clears and release works again; `clearRevokeMark` ok when no mark exists.
- `describe("corrupt revoke mark denies")` — SEC-WPB2-01 proof (vault-level): `createVault` temp root; `storeIssuerKey(TEST_ISSUER_KEY)`; write garbage bytes (`"not-a-sealed-envelope"`) to `nfc/issuer.key.revoked`; console spy; `releaseIssuerKey(CORRECT_PIN, "cm-denial")` → `{ ok:false, reason:"revoked" }`; captured log contains `revoke mark corrupt`; missing-mark control: without the mark, release with correct PIN succeeds.
- `describe("issuer init")` — HTTP: spawn server (flag on, temp vault root, `PORT=18778`, all synthetic env); `POST /nfc/issuer/init` with bearer → 200 `{ ok:true, id, pubkey, ver }`, body has NO 32-hex/64-hex secret-shaped strings; second `POST /nfc/issuer/init` → 409 `already_initialized`; without bearer → 401.
- `describe("issuer provision never returns keys")` — HTTP (same or new spawn): `POST /nfc/provision` `{ uid }` after init → 200 `{ ok:true, id, uid, version, uri, state }`; response-shape assertion: parsed JSON has NO `k0`/`k1`/`k2`/`k3`/`k4` keys and the SERIALIZED body matches `/^[^{}]*$|^(?!.*[0-9a-f]{32}).*$/`-style negative scan — assert no 32-char hex run in the body; `invalid_uid` → 400; provision again same uid → 409 `already_provisioned`; explicit bad version → 400.
- `describe("issuer scan accept and replay")` — HTTP with PRE-SEEDED vault (test knows the issuer key): create temp root, `createVault({root, key: TEST_VAULT_KEY})`, `storeIssuerKey(TEST_ISSUER_KEY)` BEFORE spawn; spawn with `SATNAMD_VAULT_KEY=TEST_VAULT_KEY` hex; `POST /nfc/provision { uid }` (version 0); build `p/c` for (version 0, uid, ctr=1); `GET /api/nfc/scan?p=&c=` → 200 `{ ok:true, uid, id, ctr:1, lastCtr:1 }`; REPLAY same p/c → 409 `stale`/`replay`; fresh p/c with ctr=1 again (valid crypto, stale counter) → 409; ctr=2 with a tampered c (flip one hex char) → 401 `cmac_mismatch`; unknown uid (never provisioned) → 404 `card_not_found`.
- `describe("issuer scan rate limit 429")` — HTTP (pre-seeded vault): provision; scans ctr 1..10 → 200; 11th scan (ctr=11, valid crypto) → 429 `rate_limited` with `retryAfterMs`.
- `describe("issuer flag default off")` — HTTP: spawn WITHOUT `SATNAMD_ENABLE_ISSUER`; `POST /nfc/issuer/init` (bearer) → 404; `GET /api/nfc/scan` → 404; stderr/stdout captures `[satnamd] issuer mounts DISABLED (flag off; default)`.
- `describe("issuer wipe and backup")` — HTTP (pre-seeded vault): provision `{ uid }`; `POST /nfc/backup/:id` `{ encBlob: "opaque-client-blob" }` → 200 `{ ok:true, id, stored:true }`; vault read proves `nfc/backups/{id}.json` sealed envelope exists and contains the blob only inside the sealed ct (server cannot decrypt by design — response shape + code-read); unknown id → 404; missing encBlob → 400; `POST /nfc/wipe/:id` `{ sessionId, mandateId }` → 200 `{ ok:true, newVersion:1, state:"reset", revoked:true, id }`; `getCounterState(id)` → `{ lastCtr:0, version:1, state:"reset", uid }`; card object path sealed with reset profile and NO k-fields; `revokeMark` on card path blocks `releaseCardObject` with correct PIN → `revoked`; scan of the wiped card (pre-wipe p/c, version 0) → 403 `revoked` (state gate); re-provision omitted version → 200 version 1 (wipe-prepared version, no double increment); explicit version 0 on reset card → 409 `version_mismatch`.

Acceptance Step 5 (exact commands):

```text
npx vitest run tests/wp06-issuer-mounts.test.ts
npx vitest run tests/wp06-issuer-mounts.test.ts -t "scan"
npx vitest run tests/wp06-issuer-mounts.test.ts -t "init"
npx vitest run tests/wp06-issuer-mounts.test.ts -t "provision"
npx vitest run tests/wp06-issuer-mounts.test.ts -t "rate"
npx vitest run tests/wp06-issuer-mounts.test.ts -t "corrupt"
npx vitest run tests/wp06-issuer-mounts.test.ts -t "flag"
npm run type-check
npm test
```

## 10. Package exit gate (all must hold)

- `npm run type-check` exit 0, log path attached.
- `npm test` all-pass (existing 9 files incl. WP-BUILD-01 vectors + WP-BUILD-02 custody + new `wp06-issuer-mounts.test.ts`), log path attached.
- Founder-named runs pass with log paths attached: scan-accept plus replay-reject (`-t "scan"`), init-twice-409 (`-t "init"`), provision-never-returns-keys proven by response-shape assertion (`-t "provision"`), rate-limit 429 (`-t "rate"`), corrupt-mark denial (`-t "corrupt"`), flag-default-off (`-t "flag"`).
- Response captures (redacted to prefixes) attached for init/provision/scan/wipe/backup; the provision capture proves no `k0..k4` key and no 32-hex run in the body.
- Flag-default-off boot log attached (`issuer mounts DISABLED`).
- SEC-WPB2-01 corrupt-mark denial test attached; SEC-WPB2-02 log-whitelist shape asserted in the new file (fixed reasons only, 8-char prefixes).
- Grep evidence: `rg -n "verifyScanStub" src` → zero matches (stub removed); `rg -n "k0|k1|k2|k3|k4" src/index.ts` → zero matches in response construction paths (keys exist only inside `nfcIssuer.ts` derivation and the sealed card object; the response objects never include them).
- No file outside the Section 4 allow-list was touched (diff read).
- No new dependency was added (package.json/package-lock.json diff = empty; noble-ciphers 2.1.1 pin unchanged).
- WP-BUILD-01 + WP-BUILD-02 gate re-run recorded at implementation start (RV-1): tsc 0 + `npm test` green (9 files, 123 passed / 1 skipped) before edits.

## 11. Rollback

- Revert the four edited files to `563a896` state: `git checkout 563a896 -- src/lib/nfcIssuer.ts src/index.ts src/lib/vault/index.ts src/lib/vault/storage.ts` (or restore the `.bak-wp-build03-2026-09-28` snapshots created before edits per Standard D).
- Delete the new test file: `tests/wp06-issuer-mounts.test.ts` (regenerable code; covered by git history and the package boundary commit when taken).
- No lockfile restore needed: no dependency change.
- Re-run `npm run type-check` and `npm test` to the pre-package baseline (9 files, 123 passed / 1 skipped); record log paths.

## 12. Loop-vs-escalate call

- LOOP (fix within this package, no re-plan): a test failure or design gap inside the Section 4 allow-list — fix within the four edited files + the new test file, re-run the affected gates, record the corrective work at the package gate (Work-Package Commit Rule 2026-09-03 applies at gate pass).
- ESCALATE (stop, return to Engineering Lead + founder decision; never fix silently):
  - E1 — architecture change: any new service, route surface beyond the five mounts, data-model change, or API-contract change (e.g., moving scan to a different path, adding a restore endpoint, changing the SUN layout contract).
  - E2 — scope growth: any edit outside the Section 4 allow-list, any PRD-surface not listed (e.g., Supabase mirror rows, `frost_mfa_bindings`, NIP-98 on issuer routes, a new vault path constant beyond the counter-state extension), or a pre-existing defect outside this package's remit that the package must fix to proceed.
  - E3 — new dependency: any npm install, lockfile change, or new package import beyond `@noble/ciphers` 2.1.1 already installed (e.g., supertest, a CLINK kit, an NIP-98 library). Each requires Security review + explicit founder approval.
  - E4 — residual High: any validated High or Critical security finding arising from this package's implementation; open Critical findings block release routing and open High findings require written founder risk acceptance.
  - E5 — allow-list or authority deviation: any founder decision item (Section 14) answered without founder input, or any deviation from the exact vault signatures in Section 6 (the Vault's existing monotonic counter + seal/storage API must be USED, not re-implemented).
- Escalation reports state the trigger letter, the evidence, and the recommended decision; nothing is waived.

## 13. Data, tenant, privacy, integration, migration, observability, health, deployment

Data/tenant/privacy: no customer data, PII, payment data, or production exports are handled. Card objects and counters are sealed at rest in the vault; keys never appear in responses or logs. The scan endpoint is public by design (SUN-authenticated) and rate-limited per id. Integration: the PWA and any terminal must treat `{ ok:true, id, uid, version, uri, state }` and `{ ok:true, uid, id, ctr, lastCtr }` as the contract; the `uri` returned by provision is the scan base (`SATNAMD_SCAN_BASE` default `https://bridge.satnam.pub`); the per-tap `p`/`c` query values are appended by the tag reader at redemption time (hardware drill deferred, RV-5).

Migration: none in scope; the counter-file shape change (`{ lastCtr }` → `{ lastCtr, version, state, uid }`) applies to NEWLY provisioned cards — no existing production counters exist (no deploy; dev-only). Any future schema change requires an ADR plus separate authorization.

Observability: redacted logs only — the `[issuer]` whitelist (fixed reasons, 8-char prefixes) plus the existing `[vault]`/`[http]`/`[pin]` whitelists; no key, no full p/c, no uid beyond prefix; SEC-WPB2-02 fixed-reason set enforced. Health: `/health` unchanged (unauthenticated liveness; this package adds no health surface). Deployment: none authorized by this plan; any deploy requires a valid Founder Deployment Authorization matching exact artifact, environment, scope, and window; the flag must be OFF on any future default boot until the founder flips it (D1).

## 14. Founder decision items (required before implementation dispatch; each is self-contained)

1. **Approve the issuer flag name and default-off posture.** Proposed: `SATNAMD_ENABLE_ISSUER` env, default OFF (only the exact string `"true"` enables the five mounts; anything else is off and logs `issuer mounts DISABLED`). Recommendation: approve — the build-plan entry gate requires "flag names plus default-off posture founder-approved"; default-off is the security-review condition and fail-closed by construction.
2. **Resolve the issuer-key creation conflict.** The PRD (endpoint-table authority, founder-authored) and the current task text both describe `POST /nfc/issuer/init` as CREATE-once with 409-if-exists ("Vault holds 16B; second call 409"). The approved build plan Section 6 and WP-BUILD-03's founder gates say "issuer-key creation never in this package" (AUTH-ISSUER-KEY deferral: no key material created under the plan). This plan follows the task + PRD: init generates a 16-byte CSPRNG issuer key via `generateIssuerKey()` and seals it with `storeIssuerKey` (createOnly → 409 on exists); NO route ever returns it; re-init is blocked by 409; rotation stays founder-gated. The AUTH-ISSUER-KEY ceremony for PRODUCTION issuer/registrar key material on the VPS remains untouched. Recommendation: confirm this local-generated-key scope override; if the founder instead requires reference-only init, Step 4's init becomes a 409/503 gate until a key is externally provisioned and the provision/scan HTTP tests switch to the pre-seeded-vault pattern only (both are already testable; the whole-package scan/provision gates still pass).
3. **Approve scan as SUN-authenticated (no bearer).** The PRD table says scan auth "none (SUN)"; the build plan's "all five behind Bearer" is interpreted here as four management surfaces behind `requireBearer` and scan protected by SUN crypto + 10/min per-id rate limit + fail-closed denies (400/401/403/404/409/429). A bearer requirement would make physical-tag redemption impossible. Recommendation: approve; flag for the per-package security review.
4. **Approve the counter-state shape and the three vault additions.** Counter file becomes `{ lastCtr, version, state, uid }` (PRD said `{ lastCtr }`) and the vault gains `loadIssuerKey()`, `getCounterState(id)`, `clearRevokeMark(rel)` (Section 5.2, all justified). Required for version-aware K2 derivation (scan), the wipe→re-provision lifecycle, and server-side key use without weakening the PIN-gated release path. Recommendation: approve.
5. **Acknowledge rate-limit value 10/min per id** (task-fixed) with `retryAfterMs` on 429, reusing the pinVerifier bucket pattern, plus per-route-per-IP 10/min for the four management routes. Recommendation: acknowledge as task-fixed.
6. **Acknowledge the preserve baseline** (Section 15): commit `563a89616a86804c6d197efe4fa312f608fb2ed7` plus the earlier boundary SHAs `6fcc14f`, `b977e4c`, `5ff48e3`, `c7c82f6`, `171043a`, verified on disk 2026-09-28. Recommendation: acknowledge.

## 15. Preserve artifact and deletion disposition

Preserve artifact (LRN-2026-071/080): the plan names the baseline commit `563a89616a86804c6d197efe4fa312f608fb2ed7` (WP-BUILD-02 boundary, the Vault module this package wires) plus the earlier boundary SHAs `6fcc14f` (initial adopt-from-disk), `b977e4c` (F-SEC-02), `5ff48e3` (F-SEC-01), `c7c82f6` (F-SEC-03), `171043a` (WP-BUILD-01 real AES-CMAC). Verification status: VERIFIED on disk 2026-09-28 (`git log` at `C:\Users\ov1kn\satnamd` shows HEAD `563a896` on top of `171043a`; chain as stated; working tree clean of tracked modifications; ten untracked `.bak-vault-2026-09-28` snapshots never staged). Executable preserve mechanism at implementation time: (a) git history (the six-commit chain) as primary; (b) `.bak-wp-build03-2026-09-28` snapshots of every touched file created BEFORE edits (Standard D; keep-N=2 at close-out); (c) this plan + checkpoint as the change-group record. No commit is created by this plan (plan only).

Deletion disposition: this package REPLACES one stub and two commented sketches, and deletes nothing else. Stated per LRN-2026-071: (1) `verifyScanStub` in `src/lib/nfcIssuer.ts` — deleted-from-file, replaced by the real `parseScanPayload`/`verifyScanMac`/`deriveCardId`; disposition "replaced-in-place"; recoverable via git (preserve artifact); no route or surface removed; grep gate proves the stub string is gone. (2) The commented Express mount sketches at `nfcIssuer.ts` lines 41-44 and `index.ts` lines 417-419 — replaced by real mounts in Step 4; disposition "replaced-by-real-mounts"; never uncommented directly (dry-run addendum rule). (3) No other code, route, content, or surface is deleted, removed, hidden, or quarantined. Rollback deletes only the regenerable new test file per Section 11, covered by the preserve snapshots.

## 16. Requires Verification (carried into implementation)

- RV-1: WP-BUILD-01 + WP-BUILD-02 exit gate re-run at implementation start (tsc 0; `npm test` 9 files 123 passed / 1 skipped) with output paths attached.
- RV-2: exact `ecb`/`cmac` runtime behavior on the installed noble-ciphers 2.1.1 (type definitions verified from `aes.d.ts`; runtime vector pass proven by the `-t "scan"` run).
- RV-3: POSIX 0700/0600 permission bits — VPS-only (carried from WP-BUILD-02; dev box win32).
- RV-5: hardware tap + PIN drill, real NTAG424 conformance of the SUN layout (the `[0xc7]‖uid(7)‖ctr(3 BE)` block and `CMAC(K2)[0:8]` contract), backup-restore drill, threshold revoke — deferred to named authorizations, never claimed here.
- RV-6: `docs/vault-paths.md` sync — the counter file now carries `version/state/uid`; Repository Steward updates the doc row at close-out (the doc's `nfc/counters/{id}.json` row says `{ lastCtr: number }`).
- RV-7: `SATNAMD_SCAN_BASE` and `SATNAMD_ENABLE_ISSUER` ceremony values — WP-BUILD-07 env template (placeholder only, no values).

## 17. Risks, blockers, dependencies

The unbacked-up-remote tree risk persists (no push; the preserve mechanism is git + `.bak-*`). The `atomicIncrementCounter` field-preservation change is the only behavioral edit to the WP-BUILD-02-tested storage layer — it is covered by the existing monotonic tests plus the new preserve test (Step 2/5). In-memory rate-limit and PIN buckets reset on process restart (same as `pinVerifier`; persistent rate limiting is a future candidate). Single-instance atomicity (temp+rename) bounds the counter to one process; cross-process atomicity is the named future persistence design (carried). Sequencing: WP-BUILD-03 is strictly after WP-BUILD-01 and WP-BUILD-02 (both exit gates met); WP-BUILD-04 (birth) may proceed after this package's gate; no parallel work on the same files. The five mounts exist ONLY when the flag is on — the flag stays off in every default boot until the founder flips it (D1).

## 18. Recommended next action

Founder answers the six decision items in Section 14 (D1-D6); the plan then routes to the Security Agent for the per-package WP-BUILD-03 review (build plan Section 8; work states: `Awaiting Founder Decision` → `Ready for Implementation`), then to the Implementation Agent as ONE change-group dispatch with this plan as the canonical brief, a checkpoint file under the owning task planning folder, `.bak-*` snapshots before edits, and a boundary commit at the passed gate (Work-Package Commit Rule 2026-09-03). No new dependency, no live contact, no deploy in this package. After the package gate, WP-BUILD-04 (birth wiring) is next in dependency order.

## 19. Findability footer

File existence: this artifact exists at `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-build03-plan.md` (confirmed by successful write). Checkpoint exists at `...\checkpoint-wp-build03-plan-2026-09-28.md` (written first, before any other command; session id `wp-build03-plan-2026-09-28`, plan id `28-plan-n424-mfa-lnbits-removal`, childPids []). Grep round-trip: search for marker `WP-BUILD-03-PLAN-2026-09-28` in the plan folder returned matches in this file (marker line plus this footer line — one grep round-trip completed and recorded here). Modality: text-only Tier 0; no image, screenshot, chart, diagram, or video source used; no vision model invoked.

## 20. Commit evidence

No commit (plan only). No git add, commit, remote add, or push ran in this session. No satnamd, satnam-v0.2, or Company OS code file was edited, added, or deleted by this plan; the sole writes are this plan artifact and the checkpoint file in the planning folder. `.env` never opened.
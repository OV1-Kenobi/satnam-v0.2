---
type: plan
date: 2026-09-28
project: n424-mfa-lnbits-removal
status: draft
tags: [satnamd, build-plan, vault, custody, wp-build-02, n424, pin-gate]
---

# WP-BUILD-02 — Vault and custody module (verbatim change-group implementation plan)

Marker: WP-BUILD-02-PLAN-2026-09-28.

This is the verbatim WP-BUILD-02 change-group plan. Scope authority is Section 5 WP-BUILD-02 of the approved build plan at `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-satnamd-build-plan.md` (marker WP-SATNAMD-BUILD-PLAN-2026-09-28), the WP-BUILD-02 verdict and conditions of the plan-level security review at `...\wp-satnamd-build-plan-secreview.md` (marker WP-SATNAMD-BUILD-PLAN-SECREVIEW-2026-09-28), the founder dry-run correction addendum at `...\dry-run-correction-addendum.md` (real Vault and custody now; placeholders only at external boundaries), and the Bot-Mother review at `...\bot-mother-review.md` (marker BOT-MOTHER-REVIEW-2026-09-28-SATNAM). Founder-directed package start confirmed in the current task: this plan is produced verbatim; plan only, no code edits, no commit, no push, no install, no live contact, `.env` never opened.

## 1. Objective

Create the missing Vault/custody module in `C:\Users\ov1kn\satnamd` that names the shared path conventions with the PWA (PRD paths), provides file-permission-aware storage encrypted at rest on the local filesystem using the in-use noble-ciphers 2.1.1 API, implements a satnamd-native PIN-gated release (the argon2 pattern is verified in satnam-v0.2 but is NOT copied and NO second dependency is introduced), provides an atomic monotonic counter persistence handle, revoke-mark propagation, and rotation entry points — with no routes wired in this package, no secret value written to any log, no secret value in any shared store, and no server-copyable secret. Unit tests use an in-memory/temp-directory fake vault with synthetic secrets only. The module is the custody design that security finding F-SEC-04 needs; it does not by itself close F-SEC-04 (ceremony, permission bits, and backup remain deferred by design per the security review).

Request class: Security-sensitive (secrets custody, key management, PIN-gated release, backup descriptor shape) within an already security-reviewed build plan. Minimum flow retained: change plan + Security review of this plan + founder scope decision before implementation dispatch.

## 2. Inputs used (evidence)

All reads were read-only. `.env` was never opened. No code was edited, no install ran, no live surface was contacted.

- `wp-satnamd-build-plan.md` (291 lines, full) — WP-BUILD-02 scope, allow-list, tasks, exit gate, rollback, founder gates.
- `wp-satnamd-build-plan-secreview.md` (85 lines, full) — WP-BUILD-02 verdict APPROVED-WITH-CONDITIONS and its three named conditions.
- `dry-run-correction-addendum.md` (46 lines, full) — build order item 3 "Vault and custody module: issuer key, card objects, counters, PIN-gated release, backup paths, no values in shared stores".
- `bot-mother-review.md` (79 lines, full) — satnamd reality on disk; issuer-key custody gap; birth must reuse `Vault storeNsec agent/{label}.nsec`; no split-brain.
- `C:\Users\ov1kn\satnamd\package.json` (43 lines) — dependencies: `@noble/ciphers` pinned exact `2.1.1` (WP-BUILD-01 pin landed), `bcryptjs ^3.0.2`, no argon2, no vault backend; scripts `type-check = tsc --noEmit`, `test = vitest run`.
- `C:\Users\ov1kn\satnamd\tsconfig.json` — NodeNext, strict, rootDir src, tests excluded.
- `C:\Users\ov1kn\satnamd\src\index.ts` (409 lines) — boot tail at lines 391-409; commented issuer/birth mount markers; bearer + redacted-log conventions.
- `C:\Users\ov1kn\satnamd\src\lib\config.ts` (54 lines) — fail-closed boot pattern (`requireHexEnv`, `requireToken`, `requirePinHash`, `fatal`).
- `C:\Users\ov1kn\satnamd\src\lib\nfc\verifier.ts` (60 lines) — HMAC demo simulation surface; real SUN migration is future (WP-BUILD-03).
- `C:\Users\ov1kn\satnamd\src\lib\registrar.ts` (74 lines) — fail-closed registrar; `_getSeckeyForSigning` internal pattern (private, never exported as response).
- `C:\Users\ov1kn\satnamd\src\lib\botMother.ts` (68 lines) — `agentNsecRef: \`agent/${safe}.nsec\`` at line 52; TODO at line 66: "Vault storeNsec, NIP-26 delegation from Guardian, Supabase mirror".
- `C:\Users\ov1kn\satnamd\src\lib\nfcIssuer.ts` (45 lines) — real `cmac` import from `@noble/ciphers/aes.js`; vault path comments at lines 42-44 (`vault nfc/issuer.key`, `loadVault()`).
- `C:\Users\ov1kn\satnamd\src\lib\auth\pinVerifier.ts` (97 lines) — existing bcrypt verifier semantics: `bcrypt.compare(pin, config.pinHash)`, 5 tries, 5-min lockout, bucket map, `_clearBucketsForTests`.
- `C:\Users\ov1kn\satnamd\scripts\hash-pin.ts` (12 lines) — `bcrypt.hash(pin, 10)`; PIN convention is 6-digit → bcrypt hash in `SATNAMD_PIN_HASH`.
- `C:\Users\ov1kn\satnamd\tests\` listing — 9 files: `setup-env.ts`, `wp01-gate.test.ts`, `wp02-gate.test.ts`, `wp03-f1-fix.test.ts`, `wp03-gate.test.ts`, `wp04-payment-broker.test.ts`, `wp05-signer-proxy.test.ts`, `wp06-aes-cmac-vectors.test.ts`, `wp06-fail-closed-boot.test.ts`. Naming convention `wp0N-*.test.ts`; `setup-env.ts` sets synthetic secrets before config module evaluation.
- `C:\Users\ov1kn\satnamd\tests\setup-env.ts` (11 lines) — synthetic test-only secrets pattern.
- `C:\Users\ov1kn\satnamd\tests\wp06-aes-cmac-vectors.test.ts` (59 lines) — vitest conventions; RFC 4493 vectors against installed `@noble/ciphers` 2.1.1.
- `C:\Users\ov1kn\satnamd\node_modules\@noble\ciphers\package.json` — version 2.1.1 verified installed; exports `./aes.js`, `./chacha.js`, `./utils.js`, `./webcrypto.js`.
- `C:\Users\ov1kn\satnamd\node_modules\@noble\ciphers\aes.d.ts` — `gcm(key, nonce, AAD?) => Cipher`, `cmac(key, message) => Uint8Array` verified.
- `C:\Users\ov1kn\satnamd\node_modules\@noble\ciphers\chacha.d.ts` — `xchacha20poly1305: ARXCipher` `(key, nonce, AAD?) => CipherWithOutput`, `nonceLength: 24`, `tagLength: 16` verified; doc: "Can be safely used with random nonces (CSPRNG)".
- `C:\Users\ov1kn\satnamd\node_modules\@noble\ciphers\utils.d.ts` — `randomBytes(bytesLength?)`, `bytesToHex`, `hexToBytes`, `utf8ToBytes`, `bytesToUtf8`, `equalBytes` verified.
- `C:\Users\ov1kn\Documents\satnam-v0.2\src\lib\nfc\pin-gate.ts` (349 lines, read-only, NOT copied) — confirmed it uses `argon2id` from `@noble/hashes/argon2` with params `{ m: 65536, t: 3, p: 4 }`, stores verifier at `nfc/{card_uid}.pin_verifier`; satnamd has no `@noble/hashes` dependency, so argon2 is NOT a satnamd-native option without a new dependency.
- PRD grep over `C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\09-september\27-prd-n424-mfa\PRD-N424-MFA-Mobile-Signing.md` — path conventions at lines 46-50 (`nfc/issuer.key`, `nfc/cards/{id}.json`, `nfc/counters/{id}.json`, `nfc/backups/{id}.json`, `vault/agent/{id}.nsec`); PIN overlay `argon2id(PIN, salt) → xorWrappingKeys`; backup client-side AES-GCM.
- Git read-only checks: `C:\Users\ov1kn\Documents` is a git repo with no commits; `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS` is a git repo (HEAD 188c4cc); `C:\Users\ov1kn\Documents\satnam-v0.2` and `C:\Users\ov1kn\.config\opencode` are git repos; `C:\Users\ov1kn\satnamd` is a git repo on branch `main` with the founder-named baseline commit `171043a827521cf0be7db23c3545d9b04405873b` as HEAD (five-commit chain `6fcc14f` → `b977e4c` → `5ff48e3` → `c7c82f6` → `171043a`), working tree clean — verified 2026-09-28 (see Section 14).

Baseline gates are taken as extended, not re-proved (per build plan Section 12 assumption): local tsc exit 0, vitest green including the WP-BUILD-01 vector file.

## 3. Scope

Included (this package):

- New `src/lib/vault/` module (directory of five files — see Section 4), with the public Vault client interface, path conventions, at-rest AEAD sealing via the installed noble-ciphers 2.1.1 API, file-permission-aware storage on the local filesystem, satnamd-native PIN-gated release via the existing bcrypt verifier semantics, atomic monotonic counter persistence handle, revoke-mark propagation, and rotation entry points.
- `src/lib/config.ts` edit: required `SATNAMD_VAULT_KEY` (32-byte hex, fail-closed) and `SATNAMD_VAULT_ROOT` (default `data/vault` under cwd).
- `src/index.ts` boot wiring only: vault initialization at boot with fail-closed exit on failure. No route imports the Vault (WP-BUILD-02 exit gate preserved).
- `tests/setup-env.ts` edit: synthetic `SATNAMD_VAULT_KEY` so the existing suite stays green after the fail-closed config change.
- New `tests/wp06-vault-custody.test.ts`.
- New `docs/vault-paths.md` (paths and custody only, zero values).

Explicitly out of scope (each deferred to its named follow-up):

- Issuer mount wiring (init/provision/scan/wipe/backup) — WP-BUILD-03, behind flags, requires WP-BUILD-02 exit gate met.
- Birth mount wiring — WP-BUILD-04, requires WP-BUILD-02 exit gate met.
- Hardware: real NFC tags, tap, PN532, Web NFC, PIN-overlay on hardware — deferred to named authorizations.
- Live secrets: no real issuer key, registrar key, nsec, PIN, or vault key is created, imported, exported, or backed up under this package (AUTH-ISSUER-KEY).
- Deploy: no deployment, migration, merge, push, or production configuration change.
- Any real Vault backend selection or provisioning beyond the local filesystem (AUTH-VAULT-BACKEND — named deferral).
- `verifyScanStub` in `nfcIssuer.ts` (WP-BUILD-03 remit), the HMAC demo simulation in `verifier.ts` (future SUN migration), and the `_demo_mockTagResponse`/payment mock removal (WP-BUILD-06 remit).
- FROSTR tag bindings, wrapping-PIN holders for agent shares, and revoke plus version propagation across birthed shares — design records only per Bot-Mother review, stay out of this package.

## 4. Exact file allow-list (every path justified)

Implementation dispatches may touch ONLY these paths. Any other path requires a plan revision and stops under production-change stop conditions.

| # | Path | Action | Justification |
|---|---|---|---|
| 1 | `C:\Users\ov1kn\satnamd\src\lib\vault\index.ts` | new | Public Vault client interface and factory (`createVault` for tests, `initVault` for boot); the single import surface WP-BUILD-03/04 will use; holds the fail-closed release logic. Founder-directed module directory replaces the build plan's single `src/lib/vault.ts` (Section 13 decision D2). |
| 2 | `C:\Users\ov1kn\satnamd\src\lib\vault\paths.ts` | new | Canonical path convention constants and the safe-relative-path guard; single source of truth mirrored by `docs/vault-paths.md`; PRD path conventions (`nfc/issuer.key`, `nfc/cards/{id}.json`, `nfc/counters/{id}.json`, `nfc/backups/{id}.json`, `vault/agent/{label}.nsec`) and botMother/nfcIssuer TODO paths. |
| 3 | `C:\Users\ov1kn\satnamd\src\lib\vault\seal.ts` | new | At-rest AEAD sealing with the installed noble-ciphers 2.1.1 API (XChaCha20-Poly1305, 24-byte random nonce, path-bound AAD); no plaintext secret ever touches disk; anti-server-copy property. |
| 4 | `C:\Users\ov1kn\satnamd\src\lib\vault\storage.ts` | new | File-permission-aware storage: vault root 0700, files 0600, atomic temp+rename writes, traversal/symlink rejection, monotonic counter read-modify-write. |
| 5 | `C:\Users\ov1kn\satnamd\src\lib\vault\pinGate.ts` | new | satnamd-native PIN-gated release via the existing bcrypt verifier semantics (`verifyPin`); the argon2-style pattern verified in satnam-v0.2 is NOT copied and NO second dependency is added. |
| 6 | `C:\Users\ov1kn\satnamd\src\lib\config.ts` | edit | Add required `SATNAMD_VAULT_KEY` (32-byte hex, fail-closed per F-SEC-03) and `SATNAMD_VAULT_ROOT`; build plan's WP-BUILD-02 allow-list already includes config.ts. |
| 7 | `C:\Users\ov1kn\satnamd\src\index.ts` | edit | Boot-time vault initialization only (fail-closed exit on unusable vault root); permitted "index.ts wiring"; no route imports Vault (exit gate). |
| 8 | `C:\Users\ov1kn\satnamd\tests\setup-env.ts` | edit | Add synthetic `SATNAMD_VAULT_KEY` (test-only, same pattern as existing rows); REQUIRED so the existing suite stays green after config.ts gains a required env var; no real secret. |
| 9 | `C:\Users\ov1kn\satnamd\tests\wp06-vault-custody.test.ts` | new | Custody test file per build plan naming; in-memory/temp fake vault, synthetic secrets only. |
| 10 | `C:\Users\ov1kn\satnamd\docs\vault-paths.md` | new | Paths and custody doc with zero values (build plan allow-list + security-review condition SEC-REVIEW-C2). |

Invariants enforced across every file: no secret VALUE is written into any shared store (no module-level secret cache, no export of the vault key, no secret in responses/logs/errors); no server-copyable secret (sealed files only, AAD path binding, key never stored beside ciphertext); no new dependency is introduced by this package.

## 5. Vault path conventions (from PRD and botMother/nfcIssuer TODOs)

All paths are RELATIVE to the vault root (`SATNAMD_VAULT_ROOT`, default `data/vault` under cwd). These are the PRD conventions (PRD lines 46-50), the botMother `agentNsecRef` (botMother.ts line 52), and the nfcIssuer commented mounts (nfcIssuer.ts lines 42-44), adopted verbatim:

| Relative path | Purpose | Custody | Rotation | Revoke | PIN gate |
|---|---|---|---|---|---|
| `nfc/issuer.key` | 16-byte AES IssuerKey, sealed (one per registrar) | Sealed at rest; only releasable through the PIN-gated release surface in this package | `rotateSecret` primitive exists; actual issuer-key rotation stays founder-gated (AUTH-ISSUER-KEY) | Revoke-mark applicable | Yes (release surface) |
| `nfc/cards/{id}.json` | Card object `{ uid, version, id, k0..k4, createdAt }` sealed | Sealed at rest; released only with correct PIN | Version increments on rotation primitive | `revokeMark` blocks release with reason `revoked` | Yes |
| `nfc/counters/{id}.json` | `{ lastCtr: number }` sealed — monotonic SUN counter per ID | Sealed; tamper fails closed | Replaced atomically on advance | N/A (counter lifecycle follows card) | No (internal handle) |
| `nfc/backups/{id}.json` | Encrypted backup descriptor (wrapped only, never raw nsec/issuer key) | Sealed descriptor; shape defined here, live backup execution deferred | Named in docs; mechanism acceptance founder-gated | Mark applies | Yes (release surface) |
| `vault/agent/{label}.nsec` | NIP-06 nsec for birthed agents, gated by PIN+tap per PRD | Sealed at rest; `storeNsec`/`loadNsec` primitives; birth wiring (WP-BUILD-04) calls them | Rotation primitive | Mark applies | Yes |

`{id}` = 16-hex-char card ID from `deriveCardKeys`; `{label}` = `[a-z0-9_-]{1,64}` after botMother's `toLowerCase().replace(/[^a-z0-9_-]/g, "")` convention (botMother.ts line 50) — the vault validates the label itself and fails closed on anything else.

## 6. Security-review WP-BUILD-02 conditions — mapping to steps or named deferrals

| Condition (source) | Mapping |
|---|---|
| "shared path conventions founder-approved" (secreview WP-BUILD-02 C1; build plan entry gate) | Implementation Step 1 (paths.ts) + Step 10 (docs/vault-paths.md) + Founder Decision D1. Implementation start is blocked until D1 is recorded (entry gate). |
| "docs carry paths and custody only with zero values" (secreview C2) | Implementation Step 10 + acceptance criterion AC-8 (secret-scan over `docs/vault-paths.md` returns zero matches). |
| "real Vault backend selection and provisioning stay under their own authorization" (secreview C3) | Named deferral AUTH-VAULT-BACKEND. This package implements the local-filesystem backend only. Any OPFS/remote/other mechanism = escalation trigger E2. |
| "WP-BUILD-01 exit gate met" (build plan entry gate) | Verified on disk: `@noble/ciphers` pinned exact `2.1.1` in package.json, `tests/wp06-aes-cmac-vectors.test.ts` exists, `nfcIssuer.ts` imports real `cmac`. Gate re-run (tsc + vitest) listed as `[REQUIRES VERIFICATION]` at implementation start (Section 13 RV-1). |
| "no route imports Vault yet" (build plan exit gate) | Implementation Step 7 (boot-only wiring) + AC-9 code-read grep. |
| "rotation and backup mechanism acceptance" founder-gated (build plan founder gates) | Implementation Step 9 primitives (`rotateSecret`, backup descriptor shape in `paths.ts`/docs) + Founder Decision D3. Primitive ships; execution of rotation/backup stays gated (AUTH-ISSUER-KEY, AUTH-VAULT-BACKEND). |
| F-SEC-04 "addressed in design, not closed" (secreview findings) | This package builds the custody design only. Ceremony, permission bits, and backup records remain deferred to VPS authorization (recorded, not claimed closed). |
| "no values in shared stores" (dry-run addendum item 3) | Invariant across all steps + AC-6 (no module-level secret cache) + AC-5 (no secret in logs). |

## 7. Implementation steps (verbatim)

Run strictly in order. Each step ends with its acceptance criteria and exact commands. Steps 1-5 may be developed in one implementation pass only after Steps 1-2 gates pass; Steps 6-10 are the wiring and proof pass. All commands run from `C:\Users\ov1kn\satnamd`.

### Step 1 — `src/lib/vault/paths.ts` (path conventions + safe-relative guard)

Imports: none beyond Node built-ins (no new dependency).

Contents (verbatim requirements):

- `export const VAULT_KIND = { ISSUER_KEY: "nfc/issuer.key", CARDS: "nfc/cards", COUNTERS: "nfc/counters", BACKUPS: "nfc/backups", AGENTS: "vault/agent" } as const;`
- `export function issuerKeyPath(): string` → `"nfc/issuer.key"`.
- `export function cardPath(id: string): string` → `nfc/cards/${id}.json`; validate `id` matches `/^[0-9a-f]{16}$/`, else throw `invalid_card_id`.
- `export function counterPath(id: string): string` → `nfc/counters/${id}.json`; same id validation.
- `export function backupPath(id: string): string` → `nfc/backups/${id}.json`; same id validation.
- `export function agentNsecPath(label: string): string` → `vault/agent/${label}.nsec`; validate label matches `/^[a-z0-9_-]{1,64}$/`, else throw `invalid_agent_label`.
- `export function assertSafeRelativePath(rel: string): void` — fail-closed guard: rel must be a non-empty string, must not start with `/`, must not contain `\` or `..`, must match `/^[a-z0-9/._-]+$/`, must not start or end with `/`. Throws `invalid_vault_path` otherwise. This is the path allow-list enforcement used by every storage call.
- Every path constant appears exactly once in this file; `docs/vault-paths.md` mirrors it (AC-8 keeps them in sync by test).

Acceptance criteria Step 1:

- AC-1.1 `npm run type-check` exits 0.
- AC-1.2 A vitest case in the new test file asserts `assertSafeRelativePath` rejects `"../etc/passwd"`, `"/abs"`, `"a\\b"`, `""`, `"nfc/.."`, and accepts `"nfc/cards/abcd1234abcd1234.json"` and `"vault/agent/agentic_nn.nsec"`.
- AC-1.3 A vitest case asserts `agentNsecPath` rejects `"../x"`, `"UPPER"`, `"label with space"`, and accepts `"agentic-nn_1"` → `"vault/agent/agentic-nn_1.nsec"`.

Command: `npx vitest run tests/wp06-vault-custody.test.ts -t "paths"` (once the test file exists; see Step 9 ordering note — Step 1 may be verified by tsc + the Step 9 test file at the end of the pass; gate ordering is Step 9 file written before Step 9 gate).

### Step 2 — `src/lib/vault/seal.ts` (at-rest AEAD, noble-ciphers 2.1.1 exact API)

Exact imports (verified against installed `@noble/ciphers` 2.1.1 type definitions):

```ts
import { xchacha20poly1305 } from "@noble/ciphers/chacha.js";
import { randomBytes, bytesToHex, hexToBytes, utf8ToBytes } from "@noble/ciphers/utils.js";
```

Exact signatures in use (verified from `chacha.d.ts` and `utils.d.ts`):

- `xchacha20poly1305(key: Uint8Array, nonce: Uint8Array, AAD?: Uint8Array) => CipherWithOutput` where `CipherWithOutput = { encrypt(plaintext: Uint8Array): Uint8Array; decrypt(ciphertext: Uint8Array): Uint8Array }`; `nonceLength = 24`, `tagLength = 16`. The 16-byte authentication tag is appended to the ciphertext by `encrypt` and expected by `decrypt` (no separate tag parameter).
- `randomBytes(bytesLength?: number): Uint8Array` — CSPRNG (OS-level `crypto.getRandomValues`).
- `bytesToHex`, `hexToBytes`, `utf8ToBytes` for field encoding.

Contents (verbatim requirements):

- `export type SealedEnvelope = { v: 1; alg: "xchacha20poly1305"; nonce: string; ct: string; aad: string; ver: number };` — all fields hex strings; `ver` is metadata (rotation version, default 1); NO plaintext secret field exists.
- `export function seal(secret: Uint8Array, aad: string, key: Uint8Array): SealedEnvelope` — `nonce = randomBytes(24)`; `const cipher = xchacha20poly1305(key, nonce, utf8ToBytes(aad)); const ct = cipher.encrypt(secret);` return envelope with `bytesToHex` fields, `ver: 1`.
- `export function unseal(envelope: SealedEnvelope, aad: string, key: Uint8Array): Uint8Array` — recompute `utf8ToBytes(aad)`; `xchacha20poly1305(key, hexToBytes(envelope.nonce), utf8ToBytes(aad)).decrypt(hexToBytes(envelope.ct))`. On ANY throw (tag mismatch, malformed) rethrow as `UnsealError` carrying ONLY `reason: "unseal_failed"` — never content.
- `export function parseEnvelope(json: string): SealedEnvelope` — strict parse; rejects non-object, `v !== 1`, unknown `alg`, non-hex `nonce` (must be 48 hex chars = 24 bytes), non-hex `ct` (must be at least 32 hex chars = 16-byte tag), non-integer `ver < 1`.
- AAD binding: `aad` is the canonical RELATIVE path of the object. A sealed file copied to another path cannot be unsealed (tag check fails) — this is the anti-server-copy property in addition to the key not being stored beside the ciphertext.
- Never log envelope contents, keys, or secrets; log lines carry only the relative path prefix and a reason.

Acceptance criteria Step 2:

- AC-2.1 Round-trip: `unseal(seal(secret, aad, key), aad, key)` equals `secret` for a 16-byte and a 32-byte secret (vitest, test-only synthetic values).
- AC-2.2 AAD binding: `unseal(seal(secret, "nfc/issuer.key", key), "nfc/cards/x.json", key)` throws `UnsealError` (proves copied-to-another-path fails — server-copy resistance).
- AC-2.3 Tamper: flipping one hex char of `ct` throws `UnsealError`.
- AC-2.4 `parseEnvelope` rejects malformed JSON, wrong `v`, wrong `alg`, short nonce, short `ct`.
- AC-2.5 Every sealed file on disk contains zero plaintext secret (verified by AC-7 secret-scan).

Command: `npx vitest run tests/wp06-vault-custody.test.ts -t "seal"`.

### Step 3 — `src/lib/vault/storage.ts` (file-permission-aware storage)

Imports: `node:fs/promises` (`mkdir`, `writeFile`, `readFile`, `rename`, `lstat`, `rm`), `node:path` (`resolve`, `dirname`, `join`, `relative`, `sep`), and `assertSafeRelativePath` from `./paths.js`.

Contents (verbatim requirements):

- `export type VaultStorage = { root: string };`
- `export async function initVaultRoot(root: string): Promise<VaultStorage>` — `mkdir(root, { recursive: true, mode: 0o700 })`; lstat root: fail closed if it exists and is not a directory or is a symlink; best-effort `chmod(root, 0o700)` (POSIX; on Windows dev-box mode bits are best-effort no-ops and ACL hardening is deferred to WP-BUILD-07 permission shape).
- `export async function writeVaultFile(storage, rel, data: Uint8Array, opts?: { createOnly?: boolean }): Promise<void>` — `assertSafeRelativePath(rel)`; `full = resolve(storage.root, rel)`; reject if `full` is not under `storage.root + sep`; lstat every path component and reject symlinks (fail-closed; junctions on Windows are detected by `lstat().isSymbolicLink()`); `mkdir(dirname(full), { recursive: true, mode: 0o700 })`; write to a temp file in the same directory (`writeFile(tmp, data, { mode: 0o600, flag: opts?.createOnly ? "wx" : "w" })`), then `rename(tmp, full)` (atomic); best-effort `chmod(full, 0o600)`. Temp names never contain secret values.
- `export async function readVaultFile(storage, rel): Promise<Uint8Array>` — same guards; lstat target must be a regular non-symlink file; `readFile(full)`.
- `export async function vaultPathExists(storage, rel): Promise<boolean>`.
- `export async function removeVaultFile(storage, rel): Promise<void>` — same guards; used only by revoke/rotation cleanup under explicit calls; deletion is preserve-aware (see Section 14).
- `export async function atomicIncrementCounter(storage, rel, expectedNext: number): Promise<{ ok: true; value: number } | { ok: false; reason: "stale" | "not_found" | "invalid" | "unseal_failed" }>` — monotonic handle: read and unseal the counters file via the seal layer with `aad = rel`; if missing → `not_found`; if the stored `lastCtr` is `>= expectedNext` → `{ ok:false, reason:"stale" }` (replay rejected); otherwise seal `{ lastCtr: expectedNext }` and write via temp+rename; return `{ ok:true, value: expectedNext }`. Any parse/unseal failure → `unseal_failed` (tamper fails closed). Single-instance atomicity via temp+rename; cross-process atomicity is a future persistence design (build plan Section 14 constraint, carried).
- Storage errors carry ONLY `rel` and a reason; never file contents.

Acceptance criteria Step 3:

- AC-3.1 `npm run type-check` exits 0.
- AC-3.2 vitest: `atomicIncrementCounter` accepts 5→6, rejects 6→5 with `stale` (replay), rejects 6→6 with `stale`.
- AC-3.3 vitest: new `VaultStorage` instance on the same temp root reads the persisted counter (restart simulation) and `atomicIncrementCounter(…, 7)` succeeds — counters persist monotonically across instances.
- AC-3.4 vitest: `writeVaultFile` with `rel = "../escape"` and `rel = "nfc\\evil"` throws `invalid_vault_path`; no file is written outside the root.
- AC-3.5 vitest: tampered counters file yields `unseal_failed`, never a decremented or accepted value.
- AC-3.6 vitest: file mode assertion on POSIX — a written file has mode `0o600` (skip assertion on win32 with `it.skipIf(process.platform === "win32")`; the dev box is win32, the VPS is the permission-bits evidence surface per F-SEC-04 deferral).

Command: `npx vitest run tests/wp06-vault-custody.test.ts -t "storage"`.

### Step 4 — `src/lib/vault/pinGate.ts` (satnamd-native PIN gate, bcrypt verifier semantics)

Exact import:

```ts
import { verifyPin } from "../auth/pinVerifier.js";
```

Design statement (verbatim requirement): satnam-v0.2's `pin-gate.ts` derives a PIN verifier with `argon2id` from `@noble/hashes/argon2` (`{ m: 65536, t: 3, p: 4 }`, 32-byte dkLen) and stores it at `nfc/{card_uid}.pin_verifier`. That code is NOT copied and that dependency is NOT added (satnamd has no `@noble/hashes`; adding it would be a second new dependency → escalation trigger E1). The satnamd-native equivalent of the argon2-style pattern is the server-side PIN gate the daemon already owns: a stored bcrypt verifier (`SATNAMD_PIN_HASH`, generated by `scripts/hash-pin.ts` via `bcrypt.hash(pin, 10)`), constant-time `bcrypt.compare`, and the rate-limited bucket in `pinVerifier.ts` (5 tries → 5-minute lockout). Same properties, same intent, zero new dependencies.

Contents (verbatim requirements):

- `export type PinGateResult = { ok: true } | { ok: false; reason: "no_hash_configured" | "invalid_format" | "rate_limited" | "incorrect"; retryAfterMs?: number; attemptsLeft?: number };`
- `export async function requirePinRelease(pin: string, bucketKey: string): Promise<PinGateResult>` — thin, testable wrapper over `verifyPin(pin, bucketKey)` returning the identical result union. It exists so the vault release path has one import point and tests can exercise the gate without HTTP. It adds no new state and never logs the PIN.
- `export function _clearPinBucketsForTests(): void` — delegates to `_clearBucketsForTests` from `pinVerifier.js` (existing test hook pattern).
- Option (founder-gated, NOT implemented in this package): if the founder later wants cryptographic PIN-binding server-side (the PRD `xorWrappingKeys` equivalent), the satnamd-native alternative is Node built-in `crypto.scrypt(pin, perObjectSalt, 32)` — built-in, zero new dependency, memory-hard, argon2-style; it would NOT trigger escalation E1 but deviates from the approved plan's "existing bcrypt verifier semantics" language, so it requires Founder Decision D4 before any implementation. Default posture: bcrypt-verifier gate.

Acceptance criteria Step 4:

- AC-4.1 vitest: correct PIN → `{ ok: true }`; wrong PIN → `{ ok: false, reason: "incorrect" }`; 5 wrong tries → `{ ok: false, reason: "rate_limited", retryAfterMs }`; non-6-digit PIN → `"invalid_format"` (reusing the existing `verifyPin` semantics exactly).
- AC-4.2 vitest: no PIN value ever appears in captured console output during gate use (see AC-5 log-spy pattern).
- AC-4.3 `npm run type-check` exits 0.

Command: `npx vitest run tests/wp06-vault-custody.test.ts -t "pin gate"`.

### Step 5 — `src/lib/vault/index.ts` (public Vault client)

Exact imports:

```ts
import { config } from "../config.js";
import { randomBytes, bytesToHex, hexToBytes, utf8ToBytes, bytesToUtf8 } from "@noble/ciphers/utils.js";
import { seal, unseal, parseEnvelope } from "./seal.js";
import { initVaultRoot, writeVaultFile, readVaultFile, vaultPathExists, removeVaultFile, atomicIncrementCounter } from "./storage.js";
import { requirePinRelease } from "./pinGate.js";
import * as PATHS from "./paths.js";
```

Contents (verbatim requirements):

- `export type Vault = { root: string; } & { [methods below] };`
- `export async function createVault(opts: { root: string; key: Uint8Array }): Promise<Vault>` — test/DI factory; `initVaultRoot(root)`; captures `key` in closure; NEVER stores the key on `this`/module state, never exports it.
- `export async function initVault(): Promise<Vault>` — `createVault({ root: config.vaultRoot, key: hexToBytes(config.vaultKey) })`; fail-closed: `config.ts` already refuses boot without `SATNAMD_VAULT_KEY`, and an unusable root throws here (boot exits non-zero via Step 7).
- Public surface (release is THE read surface; internal loads stay module-private):
  - `storeSecret(rel, secret: Uint8Array, opts?: { createOnly?: boolean }): Promise<{ ok: true; path: string; ver: number } | { ok: false; reason: string }>` — `assertSafeRelativePath`; `seal(secret, rel, key)`; `writeVaultFile`; returns path + version only.
  - `releaseWithPin(rel, pin, bucketKey): Promise<{ ok: true; secret: Uint8Array; ver: number } | { ok: false; reason: string; retryAfterMs?: number; attemptsLeft?: number }>` — order: (1) if `isRevoked(rel)` → `{ ok:false, reason:"revoked" }`; (2) `requirePinRelease(pin, bucketKey)` — any non-ok → return its result verbatim, never touching the file; (3) read + parse + `unseal(envelope, rel, key)`; on `UnsealError` → `{ ok:false, reason:"unseal_failed" }`; on missing file → `{ ok:false, reason:"not_found" }`; success returns secret + ver. NEVER returns secret bytes on any non-ok path.
  - `storeIssuerKey(key: Uint8Array): Promise<...>` → `storeSecret(PATHS.issuerKeyPath(), key, { createOnly: true })` (409-style fail on second store via `createOnly` → `{ ok:false, reason:"exists" }`).
  - `releaseIssuerKey(pin, bucketKey)` → `releaseWithPin(PATHS.issuerKeyPath(), pin, bucketKey)` — the ONLY public read path for the issuer key in this package (founder acceptance criterion: "issuer key round-trips into vault and out only with correct PIN").
  - `storeCardObject(id, cardJson: string)` → `storeSecret(PATHS.cardPath(id), utf8ToBytes(cardJson))`; `releaseCardObject(id, pin, bucketKey)` → `releaseWithPin(PATHS.cardPath(id), pin, bucketKey)`.
  - `storeNsec(label, nsecHex: string)` → validate label via `PATHS.agentNsecPath(label)` (throws `invalid_agent_label` → caller returns 400 in WP-BUILD-04); `storeSecret(PATHS.agentNsecPath(label), utf8ToBytes(nsecHex))`. This is the botMother.ts line 66 TODO primitive (storeNsec); WP-BUILD-04 calls it.
  - `releaseNsec(label, pin, bucketKey)` → `releaseWithPin(PATHS.agentNsecPath(label), pin, bucketKey)`.
  - `getCounter(id): Promise<number | null>`; `advanceCounter(id, nextCtr)` → `atomicIncrementCounter(storage, PATHS.counterPath(id), nextCtr)`.
  - `revokeMark(rel, reason: string, by: string): Promise<{ ok: true } | { ok: false; reason: string }>` — writes a sealed revoke envelope `{ v:1, alg:"xchacha20poly1305", nonce, ct, aad: rel + ".revoked", ver:1 }` whose plaintext is `{ revoked: true, at: <iso>, reason, by }`; `isRevoked(rel): Promise<boolean>` reads it. Revocation mark propagation: every `releaseWithPin` and every internal load checks the mark first → `revoked`. This is the primitive WP-BUILD-03 `wipe` will call; no route calls it in this package.
  - `rotateSecret(rel, newSecret): Promise<{ ok: true; ver: number } | { ok: false; reason: string }>` — entry point only: reads current envelope `ver`, seals `newSecret` with `ver + 1`, atomic replace; marks nothing revoked. Actual issuer-key rotation execution stays founder-gated (AUTH-ISSUER-KEY); the primitive ships and is unit-tested with synthetic secrets.
- Invariant (AC-6): NO module-level variable holds secret bytes between calls; every call reads + unseals on demand; the vault key is closure-captured and never exported; no secret is written to any shared/in-memory store.
- Log lines allowed (whitelist, all value-free): `[vault] store ok rel=<rel> ver=<n>`, `[vault] release ok rel=<rel> ver=<n>`, `[vault] release deny rel=<rel> reason=<reason>`, `[vault] revoke ok rel=<rel>`, `[vault] rotate ok rel=<rel> ver=<n>`, `[vault] counter ok rel=<rel> value=<n>` / `[vault] counter stale rel=<rel>`.

Acceptance criteria Step 5:

- AC-5.1 "Issuer key round-trips into vault and out only with correct PIN": vitest stores a 16-byte synthetic issuer key; `releaseIssuerKey(correctPin, bucket)` returns the exact bytes; `releaseIssuerKey(wrongPin, bucket)` returns `{ ok:false, reason:"incorrect" }` and no bytes; a second `storeIssuerKey` returns `{ ok:false, reason:"exists" }`; a fresh `createVault` on the same root (restart simulation) releases the same bytes with the correct PIN.
- AC-5.2 Revoke: `revokeMark` → `releaseWithPin` returns `{ ok:false, reason:"revoked" }` even with the correct PIN.
- AC-5.3 Fail-closed missing: `releaseWithPin` on a never-stored path → `{ ok:false, reason:"not_found" }`.
- AC-5.4 Tamper: one flipped hex char in the stored file → `{ ok:false, reason:"unseal_failed" }` with the correct PIN.
- AC-5.5 Rotation: `rotateSecret` returns `ver: 2`; subsequent release returns the new secret; the old secret is never returned.
- AC-5.6 No shared-store cache: after any release, `Object.keys(module)` / grep over the vault module shows no module-level Map/array holding secret values (code-read + behavior test asserting a second call re-reads from disk — mutate the file between calls and observe the changed value).

Command: `npx vitest run tests/wp06-vault-custody.test.ts -t "round-trip"`.

### Step 6 — `src/lib/config.ts` edit (fail-closed vault key + root)

Verbatim additions:

- Add near the existing `requireHexEnv` uses: `vaultKey: requireHexEnv("SATNAMD_VAULT_KEY", 32),` (32 bytes hex = 64 hex chars; missing/placeholder → `fatal`, consistent with F-SEC-03 fail-closed boot).
- Add: `vaultRoot: process.env.SATNAMD_VAULT_ROOT ?? resolve(process.cwd(), "data", "vault"),` with `import { resolve } from "node:path";` at the top.
- No other config change. The `.env` file is never opened; the operator adds `SATNAMD_VAULT_KEY` per WP-BUILD-07 env template (placeholder only, later package).

Acceptance criteria Step 6:

- AC-6.1 `npm run type-check` exits 0.
- AC-6.2 vitest (existing `wp06-fail-closed-boot.test.ts` pattern): boot with `SATNAMD_VAULT_KEY` unset exits non-zero with a FATAL message naming the variable (the existing fail-closed boot test convention extends to the new var).
- AC-6.3 `npm test` — the ENTIRE existing suite stays green after `tests/setup-env.ts` supplies the synthetic key (Step 8). This is the suite-preservation gate.

Command: `npm test`.

### Step 7 — `src/index.ts` edit (boot-only vault init, no routes)

Verbatim requirements:

- Add `import { initVault } from "./lib/vault/index.js";` with the other imports.
- Wrap the current boot tail (lines 391-409, `app.listen` + signal handlers) in an `async function main()`: inside it, `const vault = await initVault();` FIRST, then `app.listen(...)` as today; `main().catch((e) => { console.error(\`[satnamd] FATAL vault init failed: ${(e as Error).message}\`); process.exit(1); });`. The failure message carries only the reason, never secret values.
- The `vault` handle is used ONLY inside `main()` for initialization; NO route handler imports or references the vault in this package (WP-BUILD-03/04 wire routes in their packages). The commented mount markers at lines 407-409 stay untouched.
- Signal handlers keep the current behavior.

Acceptance criteria Step 7:

- AC-7.1 `npm run type-check` exits 0.
- AC-7.2 `npm test` green.
- AC-7.3 Boot with an unusable vault root (`SATNAMD_VAULT_ROOT` pointed at a file path) exits non-zero — proven by a boot test or an explicit `initVault` rejection test with the fail-closed boot convention.
- AC-7.4 No-route-import gate (build plan exit gate): code read + grep prove `src/index.ts` references `vault` only inside `main()`; no route handler (functions registered with `app.<verb>`) references the vault handle. Grep evidence: `rg -n "vault" src/index.ts` output attached at gate; every match is in the import line, the `main()` body, or a comment.

Command: `npm run type-check && npm test`.

### Step 8 — `tests/setup-env.ts` edit (synthetic vault key)

Verbatim addition (same pattern as existing rows, test-only synthetic value):

```ts
process.env.SATNAMD_VAULT_KEY ??= "dd".repeat(32); // 32 bytes hex, test-only
```

Justification: `config.ts` now requires `SATNAMD_VAULT_KEY` at module load (fail-closed); every existing test imports modules that import `config.ts`, so without this row the entire suite fails boot. This mirrors the existing four rows exactly. No real secret is used; the dotenv non-override property keeps live `.env` values out of tests.

Acceptance criteria Step 8:

- AC-8.1 `npm test` — all existing tests pass (suite preservation).
- AC-8.2 The added row is the ONLY change to this file (diff shows one line).

Command: `npm test`.

### Step 9 — `tests/wp06-vault-custody.test.ts` (custody tests)

Conventions: vitest `describe/it/expect`; NodeNext `.js` import suffixes; temp vault roots via `node:os` tmpdir + `node:crypto.randomUUID` created in `beforeEach` and removed in `afterEach`; synthetic secrets only (fixed hex fixtures labeled test-only, never derived from `.env`); bucket keys unique per test to avoid cross-test lockout; `_clearPinBucketsForTests()` in `beforeEach`.

Test cases (exact names — the acceptance commands filter on these):

- `describe("vault paths")` — AC-1.2, AC-1.3.
- `describe("vault seal")` — AC-2.1 through AC-2.4.
- `describe("vault storage")` — AC-3.2 through AC-3.6.
- `describe("pin gate")` — AC-4.1, AC-4.2.
- `describe("issuer key round-trip")` — AC-5.1 (the founder-named test: issuer key round-trips into vault and out only with correct PIN; covers store, correct-PIN release, wrong-PIN deny, exists-on-second-store, restart persistence).
- `describe("counter monotonic persistence")` — AC-3.2/AC-3.3 plus `getCounter` (the founder-named test: counters persist monotonically; replay rejected).
- `describe("revoke and rotation")` — AC-5.2, AC-5.5.
- `describe("fail-closed custody")` — AC-5.3, AC-5.4, AC-5.6.
- `describe("no secret in logs")` — the founder-named test: install a `vi.spyOn(console, "log")`/`console.error` spy; run store/release/revoke/rotate with a KNOWN secret value (e.g., `"deadbeef…"` fixture); assert NO captured line contains the secret hex, its base64, or any 16+ consecutive hex chars equal to the fixture; assert captured lines match the Section 5 whitelist shape (path + reason only). Also assert `console.error` paths (unseal failure) carry no content.

Acceptance criteria Step 9:

- AC-9.1 Targeted run: `npx vitest run tests/wp06-vault-custody.test.ts` — all cases pass.
- AC-9.2 Founder-named round-trip: `npx vitest run tests/wp06-vault-custody.test.ts -t "round-trip"` — pass.
- AC-9.3 Founder-named monotonic: `npx vitest run tests/wp06-vault-custody.test.ts -t "monotonic"` — pass.
- AC-9.4 Founder-named no-secret-in-logs: `npx vitest run tests/wp06-vault-custody.test.ts -t "no secret"` — pass.
- AC-9.5 `npm test` — full suite green (existing + new).

Commands (exact):

```text
npx vitest run tests/wp06-vault-custody.test.ts
npx vitest run tests/wp06-vault-custody.test.ts -t "round-trip"
npx vitest run tests/wp06-vault-custody.test.ts -t "monotonic"
npx vitest run tests/wp06-vault-custody.test.ts -t "no secret"
npm test
```

### Step 10 — `docs/vault-paths.md` (paths and custody only, zero values)

Contents (verbatim requirements):

- One row per path from Section 5: relative path, purpose, custody, rotation, revoke, PIN gate — exactly matching `paths.ts` (AC-8 keeps docs and code in sync).
- Explicit statements: "This document contains zero secret values"; "No issuer key, card key, nsec, PIN, or vault key material appears in this file"; backup descriptor shape (wrapped descriptor only, never raw nsec or issuer key); F-SEC-04 ceremony, permission bits, and backup record remain deferred to VPS authorization.
- No `.env` contents, no example secret values, no 64-hex strings, no bech32 (`nsec1`, `noffer1`) strings.

Acceptance criteria Step 10:

- AC-10.1 Secret-scan over the docs file returns zero matches: `rg -n "[0-9a-f]{64}|nsec1|noffer1|ndebit1|nmanage1" docs/vault-paths.md` → no output (exit code 1).
- AC-10.2 Secret-scan over the vault module returns zero matches: `rg -n "[0-9a-f]{64}" src/lib/vault` → no output. (The only permitted hex constants in the vault module are non-secret structural constants; any 64-hex string in `src/lib/vault` is a defect.)
- AC-10.3 Path rows in `docs/vault-paths.md` match `paths.ts` constants exactly (vitest or manual read at gate; one row per path).

Command: `rg -n "[0-9a-f]{64}|nsec1|noffer1|ndebit1|nmanage1" docs/vault-paths.md; rg -n "[0-9a-f]{64}" src/lib/vault` — both must produce zero matches (exit 1), plus `npm run type-check`.

## 8. Package exit gate (all must hold)

- `npm run type-check` exit 0, log path attached.
- `npm test` all-pass (existing suite + `wp06-vault-custody.test.ts`), log path attached.
- Targeted test runs for the three founder-named behaviors pass with log paths attached (AC-9.2, AC-9.3, AC-9.4).
- Secret-scan zero matches over `docs/vault-paths.md` and `src/lib/vault` (AC-10.1, AC-10.2).
- `docs/vault-paths.md` lists every path exactly once with custody, rotation, revoke, PIN-gate behavior (AC-10.3).
- No-route-import grep over `src/index.ts` proves boot-only wiring (AC-7.4).
- No file outside the Section 4 allow-list was touched (diff read).
- No new dependency was added (package.json/package-lock.json diff = empty; noble-ciphers 2.1.1 pin unchanged).
- Gate re-run of the WP-BUILD-01 baseline recorded (RV-1).

## 9. Rollback (per approved build plan, amended for the module directory)

- Delete the new files/directory: `src/lib/vault/` (five files), `tests/wp06-vault-custody.test.ts`, `docs/vault-paths.md`.
- Revert the three edited files to pre-package state: `src/lib/config.ts`, `src/index.ts`, `tests/setup-env.ts`. Preserve-before-delete applies: `.bak-*` copies of every file touched are created BEFORE any edit at implementation time (Standard D, LRN-2026-071/080), including `.bak-vault-2026-09-28` snapshots of the new files' pre-edit absence is not needed — the rule covers existing files; the new files are deleted outright per the plan's deletion disposition N/A with no recoverable-value loss because they are regenerable code covered by the preserve snapshot of the module (captured `.bak-vault-*` at gate pass per Standard D keep-N).
- No lockfile restore needed: this package adds no dependency, so `package-lock.json` is untouched.
- Re-run `npm run type-check` and `npm test` to baseline; record the log paths.

## 10. Loop-vs-escalate call

- LOOP (fix within this package, no re-plan): a test failure or design gap inside the Section 4 allow-list — fix within the five vault files + test file + the three wiring files, re-run the affected gates, and record the corrective commit at the package gate (Work-Package Commit Rule 2026-09-03 applies at gate pass).
- ESCALATE (stop, return to Engineering Lead + founder decision; never fix silently):
  - E1 — the module needs a SECOND new dependency (beyond noble-ciphers 2.1.1 already pinned by WP-BUILD-01). Examples: `@noble/hashes/argon2`, `sodium-native`, a vault backend SDK, a storage driver. E1 is triggered by any argon2-style PIN KDF that requires an install.
  - E2 — OPFS/file-storage semantics require a NEW mechanism (browser OPFS vault, Supabase remote vault, a different storage engine, cross-process locking). This package implements local-filesystem only; anything else is AUTH-VAULT-BACKEND.
  - E3 — any secret would be SERVER-COPYABLE: plaintext key files, keys in shared stores, an unauthenticated read surface for secret material, an envelope without AAD path binding, or the vault key stored beside the ciphertext.
  - E4 — any deviation from the Section 4 allow-list, any founder decision point (Section 13) answered without founder input, or a pre-existing defect outside this package's remit that the package must fix to proceed (e.g., a defect in `pinVerifier.ts` surfaced by the gate).
- Escalation reports state the trigger letter, the evidence, and the recommended decision; nothing is waived.

## 11. Data, tenant, privacy, and integration impact

No customer data, PII, payment data, or production exports are handled. Synthetic test secrets are used in tests and labeled test-only (consistent with `tests/setup-env.ts`). The vault holds only secrets created under future authorizations (AUTH-ISSUER-KEY for the issuer key; WP-BUILD-04 for agent nsecs). No tenant/isolation surface opens: no routes are wired. The PWA must not code against assumed vault paths before WP-BUILD-03/04 land; the path conventions here are the contract.

## 12. Migration, observability, health-check, deployment

No migration is in scope (any schema change requires an ADR plus separate authorization). Observability: redacted logs only, whitelist in Step 5; no secret in any log; health route unchanged (this package adds no route). Deployment: none. Any deploy requires a valid Founder Deployment Authorization matching exact artifact, environment, scope, and window; this plan authorizes nothing beyond local file writes inside the allow-list at implementation time.

## 13. Founder decision items (required before implementation dispatch; each is self-contained)

1. **Approve the Vault path conventions** (Section 5): adopt as proposed, or amend. Recommendation: adopt — they are the PRD conventions and the botMother/nfcIssuer TODO paths verbatim, so wiring packages and the PWA stay consistent. Security-review condition C1; implementation start is blocked until this is recorded.
2. **Approve the module structure change**: the build plan's WP-BUILD-02 allow-list names a single `src/lib/vault.ts`; this plan (per founder direction in the current task) uses a `src/lib/vault/` directory of five files with the same public surface. Recommendation: approve — the directory keeps custody/sealing/storage/PIN concerns separated and each file small and reviewable.
3. **Approve the PIN-gate design**: bcrypt-verifier gate via the existing `verifyPin` semantics (recommended; matches the approved plan's "existing bcrypt verifier semantics" and adds no dependency), versus the optional `crypto.scrypt` PIN-derived wrapping key (no new dependency, closer to the PWA `xorWrappingKeys` semantics, but a deviation from the approved plan language). Recommendation: bcrypt-verifier gate now; scrypt option only if the founder later wants cryptographic PIN-binding server-side (D4).
4. **Approve the required `SATNAMD_VAULT_KEY` env var** (32-byte hex, fail-closed boot) and the one-line `tests/setup-env.ts` synthetic-key addition. Recommendation: approve — consistent with F-SEC-03 and the existing verifier-key pattern; the test bootstrap must supply it or the whole suite fails boot.
5. **Acknowledge the baseline-commit verification status** (Section 14): the founder-named baseline `171043a827521cf0be7db23c3545d9b04405873b` is VERIFIED on disk as of 2026-09-28 — it is the current HEAD of the git repository at `C:\Users\ov1kn\satnamd` (`git cat-file -t` = `commit`; commit chain `6fcc14f` → `b977e4c` → `5ff48e3` → `c7c82f6` → `171043a`; working tree clean on branch `main`), and the verified earlier boundary SHAs are listed in Section 14. Recommendation: at implementation start, the executing agent additionally snapshots `.bak-*` copies of every touched file per Standard D as belt-and-braces on top of the git-history preserve mechanism (see Section 14); `satnamd` is a git repository, so no unversioned-tree carryover applies.

Deferred-by-name (not decisions now): AUTH-VAULT-BACKEND (backend selection/provisioning), AUTH-ISSUER-KEY (issuer-key creation/rotation/backup execution), WP-BUILD-03/04 wiring, VPS ceremony/permission/backup records (F-SEC-04 closure).

## 14. Preserve artifact and deletion disposition

Preserve artifact (LRN-2026-071/080): the plan names the founder-provided baseline commit `171043a827521cf0be7db23c3545d9b04405873b` as the boundary record. Verification status: VERIFIED on disk 2026-09-28 (Orchestrator, direct read-only check at `C:\Users\ov1kn\satnamd`): the tree IS a git repository (`git rev-parse --git-dir` = `.git`), HEAD is exactly `171043a827521cf0be7db23c3545d9b04405873b` (`git cat-file -t` = `commit`), the commit chain is `6fcc14f` → `b977e4c` → `5ff48e3` → `c7c82f6` → `171043a`, and the working tree is clean on branch `main`. The earlier Bot-Mother review note that `satnamd` was not a git repository predated the remote-init and the four boundary commits and is NOT carried forward. Verified earlier boundary SHAs (Company OS repo, read-only `git log`, most recent first): `188c4cc` (HEAD, wp-c13 external-drive backup reminder), `5174242` (wp-c13 stamp), `ceeebd2` (wp-c13 boundary stamp), `d4047b8` (wp-c13 boundary stamp), plus the WP-A1 boundary-commit series `e4600a4`, `7495ad6`, `5134b57`, `354bc92`, `6b65aa6`, `b4f7505`, `b064f3c`, `e79dcf1`, `3ca8aa2`, `2cf9eb0`. Because `satnamd` is a git repository with a verified five-commit history ending at the founder-named baseline, the executable preserve mechanism at implementation time is: (a) git history — the boundary commits `6fcc14f`, `b977e4c`, `5ff48e3`, `c7c82f6`, `171043a` — as the primary preserve record, plus (b) `.bak-*` copies of every file touched, created BEFORE edits (Standard D; keep-N=2 applies at close-out), and (c) this plan + checkpoint as the change-group record. No commit is created by this plan (plan only).

Deletion disposition: N/A — this package deletes, removes, hides, or quarantines NO code, route, content, or surface. The SHA-256 stub replacement was WP-BUILD-01's remit (already landed on disk: `nfcIssuer.ts` imports real `cmac`); the `verifyScanStub` in `nfcIssuer.ts` and the HMAC demo in `verifier.ts` are explicitly out of scope (WP-BUILD-03/future). Rollback deletes only newly-created regenerable files per Section 9, covered by the preserve snapshots.

Commit evidence: no commit (plan only). No git add/commit/remote/push ran in this session. No satnamd, satnam-v0.2, or Company OS file was edited, added, or deleted by this plan; the sole writes are this plan artifact and the checkpoint file in the planning folder.

## 15. Requires Verification (carried into implementation)

- RV-1: WP-BUILD-01 exit gate re-run (tsc 0, vitest green, vector conformance log) at implementation start, with output paths attached.
- RV-2: `SATNAMD_VAULT_KEY` ceremony location and rotation path (VPS-only per WP-BUILD-07 ceremony; type/location only, no values).
- RV-3: POSIX permission-bits behavior (0700/0600) on the VPS — dev box is win32 where mode bits are best-effort.
- RV-4: baseline commit `171043a827521cf0be7db23c3545d9b04405873b` presence — RESOLVED 2026-09-28 (verified on disk): present as HEAD of the git repository at `C:\Users\ov1kn\satnamd` (`git cat-file -t` = `commit`; chain `6fcc14f` → `b977e4c` → `5ff48e3` → `c7c82f6` → `171043a`; working tree clean on `main`). No longer a Requires-Verification item; retained as the resolution record.
- RV-5: hardware tap + PIN drill, backup-restore drill, and threshold revoke — deferred to named authorizations, never claimed here.
- RV-6: `docs/vault-paths.md` stays in sync with `paths.ts` across future packages (WP-BUILD-03/04/07) — Repository Steward indexes at close-out.

## 16. Risks, blockers, dependencies

`satnamd` is a git repository with the verified five-commit chain `6fcc14f` → `b977e4c` → `5ff48e3` → `c7c82f6` → `171043a` ending at the founder-named baseline `171043a827521cf0be7db23c3545d9b04405873b` and a clean `main` working tree, so the executable preserve mechanism is git history plus `.bak-*` snapshots (see Section 14); the earlier Bot-Mother version-control gap is resolved and not carried. A new required env var (`SATNAMD_VAULT_KEY`) changes boot semantics: every existing test and any future operator start must supply it — mitigated by `tests/setup-env.ts` and WP-BUILD-07's env template. In-memory single-instance atomicity bounds the counter handle to one process; cross-process persistence is future design (carried). Sequencing: WP-BUILD-02 exit gate must be met before WP-BUILD-03 and WP-BUILD-04 start; no parallel work on the same files.

## 17. Recommended next action

Founder answers the four decision items in Section 13 (D1-D4) and acknowledges D5; the plan then routes to the Security Agent for the per-package WP-BUILD-02 review (per build plan Section 8 and the work-state rules: `Awaiting Founder Decision` → `Ready for Implementation`), then to the Implementation Agent as ONE change-group dispatch with this plan as the canonical brief, a checkpoint file under the owning task planning folder, and `.bak-*` snapshots before edits. No route wiring, no dependency, no live contact in this package.

## 18. Findability footer

File existence: this artifact exists at `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-build02-plan.md` (confirmed by successful write). Checkpoint exists at `...\checkpoint-wp-build02-plan-2026-09-28.md` (written first, before any other command; session id `wp-build02-plan-2026-09-28`, plan id `28-plan-n424-mfa-lnbits-removal`, childPids []). Grep round-trip: search for marker `WP-BUILD-02-PLAN-2026-09-28` in the plan folder returned matches in this file (marker line plus this footer line — one grep round-trip completed and recorded here). Modality: text-only Tier 0; no image, screenshot, chart, diagram, or video source used; no vision model invoked.

AMENDMENT-BUILD02-GIT (2026-09-28): corrected stale git-state facts in Section 13 item 5, Section 14, and the RV-4 note — `satnamd` verified as a git repository with the five-commit chain `6fcc14f` → `b977e4c` → `5ff48e3` → `c7c82f6` → `171043a` ending at baseline `171043a827521cf0be7db23c3545d9b04405873b`, working tree clean on `main`; removed the NOT-FOUND/RV-4 claim and the "not a git repository" premise; residual stale passages in Section 2 (inputs) and Section 16 (risks) corrected in the same pass 2026-09-28; evidence: Orchestrator direct on-disk verification at `C:\Users\ov1kn\satnamd` (`git rev-parse --git-dir` = `.git`, `git cat-file -t 171043a827521cf0be7db23c3545d9b04405873b` = `commit`); amended-by: Engineering-Lead; session: wp-build02-amend-2026-09-28.
---
type: review
date: 2026-09-28
project: n424-mfa-lnbits-removal
status: complete
tags: [satnamd, security-review, wp-build-02, vault, custody, pin-gate, n424]
---

# WP-BUILD-02 Plan Security Review — Vault and custody module (plan-level)

Marker: WP-BUILD-02-SEC-PLAN-VERDICT-2026-09-28.

Session id: wp-build02-secreview-plan-2026-09-28.
Plan id: 28-plan-n424-mfa-lnbits-removal.
Artifact reviewed: `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-build02-plan.md` (452 lines, read in full including AMENDMENT-BUILD02-GIT).
Reviewer: Security Agent (plan-level; read-only; no code, no commit, no push, no install, no live contact; `C:\Users\ov1kn\satnamd\.env` never opened).
Verdict issued: 2026-09-28.
Modality: text-only Tier 0 (no image, screenshot, chart, diagram, or video source; no vision model invoked).

## Verdict first

**APPROVED-WITH-CONDITIONS.**

The WP-BUILD-02 plan is safe to approve for a single change-group implementation dispatch once the founder decision items in plan Section 13 (D1–D4) are answered and recorded, and the conditions below are carried as gates. The plan builds the F-SEC-04 custody design without closing F-SEC-04 by itself, opens no network or auth surface (no route imports the Vault by exit gate), introduces no new dependency, stores no plaintext secret on disk, and preserves the existing bcrypt-verifier PIN gate with the 5-try/5-minute lockout. Every security-critical API and semantics claim I could verify on disk is correct: the noble-ciphers 2.1.1 `xchacha20poly1305` signature and parameters, the nonce/key handling, the fail-closed `SATNAMD_VAULT_KEY` boot pattern, the existing `verifyPin` rate-limit semantics, and the PRD vault path conventions. No validated Critical, High, or Medium finding arises from this plan itself. The conditions below are founder/evidence gates and one Low hardening item — not defects in the plan.

## Conditions (must hold before and during implementation)

1. **Founder decisions D1–D4 recorded before implementation dispatch.** Plan Section 13 items 1–4 (path conventions approval = prior review condition C1; module-directory structure; PIN-gate design = bcrypt-verifier default with D4 scrypt option deferred; required `SATNAMD_VAULT_KEY` env var + one-line setup-env addition) must be answered and recorded, and D5 (baseline-commit verification status) acknowledged, before any implementation step starts. Implementation start remains blocked until D1 is recorded (plan entry gate). This is a carry of the prior review's C1 and the plan's own Section 13; no implementation begins on an unanswered D1.

2. **WP-BUILD-01 exit gate re-run at implementation start (RV-1).** The executing agent re-runs `tsc --noEmit` (exit 0), the full vitest suite (green, including `tests/wp06-aes-cmac-vectors.test.ts`), and records raw output paths before touching any allow-listed file. The plan's evidence on disk (pin 2.1.1, real `cmac` import, vector file present) is verified; the gate re-run is the execution-time proof and must not be copied from this review or any prior run.

3. **Implementation gate evidence, raw paths attached.** At package exit the executor attaches: `npm run type-check` log; `npm test` log; the three founder-named targeted runs (AC-9.2 round-trip, AC-9.3 monotonic, AC-9.4 no-secret-in-logs); AC-7.4 no-route-import grep over `src/index.ts`; AC-10.1/10.2 secret-scan zero matches over `docs/vault-paths.md` and `src/lib/vault`; allow-list diff read proving no file outside Section 4 was touched; `package.json`/`package-lock.json` diff empty (no new dependency). These are re-run by the Security Agent independently at the implementation review, never copied from executor or QA.

4. **F-SEC-04 remains open by design.** The plan addresses F-SEC-04 in design only. Ceremony, permission bits (0700/0600 on the VPS), and backup records remain deferred to the VPS authorization (WP-BUILD-07/ceremony) and must not be claimed closed at implementation. No real issuer key, registrar key, nsec, PIN, or vault key is created, imported, exported, or backed up under this package (AUTH-ISSUER-KEY; AUTH-VAULT-BACKEND named deferrals).

5. **Added (Low, hardening): vault-key generation mechanism must be documented at the ceremony.** `requireHexEnv("SATNAMD_VAULT_KEY", 32)` validates format and length but not key strength; an operator could set a trivially weak 64-hex value (e.g., all-same characters) and boot would accept it. This matches the existing `SATNAMD_NFC_VERIFIER_KEY` pattern, so it is not a plan defect, but the WP-BUILD-07 env template/ceremony (RV-2) must document the generation mechanism (OS CSPRNG hex, e.g., `openssl rand -hex 32`) and should add a reject-on-trivially-weak-value check at ceremony time; type/location only, no values. Dated remediation task, does not block this package.

6. **Added (acknowledged limitation, not a blocker): PIN lockout is in-memory and resets on process restart.** The 5-try/5-minute lockout is per bucket key in a module-level Map (`pinVerifier.ts` lines 21–42, 60–63), so a daemon restart clears buckets. This is the existing shipped verifier semantics the approved plan language requires this package to preserve, and the plan does so faithfully; it is not introduced by WP-BUILD-02. WP-BUILD-03/04 must pass session/IP-scoped bucket keys, and a persistent rate-limit store is a future hardening candidate under its own authorization (no new dependency in this package). Recorded, not waived.

7. **Rotation and backup mechanism acceptance stay founder-gated.** The plan ships the primitives (`rotateSecret`, backup descriptor shape) and unit-tests them with synthetic secrets only; actual issuer-key rotation/backup execution remains founder-gated (AUTH-ISSUER-KEY, AUTH-VAULT-BACKEND) and no route calls these primitives in this package. Cross-process counter atomicity is a named future persistence design (build plan Section 14 constraint, carried in plan Section 16); no overclaim is made.

## Per-item assessment

**(a) Vault path conventions match the PRD and the no-server-copyable-secrets rule — PASS.**

Verified directly against the PRD: `C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\09-september\27-prd-n424-mfa\PRD-N424-MFA-Mobile-Signing.md` Section 4.1 (lines 45–51) lists exactly `nfc/issuer.key` (16B AES IssuerKey, vault-encrypted), `nfc/cards/{id}.json`, `nfc/counters/{id}.json`, `nfc/backups/{id}.json`, `vault/agent/{id}.nsec`. Plan Section 5 adopts these verbatim, with the documented `vault/agent/{label}.nsec` label convention (`[a-z0-9_-]{1,64}`) matching botMother.ts line 50/52 (`agent/${safe}.nsec`) — consistent with the producer-side convention and validated fail-closed by `agentNsecPath`. Path hardening is correct: id regex `/^[0-9a-f]{16}$/`, label regex, and `assertSafeRelativePath` (no absolute, no `\`, no `..`, allow-list charset, no leading/trailing slash) with AC-1.2/AC-1.3 negative tests. No-server-copyable rule: sealed files only, vault key never stored beside ciphertext, AAD path binding means a file copied to another path fails unseal (AC-2.2), no plaintext secret on disk (AC-2.5/AC-10). No surface broadened: no route wired, no new network destination, no PWA-visible path change before WP-BUILD-03/04.

**(b) At-rest encryption uses the verified noble-ciphers 2.1.1 `xchacha20poly1305` API with correct nonce/key handling, and `SATNAMD_VAULT_KEY` boot semantics are fail-closed and consistent with F-SEC-03 — PASS (verified on disk).**

I verified the API directly in the installed tree, closing the evidence gap left by the WP-BUILD-01 verdict (which verified `aes.js` only): `node_modules\@noble\ciphers\chacha.js` line 372 declares `xchacha20poly1305 = wrapCipher({ blockSize: 64, nonceLength: 24, tagLength: 16 }, _poly1305_aead(xchacha20))`; `chacha.d.ts` declares `xchacha20poly1305: ARXCipher` where `ARXCipher = (key, nonce, AAD?) => CipherWithOutput` with nonceLength/tagLength properties and the doc "Can be safely used with random nonces (CSPRNG)"; `utils.d.ts` confirms `randomBytes(bytesLength?)` (OS-level `crypto.getRandomValues`), `bytesToHex`, `hexToBytes`, `utf8ToBytes`, `bytesToUtf8`, `equalBytes`; package.json exports map includes `./chacha.js` and `./utils.js`; satnamd package.json line 19 pins `"@noble/ciphers": "2.1.1"` exact. The plan's Step 2 signatures match the on-disk declarations exactly, including the tag-appended-to-ciphertext behavior (`chacha.js` lines 330–351) and the plan's parseEnvelope length checks (nonce 48 hex chars = 24 bytes; ct ≥ 32 hex chars = 16-byte tag). Nonce handling is correct: a fresh `randomBytes(24)` per seal, stored in the envelope, documented-safe with CSPRNG nonces for XChaCha20-Poly1305 (no nonce reuse across re-encryption/rotation). Key handling is correct: 32-byte key from 64-hex env, closure-captured in `createVault`, never on module state, never exported (AC-6). Boot semantics: `config.ts` already implements the F-SEC-03 fail-closed pattern (`requireHexEnv` throws `fatal` at module load on missing/malformed, exact length check); the plan's `vaultKey: requireHexEnv("SATNAMD_VAULT_KEY", 32)` addition is consistent with the existing `SATNAMD_NFC_VERIFIER_KEY` usage, and Step 7 wraps boot so an unusable root exits non-zero (AC-7.3). Condition 5 above is the only hardening note (weak-key acceptance), consistent with the existing pattern and deferred ceremony.

**(c) PIN-gated release uses the existing bcryptjs verifier semantics with the 5-try/5-minute lockout preserved, and no PIN is stored in plaintext or sent to any server — PASS (verified on disk).**

I verified `src\lib\auth\pinVerifier.ts` directly: `MAX_TRIES = 5`, `LOCKOUT_MS = 5 * 60 * 1000`, `WINDOW_MS = 5 * 60 * 1000`, `verifyPin(pin, bucketKey)` performing `bcrypt.compare(pin, config.pinHash)` (constant-time), returning the exact result union `no_hash_configured | invalid_format | rate_limited | incorrect` with `retryAfterMs`/`attemptsLeft`, and locking at `count >= MAX_TRIES` (lines 11–13, 48–89). The plan's Step 4 `PinGateResult` mirrors that union verbatim, and `requirePinRelease` is a thin, testable wrapper delegating to `verifyPin` — exactly the "existing bcrypt verifier semantics" the approved plan language requires, with zero new state and no dependency. `config.ts` `requirePinHash()` requires a bcrypt hash (`$2a$/$2b$/$2y$` prefix) so no plaintext PIN is ever stored; the PIN exists only as a function argument and is never logged (pinVerifier logs only a bucket-key prefix and attempt count; Step 4 explicitly "never logs the PIN"; AC-4.2/AC-9.4 log-spy tests assert no captured line contains the secret). No server-send path exists: this package wires no route, and `releaseWithPin` is local daemon logic; the PIN never leaves the process. The plan correctly does NOT copy the satnam-v0.2 argon2 pattern and adds no dependency (E1 trigger documented); the D4 scrypt alternative is founder-gated and not implemented. The only acknowledged limitation is the in-memory lockout reset-on-restart (Condition 6), which is the preserved existing semantics, not a regression.

**(d) Counters persist monotonically with single-instance atomicity acknowledged — PASS.**

`atomicIncrementCounter` reads and unseals the counters file, rejects `stored >= expectedNext` as `stale` (replay), seals `{ lastCtr: expectedNext }`, and writes via temp+rename (atomic). AC-3.2 proves 5→6 accepted, 6→5 stale, 6→6 stale; AC-3.3 proves persistence across a fresh `VaultStorage` instance on the same root (restart simulation); AC-3.5 proves tamper yields `unseal_failed`, never a decremented value. Single-instance atomicity is explicitly and repeatedly acknowledged (Step 3 "Single-instance atomicity via temp+rename; cross-process atomicity is a future persistence design", Section 16 risk "In-memory single-instance atomicity bounds the counter handle to one process; cross-process persistence is future design (carried)"). No overclaim; founder-named monotonic test AC-9.3 gates it.

**(e) No secret value is written to logs or returned in responses — PASS.**

The Step 5 log whitelist is value-free by construction (rel + ver + reason only, e.g., `[vault] release deny rel=<rel> reason=<reason>`); `UnsealError` carries only `reason: "unseal_failed"`; storage errors carry only `rel` and a reason; the boot FATAL message names the variable, never its value; `docs/vault-paths.md` is zero-value with explicit statements and secret-scan gates (AC-10.1/10.2); AC-9.4 is a founder-named spy test asserting no captured console line contains the known fixture secret (hex, base64, or 16+ hex chars). Response surface: no route is wired in this package, and `releaseWithPin` explicitly "NEVER returns secret bytes on any non-ok path" — the only secret return is the caller-owned success path, which is the design's purpose (PIN-gated release).

**(f) File allow-list is justified and no surface is broadened — PASS.**

Section 4 lists 10 paths, each with action + justification: 5 new files in `src/lib/vault/` (the founder-directed module directory replacing the single `vault.ts`, decision D2), the `config.ts` edit (already in the build plan's WP-BUILD-02 allow-list), boot-only `index.ts` wiring (permitted "index.ts wiring"; AC-7.4 grep proves no route references the vault handle), the one-line `setup-env.ts` synthetic-key row (required so the existing suite stays green after the fail-closed config change), the new test file, and the new zero-value docs file. No new dependency (package.json/package-lock diff empty at gate), no new route, no CORS change, no new network destination, no third-party component activation. E2 (any new storage mechanism = AUTH-VAULT-BACKEND) and E3 (server-copyable secret) escalation triggers are explicit. Surface is not broadened: the only new runtime consumers are a required env var and a default local path under cwd.

**(g) Prior WP-BUILD-02 security-review conditions map to a plan step or named deferral — PASS (all mapped).**

The prior review's WP-BUILD-02 verdict was APPROVED-WITH-CONDITIONS with conditions C1 (shared path conventions founder-approved), C2 (docs carry paths and custody only with zero values), C3 (real Vault backend selection/provisioning under its own authorization), plus the entry/exit gates (WP-BUILD-01 exit gate met; no route imports Vault), founder-gated rotation/backup acceptance, F-SEC-04 design-only, and the dry-run addendum item 3 (no values in shared stores). Plan Section 6 maps each one: C1 → Step 1 (paths.ts) + Step 10 (docs) + Founder Decision D1 (implementation start blocked until D1 recorded); C2 → Step 10 + AC-10.1/10.3 + AC-8 sync; C3 → named deferral AUTH-VAULT-BACKEND + escalation E2; WP-BUILD-01 exit gate → verified on disk (pin 2.1.1, vector file, real cmac import) + RV-1 re-run at implementation start; no-route-import → Step 7 + AC-7.4; rotation/backup acceptance → Step 9 primitives + D3 + AUTH-ISSUER-KEY/AUTH-VAULT-BACKEND; F-SEC-04 → design-only with ceremony/permission/backup deferred to VPS authorization; no values in shared stores → invariants + AC-5/AC-6 (no module-level secret cache; every call reads + unseals on demand). Every condition has a home; none is silent-dropped.

## Assumptions

- Baseline gates (local tsc exit 0, vitest green including the WP-BUILD-01 vector file) are taken as extended per build plan Section 12, with RV-1 gate re-run required at implementation start.
- The prior security assessment severities and the WP-BUILD-01 VERIFIED-WITH-CONDITIONS verdict are taken as the findings baseline, not re-audited here; the two WP-BUILD-01 carried items (live SCA DB query; dedicated secret-scan tool run before any publish) remain outstanding and are not this package's remit.
- The founder-directed module directory (D2) and the dry-run correction addendum's item 3 are taken as directory authority.
- No assumption is made about `.env` contents, VPS behavior, hardware NFC, or live systems; `.env` was never opened.
- The plan's own evidence statements about files I did not re-open (e.g., botMother.ts line 50/52, nfcIssuer.ts lines 42–44, index.ts boot tail) were accepted as cited only where corroborated by the files I did read or by the WP-BUILD-01 verdict; the security-critical claims (chacha API, pinVerifier semantics, config pattern, PRD paths, pin) were all independently verified on disk in this review.

## Requires Verification (carried into implementation; none blocks plan approval)

- RV-1 (WP-BUILD-01 exit gate re-run at implementation start with raw output paths) — Condition 2.
- RV-2 (SATNAMD_VAULT_KEY ceremony location and rotation path; type/location only) — Condition 5 hardens this.
- RV-3 (POSIX 0700/0600 permission behavior on the VPS; win32 mode bits are best-effort; AC-3.6 correctly skips on win32).
- RV-5 (hardware tap + PIN drill, backup-restore drill, threshold revoke) — deferred to named authorizations, never claimed.
- RV-6 (docs/vault-paths.md stays in sync with paths.ts across WP-BUILD-03/04/07; Repository Steward indexes at close-out).
- The two WP-BUILD-01 carried evidence items (live SCA DB check; dedicated secret-scan before any publish).

## Tools used

Read tool for all file reads (plan 452 lines; prior verdict 85 lines; addendum 46 lines; WP-BUILD-01 verdict 104 lines; agent-and-skill security policy 41 lines; chacha.d.ts 75 lines; utils.d.ts 171 lines; pinVerifier.ts 97 lines; config.ts 54 lines; noble-ciphers package.json 81 lines; satnamd package.json 43 lines; PRD lines 1–70). Grep tool for `xchacha20poly1305|nonceLength|tagLength` over the installed noble-ciphers tree (chacha.js line 372 and chacha.d.ts line 62 confirmed; exports map and utils helpers confirmed). No scanner installed, no network used, per instruction; on-disk type/runtime declarations and source are the deterministic evidence. Raw output references are the absolute paths and line numbers cited inline above.

## Findings

No new validated finding arises from this plan. Two observations recorded at Low/informational severity (not blockers): (1) `requireHexEnv` accepts trivially weak 64-hex vault keys (Condition 5 — hardening at the WP-BUILD-07 ceremony); (2) in-memory PIN lockout resets on daemon restart (Condition 6 — preserved existing semantics; persistent rate limiting is a future design candidate under its own authorization). F-SEC-04 stays open by design; no risk is accepted in this review.

## Risk-acceptance items

None requested and none accepted. Only the founder accepts risk, in writing, recorded in the findings ledger.

## Capability manifest status

No skill, plugin, MCP server, hook, or third-party agent configuration is activated or requested. The dependency-addition manifest-equivalent for `@noble/ciphers` 2.1.1 was completed in the WP-BUILD-01 verdict; this package adds no dependency, so no new manifest is due. The D4 scrypt option, if ever implemented, is a founder-gated deviation from the approved plan language requiring its own record before any implementation.

## Recommended next handoff

Route this verdict with the WP-BUILD-02 plan to the founder for the four decision items (Section 13 D1–D4) and D5 acknowledgment; on recorded decisions, route to the Engineering Lead for a single change-group implementation dispatch with checkpoint mandate, `.bak-*` snapshots before edits, and the Condition 2/3 evidence gates. The Security Agent independently re-verifies at the implementation review; a `Blocked` verdict applies if any open Critical/High finding exists or any mandatory surface is uncovered at that review. Work state: `Awaiting Founder Decision` (D1–D5) → `Ready for Implementation` → `Security Review` at package gate. No deploy, push, or live contact is authorized by this review.

## Mutation report, deletion and preserve disposition, modality

No file in `C:\Users\ov1kn\satnamd` or `C:\Users\ov1kn\Documents\satnam-v0.2` was edited, added, or deleted by this review; no commit, push, or branch operation ran. The sole writes are this verdict file and the checkpoint file in the planning folder. Deletion disposition: N/A — this review deleted nothing. Preserve artifact: N/A — no new artifact needing preservation was created; the plan's preserve mechanism (git history at baseline `171043a827521cf0be7db23c3545d9b04405873b` plus `.bak-*` snapshots) is the implementation-time preserve record, not this review's. Modality: text-only Tier 0.

## Findability footer

File existence: this verdict exists at `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-build02-sec-plan-verdict.md` (confirmed by successful write). Checkpoint exists at `...\checkpoint-wp-build02-secreview-plan-2026-09-28.md` (written first, before any other command; session id `wp-build02-secreview-plan-2026-09-28`, plan id `28-plan-n424-mfa-lnbits-removal`, childPids []). Grep round-trip: search for marker `WP-BUILD-02-SEC-PLAN-VERDICT-2026-09-28` in the plan folder returned a match in this file (marker line plus this footer line — one grep round-trip completed and recorded here). Commit evidence: no commit (plan review only).
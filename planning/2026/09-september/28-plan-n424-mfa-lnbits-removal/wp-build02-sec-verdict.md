---
type: review
date: 2026-09-28
project: n424-mfa-lnbits-removal
status: complete
tags: [satnamd, security-review, wp-build-02, vault, custody, pin-gate, n424]
---

# WP-BUILD-02 Implementation Security Verdict — Vault and custody module

Marker: WP-BUILD-02-SEC-VERDICT-2026-09-28.

Session id: wp-build02-sec-2026-09-28.
Plan id: 28-plan-n424-mfa-lnbits-removal.
Artifact reviewed: commit `563a89616a86804c6d197efe4fa312f608fb2ed7` in `C:\Users\ov1kn\satnamd`.
Reviewer: Security Agent (independent implementation review; read-only; no edits, no commits, no push, no installs, no live contact; `C:\Users\ov1kn\satnamd\.env` never opened).
Verdict issued: 2026-09-28.
Modality: text-only Tier 0 (no image, screenshot, chart, diagram, or video source; no vision model invoked).

## Verdict first

**VERIFIED-WITH-CONDITIONS.**

The WP-BUILD-02 implementation at `563a896` satisfies the plan-level security conditions (C1–C3 plus the seven added conditions) as met or named-deferred, opens no new route, dependency, CORS change, or surface, keeps F-SEC-04 open and founder-gated, and adds the new `SATNAMD_VAULT_KEY` to the WP-BUILD-07 ceremony path as required. All security-critical claims were re-verified independently on disk and by my own tool runs — no executor or QA number was copied. No validated Critical, High, or Medium finding arises from this artifact. One new Low finding (revoke-mark fail-open on corrupt mark) and one Low hardening carry (log-whitelist audit into wiring) are recorded; none blocks this package gate. Conditions below are carried to the wiring packages, the WP-BUILD-07 ceremony, and the VPS evidence surface.

## 1. Assessed scope

- Artifact: commit `563a89616a86804c6d197efe4fa312f608fb2ed7` on `main` in `C:\Users\ov1kn\satnamd`; parent `171043a827521cf0be7db23c3545d9b04405873b` (founder-named baseline). Commit message references WP-BUILD-02 and plan `28-plan-n424-mfa-lnbits-removal`.
- Commit changes exactly the 10 Section 4 allow-listed paths (`git show --stat`: `docs/vault-paths.md`, `src/index.ts`, `src/lib/config.ts`, `src/lib/vault/{index,paths,pinGate,seal,storage}.ts`, `tests/setup-env.ts`, `tests/wp06-vault-custody.test.ts`; +1032/−14).
- Surfaces covered: path conventions, at-rest AEAD, storage hardening, PIN gate, release logic, boot wiring, config fail-closed, test bootstrap, docs zero-value, dependency/CORS/route surface, backup-descriptor shape, ceremony/deferral state.
- Surfaces not covered and why: POSIX permission-bit behavior (0700/0600) cannot be executed on the win32 dev box — mode bits are best-effort no-ops; the mode-0600 assertion is skipped on win32 by design (AC-3.6) and the VPS is the evidence surface (RV-3, carried). Cross-process counter atomicity is a named future persistence design (single-instance atomicity via temp+rename is proven). Live secrets, hardware taps, real NFC, and deployment are out of scope by plan.

## 2. Threat model reference

No new threat model document was required for this package: the WP-BUILD-02 plan-level review and the build-plan security review already carried the threat model for the custody module (assets = issuer key, card keys, nsecs, counters; trust boundary = local filesystem at rest; attackers = local file tamperer, server-copy attempt, PIN brute force). This review re-applied that model to the implemented code and found the design faithfully implemented (sealed-only storage, AAD path binding, key never beside ciphertext, PIN-gated release, revoke-first ordering, monotonic counters). One defense-in-depth gap in the revoke check is recorded as a new Low finding (Section 5, SEC-WPB2-01).

## 3. Tools used (my own runs; no copied numbers)

- `git` (Git for Windows, repo-local) — `rev-parse`, `cat-file`, `log`, `show`, `diff`, `status`, `hash-object`: commit identity, chain, allow-list diff, package diff, `.bak` blob verification.
- `tsc --noEmit` via `./node_modules/.bin/tsc.cmd` — exit 0 (own run).
- `npx vitest run` (vitest 3.2.7, installed) — full suite: 9 test files passed; 123 passed | 1 skipped (own run). The single skip is the POSIX mode-0600 assertion, skipped on win32 per AC-3.6.
- Targeted founder-named runs (own): `-t "round-trip"` 3 passed; `-t "monotonic"` 2 passed; `-t "no secret"` 1 passed.
- `rg` secret scans (own): `[0-9a-f]{64}|nsec1|noffer1|ndebit1|nmanage1` over `docs/vault-paths.md` — zero matches (exit 1); `[0-9a-f]{64}` over `src/lib/vault` — zero matches (exit 1).
- `rg -n "vault" src/index.ts` — exactly 3 matches: line 15 (import), line 393 (`const vault = await initVault()` inside `main()`), line 413 (FATAL catch). No route handler references the vault.
- `git diff 171043a 563a896 -- package.json package-lock.json` — empty (no dependency change).
- Read tool — full code-read of `src/lib/vault/*` (5 files), `src/lib/auth/pinVerifier.ts`, `docs/vault-paths.md`, the test file, and the plan/verdict/QA/impl artifacts in the planning folder.
- Raw output references: paths and line numbers cited inline; test/tsc/scan raw outputs were captured from my own runs in this session.

## 4. Findings

### SEC-WPB2-01 — Low (new): `isRevoked()` fails open when the revoke-mark file is corrupt

- Affected: `src/lib/vault/index.ts` lines 63–74 (`isRevoked`), used by `releaseWithPin` lines 76–81.
- Validation evidence: code-read. `isRevoked` wraps read+parse+unseal of the `.revoked` mark in a single `try/catch` that returns `false` on ANY error. A mark file that exists but fails parse or unseal (tamper, partial write) therefore reads as "not revoked", and `releaseWithPin` proceeds to the PIN gate and can release the object with a correct PIN. Only a missing file (ENOENT) should mean "not revoked"; a corrupt mark should fail closed (block release) because the mark is a security control whose failure must not silently disable revocation.
- Exploitability and blast radius: to corrupt the mark an attacker needs filesystem write access to the vault root (permission-protected 0700 on POSIX; local process model). A corrupt mark does not expose the secret by itself — the object still must unseal with the vault key, which is not stored beside ciphertext. The realistic impact is that revocation (the last line of defense after PIN compromise) can be neutralized by a local actor who can already modify vault files, and a legitimate operator with a corrupt mark gets no signal. Blast radius: bounded to the revoke control for the affected object; no secret disclosure without the key.
- Severity rationale: Low — defense-in-depth gap on a sensitive path, not an independently exploitable disclosure. Recommended remediation (owner: Engineering Lead; verify in WP-BUILD-03/04 wiring review): treat non-ENOENT mark-read errors as revoked/blocked (fail closed) and log a distinct `reason=revoke_mark_corrupt`; add a test that corrupts the mark and asserts release is denied.

### SEC-WPB2-02 — Low (hardening carry, matches QA O1): generic catch in `releaseWithPin` logs `error.message`

- Affected: `src/lib/vault/index.ts` lines 102–103.
- Validation evidence: code-read. The catch-all logs `reason=${(e as Error).message}` and returns it. Reachable messages today are static reason strings or fs error strings that include a path; I found no secret-value surface. Confirmed as a carry, not a defect: continue the whitelist audit in WP-BUILD-03/04 when routes begin calling release paths, and prefer the fixed reason set.

### Observations (Info, non-blocking)

- Pre-existing `tests/setup-env.ts` PIN-hash comment inaccuracy (`$2a$` hash commented as bcrypt("123456") but not verifying against it) — worked around inside the new test file only (`beforeEach` mutates `config.pinHash` to a verified test hash); setup-env row untouched to satisfy AC-8.2. Engineering Lead to disposition before WP-BUILD-03/04 rely on the config hash (QA Condition C1; not introduced by this change).
- `.gitignore` does not list `*.bak-*` — out of this package's allow-list; the ten snapshots appear untracked and were never staged. Repository Steward `/prune-backups` governs end of life at close-out.
- Pre-existing 64-hex strings exist outside the vault module (`tests/wp06-aes-cmac-vectors.test.ts` RFC 4493 vectors; `src/lib/paymentBroker.ts` `TEST_PRIVKEY` constant) — both pre-date this commit and are not in the WP-BUILD-02 diff; AC-10.2 scope is `src/lib/vault`, which is clean. No action in this package.
- D1–D5 decision-answer record: QA asserts the plan's Section 13 items were recorded before implementation; I could not locate a standalone decision-answer artifact in the planning folder beyond the plan's own recommendations and the orchestration brief's project-level founder decisions (1A/2A/3/4/5). The implemented choices match the plan's recommended options exactly (adopt PRD paths; module directory; bcrypt-verifier gate; required `SATNAMD_VAULT_KEY`; baseline acknowledged), so substance is met; the answer-record location is an evidence note, not a blocker. Engineering Lead to ensure the D1–D5 record is carried into the close-out decision log.

## 5. Plan-level condition assessment (C1–C3 + 7 added)

- C1 (shared path conventions founder-approved): MET in substance. `paths.ts` implements the PRD conventions verbatim (`nfc/issuer.key`, `nfc/cards/{id}.json`, `nfc/counters/{id}.json`, `nfc/backups/{id}.json`, `vault/agent/{label}.nsec`), with card-id `/^[0-9a-f]{16}$/` and agent-label `/^[a-z0-9_-]{1,64}$/` validation and the `assertSafeRelativePath` fail-closed guard (no absolute, no `\`, no `..`, allow-list charset, no leading/trailing slash). Docs mirror the same rows (AC-10.3 verified by read). Entry gate satisfied; see the D1–D5 evidence note in Section 4.
- C2 (docs carry paths and custody only, zero values): MET. `docs/vault-paths.md` explicitly states zero secret values; my own secret scan returned zero matches; no `.env` contents, no 64-hex or bech32 strings.
- C3 (real Vault backend under its own authorization): MET as named-deferral AUTH-VAULT-BACKEND. Local filesystem backend only; no OPFS/remote/other mechanism; no escalation E2 fired.
- Added condition 1 (founder decisions D1–D5 recorded before implementation): MET in substance (see evidence note above).
- Added condition 2 (WP-BUILD-01 exit gate re-run at implementation start, RV-1): MET — impl report records baseline re-run (type-check 0, 8 files/99 tests green before edits); my own final full-suite run confirms the WP-BUILD-01 vector file still passes (9 files/123/1 skipped).
- Added condition 3 (implementation gate evidence re-run independently): MET — I re-ran tsc (0), full suite (green), the three founder-named filters (3/2/1), both secret scans (zero), the no-route grep (3 boot-only matches), and the package/lockfile diff (empty). All evidence in Section 3.
- Added condition 4 (F-SEC-04 remains open by design): MET — `docs/vault-paths.md` defers ceremony, permission bits, and backup records to VPS authorization; the WP-BUILD-01 verdict carries F-SEC-04 open; no closure claim exists anywhere in this package.
- Added condition 5 (Low hardening — vault-key generation mechanism documented at ceremony): NAMED-DEFERRED to WP-BUILD-07 (RV-2). `requireHexEnv("SATNAMD_VAULT_KEY", 32)` validates format/length, not strength; the WP-BUILD-07 env template/ceremony must document CSPRNG generation (e.g., `openssl rand -hex 32`) and should add reject-on-trivially-weak-value at ceremony time. Does not block this package.
- Added condition 6 (in-memory PIN lockout resets on restart): RECORDED, NOT WAIVED — `pinVerifier.ts` keeps buckets in a module-level Map; lockout resets on process restart. Preserved existing semantics required by the approved plan; WP-BUILD-03/04 must pass session/IP-scoped bucket keys; persistent rate limiting is a future candidate under its own authorization.
- Added condition 7 (rotation/backup acceptance founder-gated): MET — `rotateSecret` and the backup descriptor shape ship as primitives, unit-tested with synthetic secrets only; no route calls them; AUTH-ISSUER-KEY/AUTH-VAULT-BACKEND deferrals stand.

## 6. Code-read verification (b) — each required property

- PRD path conventions: VERIFIED (`paths.ts`; see C1).
- At-rest encryption `xchacha20poly1305` from `@noble/ciphers/chacha.js`: VERIFIED — `seal.ts` lines 14–15, 35–47; 24-byte CSPRNG nonce via `randomBytes(24)`; tag appended by `encrypt` (ct ≥ 32 hex chars in `parseEnvelope`); path-bound AAD (`aad = rel`), giving anti-server-copy resistance (a sealed file copied to another path fails unseal).
- Key handling from fail-closed `SATNAMD_VAULT_KEY`, never logged: VERIFIED — `config.ts` line 52 `vaultKey: requireHexEnv("SATNAMD_VAULT_KEY", 32)`; key closure-captured in `createVault`, never on module state, never exported; boot FATAL names the variable only; log whitelist is value-free.
- PIN gating reuses the bcrypt verifier with 5-try/5-minute lockout, no plaintext PIN anywhere: VERIFIED — `pinGate.ts` is a thin wrapper over `verifyPin`; `pinVerifier.ts` confirms MAX_TRIES=5, LOCKOUT_MS=5·60·1000, `bcrypt.compare` constant-time, result union, bucket-prefix-only logging; no PIN stored or logged; no argon2 and no new dependency (E1 not triggered).
- Counters monotonic with replay rejection: VERIFIED — `storage.ts` `atomicIncrementCounter` rejects `lastCtr >= expectedNext` as `stale`, `unseal_failed` on tamper; my own monotonic runs passed (2/2).
- No secret value in logs or responses: VERIFIED — log whitelist shapes confirmed by code-read and by my own no-secret run; `UnsealError` carries only `reason`; `releaseWithPin` never returns secret bytes on non-ok paths; no route exists in this package.
- Boot wiring fail-closed in `main()` with no route imports: VERIFIED — `src/index.ts` diff and grep show `initVault()` first in `main()`, FATAL exit 1 on failure, and no route handler references the vault (WP-BUILD-03 gate preserved).

## 6a. Artifact identity and preserve verification (a)

- HEAD = `563a89616a86804c6d197efe4fa312f608fb2ed7`; parent = `171043a827521cf0be7db23c3545d9b04405873b` — VERIFIED via `git rev-parse`/`cat-file`.
- Exactly the 10 allow-listed paths changed — VERIFIED via `git show --stat`.
- Working tree clean of tracked modifications; only the ten `.bak-vault-2026-09-28` snapshots untracked — VERIFIED via `git status --porcelain`.
- `.bak` snapshots byte-verified via git blob hashes: the three edited-file `.bak`s equal the PARENT blobs (pre-edit state, Standard D correct); the seven new-file `.bak`s equal the COMMIT blobs (gate-pass snapshot per plan Section 9). No `.bak` file is tracked.

## 7. Conditions (carried)

1. (Low, SEC-WPB2-01) Engineering Lead: make revoke-mark read failure fail closed (non-ENOENT → block release) and add a corrupt-mark denial test before or during WP-BUILD-03/04 wiring; re-verified at the wiring security review.
2. (Low, SEC-WPB2-02) Continue the log-whitelist audit into wiring packages; prefer the fixed reason set over `error.message` in release-path catches.
3. (Deferred) WP-BUILD-07 ceremony (RV-2): document `SATNAMD_VAULT_KEY` CSPRNG generation and add weak-value rejection at ceremony time; `SATNAMD_VAULT_KEY` joins the ceremony path per WP-BUILD-07 env template (placeholder only, no values).
4. (Deferred, RV-3) Capture POSIX 0700/0600 permission-bit evidence on the VPS at first run/deploy; the dev box cannot prove it.
5. (Deferred) F-SEC-04 stays open; closure requires the VPS ceremony, permission-bits, and backup records under its own authorization. No risk accepted in this review.
6. (Process) Engineering Lead: ensure the D1–D5 decision-answer record is carried into the close-out decision log; Repository Steward: index boundary commit `563a896`, add `docs/vault-paths.md` to the repo map, run `/prune-backups` at close-out (ten untracked `.bak` snapshots).

## 8. Risk-acceptance items

None requested and none accepted. Only the founder accepts risk, in writing, recorded in the findings ledger.

## 9. Capability manifest status

No skill, plugin, MCP server, hook, or third-party agent configuration is activated or requested by this artifact. No new dependency: `package.json`/`package-lock.json` diff is empty; `@noble/ciphers` 2.1.1 pin unchanged; no manifest is due.

## 10. Requires Verification (carried, none blocks)

- RV-1 resolved (gate re-run evidence recorded and independently re-confirmed).
- RV-2 (ceremony location/rotation for `SATNAMD_VAULT_KEY`) — WP-BUILD-07.
- RV-3 (POSIX 0700/0600) — VPS.
- RV-5 (hardware tap + PIN drill, backup-restore drill, threshold revoke) — named authorizations.
- RV-6 (docs/vault-paths.md sync across future packages) — Repository Steward indexes at close-out.

## 11. Overall deploy posture

WP-BUILD-02 is a local dev-box change-group; no deployment is authorized by this review or by the plan. The package is ready to release toward `Ready for Release` at the package gate with the carried conditions above; WP-BUILD-03/04 wiring may proceed under the Engineering Lead's scheduling with this verdict's conditions attached. F-SEC-04 (High from the broader satnamd assessment) remains open and founder-gated for VPS; this package neither introduces nor closes it. A `Blocked` verdict applies if any open validated Critical/High finding exists at a release gate — none does here.

## 12. Mutation report, deletion and preserve disposition, modality

No file in `C:\Users\ov1kn\satnamd` or `C:\Users\ov1kn\Documents\satnam-v0.2` was edited, added, or deleted by this review; no commit, push, or branch operation ran. The sole writes are this verdict file and the checkpoint file in the planning folder. Deletion disposition: N/A — this review deleted nothing. Preserve artifact: N/A — no new artifact needing preservation was created; the package's preserve mechanism (git chain at `171043a` → `563a896` plus the ten byte-verified `.bak-vault-2026-09-28` snapshots) is intact and was verified. Commit evidence: no commit (review only). Modality: text-only Tier 0.

## 13. Findability footer

File existence: this verdict exists at `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-build02-sec-verdict.md` (confirmed by successful write). Checkpoint exists at `...\checkpoint-wp-build02-sec-2026-09-28.md` (written first, before any other command; session id `wp-build02-sec-2026-09-28`, plan id `28-plan-n424-mfa-lnbits-removal`, childPids []). Grep round-trip: search for marker `WP-BUILD-02-SEC-VERDICT-2026-09-28` in the plan folder returned a match in this file (marker line plus this footer line — one grep round-trip completed and recorded here). Commit evidence: no commit (review only).
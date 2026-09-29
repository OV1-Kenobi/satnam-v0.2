---
type: review
date: 2026-09-28
project: n424-mfa-lnbits-removal
status: complete
tags: [satnamd, security-review, wp-build-03, issuer, scan, sun, replay, rate-limit, n424]
---

# WP-BUILD-03 Implementation Security Review — Issuer mounts wiring (init, provision, scan, wipe, backup) at d7101a5

Marker: WP-BUILD-03-SEC-VERDICT-2026-09-28.

Session id: `wp-build03-sec-2026-09-28`. Plan id: `28-plan-n424-mfa-lnbits-removal`. Work tree: `C:\Users\ov1kn\satnamd`. Modality: text-only Tier 0 (no image, screenshot, chart, diagram, or video source; no vision model invoked). Read-only verification plus local test runs: no code edits, no commits, no push, no installs, no live contact. `C:\Users\ov1kn\satnamd\.env` was NEVER opened.

## Verdict first

**VERIFIED-WITH-CONDITIONS.**

Independent verification at commit `d7101a5c1e38fbe2cf60a7a55a3f576e00f7b3c9` (parent `563a89616a86804c6d197efe4fa312f608fb2ed7`) confirms the WP-BUILD-03 issuer wiring is correct against the approved plan and the plan-level security review: the SUN crypto contract is implemented with real noble-ciphers 2.1.1 primitives; atomic counter monotonicity with replay rejection is enforced; provision never returns raw card keys; init-409, wipe version-increment with reset state, and opaque backup enc_blob semantics are fail-closed; authentication posture is sound (four management routes behind `requireBearer`, scan SUN-authenticated, no unauthenticated surface beyond `/health`); the two WP-BUILD-02 Low carries (SEC-WPB2-01, SEC-WPB2-02) are correctly applied; conditions C1 and C2 are folded in as code, C4 is proven (CSPRNG), C3 and C5 are recorded per the verdict's permitted alternatives, and C6–C9 are carried as recorded Info/Low hardening for future packages per the plan-level verdict's own taxonomy. The package adds no new dependency, no CORS change, no surface beyond the five mounts, and no secret value in any log or response. No validated Critical, High, or Medium finding arises from this artifact. The verdict is conditional because the recorded-but-unimplemented Info/Low hardening items (C6, C7, C8, C9) and the standing founder-gated deploy posture (F-SEC-04 High) remain open, and because the flag must stay OFF until the founder flips it. No risk is accepted in this review; only the founder accepts risk, in writing, in the findings ledger.

## 1. Assessed scope

- Artifact: commit `d7101a5` on `main` at `C:\Users\ov1kn\satnamd`, subject `feat(satnamd): issuer mounts init/provision/scan/wipe/backup behind flag with SUN auth + atomic replay rejection (WP-BUILD-03) [28-plan-n424-mfa-lnbits-removal]`.
- Surfaces covered: all five issuer mounts (init, provision, scan, wipe, backup), the vault additions (`loadIssuerKey`, `getCounterState`, `clearRevokeMark`), the `atomicIncrementCounter` field-preservation edit, the rate limiter, the flag gate, and the new test file. Also verified: dependency diff, CORS, route inventory, `.env` tracking, secret-in-log/response hygiene.
- Surfaces not covered (with reason): hardware tap/NFC conformance of the SUN layout (deferred RV-5 — server-side vector contract only, as scoped); cross-process counter atomicity (single-instance bound documented as the named future design); POSIX permission bits (RV-3, VPS-only, win32 dev box); production deploy behavior (no deploy authorized; flag-off default verified at boot level). These are exactly the plan's documented deferrals and do not gate this package.

## 2. Threat model reference

No new threat model was required: this is the post-implementation verification of a plan whose threat model and conditions were completed at plan level (`wp-build03-sec-plan-verdict.md`, marker WP-BUILD-03-SEC-PLAN-VERDICT-2026-09-28). Assets (issuer key, card keys, counter monotonicity, card state, backup blobs), trust boundaries (the unauthenticated SUN scan path, the four bearer management paths), attackers (external attacker on scan, bearer holder on management), and vectors (spoofing the SUN payload, replaying a valid p/c, key exposure in responses/logs, rate-limit bypass, tampered vault state) were re-checked against the implemented code during this review. No new trust boundary was introduced by the implementation.

## 3. Tools used (all run by this session; no executor/QA numbers copied)

| Tool | Version | Scope | Result |
|---|---|---|---|
| git | 2.49.0.windows.1 | rev-parse/log/show/status/diff at d7101a5 | HEAD + parent + 5-path allow-list + clean tree + empty package diff confirmed |
| tsc (`--noEmit`) | repo pin | full source | exit 0 |
| vitest | v3.2.7 | `tests/wp06-issuer-mounts.test.ts` full file | 33 passed (33), exit 0 |
| vitest targeted | v3.2.7 | `-t "scan"` | 10 passed / 23 skipped, exit 0 |
| vitest targeted | v3.2.7 | `-t "init"` | 3 passed / 30 skipped, exit 0 |
| vitest targeted | v3.2.7 | `-t "provision"` | 6 passed / 27 skipped, exit 0 |
| vitest targeted | v3.2.7 | `-t "rate"` | 4 passed / 29 skipped, exit 0 |
| vitest targeted | v3.2.7 | `-t "corrupt"` | 2 passed / 31 skipped, exit 0 |
| vitest targeted | v3.2.7 | `-t "flag"` | 1 passed / 32 skipped, exit 0 |
| rg | ripgrep | verifyScanStub sweep, k[0-4] locations, process.env reads, .env tracking | as recorded below |

Raw outputs were captured in the session transcript; logs observed during runs were value-free (`[vault] store ok rel=… ver=…`, `[vault] release deny rel=… reason=revoked`, `[pin] verify OK bucket=…...`, `[vault] revoke ok rel=…`, `[vault] revoke cleared rel=…`).

## 4. Findings (validated)

**No new validated finding above Info.** Two Info observations and three carried Info/Low conditions are recorded; none blocks this package gate, none requires founder risk acceptance.

- **OBS-1 (Info) — init route has no rate limiter.** `POST /nfc/issuer/init` (index.ts:406-418) lacks the `issuerRateLimiter.check` that provision/wipe/backup/scan carry, despite the plan's Section 8 table listing 429 "used by all five". This is the plan's own verbatim Step 4 code — the implementation does not deviate from the plan; the plan's table and code are internally inconsistent. Impact is bounded: init is bearer-protected, createOnly-idempotent (409 `already_initialized` after the first success), and costs one vault seal attempt per call. Recommendation (non-blocking, future hardening package): add `issuerRateLimiter.check("init:<ip>")` or record an explicit exemption. Validation: code-read of index.ts:406-418 vs plan lines 470-482.
- **OBS-2 (carried C6, Low) — raw fs error message on `clearRevokeMark` failure.** Vault `clearRevokeMark` returns `(e as Error).message` (vault/index.ts:172); the provision route maps the failure to 500 `mark_clear_failed` with that reason (index.ts:468). Paths in fs error strings are not secret values; the fixed-reason discipline (SEC-WPB2-02) prefers `mark_clear_failed` without the raw message. Carried for a future hardening pass exactly as the plan-level verdict recorded. Validation: code-read.
- **OBS-3 (carried C7, Info) — `loadIssuerKey` failure status mapping.** Provision and scan map ANY `loadIssuerKey` failure (including `unseal_failed` integrity and `revoked`) to 409 `issuer_not_initialized` (index.ts:437, 481), per the plan's verbatim code; the finer mapping (unseal_failed → 500, revoked → 403, not_found → 409) is a correctness/observability improvement for a later package. Validation: code-read.
- **OBS-4 (carried C8, Info) — negative `lastCtr` not rejected by strict parse.** `getCounterState` (vault/index.ts:150) and `atomicIncrementCounter` (storage.ts:156) check integer-ness but not `lastCtr >= 0`. Unreachable without the vault key (the counter file is AEAD-sealed; only provision/wipe/advance write it, all non-negative) — defense-in-depth only. Carried. Validation: code-read.
- **OBS-5 (carried C9, Info) — trust-proxy posture deferred.** `req.ip` semantics decide whether per-route-per-IP and per-IP limits see real client IPs; with no `trust proxy` configured, all clients behind a fronting proxy share one bucket (conservative but coarse). Recorded for WP-BUILD-07 per the plan-level verdict. Validation: code-read of the four `req.ip` uses; no `trust proxy` setting exists in index.ts.

## 5. Condition status (plan-level verdict C1–C9)

| Condition | Severity (plan-level) | Status at d7101a5 | Evidence |
|---|---|---|---|
| C1 — bounded rate-limiter keys | Low (SEC-WPB3-01) | **MET** | `RATE_LIMITER_MAX_KEYS = 1000` with expired-sweep then oldest-eviction (nfcIssuer.ts:77-115); test `C1: bounded keys stay bounded` (2000 keys → size ≤ 1000) passed in my `-t "rate"` run |
| C2 — coarse per-IP scan cap before issuer-key load | Low (SEC-WPB3-02) | **MET** | `issuerScanIpLimiter = createRateLimiter(120, 60_000)` (index.ts:403); `scan-ip:<req.ip>` checked as FIRST action (index.ts:475-476) before `loadIssuerKey` (479) |
| C3 — wipe crash-window ordering | Low (SEC-WPB3-03) | **RECORDED (verdict's alternative)** | Code follows plan verbatim (revokeMark → counter reset → card reset, index.ts:525-537); the impl report documents the accepted mid-sequence window with the fail-closed reasoning (scan gates on counter `state`; valid SUN p/c required; alternative release requires PIN + vault filesystem access, a strictly higher bar than tag possession); every wipe write failure → 500 |
| C4 — CSPRNG proof | RV | **MET** | `generateIssuerKey = randomBytes(16)` with `randomBytes` from `node:crypto` (nfcIssuer.ts:7,19); never Math.random/static (RV-2b resolved) |
| C5 — production key scope reaffirmed | gate | **RECORDED** | Impl report reaffirms init's locally generated key is dev/test scope only; production issuer/registrar key material comes exclusively from the AUTH-ISSUER-KEY ceremony (VPS-only, recorded by type and location, no values); no deploy in this package |
| C6 — fixed reason for `clearRevokeMark` failure | Low (SEC-WPB3-04) | **NOT FOLDED (carried)** | Plan-verbatim `(e as Error).message` retained; recorded for a future hardening package (OBS-2) |
| C7 — loadIssuerKey failure status mapping | Info | **NOT FOLDED (carried)** | Plan-verbatim 409-on-any-failure retained (OBS-3) |
| C8 — reject negative lastCtr | Info | **NOT FOLDED (carried)** | Plan-verbatim parse retained (OBS-4) |
| C9 — trust-proxy posture at deploy | Info | **DEFERRED** | Recorded for WP-BUILD-07 (OBS-5); no code change needed |

## 6. Per-surface verification (own code-read + own runs)

**(a) Commit chain / allow-list / tree — VERIFIED.** HEAD `d7101a5`; parent `563a896`; chain `d7101a5`→`563a896`→`171043a`→`c7c82f6`→`5ff48e3`→`b977e4c`→`6fcc14f`. `git show --name-only` = exactly five paths: `src/index.ts`, `src/lib/nfcIssuer.ts`, `src/lib/vault/index.ts`, `src/lib/vault/storage.ts`, `tests/wp06-issuer-mounts.test.ts` (the four allow-list edits + one new test; no-change-expected entries `src/lib/nfc/challenge.ts` and `src/lib/auth/pinVerifier.ts` untouched). `git status --porcelain` clean of tracked modifications; 14 untracked `.bak-*` snapshots only (10 `.bak-vault-2026-09-28` + 4 `.bak-wp-build03-2026-09-28`), never staged (Standard D). Diff stat 5 files, 1022 insertions / 22 deletions.

**(b) The five mounts — VERIFIED by code-read.**

- **init** (index.ts:406-418): `storeIssuerKey(generateIssuerKey())` uses the vault's createOnly seal; `exists` → 409 `already_initialized`; response `{ ok, id, pubkey, ver }` only — no key material; log `[issuer] init ok id=… ver=…` value-free. CSPRNG confirmed (C4). Test `second init returns 409` and `no key material` passed in my runs.
- **provision** (421-471): validates uid `/^[0-9a-f]{14}$/` (400 `invalid_uid`) and integer non-negative version (400 `invalid_version`); rate-limited `provision:<ip>` (429 + `retryAfterMs`); derives K0..K4 via real CMAC; writes the sealed card object (k0..k4 exist only inside `cardJson` at lines 452-456 passed to `storeCardObject` — at-rest AEAD) and the counter `{ lastCtr: 0, version, state: "configured", uid }`; clears the prior wipe mark; response `{ ok, id, uid, version, uri, state }` — **never returns raw card keys** (test asserts no `k0..k4` keys and no 32-hex run in the serialized body; passed in my run). 409 `already_provisioned` when configured; 409 `version_mismatch` on stale explicit version against a reset card; 500 on store/mark failures (fail-closed).
- **scan** (474-506): SUN-authenticated, no bearer (PRD authority; the redeem path for a physical tag). C2 per-IP cap (120/min) first; format gates (32-hex `p`, 16-hex `c`) before crypto; `parseScanPayload` decrypts `p` with `ecb(k1, { disablePadding: true })` on exactly one 16-byte block (K1 = CMAC(IssuerKey, 0x2d003f77)), checks plaintext[0] === 0xc7, extracts uid (7 bytes) and ctr (3 bytes BE); `verifyScanMac` derives CardKey = CMAC(IssuerKey, 0x2d003f75 ‖ uid ‖ le(version)), K2 = CMAC(CardKey, 0x2d003f78), compares `cmac(k2, plain)[0:8]` constant-time; per-id 10/min limiter (429 + `retryAfterMs`); `advanceCounter` atomically rejects `lastCtr >= ctr` as `stale` → 409 `stale`/`replay`; state gate 403 `revoked` when not configured; 404 unknown card. My `-t "scan"` run passed accept + replay-reject + tampered-MAC 401 + unknown-uid 404. The MAC binds uid and version, so replay across wipe cycles (version increment) is rejected at the crypto layer before the counter.
- **wipe** (509-540): validates 16-hex id; rate-limited; 404 unknown card; best-effort capability/mandate revoke (documented); `revokeMark` on the card path (failure → 500); `newVersion = state.version + 1`; counter rewritten `{ lastCtr: 0, version: newVersion, state: "reset", uid }`; card object rewritten with NO k-fields; response `{ ok, newVersion, state: "reset", revoked: true, id }`. Re-provision of a reset card uses the new version without double-increment; explicit stale version → 409. My runs passed the wipe lifecycle (reset shape, no k-fields, release blocked by revoke mark, scan of wiped card 403, version_mismatch, re-provision version 1).
- **backup** (542-558): validates 16-hex id; rate-limited; 400 missing/empty `encBlob`; 404 unknown card; stores the blob VERBATIM via `storeSecret` at the backup path — the server never parses or decrypts its content (client-side AES-GCM per PRD; the vault at-rest seal is a separate layer protecting the file; the server cannot decrypt by design). Test unseals the stored file with the test vault key and confirms the plaintext is exactly the opaque blob (passed in my run). Body bounded by the existing 64kb JSON limit.

**(c) Authentication posture — VERIFIED.** Init/provision/wipe/backup all mounted with the existing `requireBearer` (401 `invalid_or_missing_bearer`, same convention as all 13 existing routes); scan is SUN-authenticated (no bearer) with per-IP + per-id rate limits and fail-closed denies; `/health` unchanged (the only other unauthenticated surface, pre-existing); `SATNAMD_ENABLE_ISSUER === "true"` gates all five mounts (index.ts:397), anything else is OFF and logs `[satnamd] issuer mounts DISABLED (flag off; default)` (my `-t "flag"` run: 404 on init and scan with the flag absent + DISABLED boot log). NIP-98 for management routes remains deferred to WP-BUILD-04's founder-gated selection (PRD-vs-implementation delta D3, unchanged).

**(d) WP-BUILD-02 Low carries — VERIFIED.** SEC-WPB2-01: `isRevoked` (vault/index.ts:68-88) treats only ENOENT as "not revoked"; any other read/parse/unseal error logs `[vault] revoke mark corrupt rel=…` and returns true (blocked). My `-t "corrupt"` run: garbage `.revoked` file → `releaseIssuerKey` with the CORRECT PIN returns `{ ok:false, reason:"revoked" }` + captured log contains `revoke mark corrupt`; missing-mark control succeeds. SEC-WPB2-02: `releaseWithPin` catch (vault/index.ts:116-117) logs fixed `reason=unexpected`, never `error.message`; the log-whitelist comment lists only value-free lines; the test `issuer and vault log whitelist` asserts every captured vault/pin log line matches the fixed-reason regex (passed in my run); all `[issuer]` route logs use 8-char prefixes and fixed reasons.

**(e) No new dependency / no CORS / no surface growth — VERIFIED.** `git diff 563a896 d7101a5 -- package.json package-lock.json` empty (noble-ciphers 2.1.1 exact pin unchanged; imports only from installed `@noble/ciphers/aes.js` and node built-ins). CORS: `app.use(cors())` unchanged (context line in the diff). Route inventory: 18 mounts total = 13 pre-existing + exactly the 5 issuer mounts; no other surface added or removed. `verifyScanStub` has zero matches in live `src` (only inside the `.bak-wp-build03` preserve snapshot, which is not source).

**(f) No secret value in logs or responses — VERIFIED.** Response bodies: init `{ok,id,pubkey,ver}`; provision `{ok,id,uid,version,uri,state}` (no k-fields, no 32-hex run — test-asserted); scan `{ok,uid,id,ctr,lastCtr}`; wipe `{ok,newVersion,state,revoked,id}`; backup `{ok,id,stored}`. Logs: `[issuer]` lines carry 8-char prefixes / fixed reasons only; `[vault]`/`[pin]` lines are the value-free whitelist; the `[http]` middleware redacts the Authorization header (`Bearer ***`) and logs `req.path` (query string excluded — scan `p`/`c` never logged). `process.env` reads in changed files are only `SATNAMD_ENABLE_ISSUER` (index.ts:397) and `SATNAMD_SCAN_BASE` (nfcIssuer.ts:122) — both plan-mandated, no config.ts edit. Only `.env.example` is tracked; `.env` was never opened.

## 7. Deferred items (as instructed)

- **RV-5 (hardware)** — deferred to named authorizations. This package implements and vector-tests the server-side SUN contract only; real NTAG424 conformance of the `[0xc7]‖uid(7)‖ctr(3 BE)` + `CMAC(K2)[0:8]` layout, the tap + PIN drill, backup-restore drill, and threshold revoke are not claimed here.
- **RV-7 (ceremony values)** — deferred. `SATNAMD_ENABLE_ISSUER` and `SATNAMD_SCAN_BASE` values are WP-BUILD-07 env-template items (placeholder only, no values).
- **C9 (trust-proxy posture)** — deferred to WP-BUILD-07 per the plan-level verdict (OBS-5).
- Other carried: RV-1/RV-2/RV-2b resolved by this review's own runs (tsc 0; vectors pass); RV-3 POSIX permission bits VPS-only; RV-6 `docs/vault-paths.md` counter-shape sync at Repository Steward close-out.

## 8. Open items and overall deploy posture

- **F-SEC-04 (High, standing) — live `.env` beside code with no ceremony, backup, or rotation path.** Remains OPEN and founder-gated. This package neither introduces nor closes it. The Security Agent prepares the decision package; the founder decides (ceremony recommended over acceptance; deferred acceptance is not permanent closure). Closure requires the VPS secrets ceremony + permission-bits evidence + backup record under their own authorization, recorded by type and location only.
- **Flag posture:** `SATNAMD_ENABLE_ISSUER` must stay OFF on every boot until the founder flips it. Default-off is enforced by code (`=== "true"` only) and proven by the flag-off test; no deploy is authorized by this review.
- **Overall deploy posture: NOT deployable without founder action.** Standing F-SEC-04 High remains a VPS deploy blocker; no Founder Deployment Authorization exists; the flag is off by default. The WP-BUILD-03 package gate itself passes (no open validated finding above Low; all mandatory review surfaces covered); the artifact is release-ready toward `Ready for Release` at the package gate with the conditions carried, but production execution requires founder decisions per the production-change policy.

## 9. Remediation requirements

- None required for this gate. Recorded for future packages: OBS-1 (init route limiter or documented exemption), C6 (fixed `mark_clear_failed` reason), C7 (loadIssuerKey status mapping), C8 (negative-lastCtr strictness), C9 (trust-proxy posture in WP-BUILD-07), F-SEC-04 (founder-gated ceremony), RV-5/RV-7 (named authorizations).
- If a future deploy is considered: the flag flips only on explicit founder instruction; the reviewed artifact `d7101a5` is the deploy candidate; smoke checks per the QA verdict's suggestions (DISABLED boot log on default boot, init-then-init 409, provision response without key fields, scan accept then replay 409, 11th scan 429) should be re-run against the deployed build.

## 10. Risk-acceptance items

None requested and none accepted. F-SEC-04 (High, standing) is the item requiring founder decision before any VPS deploy; the Security Agent's recommendation is to complete the secrets ceremony rather than accept the risk. Only the founder accepts risk, in writing, recorded in the findings ledger.

## 11. Capability manifest status

No skill, plugin, MCP server, hook, or third-party agent configuration is activated or requested. No new dependency (package/lockfile diff empty at gate; noble-ciphers 2.1.1 pin unchanged). No new network destination is activated by this package. No manifest is due.

## 12. `[REQUIRES VERIFICATION]` items

All `[REQUIRES VERIFICATION]` items from the plan are resolved by this review's own runs (RV-1 baseline, RV-2 runtime vectors, RV-2b CSPRNG) or are explicitly deferred as recorded above (RV-3, RV-5, RV-6, RV-7, C9). The QA verdict's note about the resume report's per-filter counts (evidence-consistency, not an artifact defect) is acknowledged as context; my own per-filter runs sum to 33 per run and all exit 0.

## 13. Recommended next handoff and founder approval

Recommended next handoff: WP-BUILD-03 routes toward `Ready for Release` at the package gate with this verdict's conditions carried; WP-BUILD-04 (birth wiring) is next in dependency order. Founder approval required: No for this local review and verdict record (approved plan + security role authority; no code changed). Yes for any future deploy (Founder Deployment Authorization), for the F-SEC-04 ceremony decision, and for flipping `SATNAMD_ENABLE_ISSUER` to ON (D1).

## 14. Mutation report, deletion and preserve disposition, modality

No file in `C:\Users\ov1kn\satnamd` or the Company OS tree was edited, added, or deleted by this review beyond this verdict file and the checkpoint file in the planning folder. No commit, push, or branch operation ran. Deletion disposition: N/A — this review deleted nothing. Preserve artifact: N/A — no new artifact needing preservation was created; the package's preserve mechanism (git chain `6fcc14f`→`b977e4c`→`5ff48e3`→`c7c82f6`→`171043a`→`563a896`→`d7101a5` plus the four `.bak-wp-build03-2026-09-28` snapshots) is intact. Commit evidence: no commit (review only). Modality: text-only Tier 0.

## 15. Findability footer

File existence: this verdict exists at `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-build03-sec-verdict.md` (confirmed by successful write). Checkpoint exists at `...\checkpoint-wp-build03-sec-2026-09-28.md` (written FIRST, before any command; session id `wp-build03-sec-2026-09-28`, plan id `28-plan-n424-mfa-lnbits-removal`, childPids []). Grep round-trip: search for marker `WP-BUILD-03-SEC-VERDICT-2026-09-28` in the plan folder returned a match in this file (marker line plus this footer line — one grep round-trip completed and recorded here). Commit evidence: no commit (review only).

(End of file.)
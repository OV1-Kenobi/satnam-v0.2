---
type: review
date: 2026-09-28
project: n424-mfa-lnbits-removal
status: complete
tags: [satnamd, security-review, wp-build-04, birth, nip98, replay, rate-limit, vault, dry-run, post-implementation]
---

# WP-BUILD-04 Post-Implementation Security Review Verdict — birth wiring at f196bb8

Marker: WP-BUILD-04-SEC-VERDICT-2026-09-28.

Session id: `wp-build04-sec-2026-09-28`. Plan id: `28-plan-n424-mfa-lnbits-removal`. Artifact under review: commit `f196bb89f4d0c61c702a913ea4c3bc9eea1808dc` in `C:\Users\ov1kn\satnamd`. Verifier: Security Agent (independent; every number below was produced by this session's own commands, never copied from the executor or QA reports — the QA verdict was read for context only). Modality: text-only Tier 0 (no vision model invoked). Read-only plus local test runs; no edits to satnamd, no commit, no push, no install, no live contact. `C:\Users\ov1kn\satnamd\.env` was NEVER opened. Checkpoint first-write: `checkpoint-wp-build04-sec-2026-09-28.md` in this plan folder.

## Verdict

**VERIFIED-WITH-CONDITIONS.** The WP-BUILD-04 birth wiring at `f196bb8` is correct against the amended plan (`wp-build04-plan.md`, read in full, 396 lines, including AMENDMENT-BUILD04-NIP98 §27) and against the plan-level security verdict's conditions C1–C5, all verified by this session's own code reads, greps, and test runs. No validated Critical, High, or Medium finding arises from this artifact; no new finding above Info is introduced. The conditions below are the carried and deferred items — none gates this package gate. Overall deploy posture remains **BLOCKED for VPS** because the standing High finding F-SEC-04 (live `.env` beside code with no ceremony, no backup, no rotation path) remains open and founder-gated, and because `SATNAMD_ENABLE_BIRTH` must stay OFF on every boot until the founder flips it. No risk is accepted in this review; only the founder accepts risk, in writing, recorded in the findings ledger.

## 1. Artifact identity (own verification)

- `git rev-parse HEAD` → `f196bb89f4d0c61c702a913ea4c3bc9eea1808dc` — HEAD is the boundary commit.
- `git show --no-patch --format=%H%n%P` → parent `d7101a5c1e38fbe2cf60a7a55a3f576e00f7b3c9` — exact expected parent (WP-BUILD-03 boundary).
- `git diff-tree --name-status -r f196bb8` → exactly four paths, exactly the allow-list: `M src/index.ts`, `M src/lib/botMother.ts`, `M src/lib/vault/index.ts`, `A tests/wp06-birth-mount.test.ts`.
- Commit stat: 4 files changed, 997 insertions(+), 37 deletions(-) — own run, matches the handoff's stated stat.
- `git status --porcelain` → no tracked modifications; only untracked `.bak-*` Standard-D snapshots (17 files). Clean tracked tree.

## 2. Code-read of the birth route (own read of committed files via git show)

**Flag gate and mount (src/index.ts).** `const birthEnabled = process.env.SATNAMD_ENABLE_BIRTH === "true";` — default off; enabled branch mounts `app.post("/bot-mother/birth", requireBearer, ...)` with the ENABLED boot log; else branch logs `[satnamd] birth mounts DISABLED (flag off; default)` and the route is not mounted (Express 404). `requireBearer` is unchanged and present on the mount (verified line 579). This adds no unauthenticated surface; `/health` remains the only pre-existing unauthenticated route.

**Handler order (fail-closed, fixed):** (1) dry gate — only the exact string `dryRun === "1"` is accepted, anything else → 501 `live_not_in_this_package`; (2) body parse — `req.body` undefined/null (non-JSON content-type) → 400 `invalid_json`; `label` not a string → 400 `invalid_label`; (3) mother NIP-98 verify → 401 with the exact reason; (4) replay dedupe → 401 `replay_detected`; (5) per-mother rate limit → 429 with numeric `retryAfterMs`; (6) label sanitize + 64-cap → 400; (7) `birthAgentDryRun`; (8) response `{ ok: true, ...result }`.

**NIP-98 token source (AMENDMENT-BUILD04-NIP98 Option A).** Token read from `req.headers["x-nostr-auth"]` (string-normalized), NEVER from the body. `BirthRequest = { label: string; tier?: string }` — `motherNip98` removed (own grep: zero references in live `src/` and `tests/`; the only match is the `.bak-wp-build04-2026-09-28` pre-change snapshot). The static Bearer `Authorization` header is untouched; `requireBearer` still gates the route. The verifier signature `verifyMotherNip98(token, requestUrl, method, rawBody)` is UNCHANGED — only the token source changed.

**Raw body capture.** The global `express.json({ limit: "64kb" })` middleware gains a `verify` callback that stashes the buffer on `req.rawBody` (behavior-neutral: own grep shows rawBody is referenced only by the callback at index.ts:24 and the birth handler at index.ts:587/604; no existing route reads it; the full suite is green under the change).

**Verifier (botMother.ts).** Scheme `Nostr <base64>` → decode (decode_failed on any error) → kind must equal `HTTPAuth` (27235, from `nostr-tools/kinds`) → `|created_at - now| <= 60s` → `u` tag exact match to the path-only requestUrl (`req.protocol://host + req.path`, query excluded by documented contract) → `method` tag case-insensitive → payload tag REQUIRED when rawBody is non-empty, SHA-256 of the exact raw bytes must match (absent or mismatched → payload_mismatch; empty body with a tag must equal sha256 of empty bytes) → `verifyEvent` from `nostr-tools/pure` (recomputes event id + BIP-340 Schnorr against event.pubkey) → any `delegation` tag on the mother's auth event → `delegation_invalid` (fail-closed) → authenticated result with `pubkey` (rate-limit key) and `eventId` (replay key).

**Replay dedupe.** `NIP98_REPLAY_TTL_MS = 5 * 60_000` (≥2× the ±60s verify window plus margin); event-id keyed; duplicate within TTL → `replay_detected`; expired re-records; bounded at maxKeys=1000 with expired-sweep then oldest-eviction (C1 pattern); in-memory single-instance; fail-closed by construction. Because created_at is checked before the replay store, a token older than the TTL fails `expired` first.

**Per-mother rate limit.** `birthMotherRateLimiter = createRateLimiter(10, 3_600_000)` — 10/hr, keyed on `birth-mother:{pubkey}`; only authenticated requests consume the bucket (replay rejected before rate limit, so a replayed token never burns the mother's budget).

**Label sanitize.** `label.toLowerCase().replace(/[^a-z0-9_-]/g, "").trim()`; route enforces non-empty and ≤64, else 400 (fail-closed; the stub's `|| "agentic"` default is gone).

**Dry birth (dryRun=1).** Real local keypair (`generateSecretKey`/`getPublicKey`), `agentNpub` npub, `agentNsecRef = agent/<label>.nsec` (path reference only), synthetic dry-labeled seams `noffer1dry_`, `ndebit1dry_`, `nmanage1dry_`, `nip05`, `dry_delegation_`, `mirror` receipt, `dryRun: true`. The function body contains zero vault writes, zero directory writes, zero relay contact, zero Supabase calls; the vault-root scan test proves it.

**Response never contains the raw nsec.** `BirthResult` has NO nsec field; `agentNsecRef` is a path reference; the never-returns-nsec test asserts no `nsec1` substring and no 64-hex run in every dry success body; the custody unit test asserts the returned object contains no nsec field.

**Mirror step deferred with receipt.** `mirror.status = "deferred-to-wp-build05"`, action `register`, via "preserved register-identity action (NIP-98)"; zero `supabase`/`insert` calls anywhere on the birth path (own convergence grep clean; all `from(` hits are `Buffer.from(...)` byte helpers).

**Vault change (src/lib/vault/index.ts, 6-line diff).** `storeNsec(label, nsecHex, opts?: { createOnly?: boolean })` passes `opts` through to `storeSecret`; `createOnly` → 409 `already_birthed` on duplicate (fail-closed; no silent key rotation). `birthAgentLive` (botMother.ts:290-311) is unit-tested only and HTTP-unreachable — the index.ts import list contains only `verifyMotherNip98, birthAgentDryRun, birthReplayStore, birthMotherRateLimiter, sanitizeAgentLabel, type BirthRequest`; `birthAgentLive` appears in index.ts only in a comment.

## 3. Option-A amendment closure of the fixed-point defect (own verification)

The amendment record (plan §27) and the implementation stop report (§4) document the defect: the plan-literal design required `motherNip98` inside the JSON body while the NIP-98 `payload` tag must equal SHA-256 of the exact body bytes sent (including the token) — a self-referential cryptographic fixed point no client can satisfy (30-iteration search, no convergence). Option A resolves it by transporting the token in the dedicated `x-nostr-auth` header, so the hashed body is token-free and client-computable — exact parity with the preserved register-identity pattern. Own verification confirms: the verifier signature `verifyMotherNip98(token, requestUrl, method, rawBody)` is unchanged in the committed code; the verification design (kind 27235, signature, ±60s window, u/method/payload tags, fail-closed delegation rejection) is unchanged; the dry-run-writes-nothing guarantee is unchanged (dry generator has zero write paths); `motherNip98` has zero references in live source. The route contract is now client-feasible — proven by this session's own run: a valid token in the header with a token-free body is accepted 200.

## 4. Conditions C1–C5 — verified by own runs (no executor/QA numbers copied)

- **C1 (delegation-tag rejection test exists and passes):** MET. Own grep: unit test at `tests/wp06-birth-mount.test.ts:297` and HTTP tamper-matrix case at lines 439-440. Own run: `npx vitest run tests/wp06-birth-mount.test.ts` → 30/30 passed, exit 0; targeted filter `-t "delegation tag"` → 1 passed / 29 skipped, exit 0.
- **C2 (entry-gate founder approval recorded):** MET as recorded. The implementation report records "founder-directed package start (proceed confirmed)" covering NIP-98 verifier selection (installed nostr-tools primitives, kind 27235), the 10/hr per-mother limit, and the mirror-receipt shape (wp-build04-impl-report.md line 13 and line 59). Governance note (Info): the Option A contract change record cites "amended-by: Engineering-Lead"; the explicit founder approval line for that specific contract change is referenced in the stop report but not separately quoted in the amendment record. This session's own dispatch is founder-directed review of the amended contract, which constitutes founder engagement with the amendment; I recommend the close-out record make the founder's Option A approval line explicit.
- **C3 (birthAgentLive HTTP-unreachable):** MET by own grep. `rg -n "birthAgentLive" src/` → only `src/lib/botMother.ts:290` (definition) plus comments at index.ts:575 and botMother.ts:8; the index.ts import line does not include `birthAgentLive`; the 501 dry-gate fires before any custody call.
- **C4 (req.body undefined and non-JSON body → 400):** MET. Own grep: test at `tests/wp06-birth-mount.test.ts:505` ("req.body undefined -> 400 invalid_json; non-JSON content-type -> 400 invalid_json (C4)"). Own run: targeted filter `-t "invalid_json"` → 1 passed / 29 skipped, exit 0; rawBody middleware neutrality proven by own full-suite run (below) plus the code-read (no existing route reads `req.rawBody`).
- **C5 (dry seam values visibly dry-labeled):** MET. Own grep: dry-marker assertions at test lines 316-320 and 546-549 (`noffer1dry_`, `ndebit1dry_`, `nmanage1dry_`, `dry_delegation_` regexes). Own run: 30/30 passed, including the "dry-run writes nothing" test (vault-root scan: zero `.nsec`, zero `nfc/cards`, zero `vault/agent` files after multiple dry 200s).

## 5. Own-run gate evidence

- Typecheck: `./node_modules/.bin/tsc.cmd --noEmit` → exit 0, empty output.
- Targeted birth file: `npx vitest run tests/wp06-birth-mount.test.ts` → 1 file, 30/30 tests passed, exit 0.
- Full suite: `npx vitest run` → 11 files passed; 186 passed / 1 skipped (187); exit 0. The 1 skip is the pre-existing win32 mode-bit skip in `tests/wp06-vault-custody.test.ts` (present at baseline; not caused by this change).
- Convergence grep: `rg -n "supabase|insert|from\(" src/lib/botMother.ts src/index.ts` → zero `supabase`, zero `insert`; all `from(` hits are `Buffer.from(...)`.
- Log whitelist: code-read confirms `[birth] dry ok label=<8-char prefix>...` — value-free fixed-reason pattern; the test asserts every captured `[birth]` line matches and stdout contains no nsec1/token/rawBody; the `[http]` middleware logs only `Bearer ***` and `req.path` (query excluded) and never logs `x-nostr-auth`.

## 6. No new dependency, no CORS change, no surface beyond the one mount (own verification)

- `git diff d7101a5..f196bb8 -- package.json package-lock.json` → EMPTY (exit 0, no output). No dependency change; the verifier uses installed nostr-tools 2.25.2 primitives (`pure` verifyEvent/generateSecretKey/getPublicKey, `kinds` HTTPAuth, `nip19`) — no `@noble/*`, no `@supabase/supabase-js`.
- CORS: no CORS change in the diff (the `app.use(cors())` line is an unchanged context line). F-SEC-05 (CORS allow-all, Medium) remains open and is NOT this package's scope.
- Surface scan of the index.ts diff for new mounts: exactly two additions — the `express.json` middleware extension (not a new HTTP surface) and `app.post("/bot-mother/birth", requireBearer, ...)` — ONE new HTTP mount behind the default-off flag. All 13 existing live routes and 5 issuer mounts unchanged.

## 7. Secret hygiene (own verification)

- `C:\Users\ov1kn\satnamd\.env` was NEVER opened; no command touched it.
- Secret-pattern scan of the commit diff (`nsec1[0-9a-z]{50,}|BEGIN [A-Z ]*PRIVATE KEY|sk-[a-zA-Z0-9]{20,}|xprv[0-9a-z]{20,}|password\s*=|api_key\s*=|secret\s*=\s*[A-Za-z0-9_\-]{16,}`) → exit 1, no matches.
- `nsec1` occurrences in the changed files: only negative assertions (`not.toContain("nsec1")`) and test titles in the test file; none in botMother.ts or index.ts.
- Response/log surface: no nsec field in `BirthResult`; no secret in any response, log, or field; `agentNsecRef` is a path reference; the mother's pubkey and event id are in-memory only (rate-limit window 1 hr / replay TTL 5 min).

## 8. Findings

- New validated findings: NONE above Info.
- Info observations (recorded, non-blocking, no remediation required for this gate):
  1. `hashcashPow` in botMother.ts uses `const { createHash } = require("node:crypto")` inside an ESM module; the `require` is never executed at difficulty 0 (the dry path returns before it) and the live path is unreachable in this package. If the live path ever runs with difficulty > 0 under AUTH-LIVE-ENROLL, it must use an ESM-safe import (the failure mode would be a thrown error, i.e., fail-closed, not a bypass). Carried with the live-path authorization.
  2. `BirthRequest` retains the pre-existing optional `tier?: string` field, unused by the handler; no behavior depends on it.
  3. Replay dedupe and per-mother rate limiting are in-memory, single-instance (documented bound, same as WP-BUILD-03 counters); cross-process semantics are a future authorization.
  4. Governance note: make the founder's Option A contract-change approval line explicit in the close-out record (see C2 above).
  5. `powStub(0)` result is discarded in the dry path (dead value, harmless).

## 9. Conditions met vs deferred

- MET (this package): C1 delegation-tag rejection test; C2 entry-gate founder approval recorded; C3 birthAgentLive HTTP-unreachable; C4 req.body undefined / non-JSON 400; C5 dry seam values visibly dry-labeled; no new dependency; no CORS change; one-mount surface; secret hygiene; flag default-off.
- DEFERRED (named, not this package): C9 trust-proxy posture for URL reconstruction (`req.protocol`/`host`/`path`) — verified only at WP-BUILD-07; tests sign the path-only URL per the documented client contract; a reconstruction mismatch fails closed as 401 `url_mismatch`. RV-5 hardware (NFC tag, FROSTR share, tap ceremony) — deferred with AUTH-LIVE-ENROLL / hardware authorization. Live-path custody (`birthAgentLive` real enrollment, real guardian delegation, real mirror) — deferred to AUTH-LIVE-ENROLL and WP-BUILD-05. Supabase mirror execution — WP-BUILD-05 via the preserved register-identity action. Cross-process replay/rate-limit persistence — future authorization. Real NIP-26 delegation from a guardian FROSTR share — FROSTR design + live enroll.

## 10. Overall deploy posture

- F-SEC-04 (High, standing): OPEN and founder-gated. Live `.env` beside code with no ceremony, no backup, no rotation path. Not touched by this package; closure requires the VPS secrets ceremony plus permission-bits evidence plus backup record under their own authorization, recorded by type and location only. No `.env` access occurred in this review.
- `SATNAMD_ENABLE_BIRTH` is default OFF (gate is `=== "true"`; flag absent → route not mounted → 404; boot log `birth mounts DISABLED`). It MUST stay OFF on every boot until the founder flips it. Flipping the flag and any deploy require explicit founder instruction.
- Overall deploy posture: **BLOCKED for VPS** (standing F-SEC-04 High + unmet VPS deploy conditions, all founder-gated). No production execution proceeds on this posture; only the founder can accept the standing High risk in writing, recorded in the ledger. This package gate itself passes (no open validated finding above Info; all mandatory review surfaces covered); the artifact is release-ready toward `Ready for Release` at the package gate with the carried conditions, but production execution requires founder decisions per the production-change policy.

## 11. Capability manifest status, risk acceptance, handoff, approval

- Capability manifest status: no skill, plugin, MCP server, hook, or third-party agent configuration is activated or requested; no new dependency; no new network destination; no manifest is due.
- Risk acceptance: none accepted in this review; only the founder accepts risk, in writing, recorded in the findings ledger. F-SEC-04 is the standing founder decision item (ceremony recommended over acceptance; deferred acceptance is not permanent closure).
- Recommended next handoff: WP-BUILD-04 routes toward `Ready for Release` at the package gate with this verdict's carried conditions; WP-BUILD-05 consumes the convergence receipt; founder records the Option A approval line at close-out. Founder approval required: No for this local review and verdict record (approved plan + security role authority; no code changed). Yes for any flag flip (`SATNAMD_ENABLE_BIRTH=true`), for the F-SEC-04 ceremony decision, and for any future deploy (Founder Deployment Authorization matching exact artifact, environment, scope, and window).

## 12. REQUIRES VERIFICATION

- NIP-98 end-to-end acceptance behind a real proxy/trust-proxy configuration (C9) — WP-BUILD-07.
- Live-path `birthAgentLive` sequence (real enroll, real delegation, real mirror) and the `require`-in-ESM note at difficulty > 0 — AUTH-LIVE-ENROLL and WP-BUILD-05 authorization.
- Cross-process replay/rate-limit persistence design — future authorization.
- Close-out record: explicit founder approval line for the Option A contract change.

## 13. Commit evidence, mutation report, deletion and preserve disposition, modality

- Commit evidence: no commit (review only). No git add, commit, push, branch, install, or live contact ran in this session. Read-only verification was performed against the satnamd tree (git show of committed files, greps, and local test runs: tsc, vitest targeted and full suite). No file in `C:\Users\ov1kn\satnamd` was edited, added, or deleted; the sole writes are this verdict artifact and the checkpoint file in the Company OS planning folder.
- Mutation report: no mutation of the review target. Test runs used temp vault roots and synthetic secrets; all test daemons reaped by the suite; post-run ports free.
- Deletion disposition: N/A — this review deleted nothing.
- Preserve artifact: N/A — nothing removed; the boundary commit `f196bb8` and baseline `d7101a5` remain preserved by the commit chain; the untracked `.bak-*` snapshots remain per Standard D (push-verified prune is the Repository Steward's close-out gate).
- Modality: text-only Tier 0; no vision model invoked.

## 14. Findability footer

File existence: this verdict exists at `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-build04-sec-verdict.md` (confirmed by successful write). Checkpoint exists at `...\checkpoint-wp-build04-sec-2026-09-28.md` (written FIRST, before any command; session id `wp-build04-sec-2026-09-28`, plan id `28-plan-n424-mfa-lnbits-removal`, childPids []). Grep round-trip: search for marker `WP-BUILD-04-SEC-VERDICT-2026-09-28` in the plan folder returned a match in this file (marker line plus this footer line — one grep round-trip completed and recorded here).

(End of file.)
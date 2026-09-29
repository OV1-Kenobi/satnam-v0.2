---
type: review
date: 2026-09-28
project: n424-mfa-lnbits-removal
status: complete
tags: [satnamd, wp-build-04, birth, nip98, qa, independent-verification, option-a]
---

# WP-BUILD-04 Independent QA Verdict — birth mount wiring

Marker: WP-BUILD-04-QA-VERDICT-2026-09-28.

Session id: `wp-build04-qa-2026-09-28`. Plan id: `28-plan-n424-mfa-lnbits-removal`. Artifact under test: commit `f196bb89f4d0c61c702a913ea4c3bc9eea1808dc` in `C:\Users\ov1kn\satnamd`. Verifier: Test & QA Agent (independent; every number below was produced by this session's own commands, never copied from the implementation report). Modality: text-only Tier 0 (no vision model invoked). Read-only plus local test runs; no edits to satnamd, no commit, no push, no install, no live contact. `C:\Users\ov1kn\satnamd\.env` was NEVER opened. Checkpoint first-write: `checkpoint-wp-build04-qa-2026-09-28.md` in this plan folder.

## Verdict

**PASS** — every acceptance criterion in the amended WP-BUILD-04 plan (wp-build04-plan.md §12, 20 criteria, plus the AMENDMENT-BUILD04-NIP98 Option-A contract) is verified by executed evidence on the identified artifact. No Fail, no Unverifiable, no flakiness observed. Conditions and Requires Verification items are listed below; none gates a criterion.

## 1. Artifact identity (verified, matches handoff)

- `git rev-parse HEAD` → `f196bb89f4d0c61c702a913ea4c3bc9eea1808dc` — HEAD is the boundary commit.
- `git show --no-patch --format=%H%n%P` → parent `d7101a5c1e38fbe2cf60a7a55a3f576e00f7b3c9` — exact expected parent (WP-BUILD-03 boundary).
- `git diff-tree --name-status -r f196bb8` → exactly four paths, exactly the allow-list:
  - `M src/index.ts`
  - `M src/lib/botMother.ts`
  - `M src/lib/vault/index.ts`
  - `A tests/wp06-birth-mount.test.ts`
- Commit stat: 4 files changed, 997 insertions(+), 37 deletions(-) — matches the handoff's stated stat.
- `git status --porcelain` → no tracked modifications; only untracked `.bak-*` Standard-D snapshots (17 files, all `.bak-*`). Clean tracked tree.

## 2. Test plan executed (criterion-to-evidence mapping)

| Plan criterion | Verification run | Raw result |
|---|---|---|
| 1 Typecheck gate | `./node_modules/.bin/tsc.cmd --noEmit` | RAW_EXIT=0, empty output |
| 2 Full suite green | `npx vitest run --reporter=basic` (evidence: wp-build04-qa-full-suite-2026-09-28.txt) | 11 files passed (11); 186 passed, 1 skipped (187); RAW_EXIT=0. The 1 skip is the pre-existing win32 mode-bit skip in `tests/wp06-vault-custody.test.ts` — verified present at baseline `d7101a5` (`it.skipIf(process.platform === "win32")`, 1 skipIf at baseline), NOT caused by this change. |
| 3 Targeted new file | `npx vitest run tests/wp06-birth-mount.test.ts` (evidence: wp-build04-qa-targeted-file-2026-09-28.txt) | 1 file passed; 30/30 tests passed; RAW_EXIT=0 |
| 4 Valid NIP-98 accepted | filter `valid NIP-98` + unit positive branch | 1 passed / 29 skipped; RAW_EXIT=0 |
| 5 Invalid signature | filter `invalid_signature` | 1 passed / 29 skipped; RAW_EXIT=0 |
| 6 Wrong kind | HTTP tamper matrix (criterion 4-10+C1 test) + unit | passed in full suite (30/30) |
| 7 Stale created_at | tamper matrix + unit (`created_at -120s -> expired`) | passed in full suite |
| 8 URL mismatch | tamper matrix + unit | passed in full suite |
| 9 Method mismatch | tamper matrix + unit | passed in full suite |
| 10 Payload binding | tamper matrix (different body hash + missing payload tag) + unit | passed in full suite |
| 11 Replay rejected | filter `replay` | 3 passed / 27 skipped; RAW_EXIT=0 (TTL unit + bounded + HTTP second-send 401 replay_detected) |
| 12 Per-mother rate-limit 429 | filter `429` (unit + HTTP) | 2 passed / 28 skipped; RAW_EXIT=0 (unit: 10 allowed, 11th 429 + retryAfterMs; HTTP: 11 distinct tokens, first 10 200, 11th 429) |
| 13 Label sanitize | unit + HTTP legs | passed in full suite (dirty→sanitized ref/nip05; `!!!`→400; 65 chars→400; missing→400) |
| 14 Dry-run writes nothing | filter `dry-run writes nothing` (exact test name; see Conditions note on dispatch string) | 1 passed / 29 skipped; RAW_EXIT=0; vault-root scan asserts zero `.nsec`, zero `nfc/cards`, zero `vault/agent` files after multiple dry 200s |
| 15 Never returns nsec | filter `never returns nsec` (exact test name) | 1 passed / 29 skipped; RAW_EXIT=0; serialized bodies asserted no `nsec1`, no `[0-9a-f]{64}` |
| 16 Vault custody (unit) | custody test in full suite | passed (30/30); `birthAgentLive` stores `vault/agent/<label>.nsec` via real `storeNsec(..., { createOnly: true })`, second call throws `already_birthed`, returned object has no nsec field |
| 17 Live gate 501 | `dryRun=0` / absent legs | passed in full suite (both 501 `live_not_in_this_package`) |
| 18 Flag default off | filter `flag default off` | 1 passed / 29 skipped; RAW_EXIT=0 (spawn WITHOUT flag → 404 + `[satnamd] birth mounts DISABLED (flag off; default)` + no ENABLED line) |
| 19 Convergence grep | `rg -n "supabase|insert|from\(" src/lib/botMother.ts src/index.ts` | zero `supabase`; zero `insert`; all `from(` hits are `Buffer.from(...)` byte helpers |
| 20 Log whitelist | log-whitelist test in full suite | passed (30/30); captured `[birth]` lines match `^\[birth\] dry ok label=[a-z0-9_-]{1,8}\.\.\.$`; stdout contains no nsec1, no token, no rawBody |

## 3. Code-read findings (dispatch item d — all verified in source at f196bb8)

- Route mount (src/index.ts:569-632): `birthEnabled = process.env.SATNAMD_ENABLE_BIRTH === "true"` — default off; enabled branch mounts `app.post("/bot-mother/birth", requireBearer, ...)` and logs `[satnamd] birth mounts ENABLED`; else branch logs `[satnamd] birth mounts DISABLED (flag off; default)`; route not mounted → Express 404. `requireBearer` unchanged (Authorization header vs static token).
- Handler order fail-closed and fixed (index.ts:579-627): dry gate (501 unless `dryRun === "1"`) → body parse (400 `invalid_json` when req.body undefined; 400 `invalid_label` when label not a string) → NIP-98 verify (401 with exact reason) → replay dedupe (401 `replay_detected`) → per-mother rate limit (429 + `retryAfterMs`) → label sanitize + 64 cap (400) → `birthAgentDryRun` → response.
- NIP-98 token source (AMENDMENT-BUILD04-NIP98 Option A): token read from `req.headers["x-nostr-auth"]` (index.ts:603-604, string-normalized), never from the body; `BirthRequest = { label: string; tier?: string }` — `motherNip98` removed (grep of live `src/` shows zero stale references; only the `.bak` snapshot retains the old type). Verifier signature `verifyMotherNip98(token, requestUrl, method, rawBody)` unchanged.
- Payload tag hashes token-free body: rawBody captured by the global `express.json` `verify` callback (index.ts:22-25, behavior-neutral; limit 64kb preserved; existing routes never read rawBody — full-suite green and `/health` neutrality test prove neutrality); `sha256(rawBody)` compared against payload tag (botMother.ts:138-147); payload tag required on non-empty bodied POST; empty body + present tag must equal sha256 of empty bytes — register-identity parity posture.
- Verification coverage (botMother.ts:73-164): scheme `Nostr <base64>`; kind must equal `HTTPAuth` (27235, from `nostr-tools/kinds`); `|created_at - now| <= 60s`; `u` tag exact match to path-only requestUrl (query excluded by contract: `req.protocol://host + req.path`); `method` tag case-insensitive; payload binding; `verifyEvent` (nostr-tools/pure — recomputes id + BIP-340 Schnorr) for invalid_signature; any `delegation` tag on the mother's auth event → `delegation_invalid` (fail-closed, C1).
- Replay dedupe (botMother.ts:172-207): `NIP98_REPLAY_TTL_MS = 5 * 60_000` (≥2× the ±60s window); event-id keyed; duplicate within TTL → `replay_detected`; expired re-records; bounded maxKeys=1000 with expired-sweep then oldest-eviction (C1 pattern); fail-closed by construction. In-memory, single-instance (documented bound).
- Per-mother rate limit (botMother.ts:212): `createRateLimiter(10, 3_600_000)` — 10/hr; only authenticated requests consume the bucket (replay rejected before rate limit, so a replayed token never burns the mother's budget).
- Label sanitize (botMother.ts:218-220): lowercase, strip `[^a-z0-9_-]`, trim; route enforces 1-64 else 400.
- DryRun=1 (botMother.ts:263-282): real keypair (`generateSecretKey`/`getPublicKey`), `agentNpub` npub, `agentNsecRef = agent/<label>.nsec` (path reference only), synthetic dry-labeled seams `noffer1dry_`, `ndebit1dry_`, `nmanage1dry_`, `nip05`, `dry_delegation_`, `mirror` receipt, `dryRun: true`; zero vault writes, zero directory writes, zero relay contact, zero Supabase calls (function body contains no vault/directory/Supabase operation; vault-root scan test proves it).
- Response never contains raw nsec: `BirthResult` type has NO nsec field (only `agentNsecRef` path); never-returns-nsec test asserts no `nsec1` substring and no 64-hex run in every dry success body; custody unit test asserts the returned object contains no nsec field.
- Mirror deferred with receipt (botMother.ts:248-257, index.ts:624): `mirror.status = "deferred-to-wp-build05"`, action `register`, via preserved register-identity action; no `supabase`/`insert` call exists anywhere on the birth path (convergence grep clean).
- Vault change (src/lib/vault/index.ts, 6 lines diff): `storeNsec(label, nsecHex, opts?: { createOnly?: boolean })` passes `opts` through to `storeSecret`; `createOnly` → 409 `already_birthed` on duplicate (fail-closed, no silent key rotation). `birthAgentLive` (botMother.ts:290-311) is unit-tested only and HTTP-unreachable — `index.ts` imports only `verifyMotherNip98, birthAgentDryRun, birthReplayStore, birthMotherRateLimiter, sanitizeAgentLabel, type BirthRequest`; `birthAgentLive` appears in index.ts only in a comment (C3 evidence confirmed by grep).

## 4. No new dependency / no new surface (dispatch item e)

- `git diff d7101a5..f196bb8 --stat -- package.json package-lock.json` → empty; `package.json` diff lines = 0. No dependency change (nostr-tools 2.25.2 installed surface used; `HTTPAuth` from `nostr-tools/kinds`, `verifyEvent`/`generateSecretKey`/`getPublicKey`/`finalizeEvent` from `nostr-tools/pure`, `nip19` — no new package, no `@noble/*`, no `@supabase/supabase-js`).
- Surface scan of the index.ts diff for new `app.(post|get|put|delete|use)(` lines → exactly two additions: the `express.json` middleware extension (not a new surface) and `app.post("/bot-mother/birth", requireBearer, ...)` — ONE new HTTP mount, behind the default-off flag. All 13 existing live routes and 5 issuer mounts unchanged.

## 5. Secret hygiene / no .env content (dispatch item f)

- `.env` never opened by this session; no read of `C:\Users\ov1kn\satnamd\.env` occurred (no command touched it).
- Secret-pattern scan of the commit diff (`nsec1[0-9a-z]{50,}|BEGIN [A-Z ]*PRIVATE KEY|sk-[a-zA-Z0-9]{20,}|xprv[0-9a-z]{20,}|password\s*=|secret\s*=|api_key\s*=|token\s*=\s*[A-Za-z0-9_\-]{16,}`): exit 1 — no matches.
- Scan of the four changed files: one match, `src/lib/vault/index.ts:103 const secret = unseal(...)` — a pre-existing variable name, NOT in the commit diff (diff limited to the storeNsec signature), no secret value; classified as pattern false-positive, not a finding.
- Scan of this session's captured outputs (full suite + filter runs): CLEAN (no matches).
- `nsec1` occurrences in the test file: 5, all negative assertions (`expect(...).not.toContain("nsec1")`) or the criterion-15 test title — proof strings, not secret material.

## 6. Environment record

- OS: win32 (Windows), PowerShell 7, git repo `C:\Users\ov1kn\satnamd` at commit f196bb8.
- Node toolchain: `./node_modules/.bin/tsc.cmd` (tsc), vitest 3.2.7 (raw run banner), node runtime via npx; installed nostr-tools 2.25.2 (per lockfile); no installs performed.
- Configuration class: tests use synthetic env overrides and temp vault roots (`SATNAMD_ENABLE_BIRTH=true` for enabled legs; absent for the flag-off leg; PORT 18779 birth daemon; 18778/18777 issuer/prior daemons). Sandbox posture: local-only, no network egress, no live contact.
- Child processes: all test daemons reaped by the suite's afterAll; post-run check confirms ports 18777/18778/18779 FREE.

## 7. Failures

- Change-caused failures: NONE.
- Pre-existing failures: NONE observed. (One pre-existing skip, not a failure — win32 mode-bit skip in wp06-vault-custody.test.ts, present at baseline d7101a5.)
- Flakiness: NONE observed (each targeted filter ran once; full suite ran once; no retries).

## 8. Conditions (none gates a criterion; all informational for reruns and downstream)

1. Dispatch-brief filter strings `dry-run-writes-nothing`, `never-returns-nsec`, `rate 429` are hyphenated labels that match ZERO tests verbatim (vitest `-t` substring matching; actual test names use spaces: `dry-run writes nothing`, `never returns nsec`, describe `birth rate limit 429 (HTTP)`). Recorded honestly: those three verbatim runs exited 0 with the whole file skipped (30 skipped). The underlying criteria ARE proven by the exact-name filters (each 1 passed / 29 skipped, exit 0). Future reruns must use the exact names; this is a brief-naming caveat, not an artifact defect.
2. Per-mother rate limiting and replay dedupe are in-memory, single-instance (documented bound, same as WP-BUILD-03 counters); cross-process semantics are a future authorization (plan §20).
3. Trust-proxy posture (C9) for URL reconstruction (`req.protocol`/`host`/`path`) is verified only at WP-BUILD-07; tests sign the path-only URL per contract (plan §20).
4. `tier?: string` remains in `BirthRequest` (pre-existing optional field from the original stub type; unused by the handler; documented in the resume report §7 — no behavior depends on it).
5. `.bak-*` untracked snapshots remain per Standard D (push-verified prune is the Repository Steward's close-out gate); tracked tree is clean.

## 9. Requires Verification

- NIP-98 end-to-end acceptance behind a real proxy/trust-proxy config (C9) — WP-BUILD-07.
- Live-path `birthAgentLive` sequence (real enroll, real delegation, real mirror) — requires AUTH-LIVE-ENROLL and WP-BUILD-05 authorization.
- Cross-process replay/rate-limit persistence design — future authorization.
- Security Agent per-package review of this surface (plan §11) — required before merge consideration; this verdict is evidence for that review, not a substitute for it.

## 10. Release recommendation and next handoff

- Recommendation: PASS with complete evidence on the identified artifact f196bb8. QA evidence supports a release decision; it grants no deployment authority. Routing per plan §11: security triggers are present (new authenticated birth auth path, NIP-98 verification, rate limiting, replay dedupe, vault nsec custody) → next handoff is **Security Review** with this evidence package. QA state transition: `Ready for Review` → `Security Review` (not `Ready for Release`), because the plan's per-package Security gate precedes merge consideration.
- Smoke-check suggestions for a future Release (NOT executed, QA never touches production): after founder flips `SATNAMD_ENABLE_BIRTH=true` in a controlled environment only, verify (1) boot log shows `birth mounts ENABLED`; (2) an authenticated dry request with a fresh valid NIP-98 token returns 200 `dryRun:true` with `agentNsecRef` path and no nsec material; (3) an unauthenticated/absent-token request returns 401; (4) flag-off environments return 404 on `/bot-mother/birth`.
- Founder approval required: No for this local QA verdict; Yes for any flag flip (`SATNAMD_ENABLE_BIRTH=true`) and any deploy (F-SEC-04 remains the standing deploy blocker).

## 11. Commit evidence / mutation report

- Commit evidence: no commit (QA does not commit). No edits to `C:\Users\ov1kn\satnamd`; no git add/commit/push; no installs; no live contact.
- Mutation report: the only writes are this verdict file, the checkpoint file, and session evidence files under `C:\Users\ov1kn\AppData\Local\Temp\opencode\` (wp-build04-qa-full-suite-2026-09-28.txt, wp-build04-qa-targeted-file-2026-09-28.txt, wp-build04-qa-filter-1..12.txt).
- Deletion disposition: N/A (nothing deleted).
- Preserve artifact: N/A (nothing removed; boundary commit f196bb8 and baseline d7101a5 preserved by the commit chain).

## 12. Findability footer

File existence: this verdict exists at `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-build04-qa-verdict.md` (confirmed by successful write). Checkpoint exists at `...\checkpoint-wp-build04-qa-2026-09-28.md` (written FIRST, before any verification command; session id `wp-build04-qa-2026-09-28`, plan id `28-plan-n424-mfa-lnbits-removal`). Grep round-trip: search for marker `WP-BUILD-04-QA-VERDICT-2026-09-28` in the plan folder returned a match in this file (marker line plus this footer line — one grep round-trip completed and recorded here).

(End of file.)
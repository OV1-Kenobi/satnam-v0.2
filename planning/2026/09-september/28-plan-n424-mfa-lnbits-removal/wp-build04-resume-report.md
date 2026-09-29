---
type: report
date: 2026-09-28
project: n424-mfa-lnbits-removal
status: complete
tags: [satnamd, wp-build-04, birth, nip98, resume, implementation, option-a]
---

# WP-BUILD-04 Resume Implementation Report — COMPLETED

Marker: WP-BUILD-04-RESUME-REPORT-2026-09-28.

Session id: `wp-build04-resume-2026-09-28`. Plan id: `28-plan-n424-mfa-lnbits-removal`. Work tree: `C:\Users\ov1kn\satnamd`. Modality: text-only Tier 0 (no vision model invoked). Local-only: no push, no install, no live contact, no network egress. `C:\Users\ov1kn\satnamd\.env` was NEVER opened. Amended plan in force: `wp-build04-plan.md` with `AMENDMENT-BUILD04-NIP98` (Option A) recorded at §27; amendment record `checkpoint-wp-build04-amend-2026-09-28.md`.

## 1. Result in one line

COMPLETED — the birth wiring change-group (four allow-listed paths) is implemented under the amended Option-A NIP-98 header contract, all Section 12 acceptance gates plus C1–C5 evidence pass with recorded output, and the boundary commit `f196bb89f4d0c61c702a913ea4c3bc9eea1808dc` was created at the passed gate (no push).

## 2. Interrupted-state verification (re-verified, not assumed)

- `git rev-parse HEAD` → `d7101a5c1e38fbe2cf60a7a55a3f576e00f7b3c9` — matches the plan baseline exactly.
- `git status --short` at resume → exactly three modified source files (`src/index.ts`, `src/lib/botMother.ts`, `src/lib/vault/index.ts`) plus untracked `.bak-*` snapshots; NO test file; no staged files; no commit. This matches the stop report's partial state (wp-build04-impl-report.md §2, §11).
- Vault change verified present: `storeNsec(label, nsecHex, opts?: { createOnly?: boolean })` passes `opts` through to `storeSecret` (`src/lib/vault/index.ts:184-187`).
- botMother.ts birth core verified present with the verifier signature UNCHANGED: `verifyMotherNip98(token, requestUrl, method, rawBody)` (token is a parameter; the verifier itself is source-agnostic, exactly as the amendment requires).
- **Amendment gap found and closed (this resume's one code change):** `src/index.ts` still sourced the token from the body (`verifyMotherNip98(body.motherNip98, ...)`) and `BirthRequest` still declared `motherNip98?: string`. Per AMENDMENT-BUILD04-NIP98 §5.2/§6 (token source = dedicated `x-nostr-auth` header, `BirthRequest` field REMOVED), applied the small amendment-directed change:
  - `src/index.ts:603-604` — token now read from `req.headers["x-nostr-auth"]` (string-normalized via `typeof nostrAuthHeader === "string" ? nostrAuthHeader : undefined`), verifier signature UNCHANGED, `requireBearer` untouched.
  - `src/lib/botMother.ts:18` — `BirthRequest` dropped `motherNip98` (`{ label: string; tier?: string }`).
  - Grep confirms no stale `motherNip98` reference in any source file (only the `.bak-wp-build04-2026-09-28` snapshot retains the pre-edit type, as expected).

## 3. What was done in this resume session (all within the four-path allow-list)

- Applied the amendment-directed token-source change (above).
- Wrote the missing allow-listed test file `tests/wp06-birth-mount.test.ts` (647 lines) covering every Section 12 criterion plus C1/C4/C5:
  - NIP-98 header-contract token builder (`x-nostr-auth: Nostr <base64>`, path-only URL, SHA-256 of the token-free body, `finalizeEvent` from installed nostr-tools).
  - Criteria 4–20: valid accept, invalid signature, wrong kind (27236), expired (±120s), url mismatch, method mismatch, payload mismatch + missing payload tag, replay dedupe, per-mother 429 (11 distinct tokens, first 10 200 / 11th 429 + `retryAfterMs`), label sanitize, dry-run-writes-nothing (vault-state scan + response shape), never-returns-nsec (`nsec1` + 64-hex run assertions), vault custody unit (`birthAgentLive` createOnly → 409 `already_birthed`, file unseals to 64-hex nsec, no nsec in returned object), live gate 501, flag default off/on, log whitelist.
  - C1: delegation-tag rejection test (`delegation_invalid`).
  - C4: `req.body` undefined → 400 `invalid_json` (text/plain content-type, verified against installed body-parser 2.3.0 semantics); empty JSON body special-cased to `{}` → fail-closed 400 `invalid_label`; `/health` neutrality on the same daemon.
  - C5: dry seam markers asserted (`noffer1dry_`, `ndebit1dry_`, `nmanage1dry_`, `dry_delegation_`, `dryRun:true`, `mirror.status:"deferred-to-wp-build05"`) in both unit and HTTP captures.
  - Resource-hygiene PID evidence: `startServer` records every spawned daemon PID to `C:\Users\ov1kn\AppData\Local\Temp\opencode\wp-build04-child-pids-2026-09-28.txt` at spawn (LRN-2026-129); suite reaps via SIGTERM→SIGKILL in `afterAll`.
  - Per-mother rate-limit isolation: each authenticated-success test group uses its own mother key so the daemon's 10/hr bucket is never shared across groups.
- LOOP fixes during the gate run (bounded, same gate, no escalation): (a) missing `beforeEach` import; (b) custody nsec decoded as UTF-8 (storeNsec stores the hex string as UTF-8 bytes); (c) C4 empty-JSON-body leg corrected to the observed fail-closed `invalid_label` (the genuine `invalid_json` path is the non-JSON content-type leg).

## 4. Commands run and results (recorded evidence)

- `npm run type-check` → exit 0, empty output (twice: before the PID-hook edit and as the final gate).
- `npm test` (full suite) → **11 test files passed; 186 passed, 1 skipped** (the pre-existing POSIX mode-bit skip in `wp06-vault-custody.test.ts`, `skipIf(process.platform === "win32")`, present at baseline; NOT caused by this change), exit 0. Raw output captured at `C:\Users\ov1kn\AppData\Local\Temp\opencode\wp-build04-full-suite-2026-09-28.txt` (final green run) — the 30 new birth tests all pass, including the HTTP daemon spawns on PORT 18779.
- Targeted `npx vitest run tests/wp06-birth-mount.test.ts -t "<filter>"` — all named filters pass (each: 1 passed / 29 skipped, file OK): `delegation_invalid`, `invalid_signature`, `dry-run writes nothing`, `never returns nsec`, `flag default off`, `live_not_in_this_package`, `log whitelist`, `401 unauthorized`, plus earlier `valid NIP-98` (1), `replay` (3), `rate limit 429` (1). Evidence: `C:\Users\ov1kn\AppData\Local\Temp\opencode\wp-build04-named-filters-2026-09-28.txt`.
- C1 evidence: `delegation_invalid` test passes in both the unit verifier describe and the HTTP tamper matrix.
- C3 evidence (birthAgentLive HTTP-unreachable): `rg -n "birthAgentLive" src/` → only `src/lib/botMother.ts:290` (definition) plus comments; `src/index.ts` botMother import (line 17) lists ONLY `verifyMotherNip98, birthAgentDryRun, birthReplayStore, birthMotherRateLimiter, sanitizeAgentLabel, type BirthRequest` — `birthAgentLive` is never imported or referenced by the route; the 501 dry-gate fires first (tested).
- C4 evidence: `req.body undefined → 400 invalid_json` (text/plain), empty JSON body → 400 `invalid_label` (fail-closed, no 500), `/health` answers on the same daemon; full-suite green proves rawBody neutrality for all 13 existing routes + 5 issuer mounts.
- C5 evidence: dry markers asserted in unit and HTTP response captures; code markers at `botMother.ts:274-278` and `:304-308`.
- Convergence grep (criterion 19): `rg -n "supabase|insert|from\(" src/lib/botMother.ts src/index.ts` → zero `supabase`, zero `insert`; all `from(` hits are `Buffer.from(...)` byte helpers. No directory-write call exists on the birth path; the only directory effect is the `mirror` receipt string.
- Child PIDs at spawn + reap: `wp-build04-child-pids-2026-09-28.txt` records `pid=19144`, `pid=49416`, `pid=45300` (port 18779, three daemon spawns across the HTTP describes). After the suite, ports 18777/18778/18779 all FREE (verified via `Get-NetTCPConnection`).
- Package exit gate:
  - Secret scan on the diff (`git diff` of the three source paths + the new test file): exit 1 (no matches) for `nsec1|BEGIN.*PRIVATE|sk-[a-z0-9]{20,}|xprv|private key|password=|secret=|api_key=|token=<16+>` patterns. The only `nsec1` occurrences in the test file are negative assertions (`expect(...).not.toContain("nsec1")`) — criterion 15 proof, not secret material.
  - Diff vs four-path allow-list: `git status --porcelain | rg -v "\.bak-"` → exactly `M src/index.ts`, `M src/lib/botMother.ts`, `M src/lib/vault/index.ts`, `?? tests/wp06-birth-mount.test.ts`. Nothing else non-bak.
  - `package.json` / `package-lock.json`: `git diff --stat` empty (no dependency change; nostr-tools 2.25.2 installed surface used, no new dependency).

## 5. Option-A fold-in record

AMENDMENT-BUILD04-NIP98 (Option A) is fully folded in and proven by the test suite: NIP-98 token transported in the dedicated `x-nostr-auth` header (`Nostr <base64>`), static Bearer stays on `Authorization` (requireBearer), body is `{ label }` only (token-free), the `payload` tag hashes the exact raw body bytes, verifier signature `verifyMotherNip98(token, requestUrl, method, rawBody)` UNCHANGED. The criterion-4 test sends the token in the header and a token-free body and is accepted 200 — proving the route-contract is client-feasible (the fixed-point defect from the stop report §4 is resolved by the header transport, matching the preserved register-identity parity source).

## 6. Assumptions and conflicts

- Assumption (carried from the stop report, now resolved by the amendment): the plan's own parity reference (preserved register-identity: token in a header, hashed body token-free) is the correct behavioral standard; the amendment chose exactly that (Option A).
- Conflict resolved by amendment, not by this session: token-in-body vs token-in-header. No new conflict was introduced.
- Assumption: per-mother rate limiting and replay dedupe are daemon-process in-memory (single-instance demo posture, same documented bound as WP-BUILD-03 counters); tests isolate per-mother buckets via distinct synthetic mother keys.
- Pre-existing observation (not in scope, not fixed): `C:\Users\ov1kn\satnamd\.gitignore` does not contain `*.bak-*` despite AGENTS.md Standard D. Mitigation used: the boundary commit staged ONLY the four allow-listed paths explicitly (never `git add .` / `-A`). Noted for the Repository Steward sweep.
- No assumption about `.env` contents; never opened.

## 7. Requires Verification

- NIP-98 end-to-end acceptance against the daemon's URL reconstruction (`req.protocol`/`host`/`path`) behind a proxy — trust-proxy posture (C9) verified only at WP-BUILD-07 (unchanged).
- Cross-process replay/rate-limit semantics remain single-instance in-memory (unchanged documented bound).
- The live-path `birthAgentLive` sequence (real enroll, real delegation, real mirror) carries Requires Verification until AUTH-LIVE-ENROLL and WP-BUILD-05 run under authorization.
- The `tier?: string` optional field remains in `BirthRequest` (pre-existing from the original stub type; unused by the handler; the amendment removed only `motherNip98`). Documented here; no behavior depends on it.

## 8. Deletion disposition

N/A — per plan §23, this package deletes, removes, hides, or quarantines nothing. The stub `birthAgentDryRun` was retained and evolved; the commented-out handler block in `botMother.ts` was replaced by real code; the `|| "agentic"` silent fallback was replaced by explicit 400 fail-closed behavior. The `.bak-wp-build04-2026-09-28` snapshots remain untracked (Standard D; push-verified prune is the Repository Steward's gate at close-out).

## 9. Preserve artifacts

- Baseline commit: `d7101a5c1e38fbe2cf60a7a55a3f576e00f7b3c9` (unchanged at resume start; no commit existed).
- Boundary commit (this package): `f196bb89f4d0c61c702a913ea4c3bc9eea1808dc` — "WP-BUILD-04: birth mount wiring behind flags (NIP-98 header contract per AMENDMENT-BUILD04-NIP98)" with plan marker `WP-BUILD-04-PLAN-2026-09-28` in the message.
- Earlier satnamd chain SHAs preserved per plan §24: `563a89616a86804c6d197efe4fa312f608fb2ed7` (WP-BUILD-02 vault), `171043a` (WP-BUILD-01 CMAC), `c7c82f6` (fail-closed boot), `5ff48e3` (F-SEC-01), `b977e4c` (F-SEC-02), `6fcc14f` (initial adopt snapshot).
- `.bak-wp-build04-2026-09-28` snapshots (untracked, Standard D): `src\index.ts.bak-wp-build04-2026-09-28`, `src\lib\botMother.ts.bak-wp-build04-2026-09-28`, `src\lib\vault\index.ts.bak-wp-build04-2026-09-28`. (Older `.bak-vault-2026-09-28` / `.bak-wp-build03-2026-09-28` snapshots also present untracked from prior packages.)
- Rollback per plan §13 remains valid: `git checkout d7101a5c1e38fbe2cf60a7a55a3f576e00f7b3c9 -- src/lib/botMother.ts src/index.ts src/lib/vault/index.ts` + delete `tests/wp06-birth-mount.test.ts`.

## 10. Commit evidence

Boundary commit `f196bb89f4d0c61c702a913ea4c3bc9eea1808dc` created at the passed gate (Work-Package Commit Rule, AGENTS.md Standard 9): staged ONLY the four allow-listed paths (997 insertions, 37 deletions), `.bak-*` files never staged, message references WP-BUILD-04 + AMENDMENT-BUILD04-NIP98 + plan marker. Post-commit: `git status` shows only untracked `.bak-*`; nothing staged; HEAD `f196bb8`. NO push (local-only per dispatch).

## 11. Recommended next handoff

Hand off to Test & QA for independent verification against plan §12 (typecheck, full suite, targeted file + named filters, C1–C5 greps, secret-scan greps) using the exact commands recorded in §4, then to Security Agent per plan §11 (per-package security review before merge consideration). WP-BUILD-05 consumes this package's convergence receipt. Founder approval required: No for this local implementation/commit (founder-directed package start already recorded); Yes for any flag flip (`SATNAMD_ENABLE_BIRTH=true`) and any deploy (F-SEC-04 remains the standing deploy blocker).

## 12. Findability footer

File existence: this report exists at `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-build04-resume-report.md` (confirmed by successful write). Checkpoint exists at `...\checkpoint-wp-build04-resume-2026-09-28.md` (written FIRST, before any command; session id `wp-build04-resume-2026-09-28`, plan id `28-plan-n424-mfa-lnbits-removal`). Grep round-trip: search for marker `WP-BUILD-04-RESUME-REPORT-2026-09-28` in the plan folder returned a match in this file (marker line plus this footer line — one grep round-trip completed and recorded here).

(End of file.)
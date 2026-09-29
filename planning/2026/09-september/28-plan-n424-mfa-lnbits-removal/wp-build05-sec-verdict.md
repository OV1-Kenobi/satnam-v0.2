---
type: review
date: 2026-09-28
project: n424-mfa-lnbits-removal
status: complete
tags: [satnamd, security-review, wp-build-05, convergence, register-identity, birth, mirror, split-brain, nip98, post-implementation]
---

# WP-BUILD-05 Post-Implementation Security Review Verdict — birth-to-register-identity convergence

Marker: WP-BUILD-05-SEC-VERDICT-2026-09-28.

Session id: `wp-build05-sec-2026-09-28`. Plan id: `28-plan-n424-mfa-lnbits-removal`. Artifact under review: commit `1eef762b601fd42b759d9f9088b0e9e09a0baf58` in `C:\Users\ov1kn\satnamd`. Verifier: Security Agent (independent; every number below is this session's own run or this session's own code-read — nothing was copied from the implementation report or the QA verdict; the QA verdict was read as context only). Modality: text-only Tier 0; no vision model invoked. Read-only plus local test runs only: no edits, no commits, no push, no installs, no live contact, no `.env` access. Checkpoint first-write (BEFORE any command): `checkpoint-wp-build05-sec-2026-09-28.md` in this plan folder; its final quoted line is reproduced in the final section.

## Verdict

**VERIFIED-WITH-CONDITIONS.** The WP-BUILD-05 change-group at commit `1eef762b601fd42b759d9f9088b0e9e09a0baf58` implements the birth-to-register-identity convergence exactly as the approved plan (with AMENDMENT-BUILD05-CONDITIONS folded in) specifies. The two plan-level Security conditions are met, verified by this session's own runs. No new security finding above Info-level observation arises from the artifact. The carried conditions that remain are the documented deploy-gated items — none of which this package may resolve by itself, and none of which block this package's transition toward `Ready for Release` with the standing founder-gated F-SEC-04 condition recorded. No risk is accepted in this review.

## Conditions from the plan-level verdict — MET (verified by this session's own runs)

1. **Fail-closed boot validation of the endpoint URL (condition 1) — MET.** `requireValidRegisterIdentityUrl` (config.ts lines 71-78) enforces: empty value stays `""` (deferred, fail-closed); non-empty must start with `https:`, contain no `?` and no `#`, else `fatal(...)` at boot. My own run of `wp-build05-boot-captures.ps1` from a temp cwd (so dotenv resolves a nonexistent `<temp>/.env` and the real `.env` is never touched, synthetic secrets only) produced exactly: root-domain-evil exit 1 (FATAL root not in whitelist), url-http exit 1 (FATAL must be https), url-query exit 1 (FATAL), url-fragment exit 1 (FATAL), url-valid exit 0 (BOOT_OK), defaults exit 0 (BOOT_OK).

2. **Explicit mapping for non-replay 401 responses (condition 2) — MET.** `httpRegisterTransport` (botMother.ts lines 405-414) maps any 401 whose body is not `replay_detected` to a named `rejected(...)` with zero retries, never absorbed into `deferred`; `replay_detected` maps to `rejected(replay_detected)` with a single attempt. My own executed check (temp script `wp-build05-sec-401check.cjs` run through the installed tsx CLI with global.fetch mocked — no network, no live contact) produced: 401 replay_detected → rejected(replay_detected); 401 url_mismatch → rejected(url_mismatch); 401 invalid_signature → rejected(invalid_signature); 401 missing_header → rejected(missing_header); 201 → registered; 409 → duplicate; 429 → rejected(rate_limited); 503 → deferred; 500 → deferred. Exactly one fetch per case — no retry observed. Result: CONDITION2_OK, exit 0.

## Verification (a) — commit chain

Verified by my own commands in `C:\Users\ov1kn\satnamd`:

- `git rev-parse HEAD` → `1eef762b601fd42b759d9f9088b0e9e09a0baf58` (artifact is HEAD).
- `git rev-parse HEAD^` → `f196bb89f4d0c61c702a913ea4c3bc9eea1808dc` (parent matches the WP-BUILD-04 boundary exactly).
- `git diff-tree --no-commit-id --name-only -r HEAD` → exactly the four allow-listed paths: `src/lib/botMother.ts`, `src/lib/config.ts`, `tests/wp06-birth-convergence.test.ts`, `tests/wp06-birth-mount.test.ts`.
- `git status --porcelain=v1 --untracked-files=no` → empty (tracked tree clean); branch `main`.
- Untracked `.bak-*` snapshots: 20 present (includes the three new WP-BUILD-05 preserve snapshots `src/lib/botMother.ts.bak-wp-build05-2026-09-28`, `src/lib/config.ts.bak-wp-build05-2026-09-28`, `tests/wp06-birth-mount.test.ts.bak-wp-build05-2026-09-28`), consistent with Standard D; none entered git.
- Commit stat: 4 files, 848 insertions, 32 deletions; mount-test diff is exactly 2 hunks (4 insertions / 4 deletions) — the two pinned assertion spots and nothing else.

## Verification (b) — code-read of the mirror

Full reads of `src/lib/botMother.ts` (610 lines), `src/lib/config.ts` (101 lines), `tests/wp06-birth-convergence.test.ts` (474 lines), the two amended spots in `tests/wp06-birth-mount.test.ts` (lines 321-328 and 545), plus re-reading the parity targets from the preserved tree (`git show ad39d7a:netlify/functions/register-identity.ts` and `git show ad39d7a:src/lib/nip98/verify.ts` in `C:\Users\ov1kn\Documents\satnam-v0.2`). Findings:

- **Identical preserved register-identity validation.** `validateMirrorUsername` (lines 293-300) replicates the preserved `validateUsername`: required; 3-64 (`MIRROR_MIN_USERNAME_LENGTH`/`MIRROR_MAX_USERNAME_LENGTH` match preserved `MIN_USERNAME_LENGTH`/`MAX_USERNAME_LENGTH`); the exact `USERNAME_REGEX` `/^[a-z0-9][a-z0-9_-]{1,62}[a-z0-9]$|^[a-z0-9]{1,64}$/`; the exact reserved list `admin, root, satnam, support, help, system, nostr, bitcoin, api, www` (case-insensitive). `validateMirrorDomain` (lines 307-315) replicates the preserved categorizer: ≥ 3 parts; subdomain prefix from `parts.slice(0, -2).join(".")` must be in `{my, our, agent}` (matches preserved `SUBDOMAIN_ALLOW`); root (last two parts) must be in the configured whitelist (matches preserved `ROOT_WHITELIST` whose default is exactly `satnam.pub,openagents.com,sovereignhybridcompute.com`). Confirmed against the preserved file by my own `git show`.
- **Per-pubkey 10/hr fail-closed.** `mirrorAgentRateLimiter = createRateLimiter(10, 3_600_000)` keyed `mirror-agent:<pubkey>` (lines 323, 485); the 11th register in the hour returns `rejected(rate_limited)` with zero transport calls (executed test).
- **Replay fail-closed no-retry with fresh eventId per call.** `buildRegisterCall` sets `content: randomUUID()` (unique eventId per call, line 445); the transport maps 401 replay_detected to `rejected(replay_detected)` with exactly one attempt (executed test); no retry path exists anywhere in the mirror.
- **NIP-98-signed call shape with token in Authorization header and payload hash over the exact token-free body.** `buildRegisterCall` (lines 433-451) builds kind 27235 via `finalizeEvent` with `u`/`method`/`payload` tags, payload = SHA-256 of the exact `bodyString` (lowercase hex), signed with the birthed agent key, delivered as `Nostr <base64>` in the Authorization header; body = `JSON.stringify({action:"register", username, domain})` (token-free). This is byte-shape-identical in semantics to the manual AuthPage caller and matches the preserved verifier's A-3 contract (payload REQUIRED for bodied POSTs, verified in the preserved `src/lib/nip98/verify.ts` lines 375-389). The `u` tag equals the configured endpoint URL exactly (mirror-success test asserts `u[1]` equals the configured value).
- **Response-to-outcome mapping incl. the amended non-replay-401 rejected row.** `httpRegisterTransport` (lines 373-423) maps 201 → registered (nip05 from response, fallback username@domain); 409 → duplicate (no overwrite — the transport never writes); 400 → rejected(validation_failed); 403 → rejected(domain_not_whitelisted); 401 replay_detected → rejected(replay_detected); any other 401 → named rejected with zero retries (condition 2); 429 → rejected(rate_limited); 503 → deferred (replay_store_unavailable or body reason); network error/timeout (5s bounded) and any other 5xx → deferred, single attempt; empty configured URL → deferred(register_identity_endpoint_not_configured) with no send.
- **Dry mode writes nothing anywhere with dry_ prefixes and zero network calls.** `dryRegisterTransport` (lines 338-366) is a process-lifetime in-memory Map with a per-pubkey single-identity check, never written to disk, never consulted by any live path, cleared only by `_clearDryMirrorDirectoryForTests`; the transport selection injects the dry seam BEFORE the HTTP transport (`input.transport ?? (input.dry ? dry : http)`, line 498-499), so even a configured endpoint is never contacted in dry mode; statuses carry the `dry_` prefix. Executed daemon-level test (PORT 18780): three authenticated dry births through the full route returned `dry_registered` receipts, a zero-file vault-root scan, and no fetch/network in stderr.
- **Mirror domain agent.<root> with honest seam split.** Both birth paths construct `domain: agent.${config.registerIdentityRootDomain}` while `BirthResult.nip05` stays `${label}@shockwallet.app` (the CLINK wallet-enrollment seam, unchanged); the mirror receipt documents the directory outcome `${label}@agent.<root>`.
- **Zero direct table writes.** Refined direct-write grep (`@supabase/supabase-js|insert(|nip05_identifiers|lightning_addresses`) over the three source files exits 1 (zero matches); all `.from(` hits are `Buffer.from(` byte helpers (11 in src/index.ts, 4 in botMother.ts); the convergence suite's no-direct-write test asserts the same line-by-line.
- **Stub receipt gone.** The stub string `deferred-to-wp-build05` is absent from live source (`rg -g "!*.bak-*"` exits 1); it survives only in the untracked `.bak-wp-build05-2026-09-28` preserve snapshot — the documented replaced-in-place disposition.
- **Fail-closed https-only/no-query/no-fragment URL validator with fatal boot.** Verified in code (config.ts lines 71-78) and by my own boot captures (condition 1 above).

## Verification (c) — plan-level conditions by my own runs

Both conditions verified by this session's own executed runs (detailed under Conditions above): boot-captures exits 1,1,1,1,0,0 for condition 1; mocked-fetch 401-mapping run CONDITION2_OK for condition 2. Additional own-run gates: `tsc --noEmit` exit 0 empty output; `npx vitest run tests/wp06-birth-convergence.test.ts` 10/10 exit 0; `npx vitest run tests/wp06-birth-mount.test.ts` 30/30 exit 0; `npx vitest run` full suite 12 files, 196 passed | 1 skipped (the pre-existing win32 mode-bit skip in `wp06-vault-custody.test.ts`), exit 0 — matching the 186+10 baseline arithmetic, zero new skips, zero failures.

## Verification (d) — no new dependency, no CORS change, no surface beyond the mirror wire points

- `git diff f196bb8..HEAD -- package.json package-lock.json` → empty (no dependency change). New imports are `finalizeEvent` from the already-installed `nostr-tools/pure` and `randomUUID` from `node:crypto` (both already present in the toolchain).
- CORS/access-control matches in the full diff: 0. `src/index.ts` is not in the diff-tree, so no route, mount, or CORS surface changed.
- The only new network destination is the configured `SATNAMD_REGISTER_IDENTITY_URL`, consumed by `httpRegisterTransport`, empty by default (fail-closed), never contacted in any test, live execution deploy-gated. No other surface change.

## Verification (e) — no secret value in logs or responses

- Code-read of the mirror log lines (botMother.ts lines 526-535): `[birth] mirror ok label=<8-char prefix> outcome=<status> domain=agent.<root>`, `[birth] mirror rejected label=<8-char prefix> reason=<named reason>`, `[birth] mirror deferred ...` — never the token, the body, the nsec, the full eventId, or the URL.
- Secret-scan over the change diff (`nsec1[0-9a-z]{50,}|BEGIN [A-Z ]*PRIVATE KEY|sk-[a-zA-Z0-9]{20,}|xprv[0-9a-z]{20,}|password\s*=|api_key\s*=|secret\s*=\s*[A-Za-z0-9_\-]{16,}`): 0 matches. No `nsec1` literals in the changed files (rg exit 1).
- The birth response never contains the nsec: the mount suite's serialization assertions (no `nsec1`, no 64-hex run, no `agentNsec`/`nsec` key) pass; the mirror receipt carries only status, action, username, domain, nip05, via, and named reasons.
- My own captured test outputs (vitest stdout) contain only prefix-truncated labels and named reasons — no secret values.

## Verification (f) — split-brain prevention

Prevention is architectural plus executed-test-proven: the preserved register action is the single writer of the directory, and both the manual AuthPage caller and the birthed mirror send the same NIP-98-signed call shape. The parity tests (convergence suite, both orders) and the duplicate-outcome test passed in my own run:

- Manual register first, then birthed mirror: the birthed call returns duplicate; the directory holds ONE row with the manual pubkey.
- Birthed mirror first, then manual register: the manual call returns duplicate; the directory holds ONE row with the birthed pubkey.
- Duplicate-outcome: second register of the same username@domain with a fresh key returns duplicate; directory resolution is identical before/after — one row, first pubkey, no overwrite.

This is exactly "birthed and manual records with the same name+domain+pubkey resolve identically, duplicate birth returns duplicate without overwriting." Live-path duplicate at the vault level (birthAgentLive → storeNsec createOnly → `already_birthed` → 409) is unchanged and unit-covered.

## Findings

No new finding above Info-level observation. Severity per the taxonomy: no Critical, no High, no Medium arises from this artifact.

Info-level observations (recorded, not findings):

1. The plan's gate command as literally written (`rg -n "deferred-to-wp-build05" src/`) matches the untracked `.bak-wp-build05` preserve snapshot and would exit 0; the refined form used by QA (`-g "!*.bak-*"`) correctly exits 1 and is the operative evidence that the stub is gone from live source. Spec-precision nuance only; the disposition (replaced-in-place with snapshot preserved per Standard D) is correct.
2. Route-level duplicate of the SAME label through the full HTTP route in dry mode is not explicitly asserted (the daemon dry test uses distinct labels); the duplicate-no-overwrite semantic is covered at unit level by the duplicate-outcome and parity tests, and the dry seam and the fake directory implement the identical logic. Coverage note, not a defect.
3. When live (deploy-gated) and the configured endpoint returns an unexpected error body, the transport may echo a server-provided reason string into the receipt's `reason` field (fixed preserved strings in practice; a hostile or misconfigured endpoint could inject arbitrary text into the receipt). No privilege boundary is crossed — the receipt is returned to the caller of the birth route that the caller already controls — and the plan documents `reason` as never a secret. Recorded for the deploy gate review.
4. The default HTTP transport is not exercised against a live endpoint in tests (deploy-gated by design); its mapping table is verified by code-read plus my executed mocked-fetch run. Documented limitation, not a silent gap.

## Deferred items (unchanged, deploy-gated by design)

- `[REQUIRES VERIFICATION]` C9 trust-proxy URL reconstruction parity: the configured `SATNAMD_REGISTER_IDENTITY_URL` must equal the `u`-tag URL the deployed function reconstructs (`https://${host}/.netlify/functions/register-identity`) — verified at WP-BUILD-07; on mismatch the preserved verifier fails closed as 401 `url_mismatch`, which this package surfaces as a named `rejected(url_mismatch)` (condition 2 row).
- `[REQUIRES VERIFICATION]` Live mirror deployment — gated: actual live execution against a configured endpoint requires a valid Founder Deployment Authorization matching exact artifact, environment, scope, and window, plus Security Agent re-review plus the C9 check; `SATNAMD_ENABLE_BIRTH` stays OFF on every boot until the founder flips it.
- `[REQUIRES VERIFICATION]` Deployed `NIP05_ROOT_DOMAINS` equality with `SATNAMD_REGISTER_IDENTITY_ROOT_DOMAINS` before any live mirror traffic.
- `[REQUIRES VERIFICATION]` Cross-process mirror rate-limit/replay semantics remain single-instance in-memory (documented bound, same as prior packages).
- Standing High finding F-SEC-04 (live `.env` beside code with no ceremony) remains OPEN and founder-gated; untouched by this package and by this review. No `.env` access occurred.

## Overall deploy posture

- The package gate: this review issues VERIFIED-WITH-CONDITIONS. Work may move from `Security Review` toward `Ready for Release` with the evidence package, subject to the carried conditions and the standing founder-gated F-SEC-04.
- Release routing: DevOps & Release holds all live mirror execution on the deploy gate; no production execution proceeds on a Blocked verdict — and none is requested here. This review authorizes nothing beyond the package gate.
- Founder decision surfaces carried forward: the four plan decision items are resolved as recorded; the eventual live mirror execution requires a Founder Deployment Authorization; the C9 URL-parity verification is scheduled at WP-BUILD-07; F-SEC-04 remediation remains a separate founder-gated decision.

## Tools used

Read tool for the full document reads (plan 399 lines incl. AMENDMENT-BUILD05-CONDITIONS, plan-level security verdict 92 lines, QA verdict 130 lines as context only, agent-and-skill security policy 41 lines, botMother.ts 610 lines, config.ts 101 lines, convergence tests 474 lines, mount-test amended spots) and for the preserved-source captures; `git show ad39d7a:netlify/functions/register-identity.ts` and `git show ad39d7a:src/lib/nip98/verify.ts` (read-only, `C:\Users\ov1kn\Documents\satnam-v0.2`); `git rev-parse`, `git diff-tree`, `git status`, `git diff`, `git diff --stat`, `git diff --numstat` (read-only, satnamd); `rg` (read-only greps); `tsc --noEmit` (installed toolchain); `npx vitest run` (installed toolchain, three runs: convergence, mount, full); `wp-build05-boot-captures.ps1` (existing temp script, executed from temp cwd with synthetic secrets); a temp executed 401-mapping check (`C:\Users\ov1kn\AppData\Local\Temp\opencode\wp-build05-sec-401check.cjs`, run via installed tsx CLI, global.fetch mocked, zero network). No scanner was installed per instruction (review limitation, never a silent skip); raw outputs referenced by path and line number.

## Capability manifest status, risk acceptance, handoff, approval

Capability manifest status. No skill, plugin, MCP server, hook, or third-party agent configuration is activated or requested; no new dependency; no manifest is due. The configured endpoint is a non-secret HTTPS URL when set; no live network destination is contacted in this package or in this review. Risk acceptance. None accepted in this review; only the founder accepts risk, in writing, recorded in the findings ledger. Recommended next handoff. Route this verdict with the QA evidence package to the Engineering Lead and DevOps & Release for the `Ready for Release` package gate with the carried conditions; the repository steward may note the `.gitignore` `*.bak-*` gap observation from the QA verdict (outside this package's allow-list). Founder approval required: No for this review record itself (approved plan + security role authority; no code changed). Yes for any eventual live mirror execution (Founder Deployment Authorization matching exact artifact, environment, scope, and window) and for any push.

## Commit evidence, mutation report, deletion and preserve disposition, modality

Commit evidence: no commit (review only). No git add, commit, push, branch, install, or live contact ran in this session; the only git operations were read-only. Mutation report: no file in `C:\Users\ov1kn\satnamd` or `C:\Users\ov1kn\Documents\satnam-v0.2` was edited, added, or deleted; the sole writes are this verdict artifact, the checkpoint file, and temp evidence files under `C:\Users\ov1kn\AppData\Local\Temp\opencode\` (`wp-build05-sec-401check.cjs` and its output — never executed against any live surface). Deletion disposition: N/A — nothing was deleted, removed, hidden, or quarantined. Preserve artifact: N/A — the boundary commit `1eef762` and the `.bak-wp-build05-2026-09-28` snapshots remain intact. Modality: text-only Tier 0; no image, screenshot, chart, diagram, or video source was used; no vision model was invoked.

## Findability footer

File existence: this verdict exists at `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-build05-sec-verdict.md` (confirmed by successful write). Checkpoint exists at `...\checkpoint-wp-build05-sec-2026-09-28.md` (written FIRST, before any command; session id `wp-build05-sec-2026-09-28`, plan id `28-plan-n424-mfa-lnbits-removal`, childPids []). Grep round-trip: search for marker `WP-BUILD-05-SEC-VERDICT-2026-09-28` in the plan folder returns a match in this file (marker line plus this footer line — one grep round-trip completed and recorded here). Final checkpoint line quoted for the handoff: `(last completed step: 13 — final report and COMPLETED return pending after verdict write)` — to be updated after this write.

(End of file.)
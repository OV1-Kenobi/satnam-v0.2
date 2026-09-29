---
type: review
date: 2026-09-28
project: n424-mfa-lnbits-removal
status: complete
tags: [satnamd, wp-build-05, convergence, register-identity, birth, mirror, split-brain, nip98, qa-verdict]
---

# WP-BUILD-05 Test & QA Verdict — birth-to-register-identity convergence

Marker: WP-BUILD-05-QA-VERDICT-2026-09-28.

Session id: `wp-build05-qa-2026-09-28`. Plan id: `28-plan-n424-mfa-lnbits-removal`. Artifact under test: commit `1eef762b601fd42b759d9f9088b0e9e09a0baf58` in `C:\Users\ov1kn\satnamd`. Verifier: Test & QA Agent (independent; all numbers below are this session's own runs, never copied from the implementation report). Modality: text-only Tier 0; no vision model invoked. Read-only plus local test runs only: no edits, no commits, no push, no installs, no live contact; `C:\Users\ov1kn\satnamd\.env` was NEVER opened. Checkpoint first-write (BEFORE any command): `checkpoint-wp-build05-qa-2026-09-28.md` in this plan folder; final quoted line is reproduced in the final section.

## Verdict

**PASS.** Every acceptance criterion of the approved WP-BUILD-05 plan (with AMENDMENT-BUILD05-CONDITIONS folded in) is verified on the identified artifact by executed evidence. There are no Fail and no Unverifiable criteria. The deploy-gated conditions carried from the plan and the security review remain Requires Verification by design and do not gate this QA verdict; they are restated in the Conditions section. Because the package triggers Security review (plan section 16), the recommended routing is `Ready for Review` -> `Security Review` with this evidence package; this verdict is QA evidence for that review, not a release or deployment authorization.

## 1. Change plan reference and artifact identity verified

The plan under test is `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-build05-plan.md` (read in full, 399 lines, including the AMENDMENT-BUILD05-CONDITIONS footer), with the plan-level Security verdict conditions 1-2 folded in (recorded in `wp-build05-sec-plan-verdict.md`, read in full). The implementation report (`wp-build05-impl-report.md`, 214 lines) was read as context only and its numbers were never used as evidence.

Artifact identity verified by this session's own commands, run in `C:\Users\ov1kn\satnamd`:

- `git rev-parse HEAD` -> `1eef762b601fd42b759d9f9088b0e9e09a0baf58` (the artifact under test is HEAD).
- `git cat-file -t 1eef762b601fd42b759d9f9088b0e9e09a0baf58` -> `commit`.
- `git rev-parse 1eef762^` -> `f196bb89f4d0c61c702a913ea4c3bc9eea1808dc` (parent matches the WP-BUILD-04 boundary exactly).
- `git diff-tree --no-commit-id --name-only -r 1eef762` -> exactly the four allow-listed paths: `src/lib/botMother.ts`, `src/lib/config.ts`, `tests/wp06-birth-convergence.test.ts`, `tests/wp06-birth-mount.test.ts`.
- `git status --porcelain=v1 --untracked-files=no` -> empty (tracked tree clean); branch `main`.
- Commit stat: 4 files, 848 insertions, 32 deletions; message `feat(satnamd): birth-to-register-identity convergence mirror via preserved register-identity action (WP-BUILD-05) [28-plan-n424-mfa-lnbits-removal]` — matches the implementation report's claim.

## 2. Test plan executed (criterion-to-test mapping)

Each plan criterion (plan section 11) was mapped to an executed check, as follows.

- Artifact identity (a): git identity commands above.
- TypeScript gate (b): `./node_modules/.bin/tsc.cmd --noEmit` run by this session.
- Full suite (c): `npx vitest run` run by this session; six targeted filters run individually with raw exits.
- Code-read (d): full reads of `src/lib/botMother.ts` (610 lines), `src/lib/config.ts` (101 lines), `tests/wp06-birth-convergence.test.ts` (474 lines), the two amended spots in `tests/wp06-birth-mount.test.ts`, and `tests/setup-env.ts`; plus the exit-gate greps run by this session.
- No new dependency (e): `git diff f196bb8..HEAD -- package.json package-lock.json` run by this session.
- Secrets (f): secret-scan greps over the change diff and over this session's captured outputs.

## 3. Full test inventory run

All commands ran from `C:\Users\ov1kn\satnamd` at HEAD `1eef762`; raw outputs captured under `C:\Users\ov1kn\AppData\Local\Temp\opencode\wp-build05-qa-*.txt`.

- `./node_modules/.bin/tsc.cmd --noEmit` -> exit 0, output 0 bytes.
- `npx vitest run` -> exit 0; Test Files 12 passed (12); Tests 196 passed | 1 skipped (197); Duration 5.80s. The single skip is the pre-existing win32 mode-bit skip in `tests/wp06-vault-custody.test.ts` (file summary: 25 tests | 1 skipped), identical to the WP-BUILD-04 baseline's skip; zero new skips, zero failures.
- Targeted name filters against `tests/wp06-birth-convergence.test.ts` (each exit 0, 1 passed / 9 skipped):
  - `-t "mirror-success"` -> 1 passed
  - `-t "duplicate-outcome"` -> 1 passed
  - `-t "dry-writes-nothing"` -> 1 passed
  - `-t "rate-limit"` -> 1 passed
  - `-t "replay"` -> 1 passed
  - `-t "domain-scoping"` -> 1 passed
- File-level counts from the full run: `tests/wp06-birth-convergence.test.ts` 10/10 passed; `tests/wp06-birth-mount.test.ts` 30/30 passed (the plan's 30/30 regression expectation).
- Independent boot-capture rerun (my own execution of `wp-build05-boot-captures.ps1` from the temp cwd, so dotenv resolves a nonexistent `<temp>/.env` and the real `.env` is never touched): root-domain-evil exit 1 (FATAL root domain not in whitelist); url-http exit 1 (FATAL must be https); url-query exit 1 (FATAL); url-fragment exit 1 (FATAL); url-valid exit 0 (BOOT_OK); defaults exit 0 (BOOT_OK). Exactly the plan's expected 1,1,1,1,0,0.

## 4. Per-criterion verdicts

Every verdict below is based on this session's executed commands and full code reads; no criterion was accepted from the implementation report's numbers.

1. **Commit exists, parent f196bb8, exactly four allow-listed paths, clean tracked tree — PASS.** Evidence: identity commands in section 1.
2. **tsc --noEmit raw exit — PASS.** Exit 0, empty output.
3. **Full vitest suite — PASS.** 12 files, 196 passed / 1 pre-existing skip, exit 0.
4. **Targeted filters — PASS.** All six name filters, 1 passed each, exit 0.
5. **Mirror executes through preserved register-identity semantics with identical validation — PASS (code-read).** `validateMirrorUsername` enforces required, 3-64 length, the preserved regex `/^[a-z0-9][a-z0-9_-]{1,62}[a-z0-9]$|^[a-z0-9]{1,64}$/`, and the exact reserved list (`admin, root, satnam, support, help, system, nostr, bitcoin, api, www`); `validateMirrorDomain` requires >= 3 parts, subdomain in `{my,our,agent}`, root in the configured `registerIdentityRootDomains` whitelist; `mirrorAgentRateLimiter` is 10/hr keyed on the registering agent pubkey; replay is fail-closed with a fresh `randomUUID()` eventId per call and no retry.
6. **NIP-98-signed call shape (Authorization header token; payload hash over the exact token-free body) — PASS (code-read + executed mirror-success test).** `buildRegisterCall` builds kind 27235 with `u`/`method`/`payload` tags, payload = SHA-256 of the exact `bodyString`, signed with the birthed agent key, delivered as `Nostr <base64>` in the Authorization header; the mirror-success test asserts `u[1]` equals the configured URL, `method` POST, `payload[1]` equals the hash, signing pubkey equals the agent pubkey, and the body parses to `{action:"register", username, domain:"agent.satnam.pub"}` — the AMENDMENT-BUILD04-NIP98 parity property.
7. **Response-to-outcome mapping with the amended non-replay-401 rejected row — PASS (code-read).** `httpRegisterTransport` maps 201 -> registered; 409 -> duplicate (no overwrite); 400 -> rejected(validation_failed); 403 -> rejected(domain_not_whitelisted); 401 with `replay_detected` -> rejected(replay_detected) with a single attempt; any other 401 -> named `rejected(...)` with zero retries, never absorbed into deferred (Security condition 2); 429 -> rejected(rate_limited); 503 -> deferred; network/timeout/5xx -> deferred, single attempt; empty configured URL -> deferred(register_identity_endpoint_not_configured) with no send.
8. **Dry mode writes nothing anywhere, dry_-prefixed statuses, zero network calls — PASS (code-read + executed tests).** `dryRegisterTransport` is a process-lifetime in-memory Map only; the transport selection injects the dry seam BEFORE the HTTP transport (`input.dry ? dryRegisterTransport : httpRegisterTransport`), so a configured endpoint is never contacted in dry mode; statuses carry the `dry_` prefix; the daemon-level dry-writes-nothing test (PORT 18780) returned `dry_registered` receipts with a zero-file vault-root scan and no fetch/network stderr; the unchanged mount-suite `writes NOTHING` unit test (lines 336-342) still passes with the mirror wired in.
9. **Mirror domain agent.<root> with the honest seam split — PASS (code-read).** Both birth paths construct `domain: agent.${config.registerIdentityRootDomain}` while `BirthResult.nip05` stays `label@shockwallet.app` (the wallet-enrollment seam), and the mirror receipt documents the directory outcome `label@agent.<root>` — the split recorded in plan section 8.
10. **No direct table writes — PASS (grep).** The literal plan pattern over the three source files yields exactly 15 hits, all `Buffer.from(` byte helpers (11 in `src/index.ts`, 4 in `src/lib/botMother.ts`); the refined direct-write pattern (`@supabase/supabase-js|insert(|nip05_identifiers|lightning_addresses`) exits 1 with zero matches; the test-helper form in the convergence suite asserts the same constraints line-by-line.
11. **Stub receipt gone from live source — PASS (grep).** `rg "deferred-to-wp-build05" src/ -g "!*.bak-*"` exits 1 (zero matches). The string survives only in the untracked preserve snapshot `src/lib/botMother.ts.bak-wp-build05-2026-09-28` — the documented replaced-in-place disposition.
12. **Config additions: fail-closed https-only/no-query/no-fragment URL validator with fatal boot captures — PASS (code-read + executed boot captures).** `requireValidRegisterIdentityUrl` (empty -> ""; non-empty must start `https:`, contain no `?` and no `#`, else FATAL), `parseRootDomainList` (comma-split, trim, lowercase, rejects empty entries and `/:*`/whitespace), `requireWhitelistedRootDomain` (must be a whitelist member, else FATAL); my independent boot-capture rerun produced exits 1,1,1,1,0,0 with the expected FATAL messages.
13. **No new dependency — PASS (grep/diff).** `git diff f196bb8..HEAD -- package.json package-lock.json` is empty; the commit touches only the four allow-listed paths; new imports are `finalizeEvent` from the already-installed `nostr-tools/pure` and `randomUUID` from `node:crypto`, plus local-module imports consistent with the existing pattern.
14. **No .env content anywhere in outputs; secret scans clean — PASS.** The secret-scan pattern over the change diff exits 1 (zero); the same pattern over all eight of this session's captured output files is clean; no `.env` literal appears in any captured output; the real `.env` was never opened (boot captures ran from a temp cwd so dotenv resolves a nonexistent file; the vitest suite uses `tests/setup-env.ts` with synthetic `??=` values that dotenv cannot override).

## 5. Environment record

OS win32 (Windows), shell pwsh; repo `C:\Users\ov1kn\satnamd` at HEAD `1eef762b601fd42b759d9f9088b0e9e09a0baf58`, branch `main`. TypeScript compile via the repo's installed `node_modules\.bin\tsc.cmd`; vitest via `npx vitest run` using the repo's installed toolchain; no installs, no network-dependency fetch performed by this session. Test environment class: synthetic secrets only (`tests/setup-env.ts` and per-file env overrides), temp vault roots under the OS temp dir, no live endpoint contact. Sandbox posture: read-only on the repo plus local test runs; no writes outside the planning folder checkpoint/verdict artifacts and the temp evidence files.

## 6. Regression sweep results

Full suite green: 12 files, 196 passed / 1 pre-existing win32 skip, exit 0. The amended birth-mount suite (30/30) passes including its unchanged `writes NOTHING` unit test with the mirror wired in; the fail-closed boot suite, vault custody suite, gate suite, signer-proxy suite, and all other pre-existing files pass with zero change-caused regressions. Baseline-to-final arithmetic checks out: WP-BUILD-04 baseline 11 files / 186 passed / 1 skip; final 12 files / 196 passed / 1 skip; net +10 convergence tests, 0 new skips, 0 pre-existing failures observed.

## 7. Security-relevant test results

The package's security-relevant behavior is executed and clean: replay fail-closed (replay test: exactly one transport attempt, `rejected(replay_detected)`), per-pubkey rate limit (11th register within the hour -> `rejected(rate_limited)` with zero additional transport calls), domain-scoping rejection (non-whitelisted root and non-my/our/agent subdomain -> `rejected(domain_not_whitelisted)` with zero transport calls), username-validation parity (`ab`, `_under`, `admin` -> `rejected(invalid_username)` with zero transport calls), no-direct-write grep zero, fail-closed endpoint URL boot validation (four FATAL cases, two OK cases, independently re-run), and the non-replay-401 mapping that fails loudly as a named rejection rather than being absorbed into deferred (Security condition 2). Security-relevant observations are limited to coverage notes recorded in section 10; no security defect was observed. Severity assignment and the implementation-level Security verdict belong to the Security Agent.

## 8. Failures

None change-caused. The one skipped test (`wp06-vault-custody.test.ts`, win32 mode-bit skip) is pre-existing and matches the WP-BUILD-04 baseline exactly. The `FAIL` strings visible in the raw vitest output are application log lines from negative-path tests asserting fail-closed behavior (e.g., `[nfc] verify FAIL ...`, `[pin] verify FAIL ...`), not test failures; the suite summary confirms 196 passed / 1 skipped with exit 0.

## 9. Flakiness observed

None. Six targeted filter runs and the full suite all passed on first execution from this session; no test passed and failed without a code change, and no retry-until-green was used.

## 10. Coverage statement

Tested: artifact identity, tsc gate, full suite, six targeted filters, the ten convergence tests (call-shape capture, duplicate no-overwrite, parity in both orders, daemon-level dry-writes-nothing, rate-limit, replay, domain-scoping, username parity, no-direct-write grep), the amended mount suite, fail-closed boot validation (six cases, independently re-run), grep gates (no-direct-write, stub-gone, package diff, secret scans), port hygiene after the suite.

Explicitly not tested, and why: the live HTTP transport was never exercised against a real endpoint — that is prohibited by the plan (section 5.4) and deploy-gated; its response-mapping table (including the 401 replay/non-replay rows and 429/503 handling) is verified by code-read, not by an executed HTTP round trip. Cross-process rate-limit/replay persistence is a documented in-memory single-instance bound. Live mirror execution against a configured endpoint is deploy-gated and was not performed. These are design-bounded coverage limits, not silent gaps.

## 11. Known limitations and Requires Verification

Each of these is carried from the approved plan and security verdict; none blocks this QA verdict, and none can be resolved before deploy authorization.

- [REQUIRES VERIFICATION] The deployed register-identity function's `NIP05_ROOT_DOMAINS` must equal `SATNAMD_REGISTER_IDENTITY_ROOT_DOMAINS` before any live mirror traffic (deploy-gated).
- [REQUIRES VERIFICATION] C9 trust-proxy URL reconstruction parity: the configured `SATNAMD_REGISTER_IDENTITY_URL` must equal the `u`-tag URL the deployed function reconstructs; verified at WP-BUILD-07; on mismatch the preserved verifier fails closed as 401 `url_mismatch`, which this package maps to a named `rejected(url_mismatch)`.
- [REQUIRES VERIFICATION] Live-path mirror behavior against a real Supabase-backed function — deploy-gated, never run in this package.
- [REQUIRES VERIFICATION] Cross-process mirror rate-limit/replay semantics remain single-instance in-memory (documented bound).
- Standing High finding F-SEC-04 (live `.env` beside code with no ceremony) remains OPEN and founder-gated; untouched by this package and untouched by this QA run.

## 12. Release recommendation and smoke-check suggestions

Release recommendation: **Ready for Review -> Security Review** (this QA verdict is PASS with the evidence package attached; the package's plan-level routing requires Security Agent implementation re-review before release routing — QA does not move work toward release on its own). If and when a Founder Deployment Authorization is later granted for live mirror execution, the release-side smoke checks QA would recommend (to be executed by DevOps & Release, never by QA in production) are: boot the daemon once with `SATNAMD_REGISTER_IDENTITY_URL` unset and confirm the mirror reports `deferred(register_identity_endpoint_not_configured)` with zero outbound calls; then, only under authorization, one live dry-register-equivalent call against the configured endpoint and confirm the response maps to the expected outcome and the receipt reflects the actual register result; confirm the 401 `url_mismatch` rejection fires visibly if the C9 URL-reconstruction check fails; and confirm no secrets, tokens, or bodies appear in logs.

## 13. Recommended next handoff and founder approval requirement

Next handoff: Security Agent re-review of the implementation at `1eef762` (work state `Security Review`), then, if the Security verdict passes, `Ready for Release` with the evidence package to DevOps & Release, which holds all live mirror execution on the deploy gate. Repository Steward: note the new test module inventory (`tests/wp06-birth-convergence.test.ts`) and the observation that satnamd's `.gitignore` lacks `*.bak-*` (the boundary commit staged only the four allow-listed paths, so backups never entered git; adding the ignore rule is outside this package's allow-list).

Founder approval required: **No** for this QA verdict record and the verification run (approved plan + QA role authority; no code changed). **Yes** for any eventual live mirror execution (Founder Deployment Authorization matching exact artifact, environment, scope, and window) and for any push.

## Commit evidence, deletion and preserve disposition, modality

Commit evidence: no commit — QA does not commit; the verified boundary commit `1eef762b601fd42b759d9f9088b0e9e09a0baf58` was created by the Implementation Agent at the passed gate and is the artifact under review. Mutation report: no file in `C:\Users\ov1kn\satnamd` was edited, added, or deleted; the only writes are this verdict artifact, the checkpoint file, and temp evidence captures under `C:\Users\ov1kn\AppData\Local\Temp\opencode\`. Deletion disposition: N/A — nothing was deleted, removed, hidden, or quarantined. Preserve artifact: N/A — the boundary commit and the `.bak-wp-build05-2026-09-28` snapshots remain intact. Modality: text-only Tier 0; no image, screenshot, chart, diagram, or video source was used; no vision model was invoked.

## Findability footer

File existence: this verdict exists at `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-build05-qa-verdict.md` (confirmed by successful write). Checkpoint exists at `...\checkpoint-wp-build05-qa-2026-09-28.md` (written FIRST, before any command; session id `wp-build05-qa-2026-09-28`, plan id `28-plan-n424-mfa-lnbits-removal`, childPids []). Grep round-trip: search for marker `WP-BUILD-05-QA-VERDICT-2026-09-28` in the plan folder returns a match in this file (marker line plus this footer line — one grep round-trip completed and recorded here). Final checkpoint line quoted for the handoff: `(last completed step: 17 — evidence collection complete; verdict file pending)` updated to step 18 after this write.
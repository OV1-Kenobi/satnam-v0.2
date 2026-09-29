# WP-BUILD-01 Implementation Report — Real AES-CMAC replacing the SHA-256 stub in satnamd

- Session id: wp-build01-impl-2026-09-28
- Plan id: 28-plan-n424-mfa-lnbits-removal
- Change plan reference: C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-build01-plan.md (read in full, 364 lines; executed verbatim)
- Checkpoint: C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\checkpoint-wp-build01-impl-2026-09-28.md
- Branch/worktree: satnamd repo `main` (HEAD was c7c82f6 at start); no branch created, no push (founder-directed local-only)
- Result: COMPLETED — all acceptance criteria met; boundary commit created at the passed gate

Checkpoint last-completed-step line (quoted verbatim): "STEPS 6–7 COMPLETE — Boundary commit created at passed gate: 171043a827521cf0be7db23c3545d9b04405873b on main, message "feat(satnamd): real AES-CMAC via @noble/ciphers 2.1.1 replacing SHA-256 stub (WP-BUILD-01) [28-plan-n424-mfa-lnbits-removal]". 4 files changed, 66 insertions, 4 deletions. No push. Working tree clean. Self-review passed: committed diff limited to the four allow-list files; secret scan clean; nfcIssuer.ts matches plan target state (import at line 8, cmac body at 13-17, verifyScanStub + commented mounts unchanged). Deletion disposition: SHA-256 stub body deleted, signature kept. Preserve artifacts: baseline c7c82f6 + earlier boundary SHAs 5ff48e3, b977e4c, 6fcc14f stated."

## Objective

Replace the SHA-256 truncation labeled CMAC in `C:\Users\ov1kn\satnamd\src\lib\nfcIssuer.ts` (stub at lines 12–16) with real AES-CMAC from the already-installed, founder-pinned `@noble/ciphers` 2.1.1, keeping the stable `prfCmac(key: Uint8Array, msg: Uint8Array): Uint8Array` signature, and add an RFC 4493 vector test file proving conformance. No mount wiring in this change-group. Executed VERBATIM from the plan; no improvisation.

## Exact paths created/modified (the four-file allow-list)

1. `C:\Users\ov1kn\satnamd\package.json` — MODIFIED: one dependency line added, exactly `"@noble/ciphers": "2.1.1",` inserted before `"@noble/secp256k1": "^1.7.1",` (alphabetical position per plan Step 1). No other line changed.
2. `C:\Users\ov1kn\satnamd\package-lock.json` — MODIFIED: exactly one line added to the root `packages[""].dependencies` block (`"@noble/ciphers": "2.1.1",` as first entry). The `node_modules/@noble/ciphers` entry (line 504) is unchanged (still 2.1.1, same resolved URL and integrity); the nostr-tools 2.25.2 dependency reference (line 2495) is unchanged; no other lockfile diff (verified: `git diff --stat -- package-lock.json` = 1 insertion).
3. `C:\Users\ov1kn\satnamd\src\lib\nfcIssuer.ts` — MODIFIED: import line replaced per plan Edit 3a (`import { createHash, randomBytes } from "node:crypto";` → `import { randomBytes } from "node:crypto";` + `import { cmac } from "@noble/ciphers/aes.js";`); `prfCmac` stub body replaced per plan Edit 3b (the `createHash("sha256").update(key).update(msg).digest()` + `subarray(0, 16)` body and the "Stub CMAC — replace with..." comment removed; new body calls `cmac(key, msg)` with the plan's exact comment). Signature unchanged. `verifyScanStub` (lines 34–39 post-edit) and the commented Express mounts (lines 41–45) NOT modified.
4. `C:\Users\ov1kn\satnamd\tests\wp06-aes-cmac-vectors.test.ts` — CREATED (NEW) with exactly the plan's Section 7 Step 4 content: RFC 4493 CMAC-AES-128 vector tests (Examples 1–4) plus two `deriveCardKeys` regression tests.

Exclusions honored: `src/lib/nfc/verifier.ts`, `verifyScanStub`, `src/index.ts` mounts, and `src/lib/nfc/cmac.ts` (absent) were NOT touched. No other dependency, skill, plugin, hook, MCP server, or integration added. `.env` was NEVER opened (no reads of C:\Users\ov1kn\satnamd\.env; no env-var dumps; commands did not reference it).

## Tests added or changed, mapped to acceptance criteria

- NEW `tests/wp06-aes-cmac-vectors.test.ts` (6 tests): 4 RFC 4493 KATs (Examples 1–4: 0/16/40/64-byte messages, expected `bb1d6929e95937287fa37d129b756746`, `070a16b46b4d4144f79bdd9dd04a287c`, `dfa66747de9ae63030ca32611497c827`, `51f0bebf7e3b9d92fc49741779363cfe`) + 2 deriveCardKeys tests (16-byte K0..K4 shape + 16-hex-char id + version preserved; deterministic across calls). Maps to plan Section 8 Step 4 acceptance and the full-gate acceptance.
- No existing test was modified. Plan-verified baseline grep (`nfcIssuer|deriveCardKeys|prfCmac|cmac` over tests/) returned no matches before the change; no baseline test asserts stub-derived values, so none needed updating. Re-verified during implementation: baseline suite passed unchanged (93 tests) before edits and 99 tests (93 + 6 new) after.

## Commands run and their results (raw outputs saved under planning\...\evidence\)

All commands ran in `C:\Users\ov1kn\satnamd`.

- Baseline `npx tsc --noEmit` — exit 0, empty log (evidence\wp-build01-baseline-tsc.log, 0 bytes).
- Baseline `npx vitest run` — exit 0; 7 test files, 93 tests passed (evidence\wp-build01-baseline-vitest.log). Pre-change pass count re-established per plan Section 18, not assumed.
- Grep gate 1 — `rg -n "createHash|sha256|Stub CMAC" src/lib/nfcIssuer.ts` — NO matches, exit 1 (pass).
- Grep gate (mounts) — `rg -n 'app\.(post|get)\("/nfc|app\.(post|get)\("/api/nfc' src/lib/nfcIssuer.ts` — only commented lines 43–45, no uncommented issuer mount.
- Post-edit `npx tsc --noEmit` — exit 0, empty log (evidence\wp-build01-tsc.log, 0 bytes).
- Vector file `npx vitest run tests/wp06-aes-cmac-vectors.test.ts` — exit 0, 6/6 passed (evidence\wp-build01-vector-test.log). Verbose re-run with `--reporter=verbose` shows each RFC 4493 example individually: message lengths 0/32/80/128 hex chars (0/16/40/64 bytes) all `✓`, plus both deriveCardKeys tests (evidence\wp-build01-vector-test-verbose.log).
- Full suite `npx vitest run` — exit 0; 8 test files, 99 tests passed (evidence\wp-build01-vitest.log). All baseline suites green plus wp06-aes-cmac-vectors.
- `npm ls @noble/ciphers` — exit 0; reports `@noble/ciphers@2.1.1` (direct) and `@noble/ciphers@2.1.1 deduped` under nostr-tools 2.25.2; no invalid/unsatisfied (evidence\wp-build01-npm-ls.log).
- `npm ci --dry-run` — exit 0; lockfile consistent with package.json ("added 46 packages, and changed 1 package" is the dry-run plan for pre-existing optional platform packages of esbuild/rollup, not a lockfile mutation; the lockfile diff remained exactly 1 line afterward) (evidence\wp-build01-npm-ci-dryrun.log).
- Post-commit secret scan on `git show HEAD` for `sk-[A-Za-z0-9]{10,}`, `nsec1`, `PRIVATE KEY`, `password`, `secret` — no matches.
- `git status --porcelain=v1 -b` — clean on `main` after commit.

## Artifact identifier (commit evidence)

Boundary commit created at the passed gate per Work-Package Commit Rule and founder direction (local only):

- SHA: `171043a827521cf0be7db23c3545d9b04405873b`
- Message: `feat(satnamd): real AES-CMAC via @noble/ciphers 2.1.1 replacing SHA-256 stub (WP-BUILD-01) [28-plan-n424-mfa-lnbits-removal]`
- Contents: 4 files changed, 66 insertions(+), 4 deletions(-); creates tests/wp06-aes-cmac-vectors.test.ts.
- No push performed. No branch created or switched. Remote untouched.

Preserve artifacts (stated per plan Section 10): baseline c7c82f66ac8f1ef98ac644720ab35f239eb10762 ("fix(satnamd): fail-closed boot when critical secrets missing (F-SEC-03)") and earlier boundary SHAs 5ff48e3cbd963a242f87dabb866c7f8f8216a3e7 (F-SEC-01), b977e4c9531242963a5a2ea212a9725c9ad98d4e (F-SEC-02), 6fcc14f6d98d14c0aa4b8eb95f403e0c55185e37 (initial snapshot). The deleted stub body remains recoverable from these commits; no new preserve artifact was created.

## Deletion disposition (stated)

SHA-256 stub BODY deleted from the repo (the `createHash("sha256").update(key).update(msg).digest()` + `subarray(0, 16)` body and the "Stub CMAC — replace with..." comment removed; the now-unused `createHash` import removed) and replaced by real AES-CMAC in the same function. The function signature `prfCmac(key: Uint8Array, msg: Uint8Array): Uint8Array` is KEPT, per plan Section 9. `verifyScanStub` was NOT deleted (scan-path stub, not a SHA-256 stub; real scan verification is WP-BUILD-03).

## Deviations

None requiring escalation; two items recorded for the record:

1. Lockfile edit method: the plan's Step 2 "preferred" command (`npm install --package-lock-only --no-audit --ignore-scripts`) was NOT run. Under the founder's local-only/no-live-contact directive, running npm with unverified registry-egress potential is not acceptable; I used the plan's own written fallback ("Fallback if the command attempts unexpected network access: manually edit the root block ... change nothing else in the lockfile") — a deterministic one-line root-block edit. The plan's consistency gates (`npm ls @noble/ciphers`, `npm ci --dry-run`) both passed, and the lockfile diff is exactly the one planned line.
2. Plan acceptance-text arithmetic discrepancy (not an implementation deviation): plan Section 8 says `rg -n "noble/ciphers" src/lib/nfcIssuer.ts` "must find exactly 1 match: the aes.js import," but the plan's own verbatim Edit 3b replacement body contains the comment "Real AES-CMAC (RFC 4493, NIST SP 800-38B) via @noble/ciphers 2.1.1 (exact pin)." — which itself contains "noble/ciphers". Result: 2 matches (line 8 import + line 14 comment), both plan-mandated. The substantive gate intent (the only code reference to the module is the aes.js import) is met. Flagged for Engineering Lead/QA note; no code change was made (edits were verbatim).

## Known limitations and pre-existing failures observed

- No pre-existing failures observed: baseline tsc 0 and baseline vitest 93/93 passed before edits.
- Known limitation (unchanged by this change-group, per plan): SUN scan verification (decrypt p with K1, verify c with K2 CMAC, counter monotonicity) remains `verifyScanStub` and is deferred to WP-BUILD-03 against hardware. No mount wiring; the PWA must not code against issuer paths until WP-BUILD-03.

## Security-sensitive areas touched

- Money-adjacent crypto path: `prfCmac` on the issuer key path now uses real AES-CMAC via @noble/ciphers 2.1.1. This is a new direct dependency (founder-directed exact pin; already installed and already in the lockfile via nostr-tools).
- Plan Section 14 routing applies: Implementation gate → Test & QA verification → Security Agent review (SCA/provenance + vector conformance; `[REQUIRES VERIFICATION]` items carried: SCA/audit posture and secret-scan/SAST coverage of the implementation output). No risk accepted in this plan; no release/deploy in this change-group.
- Provenance facts recorded for Security review: registry npmjs.org, resolved https://registry.npmjs.org/@noble/ciphers/-/ciphers-2.1.1.tgz, integrity sha512-bysYuiVfhxNJuldNXlFEitTVdNnYUc+XNJZd7Qm2a5j1vZHgY+fazadNFWFaMK/2vye0JVlxV3gHmC0WDfAOQw==, license MIT, author Paul Miller (paulmillr), engines node >= 20.19.0 (node v24.19.0 in use).

## Dependency/configuration changes

- `package.json`: `"@noble/ciphers": "2.1.1"` (exact pin, no caret/tilde) — the ONLY dependency change. Already installed (node_modules version verified 2.1.1) and already resolved in the lockfile; no download occurred.
- `package-lock.json`: root-block direct reference only; node_modules entry and nostr-tools reference unchanged.
- No script, build-tooling, hook, plugin, MCP, or other configuration change.

## Migration or deployment implications

None. No migration, no deployment, no production configuration change is authorized or performed (plan Section 17). Future deploy requires a valid Founder Deployment Authorization plus closed/accepted Security findings. Rollback per plan Section 11: `git revert 171043a827521cf0be7db23c3545d9b04405873b` then re-run tsc + vitest, or pre-commit restore of the three edited files plus deletion of the new test file.

## Verification instructions for Test & QA

1. In `C:\Users\ov1kn\satnamd`, run `npx tsc --noEmit` — expect exit 0, empty output.
2. Run `npx vitest run` — expect exit 0, 8 files / 99 tests passed, including tests/wp06-aes-cmac-vectors.test.ts with the 4 RFC 4493 KATs + 2 deriveCardKeys tests (6/6).
3. Run `npx vitest run tests/wp06-aes-cmac-vectors.test.ts --reporter=verbose` — expect the four RFC 4493 example lines (message lengths 0/32/80/128 hex chars) all passing.
4. Run `rg -n "createHash|sha256|Stub CMAC" src/lib/nfcIssuer.ts` — expect no matches (exit 1).
5. Run `npm ls @noble/ciphers` — expect @noble/ciphers@2.1.1, no invalid/unsatisfied.
6. Run `npm ci --dry-run` — expect exit 0.
7. Confirm `git log --oneline -1` shows 171043a and `git status` is clean; confirm no remote/push occurred.
8. Independent check: the four RFC 4493 expected values are public RFC constants (Section 4 of RFC 4493) and match the plan's table — verify the test file constants against the plan, not against the code.
9. Then route to Security Agent review per plan Section 14 (SCA/provenance + vector conformance). `[REQUIRES VERIFICATION]`: SCA/audit posture and secret-scan/SAST coverage of the implementation output.

## Assumptions

- Founder task instruction is the authority for: exact pin 2.1.1 (already installed), the four-file allow-list, local-only execution, and the boundary commit with a plan-referenced message (founder-directed, reported as such).
- The committed state equals the tested state: the commit contains exactly the files that passed all gates.
- "noble/ciphers" grep at 2 matches is correct given the plan's own verbatim comment text; treated as plan-text discrepancy, not failure (see Deviations).

## [REQUIRES VERIFICATION] items

- SCA/audit posture and secret-scan/SAST coverage of the implementation output (carried to Security Agent review, per plan Section 18/14).
- That the Security Agent review record lands before any merge/release routing (this change-group makes no release; routing is the next gate).

## Findability footer

File existence: this report exists at C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-build01-impl-report.md (successful write); checkpoint exists at ...\checkpoint-wp-build01-impl-2026-09-28.md; evidence logs exist at ...\evidence\ (8 files: baseline-tsc, baseline-vitest, tsc, vitest, vector-test, vector-test-verbose, npm-ls, npm-ci-dryrun). Grep round-trip: `rg -n "WP-BUILD-01-CHANGE-GROUP-2026-09-28"` in the plan folder returned matches in wp-build01-plan.md and checkpoint-wp-build01-plan-2026-09-28.md; `rg -n "171043a827521cf0be7db23c3545d9b04405873b"` in the plan folder returned a match in checkpoint-wp-build01-impl-2026-09-28.md (one grep round-trip completed and recorded here).

## Recommended next handoff

Test & QA Agent independent verification (instructions above), then Security Agent review of implementation outputs (SCA/provenance + RFC 4493 vector conformance) before any merge/release consideration. No release or deployment in this change-group.

## Founder approval required

No. The founder-directed boundary commit was created per instruction; no deployment, push, merge-to-production, migration, or production change was performed. Founder approval remains required for any deploy (separate Founder Deployment Authorization) and, if the open dependency-addition finding is High, written founder risk acceptance per plan Section 14.
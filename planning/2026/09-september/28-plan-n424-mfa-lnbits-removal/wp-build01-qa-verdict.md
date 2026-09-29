# WP-BUILD-01 QA Verdict — Real AES-CMAC (commit 171043a)

- Verdict: **PASS**
- Session id: wp-build01-qa-2026-09-28
- Plan id: 28-plan-n424-mfa-lnbits-removal
- Artifact under test: commit `171043a827521cf0be7db23c3545d9b04405873b` (HEAD of `main`) in `C:\Users\ov1kn\satnamd`
- Change plan reference: `...\wp-build01-plan.md` (read in full, 364 lines — acceptance criteria source)
- Implementation report: `...\wp-build01-impl-report.md` (read in full, 122 lines — context only, never copied as evidence)
- Verdict issued: 2026-09-28, by Test & QA Agent, independently executed

## Verdict summary

The artifact at 171043a satisfies all six acceptance criteria in the founder's verification instruction, each with executed evidence recorded below. The change-group also satisfies the substantive gates of the change plan's Section 8. One plan-text discrepancy was confirmed and is reported as a finding routed to the Engineering Lead (it does not fail any criterion). Security review is the required next gate per plan Section 14 (new dependency on a money-adjacent crypto path); this verdict is evidence for that review, not a deployment authorization. No deploy, merge, push, or live contact was performed by QA.

## 1. Change plan reference and artifact identity

Artifact identity verified at HEAD: `171043a827521cf0be7db23c3545d9b04405873b` on branch `main`, commit message `feat(satnamd): real AES-CMAC via @noble/ciphers 2.1.1 replacing SHA-256 stub (WP-BUILD-01) [28-plan-n424-mfa-lnbits-removal]`, author OV1 Kenobi, dated Mon Sep 28 01:07:23 2026 -0400. Identity matches the implementation handoff exactly.

Commit scope verified with `git show --name-status`: exactly the four allow-listed paths — `M package-lock.json`, `M package.json`, `M src/lib/nfcIssuer.ts`, `A tests/wp06-aes-cmac-vectors.test.ts`. Stat: 4 files changed, 66 insertions(+), 4 deletions(-). Excluded files (`src/lib/nfc/verifier.ts`, `src/index.ts`, `verifyScanStub` internals, `src/lib/nfc/cmac.ts`) are untouched. No uncommented issuer mount exists (mounts remain comments at nfcIssuer.ts lines 41–45).

Working tree verified clean twice (before and after QA runs): `git status --porcelain=v1 -b` returns only `## main`, exit 0.

## 2. Test plan executed — criterion-to-test mapping

All commands ran in `C:\Users\ov1kn\satnamd`.

(a) Commit exists with exactly the four allow-listed paths and clean tree — verified by `git rev-parse HEAD`, `git log --oneline -3`, `git show --name-status --format=... 171043a`, `git show --stat`, `git status --porcelain=v1 -b`.

(b) `tsc --noEmit` via `.\node_modules\.bin\tsc.cmd --noEmit` — raw exit captured: `TSC_EXIT=0`, zero output.

(c) Full vitest suite via `.\node_modules\.bin\vitest.cmd run` — raw summary: `Test Files 8 passed (8)`, `Tests 99 passed (99)`, `VITEST_EXIT=0`. RFC 4493 vector file re-run alone with `--reporter=verbose` — 6/6 passed, `VITEST_VECTOR_EXIT=0`.

(d) Code-read of `src/lib/nfcIssuer.ts` in full (45 lines) plus independent grep gates.

(e) `npm ls @noble/ciphers` — raw output captured, exit 0.

(f) Read of `package.json` in full plus `git show 171043a -- package.json` diff.

Additional plan-gate checks performed: lockfile diff (`git show 171043a -- package-lock.json`), lockfile pin occurrences (`rg -n '"@noble/ciphers"' package-lock.json`), on-disk package metadata (`node -e` read of `node_modules/@noble/ciphers/package.json` and `aes.js` export type), vector constants compared against plan Section 5 table.

## 3. Full test inventory run — suite, counts, pass/fail

Suite: full vitest run, 8 test files, 99 tests, all passed, exit 0 (duration 4.79s). Files: wp01-gate (11), wp02-gate (11), wp03-gate (24), wp03-f1-fix (7), wp04-payment-broker (14), wp05-signer-proxy (18), wp06-fail-closed-boot (8), wp06-aes-cmac-vectors (6). The new vector file passed 6/6 within the full run and in isolation (verbose): RFC 4493 Examples 1–4 (message lengths 0/16/40/64 bytes) plus two deriveCardKeys regression tests. No skipped, no failed, no flaky.

TypeScript gate: `tsc --noEmit` exit 0 with empty output (raw, via the local `.cmd` binary as instructed).

## 4. Per-criterion verdicts

(a) **PASS** — Commit `171043a` exists at HEAD; it changes exactly the four allow-listed paths; working tree clean (`## main`, exit 0) before and after QA runs.

(b) **PASS** — `tsc --noEmit` via `./node_modules/.bin/tsc.cmd`: `TSC_EXIT=0`, empty output.

(c) **PASS** — Full suite: 8 files passed, 99 tests passed, `VITEST_EXIT=0`; RFC 4493 vector file 6/6 (`VITEST_VECTOR_EXIT=0`), examples 1–4 at 0/16/40/64-byte messages all green. Expected constants in the test file match the plan's Section 5 table byte-for-byte (bb1d6929…, 070a16b4…, dfa66747…, 51f0bebf…), and the plan's table matches the public RFC 4493 Section 4 constants.

(d) **PASS** — Code-read: line 8 `import { cmac } from "@noble/ciphers/aes.js";` (the plan-mandated `.js`-suffixed submodule import, not the root module); line 13–17 `prfCmac(key, msg)` returns `cmac(key, msg)` with the signature unchanged; `generateIssuerKey`/`deriveCardKeys`/`verifyScanStub` intact. Grep gate `createHash|sha256|Stub CMAC` over the file: no matches, exit 1 (the pass condition). No `sha256` and no `createHash` anywhere in the file, confirmed by both grep and full read.

(e) **PASS** — `npm ls @noble/ciphers`: exit 0; root shows `@noble/ciphers@2.1.1` as a direct dependency, and `nostr-tools@2.25.2` shows `@noble/ciphers@2.1.1 deduped`; no invalid/unsatisfied. On-disk check of `node_modules/@noble/ciphers/package.json`: version 2.1.1, license MIT, engines node >= 20.19.0 (satisfied: node v24.19.0); `aes.js` exports `cmac` as a function.

(f) **PASS** — `package.json` line 19: `"@noble/ciphers": "2.1.1",` — exact pin, no caret, no tilde, correctly placed before `@noble/secp256k1`. The commit diff shows exactly this one-line insertion and no other dependency line changed.

## 5. Environment record

OS: Windows (win32); shell pwsh; node v24.19.0; npm 11.6.0; git 2.49.0.windows.1; vitest v3.2.7 (from the run banner); typescript per package.json `^5.9.2` (installed tree); @noble/ciphers 2.1.1 (direct, exact). Configuration class: local development tree at `C:\Users\ov1kn\satnamd`, node_modules already installed, no network, no installs, no live contact, `.env` never opened.

## 6. Regression sweep results

Full baseline suite (7 pre-existing files, 93 tests) passed green inside the 99-test run; no pre-existing failure observed; no baseline test was modified (diff evidence shows the commit touches no other test file). The change-group's own new file adds 6 tests on top of the baseline.

## 7. Security-relevant observations

Change-group is security-triggered (new direct dependency on a money-adjacent crypto path). Executable evidence supplied for Security review: RFC 4493 vector conformance 6/6 (above); dependency is exact-pinned 2.1.1, MIT, registry npmjs.org, already present in the lockfile (nostr-tools transitive) — no download occurred; `prfCmac` is module-private, pure computation, no new logs, no new surface, no mount wiring. No secret-like values observed in any diff (public RFC constants only). QA assigns no severity; SCA/audit posture and secret-scan/SAST coverage of the implementation output remain `[REQUIRES VERIFICATION]` and are routed to the Security Agent.

## 8. Failures and findings

No change-caused failure. No pre-existing failure observed (baseline 93/93 green inside this run).

Finding F-1 (plan-text discrepancy, confirmed independently, routed to Engineering Lead): plan Section 8 states `rg -n "noble/ciphers" src/lib/nfcIssuer.ts` "must find exactly 1 match: the aes.js import". Executed result: 2 matches — line 8 (the import, the only code reference) and line 14 (the plan's own verbatim Edit 3b comment, "Real AES-CMAC (RFC 4493, NIST SP 800-38B) via @noble/ciphers 2.1.1 (exact pin)."). The second match is plan-mandated text, so the criterion's literal arithmetic is unsatisfiable as written; the substantive intent (only the aes.js import references the module in code) is met. The implementation agent flagged the same discrepancy; QA confirmed it. No code change was made and none is recommended; the plan text should be corrected at the next plan revision.

## 9. Coverage statement — what was tested and what was not

Tested, with executed evidence: artifact identity and scope; working-tree cleanliness; tsc; full vitest suite plus isolated verbose vector run; code-read and grep gates on nfcIssuer.ts; npm ls plus direct on-disk package metadata; diff-level verification of package.json, package-lock.json, and nfcIssuer.ts; vector constants checked against the plan's table (public RFC constants), not against code.

Not tested, and why: `npm ci --dry-run` was NOT executed by QA. The founder's instruction for this session prohibits installs and live contact, and this command is not in the instructed (a)–(f) set; npm may revalidate against the registry. Its purpose — lockfile consistent with package.json — is verified by substitute local evidence instead: the lockfile root `packages[""].dependencies` block contains `"@noble/ciphers": "2.1.1",` (line 11, the commit's only lockfile change), the `node_modules/@noble/ciphers` lockfile entry is unchanged at 2.1.1 (whole-lockfile diff = 1 insertion), `npm ls` exits 0, and tsc/vitest run against the installed tree. Also not tested: SCA/audit posture and secret-scan/SAST of the implementation output (Security Agent's `[REQUIRES VERIFICATION]` items, carried forward); hardware SUN scan verification (deferred to WP-BUILD-03 by design); any deployment, merge, or production behavior (not authorized in this change-group).

## 10. Known limitations and [REQUIRES VERIFICATION] items

- `verifyScanStub` remains a length-only stub; real SUN verification (decrypt p with K1, verify c with K2 CMAC, counter monotonicity) is WP-BUILD-03 against hardware — unchanged by this change-group, per plan.
- No issuer mount is wired; the PWA must not code against issuer paths until WP-BUILD-03.
- [REQUIRES VERIFICATION] SCA/audit posture and secret-scan/SAST coverage of the implementation output (Security Agent).
- [REQUIRES VERIFICATION] Whether any push of 171043a ever occurred: a remote (`origin` → github.com/OV1-Kenobi/satnamd) is configured; QA performed no push and local git evidence does not record pushes; release-side verification can confirm remote state.

## 11. Release recommendation and smoke-check suggestions

QA recommendation: **PASS — evidence package complete for Security review; no release in this change-group.** QA's recommendation is evidence only and grants no authority.

Post-deploy smoke-check suggestions for DevOps & Release (only if a future Founder Deployment Authorization covers an issuer-bearing build): after deploy, verify a known RFC 4493 vector end-to-end through the deployed module, verify `npm ls @noble/ciphers` reports 2.1.1 in the deployed environment, and verify no issuer route is exposed before WP-BUILD-03. None of this is authorized now.

## 12. Recommended next handoff and founder approval requirement

Next handoff: Security Agent review of implementation outputs (SCA/provenance + RFC 4493 vector conformance), per plan Section 14 routing, with this verdict as evidence. Work state transition: `Ready for Review` → `Security Review` (security triggers present, all criteria pass).

Founder approval required: No for anything performed by QA (read-only verification, no commit, no push, no deploy). Founder approval remains required for any deploy (separate Founder Deployment Authorization) and, if the Security Agent's open dependency-addition finding is High, written founder risk acceptance per plan Section 14.

## Findability footer

File existence: this verdict exists at `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-build01-qa-verdict.md` (successful write). Checkpoint exists at `...\checkpoint-wp-build01-qa-2026-09-28.md`. Grep round-trip: `rg -n "171043a827521cf0be7db23c3545d9b04405873b"` in the plan folder returned matches in the checkpoint and this verdict file (one grep round-trip completed and recorded here).

## Disposition and preservation

Deletion disposition: N/A — QA performed no deletions; the SHA-256 stub body's deletion was the implementation's disposition, already committed and recoverable from git history (baseline c7c82f6 and earlier boundary SHAs). Preserve artifact: N/A — QA created no new artifact needing preservation. Commit evidence: none — QA does not commit; no commit, push, or branch operation was performed by this session.
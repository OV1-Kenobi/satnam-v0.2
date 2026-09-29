# WP-BUILD-01 Security Review Verdict — Real AES-CMAC via @noble/ciphers 2.1.1 (commit 171043a)

- Verdict: **VERIFIED-WITH-CONDITIONS**
- Session id: wp-build01-secreview-2026-09-28
- Plan id: 28-plan-n424-mfa-lnbits-removal
- Artifact reviewed: commit `171043a827521cf0be7db23c3545d9b04405873b` (HEAD of `main`) in `C:\Users\ov1kn\satnamd`
- Reviewer: Security Agent (independent; all numbers re-run on disk, none copied from executor or QA)
- Verdict issued: 2026-09-28
- Modality: text-only Tier 0 (no image, screenshot, chart, diagram, or video source; no vision model invoked)

## Objective

Independent security review of WP-BUILD-01: replacement of the SHA-256 stub labeled CMAC in `src/lib/nfcIssuer.ts` with real AES-CMAC from the exact-pinned, already-installed `@noble/ciphers` 2.1.1, plus RFC 4493 vector tests, at commit 171043a. The review verifies every founder criterion on disk with its own evidence, assesses the plan Section 14 dependency-addition conditions, and rules on F-SEC-07. No edits, commits, pushes, installs, or live contact were performed; `.env` was never opened.

## Inputs used

The WP-BUILD-01 change-group plan was read in full (364 lines, including Section 14 dependency-addition conditions). The QA verdict was read in full (110 lines, context only — its numbers were never copied; every gate was re-executed independently). The agent-and-skill security policy was read in full (version 2.0). The prior plan-level security review of the satnamd build plan (`wp-satnamd-build-plan-secreview.md`, 85 lines) and the original F-SEC-07 finding in `wp-satnamd-sec-assessment.md` were read as the findings baseline. On-disk evidence was collected directly from the satnamd tree: git state, commit scope, package.json, package-lock.json, node_modules package metadata and installed-tree integrity, the full nfcIssuer.ts code, the full vector test file, the installed aes.d.ts API declaration, and fresh gate runs (tsc, vitest, grep, npm ls, secret-pattern scan).

## What was found — criterion-by-criterion, independently verified at 171043a

(a) Commit chain and scope — VERIFIED. `git rev-parse HEAD` returns `171043a827521cf0be7db23c3545d9b04405873b`. The chain is 171043a → c7c82f6 → 5ff48e3 → b977e4c → 6fcc14f. `git show --name-status` shows exactly the four allow-listed paths: modified package-lock.json, modified package.json, modified src/lib/nfcIssuer.ts, added tests/wp06-aes-cmac-vectors.test.ts. Stat: 4 files, 66 insertions, 4 deletions. Working tree clean before and after all review runs (`git status --porcelain=v1 -b` returns only `## main`). The excluded files (verifier.ts, index.ts, cmac.ts) are untouched.

(b) Exact pin — VERIFIED. package.json line 19 reads `"@noble/ciphers": "2.1.1",` — exact, no caret, no tilde, alphabetically placed before @noble/secp256k1. The commit diff for package.json is a one-line insertion; no other dependency line changed. The lockfile change is likewise exactly one line added to the root `packages[""].dependencies` block (verified by `git diff c7c82f6 171043a -- package-lock.json`).

(c) Code-read and crypto path — VERIFIED. nfcIssuer.ts read in full (45 lines): line 8 is `import { cmac } from "@noble/ciphers/aes.js";` — the plan-mandated `.js`-suffixed submodule import (the root module throws by design; the exports map exposes only submodules, and the installed aes.d.ts lines 171–174 declare `cmac(key: Uint8Array, message: Uint8Array): Uint8Array` plus a streaming create). prfCmac (lines 13–17) returns `cmac(key, msg)` with the signature unchanged and the function still module-private. No `createHash`, no `sha256`, no "Stub CMAC" text remains — my own grep returned zero matches (exit 1, the pass condition). No raw key material is logged anywhere in the file; prfCmac is pure computation; deriveCardKeys returns only the intended derived-card-keys structure (k0..k4, id, version) and the function signature is unchanged. The Express mounts (lines 41–45) remain comments; no route is wired.

(d) RFC 4493 vectors — VERIFIED. The test file asserts the canonical public RFC 4493 Section 4 constants for CMAC-AES-128: Example 1 (empty message) bb1d6929e95937287fa37d129b756746, Example 2 (16 bytes) 070a16b46b4d4144f79bdd9dd04a287c, Example 3 (40 bytes) dfa66747de9ae63030ca32611497c827, Example 4 (64 bytes) 51f0bebf7e3b9d92fc49741779363cfe, all with the standard key 2b7e151628aed2a6abf7158809cf4f3c. The assertion is exact: `expect(Buffer.from(tag).toString("hex")).toBe(expected)` with a length-16 check — no weakened comparison. My independent run of the vector file: 6/6 passed (4/4 RFC 4493 examples at 0/16/40/64-byte messages plus two deriveCardKeys regression tests), exit 0.

(e) Supply-chain activation — VERIFIED, no new activation. The reasoning holds on disk: `@noble/ciphers` 2.1.1 was already resolved in package-lock.json as an exact dependency of nostr-tools 2.25.2 (lockfile line 2496) and already present in node_modules at 2.1.1 before this commit; the change only promotes it to a direct, exact-pinned dependency. `npm ls @noble/ciphers` exits 0: direct 2.1.1 at root, `nostr-tools@2.25.2` shows `@noble/ciphers@2.1.1 deduped` — one version, no invalid or unsatisfied. The lockfile integrity entry (line 505–508: version 2.1.1, resolved https://registry.npmjs.org/@noble/ciphers/-/ciphers-2.1.1.tgz, integrity sha512-bysYuiVfhxNJuldNXlFEitTVdNnYUc+XNJZd7Qm2a5j1vZHgY+fazadNFWFaMK/2vye0JVlxV3gHmC0WDfAOQw==, MIT) is byte-identical to the installed-tree record in node_modules/.package-lock.json (lines 473–476), so the installed artifact matches the lockfile artifact; no download, no version change, no new package entered the tree. The installed package.json shows no install/preinstall/postinstall lifecycle scripts and `sideEffects: false`.

(f) Surface — VERIFIED, no broadening. The commit touches only the four allow-listed paths; src/index.ts is untouched. The only /nfc/issuer and /api/nfc references in index.ts are in a comment (line 409). `cors()` and all existing routes are pre-existing and unchanged. No new route, no CORS change, no mount wiring, no new network destination.

Regression and hygiene gates (my own runs): `tsc --noEmit` exit 0 with empty output; full vitest suite 8 files, 99 tests, all passed, exit 0; secret-pattern scan over the commit diff (sk-, nsec, npub, private-key headers, cloud keys, password/secret assignments) returned zero matches — the only "constants" in the change are public RFC vectors.

## Section 14 dependency-addition conditions — met or remaining

The plan's entry-gate condition (registry URL plus tarball hash plus maintainer plus license plus SCA recorded, or carried as Requires Verification) is met in its deterministic parts: registry URL and tarball integrity are recorded in the lockfile and cross-checked equal between lockfile and installed tree; maintainer is Paul Miller (paulmillr) with repository github.com/paulmillr/noble-ciphers; license MIT; engines node >= 20.19.0 satisfied (node v24.19.0); exact pin 2.1.1 with no alternate cipher dependency; SHA-256 stub removal proven by grep plus the vector log; RFC 4493 conformance proven 4/4 by my own run.

What remains, explicitly, as carried Requires Verification — not silently skipped, not a blocker for this change-group: (1) a live SCA/audit database check (npm audit or OSV) was not run because this review's constraints prohibit network and installs; the local deterministic posture is verified but the vulnerability-database query is outstanding. (2) A dedicated SAST/secret-scan tool run (gitleaks or equivalent) was not run because no scanner is installed in the tree and installing one is out of scope; the deterministic substitutes (tsc, grep gates, full code-read, pattern scan over the diff) are clean but do not substitute for a tool run over tree and history before any publish. Both items are consistent with the plan's own carry-forward and with LRN-2026-133 (pre-publish scrub gate). No skill, plugin, MCP server, hook, or third-party agent configuration is activated or requested.

Manifest-equivalent record for the dependency addition (the plan-level review named this as the required record for a money-path dependency): name and version @noble/ciphers 2.1.1 exact pin; vendor/source Paul Miller (paulmillr), github.com/paulmillr/noble-ciphers, registry npmjs.org tarball; purpose RFC 4493 AES-CMAC PRF for N424 issuer card-key derivation on a money-adjacent crypto path; data accessed none at runtime (pure computation); network endpoints none at runtime and no install-time network for this change (already installed); filesystem paths node_modules/@noble/ciphers only; permissions/tools requested none (pure JS, no native addon, no subprocess); secrets required none (keys are function arguments, never logged, returned only through the intended deriveCardKeys output); failure behavior fails closed (cmac throws on invalid input shapes; no silent fallback); update/pinning policy exact 2.1.1, any version change is a re-review trigger requiring founder approval; review date and reviewer 2026-09-28 Security Agent; founder approval reference current task instruction directing the exact pin, recorded in plan Section 4.1.

## Verdict

VERIFIED-WITH-CONDITIONS. All six founder criteria (a)–(f) are verified with independent on-disk evidence. The change is what it claims to be: a real, RFC 4493-conformant AES-CMAC replacing the SHA-256 stub on the issuer PRF path, with an exact-pinned dependency that was already present in the resolved tree (no new supply-chain activation), no new surface, no secret material in the change, and no regression (99/99 tests green, tsc clean). The conditions below are evidence-completion and routing items, not defects in the change.

Conditions:

1. Record a live SCA/audit database check (npm audit or OSV for @noble/ciphers 2.1.1) at the next authorized network-capable session, before any release routing. Until then the SCA DB posture stays Requires Verification.
2. Run a dedicated secret scan (gitleaks or equivalent) over the tree and history before any publish or public push, per the LRN-2026-133 pre-publish scrub gate; the diff-level pattern scan here is clean but is not a substitute.
3. The plan-text discrepancy QA confirmed as F-1 (plan Section 8's grep criterion "exactly 1 match" for `noble/ciphers` is unsatisfiable as written because the plan's own verbatim comment adds a second match) is a documentation defect, not a security defect; correct the plan text at the next plan revision. No code change is recommended.
4. Issuer mount wiring stays out of scope and Blocker-gated until WP-BUILD-03 under separate authorization; the PWA must not code against issuer paths before then. Unchanged from plan.

## F-SEC-07 status

F-SEC-07 (Medium, original evidence nfcIssuer.ts lines 12–16 SHA-256 stub labeled CMAC and lines 33–38 length-only scan) is CLOSED for its crypto component and CARRIED for its scan component. The SHA-256-stub-labeled-CMAC component (the "issuer crypto is a SHA-256 stub" half) is remediated and re-verified: real AES-CMAC via exact-pinned @noble/ciphers 2.1.1, RFC 4493 vectors 4/4 passing, grep proves no sha256/createHash/"Stub CMAC" text remains, and the minimum verification named in the finding (noble-ciphers provenance plus NIST vector test) is now present and recorded. The length-only scan stub (verifyScanStub, now lines 34–39) is deliberately unchanged and remains a tracked residual: real SUN verification (decrypt p with K1, verify c with K2 CMAC, counter monotonicity) is WP-BUILD-03 against hardware under separate authorization, exactly as the approved build plan's test strategy states. Recommended ledger transition: F-SEC-07 → Closed for the crypto component with re-verification evidence, with the scan-stub residual recorded as a tracked item under WP-BUILD-03; the release effect stays Conditional, and a Blocker only when issuer wiring is proposed — unchanged.

## Remaining open findings

No new finding arises from this change-group. The diff is clean of secrets; the crypto swap is conformant; no surface is opened. Broader assessment findings untouched by this change-group remain open as before: F-SEC-04 (live .env beside code, ceremony deferred), F-SEC-05 (CORS allow-all, WP-BUILD-06), F-SEC-06 (no global rate limiting, WP-BUILD-06), F-SEC-08 (caret float on other runtime deps, WP-BUILD-06), F-SEC-09 (cleartext ws relay default, WP-BUILD-07), plus the Low/Info conditions already mapped. The two carried Requires Verification items above (live SCA DB query; dedicated secret-scan tool run) are evidence gaps, not severity findings. Risk acceptance: none requested and none accepted in this review; only the founder accepts risk, in writing.

## Overall deploy posture

UNCHANGED and NOT AUTHORIZED. This review authorizes no deploy, merge to production, push, or live contact. The artifact remains a local commit at a passed gate; any future deploy requires a valid Founder Deployment Authorization matching exact artifact, environment, scope, and window, with closed or accepted findings, per the plan and production-change policy.

## Remediation requirements and owners

No code remediation is required by this review. Evidence-completion owners: Engineering Lead routes the live SCA/audit check and the secret-scan run to the next authorized session (DevOps & Release or Repository Steward per the pre-publish scrub gate); the plan-text F-1 correction is an engineering documentation item at the next plan revision. WP-BUILD-03 owns the scan-stub residual.

## Capability manifest status

No skill, plugin, MCP server, hook, or third-party agent configuration is activated or requested. The dependency-addition manifest-equivalent record is provided above; it is complete for the change as executed, with the two carried evidence items recorded.

## Claims requiring verification

The live SCA/audit DB posture for @noble/ciphers 2.1.1 (network-dependent; not run here). The dedicated SAST/secret-scan tool run over tree and history (not run here; no scanner installed). Whether any push of 171043a ever occurred (a remote is configured; this session performed none; release-side verification can confirm remote state). All other claims in this verdict are direct on-disk observations from my own runs.

## Risks, blockers, or dependencies

No blocker in this change-group. Dependency sequencing is unchanged: 01 before 03; WP-BUILD-03 remains founder-gated and requires separate authorization. The unbacked-up tree and bearer-bearing env beside code remain the largest ongoing broader risks, carried as before (F-SEC-04); they are unaffected by this change-group.

## Recommended next handoff

Route this verdict with the QA verdict and implementation report to the Engineering Lead for the release-routing decision, with the two evidence-completion conditions assigned; route the F-SEC-07 ledger transition (closed for the crypto component, residual under WP-BUILD-03) to the Repository Steward for the ledger and index updates at close-out. Work state: this change-group may transition from Security Review toward Ready for Release for the reviewed artifact only — with the understanding that deploy still requires a separate Founder Deployment Authorization; issuer wiring stays Blocked until WP-BUILD-03.

## Threat model reference

No new threat-model document was created for this change-group. The standing model from the security assessment and the plan-level review is adopted and unchanged: the swap alters only the internal PRF inside an unwired module; assets, trust boundaries, attackers, and vectors are identical to baseline because no surface, credential, or data flow changes. The change reduces one previously modeled gap (crypto stub on the issuer path) rather than adding one.

## Tools used

git 2.49.0.windows.1 (rev-parse, log, show, diff, status); TypeScript tsc --noEmit (local binary, exit 0); vitest 3.2.7 (local binary; vector file 6/6 and full suite 8 files 99 tests, both exit 0); rg for grep gates and lockfile/integrity extraction; npm ls (exit 0); read tool for all file reads; node_modules metadata read directly. No scanner was installed and no network was used, per instruction. Raw output references are the absolute paths and command results cited inline above.

## Mutation report, deletion and preserve disposition, modality

No file in C:\Users\ov1kn\satnamd was edited, added, or deleted by this review; no commit, push, or branch operation ran. The sole writes are this verdict file, the checkpoint file, and no other file in the planning folder. Deletion disposition: N/A — this review deleted nothing; the stub body's deletion was the implementation's committed disposition, recoverable from git history (baseline c7c82f6). Preserve artifact: N/A — no new artifact needing preservation was created. Modality: text-only Tier 0.

## Findability footer

File existence: this verdict exists at C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-build01-sec-verdict.md (confirmed by successful write). Checkpoint exists at C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\checkpoint-wp-build01-secreview-2026-09-28.md (written first, before any command, session id wp-build01-secreview-2026-09-28, plan id 28-plan-n424-mfa-lnbits-removal). Grep round-trip: search for `171043a827521cf0be7db23c3545d9b04405873b` in the plan folder returned matches in this verdict file and the checkpoint file (one grep round-trip completed and recorded here).

## Commit evidence

No commit (review only). No git add, commit, remote add, or push ran in this session. Founder approval required: Yes for any deploy and for the WP-BUILD-03 authorization; No for anything this review performed (read-only verification).
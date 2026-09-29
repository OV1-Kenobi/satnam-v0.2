---
type: plan
date: 2026-09-28
project: n424-mfa-lnbits-removal
status: draft
tags: [satnamd, build-plan, issuer, birth, vault, n424, deployment]
---

# satnamd backend build-out — working issuer plus birth service (plan drafting only)

Marker: WP-SATNAMD-BUILD-PLAN-2026-09-28.

## 1. Objective

Turn the satnamd demo scaffold into a working issuer plus birth service behind flags, with real AES-CMAC, a Vault/custody module, wired issuer and birth mounts with auth plus rate limits plus replay protection, birth-to-register-identity convergence through preserved actions only, files-only deployment artifacts, and consumer dry guards — all as a build plan only, with no code, no commits, no installs, no live contact, and no credential access in this session.

Request class: Architecture-affecting plus Security-sensitive. Minimum flow is change plan plus Security review gate plus founder decision before any implementation. This plan does not recast the work as standard to reduce gates.

## 2. Inputs used

Engineering assessment read in full at C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-satnamd-eng-assessment.md (137 lines). Its 6 blockers plus gate outputs are the build input: (1) unwired birth plus issuer endpoints, (2) SHA-256 stub labeled CMAC with length-only scan and absent noble-ciphers, (3) absent Vault and key custody, (4) absent live enroll path with dry-only birth, (5) absent deployment artifacts with unbacked-up bearer-bearing env, (6) unproven directory convergence with split-brain risk. Gate outputs taken as baseline: local tsc exit 0 empty output, local vitest 85 passed across 6 files, StrFry best-effort degrade on absent relay.

Security assessment read in full at C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-satnamd-sec-assessment.md (183 lines). Its 4 High plus 5 Medium findings are constraints: High F-SEC-01 payment mock fail-open, F-SEC-02 demo mock tag response with real key, F-SEC-03 ephemeral fail-open boot, F-SEC-04 live env beside code with no ceremony; Medium F-SEC-05 CORS allow-all, F-SEC-06 no global rate limiting, F-SEC-07 SHA-256 stub labeled CMAC, F-SEC-08 caret float on 9 runtime deps, F-SEC-09 cleartext ws relay default with no allowlist; plus Low and Info items carried as conditions (unwired birth/issuer sketches unsafe to uncomment directly, preimage fragment log, root log files, live-capable script unexamined, capability full-object return, unauthenticated health inventory).

Bot-Mother review read in full at C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\bot-mother-review.md (79 lines). Naming recorded: Bot-Mother is the agentic birthing system, Family Foundry is the human-facing UI, Bot-Mother is an alternate path at the Claim Your Name name-claim step alongside the manual path, never a replacement. Convergence rule adopted: birth must call the preserved register-identity ownership chain (register, availability, NIP-05 resolution, issuer registry, well-known agent discovery, unified comms, plus group-create and agent-deploy with guardian/steward checks) with identical validation, rate limiting, replay protection, and domain scoping, never direct directory row writes. FROSTR tag-binding rules for birthed shares, wrapping-PIN holders, and revoke plus version propagation are undesigned and stay design-only in this plan.

Shocknet reference scope: read-only fetch into C:\Users\ov1kn\AppData\Local\Temp\opencode\satnam-refs\ for API shapes only, never installed, never executed. Exact URLs plus commit SHAs referenced: https://github.com/shocknet/clink.git at 37c4f34a5c81b098012009a80babd0d6313221a7, https://github.com/shocknet/bridgelet.git at 46ca819d74f33dd4606e1e721ac50f002607421b, https://github.com/shocknet/Lightning.Pub.git at c0bdc6d167cc5d0c1b2140a997b1c85c336a0665. Parent C:\Users\ov1kn\AppData\Local\Temp\opencode verified present before creating subfolder satnam-refs only. No fetch failure; gap is that API-shape comparison against these refs is future implementation work, not evidence in this plan. No reference code is quoted, installed, or executed here.

No code was written, no satnamd or satnam-v0.2 file was touched, C:\Users\ov1kn\satnamd\.env was never opened, no installs ran, no live surfaces were contacted beyond the three public read-only clones above.

## 3. Options analysis

Option A — phased flagged build as sequenced in Section 5 (recommended). Crypto provenance first, then Vault, then issuer wiring, then birth wiring, then convergence, then consumer guards, then files-only deployment artifacts. Each package is independently gated with tsc plus vitest plus its named behavioral gate. Trade-offs: slowest calendar time, smallest blast radius, each gate is independently revertible, security review maps one-to-one to packages. Reversibility high. Maintenance burden lowest because no direct directory writes and no raw key returns ever land.

Option B — demo hardening only, no wiring. Fix fail-open boot, mock fail-open, demo tag field, CORS, rate limiting, pinning, and logging, leaving issuer plus birth unwired. Trade-offs: fastest to a safer demo, zero issuer/birth value, PWA integration still stalled at first birth or provision call. Rejected as the full answer but preserved as a separable early merge order inside Option A (WP-BUILD-06 can land before wiring packages if the founder wants a safer demo first).

Option C — single-package full wiring (rejected). One implementation pass wires crypto plus Vault plus all six mounts plus convergence plus deployment. Trade-offs: fewest handoffs, largest unreviewable diff, violates one-change-group slicing for future dispatches, makes rollback all-or-nothing, collapses distinct security triggers (new crypto dependency, new auth paths, new custody, new deployment) into one review. Explicitly excluded.

What is explicitly excluded from all options is listed in Section 6. No refactors, upgrades beyond exact pinning, or adjacent improvements are in scope.

## 4. Scope

Included: real AES-CMAC via exact-pinned noble-ciphers with provenance conditions plus RFC 4493 vector tests replacing the SHA-256 stub; wiring the issuer mounts init, provision, scan with atomic counter, wipe, backup plus the birth mount behind flags with NIP-98 plus rate-limit TODOs resolved; Vault/custody module for issuer key plus card objects plus PIN-gated release; birth-to-register-identity convergence through preserved actions only; deployment artifacts as files only covering service file, env template with no secrets, build steps, Caddy shape, and port plan for StrFry coexistence; consumer dry guards and per-package test strategy with gates tsc, vitest, scan-accept plus replay-reject, tap-plus-PIN, backup restore, threshold.

Explicitly excluded (each deferred to a named follow-up authorization in Section 6): live enroll, kit install, VPS provisioning, issuer-key creation, live money movement, storm tests.

## 5. Phased work packages in dependency order

Packages run strictly in order. No package starts until its entry gate is met. Future dispatches carrying repo edits are sliced one change-group per dispatch with checkpoint files under the owning task planning folder. Owners below are the executing agents for future authorized work, not authority exercised by this plan.

### WP-BUILD-01 — Real AES-CMAC via exact-pinned noble-ciphers plus RFC 4493 vectors

Objective: replace the SHA-256 truncation labeled CMAC and the length-only scan stub with real AES-CMAC behind the stable verifier interface, with no mount wiring in this package.

Owner: Implementation Agent. Security Agent reviews provenance plus vector conformance before merge. Test and QA Agent verifies vectors plus gates.

Entry gate: this build plan approved by founder; Security review of this plan recorded; noble-ciphers exact version proposed with registry plus tarball hash plus maintainer plus license plus audit/SCA posture stated; no implementation started before both.

Exact file allow-list: C:\Users\ov1kn\satnamd\package.json, C:\Users\ov1kn\satnamd\package-lock.json, C:\Users\ov1kn\satnamd\src\lib\nfc\verifier.ts, C:\Users\ov1kn\satnamd\src\lib\nfcIssuer.ts, C:\Users\ov1kn\satnamd\tests\wp06-aes-cmac-vectors.test.ts (new).

Tasks: pin noble-ciphers to one exact version with lockfile enforcement; implement AES-CMAC SUN verification preserving the fresh-challenge plus dynamic-response property, constant-time compare, static-UID and boolean-attestation rejection; add RFC 4493 vector tests plus existing HMAC-simulation regression tests; keep issuer mounts unwired.

Exit gate: tsc --noEmit exit 0 via local binary; vitest run with new vector file plus all 85 baseline tests passing; vector conformance log attached; no issuer mount uncommented.

Rollback: revert the four edited files plus delete the new test file; restore prior lockfile; re-run tsc plus vitest to baseline.

Verification evidence: typecheck log path, vitest log path, vector test file path with pass count, package.json diff showing exact pin with no caret, provenance record (registry URL, tarball hash, version, SCA result or Requires Verification carry).

What stays founder-gated: exact noble-ciphers version acceptance; any alternate cipher dependency; any hardware-vector deviation.

Security triggers: new dependency on money-adjacent crypto path; SCA plus provenance review required.

Test strategy: tsc gate; vitest gate including RFC 4493 vectors; scan-accept plus replay-reject stays Not Yet (deferred to WP-BUILD-03 against hardware under separate authorization).

### WP-BUILD-02 — Vault/custody module for issuer key plus card objects plus PIN-gated release

Objective: create the missing Vault module naming shared path conventions with the PWA, with custody plus rotation plus revoke propagation defined, and PIN-gated release for card objects. No routes wired in this package.

Owner: Implementation Agent. Security Agent reviews custody plus path design. Repository Steward indexes the new module plus path conventions.

Entry gate: WP-BUILD-01 exit gate met; Vault path convention proposal founder-approved (agent nsec paths, issuer key path, wrapping-PIN paths for agent shares, tag bindings for FROSTR multi-share scenarios, backup descriptor paths).

Exact file allow-list: C:\Users\ov1kn\satnamd\src\lib\vault.ts (new), C:\Users\ov1kn\satnamd\src\lib\config.ts, C:\Users\ov1kn\satnamd\tests\wp06-vault-custody.test.ts (new), C:\Users\ov1kn\satnamd\docs\vault-paths.md (new, paths and custody only, no values).

Tasks: implement Vault client interface with named paths, issuer-key load with fail-closed on missing key, card-object store with counter persistence handle, wrapping-PIN-gated release via existing bcrypt verifier semantics, revoke-mark propagation, rotation entry points; unit tests with in-memory fake Vault, never real secrets.

Exit gate: tsc exit 0; vitest with new custody tests passing; docs path file lists every path once with custody plus rotation plus revoke behavior; no route imports Vault yet.

Rollback: delete the three new files; revert config.ts; re-run gates to baseline.

Verification evidence: typecheck plus vitest logs, path doc path, test list showing PIN-gated release accept plus deny plus revoke-mark behavior.

What stays founder-gated: shared path convention acceptance; rotation and backup mechanism acceptance; any real Vault backend selection or provisioning.

Security triggers: secrets custody, key management, PIN-gated release, backup descriptor shape; Security review required.

Test strategy: tsc plus vitest; backup-restore and threshold stays Not Yet (deferred to WP-BUILD-03/05 drills under separate authorization).

### WP-BUILD-03 — Issuer mounts wiring (init, provision, scan with atomic counter, wipe, backup) behind flags

Objective: wire the five issuer surfaces behind explicit flags with auth, validation, rate limiting, and replay protection, resolving every sketched TODO without uncommenting sketches directly.

Owner: Implementation Agent. Security Agent reviews auth plus key-handling plus counter persistence. Test and QA Agent verifies behavioral gates.

Entry gate: WP-BUILD-01 plus WP-BUILD-02 exit gates met; flag names plus default-off posture founder-approved; Vault fake plus real-CMAC available.

Exact file allow-list: C:\Users\ov1kn\satnamd\src\index.ts, C:\Users\ov1kn\satnamd\src\lib\nfcIssuer.ts, C:\Users\ov1kn\satnamd\src\lib\vault.ts, C:\Users\ov1kn\satnamd\src\lib\nfc\challenge.ts, C:\Users\ov1kn\satnamd\src\lib\auth\pinVerifier.ts, C:\Users\ov1kn\satnamd\tests\wp06-issuer-mounts.test.ts (new).

Tasks: issuer init creates issuer-key reference in Vault returning identifier plus version only, never key material; provision derives K0-K4 server-side returning non-secret card profile only, never raw card keys to caller; scan verifies SUN plus atomic counter monotonicity returning accept or named deny with stale on replay; wipe revokes capability plus mandate plus session plus marks card profile revoked; backup exports wrapped descriptor only, never raw nsec or issuer key; all five behind Bearer plus flags with input validation (uid hex), per-route rate limiting, 400/401/403/404/409/429/502 semantics matching pay/sign conventions.

Exit gate: tsc exit 0; vitest with new mount tests passing including scan-accept plus replay-reject against vectors (hardware tap deferred); response captures prove no key material in init/provision/backup payloads; flags default off proven by boot test.

Rollback: re-comment the five mounts restoring prior unwired state; revert nfcIssuer.ts plus index.ts; delete new test file; re-run gates.

Verification evidence: typecheck plus vitest logs, response captures (redacted to prefixes) for init/provision/scan/wipe/backup, flag-default-off boot log, rate-limit 429 evidence or gateway rule record.

What stays founder-gated: flag defaults and flip authorization; any live tag provisioning; issuer-key creation (never in this package).

Security triggers: new authenticated surfaces, key-derivation path, counter persistence, backup descriptor; Security review required.

Test strategy: tsc, vitest, scan-accept plus replay-reject (vector-level here; hardware tap-plus-PIN deferred to WP-BUILD-06 drill under separate authorization), backup-restore to new tag as dry-descriptor round-trip test only (live restore deferred).

### WP-BUILD-04 — Birth mount wiring behind flags with NIP-98 plus rate-limit TODOs resolved

Objective: wire POST /bot-mother/birth behind flags with mother NIP-98 verification, per-mother rate limiting, Vault secret storage, NIP-26 delegation, and directory mirror receipt, resolving the commented TODOs as new code rather than uncommenting.

Owner: Implementation Agent. Security Agent reviews NIP-98 plus rate limiting plus Vault custody. Test and QA Agent verifies dry-birth gates.

Entry gate: WP-BUILD-02 exit gate met; NIP-98 verifier selection plus 10-per-hour per-mother limit plus mirror-receipt shape founder-approved; Vault fake available.

Exact file allow-list: C:\Users\ov1kn\satnamd\src\index.ts, C:\Users\ov1kn\satnamd\src\lib\botMother.ts, C:\Users\ov1kn\satnamd\src\lib\vault.ts, C:\Users\ov1kn\satnamd\tests\wp06-birth-mount.test.ts (new).

Tasks: require Bearer plus NIP-98 event verification; enforce per-mother 10-per-hour throttle with 429 semantics; generate local keypair plus dry strings with dryRun true (live enroll stays out); store nsec via Vault; attach NIP-26 delegation; return dry result plus directory mirror receipt (caller performs mirror via preserved actions until WP-BUILD-05 lands); 400/401/403/409/429/502 semantics.

Exit gate: tsc exit 0; vitest with new birth tests passing including NIP-98 reject, rate-limit 429, replay reject; response capture proves no nsec in payload; flag default off proven.

Rollback: re-comment birth mount restoring unwired state; revert botMother.ts plus index.ts; delete new test file; re-run gates.

Verification evidence: typecheck plus vitest logs, NIP-98 accept/reject captures, 429 evidence, Vault-fake store proof with redacted identifiers.

What stays founder-gated: flag defaults; rate-limit values; any live enroll or CLINK kit introduction (never in this package).

Security triggers: new birth auth path, NIP-98 verification, rate limiting, Vault nsec storage; Security review required.

Test strategy: tsc, vitest, dry-birth accept plus replay-reject; threshold plus revoke across birthed shares stays Not Yet (WP-BUILD-05).

### WP-BUILD-05 — Birth-to-register-identity convergence through preserved actions only

Objective: make birth a caller of the preserved register-identity ownership chain so manual Claim Your Name and agentic Bot-Mother paths never split-brain.

Owner: Implementation Agent with Repository Steward confirming preserved-action inventory. Security Agent reviews convergence for direct-write violations.

Entry gate: WP-BUILD-04 exit gate met; preserved-action list (register, availability, NIP-05 resolution, issuer registry, well-known agent discovery, unified comms, group-create, agent-deploy with guardian/steward checks, identical validation plus domain scoping) confirmed against satnam-v0.2 tree by read-only inspection under its own authorization.

Exact file allow-list: C:\Users\ov1kn\satnamd\src\lib\botMother.ts, C:\Users\ov1kn\satnamd\src\lib\vault.ts, C:\Users\ov1kn\satnamd\tests\wp06-birth-convergence.test.ts (new), C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-satnamd-build-plan.md (this plan, convergence appendix only, no satnam-v0.2 writes here).

Tasks: route every birth directory effect through the preserved actions with identical validation, rate limiting, replay protection, and domain scoping; prohibit direct directory row writes from birth; add parity tests proving birthed and manual records share one ownership chain; define FROSTR tag-binding timing (at birth versus later), wrapping-PIN holders for agent shares, and revoke plus version-increment propagation as design records, not live bindings.

Exit gate: tsc exit 0; vitest with parity tests passing; code read proves zero direct directory writes from birth path; convergence appendix lists each preserved action called with its validation parity.

Rollback: revert botMother.ts to WP-BUILD-04 state; delete parity test file; re-run gates.

Verification evidence: typecheck plus vitest logs, parity-test report, grep evidence over src showing no direct directory-write imports in birth path.

What stays founder-gated: convergence design acceptance; any new table or schema change (requires ADR plus separate authorization; none in this package).

Security triggers: directory integrity, delegation authority, tag-binding rules; Security review required.

Test strategy: tsc, vitest, parity tests; threshold plus revoke across birthed shares as design-level test with fakes (live threshold drill deferred to Section 6 authorization).

### WP-BUILD-06 — Consumer dry guards plus hardening (fail-closed, mock-gating, CORS, throttle, logging, pinning)

Objective: make the consumer build fail-closed and demo-safe on every route including newly wired mounts, remediating the High and Medium constraints that are code-remediable without provisioning.

Owner: Implementation Agent. Security Agent re-verifies each finding's minimum verification. Test and QA Agent runs guard tests.

Entry gate: WP-BUILD-01 through WP-BUILD-05 exit gates met or, if founder orders early safer-demo, this package may land first with wiring packages re-gated after; founder order recorded.

Exact file allow-list: C:\Users\ov1kn\satnamd\src\lib\config.ts, C:\Users\ov1kn\satnamd\src\index.ts, C:\Users\ov1kn\satnamd\src\lib\paymentBroker.ts, C:\Users\ov1kn\satnamd\src\lib\nfc\verifier.ts, C:\Users\ov1kn\satnamd\src\lib\registrar.ts, C:\Users\ov1kn\satnamd\src\lib\strfry.ts, C:\Users\ov1kn\satnamd\package.json, C:\Users\ov1kn\satnamd\package-lock.json, C:\Users\ov1kn\satnamd\tests\wp06-consumer-guards.test.ts (new).

Tasks: fail-closed boot (missing or placeholder TOKEN, verifier key, PIN hash, or registrar key refuses start or refuses money routes non-zero, never warning-only demo boot); payment mock hard-gated (missing LNbits key refuses pay with 503 or equivalent, no deterministic SHA-256 preimage fallback on VPS build, explicit mock-only build flag when demo needed); demo mock tag response removed or hard-gated demo-only off on VPS; CORS restricted or removed on VPS (no allow-all); global rate limiting on challenge, activate, sign, pay, mandate, birth, issuer routes with 429 evidence; preimage fragment removed from success log; capability inspect redacted-only on VPS; exact pins plus lockfile enforcement for all 9 runtime deps.

Exit gate: tsc exit 0; vitest with guard tests passing (fail-closed boot test log, mock-refusal test, mock-field-absent capture, CORS preflight, 429 throttle test); code reads confirm each remediation.

Rollback: revert per-file to pre-package state in reverse order (logging, CORS, throttle, mock gate, boot gate); restore prior pins plus lockfile; re-run gates.

Verification evidence: typecheck plus vitest logs, boot-failure log (non-zero exit), pay-refusal capture, challenge-response capture proving mock field absent, CORS config read plus preflight result, 429 capture, log-line read proving no preimage, pin diff plus lockfile enforcement record.

What stays founder-gated: mock-only build flag acceptance; CORS origin list or removal; throttle values; pin versions; any risk acceptance for residual SCA findings.

Security triggers: all F-SEC-01 through F-SEC-09 minimum verifications; Security review required before release routing.

Test strategy: tsc, vitest, tap-plus-PIN as vector plus bunker-policy test here (live hardware tap deferred to Section 6 authorization), threshold revoke test with fakes.

### WP-BUILD-07 — Deployment artifacts as files only (service, env template, build steps, Caddy shape, port plan)

Objective: produce the VPS deployment shape as reviewable files only, with no provisioning, no key creation, no live contact, and no configuration change.

Owner: Implementation Agent drafting, DevOps and Release Agent readiness-reviewing (files only). Security Agent reviews exposure plus permission plus backup records design.

Entry gate: WP-BUILD-06 exit gate met; VPS host, relay URL, and port decisions supplied as types and locations only (no values in plan); founder confirms StrFry coexistence lane intent (human lane on founder StrFry path with NWC indirection, agent lane scoped to its own relay plus provider set, flags default off, dry-run true).

Exact file allow-list (new files only, no edits to running config): C:\Users\ov1kn\satnamd\deploy\satnamd.service (new), C:\Users\ov1kn\satnamd\deploy\Caddyfile.shape (new), C:\Users\ov1kn\satnamd\deploy\env.template (new, no secrets), C:\Users\ov1kn\satnamd\deploy\build-steps.md (new), C:\Users\ov1kn\satnamd\deploy\port-plan.md (new), C:\Users\ov1kn\satnamd\deploy\log-rotation.shape (new), C:\Users\ov1kn\satnamd\tests\wp06-deploy-shape.test.ts (new, shape validation only).

Tasks: service file (dedicated non-root user, loopback bind, restart, env-file pointer by path only); env template listing PORT, HOST, TOKEN, verifier key, PIN hash, registrar material, relay URL, LNbits URL plus key plus mock balance as empty placeholders with change-me markers and no values; build steps (node 20 plus, pinned install from lockfile, tsc build from source, start from node dist/index.js, dist git-ignored); Caddy shape (site block for satnamd host, loopback plus WireGuard only, TLS intent, health-check route); port plan for StrFry coexistence (daemon 7778, local relay default 7777, mock LNbits default 3333, VPS relay pinned to loopback or WireGuard or wss, per-lane allow-lists, no lane violation); log rotation plus permission shape (env readable only by service user, logs writable only by service user).

Exit gate: shape tests passing (template contains zero secret values proven by scan, service file names non-root user and loopback, Caddy shape names health route and TLS intent, port plan names all four ports plus lane separation); tsc exit 0; vitest passing.

Rollback: delete the seven new files; no other tree state changed; re-run gates to baseline.

Verification evidence: new file paths, shape-test log, secret-scan proof over deploy folder (no values), readiness-review note from DevOps and Release Agent (files only, no deploy authorization).

What stays founder-gated: every value filled on VPS (done only in Section 12-style ceremony under its own authorization, never from this plan); Caddyfile activation; service enablement; any DNS, TLS, firewall, or backup execution.

Security triggers: infrastructure, networking, service-user, file-permission, backup design; Security review required.

Test strategy: tsc, vitest shape tests, health-check path test against local loopback demo only; live TLS, firewall, permission-bits, and backup-restore drills deferred to Section 6 authorizations.

## 6. What is NOT in this plan (deferred to named follow-up authorizations)

Each item below is out of scope here and requires its own explicit founder authorization with its own plan plus security review. No package above authorizes any of them.

Live enroll (AUTH-LIVE-ENROLL): any CLINK live enroll on relay shock network or elsewhere, any live relay contact beyond best-effort demo degrade, any operator coordination for relay or node load. Deferred until trusted CLINK version plus provenance plus coordinator record plus kill switch plus success criteria exist.

Kit install (AUTH-KIT-INSTALL): any install of CLINK kits, noble-ciphers beyond WP-BUILD-01 exact pin, or any new dependency, skill, plugin, hook, MCP server, or integration. Each requires Security review plus explicit founder approval per activation.

VPS provisioning (AUTH-VPS-PROVISION): any provisioning, DNS, TLS activation, firewall rules, service-user creation, file-permission changes, Caddy activation, or service enablement. Files only in WP-BUILD-07; execution never.

Issuer-key creation (AUTH-ISSUER-KEY): any generation, import, backup, rotation, or restore of the issuer key or registrar key. No key material is created, exported, or backed up under this plan.

Live money movement (AUTH-LIVE-PAY): any real invoice payment, wallet debit, balance verification against live LNbits, or preimage handling beyond deterministic-mock removal. Mock stays mock until this authorization with small-amount witnessed protocol.

Storm tests (AUTH-STORM-TEST): any load or storm testing of third-party relay or node infrastructure, including hundred-agent enroll storms. Requires operator explicit coordination plus scoped authorization plus success criteria plus kill switch, never riding inside a build package.

## 7. Acceptance criteria (verifiable and falsifiable)

Real-CMAC conformance: RFC 4493 vectors pass under vitest in WP-BUILD-01 and the SHA-256 stub string no longer exists on the issuer path, proven by test log plus grep read. Fails if any vector fails or the stub label remains.

Issuer wiring integrity: init returns identifier plus version only, provision returns non-secret card profile only, scan enforces atomic counter monotonicity with accept plus named deny plus stale on replay, wipe revokes capability plus mandate plus session plus card profile, backup exports wrapped descriptor only — each proven by redacted response captures plus tests. Fails if any payload contains key material or replay is accepted.

Birth wiring integrity: NIP-98 reject on bad event, per-mother 429 on eleventh birth within the hour, Vault-fake store proof, no nsec in response, flags default off — proven by captures plus tests. Fails if any check is bypassed with flags on.

Convergence parity: birthed and manual records pass identical validation through the same preserved actions with zero direct directory writes from birth, proven by parity tests plus grep read. Fails if a direct write path exists.

Consumer guards: fail-closed boot exits non-zero on missing or placeholder secrets, pay without LNbits key returns 503 or equivalent with no mock success, challenge response carries no mock tag field on VPS build, CORS is not allow-all, throttled routes return 429, logs carry no preimage, capability inspect is redacted-only — proven by logs plus captures. Fails if any guard is warning-only or mock success is returned.

Deployment shape: seven new files exist with zero secret values, service names non-root user plus loopback, Caddy shape names health route plus TLS intent, port plan names 7778 plus 7777 plus 3333 plus VPS relay pin plus lane separation — proven by shape tests plus scan. Fails if any value is present or any lane violates the human lane.

Gates: tsc exit 0 and vitest all-pass at every package exit, with log paths recorded. Fails on any non-zero or skipped gate presented as pass.

## 8. Security-review triggers

This plan triggers Security review as a whole and per package WP-BUILD-01 through WP-BUILD-07 for: new crypto dependency with provenance; authentication and NIP-98 paths; tenant and object-access implications of card profiles plus birth records; secrets, custody, PIN-gated release, backup descriptors; payment mock-gating and money integrity; public-route throttling and CORS; agent permission and build-tooling changes via pins plus lockfile; schema or convergence implications (design only, no migration in this plan); infrastructure and deployment shapes. Open Critical findings block release routing. Open High findings require written founder risk acceptance. No risk is accepted in this plan.

## 9. Data, tenant, privacy, and integration impact

No customer data, PII, payment data, or production exports are handled in this plan. Directory effects are design-constrained to preserved actions with identical validation plus domain scoping. StrFry remains best-effort with local in-memory truth as auth source; relay pinned per WP-BUILD-07 shape with no live verification here. PWA integration stays stalled until wired mounts land with the contract semantics in Section 5; the PWA must not code against assumed birth or issuer paths before then. Provider plus relay allow-lists stay fail-closed empty until explicitly supplied under future authorization.

## 10. Migration, rollback, observability, health-check

No migration is in scope; any future schema change requires an ADR plus separate authorization. Rollback per package is stated in Section 5 and is file-revert plus gate re-run, with no production state to restore because no deploy occurs. Observability requirements for future implementation: redacted logging only (prefixes, never content or secrets, no preimage), health route without auth returning liveness plus version plus registrar pubkey prefix only, capability plus mandate plus session plus intent plus receipt logs with 8-character prefixes, degraded relay behavior never blocking auth decisions. Health-check requirement: unauthenticated GET /health plus bearer-gated inspect routes, carried into the Caddy shape as files only.

## 11. Deployment requirement and authorization need

No deployment, merge to production branches, migration, or production configuration change is authorized by this plan. Deployment artifacts are files only. Any future deploy requires a valid Founder Deployment Authorization matching exact artifact, environment, scope, and window, plus closed or accepted findings, plus the Section 12-style ceremony evidence from the security assessment performed under its own instruction. Work state after this plan is Ready for Implementation only when the founder records scope approval plus Security review of the plan; the Engineering Lead never moves work into Deploying.

## 12. Assumptions

Founder authorization in the current task covers plan drafting only with read-only assessment reads plus three public read-only clones and no other live contact. The engineering assessment gate outputs (tsc 0, 85 vitest passes) are taken as baselines extended, not re-proved here. The security assessment finding severities and line evidence are taken as constraints, not re-audited here. The Bot-Mother review naming plus convergence rule is taken as the directory authority. Shocknet clones are API-shape references only and confer no trust, version acceptance, or provenance for any kit. No assumption is made about .env contents, VPS relay or node or DNS or TLS state, hardware NFC behavior, or live balances.

## 13. Requires Verification

Gate re-runs (tsc, vitest, dependency count, invariants) under future authorizations with output paths attached. Noble-ciphers exact-version provenance plus SCA plus secret-scan plus SAST coverage. Real-CMAC hardware scan accept plus replay reject against real tags. Tap-plus-PIN signing through the bunker against hardware. Backup restore to a new tag drill. Threshold plus revoke across birthed shares. Directory mirror parity between birthed and manual records once wired. Birth rate-limit plus replay behavior once wired. VPS relay plus node plus DNS plus TLS plus firewall plus service-user plus permission-bits plus key-backup evidence. README provenance paths and live-wp04-test.mjs contents. Git index staged-add delta noted in the engineering assessment pending steward inspection. Every item carries Requires Verification until run under authorization with evidence attached.

## 14. Risks, blockers, dependencies

Unbacked-up tree with bearer-bearing env beside code and no boundary commit yet remains the largest ongoing risk; this plan creates no preserve artifact and performs no commit, so the risk is carried, not remediated, until the founder authorizes remote details plus first-commit scope separately. Caret float on money-adjacent deps persists until WP-BUILD-06 pins land. In-memory stores bound the tree to single-instance demo until persistence is designed under a future authorization. Mock-degraded pay plus balance assumptions must never be mistaken for funds verification. Live-capable script plus placeholder bridge, relay, and Bot-Mother destinations remain deferred external-action risks. Sequencing dependency: 01 before 03, 02 before 03 and 04, 03 and 04 before 05, 05 before 06 verification of wired guards, 06 before 07 readiness review. Parallel work on the same files across packages is prohibited without defined merge order; packages run strictly in order.

## 15. Recommended next action

Founder approves or amends this build plan in its staged order, records scope approval for WP-BUILD-01 plus WP-BUILD-02 first if incremental value is wanted (crypto plus Vault before any wiring), and routes the approved plan to the Security Agent for plan-level review before any implementation dispatch. Then authorize implementation packages one change-group at a time with checkpoint mandates, keeping live enroll, kit installs beyond the WP-BUILD-01 pin, VPS provisioning, issuer-key creation, live money movement, and storm tests behind their named follow-up authorizations in Section 6.

Founder approval required: Yes for this plan, for every package start, for the noble-ciphers exact version, for Vault path conventions, for flag defaults and any flag flip, for any new dependency or kit, for any Vault backend or provisioning, and for any live, load, or money contact.

## 16. Commit evidence, mutation report, deletion and preserve disposition, modality

Commit evidence: no commit (plan only; build awaits plan approval plus security review of the plan). No git add, commit, remote add, or push ran in this session. Mutation report: no file in C:\Users\ov1kn\satnamd or C:\Users\ov1kn\Documents\satnam-v0.2 was edited, added, or deleted. Fetched reference code in C:\Users\ov1kn\AppData\Local\Temp\opencode\satnam-refs\ was cloned read-only and never installed, imported, or executed. The sole writes are this plan artifact and the checkpoint file in the planning folder. Deletion disposition: N/A because nothing was deleted, removed, hidden, or quarantined. Preserve artifact: N/A because no preserve artifact was created here and the satnamd tree itself remains unbacked-up as stated in risks. Modality: text-only Tier 0. No image, screenshot, chart, diagram, or video source was used. No vision model was invoked.

## 17. Findability footer

File existence: this artifact exists at C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-satnamd-build-plan.md (confirmed by successful write). Checkpoint exists at C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\checkpoint-wp-build-plan-2026-09-28.md (written first, session id wp-build-plan-2026-09-28, plan id 28-plan-n424-mfa-lnbits-removal). Grep round-trip: search for marker WP-SATNAMD-BUILD-PLAN-2026-09-28 in the plan folder returned matches in this file (marker line plus this footer line — one grep round-trip completed and recorded here).

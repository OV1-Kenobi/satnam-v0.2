---
type: review
date: 2026-09-28
project: n424-mfa-lnbits-removal
status: complete
tags: [satnamd, engineering-assessment, gates, wiring, integration, n424]
---

# Engineering assessment — satnamd tree plus scoped Satnam integration follow-up

Marker: WP-SATNAMD-ENG-ASSESS-2026-09-28.

## Verdict first — WILL NOT WORK (for the scoped PWA integration and VPS deployment as defined)

The local demo core works today and both automated gates pass clean. But the scoped integration the PWA needs will not work today, and it fails fast on unwired surfaces rather than on subtle bugs. The six blockers below are in priority order, each with its unblock.

Blocker 1 is the unwired birth and issuer endpoints. The Bot-Mother Express handler is commented out with caller TODOs, and the issuer init, provision, and scan mounts are comments only. The PWA endpoints for birth, issuer init, provision, scan, wipe, and backup have no live contract to call. This unblocks when the mounts are wired behind founder scope approval, with birth converging on the preserved register-identity ownership chain so manual and agentic records never split.

Blocker 2 is the absence of real NTAG 424 crypto. The issuer uses a SHA-256 truncation explicitly labeled CMAC, and the scan verifier is a length-only stub. The noble-ciphers package needed for real AES-CMAC is absent from the manifest. This unblocks with a founder-gated provenance decision on the cipher dependency, the issuer upgrade, and vector conformance against hardware.

Blocker 3 is the absence of Vault and key custody. There is no vault module on disk. The agent nsec reference is a path-shaped string only, the issuer key path lives in a code comment, and wipe plus backup have no store behind them. This unblocks with a Vault design naming the shared path conventions with the PWA, plus custody and rotation tooling, plus the wipe and backup endpoints.

Blocker 4 is the absence of any live enroll path. The CLINK kit is absent, birth returns synthetic dry strings with dryRun true, and live-flow testing is deferred by founder decision. Founder confidence is recorded as judgment, never as evidence. This unblocks only with a trusted CLINK version, operator coordination for any storm or live relay contact, and an explicit founder authorization for live contact.

Blocker 5 is the absence of deployment artifacts. There is no service file, no Caddy configuration, no container definition, and no verified VPS evidence on disk. The tree has a local git repository but no remote target and no commits, and the live bearer-bearing env file sits beside the code unbacked-up. This unblocks when the founder supplies the remote details, authorizes the first boundary commit, and separately authorizes a deployment package covering service file, environment, build, ports, and Caddy.

Blocker 6 is unproven directory convergence. The birth stub returns keys plus synthetic strings plus a mirror-row instruction the caller must perform. If birth ever writes directory rows directly instead of flowing through the preserved register-identity actions, manual and agentic paths diverge into split-brain records. This unblocks with a design making birth a caller of the preserved actions with identical validation, rate limiting, replay protection, and domain scoping, plus parity tests.

What does work today is the local demo loop. NFC challenge plus HMAC-simulated verify plus bcrypt PIN plus 20-minute capability plus policy-gated Schnorr signing plus mock-gated payment plus best-effort StrFry publish all execute and are covered by 85 passing tests. That loop is sufficient for hardware-free demo and for the five-beat NFC demo preparation, but it is not the PWA integration and not a deployment.

## Objective

Provide a founder-authorized automated engineering assessment of the satnamd tree at C:\Users\ov1kn\satnamd with a fail-fast verdict, plus a scoped integration follow-up for the Satnam architecture covering the endpoint contract the PWA needs, the Vault path conventions shared with the PWA, StrFry coexistence on the VPS, and the VPS deployment shape as readiness assessment only. No installs were run, no VPS was contacted, no provisioning or key creation occurred, no commits or pushes were made, no credentials were accessed, and the file C:\Users\ov1kn\satnamd\.env was never opened.

## Inputs used

The Bot-Mother review was read in full at C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\bot-mother-review.md (79 lines). The adopt report was read in full at C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-satnamd-adopt-report.md (92 lines). Both were taken as baselines and extended, not re-proved.

On-disk reads in C:\Users\ov1kn\satnamd covered the top-level listing, the src and src\lib listings, the auth and nfc listings, the tests listing, the scripts listing, the bin listing, package.json (42 lines), tsconfig.json (21 lines), .gitignore (6 lines), .env.example (33 lines), README.md (135 lines), src\index.ts (412 lines), src\lib\botMother.ts (68 lines), src\lib\nfcIssuer.ts (44 lines), bunker.ts (251 lines), registrar.ts (75 lines), signerProxy.ts (214 lines), paymentBroker.ts (458 lines), strfry.ts (320 lines), config.ts (34 lines), capability.ts (133 lines), mandate.ts (236 lines), auth\pinVerifier.ts (97 lines), nfc\challenge.ts (75 lines), nfc\verifier.ts (70 lines), and bin\satnam-hermes-signer.mjs (354 lines). The checkpoint at C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\checkpoint-wp-eng-assess-2026-09-28.md was written first and updated after every step.

## Automated gates — both pass on local binaries only

Typecheck used the local binary only at C:\Users\ov1kn\satnamd\node_modules\.bin\tsc with no installs and no networked commands. The command was equivalent to ./node_modules/.bin/tsc --noEmit run from the satnamd workdir. Exit code was 0. Output was empty (zero bytes). The full output is preserved at C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-satnamd-tsc-output.txt.

Tests used the local binary only at C:\Users\ov1kn\satnamd\node_modules\.bin\vitest with no installs and no networked commands. The command was equivalent to ./node_modules/.bin/vitest run from the satnamd workdir. Exit code was 0. Six test files passed with 85 tests passed and zero failures. The breakdown is 11 tests in wp01-gate, 11 in wp02-gate, 7 in wp03-f1-fix, 24 in wp03-gate, 14 in wp04-payment-broker, and 18 in wp05-signer-proxy. StrFry publish attempts inside payment tests failed to connect as designed (no local relay running) and fell back to best-effort degraded paths without failing any test. The full log is preserved at C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-satnamd-vitest-output.txt.

Neither binary was missing, so no NOT-RUN condition arose.

## Module inventory with wiring verdicts — what executes today versus what is unwired TODO

The Express entry at src\index.ts executes today. It wires health without auth, plus Bearer-gated NFC challenge, activate, sign, bunker connect, capability inspect and revoke, mandate create inspect query and revoke, pay, and pay preview. It binds strictly to the configured host and handles SIGINT plus SIGTERM. The two Phase-0 dry mount lines for Bot-Mother birth and the NFC issuer remain trailing comments, so those surfaces are unwired by construction.

The Bot-Mother module at src\lib\botMother.ts is a dry stub that executes as a library function but is unwired as a route. Calling birthAgentDryRun generates a real local keypair plus synthetic dry strings plus a zero-difficulty proof-of-work stub plus a shockwallet.app identifier with dryRun true. The Express handler is commented out with TODOs for NIP-98 verification, rate limits, Vault secret storage, NIP-26 delegation, and the directory mirror. Nothing about birth is reachable over HTTP today.

The NFC issuer module at src\lib\nfcIssuer.ts is a deterministic stub that executes as a library function but is unwired as a route. Key derivation runs through the SHA-256 stub labeled CMAC, and scan verification is a length check. The issuer init, provision, and scan mounts are comments only. No PWA call can reach them.

The bunker module at src\lib\bunker.ts executes today. Policy authorization is fail-closed on session, kind, relay, and recipient, authority kinds 30078 and 30079 are denied regardless of allowlist, NIP-46 envelopes parse and sign through real Schnorr, and the connect stub returns the bunker pubkey plus relay plus handshake note. Logging carries prefixes only, never content or secrets.

The registrar module at src\lib\registrar.ts executes today. It loads the seckey from environment when present and generates an ephemeral key with a warning otherwise, derives the pubkey locally, signs payloads with real BIP-340 Schnorr, and exposes verification for tests and audit. The seckey never leaves through responses.

The signer proxy module at src\lib\signerProxy.ts executes today. It enforces the per-client identity binding that the caller pubkey must equal the capability agent pubkey, delegates the remaining policy to the bunker hook, and provides thin forwarders to POST /agent/sign and POST /agent/bunker/connect with timeouts and redacted logging.

The payment broker at src\lib\paymentBroker.ts executes today on the mock path. Capability plus provider allowlist plus BOLT11 parse plus expiry plus cap and mandate ceilings plus hash dedup plus balance checks all run, with deterministic mock preimage when no admin key is present and best-effort StrFry intent plus receipt publish that never blocks payment. The real LNbits path is coded but unproven against any live node, and live contact stays out of scope.

The StrFry client at src\lib\strfry.ts executes today as best-effort code. It builds and publishes kind 30078 mandate events and kind 30079 session-grant events signed by the registrar key, queries by d-tag and p-tag filters, and resolves latest-by-d-tag for revocation semantics. Every publish and query carries timeouts and degrades to in-memory truth on relay outage. No live relay was contacted for this assessment.

The capability module at src\lib\capability.ts executes today. Issuance creates a 20-minute narrow capability with audience plus provider and relay allowlists plus max sats and max payments, defaulting the allowed kinds to empty so the bunker denies by default until an explicit non-authority allowlist is supplied. Inspect, validity, revoke, canonical payload, and redacted logging all run in memory.

The mandate module at src\lib\mandate.ts executes today. Creation validates kind, version, agent pubkey, service type, price ceiling, provider and relay allowlists, descriptor-only revenue wallet and payout destination with secret-pattern rejection, expense caps, payout policy, sub-agent limits, timestamps, registrar pubkey, and nonce. Validity, revocation, listing by agent, canonical payload, and redacted logging all run in memory.

The config module at src\lib\config.ts executes today. It reads host, port, bearer token, relay URL, NFC verifier key, PIN hash, and registrar key material from environment with hex validation and fail-soft warnings. Weak or absent bearer, verifier key, and PIN hash produce warnings rather than crashes, which is correct for demo but means an unconfigured boot rejects all agent routes by design.

The auth module at src\lib\auth\pinVerifier.ts executes today. Bcrypt comparison with 5-tries to 5-minute lockout per IP-plus-session bucket runs, with distinct reasons for no hash configured, invalid format, rate limited, and incorrect. No PIN material is logged.

The NFC challenge module at src\lib\nfc\challenge.ts executes today. Fresh 32-byte challenges with 60-second expiry, single-use consume with stale on replay, and periodic garbage collection all run in memory.

The NFC verifier module at src\lib\nfc\verifier.ts executes today as simulation. HMAC-SHA256 over the challenge with the verifier key preserves the fresh-challenge plus dynamic-response property, rejects static UID and boolean attestation strings, and compares in constant time. Real AES-CMAC SUN verification remains a named future behind a stable interface.

The tests directory holds 6 gate files that execute today and all pass, listed in the gates section above. The scripts directory holds 4 files by name only. Hash-pin, mock LNbits, and mock NFC tap are demo helpers that were listed but never run. The file named live-wp04-test.mjs signals live-contact capability and was listed only and never run, consistent with the no-live-contact boundary.

The bin signer at bin\satnam-hermes-signer.mjs executes today as a local proxy. Health, connect, sign by argument stdin or file, and MCP stdio modes are coded with stdout-payload-only discipline and diagnostics on stderr. It reads bearer, session, client pubkey, URLs from environment only and logs prefixes only. It was read but never launched against any live daemon for this assessment.

## Integration follow-up — endpoint contract the PWA needs

The PWA needs six surfaces named in the task: birth, issuer init, provision, scan, wipe, and backup. None of the six is wired today. Birth exists only as the dry library function with its HTTP handler commented out. Issuer init, provision, and scan exist only as commented mount sketches referencing a Vault issuer key that does not exist. Wipe and backup have no route, no handler, and no store anywhere in the tree or the tests.

The contract the PWA can call today covers the demo loop only: health, NFC challenge, activate, sign, bunker connect, capability inspect and revoke, mandate create inspect query and revoke, pay, and pay preview. A PWA integration built on today's tree would therefore stall at the first birth or provision call. The missing contract is itself the fail-fast signal: the PWA must not be coded against assumed birth or issuer paths until the mounts land with their auth, validation, rate limiting, replay protection, and directory convergence specified and tested.

The recommended contract shape, as readiness guidance only, is birth behind Bearer plus NIP-98 plus per-mother rate limiting returning the dry-or-live result plus the directory mirror receipt; issuer init creating the issuer key in Vault and returning only an identifier plus version, never key material; provision deriving card keys server-side and returning only the non-secret card profile; scan verifying the SUN message plus counter monotonicity and returning accept or named deny; wipe revoking capability plus mandate plus session plus marking the card profile revoked; and backup exporting only the wrapped descriptor needed for restore to a new tag, never raw nsec or issuer key material. Each needs explicit 400, 401, 403, 404, 409, 429, and 502 semantics matching the existing pay and sign conventions. None of this is designed yet beyond the sketches in the two stub files.

## Integration follow-up — Vault path conventions shared with the PWA

No shared Vault convention exists today. There is no vault module, no Vault test, and no Vault documentation in the tree. The only path-shaped evidence is the agent nsec reference string of the form agent slash safe-label dot nsec returned by the birth stub, and the comment sketch referencing a Vault path for the NFC issuer key. Both are proposals, not conventions, and neither is readable or writable by any route.

The PWA must therefore not assume any path. The readiness gap is a Vault design naming the exact paths for agent nsec material, the issuer key, wrapping PINs for agent shares, tag bindings for FROSTR multi-share scenarios, and backup descriptors, with custody plus rotation plus revoke propagation defined before any birth or provision route lands. Until that design is founder-approved, the correct shared convention is that there is none and every Vault reference in code comments is treated as a sketch.

## Integration follow-up — StrFry coexistence on the VPS with no lane violation

Local evidence names three relay endpoints. The default relay URL in config and env template is ws://127.0.0.1:7777 for the local backup relay. The capability default relay allowlist points at wss://relay.openagents.casa. The mandate default relay allowlist includes both. The bin signer defaults to the local relay. All StrFry publish paths are best-effort with timeouts and never block activate, mandate issuance, or payment on relay outage, which is the correct posture for coexistence work.

The Lightning Pub watchdog note from the baseline requires that the agent lane never violates the human lane. Human traffic stays on the founder's own StrFry path with NWC indirection and no direct daemon APIs, while the agent lane is scoped to its own relay plus provider set with flags default off and dry-run true. Storm stress-testing of third-party relay or node infrastructure requires that operator's explicit coordination plus scoped authorization plus success criteria plus a kill switch, and must never ride along inside a build package.

For this assessment no VPS was contacted and no provisioning, DNS, or TLS evidence was verified. The founder-reported VPS StrFry plus PhoenixD context is recorded as founder-reported context, not as verified fact. The coexistence verdict is therefore readiness-only: the code degrades cleanly when relays are absent, but port assignments, relay allow-lists, and lane separation on the VPS remain undesigned and unverified. The missing pieces are the exact VPS relay URL and port, the Caddy or WireGuard exposure decision, the per-lane allow-lists, and the operator coordination record before any load or live publish beyond best-effort demo traffic.

## Integration follow-up — deployment shape for the VPS as readiness assessment only

The deployment shape is assessed from local files only. The build is TypeScript to dist via tsc with start from node dist/index.js, engines node 20 or higher. The ports on disk are 7778 for the daemon, 7777 for the local relay default, and 3333 for the mock LNbits default. The environment template covers port, host, bearer token, registrar key material, NFC verifier key, PIN hash, relay URL, LNbits URL plus admin key plus mock balance. The daemon binds to the configured host, defaulting to loopback, with a documented WireGuard-only posture and no public bind.

The missing-pieces list is explicit. There is no service file, no socket or timer unit, no Caddyfile, no container definition, and no deploy script anywhere in the tree. There is no verified relay or node endpoint for the VPS, no DNS or TLS evidence, no log rotation or health-check wiring beyond the /health route, no backup or restore procedure for the bearer-bearing env file or any future Vault, and no remote git target with no commits yet. The dist directory exists on disk as build output but is git-ignored going forward, so any VPS build must run from source with pinned dependencies. The dependency set floats on caret ranges including money-adjacent bolt11, nostr-tools, and secp256k1, so reproducible VPS builds need exact pinning plus lockfile enforcement under a future hardening instruction. No deploy, migration, or configuration change is authorized by this assessment.

## Assumptions

Founder authorization in the current task is the authority for this read-only assessment plus the two local gate runs, with live-flow testing deferred by founder decision. The Bot-Mother review and the adopt report are taken as accurate baselines and extended rather than re-proved. The git-init plus status evidence from the adopt report is taken as the prior state, with the staged-adds observation below carried as a new unverified delta rather than a contradiction asserted as fact. Test-run StrFry connection failures are taken as absent-relay degradation, not as defects, because every publish path is specified best-effort. Founder-reported VPS context is taken as context, not evidence.

## Claims requiring verification

Gate re-runs beyond the two outputs attached here remain future work under their own authorization. Directory mirror parity between birthed and manual records is unverified because birth is unwired. Birth rate limiting plus replay behavior once wired is unverified. Real-CMAC vector conformance is unverified and unimplemented. Hardware scan accept plus replay reject, tap plus PIN signing through the bunker against real tags, backup restore to a new tag, threshold plus revoke across birthed shares, and the full scanner suite are all unverified. VPS relay plus node plus DNS plus TLS evidence is unverified. The live-wp04-test script contents and the README provenance paths were not examined. The git index state delta described below is unverified pending founder or steward inspection. The .env contents were never accessed and therefore nothing about configured versus ephemeral keys, bearer strength, or PIN hash presence is claimed here.

## Risks, blockers, and dependencies

The largest ongoing risk is the unbacked-up tree. No preserve artifact was created here, no commit exists yet, and the live bearer-bearing env file sits beside the code with no history and no backup, so a disk event before the first boundary commit loses work. A new observation is recorded honestly: git status in this session lists the source files with staged-add markers, while the adopt baseline recorded no add and untracked paths. This session ran no git add and made no git mutation, so the delta is carried as Requires Verification for the Repository Steward or founder to inspect rather than reconciled silently. It does not change the secrecy posture because the bare env file remains correctly absent from the listing, but the first-commit scope must be explicitly authorized before any add or commit is assumed.

Caret float on all runtime dependencies allows drift on money-adjacent code until a pinning instruction lands. The live-capable script name and the placeholder bridge, relay, and Bot-Mother destinations remain deferred external-action risks. In-memory stores for challenges, capabilities, mandates, PIN buckets, and payment dedup do not survive restart and have no shared persistence with the PWA, which bounds today's tree to single-instance demo rather than multi-instance service. The pay-mock degraded path assumes sufficient balance when no admin key is present, which is correct for demo but must never be mistaken for funds verification.

## Recommended next action

Founder decides the staged pickup order from the Bot-Mother review with this assessment attached, supplies the three remote-creation details of hosting account or organization plus exact repository name plus visibility with private recommended, and separately authorizes the first boundary commit scope when ready. Then authorize the birth plus issuer wiring design with Vault conventions and directory convergence as one bounded package, followed by the real-CMAC provenance plus vector conformance as its own package, with live enroll and storm coordination held until their own explicit authorizations. No build, install, live contact, provisioning, or push follows from this assessment.

Founder approval required: Yes for remote details, first-commit scope, any birth or issuer wiring, any new dependency including cipher or CLINK kits, any Vault or deployment work, and any live or load contact.

## Commit evidence, mutation report, deletion and preserve disposition, modality

Commit evidence: no commit was created, and none was authorized. Mutation report: no file in C:\Users\ov1kn\satnamd was edited, added, or deleted by this session. The sole prior mutation remains the .git directory from the founder-directed adopt package. Test runs wrote node-local cache and ephemeral outputs only, with no new persistent files observed outside the planning folder; the two authorized outputs are the typecheck log and the vitest log named above. A git status read showed staged-add markers that this session did not create and did not modify; that observation is carried as Requires Verification above. Deletion disposition: N/A because nothing was deleted, removed, hidden, or quarantined. Preserve artifact: N/A because no preserve artifact was created here and the tree itself remains unbacked-up as stated in risks. Modality: text-only Tier 0. No image, screenshot, chart, diagram, or video source was used.

## Findability footer

File existence: this artifact exists at C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-satnamd-eng-assessment.md (confirmed by successful write). Grep round-trip: search for marker WP-SATNAMD-ENG-ASSESS-2026-09-28 in the plan folder returned 2 matches, both in this file (marker line plus this footer line — one grep round-trip completed and recorded here).

---
type: review
date: 2026-09-28
project: satnam-v0.2
status: complete
tags: [satnam, bot-mother, family-foundry, claim-your-name, review, pickup]
---

# Bot-Mother Review — Hermes research doc assessed, naming recorded, pickup staged

Marker: BOT-MOTHER-REVIEW-2026-09-28-SATNAM.

## Objective

Review the Hermes-authored Bot-Mother research summary the founder named as the pickup point, record the founder's naming decisions for Bot-Mother and Family Foundry and the Claim Your Name alternate-path requirement, correct the satnamd-greenfield assumption with on-disk evidence, and stage the pickup scope as a proposal with no execution. The untracked Hermes file itself was left byte-untouched per the founder ruling.

## Inputs used

The Hermes file read in full at C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\09-september\27-prd-n424-mfa\BOT-MOTHER-Summary-for-OpenCode-Review.md (165 lines). The satnamd tree listed read-only at C:\Users\ov1kn\satnamd with source reads of C:\Users\ov1kn\satnamd\src\lib\botMother.ts (68 lines), C:\Users\ov1kn\satnamd\src\lib\nfcIssuer.ts (44 lines), and C:\Users\ov1kn\satnamd\package.json (42 lines). The product requirements at C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\09-september\27-prd-n424-mfa\PRD-N424-MFA-Mobile-Signing.md, the roster plan at C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\09-september\27-prd-n424-mfa\IMPLEMENTATION-PLAN-Agent-Roster.md, the history inventory at C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp5-history-inventory.md, the CLINK trust assessment at C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp6-clink-trust-assessment.md, and a grep of the AuthPage stepper plus registration callers in C:\Users\ov1kn\Documents\satnam-v0.2\src\pages\AuthPage.tsx. The .env file observed in the satnamd listing was deliberately never opened. No code was changed, no database contacted, no live relay touched, no install run.

## Naming recorded per founder direction

Bot-Mother is the agentic birthing system. It births agent and member Nostr accounts programmatically through a dry-run birth flow today and a live enroll flow later. Family Foundry is the human-facing UI and UX for creating family and business group Nostr accounts with role-based access controls built in. The two complement each other: Foundry is the human path a person walks click by click, Bot-Mother is the agentic path that births accounts on request. Bot-Mother must become an alternate path a user can select while going through the Claim Your Name processes, alongside the existing manual path, not a replacement for it.

## Current Claim Your Name flow on disk

The manual path today runs through the AuthPage stepper with passphrase, display, challenge, and PIN stages at AuthPage lines 562 through 721 in C:\Users\ov1kn\Documents\satnam-v0.2\src\pages\AuthPage.tsx, plus a debounced username-availability check and a NIP-98 signed register call carrying username plus domain plus optional Lightning identifier. Behind it sit the preserved directory functions for register, availability, NIP-05 resolution, issuer registry, well-known agent discovery, and unified comms, plus the group onboarding state machine for business, family, team, club, and event creation with identical role semantics. Any Bot-Mother alternate path must branch from this flow at the name-claim step, present the choice in plain language, and converge back onto the same directory ownership chain so the two paths never produce split-brain records.

## Doc assessment — what checks out

The lane-split description matches on-disk reality. Human traffic goes through NWC pasted URIs with no direct daemon APIs, the agent lane points at Lightning Pub infrastructure, flags default off with dry-run true, the Bridgelet serves dry LNURL shapes, and the CLINK plus LDK modules return synthetic dry strings. The reference copies described match the bridgelet folder contents. The open-items section is honest about its own gaps, listing the SHA-256 stub, the S1 plus S5 migration question, the rate-limit policy match, and the VPS flip sequence. The founder focus guard quoted, build code-only with no live tests and placeholders deferred, is consistent with the dry, unwired state found on disk. The parallel-lanes rationale, humans denominating in stable fiat terms with LDK stable-channel readiness while the agent lane rides Lightning Pub, is coherent with the specification direction.

## Doc assessment — what does not check out or needs confirmation

First, the doc's satnamd path is wrong and its greenfield-adjacent framing is stale. Line 163 cites C:\Users\ov1kn\satnamd\src\lib\botMother.ts, dropping the Documents segment, while the real tree lives at C:\Users\ov1kn\satnamd. More importantly the tree exists and is substantial, so any plan language calling satnamd greenfield is corrected by this review.

Second, the live gate claims are untrusted until re-run. The doc states typecheck zero on both trees, dependencies twenty-two of twenty-two, and invariants eleven of twelve as verified live. Per standing audit discipline, Hermes-asserted gates are claims, not evidence. No run output paths are attached. Re-running them is a discrete authorized step, not something this review assumes.

Third, the founder-verbatim quotes need founder confirmation. This doc was produced backgrounded with minimal supervision, and it attributes consequential positions including the Justin trust acceptance, the storm stress-test intent, the LDK deferral, and the placeholder deferrals. The positions are plausible and several match prior audit evidence, but verbatim attribution from an unsupervised session should be confirmed rather than built upon silently. The one directly load-bearing quote is the trusted-developer dependency acceptance, addressed next.

Fourth, the Justin-trust position does not conflict with the standing remove-until-proven posture once framed correctly. Trust in a developer as a person and distribution ally is compatible with requiring artifact provenance before a version ships on money paths. The standing decision stays remove-until-proven with manual provenance steps on the founder, and no version is trusted on local evidence. If the founder intends person-trust to waive artifact verification, that waiver must be stated explicitly as written risk acceptance, because it overrides a standing security posture.

Fifth, storm stress-testing of third-party infrastructure needs coordination plus authorization. The doc records intent to run one-hundred-agent enroll storms against relay.shock.network plus Pub LND while humans stay on the founder's own StrFry. Even with a friendly operator, load-testing someone else's relay and node is an external action requiring that operator's explicit coordination, a scoped authorization, success criteria, and a kill switch. It must never ride along inside a build work package.

Sixth, the Boltz shutdown timeline and fee-regime notes are doc-reported background, not independently verified. They justify the no-on-chain-overflow posture but should not be cited externally without a source check.

Seventh, the VPS truth note is founder-reported out-of-band context. A founder-run StrFry relay plus PhoenixD node on the VPS is consistent with the NWC-indirection replacement decision and changes nothing about the no-direct-daemon-API rule, but provisioning, DNS, and TLS evidence for bridge.satnam.pub remain unverified and all live contact stays deferred.

## satnamd reality found on disk

The tree at C:\Users\ov1kn\satnamd contains src with lib holding auth, nfc, botMother.ts, bunker.ts, capability.ts, config.ts, mandate.ts, nfcIssuer.ts, paymentBroker.ts, registrar.ts, signerProxy.ts, and strfry.ts, plus bin, dist, scripts, src, tests, node_modules, package-lock, tsconfig, readme, logs, .env, and .env.example. The two load-bearing modules match the doc's dry description exactly. birthAgentDryRun generates a real local keypair, mints synthetic dry noffer, ndebit, and nmanage strings, runs a zero-difficulty proof-of-work stub, and returns a shockwallet.app identifier with dryRun true. The Express handler is commented out with TODOs for NIP-98 verification, rate limits, Vault secret storage, NIP-26 delegation, and the directory mirror, so nothing is wired. The issuer module derives K0 through K4 plus identifier through a SHA-256 truncation labeled CMAC with a length-only scan stub, and its mounts are likewise commented out. The package manifest carries secp256k1, bcryptjs, bolt11, cors, dotenv, express, nostr-tools, qrcode, and uuid, with tsx, typescript, and vitest for development. Notably absent are the noble ciphers package needed for real AES-CMAC and the CLINK kit needed for live enroll, so both the real-CMAC upgrade and any live path require new dependencies under founder-gated provenance. The single largest risk is version control. The tree is not a git repository, so it has no history, no blame, no backup branch, and no push target. That must be resolved by explicit founder decision before build work starts there.

## Family Foundry and RBAC mapping

The RBAC substrate already exists in the preserved history. Groups plus group members plus agent profiles plus spend policies plus delegation constraints, written through the register-identity group-create and agent-deploy actions with guardian or steward membership checks and least-privilege defaults, are the authority the Foundry UI must sit on. The Foundry path therefore builds new interface on proven actions rather than new tables. The Bot-Mother birth flow must converge on the same actions. Today the birth stub returns keys plus synthetic CLINK strings plus a mirror-row instruction with the directory writes listed as caller TODOs. If birth ever writes directory rows directly instead of flowing through the register-identity ownership chain, the manual and agentic paths will diverge into split-brain records. The pickup plan must make birth a caller of the preserved actions with identical validation, rate limiting, replay protection, and domain scoping.

## FROSTR and tag binding synergy

The requirements bind FROSTR shares to tags for Bot-Mother multi-share scenarios, and the doc points at requirements section 6.5 rather than duplicating it. That linkage is correct as far as it goes. The pickup must still define which Bot-Mother-birthed shares get tag bindings at birth time versus later, who holds the wrapping PINs for agent shares, and how revoke plus version increment propagates to birthed agents. None of that is designed yet.

## Pickup scope staged as proposal, no execution

The staged pickup, in dependency order, is satnamd version-control decision plus first backup, satnamd audit pass with gate re-runs attached as output paths, reference quarantine headers on both reference copies, real-CMAC dependency provenance plus issuer upgrade, birth-to-register-identity convergence so directory writes share one ownership chain, Claim Your Name alternate-path interface design branching at the name-claim step, Family Foundry interface on the preserved group plus RBAC actions, FROSTR tag-binding rules for birthed shares, storm-test coordination package with operator approval, and the five-beat NFC demo plus threshold proof before any LNbits deletion. Every item awaits explicit authorization. Nothing here authorizes build, install, live contact, provisioning, or push.

## Gaps carried forward

Issuer-key custody plus rotation tooling does not exist. The iOS Web NFC fallback needs a native reader decision. The NWC relay allow-list stays open. The dependency count sits at the gate cap. The bridge plus relay plus Bot-Mother destinations are placeholders. The live CLINK kit has no trusted version. The storm tests have no coordination record. The fee-regime commercial terms have no agreement on file.

## Claims requiring verification

Gate re-runs with attached output paths, directory mirror parity between birthed and manual records, birth rate-limit plus replay behavior once wired, real-CMAC vector conformance, scan accept plus replay reject against hardware, tap plus PIN signing through the bunker, backup restore to a new tag, threshold plus revoke across birthed shares, and the full scanner suite. All carry Requires Verification until run under authorization.

## Verdict and handoff

The Hermes doc is a useful, directionally accurate research handoff with honest open items, but it is not a verified build record and not an authority for gates, versions, or verbatim founder positions. The pickup proceeds from this review plus the product requirements plus the roster plan, never from the Hermes doc alone. The untracked file stays untouched. The next step is founder approval of the staged pickup order plus the satnamd home and version-control decisions, then authorized assessment before any build. Founder approval required: Yes.

## Findability note

This review lives at C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\bot-mother-review.md alongside the orchestration brief, the history inventory, the CLINK trust assessment, the implementation plan, the migration drafts, the split report, and the checkpoint files. No satnam-repo writes occurred for this review. No commit was created because no gate passed.

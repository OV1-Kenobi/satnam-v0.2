---
type: plan
date: 2026-09-28
project: satnam-v0.2
status: awaiting-founder-approval
tags: [satnam, n424, implementation, lnbits-removal, clink, plan]
---

# Implementation Plan — N424 MFA + LNbits removal (DB → backend → frontend → FROSTR → terminal)

## Objective

Deliver the LNbits-free N424 physical MFA tag workflow per the satnam product requirements, preserve the historical manual account-creation automation without rebuilding it, enforce LNbits off now and delete it later only after the NFC workflow proves five acceptance beats without LNbits, settle the NFC barrel by restoring it now and deprecating old surfaces only after the new path verifies, and keep the CLINK kit out until an exact version is proven and accepted. This plan is reviewable only. No code is changed by this plan. No migration is applied. No install runs. No live contact occurs. Every build step below requires a separate founder authorization before execution.

Product authority is the satnam requirements at C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\09-september\27-prd-n424-mfa\PRD-N424-MFA-Mobile-Signing.md and the roster order at C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\09-september\27-prd-n424-mfa\IMPLEMENTATION-PLAN-Agent-Roster.md, with user guidance from the four persona scripts at C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\09-september\27-prd-n424-mfa\Explainer-Videos-4-Personas\01-Alice-Solo-Sovereign-Script-Storyboard.md and 02-Bob-Family-Guardian-Script-Storyboard.md and 03-Carol-Group-Steward-Script-Storyboard.md and 04-Dan-Counter-Terminal-Script-Storyboard.md. Evidence base is the history inventory at C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp5-history-inventory.md and the CLINK trust assessment at C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp6-clink-trust-assessment.md and the prior audit at C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\27-review-satnam-v02-hermes-audit\founder-review-satnam-v02-hermes-audit.md.

## Prerequisites (founder-gated, in order)

- Push stays blocked on all seven commits at HEAD ad39d7a. No push subset exists until the split plus fix loop plus re-verification pass.
- Whitespace split authorized with a named backup first. On a fresh branch from origin/master at 24c50d1, re-apply only the forty-two real files, recommit in small logical commits, verify with whitespace-ignored diff that no whitespace-only file remains. The backup branch or tag pointing at ad39d7a is created first under explicit instruction. Example backup name to approve is preserve/satnam-seven-stack-2026-09-28. No history rewrite of the remote ever occurs.
- CLINK kit stays remove-until-proven. The caret line at package.json line 41 in C:\Users\ov1kn\Documents\satnam-v0.2 is removed or left untouched but never installed, never imported, never wired, until an exact version carries a real lockfile entry plus install-script enumeration plus clean scan plus complete manifest plus written acceptance. No pin is proposed in this plan.
- Reference copies quarantined before any backend work. The issuer reference at ops/bridgelet/nfcIssuer.reference.ts and the Bot-Mother reference at ops/bridgelet/botMother.reference.ts in C:\Users\ov1kn\Documents\satnam-v0.2 each gain an explicit reference-only header plus a no-live-import guard or a rename out of the importable path, proven by a grep showing zero runtime importers.

## Phase 0 — Foundation, database schemas first, one day

Work package 0A, database migrations, owner Repository Steward. Add two fresh migrations in C:\Users\ov1kn\Documents\satnam-v0.2\database\migrations, named 0xx_nfc_issuer_and_counters.sql carrying nfc_issuer with id plus pubkey, nfc_cards with id plus uid plus version plus state plus owner_pubkey plus group_id plus last_ctr, nfc_backups with id plus enc_blob, and 0xx_frost_mfa_bindings.sql carrying frost_mfa_bindings with share_id plus nfc_card_id plus threshold plus participants. No key material in shared tables. Unique on uid plus version. Check constraint on state. Seed none. Apply locally only via supabase migration up in a disposable copy, verify with psql describe, run check-invariants S1 plus S5. Preserve untouched the unified directory migrations 001 plus 002 plus 003 plus 004 and the register-identity plus nip05-resolver plus issuer-registry plus well-known-agent plus unified-comms functions plus AuthPage plus onboarding plus rotation helper inventoried in WP5. Rollback is migration down plus table drop in the disposable copy only, recorded with commands and output paths. Gate is schemas reviewed plus S1 plus S5 pass plus founder approval to proceed to backend. Handoff is schemas reviewed to the satnamd engineer.

Work package 0B, specification lock, owner Engineering-Lead. Freeze the issuer-key flow from docs/SPEC-N424-LNBITS-FREE.md plus the bridge URL from docs/SPECIFICATION-ADDENDUM-PHASE0-DRYRUN.md in C:\Users\ov1kn\Documents\satnam-v0.2. Record the frozen key schedule, endpoint shapes, and NDEF URI shape as the build authority. Reconcile the live-kit behavior described in docs/PHASE1-LIVE-SCAFFOLD.md to the verified dry reality so no builder implements to unproven doc shapes. Gate is a one-page freeze note reviewed. No code changes in this package.

Work package 0C, satnamd adopt-plus-audit, owner Engineering-Lead (CORRECTED 2026-09-28: satnamd EXISTS at C:\Users\ov1kn\satnamd with botMother.ts plus nfcIssuer.ts plus bunker plus registrar plus strfry plus tests present as dry stubs with mounts unwired; it is not a git repository; the greenfield framing is withdrawn and the 3A monorepo answer given under that framing is superseded by this correction). Adopt the existing tree as the home rather than scaffolding anew. First decision is version control for the tree, with options of git init in place with a private remote versus migration of the code into the satnam-v0.2 monorepo, each requiring explicit founder instruction since both create history and remotes. Gap-closure scope on the existing tree: exact-pinned dependencies with no caret on pre-one-dot-zero money code, notably adding the noble ciphers package for real AES-CMAC and deferring the CLINK kit per remove-until-proven, typecheck green on first verified run with output paths attached, nfcIssuer upgraded from the SHA-256 stub to real AES-CMAC with the stub explicitly forbidden, mounts for POST /nfc/issuer/init plus POST /nfc/provision plus GET /api/nfc/scan plus POST /nfc/wipe plus POST /nfc/backup plus POST /bot-mother/birth wired only behind flags with NIP-98 plus rate-limit TODOs resolved, vault conventions for nfc/issuer.key plus cards plus counters plus backups, and a no-live-provisioning rule until the founder authorizes the environment. Gate is version control resolved plus audit reviewed plus satnamd typecheck zero verified with output. Phase 1 packages 1A plus 1B execute in that home once the audit lands; until then Phase 1 is planned but unstarted.

## Phase 1 — Backend working, no frontend, three days

Work package 1A, satnamd issuer plus provision, owner satnamd engineer (satnamd tree location to be named by the founder, since it lives outside this repo and was unverified). Generate the sixteen-byte issuer key into vault path nfc/issuer.key via POST /nfc/issuer/init once with guardian authentication, failing with 409 if it exists. Derive card keys K0 through K4 plus identifier via real AES-CMAC from the CMAC module, reusing only the domain separators from the quarantined reference, replacing the SHA-256 stub. Implement POST /nfc/provision with uid plus optional version, writing card plus counter vault objects plus the shared cards row. Implement POST /nfc/wipe and POST /nfc/backup as opaque encrypted-blob stores the server cannot decrypt. Tests cover stub p and c lengths plus version bump in the satnamd suite. Gate is satnamd typecheck zero plus founder backend-verify demo authorization. Rollback is vault object deletion in the test environment plus shared-row deletion by identifier, with commands recorded.

Work package 1B, scan verification, owner satnamd engineer. Implement GET /api/nfc/scan with p plus c query handling that decrypts p with K1, checks the marker, verifies c with K2, enforces counter greater than last counter else replay, rate-limits ten per minute per identifier reusing the existing rate limiter, and updates counters atomically with a compare-and-set returning clause. Manual verification is curl with stub values passing once then failing on replay. Gate is scan passing plus replay failing with raw output paths. No frontend may start before this gate passes.

Work package 1C, PIN-gate wiring plus LNbits enforce-off, owners vault engineer plus implementation engineer. Wire the existing PIN-gate pattern of argon2id with per-tag salt into xorWrappingKeys to gate release of the agent secret after a good scan, with wrong PIN failing and lockout after ten attempts. No PIN value enters shared tables. In the same package, enforce LNbits off by adding a real enabled-flag check in the scheduler execute plus resolve paths, the cascade resolver, and the four ungated hook money methods, plus interface gating where the void imports sit, with a proving test that rail lnbits cannot execute with the flag off. This satisfies founder decision four off-now without deleting anything yet. Gate is PIN tests passing plus LNbits-denial test passing plus typecheck zero. Rollback is flag-off plus code revert in the working branch, never a remote rewrite.

## Phase 2 — Frontend alignment, only after backend verifies, four days

Work package 2A, physical multi-factor page, owner frontend engineer. Build Settings to Security to Physical MFA with add tag, back up, and FROSTR setup cards, following the non-technical walkthrough voice from the four persona scripts. The add-tag flow checks blank by reading identifier, derives and writes over Web NFC or PN532 with progress indication, performs ChangeKey for K0 through K4, verifies p and c non-zero and changing on second read, sets a four-to-eight-digit PIN bound to the tag identifier with an explicit never-leaves-phone notice, runs a test tap plus PIN signing of a test event showing counter greater than last plus CMAC ok, then prompts backup. Starting point is the existing Web NFC helper with the identifier replaced by a proper random value plus hardware-dependence notes. Restore the NFC barrel to re-export the old manager plus PIN gate plus Proof-of-Life plus iOS helpers alongside the new stub so documented imports match deep importers. Gate is typecheck zero plus dependencies twenty-two of twenty-two plus manual tap plus PIN signing a test event, with no LNbits rail exercised.

Work package 2B, redeem sheet, owners frontend plus vault. Any bunker signing request triggers a tap plus PIN sheet that reads p and c, calls scan verification, prompts PIN to unlock wrapping, then signs via Schnorr or FROSTR partial, with counter-gap greater than ten warning to re-tap and replay failing with tap-again guidance. Consumer-side dry guards land here: dry-prefix interception on every invoice surface plus visible dry labeling, proven by tests. Gate is redeem tests passing plus dry-interception tests passing. No live settlement is exercised.

Work package 2C, in-app docs, owner docs engineer. Render help paths for provision, redeem, backup, and FROSTR from the requirements sections, in non-technical language matching the persona scripts, with photo placeholders marked need-photo. Publish the walkthrough markdown plus gitbook library page plus printable backup sheet. Gate is docs review plus persona voice check.

## Phase 3 — FROSTR multisig with tags, two days

Work package 3A, bindings, owner FROSTR engineer. On ceremony creation for k-of-n, bind each share by assigning a tag, tapping it, and writing share plus card linkage, wrapping each share sub-key with that tag wrapping keys so that share requires that tag plus PIN. Reuse the group plus agent provisioning chain as the membership authority for owner plus group mapping. Gate is binding rows verified plus wrapped-share decryption requiring the correct tag.

Work package 3B, threshold collect plus revoke, owners FROSTR plus frontend. Collect k sequential taps each producing a partial signature, combine to a final event, prove two distinct taps sign while one alone fails. Revoke by wiping the tag, setting state to reset, incrementing version, re-provisioning a spare, and re-binding the share, preserving threshold without re-ceremony for the rest. Gate is two-of-three with two distinct tags signing plus one alone failing plus revoke working end to end. Issuer-key rotation remains a documented gap: compromise means a new issuer key plus re-provisioning all identifiers at version zero, with no rotation ceremony yet built, carried as a dated follow-up the founder must schedule.

## Phase 4 — Terminal PN532 for shop use, one day, parallel after backend verifies

Work package 4A, terminal writer plus shop note, owner Web NFC and terminal engineer. Document the Guition board plus PN532 plus printer wiring from the referenced bill of materials, with firmware using the same URI principle as phone provisioning. No extra backend is built. Keep the bridgelet Caddy plus compose plus stub server as placeholders with an explicit live-flip warning stating dry-run false requires founder authorization, and keep the bridge plus relay plus Bot-Mother destinations unprovisioned. Gate is docs review plus firmware-note check. No virtual-server run, no container pull of latest-tagged images, no DNS cutover occurs in this plan.

## LNbits deletion execution, only after the five-beat demo, separate authorization

Deletion scope is exact and deferred. After the workflow demo proves blank provision writing non-zero changing p and c, scan verifying plus replay rejecting with counter increment, tap plus PIN signing a test event with wrong PIN failing, backup create plus download plus restore to a new tag at the same identifier and version with PIN-required decrypt, and threshold plus revoke working, all without LNbits, the founder may authorize deletion of the scheduler LNbits executor plus the cascade LNbits executor plus the atomic-swap Boltz executors plus poller plus the four ungated hook methods plus the LNbits client plus the lnurlp link creator, at the exact paths inventoried in WP5. On-chain swaps lose their Boltz path at that point unless a CLINK or NWC replacement is proven, which must be named in the deletion authorization. Rollback before deletion is branch revert. Rollback after deletion is a revert commit, itself a production change requiring its own authorization.

## CLINK, Shockwallet, and Lightning Pub posture in this plan

The kit stays out. No install, no import, no pin, no live flag flip occurs in any phase above. The exact version enters only after the founder completes the manual registry plus tarball plus script plus scan plus lockfile steps from the trust assessment and accepts an exact pin in writing with a complete manifest. Shockwallet is treated as an external counterparty surface with every originated string validated and every dry string labeled, never as an internal authority. Lightning Pub is treated as an untrusted network dependency behind explicit approval, with no live relay contact, no virtual-server provisioning, no DNS cutover, no latest-tag pull, and no dry-run removal until the exact environment plus artifact plus scope are authorized, proven in staging first.

## Verification and gates summary

Every phase gates on typecheck zero plus dependencies plus invariants plus a manual tap test with stub values plus counter monotonicity, exactly as the roster plan requires. Consumer dry-interception tests, scheduler denial tests, disabled-path tests, and a barrel smoke import are required before any re-verification is requested. No suite result is claimed without raw output paths. Scanner coverage with recorded tool metadata is required before any live activation. The five-beat NFC demo without LNbits is the single gate that unlocks the deletion authorization. The CLINK provenance packet is the single gate that unlocks any kit pin.

## Risks and open gaps carried into the build

Issuer-key custody plus rotation tooling does not exist beyond the compromise note. iOS Web NFC fallback needs a native reader-app decision or the phone-or-terminal promise fails on iOS. Bridge plus relay plus Bot-Mother destinations are placeholders with hardcoded strings and a one-variable live affordance. The NWC relay allow-list is open and needs policy before the redeem sheet ships. The dependency count sits at the gate cap so any addition fails without a removal. The whitespace split must land before any push or the history stays polluted.

## Decision queue for this plan approval

1. Do you approve this phased plan with LNbits off-now delete-later, barrel restore-now deprecate-later, kit remove-until-proven, and account automation preserved. Option A means approve as written and authorize WP0A migration drafting for review only. Option B means approve with named amendments. Option C means hold without approval. The recommendation is Option A.

2. Do you authorize the whitespace split with a named backup first, using preserve/satnam-seven-stack-2026-09-28 unless you name another. Option A means yes, split locally without pushing. Option B means hold the split. The recommendation is Option A.

3. CORRECTED 2026-09-28: satnamd exists at C:\Users\ov1kn\satnamd and is not greenfield, so the monorepo-versus-standalone choice is reframed as adopt-existing versus migrate-into-monorepo for version control. The full correction plus the Bot-Mother review live at C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\bot-mother-review.md. Option A means adopt the existing tree in place with git init plus a private remote under explicit instruction. Option B means migrate its code into the satnam-v0.2 monorepo. The recommendation is Option A, adopt in place, since the tree has real code plus installed dependencies plus tests. Reply with 3A or 3B. Phase 1 blocks on this answer.

4. Do you accept the CLINK remove-until-proven posture with manual provenance steps assigned to you before any pin. Option A means accept and run the manual steps when ready. Option B means direct a different rail choice. The recommendation is Option A.

## Findability record

This Company OS folder at C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal contains the orchestration brief, the WP5 inventory, the WP6 trust assessment, three checkpoint files, and this plan. Retrieval verified by directory listing plus the grep round-trips recorded in the WP footers.

## Commit evidence

No commit was created in any repository because no gate passed. The Company OS folder is untracked and uncommitted per the Work-Package Commit Rule. A boundary commit will be proposed only after plan approval plus re-verification pass, under a future explicit instruction.

## Deletion disposition

Not applicable. This plan deletes nothing. The LNbits deletion scope above is a deferred proposal requiring a separate execution authorization after the five-beat demo.

## Preserve artifact

Not applicable to planning already done. The preserve needed before any split or revert is a named backup branch or tag pointing at ad39d7a, created only under explicit instruction at that time. Suggested name is preserve/satnam-seven-stack-2026-09-28.

## Founder approval required

Yes. Plan approval, split authorization with backup name, satnamd location, CLINK acceptance, LNbits deletion execution, and any live contact remain founder-gated. This plan grants no build or deployment authority.

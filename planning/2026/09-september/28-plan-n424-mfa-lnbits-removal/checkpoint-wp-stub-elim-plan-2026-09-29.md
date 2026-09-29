# Checkpoint — STUB ELIMINATION PACKAGE (R4+R5) implementation plan

- Session id: wp-stub-elim-plan-2026-09-29
- Plan id: 28-plan-n424-mfa-lnbits-removal
- Task: Produce the verbatim, immediately-executable implementation plan for stub elimination (R4+R5) in satnamd, per founder direction 2026-09-29. PLAN ONLY — no code edits, no commit, no install.
- childPids: []
- Last completed step: STEP 9 (verification battery: plan file exists at `wp-repair-r4r5-plan.md`; findability grep round-trip hit both the plan and this checkpoint; satnamd tree re-verified untouched — read-only session). WORK COMPLETED 2026-09-29. Plan: wp-repair-r4r5-plan.md (this folder). Next: Security plan review -> Implementation -> QA -> Security re-review.

## Ordered steps
1. [DONE] Initialize checkpoint (this file).
2. [DONE] Locate planning artifacts in this folder (wp-stub-mock-inventory.md, pre-production-build-declaration.md, dry-run-correction-addendum.md, bot-mother-hermes-interop-spec.md) and confirm existence.
3. [DONE] Read the four planning artifacts fully.
4. [DONE] Read satnamd sources read-only: src/lib/botMother.ts, src/index.ts, src/lib/bunker.ts, src/lib/clink/* (absent — confirmed), package.json, config.ts, dryGuard.ts, strfry.ts, bin/satnam-hermes-signer.mjs, tests (birth-mount, birth-convergence, consumer-guards, wp03-gate), setup-env.
5. [DONE] Read CLINK reference material read-only: clink specs (offers/debits/manage/enroll/beacon), bridgelet README+src, Lightning.Pub targeted greps; SDK README via npm view.
6. [DONE] Read-only git log: HEAD 2ab29364057397cd656ea5a10daa53e5aa2eb743 (WP-BUILD-07); chain 2ab2936<-e7efc78<-558b735<-80e3c47<-f93f6d8<-1eef762<-f196bb8<-d7101a5<-563a896<-171043a<-c7c82f6<-5ff48e3<-b977e4c<-6fcc14f; tracked tree clean; only .bak-* untracked.
7. [DONE] npm view @shocknet/clink-sdk: versions 1.0.0..1.7.3, latest 1.7.3, maintainer shocknet <info@shock.network>, deps @noble/hashes ^1.8.0 / @scure/base ^1.2.5 / nostr-tools 2.15.1, tarball + integrity + provenance attestations recorded. No install performed.
8. Compose the verbatim implementation plan (5 targets, strict allow-list, verbatim steps, real-code patterns for hashcash + CLINK request build, acceptance criteria with exact test commands, rollback, loop-vs-escalate, out-of-scope, deletion disposition, preserve artifact).
9. Write plan file to this planning folder; findability check (file existence + one grep round-trip).
10. Update checkpoint; final report quoting this line.

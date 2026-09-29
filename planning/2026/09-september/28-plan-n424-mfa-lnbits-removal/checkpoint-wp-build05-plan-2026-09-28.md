# Checkpoint — WP-BUILD-05 plan (birth-to-register-identity convergence)

- session id: wp-build05-plan-2026-09-28
- plan id: 28-plan-n424-mfa-lnbits-removal
- ordered steps:
  1. Write checkpoint file (this file) — FIRST WRITE
  2. Read build plan WP-BUILD-05 section + security review verdict/conditions
  3. Read dry-run correction addendum
  4. Read WP-BUILD-04 implementation report + security verdict (carried items)
  5. Read Bot-Mother review (convergence rule)
  6. Read Claim/Foundry design note (convergence rules)
  7. Read history inventory (register-identity action line ranges, NIP-98 pattern, nwc/relay policy)
  8. Read PRD section 5 + Hermes Bot-Mother summary dry-flow (Supabase mirror step)
  9. Read satnamd read-only: botMother.ts, vault/*, config.ts, index.ts, registrar.ts, strfry.ts, tests listing, package.json
  10. Read preserved register-identity source via git show ad39d7a (register-identity.ts + nip98 verify.ts)
  11. Verify file existence + grep round-trip for findability
  12. Produce wp-build05-plan.md (verbatim plan, all required sections)
  13. Update checkpoint with final state; report COMPLETED/INCOMPLETE
- childPids: []
- last completed step: 13 (plan written at wp-build05-plan.md; findability round-trip done; final report issued)

## Final report quote line (updated at end)

Final report: COMPLETED — wp-build05-plan.md written at C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-build05-plan.md; checkpoint last completed step 13; plan-only, no code edits, no commit, no install, no live contact, .env never opened.

## Read evidence (steps 2-10 completed)
- wp-satnamd-build-plan.md WP-BUILD-05 section (lines 147-169) + wp-satnamd-build-plan-secreview.md WP-BUILD-05 verdict (line 23): APPROVED-WITH-CONDITIONS; convergence through preserved actions; zero direct writes proven by parity tests + grep; new table/schema needs ADR.
- dry-run-correction-addendum.md: production-grade build, placeholders only at true external boundaries; birth wiring with NIP-98 and convergence through preserved actions; no direct table writes.
- wp-build04-sec-verdict.md: VERIFIED-WITH-CONDITIONS at f196bb8; mirror deferred with receipt "deferred-to-wp-build05"; Supabase mirror execution → WP-BUILD-05 via preserved register-identity action; delegation-on-mother-auth parity gap deferred with FROSTR + live enroll; C9 URL reconstruction deferred to WP-BUILD-07.
- bot-mother-review.md: convergence rule — birth must call preserved register-identity ownership chain with identical validation, rate limiting, replay protection, domain scoping; never direct directory row writes.
- wp-claim-foundry-design.md: birth sequence calls preserved actions (register / group_create / agent_deploy) via NIP-98; no direct table write; name-claim last.
- wp5-history-inventory.md: register-identity actions — register 619-946, group_create 349-428, agent_deploy 477-617; check-username; nip05-resolver; issuer-registry; well-known-agent; unified-comms; nwc/relay policy.
- PRD §5 (lines 97-109) + Hermes BOT-MOTHER summary dry-flow (line 119-123): Supabase mirror nip05_identifiers (username, domain=shockwallet.app, pubkey) + lightning_addresses for NIP-05/LUD16 parity; per-mother 10/hr; replay dedupe.
- satnamd reads: botMother.ts (312 lines; verifyMotherNip98; mirror receipt seam birthMirrorReceipt lines 248-257; birthAgentDryRun/Live), vault/index.ts, vault/paths.ts, config.ts, index.ts (birth mount lines 569-632), registrar.ts, strfry.ts, tests listing (11 files), package.json (no @supabase/supabase-js; nostr-tools ^2.15.0; Node >=20).
- Preserved sources via git show ad39d7a (satnam-v0.2): register-identity.ts (949 lines) + nip98/verify.ts (432 lines). KEY FACTS: preserved reads token from Authorization header `Nostr <base64>`; payload tag sha256 of exact body; VERIFIES NIP-26 delegation (satnamd currently rejects — parity gap deferred); username 3-64 + regex + reserved list; domain my/our/agent + root whitelist (default satnam.pub,openagents.com,sovereignhybridcompute.com); per-pubkey 10/hr fail-closed; replay fail-closed 503 on store outage; register inserts nip05_identifiers + lightning_addresses; 409 duplicate.
- CRITICAL FINDING: tests/wp06-birth-mount.test.ts lines 321-328 and 545 pin the stub receipt status "deferred-to-wp-build05" — replacing the stub requires a bounded 2-spot amendment to the EXISTING test file (outside the task's named allow-list; must be justified).
- Baseline verified: git HEAD = f196bb89f4d0c61c702a913ea4c3bc9eea1808dc; clean tracked tree; 17 untracked .bak; branch main; boundary chain d7101a5, 563a896, 171043a, c7c82f6, 5ff48e3, b977e4c, 6fcc14f.
- wp-build05-plan.md does not exist yet (Test-Path False); grep "register-identity" in plan folder → 23 files (pre-write).

## Final report quote line (updated at end)
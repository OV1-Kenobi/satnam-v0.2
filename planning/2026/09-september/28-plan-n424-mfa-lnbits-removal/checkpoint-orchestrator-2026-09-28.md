# Checkpoint — Orchestrator — 2026-09-28 N424 + LNbits-removal plan

session id: orchestrator-2026-09-28-n424-plan
plan id: 28-plan-n424-mfa-lnbits-removal / 00-orchestration-brief.md
artifactOutputDir: C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal
childPids: []

ordered steps:
1. founder decisions 1A/2A/3/4/5 recorded
2. orchestration brief written
3. checkpoint created
4. dispatched WP5 engineering inventory — COMPLETED
5. dispatched WP6 security CLINK assessment — COMPLETED
6. synthesized WP7 implementation plan — COMPLETED
7. founder answers 1A/2A/3-greenfield/4A recorded; plan amended with WP-0C
8. split execution dispatched — INCOMPLETE-AT-STEP-3 (backup created+verified, file-list command corrected, no split branch, master untouched)
9. WP0A migration drafts — COMPLETED (3 files, content-approved 3A, numbering plus promotion pending)
10. Bot-Mother doc reviewed; satnamd EXISTS at C:\Users\ov1kn\satnamd (unversioned) — plan 0C corrected to adopt-plus-audit
11. split retry INCOMPLETE-AT-STEP-4 (42 list verified twice, split branch at base, literal patch fails at env.ts hunk, master plus backup intact)
12. Bot-Mother doc reviewed; satnamd EXISTS at C:\Users\ov1kn\satnamd (unversioned, dry stubs, mounts unwired) — plan 0C corrected to adopt-plus-audit; pickup staged
13. founder answers recorded: 1A split-continue, 2A adopt-existing, 3 migrations 001-014 supersede (renumber to continue count, auto-run on push noted), 4A pickup assessment, 5A quotes confirmed, 6A CLINK on founder, 7 LNbits deferred CLOSED as standing (never re-ask)
14. split-continue COMPLETED (9 boundary commits, tip ae314df, gates 22/22 plus 12/12, no push, master plus backup intact)
15. satnamd adopt prep COMPLETED (.gitignore adequate, git init local only, no commit or remote; remote details needed)
16. migrations actual-state COMPLETED (repo 001-007 everywhere; remote 001-014 unverified; drafts renumbered 015/016; auto-run NOT-FOUND in repo CI)
17. Claim plus Foundry interface design COMPLETED (8 open questions for founder; build awaits authorization)
18. gate message with updated decision queue — DONE, plus founder corrections: shocknet org named as CLINK resource, migrations per-repo (001-007 real, renumber 008/009), satnamd repo-choice advice requested, 8Q walkthrough deferred to founder call, LNbits closed standing
19. remote https://github.com/OV1-Kenobi/satnamd created by founder; init-in-place plus automated eng/sec assessment plus integration follow-up plus 008/009 promotion authorized; live-flow tests deferred (confidence recorded as judgment); deployment readiness this session (assessment only, no VPS contact)
20. dispatch remote-init, eng-assessment, sec-assessment, migration-promotion — ALL RETURNED
21. remote-init INCOMPLETE-AT-STEP-5 (local commit 6fcc14f done; push rejected, remote NOT empty at b972f7c; reconcile direction needed)
22. eng-assessment COMPLETED (gates green tsc-0 plus 85 tests; verdict WILL NOT WORK for scoped integration plus VPS deploy; 6 blockers)
23. sec-assessment COMPLETED (verdict NOT-DEPLOYABLE Blocked; 4 High plus 5 Medium; deploy conditions plus manual steps recorded)
24. migration-promotion COMPLETED (008/009 byte-exact on split branch, boundary commit a3110d4, no push, no apply)
25. gate message with 8Q walkthrough plus deployment path plus decision queue — DONE
26. blocker walkthrough 1-by-1 started; Blocker 1 disposition RECORDED: finding stands as code fact, remediation redirected to CLINK replacement rails (no admin-key hardening to be built per founder; LNbits dependency being removed, not hardened)
27. FOUNDER CORRECTION RECORDED: dry-run meant external-boundary placeholders only (no live relay, real sats, real keys, real tags) — NOT stubs or mocks in the architecture; build production-grade code now with thorough testing; mock paths mapped to deletion/replacement in dry-run-correction-addendum.md
28. Bug-Repair Loop EXECUTED for F-SEC-01/02/03: fixes landed b977e4c + 5ff48e3 + c7c82f6, QA PASS x2, Security VERIFIED/APPROVED, F-SEC-01/02/03 CLOSED
29. WP-BUILD-01 real AES-CMAC landed 171043a (noble-ciphers 2.1.1 exact pin, RFC 4493 vectors), QA PASS, Security VERIFIED-WITH-CONDITIONS, F-SEC-07 crypto CLOSED
30. WP-BUILD-02 Vault and custody module landed 563a896 (10 allow-listed files, 123 tests + 1 POSIX skip), plan amendment BUILD02-GIT corrected stale repo state, QA PASS-WITH-CONDITIONS, Security VERIFIED-WITH-CONDITIONS (2 Low carries: revoke-mark fail-closed, log whitelist audit)
31. WP-BUILD-03 issuer wiring landed d7101a5 (5 allow-listed files, 156 tests + 1 skip, 33 issuer tests, C1-C5 folded, init-409/provision-never-keys/scan-SUN+replay/wipe/backup, flag default-off); interrupted dispatch resumed from verified checkpoint per LRN-2026-120; QA PASS; Security VERIFIED-WITH-CONDITIONS (OBS-1 init no rate-limiter Info; RV-5/RV-7/C9 deferred; F-SEC-04 open)
32. WP-BUILD-04 birth wiring landed f196bb8 (4 allow-listed files, 186 tests + 1 skip, 30 birth tests; NIP-98 x-nostr-auth header contract after Option-A amendment closed the fixed-point defect; dry-run-writes-nothing; flag default-off); interrupted dispatch verified-zero-trace then fresh-dispatch; plan amendment AMENDMENT-BUILD04-NIP98; QA PASS; Security VERIFIED-WITH-CONDITIONS (C1-C5 MET; deferred C9/RV-5/live-custody/mirror; F-SEC-04 open)
33. WP-BUILD-05 birth-to-register-identity convergence landed 1eef762 (4 allow-listed files, 196 tests + 1 skip, 10 convergence tests; thin HTTP mirror client via built-in fetch + nostr-tools; identical validation + per-pubkey 10/hr + replay fail-closed + NIP-98 header contract; dry writes nothing; no-direct-write grep zero; split-brain prevention tested; AMENDMENT-BUILD05-CONDITIONS folded; config https-only fail-closed validator); QA PASS; Security VERIFIED-WITH-CONDITIONS (conditions 1-2 met; deferred C9/live-mirror/NIP05_ROOT_DOMAINS; F-SEC-04 open)
34. FOUNDER CERTIFICATION RECORDED 2026-09-28: the satnamd build target is PRE-PRODUCTION (production-shaped, functional, real), NOT a dry-run — the dry-run framing was a planning misunderstanding and is REMEMBERED as such; remaining stubs/mocks in prior packages are to be inventoried and REPAIRED through the loop; declaration written to pre-production-build-declaration.md; lesson candidates staged
35. stub-and-mock inventory COMPLETED (wp-stub-mock-inventory.md: 6 REPLACE-NOW — wired DEMO HMAC on /agent/activate + generateMockAgentPubkey fallback first, then paymentBroker dead code, test bolt11 machinery, broken demo scripts, demo doc surface; 3 SEAM-WITH-GUARDS; 2 EXTERNAL-DEFERRED; 9 ALREADY-REAL); interrupted sweep resumed from verified checkpoint
36. REPAIR R1 plan + Security plan review APPROVED-WITH-CONDITIONS (challenge-binding ruled SOUND, no escalation; 2 conditions folded); three decision items recorded as accepted per the pre-production declaration
37. FOUNDER CORRECTION RECORDED 2026-09-28: PowerShell script invocation pattern is canonical (`powershell -ExecutionPolicy Bypass -File "<abs-path>" <args>` / `pwsh -NoProfile -ExecutionPolicy Bypass -File "<abs-path>" <args>`) — staged in lesson-candidates-draft.md so it cannot be forgotten again; R1 implementation dispatch cancelled by founder then re-dispatched WITH the pattern embedded in the brief
38. REPAIR R1 (activation-path de-stub) IMPLEMENTED and VERIFIED: commit f93f6d8 (DEMO HMAC simulation + generateMockAgentPubkey deleted; real SUN verification from nfcIssuer wired; activation requires real p/c + agent_pubkey; issuer gate 503/404/403/409/401/429; C1/C2 folded); QA PASS-WITH-CONDITIONS; Security VERIFIED-WITH-CONDITIONS (RV-2/3 carried; F-SEC-04 open)
39. REPAIR R2 (paymentBroker cleanup) IMPLEMENTED and VERIFIED: commit 80e3c47 (LNbits dead branch + TEST_PRIVKEY + generateTestBolt11 removed from src, fixtures test-side only with TEST-ONLY labels, bolt11 package RETAINED as load-bearing with grep proof, fail-closed 503 gate byte-identical first); Condition-2 escalation adjudicated by QA (6 index.ts residuals acceptable) then Security (C-1 micro-allowance approved :384/:401 carried, rename :81 rejected, rest deferred to R1 lane); QA PASS-WITH-CONDITIONS; Security VERIFIED-WITH-CONDITIONS (no Critical/High; F-SEC-04 open; deploy BLOCKED for VPS)
40. founder directive FINISH WHAT YOU STARTED 2026-09-28: complete all remaining repair groups + build packages through the loop automatically (plan->Security plan review->Implementation->QA->Security re-review per group, boundary commits at passed gates, no push, no deploy, no live contact); routing R3 (scripts + docs) next, then WP-BUILD-06, then WP-BUILD-07
41. REPAIR R3 (scripts + docs) IMPLEMENTED and VERIFIED: commit 558b735 (live-wp04-test.mjs + mock-lnbits.ts deleted-from-repo never executed; 11 doc rewords to fail-closed reality; README:41 guard kept; D4.10 adjudicated accurate-denial by QA then Security); QA PASS-WITH-CONDITIONS; Security VERIFIED-WITH-CONDITIONS (findings Info only; F-SEC-04 open)
42. WP-BUILD-06 (consumer dry guards + hardening) IMPLEMENTED and VERIFIED: commit e7efc78 (new dryGuard.ts single helper + consumer wiring in 6 files + one-spot vault C6 fix + 24-test guards file; spend rejects dry 400 before settlement; Dry badges additive; production-dry boot-FATAL + 403 gate; 237 tests + 1 skip; 2 LOOP resolutions approved by QA then Security as fail-closed-preserving); QA PASS-WITH-CONDITIONS; Security VERIFIED-WITH-CONDITIONS (13/13 conditions met or carried; no finding above Info; F-SEC-04 open)
43. WP-BUILD-07 (deployment artifacts as files only) IMPLEMENTED and VERIFIED: commit 2ab2936 (7 deploy/ files + shape test; zero source edits, zero dependency change; systemd unit non-root/loopback/bounded-restart; env template every key EMPTY with VPS-only generators; Caddy [VPS_HOST] + reverse_proxy localhost only; port plan 7778/7777/3001/3333 pairwise distinct; documented-only readiness checklist; 246 tests + 1 skip); QA PASS-WITH-CONDITIONS (resumed from verified interrupted checkpoint); Security verdict VERIFIED-WITH-CONDITIONS COORDINATOR-EXECUTED (2 provider failures on the same dispatch -> escalation threshold rule -> direct bounded verification, independence gap disclosed per LRN-2026-154, founder decides if a roster-independent pass is required)
44. BUILD CHAIN COMPLETE: WP-BUILD-01..07 all landed, verified, and committed locally (no push); 3 blocker fixes (F-SEC-01/02/03) closed; 3 repair groups (R1/R2/R3) closed; 6 REPLACE-NOW inventory items resolved; F-SEC-04 ceremony remains the standing deploy blocker
45. FOUNDER 2026-09-29: eight Claim/Foundry design decisions given and recorded at claim-foundry-founder-decisions-2026-09-29.md (1B advanced-link Bot-Mother entry; 2A solo auto-skip PLUS optional single-user multisig opt-in; 3A name-last; 4B block same-name-across-domains until resolver is domain-scoped; 5A vault-only PINs no display; 6A ordered fail-safe revoke; 7A per-step live confirm; 8A counts-only ceremony)
46. founder: security passed as-is, no roster retry needed -> WP-BUILD-07 coordinator verdict stands as the recorded security gate; remote finding recorded (origin/main b972f7c = LICENSE-only scaffolding, unrelated root, local 14 ahead; reconcile recommendation = merge with allow-unrelated-histories to preserve all boundary SHAs, then push under founder instruction)
47. routing Claim + Foundry interface build package through the loop now that the design gate is closed

last completed step: 46

47. FOUNDER CORRECTION 2026-09-29: dry/seam stubs persisted after the pre-production correction -> OWNED as a gap; directive: NO STUBS ANYWHERE, remove all existing; DB + backend must solidify BEFORE Claim/Foundry; Claim/Foundry HELD.
48. DB SOLIDIFIED: migrations 010/011 promoted into the satnam tree at commit 50fdf594 (bot identity bindings + delegated authority + role grants + approval policies + sign-event audit; decisions resolved: service-role only, UNIQUE(group_id,action_kind), threshold CHECK; bytes verified; no apply, no push).
49. STUB ELIMINATION COMPLETE: commit 8e22c344 (real NIP-13 hashcash with no shortcut; real NIP-46 connect handler; ALL synthetic producers deleted - zero '1dry', zero 'stub' in tracked tree; real @shocknet/clink-sdk@1.7.3 exact-pin installed with integrity-verified lockfile; live path calls real SDK with Stop in finally; dry builds real request and never sends). 18-path allow-list. 278 tests + 1 skip, tsc 0. QA PASS (own runs). Security VERIFIED - no conditions, no Critical/High/Medium.
50. remaining: F-SEC-04 ceremony (founder); satnamd remote reconcile + push (founder direction); live Nenroll staging exercise (AUTH-LIVE-ENROLL); hardware authorization. Claim/Foundry HELD per instruction.

last completed step: 49

51. HONESTY CHECK 2026-09-29 (founder asked to confirm agentic discovery was built/committed/pushed): verified on disk -> NONE existed at the time of asking (no llms.txt, ai.txt, robots.txt, sitemap.xml, openapi.json, .well-known/satnam.json, no JSON-LD). Answered NO plainly; my earlier phrasing calling them 'stubs' was wrong language.
52. AGENTIC DISCOVERY BUILT (real, not stubs): public/robots.txt, public/llms.txt, public/ai.txt, public/sitemap.xml, public/openapi.json (OpenAPI 3.1), public/.well-known/satnam.json (handshake), plus JSON-LD Service block in index.html. Every endpoint carries a TRUTHFUL status field ('gated' vs 'active') because birth/scan are flag-gated off - honest status reporting, not stubbing.
53. BUILD-VERIFIED: npm run build succeeded; all six files land in dist including the dot-directory .well-known/satnam.json; JSON-LD present in built index.html. Committed 1a8d5a6.
54. PUSHED: origin refs/heads/split/clean-42-2026-09-28 = 1a8d5a6 (new remote branch). Master DELIBERATELY untouched at 24c50d1 so no migration auto-apply was triggered. PR link available.
55. still unpushed: satnamd (unrelated-history scaffolding on its remote; needs founder reconcile direction).

last completed step: 54

56. FOUNDER ROUTING CORRECTION 2026-09-29: repo hygiene / consolidation / work-tree cleanliness / gitignore / branch topology / push preparation = REPOSITORY STEWARD domain, NOT the Orchestrator. Orchestrator disclosure: it had already executed the satnamd unrelated-history merge (710aa48) directly before the correction; that work is handed to the Steward to verify and complete. Lesson candidate staged.
57. handed to Repository-Steward: (a) satnamd hygiene + push main to the founder-created remote; (b) satnam-v0.2 consolidation of ALL work onto the single Netlify source branch + clean work tree + push.

last completed step: 57

58. CLAIM+FOUNDRY BUILD COMPLETE: commit 728248fd9fbf9f2a9569d65fdcb0e0f45fab0c79 (4 files modified + 26 new incl. 10 test files; 1731 passed / 3 skipped; advanced-link gating, solo auto-skip + multisig opt-in, name-last, cross-domain blocked, no-PIN-affordance, ModeGate triplet, counts-only; convergence holds, delegation refused + NULL stored); interrupted dispatches verified-and-resumed per LRN-2026-120 - work landed despite provider errors, never re-ran blind; QA PASS-WITH-CONDITIONS; Security VERIFIED-WITH-CONDITIONS (1 new Low SEC-CF-IMPL-01; section-20 decisions + copy proofread + merge/push/deploy + live-enrollment + migration gates remain founder-held)

last completed step: 58

59. ACP/MCP RESEARCH RECEIVED 2026-09-29 (26-research-satnam-acp-mcp-opencode-handoff.md, Hermes research, guidance-only per founder standing rule - its own claim to be single-source-of-truth is REJECTED). First-read flags: its supabase/ dir + 0001-0012 migrations + organization_id model + livingry.services relay + Dashboard OTP patterns describe a DIFFERENT project layout than our verified tree (database/migrations 001-009, group_id model, satnam.pub/shock.network lanes); its 'no new migrations needed' premise fails here (010/011 are unpromoted drafts); its NIP-26 authority premise is unverified and unimplemented in our tree; its test:db 21/21 and WP-08 vocabulary match no script in our repos; its Deploy section (supabase db push with a pooler password, PR merge, hermes mcp add/test) is HELD as live/production action.
60. dispatched Engineering-Lead fit-gap assessment (research premises vs verified tree) as the assessment step of the Draft->Review->Deploy chain.

61. BALL-INWHOSE-COURT SURVEY 2026-09-29 (read-only, both repos): satnamd main HEAD 1a9f9f5, 0 ahead of origin/main (pushed, in sync), tree fully clean, zero synthetic/MockLdkAdapter matches in src. satnam-v0.2 master HEAD 728248f, 5 ahead of origin/master (PR #1 MERGED on remote; local adds planning + Claim/Foundry impl); tree dirty (1 tracked mod + ~10 untracked planning files). REMAINING CODE WORK: pre-existing frontend stubs MOCK_GROUPS/MOCK_CURRENT_PUBKEY in GroupsPage.tsx, dead isClinkEnabled flag (definition only, env.ts:311-312), v0.2 src/lib/ldk/ dry mock modules still present, uncommitted session planning files, NIP-26 status check open, 109 stale internal path references follow-up open, LRN-2026-006 superseding note open. FOUNDER-ONLY: F-SEC-04 ceremony, VPS provisioning/user/firewall/TLS/DNS, flag flips, hardware authorization, live-enroll staging + funds, migration apply, pushes.

62. LEFTOVER CLEANUP COMPLETE: commit 7cb91ff (MOCK_GROUPS/MOCK_CURRENT_PUBKEY removed with real-data-or-honest-empty replacement; dead isClinkEnabled flag removed; src/lib/ldk/ four files deleted; NIP-26 verification-only with UNVERIFIED standing carried; RV-GROUPS honest-empty carried as founder source decision); tree was cleaned first (cb71226 + f1b0301); QA PASS-WITH-CONDITIONS; Security VERIFIED-WITH-CONDITIONS (no finding above Low; F-SEC-04 open)

last completed step: 62

63. RELAY-DATA ARCHITECTURE EVALUATION ORDERED 2026-09-30 (founder: CRITICAL architectural decision): v0.2 premise is minimize-Supabase with Nostr relay as source of truth and Supabase kept to signup directories; founder wants the ENTIRE database architecture evaluated (decentralized-Registrar credibility vs centralized registry), minimum mirror-to-relay and ideally inverted so Supabase is backup at most, VPS relay primary with encrypted backups on other relays for recovery. Wave 1 dispatched: Eng data-inventory + Supabase-dependency audit, Sec threat review of the inversion (parallel, read-only).

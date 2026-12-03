---
type: checkpoint
date: 2026-10-21
project: satnam-v0.2
role: engineering-lead
gate: G1-design
plan_id: 22-plan-bot-mother-lineage-expiry-build
status: active
tags: [checkpoint, g1-design, bot-mother, spawn-log, expiry, satnam-v0.2]
---

# Checkpoint — Engineering Lead, G1 Design

**Session:** engineering-lead / 2026-10-21 / G1
**Plan id:** `22-plan-bot-mother-lineage-expiry-build`
**Gate:** G1 (Design only — no code, no migration applied, no DB/relay contact, no commit)
**Artifact under construction (absolute path):**
`C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\10-october\22-plan-bot-mother-lineage-expiry-build\01-design-engineering-lead.md`

## Ordered step list

1. Read mandated Company OS files — `AGENTS.md`, `agents/engineering/engineering-lead.md`, `context/canonical-operating-swipe-file.md`, `context/current-priorities.md`, `context/current-tool-stack-and-launch-plan.md`.

2. Read canonical work order `00-work-order.md` in full.

3. Create this checkpoint file.

4. Read predecessor analysis `../21-plan-bot-mother-lineage-expiry-bridge/00-capability-verification-and-gap-analysis.md`.

5. Read predecessor analysis `../21-plan-bot-mother-lineage-expiry-bridge/01-orchestration-plan-and-bridge-design.md`.

6. Read predecessor analysis `../21-plan-bot-mother-lineage-expiry-bridge/02-evidence-verdict-lineage-and-clock.md` (supersedes 00 and 01 where they differ).

7. Read `database/migrations/010_bot_identity_and_delegation.sql` in full (house convention).

8. Read `database/migrations/011_bot_audit_log.sql` in full (append-only convention, bigserial departure, stated gap).

9. Read `database/migrations/014_*.sql` (the migration that addresses 011's append-only gap) — to reuse its pattern.

10. Read `src/lib/nip46/bunker.ts` in full (expiry gate shape and sequence).

11. Read `src/lib/nip-skl/skill-registration.ts` (canonical-payload / `manifest_hash` pattern to reuse for `spec_hash`).

12. Read `netlify/functions/register-identity.ts` branches `bot_bind`, `bot_delegate`, `bot_approval_policy` (~770–1080).

13. Read `src/lib/bots/binding-payload.ts` in full.

14. Confirm highest existing migration number; confirm `008`–`011` still carry `DO NOT APPLY` banners.

15. Verify supporting facts by grep/read (indexes on `nostr_identity_bindings`, RLS/REVOKE text, existing typed reason strings, existing tests for bunker pairing expiry, package.json dependency count if needed).

16. Write `01-design-engineering-lead.md` (migration 015 DDL intent, canonicalisation + hash rules, concurrency rule, bunker insertion point, write path, answers to section 8, diff plan, test plan, deferrals).

17. Return COMPLETED or INCOMPLETE-AT-STEP-N.

## Last completed step

Step 17 — COMPLETE. Design written and verified on disk at
`C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\10-october\22-plan-bot-mother-lineage-expiry-build\01-design-engineering-lead.md`
(111,572 bytes, 1,029 lines, 17 sections). Steps 1–16 also complete: all mandated Company OS files, the work order, all three predecessor analyses, and every named source file read; supporting facts verified by grep and read; diff plan and test plan written.

## Verification performed at the gate

`git status --porcelain` shows no modification to any file under `src/`, `netlify/`, `tests/` or `database/migrations/`. The migrations directory still holds 14 files (`001`–`014`); no `015` was created. The only files this session wrote are this checkpoint and the design document, both inside this planning folder. The pre-existing `M` on `planning/2026/10-october/08-plan-supabase-schema-replacement/checkpoint-implementation-readposture-2026-10-08.md` was present before this session and was not touched by it.

## Blockers

None. The design is complete and ready for G2. Two live-effect blockers are recorded in the design and are not this gate's to clear: `015` depends on the bannered `010`, and C-2's browser effect depends on the C-2a decision in §10.

## Child processes spawned

None. No long-running process was spawned by this session.

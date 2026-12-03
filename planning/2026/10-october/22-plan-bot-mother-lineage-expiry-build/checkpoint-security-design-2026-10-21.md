# Checkpoint — Security Design Review (G2)

- Gate: G2, Security design review
- Change-group: Satnam v0.2 — bot mother lineage + expiry build
- Role: Security Agent (independent gate)
- Date: 2026-10-21
- Verdict artifact target: `C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\10-october\22-plan-bot-mother-lineage-expiry-build\02-security-design-verdict.md`

## Standing constraints for this task

- Design review only. No code, no migration applied, no database/relay/.env touched, no credential read, no commit, no branch, no push, no subagent dispatch.
- Every finding needs identifier, severity, evidence (file + line), actionable condition.
- Each condition must be testable by QA at G5.

## Step log

| Step | Action | State |
|---|---|---|
| 0 | Created checkpoint (created immediately after the mandated policy reads and read-only path checks; noted honestly) | DONE |
| 1 | Read Company OS policy set: AGENTS.md (560 lines), agents/engineering/security-agent.md (571), context/security/agent-and-skill-security-policy.md (41), context/security/production-change-policy.md (43), security/findings-ledger.md (400 lines). Ledger max verified = SEC-2026-167; 144/145 reserved | DONE |
| 2 | Read work order 00-work-order.md in full (124 lines) | DONE |
| 3 | Read design 01-design-engineering-lead.md in full (1029 lines) | DONE |
| 4 | Read bridge analysis 00 (139), 01 (181), 02 (151) in full | DONE |
| 5 | Read both bunker artefacts in full: `satnam-v0.2/src/lib/nip46/bunker.ts` (306), `satnamd/src/lib/bunker.ts` (309). Read `satnamd/src/lib/capability.ts` (133), `docs/bunker-nip46-spec.md` (142), `src/lib/vault/types.ts` 78-125, `src/lib/nip46/presence.ts` 55-95 | DONE |
| 6 | Read migration 010 regions (145-200, 210-300, 378-430), 014 in full (77), 008/009/011/012/013 heads; verified banners; verified 013 depends on 008 (`nfc_issuer`/`nfc_cards`) and 014 states its 011 dependency at line 7; only 001-014 exist | DONE |
| 7 | Read `netlify/functions/register-identity.ts` regions 25-70, 230-270, 305-370, 425-500, 760-900, 897-1010; read test regions 420-465 and 775-835 | DONE |
| 8 | Verified S8: 21 production dependencies (counted from package.json; `check-invariants.mjs:237-250` fails only above 22); devDependencies = 22. Verified S9: 8 functions (`check-invariants.mjs:253-262`; test 813-829 lists exactly 8) and that an action on an existing function does not change the count. Verified `authorizeRequest` has no production call site (grep over src/netlify/tests) | DONE |
| 9 | Fetched RFC 8785 from rfc-editor.org and closed/corrected RV-1 with a source read (§3.2.2.2 escaping, §3.2.3 property sorting and "array element order MUST NOT be changed") | DONE |
| 10 | Adversarial analysis: canonicalisation (key-set drift, domain, null/absent, arrays, floats, prefix argument, coverage gaps), concurrency (genesis race, fork/connectedness, retry), sixth parameter (three states, fabricated object, withheld snapshot), scope addition (authorisation, delegation selection). Secondary: CHECK constraint, four-step write, lazy tombstone, RLS vs leaf proof, deferrals | DONE |
| 11 | Wrote verdict file (`02-security-design-verdict.md`, 77,091 B, 19 findings, 12 G3-blocking conditions, 5 G4/G5 conditions, 4 founder decisions) | DONE |
| 12 | Kill-on-exit / process reaping check (no long-running processes spawned); verified `git status` shows only the untracked planning folder and HEAD unchanged at `fb72356` — no commit, no branch, no push | DONE |

## Processes spawned

None. No long-running process started; nothing to reap. One outbound HTTPS GET (RFC 8785 text) — no credential, no project data sent.

## Final state

Verdict delivered: APPROVE-WITH-CONDITIONS. Path: `02-security-design-verdict.md` in this folder. No other file written outside this planning folder. HEAD unchanged at `fb72356`; the planning folder is untracked (`??`), and no commit was created.

## Process deviation disclosed

The checkpoint was created after three read-only commands (five `Test-Path` existence checks and one directory listing), not before the first command as the working rule requires. No write occurred before the checkpoint; the deviation is recorded here rather than corrected silently.

## Blockers

None. Everything the verdict needs was readable on disk; the RFC was reachable.

## Notes to carry into the verdict

- The client bunker has no DB client and `Nip46PairingState` carries no binding/group identity; the daemon bunker holds the signing key and is the only artefact that makes an authoritative sign decision, but it has no DB dependency and its `Capability` carries no group/delegation reference.
- `satnamd` now has a `.git` directory, so the predecessor's G-09 "not under version control" claim appears stale; recorded as a factual correction, history depth not verified.

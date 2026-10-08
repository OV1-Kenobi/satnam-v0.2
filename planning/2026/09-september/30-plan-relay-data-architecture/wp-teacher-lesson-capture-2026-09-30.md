---
title: Teacher-Agent Lesson Capture — satnam relay-data-architecture session (founder-gated staging)
owner: Michael Ovsen
role: Teacher-Agent
session_id: wp-teacher-capture-2026-09-30
plan_id: 30-plan-relay-data-architecture
date: 2026-09-30
status: Capture only — candidate lessons staged for founder review
authority: NONE — this file is not a lesson-ledger entry, not a decision, and not agent instruction
modality: text-only Tier 0 (no visual source, no visual deliverable; cheapest valid path)
---

# Teacher-Agent Lesson Capture — 2026-09-30

## 0. Boundary statement (read first)

This artifact **captures** candidate lessons only.

- It was **not** written to `context/learning/lesson-ledger.md`, any lesson digest, the decision log, any findings ledger, any role file, or any agent training text. This session is being closed by **capture only**.
- Nothing here is policy, approval, adoption, or instruction. Every item is a *candidate* awaiting founder-directed close-out.
- No governing document, role file, security control, or production setting was read-modified or written by this session. No commit, push, install, code edit, or live contact occurred.
- No secret, credential, PII, payment value, customer record, or production export was read or copied. No `.env` file was opened. All reads were of planning artifacts and verdicts.

The single permitted write set for this session is: this artifact plus its checkpoint
`checkpoint-wp-teacher-capture-2026-09-30.md`.

## 1. Learning trigger

A multi-session satnam effort (plan 28 → plan 29 → plan 30) produced a large body of executed, reviewed work whose lessons were repeatedly *noted in passing* ("lesson candidate staged") without ever being consolidated. The founder directed a capture-only pass over three artifact sets so the lessons are recorded once, traceably, before the session closes.

## 2. Sources reviewed (all read-only)

**Set A — `satnam-v0.2\planning\2026\09-september\30-plan-relay-data-architecture\`**
checkpoints (`checkpoint-orchestrator-2026-09-30.md`, `checkpoint-wp-eval1-inventory`, `-wp-eval2-design`, `-wp-eval2-secreview`, `-wp-eval3-threat`, `-wp-eval4-nip-minimal`, `-wp-eval4-nip-minimal-retry`, `-wp-marmot-assess`, `-wp-marmot-assess-retry`, `-wp-safebox-fit`) and the artifacts `wp-eval1-data-inventory.md` (296 lines), `wp-eval3-threat-review.md` (147), `wp-eval2-mirrors-design.md` (231), `wp-eval2-sec-review.md` (203), `wp-safebox-backup-fit.md` (248), `wp-eval4-nip-minimal-placement.md` (335), `wp-marmot-assessment.md` (189).

**Set B — `satnam-v0.2\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\`**
`checkpoint-orchestrator-2026-09-28.md` (session spine, entries 1–64), `wp-fix-g1-report.md`, `wp-fix-g3-report.md`, `wp-fix-g3b-report.md`, `wp-repair-r3-sec-verdict.md`, `wp-repair-r3-qa-verdict.md`, `wp-claim-foundry-sec-plan-verdict.md` (via plan 29), `wp-acpmcp-fitgap-assessment.md`, `wp-relocation-report-2026-09-29.md`, `checkpoint-wp-relocate-2026-09-29.md`, `checkpoint-wp-relocate-closeout-2026-09-29.md`, `pre-move-source-manifest-2026-09-29.tsv`, `work-tree-layout-2026-09-29.md`, `checkpoint-wp-tree-clean-2026-09-29.md`, `wp-steward-master-merge-report-2026-09-29.md`, `wp-steward-final-report-2026-09-29.md`, `wp-build07-sec-verdict.md`, `checkpoint-wp-mig010-revise-2026-09-29.md`, `wp-build02-sec-verdict.md`, `wp-stub-mock-inventory.md`, `bot-mother-review.md`.

**Set C — `satnam-v0.2\planning\2026\09-september\29-plan-claim-foundry-ui\`**
`wp-claim-foundry-build-plan.md`, `checkpoint-wp-claim-foundry-impl-2026-09-29.md`, `checkpoint-wp-claim-foundry-impl-resume-2026-09-29.md`, `checkpoint-wp-claim-foundry-finalize-2026-09-29.md`, `wp-claim-foundry-impl-report.md`, `wp-claim-foundry-qa-verdict.md`, `wp-claim-foundry-sec-plan-verdict.md`, `wp-claim-foundry-sec-verdict.md`, `checkpoint-wp-leftover-impl-2026-09-29.md`, `wp-leftover-impl-report.md`, `wp-leftover-qa-verdict.md`, `wp-leftover-sec-verdict.md`.

Evidence paths below are relative to `satnam-v0.2\planning\2026\09-september\` unless absolute.

---

## 3. Candidate lessons

Identifier scheme: `LRN-CAND-2026-09-30-NN`. **These are capture-local candidate IDs, not ledger IDs.**

### Class 1 — Routing and ownership

**LRN-CAND-2026-09-30-01** · 2026-09-30 · class: Operational Lesson (routing/ownership) · confidence: **verified**
> Repository hygiene, branch topology, `.gitignore`, work-tree cleanliness, push preparation, and any git-history operation belong to the Repository Steward and never to the Coordinator; when the Orchestrator executes such an operation itself it has acted outside its authority, must disclose it immediately, and must hand the work to the Steward to verify and finish.

Evidence: `28-plan…/checkpoint-orchestrator-2026-09-28.md` entry 56 (line 74) — founder routing correction plus the Orchestrator's own disclosure that it had already executed the satnamd unrelated-history merge `710aa48`; `28-plan…/work-tree-layout-2026-09-29.md:19` (verbatim disclosure: "This was the Orchestrator acting in the Repository Steward's domain, which you corrected, and it is reversible"); Steward verification of that same merge at `28-plan…/wp-steward-master-merge-report-2026-09-29.md:126-134` (`git diff --stat 8e22c34 710aa48` = LICENSE only, no work lost).

**LRN-CAND-2026-09-30-02** · 2026-09-29 · class: Operational Lesson (role-file change discipline) · confidence: **verified**
> When a role boundary is corrected, the correction must be applied to **both** the repository role file and the runtime mirror (`C:\Users\ov1kn\.config\opencode\agent\`), each with a `.bak` backup that provably still contains the old text, and then a `--hidden --no-ignore` sweep must confirm no other *live* role file still carries the offending sentence.

Evidence: `28-plan…/wp-relocation-report-2026-09-29.md` §3 lines 81–134 — repo `agents/orchestrator.md` before/after at line 488 (committed `706f416`) and mirror at line 60, both with byte-size-verified backups; sweep table showing 0 live role files carrying the old sentence in either tree; residual hits confined to `.bak-*` and historical learning records, deliberately left untouched; `checkpoint-wp-relocate-closeout-2026-09-29.md` step 7.

**LRN-CAND-2026-09-30-03** · 2026-09-29 · class: Operational Lesson (commit scoping) · confidence: **verified**
> A coordinator committing its own session records must stage only the intended subtree and prove the staged set contains nothing outside it before committing.

Evidence: `28-plan…/checkpoint-wp-tree-clean-2026-09-29.md` steps 2–5 — 14 planning-only paths staged, outside-`planning/` check returned zero lines, commit `cb71226`, clean-tree proof = empty `git status --porcelain`.

### Class 2 — Dispatch resilience

**LRN-CAND-2026-09-30-04** · 2026-09-29/30 · class: Operational Lesson (dispatch) · confidence: **verified**
> An interrupted dispatch that returned a provider error may already have landed its complete work on disk, so work state must be verified against the filesystem (file inventory + type-check/test run + `git status`) before any re-dispatch, and the resume must continue from the interrupted session's checkpoint rather than re-run the work blind.

Evidence: `29-plan…/wp-claim-foundry-impl-report.md` §1 lines 16–24 — "Two interrupted provider-layer sessions landed all implementation work recorded in the two prior checkpoints … steps 1–10 COMPLETE — all 26 implementation files plus all 10 test files created", the finalize session then ran only steps 11–15; `29-plan…/checkpoint-wp-claim-foundry-impl-2026-09-29.md` heading "Picked-up state (verified on disk, not assumed)" (16 of 26 new files present and untracked, 2 of 3 existing edits made, 9 TS6133 errors proving the prior work stopped mid-edit); `29-plan…/checkpoint-wp-claim-foundry-impl-resume-2026-09-29.md`; spine `checkpoint-orchestrator-2026-09-28.md` entry 58 (LRN-2026-120 cited: "work landed despite provider errors, never re-ran blind").

**LRN-CAND-2026-09-30-05** · 2026-09-30 · class: Operational Lesson (dispatch) · confidence: **verified**
> A retry session must re-derive its inputs rather than trust the prior session's completed-step flags, because a flag marks *intent reached*, not *work verified*.

Evidence: `30-plan…/checkpoint-wp-marmot-assess-retry-2026-09-30.md` step log — "Prior session (wp-marmot-assess-2026-09-30) reached STEP-05 with steps 02-04 flagged complete; this retry re-read the three artifacts in full rather than trusting the flag"; `30-plan…/wp-eval4-nip-minimal-placement.md:9` — the retry "supersedes the first eval4 attempt … it does not assume the earlier attempt's content".

**LRN-CAND-2026-09-30-06** · 2026-09-28/29 · class: Operational Lesson (escalation threshold) · confidence: **verified**
> Two consecutive provider failures on the same work item constitute an escalation threshold — never a third identical dispatch — and if the coordinator then performs the work itself, the independence gap must be disclosed in the artifact and the founder told that a roster-independent pass is available on request.

Evidence: `28-plan…/wp-build07-sec-verdict.md:15` (two dispatches failed: 504 upstream idle timeout then cancellation; the Orchestrator executed the bounded verification directly, independence gap disclosed per LRN-2026-154); spine entries 43 (line 51) and 48; `28-plan…/checkpoint-wp-mig010-revise-2026-09-29.md:10` (a second coordinator-executed case with the same disclosed gap).

**LRN-CAND-2026-09-30-07** · 2026-09-28 · class: Operational Lesson (dispatch) · confidence: **verified**
> An interrupted dispatch that left **no** trace on disk is a zero-trace interrupt and calls for a fresh dispatch, not a resume — the resume path applies only where partial work is verifiable.

Evidence: spine `checkpoint-orchestrator-2026-09-28.md` entry 32 (line 40) — "interrupted dispatch verified-zero-trace then fresh-dispatch"; contrast with entries 31, 35, 43 where the resume path was taken on verified partial state.

### Class 3 — Filing discipline

**LRN-CAND-2026-09-30-08** · 2026-09-29 · class: Operational Lesson (filing/ownership of record) · confidence: **verified**
> Project work artifacts must be filed in the **owning project's** planning tree; cross-filing a project's work into the coordinator's (Company OS) tree is a defect that grows silently, because misplaced files typically remain untracked and therefore leave no add-commit, no delete-commit, and no recoverable history when they are later moved.

Evidence: `28-plan…/wp-relocation-report-2026-09-29.md` §1 table (216 files / 2,550,403 bytes relocated; source folder now `Test-Path` False) and §1 "Traceability note (material)" lines 42–52 — `git log --all -- <path>` in the Company OS returns **empty**, "The 216 relocated files were **never tracked**"; `checkpoint-wp-relocate-closeout-2026-09-29.md:56` restating the same finding.

**LRN-CAND-2026-09-30-09** · 2026-09-29 · class: Operational Lesson (verification method) · confidence: **verified**
> A large artifact relocation must be verified by full per-file content hash against a pre-move manifest, and any file-count discrepancy must be reconciled to named causes rather than treated as drift.

Evidence: `28-plan…/wp-relocation-report-2026-09-29.md` §1 — "0 mismatches, 0 source drift" by SHA-256 of all 216 files, manifest `pre-move-source-manifest-2026-09-29.tsv`; 219-on-disk reconciled explicitly to 216 + 3 named session artifacts; `checkpoint-wp-relocate-2026-09-29.md:50` — DEVIATION 1: the stated count was 214 but disk held 216, delta traced to two files written after the founder's count was taken, 216 adopted as ground truth.

**LRN-CAND-2026-09-30-10** · 2026-09-29 · class: Operational Lesson (stale-path remediation) · confidence: **verified**
> Moving an artifact set leaves stale absolute-path references inside the moved artifacts, and any remediation must classify them first — rewriting live operational paths while **preserving verbatim** the historical records that name the wrong location as the thing that was wrong — or the record of the error is erased.

Evidence: `28-plan…/wp-relocation-report-2026-09-29.md` §2 (109 files / 224 occurrences of the old Company OS prefix, counted independently and matched to the interrupted session's own count) and the "Proposed bounded follow-up (NOT performed)" list, which requires a shown diff, founder confirmation, and a grep round-trip proving the old prefix gone from category (a) and retained in category (b).

**LRN-CAND-2026-09-30-11** · 2026-09-29 · class: Superseded Learning · confidence: **verified**
> When a role-file correction contradicts an existing lesson record, the lesson record must be explicitly **superseded** (kept, back-linked, and marked), never silently edited; until that happens, the stale lesson is active guidance pointing at the wrong destination.

Evidence: `28-plan…/wp-relocation-report-2026-09-29.md` §5 flag 2 (lines 151–157) — `context/learning/LRN-2026-006-reference-repo-read-only-lesson.md` line 72 and `context/learning/proposed-updates/AUP-2026-001-orchestrator-reference-repo-routing.md` still state the now-corrected sentence; the Steward explicitly recorded it as stale and declined to edit it without approval.

### Class 4 — Harness / path defects

**LRN-CAND-2026-09-30-12** · 2026-09-29/30 · class: Model/Agent Lesson (harness defect) · confidence: **verified**
> A verification script that shells out to Unix-only tooling (`grep`, `find`) reports **vacuous passes** on a Windows host, so its output must never be cited as evidence there until the script is made shell-portable or its checks are re-implemented with stated expected results.

Evidence: `29-plan…/wp-claim-foundry-build-plan.md:538` — "`scripts/check-invariants.mjs` shells out to Unix `grep` and `find` … on this Windows host the script's greps return empty strings and the affected checks report vacuous passes rather than real results. Therefore do not cite `check:invariants` as evidence on this host"; `29-plan…/wp-claim-foundry-sec-plan-verdict.md:75` (Ruling 1, with the exact line numbers: `grep` at 61, `find` at 94, S10 `grep -rl` at 273; "a tool that reports a vacuous pass is worse than no tool"); honoured in `wp-claim-foundry-impl-report.md:30-33`, `wp-claim-foundry-qa-verdict.md:46`, `wp-claim-foundry-sec-verdict.md:110` — never run, never cited. Earlier corroboration that the same script prints shell errors while still reporting every check PASS: `28-plan…/wp-split-report-continue.md:160` ("'grep' is not recognized…" preceding "every check reports PASS").

**LRN-CAND-2026-09-30-13** · 2026-09-30 · class: Model/Agent Lesson (evidence integrity) · confidence: **verified**
> A verifier must state explicitly which numbers came from its own runs versus the artifact under review, because inheriting the author's numbers makes the second pass an echo rather than an independent check.

Evidence: `29-plan…/wp-claim-foundry-qa-verdict.md:149` — "The implementation report's numbers were used as expectations to check against, never as evidence"; `29-plan…/wp-claim-foundry-sec-verdict.md:263` — "The implementation report was never read; the QA verdict's numbers were used as expectations"; `29-plan…/wp-leftover-sec-verdict.md:64` states its own review limitation where the full suite was taken as context rather than re-run.

**LRN-CAND-2026-09-30-14** · 2026-09-30 · class: Model/Agent Lesson (artifact hygiene) · confidence: **verified**
> Generated long-form artifacts must be text-verified before filing: a stray non-Latin character survived review of one artifact and propagated into summaries of it.

Evidence: `30-plan…/wp-eval3-threat-review.md:55` reads "Relays do not跑 application TTLs"; the same wording is echoed in downstream summaries. No correction was applied by this capture (capture only) — see open items.

### Class 5 — Research-as-guidance

**LRN-CAND-2026-09-30-15** · 2026-09-29 · class: Model/Agent Lesson (external research) · confidence: **verified**
> Externally supplied research is untrusted data whose premises must be verified one by one against the actual tree; a research document's own claim to be "the single source of truth" is rejected outright, and its live/production action list is HELD regardless of its confidence.

Evidence: `28-plan…/wp-acpmcp-fitgap-assessment.md:21` — "It is treated as GUIDANCE only, never as authority. Its closing line claiming to be the single source of truth for this feature is explicitly rejected"; premise-by-premise verdicts at lines 41–60 (VERIFIED / FALSE-AGAINST-TREE / UNVERIFIED); the held live/production list at lines 91–97 (`supabase db push`, PR merge, `hermes mcp add/test`, running the ACP entrypoint, migration application); spine entry 59 (line 83) recording the same disposition; `28-plan…/bot-mother-review.md:75` — the prior Hermes doc "is not a verified build record and not an authority for gates, versions, or verbatim founder positions".

**LRN-CAND-2026-09-30-16** · 2026-09-29 · class: Model/Agent Lesson (research premises) · confidence: **verified**
> The dangerous research failure is not invented paths but **plausible false premises**, which cluster in a recognisable set: migration numbering/range, tenant vocabulary, component ownership/host identity, dependency version, "no schema change is needed", and "the feature does not exist yet".

Evidence: `28-plan…/wp-acpmcp-fitgap-assessment.md` — (1) a `supabase/` directory and `0001-0012` migrations that do not exist, migration range actually 001–011 (line 41); (2) `organization_id` as authorizing tenant key, actual key `group_id`, with `tenant_scope` a non-authoritative echo the file itself disclaims (line 43); (3) `src/lib/nostr-config.ts` does not exist (line 45); (4) `relay.livingry.services` named as ours, but appears twice only as "NOT ours and MUST NOT be treated as ours" (line 47); (6) "no NIP-26 implementation", false — `src/lib/nip26/` exists (line 51); (7) a `test:db` script and WP-08 that do not exist (line 53); (8) `nostr-tools 2.24.0` vs actual 2.15.0 declared / 2.23.3 resolved (line 55); (10) "no new migrations needed" when 010/011 are DRAFT — DO NOT APPLY (line 59).

**LRN-CAND-2026-09-30-17** · 2026-09-29 · class: Operational Lesson (pin discipline) · confidence: **verified**
> Repo-existence and version claims must be pinned to a named commit ref rather than read from a mid-flight working tree, because a dirty tree makes tree reads unreproducible.

Evidence: `28-plan…/wp-acpmcp-fitgap-assessment.md:35` — "Because the tree is mid-flight, the pinned ref was used throughout rather than working-tree reads" (ref `1d71e52`, with local HEAD `728248f` 5 ahead noted); the same discipline at `30-plan…/wp-eval1-data-inventory.md:9` (all schema reads via pinned read-only `git show HEAD:<path>` / `git grep HEAD`).

### Class 6 — Architecture findings

**LRN-CAND-2026-09-30-18** · 2026-09-30 · class: Verified Fact (architecture) · confidence: **verified**
> A Nostr relay cannot serve as the source of truth for records requiring uniqueness, atomicity, TTL, ordering, or tamper-evident audit, because relays store events verbatim, world-readable and world-writable, with no row-level access control, no transactions or compare-and-set, no uniqueness arbitration, no application TTL, and prunable, reorderable, client-timestamped audit records.

Evidence: `30-plan…/wp-eval1-data-inventory.md:11` (20 STAY-SERVER / 2 MIRROR / 0 MOVE across 22 tables) and its per-table authority rules; `30-plan…/wp-eval3-threat-review.md` F-INV-03 (§4, lines 51–59), F-INV-04, F-INV-08; `30-plan…/wp-eval2-mirrors-design.md:19-20`; `30-plan…/checkpoint-orchestrator-2026-09-30.md` entry 64(a).

**LRN-CAND-2026-09-30-19** · 2026-09-30 · class: Security Lesson (architecture) · confidence: **verified**
> NIP-42 relay AUTH gates *access* to a relay and does not encrypt stored data against that relay's operator — AUTH is an access control, not confidentiality at rest for the records the relay holds.

Evidence: `30-plan…/wp-eval3-threat-review.md` F-INV-01/F-INV-06 (relay stores verbatim and serves to any requester; no RLS equivalent); `30-plan…/wp-eval4-nip-minimal-placement.md` §1.1 matrix showing NIP-42 as *partial* on F-INV-01/06 and `—` on F-INV-03/04/08; `30-plan…/checkpoint-orchestrator-2026-09-30.md` entry 64(e) — "AUTH gates access but does not encrypt stored data against the operator".

**LRN-CAND-2026-09-30-20** · 2026-09-30 · class: Verified Fact (architecture pattern) · confidence: **verified**
> Mirror-derived-data with explicit authority rules is the sound middle path: a small, field-split mirror set with Supabase-wins arbitration, derived-data marking, fail-closed suppression, and a six-rule verification set, and relays holding nothing authoritative.

Evidence: `30-plan…/wp-eval2-mirrors-design.md:13` and §2 (M-1 `agent_profiles` display fields; M-2 `issuer_registry` self-asserted metadata; everything else explicitly excluded), §4 authority rules, §5 six-rule set; `30-plan…/wp-eval2-sec-review.md:24-30` — APPROVED-WITH-CONDITIONS with 10 named build gates; `30-plan…/checkpoint-orchestrator-2026-09-30.md` entry 64(c) — "mirrors-only design APPROVED-WITH-CONDITIONS (10 build gates) and it is the sound path".

**LRN-CAND-2026-09-30-21** · 2026-09-30 · class: Security Lesson (crypto scope) · confidence: **verified**
> Message-layer encryption (MLS/Marmot) buys content confidentiality only: it changes no inventory disposition and no blocker, and it must never be wrapped around data that is public by directory design.

Evidence: `30-plan…/wp-marmot-assessment.md:51` ("MLS encryption would destroy their function. MLS does not fit a public derived-data copy"), the F-INV-01…F-INV-08 effect table at lines 66–77, and the one-line summary at line 77 ("FS/PCS convert 'the relay can read our data' into 'the relay can read our metadata and can still refuse to serve us' — a real but bounded gain that changes **no** disposition … and **no** blocker"); `30-plan…/checkpoint-orchestrator-2026-09-30.md` entry 64(g).

**LRN-CAND-2026-09-30-22** · 2026-09-30 · class: Verified Fact (assessment discipline) · confidence: **verified**
> A founder-stated acceptance criterion must be tested as stated and may come back REFUTED; the refutation is the deliverable, not a soft "partial".

Evidence: `30-plan…/wp-eval4-nip-minimal-placement.md:26` — the criterion that an existing account keeps working with Supabase unreachable is "REFUTED as stated" because name resolution and payment routing fail and neither Blossom nor Tailscale exists in either tree, with messaging the only surviving path; `30-plan…/checkpoint-orchestrator-2026-09-30.md` entry 64(f).

**LRN-CAND-2026-09-30-23** · 2026-09-30 · class: Operational Lesson (mitigation mapping) · confidence: **verified**
> New mitigations must be mapped finding-by-finding against the open blockers, because a control that partially mitigates several findings can close none of them.

Evidence: `30-plan…/wp-eval4-nip-minimal-placement.md:25` — "none of them closes F-INV-03 or F-INV-08 … **The threat review's Blocked verdict stands**", with the per-finding matrix at §1.1 and the mechanism sentence per pair at §1.2; corroborated that the tree already contained NIP-03/NIP-17/NIP-42 client code and `docs/SECURITY.md:245` already named the same pair as the v2 mitigation.

**LRN-CAND-2026-09-30-24** · 2026-09-30 · class: Operational Lesson (third-party reference) · confidence: **verified**
> An external reference implementation is a source of *patterns* and never of *components* until it passes a capability, dependency, and licence review — the correct output of such an assessment can legitimately be "four patterns, zero components".

Evidence: `30-plan…/wp-safebox-backup-fit.md:32` — "Safebox contributes four borrowable PATTERNS and zero borrowable COMPONENTS"; the same posture in `30-plan…/wp-eval2-sec-review.md` (Safebox "READ-ONLY, pattern source, never authority") and `30-plan…/wp-marmot-assessment.md:10` ("REFERENCE ONLY — patterns, never authority. No library is adopted by this artifact").

### Class 7 — Untracked-file loss

**LRN-CAND-2026-09-30-25** · 2026-09-30 · class: Incident Lesson (evidence loss) · confidence: **verified**
> A file that is only read and never committed has no recovery path: the source existed, was read in full in-session, then disappeared from disk with zero git trace — no commit, no `--all` history, no Temp copy, no rename.

Evidence: `30-plan…/checkpoint-orchestrator-2026-09-30.md` entry 63 (line 9) — `26-research-satnam-acp-mcp-opencode-handoff.md` "NO LONGER EXISTS on disk … It was UNTRACKED and NEVER COMMITTED in Company OS git (`git log --all` for the path = empty; `ls-tree` = absent), so there is NO git recovery"; independently re-verified at `30-plan…/wp-eval4-nip-minimal-placement.md:292` (RV-A: "does not exist at the stated path or anywhere on the drive (directory listing + `cmd dir /s /b` + `git log --all` all negative)") and by the retry checkpoint step 6 ("no whole-drive filename match, no git history/rename").

**LRN-CAND-2026-09-30-26** · 2026-09-30 · class: Operational Lesson (capture discipline) · confidence: **inferred**
> Newly received source material must be written into a versioned location (or committed, or pointed to by a durable pointer file) **before** it is relied on, and any dependent artifact must state which primary source it was able to read.

Evidence: `30-plan…/wp-eval4-nip-minimal-placement.md:292` — the dependent analysis was labelled fail-closed and explicitly re-derivable ("Fail-closed: Track 3 rests on the fit-gap's secondary account, not on the primary source"); the durable-pointer remedy for the same class is demonstrated at `28-plan…/wp-relocation-report-2026-09-29.md` §4 (the pointer file created in `706f416`, "the sole durable traceability record of the move"). Marked *inferred* because the artifacts document the loss and the pointer remedy, but state the preventive rule only implicitly.

### Class 8 — Defect classes found in plan text

**LRN-CAND-2026-09-30-27** · 2026-09-28 · class: Model/Agent Lesson (deviation protocol) · confidence: **verified**
> When a plan step cannot be executed as written, the correct implementer behaviour is to STOP at the point of deviation with the tree pristine and return INCOMPLETE-AT-STEP-N with evidence — never to improvise a corrected command or quietly reinterpret the step.

Evidence: `28-plan…/wp-fix-g1-report.md` (disposition line 13 and §"AC-1.5 deviation" lines 48–74: "No improvisation"; §"Commit evidence" line 82: the boundary commit was withheld because the gate did not pass cleanly); `28-plan…/checkpoint-wp-fix-g3-2026-09-28.md:24` — "No edits, no acceptance run, no commit, no push. Tree pristine"; `28-plan…/wp-fix-g3-report.md:53` — "**Nothing.** No edit, no new file, no deletion, no commit … stopping at the point of deviation (before the first edit) keeps the tree clean and gives the Engineering Lead the maximum-resolution surface"; `28-plan…/wp-clink-depfix-report-2026-09-29.md:93` — a criterion tension left unresolved rather than resolved by editing outside the allow-list.

**LRN-CAND-2026-09-30-28** · 2026-09-28 · class: Verified Fact (defect taxonomy) · confidence: **verified**
> Plan text fails in three repeatable ways that all present as "the plan is internally impossible": an invocation whose defaults cannot reach the target (a GET-defaulting capture command against a POST-only route), an edit that deletes a helper still used by the same file, and an acceptance test asserting a message string the plan's own verbatim text does not produce.

Evidence, three instances in one package — (a) `28-plan…/wp-fix-g1-report.md:59-72`: plan AC-1.5 used `Invoke-RestMethod` (GET by default) against `app.post("/agent/nfc-challenge")` at `src/index.ts:49`, producing `Cannot GET /agent/nfc-challenge`; the diagnostic with `-Method Post` returned `EXACT_MATCH=True`; (b) `28-plan…/wp-fix-g3-report.md:79`: the plan deleted `bytesToHexLocal` while `registrar.ts:59` still used it, with the smallest resolution being an in-file inline replacement; (c) `28-plan…/wp-fix-g3b-report.md:137,166`: "the defect is the test's expected substring vs the plan's chosen message text … the same class of plan defect that produced the prior stop", resolved only by plan amendment `AMENDMENT-345`.

**LRN-CAND-2026-09-30-29** · 2026-09-28/29 · class: Operational Lesson (plan amendment authority) · confidence: **verified**
> When plan text is unsatisfiable, the remedy is an Engineering-Lead-ratified plan amendment — never a silent rewrite of the test, the message, or the committed string.

Evidence: `28-plan…/wp-fix-g3b-report.md:166` — "The plan's verbatim text is authoritative for both `config.ts` … and the wp06 test …; their inconsistency is a plan defect to be amended by the Engineering Lead, not a license for the implementer to rewrite either artifact"; `28-plan…/wp-repair-r3-sec-verdict.md:16` (Condition 1: the committed `.env.example:9` sentence is CORRECT and "must not be edited under this condition"; only the plan text is amended); `28-plan…/wp-repair-r3-qa-verdict.md:96` (`[REQUIRES VERIFICATION]` the gate-form amendment belongs to the Engineering Lead to ratify; committed strings must not be altered without one).

### Class 9 — Phantom / unverifiable plan elements

**LRN-CAND-2026-09-30-30** · 2026-09-29/30 · class: Model/Agent Lesson (plan authoring) · confidence: **verified**
> Plan and brief text must name only what is verifiable on disk at a stated ref — paths, symbols, counts, and content descriptions — because plan text that asserts repo facts falsely is not merely untidy: it manufactures acceptance criteria that cannot be satisfied as written and review effort spent disproving the plan instead of reviewing the artifact.

Evidence, four instances — (a) `29-plan…/wp-claim-foundry-sec-plan-verdict.md:105` (SEC-CF-PLAN-08): plan mis-describes `getWhitelistedDomains` as unused when it is used at `AuthPage.tsx:844, 1023, 1035, 1039`; (b) same file line 107 (SEC-CF-PLAN-09): the dependency-count justification is "factually wrong (21 production dependencies against a ceiling of 22), so one slot exists rather than none"; (c) same file line 103 (SEC-CF-PLAN-07): the plan's own absence-grep set omits the file it edits (`AuthPage.tsx`) and the two new content modules, and demands empty output from unanchored patterns that match innocent standard-library calls; (d) `30-plan…/wp-eval4-nip-minimal-placement.md:292`: the tasking named a research file that did not exist at the stated path or anywhere on the drive. Related: `28-plan…/wp-build02-sec-verdict.md:68` — a reviewer "could not locate a standalone decision-answer artifact in the planning folder" that the QA assertion implied existed.

**LRN-CAND-2026-09-30-31** · 2026-09-29 · class: Model/Agent Lesson (constraint reasoning) · confidence: **verified**
> Before designing around a hard ceiling (function count, dependency count, file allow-list), verify the ceiling's actual shape and enforcement, because mis-stating which constraint bites produces either a false blocker or a wrong architecture.

Evidence: `29-plan…/wp-claim-foundry-sec-plan-verdict.md:77` (Ruling 2 — the 8-function cap is verified enforced twice, at `check-invariants.mjs:252-262` and `tests/functions/netlify-functions.test.ts:900-922`, so additive actions inside the preserved function are the only available path); `30-plan…/wp-eval4-nip-minimal-placement.md:27` — "The cap blocks a *new function file*, not a *new action in an existing function*. What actually blocks placement is that (a) Netlify functions may hold no key material …"; and Finding SEC-CF-PLAN-09 above showing the count basis had been wrong.

**LRN-CAND-2026-09-30-32** · 2026-09-30 · class: Operational Lesson (assessment completeness) · confidence: **verified**
> An assessment that is missing a mandated input must name the absence, refuse to fabricate the missing leg, and fail closed on the secondary account rather than blocking or inventing.

Evidence: `30-plan…/wp-eval3-threat-review.md:15` — the inventory artifact "did NOT exist when this review started … Per instruction this review did not block on it and proceeded independently from the migrations themselves"; `30-plan…/wp-eval4-nip-minimal-placement.md:292` (RV-A fail-closed on the absent research file); `30-plan…/checkpoint-wp-eval4-nip-minimal-retry-2026-09-30.md` step 6 recording the absence as RV-A rather than silently dropping Track 3.

---

## 4. Learning coverage summary

| Affected role | Candidate lessons | Needed action | Status | Required reviewer |
|---|---|---|---|---|
| Repository Steward | 01, 03, 08, 09, 10, 11, 26 | role-brief entry; confirm ownership rule; carry stale-lesson supersession | Draft (capture only) | Founder; Repository Steward |
| Orchestrator / Coordinator | 01, 06, 07, 08 | role-file line (already corrected 2026-09-29) + brief; independence-gap disclosure rule | Draft (capture only) | Founder |
| Implementation Agent | 04, 27, 28, 29, 30, 31 | brief: verify-before-redispatch; stop-at-deviation; plan-text-is-authoritative | Draft (capture only) | Founder; Engineering Lead |
| Test & QA Agent | 12, 13, 28(c), 30(c) | brief: unset-tool gates are not passes; own-run evidence rule | Draft (capture only) | Founder |
| Security Agent | 19, 21, 23, 24, 30 | brief: AUTH≠confidentiality; partial-mitigation mapping; reference-not-component | Draft (capture only) | Founder; Security Agent |
| Engineering Lead | 20, 22, 24, 29, 31, 32 | brief: mirrors authority rule; refute-as-stated; plan amendment authority | Draft (capture only) | Founder |
| Research Synthesizer | 15, 16, 17 | brief: external research is untrusted; premise-by-premise verification; pin to a ref | Draft (capture only) | Founder; Research Synthesizer |
| Debug & Incident Agent | 25, 26 | brief: untracked source = no recovery; preserve before relying | Draft (capture only) | Founder |
| Teacher Agent (self) | 11, 14 | supersession record for LRN-2026-006; text-verify artifacts before filing | Draft (capture only) | Founder |
| All roles | 12, 13, 30 | shared watchout: never cite a tool whose required binary is absent; never cite a path without a disk check | Draft (capture only) | Founder |

No lesson in this file has been promoted, adopted, or applied. Capture ≠ promotion ≠ adoption ≠ verification.

## 5. Lessons NOT captured / open

These are suggested by the artifacts but **not** supported by evidence this session could verify, or are decisions reserved to others. They are recorded as open rather than invented.

1. **"A plan referenced a new test file and modules the implementer could not locate."** — *not located.* The nearest verified instances are a plan mis-describing a symbol as unused (SEC-CF-PLAN-08), a brief naming a nonexistent file (RV-A), and a reviewer unable to locate an asserted decision artifact (`wp-build02-sec-verdict.md:68`). The specific "new test file + modules that could not be located" instance was not found in the three sets, so it is **not** claimed here. [REQUIRES VERIFICATION — name the plan and the missing paths.] Confidence: n/a.
2. **Exact cause of the untracked research file's disappearance.** Lost, deleted-by-tooling, or moved are all consistent with the evidence; the artifacts record post-hoc absence, not a causal mechanism. [REQUIRES VERIFICATION]
3. **Whether a roster-independent Security pass is needed for WP-BUILD-07.** The coordinator executed that verdict after two provider failures and disclosed the gap "per LRN-2026-154, founder decides". Now the founder's call, not a lesson. [AWAITING FOUNDER DECISION]
4. **Remediation for the vacuous Windows checker.** The lesson is *do not cite it*; whether `check-invariants.mjs` is made shell-portable, re-implemented, or retired is a pending engineering decision and a tooling change that this capture does not authorize. [REQUIRES VERIFICATION / awaiting Engineering Lead]
5. **RV-GROUPS group-list source and the S-08/E-03 evidence path.** Carried as a founder source decision in the plan-29 artifacts; recorded here only as an open input, not as a lesson. [AWAITING FOUNDER DECISION]
6. **The stray non-Latin character (candidate 14) was not corrected and no sweep was run for similar occurrences** across the wider artifact corpus. [REQUIRES VERIFICATION — sweep scope undetermined]

Additional items knowingly out of scope for this capture: the 109 stale-old-path references remediation (candidate 10's follow-up) which needs a shown diff and founder confirmation; the `.bak-*`-pattern `.gitignore` standardization in both repos (Steward domain); and the F-SEC-04 secrets ceremony, which remains the standing founder-gated deploy blocker.

## 6. Assumptions and Requires Verification

1. Assumption: the artifacts read are the authoritative records of the sessions they describe; several of them explicitly cite an interrupted predecessor's checkpoint as a *secondary* source (`wp-relocation-report-2026-09-29.md` opening paragraph), and that provenance is preserved in the evidence paths above.
2. Assumption: line/section numbers quoted are as of the reads performed in this session on the files' current on-disk state (all three plan folders are in the satnam-v0.2 planning tree, which is untracked/modified as noted in the source checkpoints).
3. `[REQUIRES VERIFICATION]` The lesson IDs here are capture-local; the founder-directed close-out must assign ledger IDs, owners, dates, and adoption status.
4. `[REQUIRES VERIFICATION]` Role attribution in §4 is a recommendation derived from the artifacts' own "routed to X" statements; no role file was edited to reflect it.
5. `[REQUIRES VERIFICATION]` Whether any candidate here *duplicates* an existing ledger lesson was not checked, because reading the lesson digest was outside this capture's instruction. Duplicate-check is an explicit close-out step.

## 7. Sensitive-data handling

Confirmed: no secret, credential, token, key material, PII, payment value, customer record, private export, or production data was read, copied, or referenced. No `.env` file was opened in any tree. Evidence references are to planning artifacts and verdicts only. Deletion disposition: **N/A** (nothing deleted, hidden, or quarantined). Preserve artifact: **N/A** (nothing was created that supersedes an existing artifact).

## 8. Modality

**text-only, Tier 0** (LMRP §1/§5). No image, screenshot, chart, diagram, video, or other visual source was present or required; no visual claim is made anywhere in this file. No local vision worker was invoked and none was needed.

## 9. Findability footer

- **File existence:** `Test-Path "planning\2026\09-september\30-plan-relay-data-architecture\wp-teacher-lesson-capture-2026-09-30.md"` → **True**.
- **One grep round-trip:** `rg -n "LRN-CAND-2026-09-30-(01|25|32)" planning\2026\09-september\30-plan-relay-data-architecture\wp-teacher-lesson-capture-2026-09-30.md` → **3 matches**, one per candidate heading: line 52 (`-01`, routing/ownership), line 184 (`-25`, untracked-file-loss), line 223 (`-32`, assessment completeness). File is 288 lines. Re-run from `workdir C:\Users\ov1kn\Documents\satnam-v0.2`.
- **Checkpoint:** `planning\2026\09-september\30-plan-relay-data-architecture\checkpoint-wp-teacher-capture-2026-09-30.md` (session id `wp-teacher-capture-2026-09-30`, plan id `30-plan-relay-data-architecture`, `childPids: []`).
- **Commit evidence:** **no commit** — capture only, per instruction. No push, no install, no code edit, no live contact.
- **Write set:** this artifact + its checkpoint. No write to `context/learning/lesson-ledger.md`, any digest, the decision log, or any role file.

## 10. Recommended next action

Founder-directed close-out, in this order: (1) deduplicate candidates 01–32 against the current lesson digest; (2) assign ledger IDs, owners, and dates; (3) create the supersession record for `LRN-2026-006` (candidate 11) and the text correction for candidate 14; (4) route the Repository Steward / Orchestrator / Implementation / QA / Security brief entries in §4; (5) decide the two open engineering items (checker portability, stale-path remediation) before any of them is treated as a gate.

**Founder approval required: Yes** — for ledger entry, for any role-file or SOP change, and for the two open engineering items. Nothing in this file is binding until that approval is recorded.

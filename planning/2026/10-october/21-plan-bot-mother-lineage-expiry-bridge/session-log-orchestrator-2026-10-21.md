---
title: Session Log — Orchestrator — 2026-10-21 — Bot-Mother lineage and expiry
type: plan
date: 2026-10-21
project: satnam-v0.2
status: active
tags: [session-log, orchestrator, bot-mother, lineage, expiry, satnam-v0.2]
---

# Session Log — Orchestrator — 2026-10-21

Session-scoped working record. Unnumbered candidate rows, per AGENTS.md Standard E. Not a canonical log; merge only at a founder-directed close-out.

## Provenance

**Task:** Founder asked the engineering, security, dev-ops and QA roster to verify what is possible with Satnam v0.2 as it exists and runs — including a multi-tiered RBAC, MFA and optional threshold signing for a Bot-Mother — then produce a gap analysis and a design to bridge the gaps, in service of passing a planned demo test before live testing. Two technical threads were carried in from the prior turn: a hash-chained spawn log with periodic Merkle roots, and proving two properties (lineage survives an ephemeral leaf; expiry enforced from the durable tier) using only Hermes, two leaves, signed spawn records and one timer-killed leaf.

**Executor:** Orchestrator session, `opencode-go/deepseek-v4.1-flash`. Coordinator direct execution for reconnaissance and drafting. No subagent dispatched — deliberately, and the reason is recorded in the plan's section 7 rather than hidden.

**childPids:** none. No long-running process spawned. No browser instance opened. Text-only task throughout (LMRP Tier 0).

**Commits:** none. No gate passed, so no boundary commit exists. The Satnam repository working tree was not modified by this session; the writes are confined to a new planning folder.

**Files created (all new):**

`planning\2026\10-october\21-plan-bot-mother-lineage-expiry-bridge\00-capability-verification-and-gap-analysis.md`

`planning\2026\10-october\21-plan-bot-mother-lineage-expiry-bridge\01-orchestration-plan-and-bridge-design.md`

`planning\2026\10-october\21-plan-bot-mother-lineage-expiry-bridge\session-log-orchestrator-2026-10-21.md`

**Files read (read-only, Satnam tree):** `README.md`; `database/migrations/010_bot_identity_and_delegation.sql` (488 lines, full); `database/migrations/011_bot_audit_log.sql` (195 lines, full); `planning\2026\10-october\08-plan-supabase-schema-replacement\founder-decision-surface-satnam-v02-live-gate-v2-2026-10-08.md`; `...\founder-decision-record-2026-10-08.md`; `planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\bot-mother-review.md`; `planning\2026\09-september\30-plan-relay-data-architecture\wp-marmot-assessment.md` (189 lines, full). Plus directory listings, `git log`/`status`, and targeted ripgrep sweeps over `src`, `netlify`, `database`, `docs`, `scripts`, `tests`, `planning`.

**Files read (read-only, vault):** `work\active\2026-08-26-satnam-v02-security-campaign-four-hardening-commits-aa59c0ab.md`.

## Verification notes

**V-01 — The subject was located before any role was routed.** The founder named Satnam v0.2 without a path. Dispatching four roles against an unlocated codebase would have produced four empty or invented returns. `C:\Users\ov1kn\Documents\satnam-v0.2` was established by directory listing and confirmed a git repository at `master`/`fb72356`.

**V-02 — The founder's capability claims were verified rather than accepted and rather than doubted.** Bot-Mother, RBAC, MFA and threshold signing were each checked by targeted search. All four are real: `BotMotherBirthSequence.tsx`, the `guardian/steward/adult/offspring` vocabulary in two tables, `009_frost_mfa_bindings.sql`, and `src/lib/frost/*` with `@frostr/bifrost`. The claim held; it was still verified first.

**V-03 — A prior Security assessment already answered the Marmot question, and I adopted its verdict instead of re-deriving it.** `wp-marmot-assessment.md` (2026-09-30, pinned to Marmot commit `07da8ff`) concludes Marmot is reference-only, no library adopted, and that MLS supplies no ordering, no append-only evidence, no TTL and no uniqueness — and states directly that a group transcript is not an audit trail and cannot replace `sign_event_audit`. This is the same conclusion reached independently in the previous turn and it is now doubly evidenced.

**V-04 — Three findings were discovered only by reading the schema and the CI invariants together.** That `nostr_identity_bindings` has no `expires_at` while its grants do; that all eight Netlify Functions are in use against an `S9` cap of eight, which blocks a reaper endpoint; and that `S8`'s dependency cap argues for an in-repo hash chain using WebCrypto rather than a library. None of these would have surfaced from documentation or from the README.

**V-05 — An absence was recorded as an absence.** Hermes appears in exactly one code file in the entire repository, so there is no implemented Hermes-to-Satnam call path. That is recorded as a verified absence of integration, not as proof that no integration is possible.

**V-06 — The demo test was not invented.** A search of `planning` and `docs` surfaced a "five-beat NFC demo plus threshold proof" reference, but nothing identifiable as the founder's demo test. Rather than designing to a guess, the definition is the first founder decision in the plan. A design that passes my reading of intent and not his test would be wasted build.

**V-07 — Module existence was not overstated as module function.** File names and sizes were read for `frost`, `cashu`, `ots`, `mls-types`, `nip-sa`, `nip-skl`, `circle-of-trust` and `sig4sats`. The assessment states plainly that implementations were not read, and that this is the engineering pass's job. This is the boundary between what the Orchestrator can assert and what QA must prove.

**V-08 — WP-0 was not started without authorisation.** Running a full test suite and build inside a repository days from a production gate has a blast radius. It is offered, not taken. No process was spawned and no artifact in `dist/` was touched.

**V-09 — Prior live-gate state was read, not assumed.** The 2026-10-08 decision surface and decision record were read in full. Eighteen conditions and a six-step founder-only sequence are open as recorded. Migrations `012`–`014` appear to close some of them in code but no closing record was found, so the gate is treated as open.

**V-10 — One prior risk was surfaced again rather than dropped because it was old.** The 2026-09-28 review found `C:\Users\ov1kn\satnamd` is not a git repository. Nothing in what was read since resolves it. It is carried forward as the highest-severity item because a live test on an unversioned runtime has no recovery path.

## Candidate decisions (unnumbered — for founder-directed close-out only)

**CD-01 — The spawn log lives in Supabase, anchored externally, and not in relay-published MLS state.** Follows from the prior Security verdict and from `sign_event_audit` already being the decider-written server record. Not a decision until the founder accepts it.

**CD-02 — Lineage becomes the authoritative record and `parent_binding_id` becomes a convenience index, leaving `ON DELETE SET NULL` unchanged.** Resolves the mutable-edge gap without a risky migration on a schema going through a greenfield apply.

**CD-03 — The Merkle root is anchored through the existing `simpleproof-anchor.ts` and `src/lib/ots` paths rather than building new anchoring.** Reuse over construction, and it keeps the dependency budget untouched against `S8`.

**CD-04 — The clock for the demo is a Hermes Bot routine; the production path is a Netlify scheduled function.** The former proves the property as the founder framed it; the latter removes a laptop dependency. Presented as a recommendation with the trade-off stated, not as a settled choice.

**CD-05 — `offspring` bindings carry a mandatory `expires_at`; adults may be permanent.** Turns the role vocabulary into an enforced life-span policy at the database rather than in whoever remembers.

**CD-06 — The database work and the spawn-log migration are sequenced, not run concurrently.** The live gate is already in flight; adding a migration during it widens the blast radius.

## Candidate lessons (unnumbered — for founder-directed close-out only)

**CL-01 — A founder-named system must be located and its state verified before a roster is dispatched, because a brief without an absolute path produces empty returns.** Four roles against "Satnam v0.2" with no path would have failed in exactly the LRN-2026-048/049/075 pattern.

**CL-02 — When a founder describes capabilities he has built, verify them before either accepting or doubting the description.** All four claims held, but the verification is what produced the file-level evidence the gap analysis actually rests on.

**CL-03 — Read the CI invariants alongside the schema, because the invariants are constraints on the solution that no design document mentions.** The `S9` function cap and the `S8` dependency cap each directly constrain the obvious implementation and neither appears in any architecture note.

**CL-04 — Search for prior assessments of a named protocol before assessing it again.** A thorough Security review of Marmot already existed and had reached the same conclusion; re-deriving it would have burned a cycle and risked contradicting a binding verdict.

**CL-05 — An undefined acceptance test is a blocking unknown, not an invitation to infer requirements.** The demo test is named but not written down anywhere I could find; designing to a guess would have been the expensive mistake.

**CL-06 — Old risks do not expire because the review that found them is closed.** The unversioned `satnamd` tree was flagged on 2026-09-28 and is still true; carrying it forward was more valuable than any new finding in this pass.

**CL-07 — Do not modify a working tree that is days from a production gate just because a check is cheap.** WP-0 is safe and still not taken without authorisation, because the blast radius belongs to the founder.

## Open items

The demo test definition. `satnamd` version control. The `008`–`011` banner lift. Re-derivation of live-gate conditions `C1`–`C18`. The clock decision. The `S9` amendment. Whether `offspring` expiry is mandatory. Roster authorisation for WP-0. And implementation verification of the eight modules whose existence but not function was established.

---

## Addendum — adversarial verification of the lineage and clock claim (same session, later in the day)

The founder asked for evidence proving or disproving five specific assertions made in the previous turn. The method was to look for counter-evidence first. Result recorded in `02-evidence-verdict-lineage-and-clock.md`.

**Outcome: three confirmed, one corrected, one withdrawn.**

Confirmed: no `hash` column exists in any of the fourteen migrations (zero matches); no specification hash exists in the birth payload; `parent_binding_id` is `ON DELETE SET NULL` at 010 line 159 and its destruction leaves no trace.

Corrected: `binding-payload.ts` documents that the only transport is a **NIP-98 signed POST**, and every builder returns "the exact JSON body live mode would sign". A signature therefore does exist at request time. What is true is narrower and more useful — it is the caller's signature rather than the parent's, it is never persisted, and nothing binds it to the resulting row.

Withdrawn: "the clock does not exist at all" is wrong. `satnamd` runs `setInterval` sweeps in at least five modules with typed `expired` reasons and a 20-minute capability TTL enforced in `payWithPolicy`. `src/lib/nip46/bunker.ts` lines 163-176 gate expiry between presence and method, never fall through to an approval prompt on an expired pairing, and treat an unparseable `expiresAt` as expired under SEC-008. That is well-built fail-closed enforcement.

**The real gap, after correction: expiry is enforced at the decision point and never recorded.** `delegated_authority.status` accepts `'expired'` and no code in Satnam writes it for a delegation. Only `sig4sats/bond-manager.ts` writes that status, in a different domain.

**Latent defect found as a consequence:** `src/components/dashboards/DelegationHealthPanel.tsx` line 351 counts `status === 'expired'` nodes, and since nothing writes that value the count is structurally always zero. A monitoring surface that cannot fire. Worth a ticket independent of Bot-Mother.

**Design consequence:** the reaper demotes from security control to reconciliation job. Enforcement already exists and is better placed at the decision point; what is missing is the `expires_at` column on `nostr_identity_bindings`, one check at the decision point in the bunker's shape, and a tombstone in the spawn log. The design got smaller and mostly reuse.

**Treasury assessment:** the daily $50 cap with UTC reset is genuinely the first server-side calendar-boundary requirement in this system, and `satnamd` already owns sweeps, capability TTL and mandate validity — so it is a natural home for time-windowed policy. But a cap checked on request cannot expire an idle leaf, because a leaf that dies mid-task makes no further requests. Cap and reaper must not be conflated. They can share a `mandate` object that carries both `daily_cap` and `expires_at`.

**New open items:** whether the bunker consults `delegated_authority` at all as against its own pairing store (load-bearing — if it does not, delegation expiry is unenforced at decision time); what `capability.ts` and `mandate.ts` actually sweep; whether `bot_delegate` checks an existing delegation's expiry before issuing a new one; and whether the `setInterval` sweeps are guarded against overlapping runs.

**Provenance:** coordinator direct execution, `opencode-go/deepseek-v4.1-flash`. No subagent dispatched. No process spawned. No commit. The Satnam source tree was read only, never modified. The one new file is `02-evidence-verdict-lineage-and-clock.md` in this folder.

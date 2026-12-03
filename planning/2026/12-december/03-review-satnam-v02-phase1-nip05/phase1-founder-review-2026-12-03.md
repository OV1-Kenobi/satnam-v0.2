# Phase 1 Founder Review — Dynastic.me NIP-05 Changes + Migration-Doc Reconciliation

Date: 2026-12-03. Status: all changes implemented, tested, security-reviewed, and **uncommitted** — awaiting your diff review and decisions. Nothing has been committed or pushed.

## Where the evidence lives

All artifacts are in `C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\12-december\03-review-satnam-v02-phase1-nip05\`:

- Full combined diff: `diff-all-changes-combined.diff` (310 lines, covers all four modified files)
- Per-change diffs: `diff-change1-env-example.diff`, `diff-change1-change3-deployment-doc.diff`, `diff-change2-lib-domain-whitelist.diff`, `diff-change2-consumer-nip05-resolver.diff`
- Session log: `session-log-implementation-2026-12-03.md` (failing-first and green test output recorded verbatim)
- Checkpoint: `checkpoint-phase1.md`
- The changed files in the working tree: `.env.example`, `docs/DEPLOYMENT.md`, `netlify/functions/nip05-resolver.ts`, `src/lib/identity/domain-whitelist.ts`, and the new test file `tests/lib/identity-nip05-bare-roots.test.ts`

## What was done

Change 1 (env-only documentation): both env vars are now documented in `docs/DEPLOYMENT.md` and given commented examples in `.env.example`. The mechanism is documented; the exact domain list is stated as your deployment decision. The code default list was not touched.

Change 2 (bare-root humans, tests first): the eight pre-registered acceptance tests (T1–T8) were written first and shown failing on current code — verbatim result: `Test Files 1 failed (1) · Tests 6 failed | 3 passed (9)`, with all five behavior-change tests failing exactly as pre-registered. After implementation: `Tests 9 passed (9)`. Two-part domains are now accepted only when the root is on the new `VITE_NIP05_HUMAN_BARE_ROOTS` list; unset means empty list means no bare acceptance (fail-closed, no silent widening). The bare form parses with `subdomain_prefix: null` — an explicit human classification distinct from my./our./agent.

Change 3 (doc reconciliation): `DEPLOYMENT.md` now says 001–015 and 23 tables (verified on disk: 22 live tables in 001–014, 015 adds the 23rd). Migration 015's bot-lineage/expiry objects and succession kinds (superseded / compromised / withdrawn refused with SQLSTATE 0A000) were added from the migration's own header. The manual-application statement (founder-only, one file at a time, no automatic application) is preserved exactly. No factual disagreement between doc and migration was found.

Gates (all fresh runs, exit 0): lint clean · test `2113 passed | 3 skipped` (exactly +9 tests vs baseline) · integration self-SKIPPED (see item 4) · invariants 12/12 · deps 21/22 within limit · build green in 12.47s.

Security review (independent, read-only): no widening path found — an unlisted root cannot be accepted through any casing, whitespace, unicode, or dual-read trick; human/agent classification cannot be spoofed; the cache has no race; secrets confirmed clean. Verdict: green with conditions (findings in items 3 and 4 below).

## Decisions for you

1. **Approve the commit?** The four modified files plus the new test file are sitting uncommitted, ready for one local commit referencing this plan. Recommendation: approve, in this message style — `feat(identity): bare-root human NIP-05 on env-listed roots + deployment doc reconciliation to 015 [03-review-satnam-v02-phase1-nip05]`. Alternative: leave uncommitted while you read the diffs (they stay on disk either way). Push remains a separate decision, never automatic.

2. **The F-1 env-read fix — accept it?** While implementing, the implementer found that the old cast-pattern env read compiled in the shipped bundle to a dead object — meaning `VITE_NIP05_ROOT_DOMAINS` was never read in production builds, and the client whitelist always fell back to code defaults. The fix (direct `import.meta.env.VITE_X`) was required to make Change 1's documented mechanism actually work. The Security Agent independently verified the new form at bundle level: unset production behavior is byte-identical to before (defaults), and setting the var now works. This is one production behavior change beyond your three named edits, so it is yours to accept or reject. Recommendation: accept — without it, Change 1 documents a mechanism that does not function. Alternative: reject and revert F-1, keeping Change 1 as documentation-only (the bare-root env would then also be dead in production builds).

3. **The DB blocker (Finding A, Low) — queue the follow-up?** Both the resolver and `register-identity.ts` are correctly built, but the database (migration 004) has `NOT NULL` and CHECK constraints that make bare rows impossible — so every bare lookup fails closed to "not found" and `dynastic.me` rows cannot be inserted until a new SQL migration relaxes those constraints. `register-identity.ts` was deliberately NOT changed: a half-path that inserts rows the database would reject was judged worse than no change. Recommendation: queue a founder-gated Phase 2 work package (one migration relaxing the four constraints + the minimal `register-identity.ts` change + a resolver test). Alternative: decide it is not wanted, in which case the shipped code stays inert and harmless.

4. **Resolver test coverage (Finding B, Low) — fold into Phase 2?** The new tests cover the client module (T1–T8), but the Netlify resolver — the only server-reachable changed surface — has zero test coverage (its local parse is unexported). Recommendation: add a resolver test in the Phase 2 package above. One info-level hardening note (Finding C): the resolver's bare-list parse lacks the client's regex validation — non-exploitable, align whenever the resolver is next touched.

5. **The integration gate skip — accept the evidence boundary?** `npm run test:integration` self-skipped because the NIP-46 test relay credentials are not set in this environment; it was not executed and is not claimed as passed. This is the documented credential-required pattern, not a failure. Recommendation: accept as recorded. If you want it run, that needs relay credentials you would supply — never read from this tree.

6. **The actual domain lists** remain your deployment decision, as you stated — nothing in this package prescribes them; the `.env.example` comments (`satnam.pub,dynastic.me` for root domains, `dynastic.me` for bare roots) are examples only.

## Recommended sequence

Review the combined diff → decide item 2 (F-1) → approve or amend item 1 (commit) → decide items 3–6 (they can all be answered "queue for Phase 2" in one word). Commit and push remain gated on your word.

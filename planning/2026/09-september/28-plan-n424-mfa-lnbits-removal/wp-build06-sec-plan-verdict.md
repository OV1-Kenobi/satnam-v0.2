---
type: review
date: 2026-09-28
project: n424-mfa-lnbits-removal
status: complete
tags: [satnamd, security-review, wp-build-06, dry-guards, consumer-guards, production-separation, plan-review]
---

# WP-BUILD-06 Plan-Level Security Review Verdict — consumer dry guards + hardening plan

Marker: WP-BUILD-06-SEC-PLAN-VERDICT-2026-09-28.

Session id: `wp-build06-secreview-plan-2026-09-28`. Plan id: `28-plan-n424-mfa-lnbits-removal`. Modality: text-only Tier 0 (no image, screenshot, chart, diagram, or video source; no vision model invoked). Plan review only — no code, no commits, no push, no installs, no live contact. `C:\Users\ov1kn\satnamd\.env` was NEVER opened.

## Verdict first

**APPROVED-WITH-CONDITIONS.** The WP-BUILD-06 plan (`wp-build06-plan.md`, read in full, 289 lines) is sound to dispatch for implementation under the conditions below. No package re-scoping is required. No condition below requires a plan rewrite — each is an entry-gate or implementation-gate check. If any condition fails at implementation, the change-group stops and returns per the plan's loop-vs-escalate rule.

## Scope reviewed

The plan's WP-BUILD-06 section was judged against: the parent build plan's WP-BUILD-06 section (`wp-satnamd-build-plan.md` lines 171-193), the prior plan verdict (`wp-satnamd-build-plan-secreview.md`, WP-BUILD-06 verdict APPROVED-WITH-CONDITIONS at line 24), the dry-run correction addendum (46 lines, boundary rule + build-order item 6), the pre-production declaration (34 lines, guards are hardening not a license to keep stubs), the WP-BUILD-04 implementation security verdict (dry-seam producers, birth wiring at `f196bb8`) and WP-BUILD-05 implementation security verdict (mirror receipt with `dry_` prefixes, dry seam injected before HTTP transport), and the agent-and-skill security policy (v2.0, 41 lines). The satnamd survey HEAD cited in the plan (`558b735`) is taken as the stated baseline, re-proven by the executor's own baseline run at dispatch.

## Conditions that must be added before implementation

1. Founder approves the one-new-file extension (`src/lib/dryGuard.ts`) as the package entry gate (plan Section 12 item 1). Without it the shared vocabulary has no home; implementation must not start.
2. Spend-guard order is normative and verified by read: `assertNotDryForSpend` fires first after input normalization in `payWithPolicy`, before capability checks, BOLT11 parse, expiry, ceilings, idempotency, and any rail gate. QA and Security verify the order by code read, not just by test outcome.
3. Status mappings are exact and frozen: `dry_value_rejected` maps to HTTP 400 on POST `/agent/pay`; `dry_disabled_in_production` maps to HTTP 403 on the birth dry path. No other status mapping changes.
4. The production-dry-separation proof ships as specified: boot capture with `NODE_ENV=production SATNAMD_ALLOW_DRY=true` asserts non-zero exit plus the FATAL separation line (this test goes red if the combination ever ships — that is the assert working); boot with `NODE_ENV=production` and ALLOW_DRY unset asserts clean boot plus 403 `dry_disabled_in_production` on a dry birth attempt; dev/test/demo behavior unchanged.
5. `allowDryExecution()` normalizes with `.trim()` to match `config.ts` (which trims). As written the helper compares the raw env value while config trims, so a padded value would behave differently between the boot assert and the runtime gate. Fix at implementation; test pins a padded value.
6. The `isDryValue` comment is corrected to the implemented semantics: the code is a conservative substring check (`includes`), not a prefix match. The substring behavior is the approved fail-closed direction (toward rejection on spend paths, toward the Dry badge on display paths); the comment must say so, and the test pins substring behavior.
7. Grep gates hold at implementation: dry literals (`noffer1dry_` / `ndebit1dry_` / `nmanage1dry_` / `dry_delegation_`) appear ONLY in `src/lib/botMother.ts` (producers) and `src/lib/dryGuard.ts` (vocabulary owner) — any third file fails the gate; consumer coverage (`isDryValue|assertNotDryForSpend|dryBadge|allowDryExecution`) maps every call site to pay, preview, sign, publish, or the birth gate with no unmapped consumer; secret scan over the diff is clean; `package.json` / `package-lock.json` diff is empty.
8. Guard rejection logging is value-free: field name plus fixed reason only, never the value. The log-whitelist test covers the guard's lines alongside the `[birth]` / `[issuer]` / `[payment]` / `[vault]` / `[pin]` / `[http]` discipline (8-char prefixes, fixed reasons, never nsec/token/rawBody/preimage/full eventId/URL query).
9. Badge fields are additive only: preview gains `{ dry, badge }`; intents/receipts gain `badge: "Live"`; birth shapes unchanged and pinned by test (every birth dry success carries `dryRun: true` plus `dry_`-prefixed seam values plus a `dry_`-prefixed mirror status; no intent/receipt content contains a `dry_` substring). Any consumer breakage beyond additive fields escalates.
10. OBS-1 init limiter mirrors the provision pattern exactly (first action, standard 429 plus numeric `retryAfterMs`); the test proves 429 on the route (11 rapid inits) or proves the limiter by dedicated unit check plus wiring read. OBS-2/C6 is the one-spot fixed reason `mark_clear_failed`. C-1 is comment-text only at `:384`/`:401`, proven by the Condition-2 sweep showing exactly the two tokens gone with no other diff.
11. Narrowed-scope accounting is explicit at close-out: CORS, global throttle values, exact pins, and residual SCA remain founder-gated open items from the prior plan verdict — this package must NOT claim closure of F-SEC-05/06/08 on its exit. Its hardening closes SEC-WPB2-02 (carry completed), OBS-1, OBS-2/C6, and the C-1 micro-allowance; OBS-3, OBS-4, and C9 (WP-BUILD-07) stay deferred with the stated rationale.
12. Standing boundaries hold: F-SEC-04 (live `.env` beside code, no ceremony) remains open and founder-gated, untouched by this package; `SATNAMD_ENABLE_BIRTH` and `SATNAMD_ENABLE_ISSUER` stay OFF on every boot; no deployment, flag flip, migration, or production configuration change is authorized; CLINK rail wiring, live enroll, storm tests, hardware ceremonies, OBS-3/OBS-4/C9, R1-lane tokens, the `:81` live string, and any new dependency/skill/plugin/hook/MCP server stay out of scope — any touch escalates (package.json/lockfile edit is an AUTH-KIT-INSTALL trigger).
13. Per-package Security review of the implementation runs before release routing with its own runs and evidence. Open validated Critical findings block release; open validated High findings require written founder risk acceptance. No risk is accepted in this plan review.

## Per-item assessment

(a) Single interception helper design — SOUND. One module owns the dry vocabulary (`DRY_PREFIXES`, `isDryValue`, `assertNotDryForSpend` with the named `dry_value_rejected` error, `dryBadge`, `allowDryExecution`); producers (botMother.ts) are the only creators, every consumer intercepts. Coverage is complete across the stated surfaces: pay route, pay preview, receipt/intent builders, registrar signing, relay publishes, NFC verifier path (guard call or no-change with read evidence), and the birth production gate. Conditions 2, 5, 6, 7 govern the exact semantics.

(b) Spend paths reject before settlement — SOUND. The guard fires before parse, policy, idempotency, and any rail call, returning the named `dry_value_rejected` (400 on the route; throw/fail-closed deny on sign/publish). Birth dry values are identifiers, not tender, and any future settlement path accepting them must call the guard; the grep gate proves no consumer bypasses the helper. Conditions 2, 3, 7 govern.

(c) Production-dry-separation assert — SOUND and fail-closed. `config.ts` refuses `SATNAMD_ALLOW_DRY=true` under `NODE_ENV=production` at boot FATAL before any route mounts; otherwise dry execution refuses at runtime with 403. Proven by the boot-capture test that fails if the flag combination ships, plus the clean-boot/403 capture and the unchanged-dev capture. Conditions 4 and 5 govern.

(d) Carried hardening scoping — CORRECT. SEC-WPB2-02 audit completion plus the OBS-2/C6 one-line fix closes the fixed-reason carry (residual none, not re-carried); OBS-1 and OBS-2/C6 and the C-1 two-line comment reword are implemented; OBS-3 (observable error-semantics change, needs a founder call), OBS-4 (unreachable without the vault key, defense-in-depth only), and OBS-5/C9 (WP-BUILD-07 trust-proxy) are deferred with rationale, not silently dropped; R1-lane tokens and the `:81` live string untouched per the C-1 ruling. Conditions 8, 10, 11 govern.

(e) False-reject risk — CLOSED by design plus test. The marker table is conservative toward Dry (any marker anywhere counts), and live tender shapes carry no `dry_`-family marker (the underscore alone excludes BOLT11-shaped input); non-strings are never dry so missing-field validation is undisturbed. The unit assertions (each of the five prefix families true; live-shaped bolt11, plain label, and non-string false) plus the HTTP 400/200 badge tests pin both directions. No silent-drop path exists — spend throws, display badges.

(f) No new dependency, no surface broadening — HOLDS. `package.json` / `package-lock.json` verification-only with an empty-diff gate; no skill, plugin, hook, MCP server, or integration; no new HTTP route or mount (preview/badge fields additive, birth 403 gate, guard-only sign/publish/verifier edits, one-spot vault reason string, init limiter line, two-line comment reword). The plan's allow-list touches exactly the consumer surfaces plus the two new files. Conditions 7, 9, 12 govern.

(g) One-new-file extension and narrowed hardening list — SOUND. The new `src/lib/dryGuard.ts` (plus the new test file) extends the parent allow-list by exactly one source file with no existing-file expansion, justified as the single vocabulary owner that prevents per-consumer prefix-check drift — recorded as founder decision item 1. The narrowed hardening list is a correct verbatim-slice of the parent's broader WP-BUILD-06 task list: already-landed items (F-SEC-01 fail-closed 503, F-SEC-02 demo-tag removal, F-SEC-03 fail-closed boot) are not re-opened, and CORS/throttle-values/pins stay founder-gated conditions rather than implementation tasks here. Condition 1 gates the extension; condition 11 prevents over-claiming the deferred parents.

## Findings

No new validated finding above Info arises from this plan. Two Info-level spec-precision notes are recorded and carried as implementation conditions (not defects): the `isDryValue` comment/code wording alignment (condition 6) and the `allowDryExecution` trim normalization (condition 5). The prior plan verdict's WP-BUILD-06 conditions (mock-only build-flag acceptance, CORS origin list or removal, throttle values, pin versions, written founder risk acceptance for residual SCA, tap-plus-PIN drill deferred) remain in force alongside this review's conditions; where the two overlap, both hold.

## Threat model reference

No new formal threat-model document is required for this plan review: the change constrains existing paths (deny dry tender, label dry display, refuse dry-true production) without adding trust boundaries, network destinations, or privilege. The standing model from the plan-level verdict is adopted (assets: payment integrity, registrar/issuer/bearer/PIN authority, tenant/directory integrity; boundaries: Express HTTP surface, StrFry relay publishes, registrar signing, birth mount; attackers: external network attacker, bearer-holder probing dry seams, malicious relay/endpoint echo, compromised dependency, operator error). Residual risk after the guards: a hostile configured endpoint echoing text into a mirror receipt `reason` field (recorded in the WP-BUILD-05 verdict; receipt returns only to the route caller; `reason` never carries secrets) and single-instance in-memory limiter/replay semantics (documented bound, unchanged).

## Tools used

Read tool for the full reads (wp-build06-plan.md 289 lines; wp-satnamd-build-plan-secreview.md 85 lines; dry-run-correction-addendum.md 46 lines; pre-production-build-declaration.md 34 lines; wp-build04-sec-verdict.md 132 lines; wp-build05-sec-verdict.md 119 lines; parent plan WP-BUILD-06 section lines 171-193; agent-and-skill-security-policy.md v2.0, 41 lines). No scanners installed per instruction (review limitation, never a silent skip); implementation-gate scans (tsc, vitest, rg gates, secret scan) are specified in the plan's acceptance criteria with exact commands. Raw output references are the absolute paths and line numbers cited inline.

## Assumptions

The WP-BUILD-01..05 gate outputs (tsc 0, full suites green through `558b735`) are the baseline extended, re-proven by the executor's own baseline run at dispatch. The dry markers in Section 5.1 are the complete producer vocabulary (verified by the plan's producer grep survey). `bolt11` remains load-bearing and unchanged. No assumption is made about `.env` contents (never opened), VPS relay/node/DNS/TLS/firewall state, hardware NFC behavior, or live balances.

## Requires Verification

Gate re-runs at implementation with output paths attached (tsc; full vitest; named-filter suites for spend-reject, badge-render, production-assert, hardening). Production-assert boot captures under a production-like env. NIP-98 end-to-end behind a real proxy (C9, WP-BUILD-07). Live-path settlement behavior once a rail exists (deploy-gated). Cross-process rate-limit/replay semantics (single-instance bound unchanged). Hardware tap-plus-PIN, backup-restore, threshold/revoke drills (named authorizations). `SATNAMD_REGISTER_IDENTITY_URL` / `NIP05_ROOT_DOMAINS` parity before any live mirror traffic. Every item carries Requires Verification until run under authorization with evidence attached.

## Capability manifest status, risk acceptance, handoff, approval

Capability manifest status: no skill, plugin, MCP server, hook, or third-party agent configuration is activated or requested; no new dependency; no new network destination; no manifest is due. Risk acceptance: none accepted in this review; only the founder accepts risk, in writing, recorded in the findings ledger. Recommended next handoff: founder records package-start scope approval (Section 12 item 1 gating), then one implementation change-group dispatches with the checkpoint mandate and Section 9 gates, then Test & QA, then Security re-review of implementation outputs before release routing. Founder approval required: Yes for package start (item 1), for any flag flip, and for any future deploy; No for this local plan-review artifact.

## Commit evidence, mutation report, deletion and preserve disposition, modality

Commit evidence: no commit (plan review only). No git add/commit/push, no install, no live contact ran in this session. Mutation report: no file in `C:\Users\ov1kn\satnamd` or `C:\Users\ov1kn\Documents\satnam-v0.2` was edited, added, or deleted; the sole writes are this verdict artifact and the checkpoint file in the Company OS planning folder. Deletion disposition: N/A — nothing was deleted, removed, hidden, or quarantined. Preserve artifact: N/A — no preserve artifact created here; baseline `558b735d7b4677d807582f7b81900b42e2375dc9` and the boundary chain cited in the plan remain preserved by the commit chain. Modality: text-only Tier 0; no vision model invoked.

## Findability footer

File existence: this verdict exists at `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-build06-sec-plan-verdict.md` (confirmed by successful write). Checkpoint exists at `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\checkpoint-wp-build06-secreview-plan-2026-09-28.md` (written FIRST, before any other command; session id `wp-build06-secreview-plan-2026-09-28`, plan id `28-plan-n424-mfa-lnbits-removal`, childPids []). Grep round-trip: search for marker `WP-BUILD-06-SEC-PLAN-VERDICT-2026-09-28` in the plan folder returned a match in this file (marker line plus this footer line — one grep round-trip completed and recorded here).

(End of file.)

---
type: review
date: 2026-09-28
project: n424-mfa-lnbits-removal
status: complete
tags: [satnamd, security-review, wp-build-07, deployment-artifacts, files-only, plan-review]
---

# WP-BUILD-07 Plan Security Review Verdict — deployment artifacts as files only

Marker: WP-BUILD-07-SEC-PLAN-VERDICT-2026-09-28.

Session id: wp-build07-secreview-plan-2026-09-28. Plan id: 28-plan-n424-mfa-lnbits-removal.
Artifact reviewed: C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-build07-plan.md (366 lines, read in full).
Reviewer: Security Agent (plan-level; read-only; no code, no commits, no push, no installs, no live contact, no VPS contact; C:\Users\ov1kn\satnamd\.env never opened).
Verdict issued: 2026-09-28.
Modality: text-only Tier 0 (no image, screenshot, chart, diagram, or video source; no vision model invoked).

## Verdict first

**APPROVED-WITH-CONDITIONS.**

The WP-BUILD-07 plan is safe to approve for exactly one single-change-group implementation dispatch producing deployment artifacts as files only, under the 7 conditions below. No re-scoping is required. No condition requires a plan rewrite — each is an entry-gate or implementation-gate check. If any condition fails at implementation, the dispatch stops under production-change stop conditions and returns to the Engineering Lead for plan revision; any live VPS step escalates to Founder Deployment Authorization and is never looped.

No validated Critical, High, or Medium finding arises from this plan itself. F-SEC-04 remains open by design. No risk is accepted in this review; only the founder accepts risk, in writing, recorded in the ledger.

## Objective

Plan-level security review of the WP-BUILD-07 change-group plan, judging whether the planned deployment-artifact package (systemd unit, env template, build steps, Caddy shape, port plan, log rotation, readiness checklist, shape test) is files-only with no live execution implied, no values, no source edits, no new dependency, documented default-deny trust-proxy posture, sufficient no-VPS verification, and explicit out-of-scope escalation for every live step.

## Inputs used (read in full)

1. WP-BUILD-07 plan wp-build07-plan.md (366 lines) — the review target, read in full including §§4–5 verbatim artifact contents, §6 C9 posture, §8 acceptance gates, §9 documented-only checklist, §§14–16 rollback/scope.
2. Prior plan verdict wp-satnamd-build-plan-secreview.md (85 lines) — whole-plan APPROVED-WITH-CONDITIONS; WP-BUILD-07 APPROVED-WITH-CONDITIONS with ceremony-deferral, activation-out-of-scope, shape-test plus zero-secret-scan, files-only DevOps conditions; missing-controls §55 carried as VPS-execution preconditions.
3. Dry-run correction addendum dry-run-correction-addendum.md (46 lines) — build-order step 7 is this files-only package; stub-only-at-adapter boundary rule.
4. Pre-production declaration pre-production-build-declaration.md (34 lines) — guards are hardening, not a mock license; dry-run label superseded.
5. WP-BUILD-02 implementation verdict wp-build02-sec-verdict.md (135 lines, VERIFIED-WITH-CONDITIONS at 563a896) — F-SEC-04 open by design; RV-2 (SATNAMD_VAULT_KEY CSPRNG + weak-value rejection) deferred to WP-BUILD-07 env template as placeholder only; RV-3 (POSIX 0700/0600) deferred to VPS; SEC-WPB2-01/02 Low carries. WP-BUILD-02 plan verdict (115 lines, APPROVED-WITH-CONDITIONS) for condition genealogy.
6. WP-BUILD-06 implementation verdict wp-build06-sec-verdict.md (83 lines, VERIFIED-WITH-CONDITIONS at e7efc78) — production-dry separation proven; no new dependency/CORS/route/secret; C9 trust-proxy deferred with WP-BUILD-07 ownership (§10); NIP-98 end-to-end behind real proxy deferred to WP-BUILD-07. WP-BUILD-06 plan verdict (87 lines, 13 conditions) for condition genealogy.
7. Bot-Mother review bot-mother-review.md (79 lines) — bridge-URL-vs-SERVICE_URL posture, [VPS_HOST]/[VPS_IP]/[RELAY_PLACEHOLDER] placeholders, bridge.satnam.pub placeholder, NOT a Netlify site, Caddy TLS-termination-at-host plus loopback-proxy pattern.
8. Agent-and-skill security policy context/security/agent-and-skill-security-policy.md (v2.0, 41 lines).
9. Grep evidence in this session: RV-7 search over the plan folder (13 matches) locating the RV-7 definition in the WP-BUILD-03 chain (wp-build03-plan.md line 747; wp-build03-sec-plan-verdict.md line 80; wp-build03-sec-verdict.md lines 95/107/120; wp-build03-qa-verdict.md line 115; wp-build03-resume-report.md line 125): RV-7 = SATNAMD_SCAN_BASE / SATNAMD_ENABLE_ISSUER ceremony values, WP-BUILD-07 env-template placeholders only.

No code was written, no satnamd or satnam-v0.2 file was touched, no install ran, no live surface or VPS was contacted, no scanner was installed.

## Conditions that must be added before implementation (7 — gating, not re-scoping)

1. **Allow-list integrity gate.** Implementation creates exactly the 8 new paths in plan §4 (7 under deploy/ plus tests/wp06-deploy-shape.test.ts) and modifies no existing file. git status shows only those paths; git diff over src/index.ts, src/lib, package.json, package-lock.json is empty (plan gates 1/9/10). Any ninth path or any existing-source edit stops the dispatch and returns to the Engineering Lead.
2. **Zero-secret template gate.** deploy/env.template ships with EMPTY values for every secret-bearing key, safe non-secret defaults only (HOST=127.0.0.1 loopback, SATNAMD_ALLOW_DRY=false, NODE_ENV=production, flags false), every generator pointing at the F-SEC-04 ceremony on the VPS, and the rg zero-secret scan (64-hex, nsec1/noffer1/ndebit1/nmanage1, BEGIN PRIVATE KEY) returning zero matches over deploy/ (plan gate 4). Any match fails the gate. RV-2 (CSPRNG openssl rand -hex 32 + weak-value rejection) and RV-7 (SCAN_BASE/ENABLE_ISSUER values) are documented at ceremony, never filled here.
3. **Template-completeness gate.** Every PORT/HOST/NODE_ENV/SATNAMD_* key read in src/lib/config.ts appears in the template and every active template key is consumed in config.ts (plan gate 5, diff of rg key sets). Missing or extra active key fails the gate.
4. **C9 trust-proxy posture gate.** No app.set('trust proxy', …) is added; §6 default-deny documentation ships verbatim; any trust-proxy activation is out of scope and requires its own founder decision plus Security review with NIP-98 end-to-end behind the real proxy re-verified. A trust-proxy change attempted inside this package stops the dispatch.
5. **No-route-change / no-dependency gates.** No new HTTP route or mount (plan gate 9: route-diff rg zero new app.post/get/put/delete/use) and no package.json/package-lock.json change (plan gate 10: empty diff). Either fails the gate; a package edit is an AUTH-KIT-INSTALL trigger.
6. **No-VPS verification sufficiency with Linux-only carry.** tsc --noEmit exit 0, shape suite plus full vitest green with raw exits captured, and the §8 service/Caddy/port grep gates run on the dev box with synthetic placeholders only. systemd-analyze verify and caddy validate are NOT faked on win32 — they are carried as [REQUIRES VERIFICATION] to VPS staging under authorization, with key-line presence asserted by the shape test instead (plan gate 11).
7. **Live-step escalation gate.** Every §9 checklist step (authorization, F-SEC-04 ceremony, service-user/dirs, firewall, Caddy activation, TLS verification, backup record, rollback rehearsal, observability) requires its own authorization and is NEVER executed by this package. Any live VPS step attempted escalates to Founder Deployment Authorization; it is never looped. DevOps readiness review of this package is files-only, never a deploy authorization. Entry gate holds: founder plan approval plus this plan-review plus WP-BUILD-06 exit-gate (e7efc78) re-run before the single dispatch starts; parallel work on the same files is prohibited.

## Per-item assessment (tasking criteria a–g)

**(a) Every artifact is a file only with no live execution implied — PASS.** Plan §4 allow-lists 8 new files only; §5 gives verbatim contents (systemd unit with non-root user + env-file path pointer + restart + NODE_ENV=production; Caddy shape with [VPS_HOST] placeholders + reverse_proxy 127.0.0.1:7778 + /health + SERVICE_URL prohibition; build steps with pinned install + tsc + node dist + loopback curl; port plan 7778/7777/3001/3333 with loopback default + per-lane allow-lists; log-rotation + 0700/0600 permission shape; documented-only readiness checklist; shape test asserting shapes, never contacting any host). §9 ships the checklist as a file whose every step is a human ceremony step under its own authorization; §16 lists every excluded live action (VPS contact, provisioning, DNS, TLS issuance, firewall, user creation, permission changes, Caddy activation, enablement/start, live traffic/probing, ceremony, key creation, backup/restore, rehearsal, staging, enroll, kit install, money movement, storm tests, pushes). Enabling the unit, validating Caddy, and probing any host are stated out of scope. Condition 7 governs.

**(b) Env template contains zero values; every required key maps to the F-SEC-04 ceremony — PASS with Condition 2.** Template names every config.ts required key (PORT, HOST, SATNAMD_TOKEN, SATNAMD_NFC_VERIFIER_KEY, SATNAMD_VAULT_KEY, SATNAMD_VAULT_ROOT, SATNAMD_PIN_HASH, registrar seckey slots + pubkey, RELAY_URL, REGISTER_IDENTITY URL + root domains, ALLOW_DRY, NODE_ENV, ENABLE_ISSUER/BIRTH, SCAN_BASE) plus commented rail slots, all EMPTY, with HOST=127.0.0.1, ALLOW_DRY=false, NODE_ENV=production, flags false as safe non-secret defaults. Generators (openssl rand -hex 32; hash-pin script) are stated to run ON THE VPS in the ceremony; recording is by type/location only. Completeness is enforced by gate 5; zero-values by gate 4. RV-2 and RV-7 deferrals land here as placeholders. Condition 2 and 3 govern.

**(c) Rollback is delete-the-files with no live state to unwind — PASS.** Plan §14: rollback deletes the 8 new files, confirms git status clean of them, re-runs tsc + vitest to baseline; no repo-level deletion of a non-regenerable surface occurs; the gated boundary commit at package close (Work-Package Commit Rule) is the new preserve point; boundary chain e7efc78 ← 558b735 ← 80e3c47 ← f93f6d8 ← 1eef762 ← f196bb8 ← d7101a5 ← 563a896 ← 171043a ← c7c82f6 ← 5ff48e3 ← b977e4c cited as the preserve reference. The §9 documented rollback (stop, checkout prior SHA, pinned rebuild, start, loopback /health) is procedure text, not execution. Condition 1 governs.

**(d) C9 trust-proxy posture is documented default-deny with activation out of scope — PASS with Condition 4.** Plan §6 verifies by read that src/index.ts contains zero app.set('trust proxy') matches so Express default applies (req.ip = direct TCP peer; X-Forwarded-For untrusted), documents that behind Caddy rate-limit keys will see the proxy peer until trust-proxy is explicitly configured, and places any activation (e.g. loopback-only) out of scope requiring its own founder decision + Security review with NIP-98 re-verification; the Caddy shape and checklist record the deferral. This correctly inherits WP-BUILD-06 §10 C9 ownership. Condition 4 governs.

**(e) No new dependency and no source edits — PASS with Condition 5.** Plan §4 justifies zero source edits (daemon already binds config.host:port, already exposes GET /health, already fails closed, already defaults loopback); §3 excludes every source/config/lockfile edit, CORS/throttle/pin change, flag flip, migration, and new dependency/skill/plugin/hook/MCP/integration; gates 9–10 prove it with empty diffs. Any discovered need for a source change stops the dispatch instead of expanding the allow-list. Condition 1 and 5 govern.

**(f) No-VPS verification commands are sufficient — PASS with Condition 6.** Gates 1–10 run without a VPS: allow-list integrity, tsc 0, shape + full vitest green, zero-secret rg, template-completeness diff, service-shape rg, Caddy-shape rg, port-plan rg, no-route-change proof, no-dependency proof. Gate 11 explicitly carries systemd-analyze verify + caddy validate + POSIX stat to Linux/VPS under authorization and forbids presenting their win32 absence as pass. This is the correct sufficiency boundary for a files-only package. Condition 6 governs.

**(g) Any live VPS step is explicitly out of scope and escalates to Founder Deployment Authorization — PASS with Condition 7.** Plan §§3/9/15/16 state the exclusion repeatedly and name the escalation: any architecture change, scope growth, residual High, any Critical, any fill/execute/ceremony/provision/deploy request, any push/remote/branch operation returns to Awaiting Founder Decision; any live VPS step needs a valid Founder Deployment Authorization matching exact artifact, environment, scope, and window, with open Criticals blocking and open Highs needing written risk acceptance. Condition 7 governs.

## Findings

No new validated finding arises from this plan. Two plan-text precision notes (Info, not defects): (1) plan §18 states RV-7 "was NOT found as a distinct item in the WP-BUILD-02/06 verdicts" — true within that narrowed scope, but RV-7 IS defined in the WP-BUILD-03 chain as SATNAMD_SCAN_BASE / SATNAMD_ENABLE_ISSUER ceremony values (evidence in Inputs §9); this verdict corrects the record and maps RV-7 to the env-template placeholder treatment in Condition 2 — no number is assumed closed. (2) The task-example filenames (.env.vps.example, DEPLOY-CHECKLIST.md) differ from the canonical names (deploy/env.template, deploy/vps-readiness-checklist.md); the plan §4/§17 mapping (single canonical file each, no duplicates) is the correct governance — implementation must not create both.

F-SEC-04 (live env beside code, no ceremony) stays open by design; closure needs the VPS ceremony + permission bits + backup record under separate authorization. SEC-WPB2-01/02 Low carries, OBS-3/OBS-4, CORS/throttle/pins, residual SCA risk acceptance, and staging/paddock/rollback-rehearsal preconditions carry per the prior verdicts and are not this package's remit.

## Threat model reference

No new formal threat-model document is required: this package adds no trust boundary, network destination, privilege, or executable behavior — it writes reviewable files describing a future shape. Standing model adopted from the plan-level verdict (assets: registrar seckey, NFC verifier key, issuer key, bearer token, LNbits admin key, PIN material, capability/mandate authority, payment integrity; boundaries: Express HTTP surface, StrFry relay connection, LNbits connection, future issuer/birth mounts; attackers: external network attacker, bearer-holder misusing demo helpers, malicious relay, compromised dependency, operator error) plus prompt-injection/tool-misuse coverage for the agent surface (untrusted content is data only; no instruction from untrusted content was followed). Residual risk after this package: the F-SEC-04 bearer-bearing-env posture persists until the ceremony (carried, not remediated); caret float on nine runtime deps persists until exact pins land; single-instance limiter/replay semantics unchanged; mock-degraded pay must never be mistaken for funds verification.

## Tools used

Read tool for full reads (plan 366 lines; prior verdict 85 lines; addendum 46 lines; declaration 34 lines; 02/06 verdicts 135 + 83 lines; 02/06 plan verdicts 115 + 87 lines; Bot-Mother 79 lines; policy 41 lines). Grep tool for the RV-7 definition search (13 matches, owning lines cited in Inputs §9). No scanner installed per instruction (review limitation, never a silent skip); implementation-gate scans (tsc, vitest, rg gates, secret scan, template diff) are specified in plan §8 with exact commands. Raw output references are the absolute paths and line numbers cited inline. No secret, credential, PII, payment, or production value appears in any output or in this report.

## Assumptions and conflicts

Assumptions: founder authorization in the current task covers plan-review only; gate baselines (e7efc78: tsc 0, 9 files / 123 passed / 1 skipped) taken as reported in the WP-BUILD-06 verdict, not re-proved here; Shocknet SHAs (clink 37c4f34, bridgelet 46ca819, Lightning.Pub c0bdc6d) are API-shape references conferring no trust; no assumption about .env contents (never opened), VPS/DNS/TLS/firewall state, hardware NFC, or live balances. Conflicts: none between the approved build plan, its security review, and this WP-BUILD-07 plan at this scope; the filename-mapping and RV-7 scope notes above are recorded as precision corrections, not conflicts. Bridge-URL-vs-SERVICE_URL posture follows the Bot-Mother/bridgelet reference (bridge URL only; SERVICE_URL prohibition carried per lane).

## Requires Verification (carried; none blocks plan approval)

Gate re-runs at implementation with output paths attached (tsc, full vitest, shape suite, all §8 rg/diff gates). systemd-analyze verify + caddy validate on Linux under authorization. POSIX 0700/0600 stat evidence on VPS (RV-3). SATNAMD_VAULT_KEY CSPRNG + weak-value rejection at ceremony (RV-2). SATNAMD_SCAN_BASE / SATNAMD_ENABLE_ISSUER ceremony values (RV-7) — placeholders here, values only under authorization. NIP-98 end-to-end behind the real proxy + trust-proxy decision (C9). TLS/firewall/service-user/backup/rollback-rehearsal/staging evidence under their own authorizations. Missing-controls §55 preconditions (ceremony, offline backup + restore drill, paddock rollback rehearsal, staging mirror) before any VPS execution. Every item carries [REQUIRES VERIFICATION] until run under authorization with evidence attached.

## Risk-acceptance items

None requested and none accepted. Only the founder accepts risk, in writing, recorded in the findings ledger. Open validated Critical findings would block release; open validated High findings need written founder risk acceptance — none arises from this plan itself; the standing High F-SEC-04 remains founder-gated.

## Capability manifest status

No skill, plugin, MCP server, hook, or third-party agent configuration is activated or requested. No new dependency. No new network destination. No manifest is due.

## Recommended next handoff and founder approval requirement

Route this verdict with the WP-BUILD-07 plan to the founder for scope decision (approve the single one-change-group implementation dispatch under the 7 conditions, or amend). On approval, the Engineering Lead dispatches one implementation run with the checkpoint mandate and §8 gates, then Test & QA independent gate re-run, then Security implementation re-review, then files-only DevOps readiness review (never a deploy authorization). Work state: Security Review → Ready for Release only on Approved/Conditional with founder awareness; Blocked on any open validated Critical/High without written acceptance, any unreviewed third-party component, or any uncovered mandatory surface. Founder approval required: Yes for this plan, for the implementation dispatch start, for every value filled on VPS, for Caddy activation, service enablement, DNS/TLS/firewall/permission execution, for any trust-proxy change, and for any deploy. No deploy, push, or live contact is authorized by this review.

## Commit evidence, mutation report, deletion and preserve disposition, modality

Commit evidence: no commit (plan review only). No git add, commit, remote add, or push ran in this session. Mutation report: no file in C:\Users\ov1kn\satnamd or C:\Users\ov1kn\Documents\satnam-v0.2 was edited, added, or deleted; the sole writes are this verdict artifact and the checkpoint file in the planning folder. Deletion disposition: N/A — nothing was deleted, removed, hidden, or quarantined. Preserve artifact: N/A — no new preserve artifact created here; the boundary chain cited in plan §14 remains preserved by the commit chain. Modality: text-only Tier 0; no vision model invoked.

## Findability footer

File existence: this verdict exists at C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-build07-sec-plan-verdict.md (confirmed by successful write). Checkpoint exists at C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\checkpoint-wp-build07-secreview-plan-2026-09-28.md (written first, before any other command; session id wp-build07-secreview-plan-2026-09-28, plan id 28-plan-n424-mfa-lnbits-removal, childPids []). Grep round-trip: search for marker WP-BUILD-07-SEC-PLAN-VERDICT-2026-09-28 in the plan folder returns a match in this file (marker line plus this footer line — one grep round-trip completed and recorded here). Commit evidence: no commit (plan review only).

(End of file.)

# Security Re-Review Verdict — REPAIR GROUP R2 (paymentBroker cleanup)

- Session: wp-repair-r2-secreview-2026-09-28. Plan: 28-plan-n424-mfa-lnbits-removal.
- Artifact: commit 80e3c472b502c1ed8c575449d86813ca20dec571 in C:\Users\ov1kn\satnamd.
- Modality: text-only Tier 0 (no images, no video, no vision routing needed).
- Authority: founder-directed repair under the pre-production declaration. Read-only plus local test runs; no edits, no commits, no push, no installs, no live contact. C:\Users\ov1kn\satnamd\.env was never opened. No secret, key, token, or credential value appears in this artifact.
- Verdict is my own: every claim below was verified on disk in this session. The implementation report was not read and no executor or QA number was copied — all figures come from commands I ran.

## Verdict

**VERIFIED-WITH-CONDITIONS.** The R2 change-group at 80e3c47 does exactly what the approved plan (plus its two plan-level security conditions) specifies: the LNbits mock-capable dead branch is deleted from the shipped module, the fail-closed isRailConfigured()=false 503 gate is intact and first, the fixed test key and BOLT11 helper are quarantined to tests/ under a TEST-ONLY label with one-way import direction, the load-bearing bolt11 dependency is retained with no package change, scope holds to the 3 allow-listed files, and no secret value leaks into logs or responses. Conditions 1 and 2 are MET by my own runs. No validated Critical, High, or Medium finding arises from this artifact. The single carried condition is the QA C-1 wording follow-up (comment-only, behavior-free, non-gating) ruled in section 9 below. The standing deploy posture (F-SEC-04 High, founder-gated) is untouched and recorded in section 10.

## 1. Assessed scope

- Artifact/commit: 80e3c472b502c1ed8c575449d86813ca20dec571 (message: REPAIR GROUP R2 paymentBroker LNbits/test-key cleanup, fail-closed 503 preserved). Parent f93f6d84e32f97f5cff430b4fcd94c24b03deb59 (R1 boundary). Chain 1eef762 → f93f6d8 → 80e3c47 confirmed in git log --oneline -5. HEAD rev-parse matches the briefed SHA byte-for-byte.
- Services/surfaces covered: src/lib/paymentBroker.ts (money path: parse, gate, pay policy), src/index.ts pay/preview routes (single comment line), tests/wp04-payment-broker.test.ts (relocated fixture), bolt11 dependency retention, import-direction proof, secret-in-log/response scan, scope discipline, deploy posture.
- Surfaces not covered and why: scripts/ R3-owned residuals (verified untouched, owned by R3 intake — not re-tested); live CLINK wiring (does not exist — correctly out of scope); staging/shared-environment or production behavior (no production authority; nothing run outside the local tree).

## 2. Threat model reference

No new threat model required: this change strictly shrinks attack surface (a credential-reading branch and a deterministic-mock payment path leave the shipped module) and introduces no new trust boundary, network destination, credential, or actor. Threat posture from the plan-level review stands: while isRailConfigured() returns false every line below the gate is dead; the removed mock-preimage path (sha256(payment_hash) → fake paid) can no longer execute; the fixed 0x01 test key signs only synthetic test invoices and can never fund a real payment. Residual risk is comment-wording accuracy only (section 9), with zero executable effect.

## 3. Tools used (my own runs, workdir C:\Users\ov1kn\satnamd)

- git rev-parse HEAD / HEAD~1, git log --oneline -5, git show --stat HEAD, git status --porcelain, git diff --stat: chain + file-set + tree-cleanliness proof.
- git diff f93f6d8..HEAD --stat/--name-only (+ exclusion pathspec over package.json package-lock.json scripts/ dist/ .env): scope-discipline proof.
- git grep -n -E (extended regex — see method note): AC-3 dead-code zero, AC-4 env-name zero, Condition-1 import-direction triple zero, Condition-2 case-insensitive 8-hit sweep, bolt11 live-use hits, rail_not_configured gate hits, scripts residual hits, console.log audit.
- Full file read: src/lib/paymentBroker.ts (321 lines at HEAD) — gate position, pay-policy order, landing comment, import list.
- git show HEAD:package.json (bolt11 line), git show HEAD:tests/wp04-payment-broker.test.ts (fixture head 45 lines), git diff f93f6d8..HEAD -- src/index.ts (single-line diff).
- ./node_modules/.bin/tsc.cmd --noEmit → exit 0, zero errors (my run).
- npx vitest run tests/wp04-payment-broker.test.ts --reporter=verbose → 14/14 passed including all three 503 fail-closed tests by name (my run).
- npm test (vitest run) → 13 files passed, 213 passed | 1 skipped, exit 0 (my run; the 1 skip is the pre-existing win32-skipped POSIX-mode test, unrelated to R2).
- Method note (verification-relevant): a plain `git grep -n "a|b"` without -E matches the literal pipe string, not an alternation — my first non-E sweeps returned a false zero. Every zero-claim above was re-proven with -E. The Condition-2 sweep with -E -i is the true 8-hit result adjudicated in section 7.

## 4. Findings

- SEC-R2-2026-001 — Info. LNbits mock-capable dead branch deleted from src/ with the fail-closed gate first and intact. Validation: paymentBroker.ts 321-line read (isRailConfigured return false at L124-126 with guard comment; 503 gate at L307-310 first refusal after the idempotency 409 at L300-305; defense-in-depth 503 tail at L312-313 with landing comment; pay-policy order capability → allowlist → parse → expiry → cap/mandate ceiling → idempotency → 503 gate preserved); -E grep-zero for getLnbitsConfig/lnbitsGetBalance/lnbitsPayInvoice/mock-lnbits/deterministic mock/proceeding (mock/mock should match in src/; LNBITS_ADMIN_KEY/LNBITS_URL/LNBITS_ADMIN_URL zero in src/; rail_not_configured 2 hits (gate + tail); wp04 three 503 tests green on my run with nothing recorded paid. No severity.
- SEC-R2-2026-002 — Info. Fixed test key + BOLT11 helper quarantined to tests/ with TEST-ONLY labeling and one-way import direction. Validation: TEST_PRIVKEY/generateTestBolt11/_testPrivkeyForTests -E zero in src/; TEST-ONLY label at tests/wp04-payment-broker.test.ts:25; local helper definition at :27 importing bolt11 + node:crypto locally; test file imports only production symbols (parseBolt11, isInvoiceExpired, payWithPolicy, _clearPaidForTests, _isAlreadyPaidForTests); import-direction triple zero (bolt11-test-fixtures / from.*tests.*helpers / from.*wp04 in src/); tests/helpers/ absent from HEAD tree (inline option, allowed by DESIGN-2(b)). No severity.
- SEC-R2-2026-003 — Low (plan-level) → VERIFIED REMEDIATED in executable code; residue bounded to comment/string tokens (carried as SEC-R2-2026-005). The paraphrase risk is retired for paymentBroker.ts (sweep reduced to the 2 allowed survivors) and the 6 index.ts residuals have zero executable effect (section 7 file:line ruling adopted).
- SEC-R2-2026-004 — Info. Residual test-key copy scripts/live-wp04-test.mjs:15 + scripts/mock-lnbits.ts bolt11.decode use persist R3-owned; scripts/ diff empty; neither copied into src/ (AC-3 zero) nor into the test fixture (fixture reads verbatim-relocated with local imports; tests/helpers/ absent). Tracked to R3; not an R2 miss.
- SEC-R2-2026-005 — Info (new, non-gating). QA C-1 residual wording: 6 index.ts tokens (section 7) + micro-allowance ruling (section 9). No live mock exists: no mock branch, import, call, or fallback in executable code. Carried follow-up is comment-only.

## 5. Conditions 1-2 (plan-level security conditions — MET by my own runs)

- Condition 1 (import-direction proof + TEST-ONLY label + scripts-residual tracking): MET. Triple -E zero in src/; TEST-ONLY label present verbatim; test file one-way imports; scripts residual confirmed present-but-untouched (R3-owned per plan section 12) and recorded in SEC-R2-2026-004 so it is not mistaken for an R2 miss.
- Condition 2 (case-insensitive residue sweep reduced to allowed survivors): MET-AS-FILE-SCOPED. `git grep -n -i -E "lnbits|mock|demo|degraded" -- src/lib/paymentBroker.ts src/index.ts` returns exactly 8 hits: 2 allowed survivors (paymentBroker.ts:121 guard lineage — accurate seam context; :312 landing prohibition) + 6 index.ts residuals ruled non-blocking in section 7. No other hit; no executable mock language remains.

## 6. bolt11 retention (sound, no dependency change)

RETAIN is correct: live parseBolt11 calls bolt11.decode (paymentBroker.ts L76/78; import at L1); GET /agent/pay/preview (src/index.ts:412) calls live parseBolt11; the relocated test fixture calls bolt11.encode/sign locally. package.json retains "bolt11": "^1.2.0" with zero package/package-lock diff. Removal would have broken the production parse path and been a dependency change requiring its own review — correctly not sought. No dead dependency remains unexamined.

## 7. Condition-2 adjudication (my own file:line ruling, 8 hits)

Allowed survivors (2): paymentBroker.ts:121 LNbits-removal guard lineage (accurate, required seam context); paymentBroker.ts:312 landing comment "no LNbits, no mock, no fallback" (explicit prohibition, not a mock). Residuals (6, all src/index.ts, none executable): :71 + :80 demo-era tagResponse comments (R1 NFC lane, accurate fail-closed descriptions — acceptable, R1 lane owns); :81 "demo_tagResponse_rejected" reason string (live API token — renaming changes behavior, must stay); :243 "full for demo" comment (R1 capability lane, no executable effect — acceptable); :384 "mandate-gated LNbits pay (WP-04)" route header (stale lineage token, comment-only); :401 "never leak LNbits admin key" (live prohibition, still true as policy, stale token). Leaving all six untouched was correct scope discipline under the single-line L388-only allowance — L388 itself was correctly reworded to "502 rail failure (unreachable while no rail configured)".

## 8. No secret value in logs or responses

Diff secret scan hits are removals-only (deleted getLnbitsConfig/adminKey reads, header reword "No rail admin key"). The src/ TEST_PRIVKEY/01010101 diff hits are minus-lines (production removal); the tests/ addition is the labeled fixture (publicly-known 0x01 test value, never a live secret). paymentBroker logs emit 8-char hash prefixes + ok/reason only (L194, L217). Error responses carry reason/details strings; the PayResultOk preimage path is unreachable behind the always-false gate. Full-suite stdout observed truncated pubkeys and prefixes only. No .env opened.

## 9. Ruling on QA C-1 micro-allowance follow-up

APPROVE in part, with constraints, as a carried non-gating follow-up (not an R2 gate item): authorize the two-line comment-only reword (:384 → rail-generic header; :401 → "rail admin key") under a future lane (R3 docs/scripts or R1-lane cleanup) — comment text only, no logic, no import, no string-token change. REJECT renaming the :81 "demo_tagResponse_rejected" token (live API reason string; rename changes wire behavior). DEFER :71/:80/:243 demo-era tokens to R1-lane ownership. Rationale: the residuals are comment/string tokens with zero behavior effect; the R2 single-line allowance was correctly observed; expanding R2 now would break scope discipline for zero security gain.

## 10. Deploy posture

F-SEC-04 (High, standing: live .env beside code with no ceremony, no backup, no rotation path) remains OPEN and founder-gated — confirmed across the R1 verdict, build verdicts, and orchestrator checkpoint; untouched by R2 (exclusion diff empty, .env never opened). Overall deploy posture: BLOCKED for VPS. This R2 gate itself passes (no open validated finding above Low in this change-group); no production execution is authorized by this review, and any future deploy needs its own valid Founder Deployment Authorization plus the F-SEC-04 ceremony decision. No risk accepted here; only the founder accepts risk, in writing, in the ledger.

## 11. Remediation requirements, risk acceptance, capability manifests, open items

- Remediation requirements: none open for R2. The carried C-1 follow-up owner is the R1/R3 lane (comment-only reword of :384/:401); minimum verification is a re-run of the Condition-2 sweep showing the two tokens gone with no other diff.
- Risk acceptance requiring founder decision: F-SEC-04 (standing High) before any VPS deploy — recommendation is to complete the secrets ceremony rather than accept the risk. Nothing in R2 asks for acceptance.
- Capability manifest status: no new skill, plugin, MCP server, hook, integration, or third-party component in scope — manifest N/A.
- [REQUIRES VERIFICATION] items: RV-1 (plan TASK-3 re-review gate) is CLOSED by this verdict for artifact 80e3c47. RV-2 (R3 intake handles scripts residuals) stays TRACKED. RV-3 (CLINK wiring / isRailConfigured flip / bolt11 removal / live enroll under own plan + ADR + review + founder decision) stays STANDING.
- Ledger: SEC-R2-2026-001/002 Info stand; SEC-R2-2026-003 Low closed as remediated-verified (residue carried as SEC-R2-2026-005 Info); SEC-R2-2026-004 Info tracked to R3. Entries to be recorded at founder-directed close-out; nothing deleted.

## 12. Required Output Format

**Objective.** Independent post-implementation security review of REPAIR GROUP R2 (paymentBroker cleanup) at commit 80e3c47, verifying items (a) through (h) on disk and issuing my own verdict with a ruling on the QA C-1 follow-up.

**Inputs used.** wp-repair-r2-plan.md (full, 119 lines); wp-repair-r2-sec-plan-verdict.md (full, 81 lines, conditions 1-2); wp-repair-r2-qa-verdict.md (full, 93 lines, context only — no number copied, C-1 adjudication independently re-derived); agent-and-skill-security-policy.md (full, 41 lines). Implementation report deliberately not read.

**What you found, drafted, or changed.** Verified on disk: chain + 3-file scope + clean tracked tree; dead-branch deletion with fail-closed gate first and intact; key/helper quarantine with one-way imports; sound bolt11 retention; conditions 1-2 met by my own -E runs; no dependency/CORS/surface change; no secret in logs or responses; full suite green on my own run (13 files, 213 passed, 1 pre-existing skip, exit 0; tsc exit 0; wp04 14/14). Ruled on C-1 (partial approve with constraints). Wrote this verdict; changed no code.

**Assumptions and conflicts.** Plan/QA line references accepted only after re-verification on disk (all confirmed at HEAD). No source conflicts found. The bearer-token gate on pay routes and R3 ownership of scripts/docs are accepted as stated and confirmed (scripts diff empty).

**Claims requiring verification.** RV-2 (R3 residuals) and RV-3 (future CLINK architecture) remain open as stated in section 11; everything else claimed here is evidenced above.

**Risks, blockers, or dependencies.** No security blocker in R2; no residual High/Critical from this artifact. Standing blockers for any deploy: F-SEC-04 High (founder-gated ceremony) plus unmet VPS conditions — unrelated to this change-group.

**Recommended next action.** Route to Repository Steward for boundary-commit verification and durable-record indexing at close-out. Do NOT route toward release or deployment.

**Founder approval required: Yes** — for the C-1 follow-up micro-allowance (section 9 ruling to adopt or adjust) and for any release/deployment of 80e3c47. No — for this verdict itself (executed under the founder-directed security brief).

## Footer — findability (file-existence + one grep round-trip)

- File-existence: this verdict exists at `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-repair-r2-sec-verdict.md`. Checkpoint trail at `...\28-plan-n424-mfa-lnbits-removal\checkpoint-wp-repair-r2-secreview-2026-09-28.md` (session id wp-repair-r2-secreview-2026-09-28, last completed step: 12 — see final checkpoint update below). Inputs in the same folder: `wp-repair-r2-plan.md` (119 lines) + `wp-repair-r2-sec-plan-verdict.md` (81 lines) + `wp-repair-r2-qa-verdict.md` (93 lines); evidence tree `C:\Users\ov1kn\satnamd` at boundary `80e3c47` (baseline `f93f6d8` in-chain).
- One grep round-trip (post-verdict, read-only): `git grep -n "rail_not_configured" -- src/lib/paymentBroker.ts` at `80e3c47` returns the in-position 503 gate plus the defense-in-depth tail (2 hits) — proving the fail-closed gate survived R2 on the verified artifact. Re-run exactly: `git grep -n "rail_not_configured" -- src/lib/paymentBroker.ts` with workdir `C:\Users\ov1kn\satnamd`.
- Commit evidence: no commit by Security Agent (review only, no push). Deletion disposition: N/A for review (nothing deleted by reviewer). Preserve artifact: N/A for review (no preserve action taken).

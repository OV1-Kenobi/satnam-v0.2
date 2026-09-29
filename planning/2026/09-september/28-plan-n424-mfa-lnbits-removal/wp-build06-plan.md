---
type: plan
date: 2026-09-28
project: n424-mfa-lnbits-removal
status: ready-for-implementation-dispatch
tags: [satnamd, wp-build-06, dry-guards, consumer-guards, production-separation, hardening, pre-production]
---

# WP-BUILD-06 — Consumer dry guards + hardening: dry-prefix interception on every invoice and identifier surface, production-dry-separation build assert, carried hardening notes

Marker: WP-BUILD-06-PLAN-2026-09-28.

Session id: `wp-build06-plan-2026-09-28`. Plan id: `28-plan-n424-mfa-lnbits-removal`. Work tree: `C:\Users\ov1kn\satnamd` (read-only in this planning session; no code edits). Modality: text-only Tier 0 (no image, screenshot, chart, diagram, or video source; no vision model invoked). Plan only — no code edits, no commit, no push, no install, no live contact. `C:\Users\ov1kn\satnamd\.env` was NEVER opened. Founder-directed package start (FINISH WHAT YOU STARTED directive covers the build chain automatically).

## 1. Objective

Land the consumer side of the dry seam so that no synthetic dry value can ever be spent, settled, or displayed as live: a single interception helper (`isDryValue` or equivalent) that every consumer calls before display or settlement, rejecting dry values from spend paths with a named error and rendering Dry badges on display paths; a build-time production-dry-separation assert (a production build refuses dry-true, proven by a test that fails if the flag combination ships); and the hardening notes carried from prior packages (SEC-WPB2-02 log-whitelist audit completion, OBS items disposition, stale-comment cleanup, the QA C-1 micro-allowance). This is hardening under the pre-production declaration, not a license to keep dry stubs in the shipped surface.

Request class: Security-sensitive (money-path settlement guards, auth-adjacent fail-closed behavior, production-separation gate) plus hardening. Minimum flow is change plan plus Security review gate plus founder decision before implementation. This plan does not recast the work as standard to reduce gates.

## 2. Inputs used (all read in full)

- Approved build plan: `...\wp-satnamd-build-plan.md` WP-BUILD-06 section (lines 171-193): objective (consumer build fail-closed and demo-safe on every route), exact file allow-list, tasks, exit gate, rollback, founder-gated items. The fail-closed boot, mock-gating, demo-tag removal, CORS, throttle, and pinning tasks from that section are NOT re-opened here where already landed and verified (F-SEC-01 fail-closed 503 at `5ff48e3`, F-SEC-02 demo-tag removal at `b977e4c`, F-SEC-03 fail-closed boot at `c7c82f6`); this package's scope is the dry-guard design verbatim plus the production assert plus the carried hardening notes stated in the current task.
- Plan-level security review: `...\wp-satnamd-build-plan-secreview.md` WP-BUILD-06 verdict APPROVED-WITH-CONDITIONS (line 24): closes code-remediable High F-SEC-01/02/03 and Medium F-SEC-05/06/08 plus Low F-SEC-12 and Info F-SEC-14 as specified; conditions (mock-only build-flag acceptance, CORS origin list or removal, throttle values, pin versions, written founder risk acceptance for any residual SCA finding; tap-plus-PIN hardware drill stays deferred).
- Dry-run correction addendum: `...\dry-run-correction-addendum.md` (full, 46 lines): boundary rule (a stub lives only inside the seam, visibly labeled, guard-rejected by consumers before display or settlement); build-order item 6 (CLINK rail seam with consumer guards and tests).
- Pre-production declaration: `...\pre-production-build-declaration.md` (full, 34 lines): consumer dry guards and dry-labeling are hardening, not a license to keep dry stubs; payment without a configured rail refuses fail-closed; CLINK rail is the replacement being built.
- WP-BUILD-04 implementation report (`wp-build04-impl-report.md`, full) + QA verdict (`wp-build04-qa-verdict.md`, full) + security verdict (`wp-build04-sec-verdict.md`, full): dry-seam producers as landed — `birthAgentDryRun` real keypair with synthetic dry-labeled `noffer1dry_` / `ndebit1dry_` / `nmanage1dry_` / `dry_delegation_` values, `dryRun: true`, zero writes, never returns nsec; Option-A header contract; C5 dry-seam visibly dry-labeled proven by capture.
- WP-BUILD-05 implementation report (`wp-build05-impl-report.md`, full) + QA verdict (`wp-build05-qa-verdict.md`, full) + security verdict (`wp-build05-sec-verdict.md`, full): mirror receipt with `dry_`-prefixed statuses, dry seam injected before the HTTP transport (a configured endpoint is never contacted in dry mode), `BirthResult.nip05` stays `{label}@shockwallet.app` (wallet-enrollment seam) while the mirror receipt documents `label@agent.<root>`; live path `birthAgentLive` unit-tested only and HTTP-unreachable.
- WP-BUILD-02 security verdict (`wp-build02-sec-verdict.md`, full): SEC-WPB2-01 (revoke-mark fail-closed, remediated in WP-BUILD-03) and SEC-WPB2-02 (log-whitelist audit carry into wiring; fixed reason set preferred over `error.message`).
- WP-BUILD-03 security verdict (`wp-build03-sec-verdict.md`, full): OBS-1 (init route no rate limiter, plan-verbatim, future hardening), OBS-2/C6 (clearRevokeMark raw fs message, future hardening), OBS-3/C7 (loadIssuerKey 409-on-any-failure mapping, later package), OBS-4/C8 (negative lastCtr strictness, later package), OBS-5/C9 (trust-proxy posture, WP-BUILD-07).
- REPAIR R2 security verdict (`wp-repair-r2-sec-verdict.md`, full): SEC-R2-2026-005 Info carried follow-up — QA C-1 micro-allowance ruling (APPROVE two-line comment-only reword at index.ts `:384`/`:401`; REJECT renaming the `:81` live token; DEFER `:71`/`:80`/`:243` to the R1 lane).
- satnamd read-only survey at HEAD `558b735d7b4677d807582f7b81900b42e2375dc9` (verified by own `git log` + `rev-parse` + clean tracked tree): dry-seam producers (`src/lib/botMother.ts` lines 31, 466, 553-569, 599-608: `dry_` status prefixes, `noffer1dry_` / `ndebit1dry_` / `nmanage1dry_` / `dry_delegation_` markers in both dry and custody paths); consumer surfaces (`src/index.ts` POST `/agent/pay` lines 384-406 via `payWithPolicy`, GET `/agent/pay/preview` lines 408-416 via `parseBolt11`, receipt builders `publishPaymentIntent` / `publishPaymentReceipt` in `src/lib/paymentBroker.ts` lines 174-218, birth mount lines 590-652); tests listing (13 test files incl. `wp06-birth-mount`, `wp06-birth-convergence`, `wp04-payment-broker`, `wp06-fail-closed-boot`, `wp06-activation-fail-closed`); `package.json` (10 runtime deps, carets present; bolt11 load-bearing per R2 verdict; no new dependency in this package).

## 3. Scope

### 3.1 Included

- Single interception helper (new module, Section 5): `isDryValue` (or equivalent name chosen at implementation) plus `assertNotDryForSpend` (throws the named error) plus the Dry-badge renderer for display paths. Every consumer calls it before display or settlement.
- Consumer wiring: spend paths reject dry values with the named error `dry_value_rejected`; display paths render Dry badges (verbatim design, Section 5).
- Production-dry-separation build assert (verbatim design, Section 6): the production build refuses dry-true, proven by a test that fails if the flag combination ships.
- New test file `tests/wp06-consumer-guards.test.ts` (Section 9).
- Carried hardening (Section 7): SEC-WPB2-02 log-whitelist audit completion; OBS-1 init limiter (implement) and OBS-2/C6 fixed reason (implement); C-1 `:384`/`:401` comment-only reword (approved micro-allowance, still open — current tree still carries both tokens, verified by read of index.ts lines 384 and 401-402); OBS-3, OBS-4, C9 recorded as explicitly deferred with rationale (Section 7).
- No-direct-write-style grep gates adapted to the dry seam: grep-zero for unlabeled dry producers reaching consumers (Section 9).

### 3.2 Explicitly excluded (each deferred to a named follow-up authorization)

- CLINK rail wiring (the `isRailConfigured` flip, any CLINK protocol client, any kit decision) — own plan + ADR + review + founder decision (RV-3 standing).
- Live enroll (AUTH-LIVE-ENROLL), storm tests (AUTH-STORM-TEST), hardware/NFC/FROSTR ceremonies.
- Deploy: VPS provisioning, flag flips, service enablement, Caddy/DNS/TLS/firewall (AUTH-VPS-PROVISION); WP-BUILD-07 owns files-only deployment shape including C9 trust-proxy posture.
- F-SEC-04 (live `.env` beside code with no ceremony) — standing High, founder-gated, untouched by this package.
- Any new dependency, skill, plugin, hook, MCP server, or integration (AUTH-KIT-INSTALL territory; this package adds none).
- OBS-3 (loadIssuerKey status mapping — behavior change, needs founder call), OBS-4 (negative-lastCtr strictness — defense-in-depth only, deferred with rationale), C9 (trust-proxy — WP-BUILD-07).
- R1-lane tokens `:71`/`:80`/`:243` and the `:81` live reason string (untouched per the C-1 ruling).
- `package.json` / `package-lock.json` edits (no new dependency; pinning of the remaining caret-float deps stays founder-gated per the plan-level verdict's pin-versions condition).

## 4. Strict file allow-list (every path justified)

| Path (absolute) | Change | Justification |
|---|---|---|
| `C:\Users\ov1kn\satnamd\src\lib\dryGuard.ts` (NEW) | Single interception helper: dry-prefix table, `isDryValue`, `assertNotDryForSpend` (named error), Dry-badge renderer, production-allowDry gate helper. | The package's core deliverable. One module owns the dry vocabulary so every consumer shares one definition; without it each consumer re-implements prefix checks and they drift. This extends the parent plan's allow-list by exactly one new file (no existing-file expansion); recorded as founder decision item 1 (Section 12). |
| `C:\Users\ov1kn\satnamd\src\lib\paymentBroker.ts` | Call the guard in `payWithPolicy` before parse/settlement (dry bolt11 → named rejection, 400); attach Dry/Live badge fields to intent/receipt content objects. | The single settlement entry point. A dry invoice must die here before capability checks, parsing, idempotency, or any future rail call. Receipt builders are identifier/display surfaces that must carry the badge. |
| `C:\Users\ov1kn\satnamd\src\index.ts` | Wire the guard into POST `/agent/pay` (status mapping for the named error) and GET `/agent/pay/preview` (Dry badge in the preview response); production dry gate on the birth dry path (403 when production refuses dry-true); OBS-1 init limiter (mirror the provision pattern); C-1 `:384`/`:401` two-line comment-only reword. | All consumer HTTP surfaces live here. The pay-route comment lines are the approved C-1 micro-allowance (comment text only, no logic). OBS-1 is the issuer-side hardening the WP-BUILD-03 verdict assigned to a future hardening package — this is that package. |
| `C:\Users\ov1kn\satnamd\src\lib\config.ts` | Production-dry-separation assert: `SATNAMD_ALLOW_DRY` (default true outside production); under `NODE_ENV === "production"`, boot FATAL if `SATNAMD_ALLOW_DRY === "true"` (the combination cannot ship) and default-deny dry execution otherwise. | Fail-closed boot owns production separation. The assert is configuration-not-code with fatal-at-boot semantics (F-SEC-03 posture), proven by the boot-capture test that fails if the flag combination ships. |
| `C:\Users\ov1kn\satnamd\src\lib\vault\index.ts` | ONE spot only: `clearRevokeMark` failure returns the fixed reason `mark_clear_failed` instead of the raw fs `error.message` (OBS-2/C6). | The carried Low the WP-BUILD-03 verdict recorded for a future hardening package. One-line, behavior-preserving except the reason string; completes the SEC-WPB2-02 fixed-reason set. |
| `C:\Users\ov1kn\satnamd\src\lib\strfry.ts` | Guard-only: audit that no dry-labeled identifier reaches relay publishes; route identifier publishes through `isDryValue` with fail-closed deny. No protocol change. | Relay publishes are identifier/display surfaces leaving the process boundary; a dry identifier must never be published as live. |
| `C:\Users\ov1kn\satnamd\src\lib\registrar.ts` | Guard-only: the signing path asserts it never signs a dry-labeled identifier payload (fail-closed deny). No key-handling change. | Signatures confer liveness. A registrar signature over a dry identifier would launder it; the guard closes that path by construction. |
| `C:\Users\ov1kn\satnamd\src\lib\nfc\verifier.ts` | Guard-only: confirm the SUN activation path has no dry bypass; add the guard call if a dry-labeled value can reach it, otherwise no-change with read evidence. | The activation path mints capabilities (money-adjacent authority); it must be proven dry-tight, not assumed dry-tight. |
| `C:\Users\ov1kn\satnamd\tests\wp06-consumer-guards.test.ts` (NEW) | Full test suite for the package (Section 9). | One-change-group slicing: this is the package's single change-group (its edits, its tests, its commit). |
| `C:\Users\ov1kn\satnamd\package.json` / `package-lock.json` | NO CHANGE expected (verification only: gate proves the diff is empty). | Records the no-new-dependency proof at the gate. Any edit here is an escalation trigger (AUTH-KIT-INSTALL). |

Explicitly NOT touched: `src/lib/botMother.ts` (producers stay as-is; guards sit at consumers), `src/lib/vault/paths.ts`, `src/lib/vault/storage.ts`, `src/lib/vault/seal.ts`, `src/lib/vault/pinGate.ts`, `src/lib/capability.ts`, `src/lib/mandate.ts`, `src/lib/bunker.ts`, `src/lib/signerProxy.ts`, `src/lib/nfc/challenge.ts`, `src/lib/nfcIssuer.ts`, `src/lib/auth/pinVerifier.ts`, `tests/setup-env.ts`, `docs/*`, `deploy/*`, the satnam-v0.2 tree, the parent build plan file.

## 5. Dry-guard design (verbatim)

### 5.1 The single interception helper (`src/lib/dryGuard.ts`, new)

```ts
// The single dry vocabulary for all of satnamd. Every consumer calls these
// before display or settlement. Producers (botMother.ts dry seam) are the only
// module allowed to CREATE dry_ values; every other module must INTERCEPT them.

export const DRY_PREFIXES = [
  "noffer1dry_",
  "ndebit1dry_",
  "nmanage1dry_",
  "dry_delegation_",
  "dry_",
] as const;

export type DryGuardError = { ok: false; reason: "dry_value_rejected"; field: string };

// isDryValue: true iff the value carries any dry marker (case-sensitive,
// prefix match on the raw string; non-strings are never dry).
export function isDryValue(value: unknown): boolean {
  if (typeof value !== "string") return false;
  return DRY_PREFIXES.some((p) => value.includes(p));
}

// assertNotDryForSpend: throws DryGuardError("dry_value_rejected") on dry input.
// Spend paths call this FIRST, before parse, policy, idempotency, or rail logic.
export function assertNotDryForSpend(value: unknown, field: string): void {
  if (isDryValue(value)) {
    throw { ok: false, reason: "dry_value_rejected", field };
  }
}

// dryBadge: display paths render this. Dry values render the Dry badge;
// live values render the Live badge. No third state exists.
export function dryBadge(value: unknown): { dry: boolean; badge: "Dry" | "Live" } {
  return isDryValue(value) ? { dry: true, badge: "Dry" } : { dry: false, badge: "Live" };
}

// allowDryExecution: false under NODE_ENV=production unless the founder
// explicitly ships SATNAMD_ALLOW_DRY=true (which config.ts refuses at boot,
// so the combination cannot ship — Section 6).
export function allowDryExecution(): boolean {
  if (process.env.NODE_ENV === "production") return false;
  return (process.env.SATNAMD_ALLOW_DRY ?? "true") === "true";
}
```

Design rules (normative): the prefix table is the only place dry markers are defined — consumers never inline a `dry_` literal (proven by the grep gate, Section 9). `isDryValue` is conservative: any marker anywhere in the string counts as dry (fail-closed toward rejection on spend paths, toward the Dry badge on display paths). Non-string inputs are never dry (no false rejections on missing fields; missing-field validation stays where it is).

### 5.2 Spend paths — reject with the named error

- `payWithPolicy` (paymentBroker.ts): first statement after input normalization is `assertNotDryForSpend(bolt11Str, "bolt11")`. A dry invoice returns `{ ok: false, reason: "dry_value_rejected", details: "field bolt11 carries a dry marker; dry values never settle", statusCode: 400 }`. The guard fires before capability checks, BOLT11 parse, expiry, ceilings, idempotency, and the rail gate — order is normative: dry rejection precedes every other verdict so no dry input can ever observe or perturb policy state.
- POST `/agent/pay` (index.ts): maps `dry_value_rejected` to HTTP 400 with `{ ok: false, error: "dry_value_rejected", reason: "dry_value_rejected", details }`. No other status mapping changes.
- Registrar signing (registrar.ts) and relay publishes (strfry.ts): call `assertNotDryForSpend` on any identifier payload before signing/publishing; violation fails closed (throw / 500-class deny, never silent skip).
- Birth dry values (`noffer`/`ndebit`/`nmanage`/`delegation`/`nip05` mirror outcomes) are identifiers, not spendable tender: any future settlement path that accepts them must call the guard; this package proves the choke points that exist today (pay, sign, publish) and the grep gate (Section 9) proves no consumer bypasses the helper.

### 5.3 Display paths — render Dry badges

- GET `/agent/pay/preview` (index.ts): response gains `{ dry, badge }` from `dryBadge(bolt11)` alongside the existing parse result. A dry input still parses (preview is display, not settlement) but is labeled: `{ ok: true, parsed, expired, dry: true, badge: "Dry" }`.
- Receipt/intent builders (paymentBroker.ts `publishPaymentIntent` / `publishPaymentReceipt` content objects): gain `badge: "Live"` on every emitted object (intents/receipts only exist on the live path, which has already passed the spend guard). The test asserts no `dry_`-marked string appears in any intent/receipt content (Section 9).
- Birth responses (unchanged shape, asserted by test): `dryRun: true` plus `dry_`-prefixed seam values plus the `dry_`-prefixed mirror receipt already constitute the Dry badge on this surface; the test pins that contract (nothing-was-written banner semantics stay Claim/Foundry client-side per the design note).

## 6. Production-dry-separation build assert (verbatim)

In `src/lib/config.ts`:

```ts
// WP-BUILD-06 — production-dry separation (fail-closed).
// SATNAMD_ALLOW_DRY defaults to "true" outside production (dev/test/demo keep
// current behavior). Under NODE_ENV=production the combination
// production + ALLOW_DRY=true cannot ship: boot is FATAL (non-zero exit)
// before any route mounts. With ALLOW_DRY unset/false under production, dry
// execution paths refuse at runtime (403 dry_disabled_in_production).
export const allowDry: boolean = (() => {
  const allow = (process.env.SATNAMD_ALLOW_DRY ?? "true").trim();
  if (process.env.NODE_ENV === "production" && allow === "true") {
    throw new Error("[satnamd] FATAL SATNAMD_ALLOW_DRY=true is refused under NODE_ENV=production (production-dry separation)");
  }
  return allow === "true";
})();
```

Runtime rule (index.ts birth handler, after the existing dry gate): if `dryRun === "1"` and `!allowDryExecution()` → `403 { ok: false, error: "dry_disabled_in_production", reason: "dry execution is disabled in production" }`. Dev/test/demo behavior is unchanged (no flag set → dry works exactly as today).

Proof (the test that fails if the flag combination ships): boot-capture test spawns the daemon with `NODE_ENV=production SATNAMD_ALLOW_DRY=true` and asserts non-zero exit plus the FATAL line; a second capture with `NODE_ENV=production` and ALLOW_DRY unset asserts clean boot and `403 dry_disabled_in_production` on a dry birth attempt. If anyone ships production with dry-true, the first test goes red — that is the assert doing its job.

## 7. Hardening notes carried from prior packages (verbatim disposition)

- SEC-WPB2-02 log-whitelist audit COMPLETION: this package closes the carry. Every `[birth]` / `[issuer]` / `[payment]` / `[vault]` / `[pin]` / `[http]` log line is audited against the fixed-reason, value-free discipline (8-char prefixes, fixed reasons, never nsec/token/rawBody/preimage/full eventId/URL query). The OBS-2/C6 one-line fix (`clearRevokeMark` → fixed `mark_clear_failed`) completes the fixed-reason set. A whitelist test in the new file asserts every captured log line across the exercised surfaces matches the fixed-reason pattern (Section 9). Residual: none — the carry is closed, not re-carried.
- OBS-1 (init route lacks a limiter): IMPLEMENTED in this package — add `issuerRateLimiter.check(`init:${req.ip ?? "unknown"}`)` as the first action of POST `/nfc/issuer/init` with the standard 429 + `retryAfterMs` semantics, mirroring provision/wipe/backup/scan. Test: 11 rapid inits → 11th is 429 (or 409s with the limiter proven by a dedicated unit check — exact assertion in Section 9).
- OBS-2/C6 (clearRevokeMark raw message): IMPLEMENTED — the one-spot vault fix above.
- QA C-1 micro-allowance (still open — verified: index.ts line 384 still reads "mandate-gated LNbits pay (WP-04)" and line 401 still reads "never leak LNbits admin key"): IMPLEMENTED as the approved two-line comment-only reword — `:384` → rail-generic header (e.g. "mandate-gated pay (rail-agnostic; rail configured only under its own authorization)"), `:401` → "rail admin key". Comment text only: no logic, no import, no string-token change. Minimum verification is the Condition-2 sweep showing the two tokens gone with no other diff (Section 9).
- OBS-3 (loadIssuerKey 409-on-any-failure): DEFERRED with rationale — remapping changes observable error semantics on the issuer management surface and needs a founder call; recorded as a founder decision item (Section 12), not silently dropped.
- OBS-4 (negative lastCtr strictness): DEFERRED with rationale — unreachable without the vault key (counter files are AEAD-sealed; only provision/wipe/advance write them, all non-negative); defense-in-depth only; candidate for the next hardening pass, not this change-group.
- OBS-5/C9 (trust-proxy posture): DEFERRED to WP-BUILD-07 per the plan-level verdict — no code change here.
- R1-lane tokens (`:71`/`:80`/`:243`) and the `:81` live reason string: UNTOUCHED per the C-1 ruling.

## 8. Work breakdown (owner agent per task)

Owner: Implementation Agent executes the one change-group; Test & QA Agent verifies gates; Security Agent reviews before release routing; Repository Steward indexes the new module plus test file at close-out. One change-group per dispatch with checkpoint file under the owning task planning folder (`checkpoint-wp-build06-impl-2026-09-28.md`, session id `wp-build06-impl-2026-09-28`) created BEFORE the first command, `childPids []`, updated after every step.

| Step | Task | Owner |
|---|---|---|
| 1 | New `src/lib/dryGuard.ts` per Section 5.1 (verbatim) | Implementation Agent |
| 2 | `paymentBroker.ts`: spend guard first in `payWithPolicy` + badge fields on intent/receipt content | Implementation Agent |
| 3 | `index.ts`: pay-route 400 mapping + preview badge + production dry gate (403) + OBS-1 init limiter + C-1 two-line reword | Implementation Agent |
| 4 | `config.ts`: production-dry-separation assert per Section 6 (verbatim) | Implementation Agent |
| 5 | `vault/index.ts` one-spot C6 fix; `strfry.ts` / `registrar.ts` / `nfc/verifier.ts` guard-only edits (or no-change with read evidence) | Implementation Agent |
| 6 | New `tests/wp06-consumer-guards.test.ts` per Section 9 | Implementation Agent |
| 7 | Gates + evidence (Section 9), report + gate message | Implementation Agent, then QA, then Security |

## 9. Acceptance criteria (verifiable and falsifiable) with exact test commands

All commands run from `C:\Users\ov1kn\satnamd` using local binaries. The new test file spawns daemons on ports distinct from 18777-18781 (e.g. 18782/18783) with the established env-override pattern, temp vault roots, and synthetic secrets; `.env` is never opened.

1. **Typecheck gate:** `npx tsc --noEmit` → exit 0, empty output. Fails on any type error in the allow-listed files.
2. **Full suite green:** `npx vitest run` → all tests pass (baseline 13 files at `558b735` plus the new file), exit 0. Fails on any failure or skipped-gate-presented-as-pass. Baseline re-proven first: `npx vitest run` at dispatch start recorded before edits.
3. **Dry-invoice-rejected-from-spend test:** unit — `assertNotDryForSpend("noffer1dry_abcd1234", "noffer")` throws with `reason === "dry_value_rejected"`; `isDryValue` true for each of the five prefix families and false for a live-shaped bolt11, a plain label, and non-string input. HTTP — `POST /agent/pay` with a dry-marked bolt11 returns 400 `dry_value_rejected` (guard fires before parse/policy): `npx vitest run tests/wp06-consumer-guards.test.ts -t "dry-invoice-rejected-from-spend"` → passed, exit 0.
4. **Dry-badge-rendered test:** `GET /agent/pay/preview?bolt11=<dry-marked>` returns 200 with `dry: true, badge: "Dry"`; a live-shaped input returns `dry: false, badge: "Live"`; every birth dry success carries `dryRun: true` plus `dry_`-prefixed seam values plus a `dry_`-prefixed mirror status; no intent/receipt content object contains a `dry_` substring: `npx vitest run tests/wp06-consumer-guards.test.ts -t "dry-badge-rendered"` → passed, exit 0.
5. **Production-assert test:** boot capture with `NODE_ENV=production SATNAMD_ALLOW_DRY=true` → non-zero exit plus the FATAL separation line (this test FAILS if the flag combination ships — that is the assert); boot with `NODE_ENV=production` and ALLOW_DRY unset → clean boot and dry birth attempt returns 403 `dry_disabled_in_production`; dev boot (no NODE_ENV) unchanged: `npx vitest run tests/wp06-consumer-guards.test.ts -t "production-assert"` → passed, exit 0.
6. **Grep-zero for unlabeled dry producers reaching consumers:** `rg -n "noffer1dry_|ndebit1dry_|nmanage1dry_|dry_delegation_" src --glob '!*.bak-*' -l` returns ONLY `src/lib/botMother.ts` (producers) and `src/lib/dryGuard.ts` (the vocabulary owner) — zero consumer files contain an inline dry literal (exit-status gate: any third file is a failure). Consumer-coverage grep `rg -n "isDryValue|assertNotDryForSpend|dryBadge|allowDryExecution" src --glob '!*.bak-*'` enumerates every call site; the test maps each call site to the consumer list (pay, preview, sign, publish, birth gate) with no unmapped consumer. Secret-scan over the diff (`nsec1[0-9a-z]{50,}|BEGIN [A-Z ]*PRIVATE KEY|sk-[a-zA-Z0-9]{20,}|xprv[0-9a-z]{20,}|password\s*=|api_key\s*=|secret\s*=\s*[A-Za-z0-9_\-]{16,}`) → zero matches (exit 1).
7. **Hardening gates:** log-whitelist test (every captured `[birth]`/`[issuer]`/`[payment]`/`[vault]`/`[pin]` line matches the fixed-reason pattern) passes; OBS-1 init-limiter test passes (11th rapid init is 429 or limiter unit-proven); Condition-2 sweep `git grep -n -i -E "lnbits|mock|demo|degraded" -- src/lib/paymentBroker.ts src/index.ts` shows exactly the two C-1 tokens gone with no other diff versus baseline: `npx vitest run tests/wp06-consumer-guards.test.ts -t "hardening"` → passed, exit 0.
8. **No-new-dependency gate:** `git diff <baseline>..HEAD -- package.json package-lock.json` → empty (exit 0, no output).
9. **Report + gate message:** implementation report quotes the checkpoint's `last completed step` line; states the boundary commit SHA if the gate passed (Work-Package Commit Rule: local commit at a passed gate referencing `WP-BUILD-06 [28-plan-n424-mfa-lnbits-removal]`; pushes remain founder-gated) or states no commit was made if the gate did not pass.

Exit gate (all must hold): tsc 0; full vitest green; criteria 3, 4, 5, 7 green by name filter; grep-zero gate clean; secret scan clean; package diff empty; ports free after the suite (no orphaned daemons; childPids recorded and reaped).

## 10. Test plan summary

tsc gate; full vitest gate; the new consumer-guards file (dry-invoice-rejected-from-spend incl. unit prefix table + HTTP 400, dry-badge-rendered incl. preview badge + birth contract pin + receipt/intent dry-zero, production-assert incl. fatal-combination boot capture + 403 runtime gate, hardening incl. log whitelist + OBS-1 limiter + C-1 sweep); regression of the birth-mount (30/30), convergence (10/10), payment-broker, fail-closed-boot, and activation suites unchanged. Live CLINK settlement, hardware tap-plus-PIN, backup-restore drill, and threshold/revoke drills stay deferred to their named authorizations.

## 11. Security-review triggers

New money-path settlement guard, production-separation boot assert, signing/publish-path guards, new HTTP-visible badge fields, issuer-route limiter addition, vault reason-string change. Security Agent reviews implementation before merge per the per-package gate. Open Critical findings block release routing; open High findings require written founder risk acceptance. No risk is accepted in this plan. The standing F-SEC-04 High remains founder-gated and untouched.

## 12. Founder decision items (self-contained, plain English)

1. **One-file allow-list extension.** The dry vocabulary needs a home: a new file `src/lib/dryGuard.ts` (about 60 lines, no dependency, no secret, no route) so every consumer shares one definition instead of inlining prefix checks that drift. Approving this means the implementation dispatch may create exactly this one new source file plus the new test file. Without it the guard logic must be inlined per consumer, which is the drift this package exists to prevent. Recommend approve.
2. **OBS-3 remap deferred.** Provision and scan currently answer 409 `issuer_not_initialized` for every issuer-key load failure including corruption and revocation. A finer mapping (corruption → 500, revoked → 403, missing → 409) is more truthful but changes observable errors on a wired surface. Recommend defer to the next hardening pass with its own review rather than bundling behavior change here.
3. **Pin versions and residual SCA.** The remaining caret-float runtime deps and any residual SCA finding need your accepted pin versions plus written risk acceptance for anything left floating. Recommend: accept exact pins in a follow-up lane, or record written acceptance; either way this package ships no dependency change.

Each item: options and recommendation inline above; security implication is that none touches a live surface, adds a dependency, or weakens fail-closed posture; cost implication is negligible (one bounded change-group); if deferred, item 1 blocks the package (no shared vocabulary), items 2-3 leave OBS-3/pins exactly where they are today.

## 13. Data, tenant, privacy, and integration impact

No customer data, PII, payment data, or production exports are handled. Dry identifiers are synthetic and carry no owner data beyond truncated pubkey prefixes already present in responses. Badge fields add no new identifiers. The PWA/Claim/Foundry integration surface is unchanged (server JSON shapes gain additive badge fields only; the nothing-was-written banner stays client-side). Provider and relay allow-lists stay fail-closed empty (unchanged).

## 14. Migration, rollback, observability, deployment

- Migration: NONE. Any future schema or table change requires an ADR plus separate authorization.
- Rollback: `git checkout 558b735 -- <each edited allow-listed path>`, delete `src/lib/dryGuard.ts` and `tests/wp06-consumer-guards.test.ts`, re-run `npx tsc --noEmit` and `npx vitest run` to the `558b735` baseline (13 files green). No production state to restore because no deploy occurs.
- Observability: value-free redacted logs only; the guard's rejection log (if any) carries field name + fixed reason, never the value. Health-check unchanged (`/health` plus bearer-gated inspects; no new route).
- Deployment requirement: NO deployment, merge to production branches, migration, flag flip, or production configuration change is authorized by this plan. `SATNAMD_ENABLE_BIRTH` and `SATNAMD_ENABLE_ISSUER` stay OFF on every boot until the founder flips them. Future deploy requires a valid Founder Deployment Authorization matching exact artifact, environment, scope, and window, plus closed or accepted findings, plus the standing F-SEC-04 ceremony decision.

## 15. Loop-vs-escalate call

- LOOP (bounded fix within the allow-list, same gate): a failing guard test, a type error, a missed fixed-reason log line, a badge-shape deviation, a limiter-window flake — fix within the allow-listed paths and re-run the gates.
- ESCALATE (stop, return to Engineering Lead / `Awaiting Founder Decision`): architecture change (new surface, changed route contract beyond the additive badge fields, changed response shape); scope growth (any edit outside the allow-list, pulling OBS-3/OBS-4/C9 or `group_create`/`agent_deploy` work into this package, extending the dry vocabulary to new marker families without approval); a NEW dependency (any package.json/lockfile change — AUTH-KIT-INSTALL trigger); any residual High finding at security review; any attempt to contact a live endpoint, relay, or Supabase surface (immediate stop — deploy-gated).

## 16. What stays out of scope (restated)

CLINK rail wiring, live enroll, deploy, F-SEC-04 ceremony, hardware/NFC/FROSTR ceremonies, storm tests, OBS-3/OBS-4/C9 (deferred with rationale in Section 7), R1-lane tokens and the `:81` live string, dependency pinning, changes to the 13 existing live routes or 5 issuer mounts beyond the OBS-1 limiter line and the C-1 comment reword, and any write to the satnam-v0.2 tree or the parent build plan file.

## 17. Assumptions, conflicts, Requires Verification

- Assumptions: the WP-BUILD-01..05 gate outputs (tsc 0, full suites green through `558b735`) are the baseline extended, re-proven by the executor's own baseline run; the dry markers enumerated in Section 5.1 are the complete producer vocabulary (verified by the producer grep in the survey); `bolt11` remains load-bearing (R2 verdict) and unchanged; no assumption about `.env` contents (never opened).
- Conflicts (recorded, not silently reconciled): the parent plan's WP-BUILD-06 allow-list has no shared-helper file — resolved by founder decision item 1 (one new file, no existing-file expansion). The parent plan's broader WP-BUILD-06 task list (CORS, global throttle, pinning) versus this package's verbatim consumer-guard scope — resolved: already-landed items (F-SEC-01/02/03) are not re-opened; CORS/throttle-values/pins stay founder-gated conditions, not implementation tasks here.
- Requires Verification: gate re-runs at implementation with output paths attached; production-assert boot captures under a production-like env; NIP-98 end-to-end behind a real proxy (C9, WP-BUILD-07); live-path settlement behavior once a rail exists (deploy-gated); cross-process rate-limit/replay semantics (single-instance bound unchanged); hardware tap-plus-PIN, backup-restore, threshold/revoke drills (named authorizations).

## 18. Risks, blockers, dependencies

- Blast radius is bounded to consumer call sites plus one new module; producers untouched; rollback is file-revert. Risk of a guard false-rejecting live tender is closed by the conservative marker table (live BOLT11/CLINK shapes contain no `dry_` family marker) plus the false-positive unit assertions (criterion 3).
- Sequencing dependency: WP-BUILD-05 exit gate met at `1eef762` (plus repair boundaries R1/R2/R3 through `558b735`); this package is next; WP-BUILD-07 consumes this package's guards for its readiness review. Packages run strictly in order; no parallel same-file work without defined merge order.
- F-SEC-04 remains the standing deploy blocker; nothing in this package changes that.

## 19. Recommended next action

Founder records scope approval for WP-BUILD-06 start (decision items in Section 12, item 1 gating), routes this package plan to the Security Agent for per-package plan review, then dispatches one implementation change-group (the allow-listed paths) with the checkpoint mandate, gates per Section 9, and the loop-vs-escalate rule in Section 15. Founder approval required: Yes for package start (item 1), for any flag flip, and for any future deploy; No for this local plan artifact.

## 20. Quality gate checklist (Engineering Lead, before `Ready for Implementation`)

- [x] Objective restated accurately and bounded (Section 1).
- [x] Request classified correctly; gates match (Section 1).
- [x] Scope included/excluded explicit (Section 3).
- [x] Dry-guard design verbatim with the single helper (Section 5).
- [x] Production-dry-separation assert verbatim with the failing-if-shipped test (Section 6).
- [x] Hardening notes carried with disposition per item (Section 7).
- [x] Every acceptance criterion verifiable and falsifiable with exact commands (Section 9).
- [x] Security triggers evaluated; Security review routed (Section 11).
- [x] Work breakdown names owner per task (Section 8).
- [x] Dependencies and sequencing explicit (Section 18).
- [x] Migration, rollback, observability identified (Section 14).
- [x] Deployment/authorization requirement stated (Section 14).
- [x] Assumptions and conflicts flagged; Requires Verification listed (Section 17).
- [x] ADR proposed if warranted — not warranted: no architecture/API/trust-boundary change; guards constrain existing paths. Any future schema or CLINK-rail change requires one.
- [x] Founder decision items presented with a recommendation (Section 12).
- [x] No secrets, PII, or production data included (Sections 5, 13).

## 21. Deletion disposition

N/A — this plan deletes, removes, hides, or quarantines nothing. State recorded as instructed: no stub is removed (producers are untouched; guards sit at consumers), the C-1 `:384`/`:401` reword is a comment amendment, not a deletion, and no route or surface is hidden. No preserve snapshot beyond the commit chain is required because this plan deletes nothing; before ANY future implementation edit, the executor creates `.bak-wp-build06-2026-09-28` snapshots of the files it edits per Standard D.

## 22. Preserve artifact

Baseline commit for this package: `558b735d7b4677d807582f7b81900b42e2375dc9` (REPAIR GROUP R3 boundary, verified as HEAD by this session: `git rev-parse HEAD` matches byte-for-byte, tracked tree clean). Earlier boundary SHAs in the satnamd chain, preserved: `80e3c47` (REPAIR R2), `f93f6d8` (REPAIR R1), `1eef762` (WP-BUILD-05 convergence), `f196bb8` (WP-BUILD-04 birth), `d7101a5` (WP-BUILD-03 issuer), `563a896` (WP-BUILD-02 vault), `171043a` (WP-BUILD-01 CMAC), `c7c82f6` (F-SEC-03 fail-closed boot), `5ff48e3` (F-SEC-01 fail-closed pay), `b977e4c` (F-SEC-02 demo-tag removal), `6fcc14f` (initial adopt snapshot). No new preserve artifact is created by this plan (no edits yet).

## 23. Commit evidence, mutation report, modality

Commit evidence: no commit (plan only). No code edit, git add/commit/push, install, or live contact ran in this session. Mutation report: no file in `C:\Users\ov1kn\satnamd` or `C:\Users\ov1kn\Documents\satnam-v0.2` was edited, added, or deleted; the sole writes are this plan artifact and the checkpoint file in the Company OS planning folder. Modality: text-only Tier 0; no vision model invoked.

## 24. Findability footer

File existence: this artifact exists at `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-build06-plan.md` (confirmed by successful write). Checkpoint exists at `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\checkpoint-wp-build06-plan-2026-09-28.md` (written FIRST, before any other command; session id `wp-build06-plan-2026-09-28`, plan id `28-plan-n424-mfa-lnbits-removal`, childPids []). Grep round-trip: search for marker `WP-BUILD-06-PLAN-2026-09-28` in the plan folder returned a match in this file (marker line plus this footer line — one grep round-trip completed and recorded here).

(End of file.)

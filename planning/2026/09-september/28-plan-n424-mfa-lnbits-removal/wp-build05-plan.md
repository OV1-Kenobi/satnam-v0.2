---
type: plan
date: 2026-09-28
project: n424-mfa-lnbits-removal
status: draft
tags: [satnamd, wp-build-05, convergence, register-identity, birth, mirror, split-brain, nip98]
---

# WP-BUILD-05 — Birth-to-register-identity convergence through preserved actions only

Marker: WP-BUILD-05-CONVERGENCE-PLAN-2026-09-28.

Session id: `wp-build05-plan-2026-09-28`. Plan id: `28-plan-n424-mfa-lnbits-removal`. Work tree: `C:\Users\ov1kn\satnamd` (read-only in this planning session; no code edits). Preserved source tree (read-only, pinned git show): `C:\Users\ov1kn\Documents\satnam-v0.2` at `ad39d7a8ae0f1fc6e5d3299088d8ad70bbe115bf`. Modality: text-only Tier 0. This is a PLAN ONLY — no code was edited, no commit was made, no install ran, no live surface was contacted, `C:\Users\ov1kn\satnamd\.env` was NEVER opened. Founder-directed package start (continue confirmed) is recorded as satisfied for the planning gate.

## 1. Objective

Make birth a caller of the preserved register-identity ownership chain so the manual Claim Your Name path and the agentic Bot-Mother path can never split-brain. The deferred directory mirror from WP-BUILD-04 (commit `f196bb8`) executes through the preserved register-identity action with identical validation, rate limiting, replay protection, and domain scoping; no direct table writes; split-brain prevented by tests. The mirror receipt in the birth response reflects the actual register outcome (registered / duplicate / deferred, plus the fail-closed rejection cases the tests require), never a stub. Dry mode still writes nothing anywhere.

## 2. Request classification and gates

Class: Architecture-affecting plus Security-sensitive (unchanged from the parent build plan). Minimum flow: change plan plus Security review gate plus founder decision before implementation. This plan does not recast the work as standard to reduce gates.

Entry gate (met): WP-BUILD-04 exit gate met — post-implementation security verdict `VERIFIED-WITH-CONDITIONS` at `f196bb89f4d0c61c702a913ea4c3bc9eea1808dc` (wp-build04-sec-verdict.md); preserved-action list confirmed against the satnam-v0.2 tree by this session's own read-only inspection (`git show ad39d7a:netlify/functions/register-identity.ts`, 949 lines, and `git show ad39d7a:src/lib/nip98/verify.ts`, 432 lines) — the condition "preserved-action list confirmed by read-only inspection" is satisfied by this planning session's evidence. Founder-directed package start (proceed confirmed) recorded.

## 3. Inputs used (evidence read in full)

- `wp-satnamd-build-plan.md` WP-BUILD-05 section (lines 147-169) — the package this plan operationalizes.
- `wp-satnamd-build-plan-secreview.md` WP-BUILD-05 verdict (line 23) — APPROVED-WITH-CONDITIONS; conditions: preserved-action list confirmed read-only; zero direct writes proven by parity tests plus grep; any new table or schema change requires an ADR plus separate authorization; FROSTR tag-binding timing, wrapping-PIN holders, revoke plus version propagation stay design records.
- `dry-run-correction-addendum.md` — production-grade build now, placeholders only at true external boundaries; birth wiring with NIP-98 and convergence through preserved actions; no direct table writes.
- `wp-build04-sec-verdict.md` (full) — the mirror step deferred with receipt `deferred-to-wp-build05`; "Supabase mirror execution — WP-BUILD-05 via the preserved register-identity action" (deferred item); delegation-on-mother-auth parity gap deferred with FROSTR + live enroll; C9 trust-proxy URL reconstruction verified only at WP-BUILD-07; no new dependency in WP-BUILD-04.
- `wp-build04-impl-report.md` (full) — Option A contract (token in `x-nostr-auth` header, token-free hashed body, exact register-identity parity); boundary SHAs listed.
- `bot-mother-review.md` (full) — convergence rule: birth must call the preserved register-identity ownership chain with identical validation, rate limiting, replay protection, and domain scoping, never direct directory row writes.
- `wp-claim-foundry-design.md` (full) — every birth write travels as a NIP-98 signed call to register-identity with action group_create, agent_deploy, or register; no direct table write on any path; name-claim last.
- `wp5-history-inventory.md` (full) — register-identity actions: register at lines 619-946, group_create at 349-428, agent_deploy at 477-617; check-username; NIP-05 resolver; issuer registry; well-known agent; unified comms; nwc/relay policy.
- PRD section 5 (`PRD-N424-MFA-Mobile-Signing.md` lines 97-109) — Backend (satnamd) endpoint table and crypto note.
- Hermes Bot-Mother summary dry-flow (`BOT-MOTHER-Summary-for-OpenCode-Review.md` lines 116-127) — the Supabase mirror step: `Supabase mirror nip05_identifiers (username=agenticNN, domain=shockwallet.app, pubkey) + lightning_addresses (lud16 same) for NIP-05/LUD16 parity`, per-mother 10/hr, NIP-98 replay dedupe.
- satnamd read-only: `src/lib/botMother.ts` (312 lines; birth core as landed; mirror receipt seam at lines 248-257; `birthAgentDryRun`/`birthAgentLive`), `src/lib/vault/*` (index.ts, paths.ts, seal.ts, storage.ts, pinGate.ts), `src/lib/config.ts` (57 lines), `src/index.ts` (654 lines; birth mount at lines 569-632), `src/lib/registrar.ts`, `src/lib/strfry.ts`, tests listing (11 files), `package.json` (no `@supabase/supabase-js`; `nostr-tools ^2.15.0`; Node >=20).
- Preserved sources via `git show ad39d7a`: `netlify/functions/register-identity.ts` (949 lines) and `src/lib/nip98/verify.ts` (432 lines).
- Baseline verification (read-only): `git rev-parse HEAD` in satnamd → `f196bb89f4d0c61c702a913ea4c3bc9eea1808dc`; tracked tree clean; 17 untracked `.bak-*` snapshots; branch `main`; boundary chain confirmed.

## 4. Scope

### 4.1 Included

1. Mirror-execution wiring in `src/lib/botMother.ts`: after a successful dry or live birth, execute the directory mirror through the preserved register-identity semantics — the same NIP-98-signed call shape, the same validation (username 3-64 with the preserved regex and reserved-name list; domain whitelist my/our/agent with the configured root whitelist; per-pubkey 10/hr; replay fail-closed), the same domain scoping — with the mirror receipt reflecting the actual register outcome rather than the stub `deferred-to-wp-build05` receipt.
2. Config additions in `src/lib/config.ts` for the register-identity endpoint URL and the categorized root domain plus root whitelist (HTTP transport chosen; see Section 5), with fail-closed boot validation.
3. New test file `tests/wp06-birth-convergence.test.ts` — split-brain prevention tests (Section 10).
4. Bounded amendment to `tests/wp06-birth-mount.test.ts` — two assertion spots that pin the stub receipt value `deferred-to-wp-build05` (lines 321-328 and line 545) updated to the new actual-outcome receipt shape; required for the full-vitest-green gate (justification in Section 6).
5. No-direct-write grep evidence over the birth path.
6. This plan artifact.

### 4.2 Explicitly excluded (stays out of scope)

- Live CLINK enroll (AUTH-LIVE-ENROLL) — any live enroll on relay.shock.network or elsewhere, any live relay contact beyond the existing best-effort demo degrade.
- Storm tests (AUTH-STORM-TEST).
- Hardware (NFC tags, tap ceremonies) — AUTH-HARDWARE/future authorization.
- Deploy — VPS provisioning, flag flips, service enablement, Caddy/DNS/TLS/firewall (AUTH-VPS-PROVISION).
- F-SEC-04 (live `.env` beside code with no ceremony) — standing High, founder-gated, untouched by this package.
- The actual live registration against a live Supabase — the live mirror HTTP transport is wired but its execution against a configured endpoint is deploy-gated (Section 5.5, Section 15). No real HTTP POST to the preserved function or any Supabase surface occurs in this package.
- `group_create` and `agent_deploy` mirror invocations for helper deployment (Section 8) — deferred to the Foundry/Claim build plus live enroll authorization.
- NIP-26 delegation verification on the mother-auth path and on the mirror call — deferred with FROSTR design + live enroll (WP-BUILD-04 verdict deferred items). The mirror call uses a direct agent-key signature; the mother-auth path keeps its documented fail-closed delegation rejection.
- Any schema or table change — requires an ADR plus separate authorization; none in this package.
- Any edit beyond the exact file allow-list (Section 6) — including `src/lib/vault/*` (no change needed; the mirror uses the in-scope birth keypair, not a new vault surface).

## 5. Transport decision (stated explicitly, per instruction)

**Decision: HTTP call to the preserved register-identity function, through a thin client built inside `botMother.ts` using the Node 20 built-in `fetch` and the already-installed `nostr-tools` primitives. Native re-implementation of the preserved function's directory writes inside satnamd is rejected.**

### 5.1 Option A — HTTP call to the preserved function (RECOMMENDED)

satnamd builds the exact NIP-98-signed POST shape the preserved register-identity function expects (token in the `Authorization` header as `Nostr <base64>`, kind 27235, `u`/`method`/`payload` tags, payload = SHA-256 of the exact body bytes, signed with the freshly birthed agent key) and sends it to the configured endpoint URL. The preserved function remains the single writer of `nip05_identifiers` / `lightning_addresses`; satnamd remains a caller.

Trade-offs:

- Positive: one ownership chain — the same server code validates username, domain scoping, per-pubkey 10/hr, and replay fail-closed for both manual and birthed paths, exactly per the convergence rule. No Supabase client in satnamd; no duplicate write logic; no drift risk in validation. Matches the preserved function's own NIP-98 contract (token in header, token-free hashed body) — the same contract WP-BUILD-04 already adopted for the birth route, so the mirror call is structurally identical to the manual AuthPage caller. No new dependency: `fetch` is built into Node 20, `finalizeEvent`/`verifyEvent`/`HTTPAuth` come from the installed `nostr-tools`.
- Negative: the mirror depends on the preserved function being deployed and reachable (live execution is deploy-gated); URL reconstruction parity behind a proxy (`u` tag) is a WP-BUILD-07 (C9) verification item; a network round trip is slower than a local write (irrelevant for birth cadence at 10/hr).

### 5.2 Option B — native re-implementation of identical semantics inside satnamd (REJECTED)

Replicate the preserved register action's validation and write the directory tables directly from satnamd.

Trade-offs:

- Positive: no network dependency; no endpoint URL to configure.
- Negative: requires a Supabase client dependency in satnamd (`@supabase/supabase-js` — a new dependency that is an explicit decision point and Security-review-plus-founder-approval trigger) or direct table writes — which the convergence rule and this plan prohibit outright. Duplicates the entire validation/rate-limit/replay/domain chain, creating two code paths that can drift and split-brain by code, not just by record. Rejected.

### 5.3 Decision point

A Supabase client or any HTTP-client package is a new dependency and an explicit decision point: if the implementation finds that the built-in `fetch` is insufficient (it is not for this single POST), the implementation must STOP and escalate — it may not add a dependency on its own. No dependency is added by this plan.

### 5.4 Test posture

All tests inject a fake transport. The default HTTP transport is never exercised in tests against a live endpoint. Dry mode uses a dry seam transport (zero network, zero writes). Live transport execution against a configured endpoint requires the founder Deployment Authorization (deploy-gated; Section 15).

### 5.5 Live-execution gate

The live mirror transport refuses to send when `SATNAMD_REGISTER_IDENTITY_URL` is unset (default `""` → outcome `deferred`, reason `register_identity_endpoint_not_configured`; fail-closed). Even when set, sending a real HTTP POST is deploy-gated: this package wires and unit-tests the transport with fakes only; actual live registration against a live Supabase-backed function requires a Founder Deployment Authorization plus Security Agent re-review plus the C9 URL-reconstruction parity check at WP-BUILD-07.

## 6. Exact file allow-list (justify every path)

| Path (in `C:\Users\ov1kn\satnamd`) | Change | Justification |
|---|---|---|
| `src/lib/botMother.ts` | Mirror-execution wiring: new mirror module (types, validator, call-shape builder, dry seam, HTTP transport, `mirrorAgentIdentity`), replace the stub receipt, wire into `birthAgentDryRun` and `birthAgentLive` | The package's core deliverable: the deferred mirror executes through preserved register-identity semantics; the birth core lives here and owns the in-scope birth keypair the mirror signs with. |
| `src/lib/config.ts` | Add `SATNAMD_REGISTER_IDENTITY_URL` (default `""`), `SATNAMD_REGISTER_IDENTITY_ROOT_DOMAIN` (default `satnam.pub`), `SATNAMD_REGISTER_IDENTITY_ROOT_DOMAINS` (default `satnam.pub,openagents.com,sovereignhybridcompute.com`), with fail-closed boot validation (root must be a member of the whitelist; whitelist entries must be plain hostnames) | HTTP transport chosen; the endpoint URL and the categorized root/whitelist are configuration-not-code parity with the preserved function's own config-not-code posture (`NIP05_ROOT_DOMAINS`); fail-closed boot matches F-SEC-03 posture. |
| `tests/wp06-birth-convergence.test.ts` (new) | Split-brain prevention tests (Section 10) | The package's verification deliverable: mirror-success, duplicate-outcome, parity, dry-writes-nothing-with-mirror, rate-limit, replay, domain-scoping rejection, username-validation parity, no-direct-write grep evidence. |
| `tests/wp06-birth-mount.test.ts` | Amendment ONLY: header line 12 remains unchanged; lines 321-328 (`expect(r.mirror).toEqual({ status: "deferred-to-wp-build05", ... })`) replaced with the new actual-outcome receipt shape; line 545 (`expect((r.json.mirror).status).toBe("deferred-to-wp-build05")`) replaced with `.toBe("dry_registered")` | REQUIRED for the full-vitest-green gate: the stub receipt value this package supersedes is pinned by exactly two assertions in the existing suite; without this bounded amendment the package's own exit gate (full vitest green) is unmeetable. No other lines are touched. This path is outside the four named categories in the task's allow-list; it is included here with this explicit justification and is itself founder-approval item 2 in Section 20. |
| `src/index.ts` | NOT CHANGED in this package | No route change is required: the mirror is invoked inside `botMother.ts` (both `birthAgentDryRun` and `birthAgentLive`), the birth handler signature and fail-closed order are unchanged, and the existing 1-64 route label check is superseded at the mirror boundary by the identical 3-64 register validation with a named `rejected(invalid_username)` outcome. Tightening the route to 3-64 is a possible future one-line change but would ripple into the existing birth-mount suite beyond the two pinned assertions; it is explicitly deferred. |

Explicitly NOT touched: `src/lib/vault/*` (the mirror uses the in-scope birth keypair; `storeNsec`/`createOnly` already landed in WP-BUILD-04 and need no change), `package.json` / `package-lock.json` (no new dependency), `src/lib/strfry.ts`, `src/lib/registrar.ts`, `src/index.ts`, `docs/*`, `deploy/*`. No write to the satnam-v0.2 tree and no write to the parent build plan (the convergence appendix named in the parent plan's WP-BUILD-05 allow-list is superseded by this dedicated plan artifact per the current task's instruction; the parent plan file is not edited).

## 7. Convergence implementation (verbatim design)

### 7.1 New types (botMother.ts)

```ts
export type MirrorStatus =
  | "registered" | "duplicate" | "deferred" | "rejected"
  | "dry_registered" | "dry_duplicate" | "dry_deferred" | "dry_rejected";

export type BirthMirrorReceipt = {
  status: MirrorStatus;       // dry mode carries the dry_ prefix; live mode carries the actual outcome
  action: "register";         // the preserved action the mirror calls
  username: string;           // the validated username sent to the directory
  domain: string;             // the categorized domain actually used: "agent.<root>"
  nip05: string;              // `${username}@${domain}` — the directory NIP-05 the register produced
  via: string;                // "preserved register-identity action (NIP-98)"
  reason?: string;            // named reason for deferred/rejected (never a secret, never a body)
};

export type MirrorTransportResponse =
  | { kind: "registered"; nip05: string }
  | { kind: "duplicate"; reason: string }
  | { kind: "deferred"; reason: string }
  | { kind: "rejected"; reason: "invalid_username" | "domain_not_whitelisted" | "rate_limited" | "replay_detected" | "validation_failed" | string };

export type RegisterCall = {
  url: string;                // the exact endpoint URL (u tag target)
  authHeader: string;         // "Nostr <base64>" — NIP-98 token
  bodyString: string;         // the exact JSON body bytes sent and hashed
};

export type MirrorTransport = (call: RegisterCall) => Promise<MirrorTransportResponse>;
```

The stub receipt (`birthMirrorReceipt`, lines 248-257, status `deferred-to-wp-build05`, hardcoded `domain: "shockwallet.app"`) is REPLACED by the actual-outcome receipt. Deletion disposition for this replacement is stated in Section 13.

### 7.2 Mirror-side validator (identical to the preserved function; replicated rules, no copied code)

`validateMirrorUsername(username: string): string | null` — replicates the preserved `validateUsername` rules exactly:

- required; length >= 3 and <= 64;
- `USERNAME_REGEX` equivalent: `/^[a-z0-9][a-z0-9_-]{1,62}[a-z0-9]$|^[a-z0-9]{1,64}$/` (lowercase alphanumeric, hyphens or underscores only, first and last characters alphanumeric, or pure alphanumeric up to 64);
- reserved names: `admin, root, satnam, support, help, system, nostr, bitcoin, api, www`.
- Failure returns the reason string; the mirror maps it to `rejected(invalid_username)` with ZERO transport calls.

`validateMirrorDomain(domain: string): string | null` — replicates the preserved categorized-domain scoping exactly:

- split on `.`; must have >= 3 parts; `subdomain_prefix` must be a member of `{ my, our, agent }`; `root_domain` (last two parts) must be a member of the configured `SATNAMD_REGISTER_IDENTITY_ROOT_DOMAINS` whitelist;
- the mirror's constructed domain is ALWAYS `agent.<root>` (the birth/agent lane); the validator still accepts the full `{my,our,agent}` set for parity, and the constructed value must itself pass the validator;
- failure maps to `rejected(domain_not_whitelisted)` with ZERO transport calls.

### 7.3 Mirror per-pubkey rate limit (identical constant)

`mirrorAgentRateLimiter = createRateLimiter(10, 3_600_000)` (10/hr, same constant as the preserved function's `RATE_LIMIT_MAX_PER_PUBKEY`), keyed on the REGISTERING pubkey (the birthed agent pubkey). The preserved function remains the authoritative enforcement (Supabase `rate_limits`, fail-closed on DB error); this local budget is the fail-fast guard and gives dry mode identical 429 semantics without a server. The 11th mirror register for the same pubkey within the hour → `rejected(rate_limited)` with ZERO transport calls. Layered limits documented: the birth route's per-mother 10/hr (WP-BUILD-04) is separate from this per-agent 10/hr mirror budget, separate from the preserved function's per-IP 20/min.

### 7.4 Mirror replay behavior (fail-closed)

Every mirror call builds a FRESH NIP-98 event (fresh `created_at`, unique `content` nonce via `randomUUID()`, hence a unique `eventId`). The mirror NEVER reuses an eventId. If a transport response is `401 replay_detected` (or any response whose body carries `replay_detected`), the mirror maps it to `rejected(replay_detected)` and NEVER retries (fail-closed, no blind resubmit — same posture as the Claim/Foundry replay UX rule). The preserved function's replay store outage (503) maps to `deferred` (Section 7.6).

### 7.5 Call-shape builder (the SAME NIP-98-signed call shape as the preserved function)

`buildRegisterCall(input): RegisterCall` constructs:

- `url` = `config.registerIdentityUrl` (scheme + host + path, NO query string). This exact string is the `u` tag value; the preserved function compares `u[1]` to `https://${host}/.netlify/functions/register-identity` as reconstructed from the request Host header — parity requires the configured URL and the deployed function's reconstruction to agree (Requires Verification at deploy: C9, WP-BUILD-07).
- `bodyString` = `JSON.stringify({ action: "register", username: <validated label>, domain: "agent.<root>" })` — no `motherNip98`, no token, no tier, no lud16 in this package (lud16 mirroring is deferred with live enroll; the register action accepts its absence).
- `authHeader` = `Nostr <base64>` where the base64 is the JSON of a kind 27235 event built with `finalizeEvent` (nostr-tools/pure) signed with the BIRTHED AGENT key (`agentSecretKey`), tags:
  - `["u", url]`
  - `["method", "POST"]`
  - `["payload", sha256Hex(bodyString)]` — SHA-256 of the EXACT body bytes (lowercase hex), matching the preserved A-3 required-payload posture; the body is token-free so the hash is client-computable (the same fixed-point-free contract WP-BUILD-04 adopted).
  - `content: randomUUID()` for a unique eventId.
  - NO `delegation` tag on the mirror call (direct agent-key signature; NIP-26 delegation on the mirror path is deferred with FROSTR + live enroll — the preserved verifier supports it, satnamd does not exercise it in this package).
- HTTP headers: `Authorization: <authHeader>`, `Content-Type: application/json`.

The resulting call is byte-shape-identical in semantics to the manual AuthPage register caller (same action, same username/domain fields, same header token transport, same payload binding) — the parity property the split-brain tests assert.

### 7.6 Response mapping

| Preserved function response | Mirror outcome |
|---|---|
| 201 `{ success: true, nip05 }` | `registered`, receipt `nip05` from the response (fallback `${username}@${domain}`) |
| 409 (any body: `Username already registered` / `Pubkey already registered as ...` / `Username temporarily reserved` / race `23505`) | `duplicate` (reason from body; never overwrites) |
| 400 (validation error body) | `rejected(validation_failed)` |
| 403 (`Domain not whitelisted`) | `rejected(domain_not_whitelisted)` |
| 401 with `replay_detected` | `rejected(replay_detected)` — no retry |
| any other 401 (preserved verifier rejections: `url_mismatch`, `expired`, `payload_mismatch`, `invalid_signature`, `delegation_invalid`, `missing_header`) | `rejected(<named reason>)` — zero retries, never absorbed into `deferred` (caller-construction or C9 URL-parity failure must fail loudly, not read as a server outage) |
| 429 (rate limit) | `rejected(rate_limited)` |
| 503 (replay store unavailable — the preserved function's fail-closed outage) | `deferred` (reason from body or `replay_store_unavailable`) |
| network error, timeout (5s bounded, `AbortSignal.timeout(5000)`), any 5xx | `deferred` (reason named, e.g. `network_unreachable`, `timeout`) — single attempt, no retry storm |
| `config.registerIdentityUrl` empty | `deferred`, reason `register_identity_endpoint_not_configured` — fail-closed, no send |

### 7.7 Dry seam (dry mode writes nothing anywhere)

`dryRegisterTransport(call, dryDirectory): Promise<MirrorTransportResponse>` simulates the preserved function's semantics with ZERO network, ZERO vault writes, ZERO file writes, ZERO disk effects:

- `dryDirectory` is a module-level in-memory `Map<string, string>` keyed `${username}@${domain}` → pubkey (plus a per-pubkey single-identity check), process-lifetime, cleared by `_clearDryMirrorDirectoryForTests()`, NEVER written to disk, NEVER consulted by any live path.
- Availability: if the key is absent and the pubkey owns no other row → `registered` (201-equivalent) and the dry directory records the row in memory; if the key is present → `duplicate` (409-equivalent, no overwrite — the recorded pubkey is untouched).
- The dry seam never runs the HTTP transport; it is injected in dry mode BEFORE the transport, so even a configured endpoint is never contacted in dry mode.

### 7.8 Wire points

`birthAgentDryRun(label)` (after keypair generation and dry strings): call `mirrorAgentIdentity({ label, agentSecretKey: sk, domain: `agent.${config.registerIdentityRootDomain}`, dry: true })` and place the returned receipt in `BirthResult.mirror`. Dry statuses carry the `dry_` prefix (`dry_registered` / `dry_duplicate` / `dry_deferred` / `dry_rejected`). `BirthResult.nip05` stays `${label}@shockwallet.app` (the wallet-enrollment seam, unchanged — see Section 8 note).

`birthAgentLive(label, vault)` (after `storeNsec`): call `mirrorAgentIdentity({ label, agentSecretKey: sk, domain: `agent.${config.registerIdentityRootDomain}`, dry: false })` and place the returned receipt in `BirthResult.mirror`. Live statuses are the actual outcomes (`registered` / `duplicate` / `deferred` / `rejected`). `birthAgentLive` remains unit-tested only and HTTP-unreachable (unchanged C3 property).

`mirrorAgentIdentity(input): Promise<BirthMirrorReceipt>`:

1. Validate username (3-64, regex, reserved) → `rejected(invalid_username)`, zero transport calls.
2. Validate domain (`agent.<root>` in whitelist, parity set) → `rejected(domain_not_whitelisted)`, zero transport calls.
3. Per-pubkey rate-limit check (10/hr keyed on the agent pubkey) → `rejected(rate_limited)`, zero transport calls.
4. Build the call (`buildRegisterCall`).
5. If `dry: true` → `dryRegisterTransport`; else → default `httpRegisterTransport` unless a test injected a fake.
6. Map the response per Section 7.6 and return the receipt (status prefix `dry_` in dry mode).

### 7.9 Log lines (value-free whitelist, matching existing conventions)

- `[birth] mirror ok label=<8-char prefix> outcome=<status> domain=agent.<root>` (registered/duplicate)
- `[birth] mirror rejected label=<8-char prefix> reason=<named reason>`
- `[birth] mirror deferred label=<8-char prefix> reason=<named reason>`
- Never log the token, the body, the eventId in full (prefix only), the nsec, or the configured URL's query (there is none).

## 8. Which preserved action(s) the mirror uses; what lands here vs deferred

The mirror uses exactly ONE preserved action in this package: **`register`** (the NIP-05 identity row; preserved function lines 619-946). It executes after a successful dry or live birth and registers the birthed agent identity `{label}@agent.<root>` into the directory via the preserved ownership chain.

**`group_create` and `agent_deploy` are NOT invoked in this package and are DEFERRED.** Rationale, recorded per instruction: per the roster and PRD, birth mirrors the agent identity row; helpers deploy via `agent_deploy` semantics (preserved lines 477-617, with guardian/steward membership checks and least-privilege delegation constraints). But `agent_deploy` requires a group context, charter, member roles, spend-policy guardrails, and delegation expiry — none of which the WP-BUILD-04 `BirthRequest` (`{ label, tier? }`) carries, and none of which this package's request shape may invent (that would be scope growth → escalate). Helper deployment and group creation therefore land in the Foundry/Claim build (satnam-v0.2 client work, `wp-claim-foundry-design.md` sequence) plus the live enroll authorization, where the request shape carries charter/members/roles/spend policy and the client posts `group_create` then one `agent_deploy` per helper through the same NIP-98 helper. THIS package lands: the `register`-action mirror, the actual-outcome receipt, and the split-brain prevention tests. Nothing else.

Note on the two NIP-05-adjacent surfaces (recorded to prevent confusion): `BirthResult.nip05` remains `{label}@shockwallet.app` — the CLINK wallet-enrollment seam, unchanged in this package. The mirror receipt's `domain`/`nip05` document the DIRECTORY outcome `{label}@agent.<root>` — the row actually registered through the preserved action (the preserved whitelist does not include `shockwallet.app`, so a directory row on `shockwallet.app` is impossible through the preserved action; the agent lane is `agent.*`). The Claim/Foundry confirmation screen will surface the directory NIP-05 once wired; this split is recorded here so no implementer conflates the two.

## 9. Config additions (verbatim)

In `src/lib/config.ts`:

```ts
// WP-BUILD-05 — register-identity convergence mirror (HTTP transport).
// Empty URL = deferred (fail-closed): no live mirror send without a configured endpoint.
// When set: https-only, no query string, no fragment — any violation is fatal at boot (F-SEC-03).
registerIdentityUrl: requireValidRegisterIdentityUrl(process.env.SATNAMD_REGISTER_IDENTITY_URL ?? ""),
// Config-not-code parity with the preserved function's NIP05_ROOT_DOMAINS default.
registerIdentityRootDomains: parseRootDomainList(
  process.env.SATNAMD_REGISTER_IDENTITY_ROOT_DOMAINS ?? "satnam.pub,openagents.com,sovereignhybridcompute.com"
),
// The root used to build the mirror domain "agent.<root>"; must be a whitelist member (fatal otherwise).
registerIdentityRootDomain: requireWhitelistedRootDomain(process.env.SATNAMD_REGISTER_IDENTITY_ROOT_DOMAIN ?? "satnam.pub"),
```

with `parseRootDomainList` (comma-split, trim, lowercase, reject empty entries and entries containing `/`, `:`, `*`, whitespace), `requireWhitelistedRootDomain` (lowercase, must be a member of the parsed whitelist, else `fatal("SATNAMD_REGISTER_IDENTITY_ROOT_DOMAIN is not in SATNAMD_REGISTER_IDENTITY_ROOT_DOMAINS")` — fail-closed boot, F-SEC-03 posture), and `requireValidRegisterIdentityUrl` (trim; empty → `""` unchanged, still deferred fail-closed; non-empty → scheme must be exactly `https:`, and the value must contain no `?` (query) and no `#` (fragment), else `fatal("SATNAMD_REGISTER_IDENTITY_URL must be https with no query or fragment")` — fail-closed boot per plan-level Security verdict condition 1). No secret values are introduced; the endpoint URL is a non-secret HTTPS URL.

## 10. Split-brain prevention tests (new file `tests/wp06-birth-convergence.test.ts`)

Conventions: reuse the birth-mount suite's infrastructure (temp vault roots, synthetic secrets only, `buildToken`-style helpers, PORT-free unit-level where possible; the daemon HTTP spawn on a free port distinct from 18778/18779 — e.g. 18780 — only for the dry-writes-nothing-with-mirror test). Every test uses its own mother key and clears mirror state (`_clearDryMirrorDirectoryForTests`, `_clearMirrorRateLimitsForTests`, `_clearBirthReplayForTests`) in `beforeEach`.

1. **mirror-success (call-shape capture).** Unit: `mirrorAgentIdentity` with `dry: false` and a fake transport that captures the `RegisterCall`. Assert: `authHeader` decodes to a kind 27235 event; `u[1]` equals the configured endpoint URL exactly; `method` tag POST; `payload[1]` equals SHA-256 of the exact `bodyString`; the signing pubkey equals the birthed agent pubkey; `bodyString` parses to `{ action: "register", username: <label>, domain: "agent.satnam.pub" }`. Fake returns 201 → receipt `registered`, `nip05 = label@agent.satnam.pub`. Assert exactly ONE transport call.
2. **duplicate-outcome (no overwrite).** Unit with a shared in-memory directory model in the fake transport: first register → 201 (`registered`); second register of the SAME `username@domain` (fresh key) → fake returns 409 `Username already registered` → receipt `duplicate`, and the model still holds ONE row with the FIRST pubkey (no overwrite). Assert directory resolution of `username@domain` is identical before and after the second attempt.
3. **parity (birthed vs manual resolve identically).** Unit: simulate the manual AuthPage register call (same call shape: `action: register`, `username`, `domain`, NIP-98 header token) against the SAME fake preserved-function model as the birthed mirror. Assert both paths produce the same directory row (same `nip05`, same owner pubkey, one row) and that a second attempt from EITHER path returns the duplicate outcome without overwriting.
4. **dry-writes-nothing-still-proven-with-mirror.** Daemon HTTP spawn (flag `SATNAMD_ENABLE_BIRTH=true`, temp vault root): several authenticated dry births through the full route including the mirror → all `200`, receipts `dry_registered`; vault-root scan shows zero `.nsec`, zero `nfc/cards`, zero `vault/agent` files; the dry seam recorded zero transport calls (assert via injected dry transport call counter or the documented dry-seam-only property); no HTTP egress (assert the daemon made no outbound fetch — the dry seam is structurally incapable of it).
5. **mirror rate-limit (11th within the hour).** Unit: same agent key, 10 mirror registers → `registered`; 11th → `rejected(rate_limited)` with ZERO additional transport calls (fake transport call count stays 10).
6. **mirror replay (same event, no retry).** Unit: fake transport returns 401 `replay_detected` on a reused eventId → receipt `rejected(replay_detected)`; assert exactly ONE transport attempt (no blind retry) and no second send.
7. **domain-scoping rejection.** Unit: `domain: "agent.evil.com"` (root not whitelisted) → `rejected(domain_not_whitelisted)`, zero transport calls; `domain: "our.satnam.pub"` constructed by a caller → validator parity accepts the set but the birth mirror only constructs `agent.*`; a non-`my/our/agent` subdomain → `rejected(domain_not_whitelisted)`, zero transport calls.
8. **username-validation parity.** Unit: labels that pass the birth sanitize but fail the preserved rules — `"ab"` (<3), `"_under"` (leading underscore fails the preserved regex), `"admin"` (reserved) → receipt `rejected(invalid_username)`, zero transport calls.
9. **no-direct-write grep evidence.** Grep over `src/lib/botMother.ts`, `src/lib/config.ts`, `src/index.ts` for `@supabase/supabase-js`, `.from(`, `insert(`, `nip05_identifiers`, `lightning_addresses` → zero matches (allowing documented `Buffer.from(` hits only). This is both a test helper and an exit-gate command (Section 11).

Also required: the amended `tests/wp06-birth-mount.test.ts` stays 30/30 green (regression), including its own `writes NOTHING` unit test (line 336-342) which now runs with the mirror wired in and must still pass unchanged — proving the mirror's dry mode adds no writes.

## 11. Per-step work breakdown and acceptance criteria (exact commands)

Owner: Implementation Agent executes the one change-group; Test & QA Agent verifies gates; Security Agent reviews before release routing; Repository Steward confirms preserved-action inventory (already confirmed by this planning session's read-only inspection). One change-group per dispatch with checkpoint file under the owning task planning folder (`checkpoint-wp-build05-impl-2026-09-28.md`, session id `wp-build05-impl-2026-09-28`) created BEFORE the first command, `childPids []`, updated after every step.

| Step | Task | Acceptance criterion (verifiable and falsifiable) |
|---|---|---|
| 1 | `src/lib/config.ts`: add the three keys + boot validation (Section 9) | `./node_modules/.bin/tsc.cmd --noEmit` exits 0 with empty output. Boot with `SATNAMD_REGISTER_IDENTITY_ROOT_DOMAIN=evil.com` exits non-zero (fail-closed) — proven by boot test capture. Boot with `SATNAMD_REGISTER_IDENTITY_URL=http://evil.example/` exits non-zero (fail-closed, https-only); boot with `SATNAMD_REGISTER_IDENTITY_URL=https://evil.example/path?x=1` and `https://evil.example/path#frag` exit non-zero (fail-closed, no query/fragment); boot with `SATNAMD_REGISTER_IDENTITY_URL=https://host/.netlify/functions/register-identity` passes — all proven by boot test capture (plan-level Security verdict condition 1). Boot with defaults + the WP-BUILD-04 test env passes. No `.env` read. |
| 2 | `src/lib/botMother.ts`: mirror module (types, validator, rate limiter, call-shape builder, dry seam, HTTP transport, `mirrorAgentIdentity`); replace stub receipt; wire into `birthAgentDryRun` and `birthAgentLive` (Sections 7-8) | `./node_modules/.bin/tsc.cmd --noEmit` exits 0. `rg -n "deferred-to-wp-build05" src/` → zero matches (stub gone from live source). Zero `@supabase/supabase-js` in the diff. No new import beyond `finalizeEvent` from `nostr-tools/pure` and `randomUUID` from `node:crypto`. |
| 3 | New file `tests/wp06-birth-convergence.test.ts` (Section 10) | `npx vitest run tests/wp06-birth-convergence.test.ts` → all tests pass, exit 0. |
| 4 | Amend `tests/wp06-birth-mount.test.ts` lines 321-328 and 545 (Section 6) | `npx vitest run tests/wp06-birth-mount.test.ts` → 30/30 pass, exit 0. |
| 5 | Gates + evidence | All of: `./node_modules/.bin/tsc.cmd --noEmit` exit 0; `npx vitest run` → full suite green (11 files; baseline 186 passed / 1 pre-existing win32 mode-bit skip in `wp06-vault-custody.test.ts` + new convergence tests; 0 new skips); targeted mirror-success and duplicate-outcome and dry-writes-nothing tests pass by name filter; no-direct-write grep evidence (Section 10 item 9) attached; secret-pattern scan of the diff (`nsec1[0-9a-z]{50,}|BEGIN [A-Z ]*PRIVATE KEY|sk-[a-zA-Z0-9]{20,}|xprv[0-9a-z]{20,}|password\s*=|api_key\s*=|secret\s*=\s*[A-Za-z0-9_\-]{16,}`) → no matches; ports free after the suite (no orphaned daemons; childPids recorded and reaped). |
| 6 | Report + gate message | Implementation report quotes the checkpoint's `last completed step` line; states the boundary commit SHA if the gate passed (Work-Package Commit Rule: local commit at a passed gate referencing `WP-BUILD-05 [28-plan-n424-mfa-lnbits-removal]`; pushes remain founder-gated) or states no commit was made if the gate did not pass. |

Exact gate commands (verbatim for the executor):

- `./node_modules/.bin/tsc.cmd --noEmit` (or `npm run type-check`) — exit 0, empty output.
- `npx vitest run tests/wp06-birth-convergence.test.ts` — all pass, exit 0.
- `npx vitest run tests/wp06-birth-mount.test.ts` — 30/30, exit 0.
- `npx vitest run` — full suite green, exit 0.
- Mirror-success targeted: `npx vitest run tests/wp06-birth-convergence.test.ts -t "mirror-success"` — 1 passed.
- Duplicate-outcome targeted: `npx vitest run tests/wp06-birth-convergence.test.ts -t "duplicate-outcome"` — 1 passed.
- Dry-writes-nothing targeted: `npx vitest run tests/wp06-birth-convergence.test.ts -t "dry-writes-nothing"` — 1 passed.
- Rate-limit targeted: `npx vitest run tests/wp06-birth-convergence.test.ts -t "rate-limit"` — 1 passed.
- Replay targeted: `npx vitest run tests/wp06-birth-convergence.test.ts -t "replay"` — 1 passed.
- Domain-scoping targeted: `npx vitest run tests/wp06-birth-convergence.test.ts -t "domain-scoping"` — 1 passed.
- No-direct-write grep: `rg -n "@supabase/supabase-js|\.from\(|insert\(|nip05_identifiers|lightning_addresses" src/lib/botMother.ts src/lib/config.ts src/index.ts` — exit 1 (zero matches; documented `Buffer.from(` hits excluded by the pattern or enumerated and verified as byte helpers).
- Stub-gone grep: `rg -n "deferred-to-wp-build05" src/` — exit 1 (zero matches).
- Secret-scan grep over the change-group diff — exit 1 (zero matches).

Every criterion is verifiable and falsifiable; no criterion depends on model memory or CI claims alone — raw command output paths are attached.

## 12. Test plan summary

tsc gate; full vitest gate; the nine convergence tests (mirror-success call-shape capture, duplicate-outcome no-overwrite, parity birthed-vs-manual, dry-writes-nothing-with-mirror, mirror rate-limit, mirror replay no-retry, domain-scoping rejection, username-validation parity, no-direct-write grep); regression of the amended birth-mount suite (30/30); dry mode proven write-free including the mirror; live mirror transport exercised ONLY with injected fakes. Threshold and revoke across birthed shares stay design-level (FROSTR deferred). Hardware tap stays deferred.

## 13. Deletion disposition

The plan REMOVES the stub mirror receipt: `BirthMirrorReceipt.status = "deferred-to-wp-build05"` and the `birthMirrorReceipt` builder (botMother.ts lines 248-257) are replaced by the actual-outcome receipt and `mirrorAgentIdentity`. Disposition stated: **replaced-in-place (superseded by new code)** — the old status string ceases to exist in live source (proven by the stub-gone grep), nothing is deleted from the repository beyond that supersession, no route or surface is hidden, and the WP-BUILD-04 `.bak-wp-build04-2026-09-28` snapshot preserves the prior botMother.ts. Everything else: N/A — nothing else is deleted, removed, hidden, or quarantined. The two amended test assertions replace pinned stub values with the new contract; that is amendment, not deletion.

## 14. Preserve artifacts

Baseline commit for this package: `f196bb89f4d0c61c702a913ea4c3bc9eea1808dc` (WP-BUILD-04 boundary, verified as HEAD by this session). Earlier boundary SHAs in the satnamd chain, preserved: `d7101a5c1e38fbe2cf60a7a55a3f576e00f7b3c9` (WP-BUILD-03 issuer mounts), `563a89616a86804c6d197efe4fa312f608fb2ed7` (WP-BUILD-02 vault), `171043a` (WP-BUILD-01 CMAC), `c7c82f6` (fail-closed boot F-SEC-03), `5ff48e3` (F-SEC-01), `b977e4c` (F-SEC-02), `6fcc14f` (initial adopt snapshot). Untracked `.bak-*` snapshots remain per Standard D. No new preserve artifact is created by this plan (no edits yet); before ANY future implementation edit, the executor creates `.bak-wp-build05-2026-09-28` snapshots of the files it edits per Standard D.

## 15. Migration, rollback, observability, deployment

- Migration: NONE. Any future schema or table change requires an ADR plus separate authorization; the mirror writes nothing itself and never touches a table directly.
- Rollback: revert `botMother.ts` and `config.ts` to `f196bb8` state (`git checkout f196bb8 -- <paths>` or the `.bak-wp-build05-2026-09-28` snapshots); delete `tests/wp06-birth-convergence.test.ts`; restore the two amended assertions in `tests/wp06-birth-mount.test.ts` from `git show f196bb8:tests/wp06-birth-mount.test.ts`; re-run tsc + full vitest to the WP-BUILD-04 baseline (186 passed / 1 skip). No production state to restore because no deploy occurs.
- Observability: value-free redacted logs only (Section 7.9); never log the NIP-98 token, the mirror body, the nsec, or full eventIds; the birth log whitelist test (WP-BUILD-04 criterion 20) must stay green with the new mirror log lines.
- Health-check: unchanged — unauthenticated `/health` plus bearer-gated inspect routes; no new route is added (Section 6).
- Deployment requirement: NO deployment, merge to production branches, migration, flag flip, or production configuration change is authorized by this plan. Live mirror execution against a configured endpoint is deploy-gated: it requires a valid Founder Deployment Authorization matching exact artifact, environment, scope, and window, plus Security Agent re-review, plus the C9 trust-proxy URL-reconstruction parity verification at WP-BUILD-07, plus the standing F-SEC-04 ceremony decision. `SATNAMD_ENABLE_BIRTH` stays OFF on every boot until the founder flips it (unchanged).

## 16. Security-review triggers

This package triggers Security Agent review before release routing: directory integrity (the mirror sends directory writes through a network endpoint when live — deploy-gated, but the wiring is security-relevant); the new configured network destination (`SATNAMD_REGISTER_IDENTITY_URL` — configured, never contacted in this package); replay and rate-limit parity on the mirror path; the direct agent-key NIP-98 signing of directory mutations; the removal of the stub receipt (no security-relevant surface — the stub was informational); and the no-new-dependency proof (global `fetch` is Node built-in; `finalizeEvent` is already installed). Any open Critical finding blocks release routing; any open High finding requires written founder risk acceptance; no risk is accepted in this plan. The standing F-SEC-04 High remains founder-gated and untouched.

## 17. Data, tenant, privacy, and integration impact

The mirror transmits (when live, deploy-gated) the sanitized label, the categorized domain `agent.<root>`, and the birthed agent pubkey to the preserved function; no nsec, no secrets, no PII, no payment data, no production exports. The NIP-98 auth event carries the agent pubkey (pseudonymous). No customer data is handled. Dry mode transmits nothing. The PWA/Foundry integration surface is unchanged by this package; the confirmation screen will read the directory NIP-05 from the receipt's `domain`/`nip05` once the Claim/Foundry build lands. Provider and relay allow-lists stay fail-closed empty (unchanged).

## 18. Loop-vs-escalate call (recorded)

- LOOP (bounded fixes within the allow-list): mirror validator constant mismatches against the preserved rules; response-mapping table gaps; test assertion adjustments confined to the two named spots in `wp06-birth-mount.test.ts` and the new convergence file; log-line whitelist violations.
- ESCALATE (stop, return to the Engineering Lead / `Awaiting Founder Decision`): any architecture change (new table or schema — ADR required); scope growth (moving `group_create`/`agent_deploy` mirror invocation into this package, extending `BirthRequest` shape, changing `BirthResult.nip05` semantics); any new dependency (a Supabase client, an HTTP-client package, any package.json/lockfile change — explicit decision point per Section 5.3); the `wp06-birth-mount.test.ts` amendment growing beyond the two named spots; any residual High finding; any attempt to contact a live endpoint or Supabase surface in this package (immediate stop — deploy-gated).

## 19. Work states and routing

Entry state: `Ready for Design` (this plan). After founder decision items (Section 20) and Security review of this plan: `Ready for Implementation` → Implementation Agent → `Ready for Review` → Test & QA Agent → `Security Review` → Security Agent → `Ready for Release` (package gate) with carried conditions. The Engineering Lead never moves work into `Deploying`. Scope change, security finding, or plan-invalidating discovery returns the work to `Awaiting Founder Decision` with a stated reason.

## 20. Founder decision items (self-contained, plain English)

1. **Transport decision.** The mirror will call the preserved register-identity function over HTTPS with the same NIP-98-signed call shape the manual path uses (recommended), instead of re-implementing the directory writes inside satnamd (rejected: would need a Supabase dependency and would create a second, driftable code path). Approving this means satnamd gains three environment settings: the register-identity endpoint URL (empty by default = mirror stays deferred until deploy), the categorized root domain (default `satnam.pub`), and the root whitelist (default the preserved function's three roots). Nothing is contacted until you authorize deploy.
2. **Test-file amendment.** The existing birth test suite has two assertions (in `tests/wp06-birth-mount.test.ts`) that pin the old "deferred to WP-BUILD-05" receipt text. Replacing the stub receipt — which is this package's job — forces those two assertions to be updated to the new real-outcome shape. This is a justified addition to the file allow-list; without it the "full test suite green" gate cannot pass. Recommend approve.
3. **Mirror domain.** The directory mirror registers birthed agents as `label@agent.<root>` (the agent lane of the my/our/agent whitelist), because the preserved directory whitelist does not include `shockwallet.app` and the agent lane is `agent.*`. The birth result's wallet-enrollment address (`label@shockwallet.app`) is unchanged. Recommend approve.
4. **Config additions.** The three environment settings in item 1 are configuration-not-code parity with the preserved function, validated fail-closed at boot. Recommend approve.

Each item: options considered and the recommendation are inline above; the security/risk implication is that none of the four touches a live surface, adds a dependency, or changes the fail-closed posture; cost/token implication is negligible (planning already consumed; implementation is one bounded change-group); if deferred, the mirror stays a stub and the split-brain risk from blocker 6 remains open.

## 21. Quality gate checklist (Engineering Lead, before `Ready for Implementation`)

- [ ] Objective restated accurately and bounded (Section 1).
- [ ] Request classified correctly; gates match (Section 2).
- [ ] Scope included/excluded explicit (Section 4).
- [ ] Transport decision stated explicitly with trade-offs (Section 5).
- [ ] Every acceptance criterion verifiable and falsifiable with exact commands (Section 11).
- [ ] Security triggers evaluated; Security review routed (Section 16).
- [ ] Work breakdown names owner per task (Section 11).
- [ ] Dependencies and sequencing explicit (WP-BUILD-04 → this package → WP-BUILD-06/07; strictly ordered, no parallel same-file work).
- [ ] Migration, rollback, observability identified (Section 15).
- [ ] Deployment/authorization requirement stated (Sections 5.5, 15).
- [ ] Assumptions and conflicts flagged; `[REQUIRES VERIFICATION]` items listed (Section 22).
- [ ] ADR proposed if warranted — not warranted: no architecture/API/trust-boundary change; the mirror is a caller of an existing action. Any future schema change requires one.
- [ ] Founder decision items presented with a recommendation (Section 20).
- [ ] No secrets, PII, or production data included (Sections 7.9, 17).

## 22. Assumptions, conflicts, and Requires Verification

Assumptions:

- The preserved function at the configured endpoint behaves as read at `ad39d7a` (same validation, rate limit, replay, domain scoping, response codes). This is the parity standard.
- The WP-BUILD-04 gate outputs (186 passed / 1 skip, tsc 0) are the baseline extended, not re-proved here.
- `nostr-tools` 2.25.2 installed surface (verified at runtime in WP-BUILD-04) remains available; no new dependency.
- The founder's current-task instruction (narrowed allow-list, plan-only) supersedes the parent build plan's WP-BUILD-05 allow-list where they conflict; the parent plan's convergence-appendix write is superseded by this dedicated artifact.

Conflicts (recorded, not silently reconciled):

- Parent build plan WP-BUILD-05 allow-list includes `src/lib/vault.ts` and a convergence appendix in `wp-satnamd-build-plan.md`; the current task narrows the allow-list and directs this dedicated plan file. Resolution: the current task's explicit instruction wins; vault.ts needs no change (Section 6).
- Existing `wp06-birth-mount.test.ts` pins the stub receipt this package must replace; resolved by the justified two-spot amendment (Section 6, decision item 2).
- The Hermes dry-flow's mirror domain `shockwallet.app` is not in the preserved whitelist; resolved by the `agent.<root>` directory lane with the seam split recorded (Section 8).

Requires Verification (each carries until run under authorization with evidence attached):

- `[REQUIRES VERIFICATION]` The deployed register-identity function's `NIP05_ROOT_DOMAINS` must equal `SATNAMD_REGISTER_IDENTITY_ROOT_DOMAINS` before any live mirror traffic (deploy-gated).
- `[REQUIRES VERIFICATION]` C9 trust-proxy URL reconstruction parity: the configured `SATNAMD_REGISTER_IDENTITY_URL` must equal the `u`-tag URL the deployed function reconstructs (`https://${host}/.netlify/functions/register-identity`) — verified at WP-BUILD-07.
- `[REQUIRES VERIFICATION]` Gate re-runs (tsc, vitest full + targeted, greps, secret scan) under the implementation dispatch with output paths attached.
- `[REQUIRES VERIFICATION]` Live-path mirror behavior (real register against live Supabase-backed function) — deploy-gated, never run in this package.
- `[REQUIRES VERIFICATION]` Cross-process mirror rate-limit/replay semantics remain single-instance in-memory (documented bound, same as WP-BUILD-03/04).

## 23. Commit evidence, mutation report, deletion and preserve disposition, modality

Commit evidence: no commit (plan only). No git add, commit, push, install, or live contact ran in this session. Mutation report: no file in `C:\Users\ov1kn\satnamd` or `C:\Users\ov1kn\Documents\satnam-v0.2` was edited, added, or deleted; the sole writes are this plan artifact, its checkpoint file, and two read-only git-show captures in `C:\Users\ov1kn\AppData\Local\Temp\opencode\` (`wp5-register-identity.ts`, `wp5-nip98-verify.ts` — evidence copies, never executed). Deletion disposition: Section 13 — the stub receipt is replaced-in-place, nothing else is removed, hidden, or quarantined; the two amended test assertions are amendments. Preserve artifacts: Section 14 — baseline `f196bb89f4d0c61c702a913ea4c3bc9eea1808dc` plus the named earlier boundary SHAs. Modality: text-only Tier 0; no image, screenshot, chart, diagram, or video source was used; no vision model was invoked.

## 24. Findability footer

File existence: this artifact exists at `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-build05-plan.md` (confirmed by successful write; `Test-Path` was False before the write, so this is the only artifact at this path). Checkpoint exists at `...\checkpoint-wp-build05-plan-2026-09-28.md` (written FIRST, before any command; session id `wp-build05-plan-2026-09-28`, plan id `28-plan-n424-mfa-lnbits-removal`, childPids []). Grep round-trip: search for marker `WP-BUILD-05-CONVERGENCE-PLAN-2026-09-28` in the plan folder returns a match in this file (marker line plus this footer line — one grep round-trip completed and recorded here). A pre-write grep for `register-identity` in the plan folder returned 23 files, confirming cross-file findability of the underlying evidence set.

AMENDMENT-BUILD05-CONDITIONS — 2026-09-28 — reason: fold plan-level Security verdict conditions 1-2 into the plan before implementation; evidence: `wp-build05-sec-plan-verdict.md` (APPROVED-WITH-CONDITIONS, conditions 1-2); amended-by: Engineering-Lead; session: `wp-build05-amend-2026-09-28`; plan amendment only — no code edits, no commit, no push, no live contact; `C:\Users\ov1kn\satnamd\.env` never opened.
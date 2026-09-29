---
type: plan
date: 2026-09-28
project: n424-mfa-lnbits-removal
status: ready-for-implementation-dispatch
tags: [satnamd, wp-build-04, birth, bot-mother, nip98, rate-limit, replay, vault, dry-run]
---

# WP-BUILD-04 — Birth mount wiring behind flags: NIP-98 verification, per-mother rate limit, replay dedupe, Vault custody, dry-vs-live gating, convergence through preserved register-identity actions only

Marker: WP-BUILD-04-PLAN-2026-09-28.

Session id: `wp-build04-plan-2026-09-28`. Plan id: `28-plan-n424-mfa-lnbits-removal`. Work tree: `C:\Users\ov1kn\satnamd`. Modality: text-only Tier 0 (no image, screenshot, chart, diagram, or video source; no vision model invoked). Plan only — no code edits, no commit, no push, no install, no live contact. `C:\Users\ov1kn\satnamd\.env` was NEVER opened. Founder-directed package start (proceed confirmed). Fresh dispatch verified: no prior checkpoint, no prior plan file, satnamd HEAD unchanged at `d7101a5` — nothing was left partial and no resume is needed.

## 1. Objective

Wire `POST /bot-mother/birth` behind a default-off flag with: mother NIP-98 (kind 27235) event verification, per-mother 10-per-hour rate limiting, NIP-98 event-id replay dedupe with TTL, label sanitization to `[a-z0-9_-]` with a length cap, Vault custody of the generated agent nsec via the real `storeNsec` API, dry-vs-live gating where `dryRun=1` returns synthetic dry-labeled artifacts with nothing written anywhere, and a convergence receipt proving birth is a CALLER of the preserved register-identity actions — never a direct table writer. The commented TODOs in `botMother.ts` are resolved as new code, never by uncommenting sketches.

Request class: Security-sensitive plus architecture-affecting (new authenticated birth auth path, NIP-98 verification, rate limiting, Vault nsec custody, convergence constraint). Minimum flow is change plan plus Security review gate plus founder decision before implementation — this package plan does not recast the work as standard to reduce gates. Plan-level approval already recorded: approved build plan `wp-satnamd-build-plan.md` (WP-BUILD-04, lines 123-145) plus plan-level security review `wp-satnamd-build-plan-secreview.md` (WP-BUILD-04 verdict: APPROVED-WITH-CONDITIONS, line 22) plus the founder dry-run correction addendum `dry-run-correction-addendum.md` (build production-grade now; placeholders only at true external boundaries).

## 2. Inputs used (all read in full)

- Approved build plan: `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-satnamd-build-plan.md` — WP-BUILD-04 section (lines 123-145): exact file allow-list (`src/index.ts`, `src/lib/botMother.ts`, `src/lib/vault.ts`, `tests/wp06-birth-mount.test.ts` new), tasks, exit gate, rollback, founder-gated items.
- Plan-level security review: `...\wp-satnamd-build-plan-secreview.md` — WP-BUILD-04 verdict APPROVED-WITH-CONDITIONS (line 22): mother NIP-98 verification, per-mother 10-per-hour throttle, dryRun true with live enroll never in this package, no nsec in response proven by capture, NIP-98 reject plus 429 plus replay-reject tests attached.
- Dry-run correction addendum: `...\dry-run-correction-addendum.md` — production-grade local build now; placeholders only at true external boundaries; a stub is allowed only at the seam, visibly labeled, guard-rejected.
- WP-BUILD-03 implementation security verdict: `...\wp-build03-sec-verdict.md` — commit `d7101a5` verified; carried items: OBS-1 (init route limiter, issuer-side, NOT this package), OBS-2/3/4 (vault/issuer hardening, NOT this package), OBS-5 C9 trust-proxy deferred to WP-BUILD-07 (applies to `req.ip` and to the birth URL-reconstruction contract), F-SEC-04 High standing founder-gated (deploy blocker, not touched by this package), D3 note that NIP-98 for management routes remains deferred to WP-BUILD-04's founder-gated selection.
- Bot-Mother review: `...\bot-mother-review.md` — convergence rule (birth must call the preserved register-identity ownership chain with identical validation, rate limiting, replay protection, domain scoping; never direct directory row writes), naming (Bot-Mother = agentic birthing system, alternate path at Claim Your Name, never a replacement), FROSTR tag-binding/wrapping-PIN/revoke undesigned and design-only.
- Claim/Foundry design note: `...\wp-claim-foundry-design.md` — birth sequence through preserved actions; dry-vs-live gating triplet (mode pill + button verb + confirm sheet); dry badges; nothing-was-written banner; birth never writes directory tables directly; name-claim ordering.
- PRD section 5 endpoint table: read via `git show ad39d7a8ae0f1fc6e5d3299088d8ad70bbe115bf:planning/2026/09-september/27-prd-n424-mfa/PRD-N424-MFA-Mobile-Signing.md` (working tree HEAD is `a3110d4`, churned, so pinned git show was used as instructed). The PRD table covers the issuer endpoints; the birth contract comes from the build plan plus the Hermes summary.
- Hermes Bot-Mother summary: `C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\09-september\27-prd-n424-mfa\BOT-MOTHER-Summary-for-OpenCode-Review.md` — dry flow code truth lines 116-127: NIP-98 verification, per-mother 10/hr, NIP-98 replay dedupe, Vault storeNsec `agent/{label}.nsec`, NIP-26 delegation, Supabase mirror; treated as research handoff, not authority.
- satnam-v0.2 NIP-98 construct/verify pattern via pinned `git show ad39d7a`: `src/lib/nip98/verify.ts` (kind 27235, ±60s window, `u` tag exact URL, `method` tag, `payload` tag = SHA-256 of raw body required for bodied requests, event-hash + Schnorr signature, NIP-26 delegation), `netlify/functions/register-identity.ts` (auth-before-business, replay dedupe fail-closed on mutating path, per-pubkey 10/hour), `netlify/functions/_lib/nip98-replay.ts` (event-id dedupe, TTL 5 min ≥ 2×60s window, fail-closed on mutating endpoints), `netlify/functions/_lib/rate-limit.ts`. The satnamd-native verifier is designed to match this contract WITHOUT copying code (no `@noble/curves`, no `@noble/hashes` imports; satnamd has neither).
- satnamd sources read in full (read-only): `src/lib/botMother.ts` (68 lines; stub `birthAgentDryRun` + commented handler with TODOs), `src/lib/vault/index.ts` (real `storeNsec(label, nsecHex)` signature at lines 184-187, `releaseNsec`, `storeSecret` with `createOnly`, revoke-mark fail-closed, whitelist log lines), `src/lib/vault/paths.ts` (`AGENT_LABEL_RE = /^[a-z0-9_-]{1,64}$/`, `agentNsecPath` throws `invalid_agent_label`, `VAULT_KIND.AGENTS = "vault/agent"` already exists), `src/lib/vault/seal.ts`, `src/lib/vault/storage.ts` (bounded `atomicIncrementCounter`), `src/lib/vault/pinGate.ts`, `src/lib/nfcIssuer.ts` (real CMAC; `createRateLimiter(limit, windowMs)` with C1 bounded-keys cap at lines 82-115; `issuerRateLimiter = createRateLimiter(10, 60_000)`), `src/lib/config.ts` (fail-closed boot; no birth config — none needed), `src/index.ts` (585 lines; 13 live routes + 5 issuer mounts behind `SATNAMD_ENABLE_ISSUER === "true"`; `requireBearer`; flag-off DISABLED boot log pattern), `src/lib/auth/pinVerifier.ts`, `src/lib/bunker.ts`, `src/lib/registrar.ts` (real Schnorr; `utils.sha256Sync` configured), `package.json` (nostr-tools `^2.15.0` declared; installed `2.25.2`), tests listing.
- Installed dependency surface verified in `C:\Users\ov1kn\satnamd\node_modules\nostr-tools\` (package.json version 2.25.2, exports map, `lib/esm/nip98.js`, `lib/types/nip98.d.ts`, `lib/esm/pure.js`, `lib/esm/kinds.js`): `nostr-tools/nip98` ships `getToken`, `validateToken`, `unpackEventFromToken`, `validateEventTimestamp`, `validateEventKind`, `validateEventUrlTag`, `validateEventMethodTag`, `validateEventPayloadTag`, `hashPayload`, `validateEvent`; `nostr-tools/pure` ships `verifyEvent` (recomputes id + Schnorr verify), `getEventHash`, `generateSecretKey`, `getPublicKey`, `finalizeEvent`; `nostr-tools/kinds` exports `HTTPAuth = 27235`. Conclusion: NO new dependency is needed for the NIP-98 verifier or the event-kind constant — both exist in the already-installed nostr-tools. This resolves the "[REQUIRES VERIFICATION] event-kind constant / new dependency" question: `package.json` declares nostr-tools `^2.15.0`, `package-lock.json` pins resolution at installed 2.25.2, and the `HTTPAuth` kind constant plus the NIP-98 module are present at that version.
- Test conventions: `tests/wp06-issuer-mounts.test.ts` (spawn `src/index.ts` via `node --import tsx` with explicit env overrides, temp vault root, PORT 18778, `api()` fetch helper, SIGTERM/SIGKILL teardown, port-verification footer), `tests/setup-env.ts` (synthetic test secrets set BEFORE config.ts), `tests/wp06-vault-custody.test.ts` (agentNsecPath label rejection tests at lines 70-74).

## 3. Scope

### 3.1 Included

- `POST /bot-mother/birth` mount behind `SATNAMD_ENABLE_BIRTH === "true"` (default off, DISABLED boot log, 404 when off) — mirroring the issuer flag pattern exactly.
- Mother NIP-98 verification (kind 27235; signature + payload hash + created_at window + u/method tags) with a satnamd-native verifier in `botMother.ts` using installed nostr-tools primitives only.
- Per-mother rate limit 10/hr (`createRateLimiter(10, 3_600_000)`, WP-BUILD-03 pattern reused) with 429 semantics.
- Replay dedupe keyed on the NIP-98 auth event id with TTL 5 minutes and a bounded in-memory store (fail-closed on duplicate).
- Label validation: sanitize to `[a-z0-9_-]`, length cap 64, 400 on empty-after-sanitize.
- Vault custody: the birth flow stores the generated agent nsec at `vault/agent/{label}.nsec` via the real `vault.storeNsec(label, nsecHex, { createOnly: true })` API. The storeNsec call is unit-testable in this package; the HTTP dry path NEVER executes it (see 3.2 and Section 6).
- Dry-vs-live gating: `dryRun=1` returns synthetic dry-labeled `noffer`/`ndebit`/`nmanage`/`nip05` plus `dryRun:true` with NOTHING written (no vault write, no directory write, no relay contact). `dryRun=0` returns 501 — live is OUT OF SCOPE for this package (explicitly stated in Section 9).
- Convergence receipt: the response carries a `mirror` receipt recording that the Supabase mirror step is DEFERRED and must route through the preserved register-identity actions (see Section 7). Birth performs NO direct table writes and NO Supabase call in this package.
- NIP-26 delegation seam: dry response carries a visibly dry-labeled synthetic `delegation` field; the real delegation (guardian FROSTR share #1 signing kind 39201 agent state) is deferred with live enroll + FROSTR design (see Section 8).
- Tests: new `tests/wp06-birth-mount.test.ts` covering every acceptance criterion in Section 12.
- SEC-WPB2-01/02 handling and OBS-1..5 disposition for this package (Section 10).

### 3.2 Explicitly excluded (each deferred to a named follow-up authorization)

- Live CLINK enroll (`AUTH-LIVE-ENROLL`): `dryRun=0` returns 501 `live_not_in_this_package`; no relay contact, no real noffer/ndebit/nmanage, no real `@shockwallet.app` enrollment. The live branch code that would run enrollment is NOT written past the 501 gate in this package.
- Storm tests (`AUTH-STORM-TEST`): no load testing, no hundred-agent enroll storms.
- Hardware: no NFC tag, no FROSTR share, no tap ceremony.
- Deploy: no deploy, no flag flip, no env template edit (WP-BUILD-07 owns env shape), no F-SEC-04 ceremony work.
- F-SEC-04: standing High remains open and founder-gated; not touched by this package.
- Real NIP-26 delegation from a guardian share (deferred: needs FROSTR design + live enroll authorization).
- Supabase mirror execution (deferred: WP-BUILD-05 owns caller-side convergence through preserved actions).
- Coarse per-IP pre-check limiter (recorded as hardening note mirroring C2/SEC-WPB3-02; NOT implemented here — scope discipline; global throttle is WP-BUILD-06).
- `config.ts` edits (none needed; flag read directly from `process.env` in `index.ts` mirroring `SATNAMD_ENABLE_ISSUER`).
- `package.json` / `package-lock.json` edits (no new dependency; nostr-tools 2.25.2 installed provides everything).
- `src/lib/nfcIssuer.ts` edits (createRateLimiter reused by import, never modified).
- `src/lib/vault/paths.ts` edits (agentNsecPath + AGENT_LABEL_RE already exist and are already tested).
- Any change to the 13 existing live routes or the 5 issuer mounts.

## 4. Strict file allow-list (every path justified)

| Path (absolute) | Change | Justification |
|---|---|---|
| `C:\Users\ov1kn\satnamd\src\lib\botMother.ts` | Real birth core: satnamd-native NIP-98 verifier (`verifyMotherNip98`), replay store (`createBirthReplayStore` + `birthReplayStore` + `_clearBirthReplayForTests`), per-mother limiter (`birthMotherRateLimiter` + `_clearBirthRateLimitsForTests`), `sanitizeAgentLabel`, evolved `birthAgentDryRun` (dry generator, extended response shape), `birthAgentLive` (unit-tested custody path with `vault.storeNsec(..., { createOnly: true })`), delegation seam + mirror receipt builders. Replaces the commented-out handler TODOs with real code (new code, never uncommenting the sketch). | This is the plan's mandated birth module; all birth logic and the NIP-98 verifier live here so the allow-list stays at four paths. `createRateLimiter` is imported from `nfcIssuer.js` (reuse, no edit). `nostr-tools/pure`, `nostr-tools/nip19`, `nostr-tools/kinds` imports only — all already installed. |
| `C:\Users\ov1kn\satnamd\src\index.ts` | (a) Extend the existing global `express.json({ limit: "64kb" })` middleware with a `verify` callback that stashes the raw body buffer on `req.rawBody` (behavior-neutral for all existing routes; they never read it). (b) Add `const birthEnabled = process.env.SATNAMD_ENABLE_BIRTH === "true";` and the flag-off DISABLED boot log. (c) Mount `app.post("/bot-mother/birth", requireBearer, handler)` inside the enabled branch; import the new botMother exports. | Mandated by the plan's allow-list. The rawBody capture is REQUIRED for NIP-98 payload-tag verification (byte-exact SHA-256 of the request body, parity with the preserved register-identity which hashes raw `event.body`). The route is the single new HTTP surface; requireBearer matches every existing route convention. |
| `C:\Users\ov1kn\satnamd\src\lib\vault\index.ts` | One small extension: change `storeNsec(label: string, nsecHex: string): Promise<StoreResult>` to `storeNsec(label: string, nsecHex: string, opts?: { createOnly?: boolean }): Promise<StoreResult>` and pass `opts` through to `storeSecret(rel, bytes, opts)`. No other vault change. | The plan mandates custody via the real `storeNsec` API. `createOnly` is required so a duplicate label birth fails 409 `already_birthed` instead of silently overwriting the agent's sealed nsec (silent key rotation without ceremony is a security regression). The vault already validates the label via `agentNsecPath` (`invalid_agent_label`). |
| `C:\Users\ov1kn\satnamd\tests\wp06-birth-mount.test.ts` (NEW) | Full test suite for the package (Section 12). Uses the established spawn pattern (PORT 18779 to avoid collision with the issuer file's 18778), temp vault roots, synthetic secrets, a test-side NIP-98 token builder using installed nostr-tools `finalizeEvent`, and a vault-state scanner to prove dry writes nothing. | Mandated by the plan's allow-list; one-change-group slicing (this is the package's single change-group: its edits, its tests, its commit). |
| `C:\Users\ov1kn\satnamd\src\lib\config.ts` | NO CHANGE. | Flag read directly in `index.ts` from `process.env` (exact issuer precedent). No new env var is required; `SATNAMD_ENABLE_BIRTH` is a runtime switch, not a boot secret. |
| `C:\Users\ov1kn\satnamd\src\lib\vault\paths.ts` | NO CHANGE. | `VAULT_KIND.AGENTS = "vault/agent"`, `agentNsecPath`, and `AGENT_LABEL_RE` already exist; vault-path additions are NONE for this package. |
| `C:\Users\ov1kn\satnamd\package.json` / `package-lock.json` | NO CHANGE. | No new dependency. Verified: nostr-tools 2.25.2 installed ships `./nip98`, `./kinds` (HTTPAuth=27235), `./pure` (verifyEvent/getEventHash). The event-kind constant question is resolved WITHOUT adding anything. |

## 5. Endpoint implementation — POST /bot-mother/birth (verbatim design)

### 5.1 Mount and flag gate (in `src/index.ts`, inside `main()` after the issuer block)

```ts
const birthEnabled = process.env.SATNAMD_ENABLE_BIRTH === "true";
if (birthEnabled) {
  app.post("/bot-mother/birth", requireBearer, async (req, res) => { /* 5.2 handler */ });
  console.log("[satnamd] birth mounts ENABLED (SATNAMD_ENABLE_BIRTH=true)");
} else {
  console.log("[satnamd] birth mounts DISABLED (flag off; default)");
}
```

Flag OFF (absent or not exactly `"true"`) → route not mounted → Express 404 on `POST /bot-mother/birth`. Default posture is off; only the founder flips it.

Auth posture (AMENDMENT-BUILD04-NIP98, Option A): the mount keeps `requireBearer` exactly as every existing route — the static Bearer token rides the standard `Authorization` header, untouched. The NIP-98 credential rides a SEPARATE dedicated header, `x-nostr-auth: Nostr <base64>` (5.2 step 3), so the two auth surfaces do not collide and the hashed body never contains the token (exact register-identity parity: the preserved function reads the token from a header and hashes a token-free body).

### 5.2 Route handler order (fail-closed, fixed order)

1. **Dry/live gate first.** Read `req.query.dryRun`. If it is not the exact string `"1"` → `501 { ok:false, error:"live_not_in_this_package", reason:"live enroll deferred to AUTH-LIVE-ENROLL; this package is dry-only" }`. (Live is out of scope; the 501 replaces the stub's `live not in Phase 0 dry-run`.)
2. **Parse body.** `const body = req.body as BirthRequest;` (rawBody already captured per 5.3). The body is the business payload `{ label }` ONLY — under AMENDMENT-BUILD04-NIP98 (Option A) `BirthRequest` no longer carries `motherNip98`; the NIP-98 token is transported in the dedicated `x-nostr-auth` header (step 3), so the bytes that get hashed contain no token (exact register-identity parity). If `body.label` is not a string → `400 { ok:false, error:"invalid_label", reason:"label required" }`.
3. **Mother NIP-98 verify.** `const auth = verifyMotherNip98(req.headers["x-nostr-auth"], requestUrl, "POST", req.rawBody);` — the NIP-98 token is read from the dedicated `x-nostr-auth` header (`Nostr <base64>`), NEVER from the body (AMENDMENT-BUILD04-NIP98, Option A; exact register-identity parity — the preserved function reads the token from a header and hashes a token-free body). The static Bearer `Authorization` header is untouched; `requireBearer` still gates the route. The verifier signature `verifyMotherNip98(token, requestUrl, method, rawBody)` is UNCHANGED — only the token SOURCE changed. `requestUrl = \`${req.protocol}://${req.get("host")}${req.path}\`` (path EXCLUDES the query string — the `dryRun` query param is intentionally outside the signed URL; this is the documented client contract, tests sign the path-only URL). If `!auth.authenticated` → `401 { ok:false, error:"unauthorized", reason: auth.reason }`. `auth.pubkey` is the verified mother's 64-hex pubkey.
4. **Replay dedupe.** `const replay = birthReplayStore.checkAndRecord(auth.eventId);` If `!replay.ok` → `401 { ok:false, error:"unauthorized", reason:"replay_detected" }` (fail-closed; mirrors the preserved register-identity replay posture on its mutating path).
5. **Per-mother rate limit.** `const rl = birthMotherRateLimiter.check(\`birth-mother:${auth.pubkey}\`);` If `!rl.ok` → `429 { ok:false, error:"rate_limited", reason:"rate_limited", retryAfterMs: rl.retryAfterMs }`. Only authenticated requests consume the mother's bucket (an unauthenticated caller cannot exhaust a mother's 10/hr).
6. **Label sanitize + length cap.** `const safeLabel = sanitizeAgentLabel(body.label);` If `safeLabel === ""` or `safeLabel.length > 64` → `400 { ok:false, error:"invalid_label", reason:"label must be 1-64 chars of [a-z0-9_-]" }`. (The vault `AGENT_LABEL_RE` is the backstop; the route validates first.)
7. **Dry birth.** `const result = await birthAgentDryRun(safeLabel);` (see 5.4). This path performs NO vault write, NO directory write, NO relay contact.
8. **Response.** `res.json({ ok:true, ...result })` where `result` is exactly the Section 6 shape. The raw nsec NEVER appears in any response, log, or field.

Order rationale: NIP-98 before rate limit (the limiter must key on the verified mother), replay before rate limit (a replayed token must never consume the mother's bucket — parity with register-identity's dedupe-before-business), label validation before any key generation.

### 5.3 Raw body capture (one-line change to the global JSON middleware in `src/index.ts`)

```ts
app.use(express.json({
  limit: "64kb",
  verify: (req, _res, buf) => { (req as Express.Request & { rawBody?: Buffer }).rawBody = buf; },
}));
```

Justification: the NIP-98 `payload` tag must equal the SHA-256 of the EXACT bytes the client sent (parity with the preserved register-identity verifier, which hashes the raw Netlify `event.body`). Under AMENDMENT-BUILD04-NIP98 (Option A) those bytes are the business payload WITHOUT any token — the NIP-98 token travels in the dedicated `x-nostr-auth` header — so `sha256(rawBody)` is a normal client-computable hash, not a self-referential fixed point. This is behavior-neutral for the 13 existing routes and 5 issuer mounts — they never read `req.rawBody` — and `rawBody` is per-request, in-memory, never logged.

### 5.4 botMother.ts — satnamd-native NIP-98 verifier (verbatim design)

Imports (already installed, no new dependency): `generateSecretKey, getPublicKey, finalizeEvent, verifyEvent, getEventHash` from `nostr-tools/pure`; `* as nip19` from `nostr-tools/nip19`; `HTTPAuth` from `nostr-tools/kinds` (the event-kind constant — resolved without adding a dependency; `HTTPAuth = 27235` verified at `node_modules/nostr-tools/lib/esm/kinds.js:201`); `createHash` from `node:crypto`; `createRateLimiter` from `./nfcIssuer.js`; `type Vault` from `./vault/index.js`.

```ts
export type Nip98Outcome =
  | { authenticated: true; pubkey: string; eventId: string }
  | { authenticated: false; reason:
      "missing_token" | "invalid_scheme" | "decode_failed" | "wrong_kind" | "expired"
      | "url_mismatch" | "method_mismatch" | "payload_mismatch" | "invalid_signature"
      | "delegation_invalid" };

const NIP98_CLOCK_SKEW_S = 60;

export function verifyMotherNip98(
  token: string | undefined,
  requestUrl: string,
  method: string,
  rawBody: Buffer | undefined,
): Nip98Outcome {
  // 1. Scheme: "Nostr <base64>"
  // 2. Decode base64 -> JSON event (Buffer.from(b64, "base64"), JSON.parse; decode_failed on any error)
  // 3. kind === HTTPAuth (27235); else wrong_kind
  // 4. |created_at - now| <= 60s; else expired
  // 5. u tag: first tag named "u" with u[1] === requestUrl exactly; else url_mismatch
  // 6. method tag: first tag named "method" with method[1].toUpperCase() === method.toUpperCase(); else method_mismatch
  // 7. payload tag: REQUIRED whenever rawBody is non-empty (bodied POST; parity with the
  //    preserved register-identity A-3 posture). sha256(rawBody).toLowerCase() hex must equal
  //    payload[1]; if the tag is absent or mismatched -> payload_mismatch. If rawBody is empty
  //    and a payload tag is present, it must equal sha256 of empty bytes; else payload_mismatch.
  // 8. Signature: verifyEvent(event) from nostr-tools/pure — recomputes the event id via
  //    getEventHash and verifies the BIP-340 Schnorr signature over that id against event.pubkey.
  //    If verifyEvent returns false -> invalid_signature. (This is the satnamd-native equivalent
  //    of the satnam-v0.2 getEventHash + schnorr.verify pattern; no @noble/curves, no copied code.)
  // 9. NIP-26 delegation on the MOTHER'S auth event: if a "delegation" tag is present -> reject
  //    delegation_invalid (fail-closed). Direct-signature mothers only in this package; delegation
  //    verification on the mother auth path is recorded as a parity gap to revisit in WP-BUILD-05.
  // 10. Return { authenticated: true, pubkey: event.pubkey, eventId: event.id }.
}
```

Design note: the verifier uses installed nostr-tools primitives (`verifyEvent` covers both the id recomputation and the Schnorr check) instead of copying satnam-v0.2's `@noble/curves`/`@noble/hashes` implementation. `nostr-tools/nip98`'s `validateToken`/`validateEvent` were inspected and are NOT used as the verifier because they return a bare boolean (no pubkey/eventId for rate limiting and replay dedupe) and do not enforce the payload-tag-required-on-bodies posture; the primitives they wrap (`unpackEventFromToken` semantics for decode, `verifyEvent`) are the building blocks here. The NIP-98 auth EVENT the mother signs is kind 27235 per NIP-98; the BIRTH-side NIP-26 delegation output is a different artifact (Section 8). Amended contract note (AMENDMENT-BUILD04-NIP98, Option A): the `token` argument is supplied by the route caller from the `x-nostr-auth` header (5.2 step 3); `rawBody` is the request body, which contains NO token, so `sha256(rawBody)` (step 7 above) is client-computable and byte-exact — the verification design (kind 27235, signature, ±60s window, u/method/payload tags, fail-closed delegation rejection) is UNCHANGED.

### 5.5 Replay dedupe store (in botMother.ts)

```ts
export const NIP98_REPLAY_TTL_MS = 5 * 60_000; // >= 2x the +/-60s verify window + skew margin (mirrors satnam-v0.2 nip98-replay.ts TTL contract)
export type ReplayResult = { ok: true } | { ok: false; reason: "replay_detected" };
export function createBirthReplayStore(ttlMs = NIP98_REPLAY_TTL_MS, maxKeys = 1000) {
  // Map<eventId, seenAtMs>; checkAndRecord(eventId):
  //   if seen and (now - seenAt) < ttlMs -> { ok:false, reason:"replay_detected" }
  //   if seen and expired -> re-record, allow
  //   else record { eventId: now }, allow
  //   Bounded: on growth past maxKeys, sweep expired entries, then evict oldest (mirrors the
  //   C1 bounded-keys pattern from createRateLimiter). In-memory only; single-instance bound
  //   is the documented demo posture (same as WP-BUILD-03 counters). No outage state exists,
  //   so the store is fail-closed by construction: duplicates are always rejected.
}
export const birthReplayStore = createBirthReplayStore();
export function _clearBirthReplayForTests(): void { /* clear the map */ }
```

### 5.6 Per-mother rate limiter (in botMother.ts)

```ts
export const birthMotherRateLimiter = createRateLimiter(10, 3_600_000); // 10/hr per Hermes code truth (BOT-MOTHER-Summary line 119)
export function _clearBirthRateLimitsForTests(): void { birthMotherRateLimiter._clearForTests(); }
```

Reuses the WP-BUILD-03 `createRateLimiter` exactly (bounded keys, 429 + `retryAfterMs`); no new limiter code.

### 5.7 Label sanitize (in botMother.ts)

```ts
export function sanitizeAgentLabel(label: string): string {
  return label.toLowerCase().replace(/[^a-z0-9_-]/g, "").trim();
}
```

Route rule: empty after sanitize OR length > 64 → 400 `invalid_label`. (This replaces the stub's silent `|| "agentic"` fallback — fail-closed, no default label.)

### 5.8 Dry birth generator (evolved `birthAgentDryRun` in botMother.ts)

```ts
export type BirthResult = {
  agentNpub: string;      // npub of the freshly generated keypair (real BIP-340 pubkey)
  agentNsecRef: string;   // "agent/{safeLabel}.nsec" — VAULT PATH REFERENCE ONLY, never the nsec
  noffer: string;         // synthetic dry-labeled seam stub, e.g. "noffer1dry_<pubkey-prefix>"
  ndebit: string;         // "ndebit1dry_<pubkey-prefix>"
  nmanage: string;        // "nmanage1dry_<pubkey-prefix>"
  nip05: string;          // "{safeLabel}@shockwallet.app"
  delegation: string;     // synthetic dry-labeled seam: "dry_delegation_<pubkey-prefix>" (Section 8)
  mirror: BirthMirrorReceipt; // Section 7
  dryRun: true;
};

export async function birthAgentDryRun(label: string): Promise<BirthResult> {
  // generateSecretKey() + getPublicKey() + nip19.npubEncode -> REAL local keypair (CSPRNG,
  // same primitive the live path uses); syntheticNoffer/ndebit/nmanage with dry_ markers
  // (seam stubs, visibly labeled, guard-rejected by consumers per the dry-run correction
  // addendum); safeLabel -> nip05; delegation seam; mirror receipt; dryRun: true.
  // NO vault write, NO directory write, NO relay contact, NO PoW beyond the existing
  // difficulty-0 stub (live hashcash per required_difficulty stays deferred with live enroll).
}
```

### 5.9 Live custody path (unit-tested only in this package; HTTP-unreachable)

```ts
export async function birthAgentLive(label: string, vault: Vault): Promise<BirthResult> {
  // The real custody sequence the live branch will run under AUTH-LIVE-ENROLL:
  //   1. sk = generateSecretKey(); pk = getPublicKey(sk);
  //   2. stored = await vault.storeNsec(label, Buffer.from(sk).toString("hex"), { createOnly: true });
  //      If !stored.ok and stored.reason === "exists" -> throw BirthError("already_birthed") (route maps to 409).
  //      Any other failure -> throw BirthError("vault_store_failed").
  //   3. agentNsecRef = `agent/${label}.nsec`; return the SAME BirthResult shape (dryRun:false),
  //      WITHOUT the nsec. The nsec exists only inside the sealed vault file.
}
```

In this package the HTTP route NEVER reaches `birthAgentLive` (step 5.2.1 gates dryRun=0 to 501 first). The custody path is proven by a UNIT test against a temp vault root (Section 12) — proving the wiring uses the real `storeNsec` signature with `createOnly`, writes `vault/agent/{label}.nsec`, and never returns the nsec.

## 6. Response shape (verbatim)

Request contract (AMENDMENT-BUILD04-NIP98, Option A): `POST /bot-mother/birth` carries `Authorization: Bearer <static>` (requireBearer, unchanged) AND `x-nostr-auth: Nostr <base64>` (the NIP-98 auth token, dedicated header); the JSON body is `{ label }` only — it contains NO token. The NIP-98 `payload` tag is SHA-256 of the exact body bytes (the token-free business payload), so a real client can compute it. `BirthRequest` = `{ label: string }`; the `motherNip98` field is REMOVED.

Success (dry):

```json
{
  "ok": true,
  "agentNpub": "npub1...",
  "agentNsecRef": "agent/agentic01.nsec",
  "noffer": "noffer1dry_<16-hex>",
  "ndebit": "ndebit1dry_<16-hex>",
  "nmanage": "nmanage1dry_<16-hex>",
  "nip05": "agentic01@shockwallet.app",
  "delegation": "dry_delegation_<pubkey-prefix>",
  "mirror": { "status": "deferred-to-wp-build05", "action": "register", "username": "agentic01", "domain": "shockwallet.app", "via": "preserved register-identity action (NIP-98)", "reason": "birth is a caller of preserved actions, never a direct table writer; satnamd has no Supabase client; convergence owned by WP-BUILD-05" },
  "dryRun": true
}
```

The raw nsec NEVER appears: not in the body, not in logs, not in the `agentNsecRef` (a path reference). The `noffer`/`ndebit`/`nmanage` values carry the `dry_` marker and are guard-rejected by consumers (dry badges per the Claim/Foundry design; nothing-was-written banner on `dryRun:true`).

Errors (all `{ ok:false, error, reason }` or with `retryAfterMs` where noted): 400 `invalid_json` / `invalid_label` / `missing_label`; 401 `unauthorized` with NIP-98 reason (`missing_token` — the `x-nostr-auth` header is absent/empty, `invalid_scheme`, `decode_failed`, `wrong_kind`, `expired`, `url_mismatch`, `method_mismatch`, `payload_mismatch`, `invalid_signature`, `delegation_invalid`) or `replay_detected`; 409 `already_birthed` (unit-level custody path, duplicate label); 429 `rate_limited` + `retryAfterMs`; 501 `live_not_in_this_package`.

## 7. Convergence rule — birth does NOT write directory rows directly

The Supabase mirror step from the Hermes dry flow (lines 123-124: `nip05_identifiers` row + `lightning_addresses` row for NIP-05/LUD16 parity) is NOT executed in this package. Exactly what is deferred and why:

- Deferred call: the `register` action on the preserved `register-identity` NIP-98 chain (which writes the `nip05_identifiers` mirror row with username/domain/pubkey and the `lightning_addresses` LUD16 row) — the same preserved action the manual Claim Your Name path uses.
- Why deferred: (a) the convergence rule adopted from the Bot-Mother review — birth must be a CALLER of the preserved register-identity ownership chain with identical validation, rate limiting, replay protection, and domain scoping, never direct directory row writes — and WP-BUILD-05 is the package that owns caller-side convergence; (b) satnamd has no Supabase client, and adding `@supabase/supabase-js` would be a new dependency (escalation trigger, AUTH-KIT-INSTALL territory); (c) the mirror must be signed by the MOTHER's key through the PWA/bridge lane, not by satnamd's registrar key.
- This package's contract: the response's `mirror` receipt (Section 6) tells the caller exactly which preserved action to invoke later and that the write is deferred to WP-BUILD-05. The birth route contains ZERO Supabase code and ZERO direct table writes. Grep evidence requirement (Section 12) proves no directory-write import exists on the birth path.

## 8. NIP-26 delegation seam

The build plan task "attach NIP-26 delegation" is satisfied as a typed seam at a true external boundary, per the dry-run correction addendum (placeholders only where a live system cannot be exercised; never fake logic behind the seam). The real delegation — guardian FROSTR share #1 signing a kind 39201 agent-state event (Hermes code truth line 121) — requires the guardian's FROSTR share ceremony on the client/PWA side, which is undesigned (FROSTR tag-binding, wrapping-PIN holders, and revoke+version propagation stay design records per the build plan and Bot-Mother review) and out of scope with live enroll (AUTH-LIVE-ENROLL). satnamd NEVER holds a guardian secret key and therefore cannot produce a real delegation. In dry mode the response carries `delegation: "dry_delegation_<pubkey-prefix>"` — a visibly dry-labeled seam value — with a code TODO naming the deferred real delegation and its authorization. No real delegation is faked; no guardian key is fabricated.

## 9. Dry-vs-live gating (explicit statement)

- `dryRun=1` (the only accepted value): full real validation (NIP-98, replay, rate limit, label), real keypair generation, synthetic dry-labeled `noffer`/`ndebit`/`nmanage`/`nip05`, `dryRun:true`, NOTHING written — no vault file, no directory row, no relay event, no Supabase row. Proven by response shape + vault-state scan (Section 12).
- `dryRun=0` or absent: 501 `live_not_in_this_package`. The live CLINK enroll path (real Nenroll on `wss://relay.shock.network`, real hashcash per `required_difficulty`, real `@shockwallet.app` enrollment, real vault custody execution, real guardian delegation, real Supabase mirror) is OUT OF SCOPE for this package and requires `AUTH-LIVE-ENROLL`. This package ships the dry path production-grade and the live path as an unreachable 501 gate plus the unit-tested `birthAgentLive` custody sequence.

## 10. SEC-WPB2-01/02 and OBS-1..5 handling for this package

- SEC-WPB2-01 (revoke-mark fail-closed): birth does not release vault objects, so the revoke-mark logic is not on this path. No bypass: `storeNsec` with `createOnly` writes only, and the unit custody test uses a fresh temp vault (no revoke interplay). No change needed.
- SEC-WPB2-02 (fixed-reason log whitelist): all new `[birth]` log lines follow the existing whitelist discipline — value-free fixed reasons and 8-char prefixes only (e.g., `[birth] dry ok label=<prefix>...` where the prefix is a truncated identifier, never the nsec, never the full npub beyond a short prefix, never the NIP-98 token (`x-nostr-auth` header value), never rawBody). The test asserts every captured `[birth]` line matches the fixed-reason pattern.
- OBS-1 (init route lacks a limiter, issuer-side): does NOT touch this package — the birth route HAS a rate limiter (per-mother 10/hr) and replay dedupe. Recorded as satisfied-by-construction for this surface.
- OBS-2/3/4 (clearRevokeMark message, loadIssuerKey mapping, negative lastCtr): issuer/vault-side; NOT this package. Unchanged.
- OBS-5 / C9 (trust-proxy posture): applies to `req.ip` (already noted for WP-BUILD-07) and to the birth URL-reconstruction contract (`req.protocol`/`req.get("host")`). This package documents the contract (client signs the path-only URL as seen from the client) and leaves trust-proxy configuration to WP-BUILD-07 exactly as the WP-BUILD-03 verdict recorded.
- F-SEC-04 (High, standing): remains OPEN and founder-gated; not touched. No deploy is authorized by this package.

## 11. Security-review triggers

New birth auth path (NIP-98 verification), per-mother rate limiting, replay dedupe, Vault nsec custody, new HTTP surface behind a default-off flag. Security Agent reviews implementation before merge per the plan-level verdict's per-package gate. Open Critical findings block release routing; open High findings require written founder risk acceptance. No risk is accepted in this plan.

## 12. Acceptance criteria (verifiable and falsifiable) with exact test commands

All commands run from `C:\Users\ov1kn\satnamd` using local binaries. The new test file `tests/wp06-birth-mount.test.ts` spawns the daemon on PORT 18779 (distinct from the issuer file's 18778 so parallel vitest workers cannot collide) with the established env-override pattern and temp vault roots; a test-side NIP-98 token builder signs kind 27235 events with a known test mother key using installed `nostr-tools` `finalizeEvent`, with `u` = the path-only request URL, `method` = POST, and `payload` = SHA-256 of the exact body string sent. Under AMENDMENT-BUILD04-NIP98 (Option A) the token is sent in the `x-nostr-auth` header (`Nostr <base64>`) — NEVER in the body; the request body is `{ label }` only, so the signed body string contains no token and the `payload` hash is a normal client-computable SHA-256 (exact register-identity parity). Every authenticated request also carries the static Bearer on `Authorization` for `requireBearer`.

1. **Typecheck gate:** `npx tsc --noEmit` → exit 0, empty output. Fails on any type error in the four touched files.
2. **Full suite green:** `npx vitest run` → all tests pass (existing baseline + issuer mounts + new birth tests), exit 0. Fails on any failure or skipped-gate-presented-as-pass.
3. **Targeted new file:** `npx vitest run tests/wp06-birth-mount.test.ts` → all birth tests pass, exit 0.
4. **NIP-98 valid event accepted:** signed kind 27235 token (correct u/method/payload, fresh `created_at`) sent in the `x-nostr-auth` header, body `{ label }` only (token-free, per AMENDMENT-BUILD04-NIP98 Option A) → `200`, `ok:true`, `dryRun:true`, `agentNpub` matches `npub1...`, `agentNsecRef === "agent/<label>.nsec"`.
5. **Invalid signature rejected:** same event with one hex char of `sig` flipped → `401` with `reason:"invalid_signature"`.
6. **Wrong kind rejected:** kind 27236 → `401` `wrong_kind`. (Covers the event-kind constant: HTTPAuth = 27235.)
7. **Stale created_at rejected:** `created_at = now - 120s` → `401` `expired`.
8. **URL mismatch rejected:** `u` tag for a different host/path → `401` `url_mismatch`.
9. **Method mismatch rejected:** `method` tag `GET` → `401` `method_mismatch`.
10. **Payload binding rejected:** correct body hash replaced with a different body → `401` `payload_mismatch`; missing `payload` tag on a bodied POST → `401` `payload_mismatch` (parity with preserved register-identity A-3 posture).
11. **Replay rejected:** the identical token (same `x-nostr-auth` header value, same event id) sent twice → first `200`, second `401` `replay_detected` (event-id dedupe with TTL).
12. **Per-mother rate-limit 429:** 11 distinct valid tokens (same mother key; varying `created_at` so each has a fresh event id; each sent in the `x-nostr-auth` header) → first 10 `200`, 11th `429` with `reason:"rate_limited"` and numeric `retryAfterMs`.
13. **Label sanitize:** valid `x-nostr-auth` header token sent with `label:"  My-Agent_01! "` in the body → `200` with `agentNsecRef:"agent/my-agent_01.nsec"` and `nip05:"my-agent_01@shockwallet.app"`; label of only invalid characters (`"!!!"`) → `400 invalid_label`; label longer than 64 chars after sanitize → `400 invalid_label`; missing label → `400`.
14. **Dry-run writes nothing (C5 response-capture):** after multiple dry `200` responses (each authenticated via a valid `x-nostr-auth` header token per AMENDMENT-BUILD04-NIP98 Option A), a recursive scan of the temp vault root shows ZERO files matching `vault/agent/*.nsec` (and no `nfc/` writes from this route), plus response shape carries `dryRun:true`, `mirror.status:"deferred-to-wp-build05"`, and the dry seam values assert the `dry_` markers (`noffer1dry_`, `ndebit1dry_`, `nmanage1dry_`, `dry_delegation_`) — condition C5 (dry seam values visibly dry-labeled and consumer-guard-rejected, per the security-verdict Condition 5) is proven by this capture.
15. **Never returns nsec:** serialized response body of every dry success (each reached with a valid `x-nostr-auth` header token) contains no `nsec1` bech32 substring and no 64-hex run (test-asserted, mirroring the issuer no-key-material capture).
16. **Vault custody (unit):** `birthAgentLive("agentic01", vault)` against a temp vault root → returns `agentNsecRef`; the sealed file `vault/agent/agentic01.nsec` exists and unseals (test vault key) to the 64-hex nsec; a second call → `BirthError("already_birthed")` mapped to `409 already_birthed`; the returned object contains no nsec field.
17. **Live gate 501:** `POST /bot-mother/birth` with `dryRun=0` (or absent) → `501 live_not_in_this_package`.
18. **Flag default off:** spawn WITHOUT `SATNAMD_ENABLE_BIRTH` → `POST /bot-mother/birth` with bearer → 404, and stdout contains `[satnamd] birth mounts DISABLED (flag off; default)`; spawn WITH `SATNAMD_ENABLE_BIRTH=true` → `[satnamd] birth mounts ENABLED` log and the route answers.
19. **Convergence grep:** `rg -n "supabase|insert|from\(" src/lib/botMother.ts src/index.ts` returns no directory-write call on the birth path (no Supabase import, no table insert); the only directory effect is the `mirror` receipt string.
20. **Log whitelist:** captured stdout from a dry success (authenticated via a valid `x-nostr-auth` header token) contains only value-free `[birth]` lines matching the fixed-reason pattern; no nsec, no NIP-98 token (header value), no rawBody content.

Exit gate (per approved plan): tsc 0; vitest with new birth tests passing including NIP-98 reject, rate-limit 429, replay reject; response capture proves no nsec in payload; flag default off proven.

## 13. Rollback

Restore the pre-package state at baseline commit `d7101a5c1e38fbe2cf60a7a55a3f576e00f7b3c9`: `git checkout d7101a5c1e38fbe2cf60a7a55a3f576e00f7b3c9 -- src/lib/botMother.ts src/index.ts src/lib/vault/index.ts` and delete `tests/wp06-birth-mount.test.ts` (or `git checkout` the tree). Re-run `npx tsc --noEmit` and `npx vitest run` to baseline (green). No production state exists to restore — no deploy occurs in this package.

## 14. Loop vs escalate call

- LOOP (bounded fix within the allow-list, same gate): a failing test, a type error, a missed fixed-reason log line, a response-shape deviation — fix within the four allow-listed paths and re-run the gates.
- ESCALATE (stop, return to Engineering Lead / founder): architecture change (new surface, changed route contract, changed response shape), scope growth (any edit outside the allow-list), a NEW dependency (e.g., if implementation concludes nostr-tools primitives are insufficient and proposes `@supabase/supabase-js`, `@noble/curves`, or any other package — escalation trigger per AUTH-KIT-INSTALL), or any residual High finding at security review. Note for the implementer: the NIP-98 event-kind constant exists (`nostr-tools/kinds` `HTTPAuth = 27235`) and the verifier primitives exist (`nostr-tools/pure` `verifyEvent`/`getEventHash`) — verified against the installed 2.25.2 in `node_modules` and `package-lock.json` before this plan concluded NO new dependency. If a runtime check contradicts this, that IS the escalation trigger.

## 15. What stays out of scope (restated)

Live CLINK enroll (AUTH-LIVE-ENROLL), storm tests (AUTH-STORM-TEST), hardware/NFC/FROSTR ceremonies, deploy and flag flips, F-SEC-04 ceremony, real NIP-26 delegation, Supabase mirror execution (WP-BUILD-05), per-IP coarse limiter (hardening note), config.ts/package.json/lockfile/vault-paths/nfcIssuer edits, changes to the 13 existing routes or 5 issuer mounts.

## 16. Data, tenant, privacy, and integration impact

No customer data, PII, payment data, or production exports are handled. The mother's pubkey and event id are pseudonymous identifiers retained in-memory only for the rate-limit window (1 hour) and replay TTL (5 minutes), respectively; no persistence. The generated agent nsec exists only inside the sealed vault file in dry-live custody tests (temp roots, synthetic keys) and would exist in the vault root only under the future live authorization — never in this package's HTTP path. No relay contact, no Supabase contact, no external egress.

## 17. Migration, rollback, observability, health-check

No migration. Rollback per Section 13. Observability: `[birth]` log lines only (8-char prefixes, fixed reasons, no secrets); the existing `[http]` middleware already redacts the Authorization header and logs `req.path` without the query string. Health-check: `/health` unchanged; no new health surface.

## 18. Deployment requirement and authorization need

No deployment, merge to production branches, migration, or production configuration change is authorized by this plan. The flag `SATNAMD_ENABLE_BIRTH` stays OFF on every boot until the founder flips it. Future deploy requires a valid Founder Deployment Authorization matching exact artifact, environment, scope, and window, plus closed or accepted findings, plus the standing F-SEC-04 ceremony decision. Work state after this package: `Ready for Implementation` when the founder records scope approval plus per-package Security review; the Engineering Lead never moves work into Deploying.

## 19. Assumptions and conflicts

- Founder-directed package start is confirmed in the current task; this plan carries the approved build plan and plan-level security review as authority, not the Hermes doc alone (Hermes-asserted gates remain claims, not evidence).
- Conflict note (explicit, not silently reconciled): the approved build plan's WP-BUILD-04 task list says "store nsec via Vault" while the founder's dispatch instruction and the dry-run correction addendum require `dryRun=1` to write NOTHING. Resolution applied here: the storeNsec custody call is real code, wired through the real `storeNsec` API, proven by unit test (Section 12 criterion 16), but the HTTP dry path never executes it and the dry-run-writes-nothing test (criterion 14) proves zero vault mutation. The live custody execution remains deferred to AUTH-LIVE-ENROLL. This is the reading consistent with the correction addendum ("do not use real-value assets yet"; a real generated nsec is a real-value asset).
- The `dryRun` query parameter is excluded from the signed NIP-98 `u` tag by contract (path-only URL); this is stated so client and server cannot drift.
- No assumption about `.env` contents; never opened.

## 20. Requires Verification

- Gate re-runs (tsc, vitest) at implementation with output paths attached.
- NIP-98 end-to-end acceptance against the daemon's URL reconstruction (`req.protocol`/`host`/`path`) behind a proxy — trust-proxy posture (C9) verified only at WP-BUILD-07.
- Cross-process replay/rate-limit semantics remain single-instance (in-memory), same documented bound as WP-BUILD-03 counters; persistence design is a future authorization.
- The live-path `birthAgentLive` sequence (real enroll, real delegation, real mirror) carries Requires Verification until AUTH-LIVE-ENROLL and WP-BUILD-05 run under authorization.

## 21. Risks, blockers, dependencies

- Blast radius is bounded to one new default-off surface; rollback is file-revert. Risk of silent key overwrite on duplicate labels is closed by `createOnly` → 409.
- Replay/rate-limit memory is bounded (C1 pattern); single-instance demo bound documented.
- Dependency: WP-BUILD-02 exit gate (vault `storeNsec`) already met at `563a896`/`d7101a5` — the vault API used here exists and is tested. Sequencing: this package is next after WP-BUILD-03 per the build plan; WP-BUILD-05 consumes this package's convergence receipt.
- F-SEC-04 remains the standing deploy blocker; nothing in this package changes that.

## 22. Recommended next action

Founder records scope approval for WP-BUILD-04 start (already directed: proceed confirmed), routes this package plan to the Security Agent for per-package review, then dispatches one implementation change-group (the four allow-listed paths) with the checkpoint mandate, gates per Section 12, and the loop-vs-escalate rule in Section 14. Founder approval required: Yes for package start (recorded in this dispatch), for any flag flip, and for any future deploy; No for this local plan artifact.

## 23. Deletion disposition

N/A — this plan deletes, removes, hides, or quarantines nothing. State recorded as instructed: the stub `birthAgentDryRun` is NOT deleted; it is retained and evolved into the dry generator with the extended response shape, and the commented-out Express handler block inside `botMother.ts` is REPLACED by the real route implementation in `index.ts` (a comment block is not a code surface). The stub's `|| "agentic"` silent fallback is replaced by explicit 400 fail-closed behavior. Nothing is removed from the build.

## 24. Preserve artifact

Baseline commit `d7101a5c1e38fbe2cf60a7a55a3f576e00f7b3c9` (verified HEAD at dispatch start, unchanged) plus the earlier boundary SHAs in the satnamd chain: `563a89616a86804c6d197efe4fa312f608fb2ed7` (WP-BUILD-02 vault), `171043a` (WP-BUILD-01 CMAC), `c7c82f6` (fail-closed boot), `5ff48e3` (F-SEC-01), `b977e4c` (F-SEC-02), `6fcc14f` (initial adopt snapshot). The untracked `.bak-wp-build03-2026-09-28` / `.bak-vault-2026-09-28` snapshots remain (Standard D, never staged). No new preserve artifact is required because this package deletes nothing; the commit chain is the restore point per Section 13.

## 25. Commit evidence, mutation report, modality

Commit evidence: no commit (plan only). No code edit, git add/commit/push, install, or live contact ran in this session. Mutation report: no file in `C:\Users\ov1kn\satnamd` or `C:\Users\ov1kn\Documents\satnam-v0.2` was edited, added, or deleted; the sole writes are this plan artifact and the checkpoint file in the Company OS planning folder. Modality: text-only Tier 0; no vision model invoked.

## 26. Findability footer

File existence: this artifact exists at `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-build04-plan.md` (confirmed by successful write). Checkpoint exists at `...\checkpoint-wp-build04-plan-2026-09-28.md` (written FIRST, before any command; session id `wp-build04-plan-2026-09-28`, plan id `28-plan-n424-mfa-lnbits-removal`, childPids []). Grep round-trip: search for marker `WP-BUILD-04-PLAN-2026-09-28` in the plan folder returned a match in this file (marker line plus this footer line — one grep round-trip completed and recorded here). Amendment grep round-trip: search for marker `AMENDMENT-BUILD04-NIP98` in this file returned a match in the amendment record below (one grep round-trip completed and recorded here).

## 27. AMENDMENT-BUILD04-NIP98

AMENDMENT-BUILD04-NIP98 — date 2026-09-28; reason: verified route-contract defect — the plan required `motherNip98` inside the JSON body while the NIP-98 `payload` tag must equal SHA-256 of the exact body bytes sent (including the token), a self-referential cryptographic fixed point no client can satisfy; evidence: 30-iteration fixed-point search showing no convergence (`wp-build04-impl-report.md` §4) + register-identity parity (`git show ad39d7a:netlify/functions/register-identity.ts` — the preserved parity source carries the NIP-98 token in a request header and hashes a token-free body, which is why that pattern works); resolution: Option A — NIP-98 token transported in the dedicated `x-nostr-auth` header (`Nostr <base64>`) while keeping `requireBearer` on the `Authorization` header, `payload` tag hashes the body WITHOUT the token, verifier signature `verifyMotherNip98(token, requestUrl, method, rawBody)` UNCHANGED, exact register-identity parity stated in §5.1/5.2/5.3/5.4/§6/§12; verification design (kind 27235, sig, ±60s window, u/method/payload tags, fail-closed delegation rejection) and the dry-run-writes-nothing guarantee UNCHANGED; amended-by: Engineering-Lead; session `wp-build04-amend-2026-09-28`; plan marker WP-BUILD-04-PLAN-2026-09-28.

(End of file.)
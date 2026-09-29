---
type: plan
date: 2026-09-28
project: satnam-v0.2
status: ready-for-founder-decision
tags: [satnam, repair-group, pre-production, nfc, verifier, mock-removal, activation, mfa]
---

# REPAIR GROUP R1 — De-stub the two activation-path mocks (plan, no code edits)

Owner: Michael Ovsen. Plan id: `28-plan-n424-mfa-lnbits-removal` / session `wp-repair-r1-plan-2026-09-28`. Tree: `C:\Users\ov1kn\satnamd` at HEAD `1eef762b601fd42b759d9f9088b0e9e09a0baf58` (WP-BUILD-05), tracked tree clean. This document is a PLAN ONLY: no code was edited, no commit created, no push, no install, no live contact. `C:\Users\ov1kn\satnamd\.env` was never opened.

## 1. Objective

De-stub the two activation-path mocks that violate the founder's pre-production certification (`pre-production-build-declaration.md`, 2026-09-28, item 2: "a stub or mock that surfaces as the product is a DEFECT"): (1) the DEMO HMAC-SHA256 NTAG424 simulation in `src/lib/nfc/verifier.ts` wired into the product path at `src/index.ts:95` — every activation today authenticates via simulation, not a real card; and (2) the `generateMockAgentPubkey` fallback at `src/index.ts:107` and `src/index.ts:389-396` — a real signed capability gets bound to a fabricated sha256-of-sessionId identity when `agent_pubkey` is missing. Both are REPLACE-NOW items 1 and 2 in `wp-stub-mock-inventory.md` (priority order).

## 2. Scope

### Included

- `src/lib/nfc/verifier.ts` — delete the DEMO HMAC simulation; implement the REAL NTAG424 SUN verification contract already implemented in `src/lib/nfc/nfcIssuer.ts` (AES-128 K1 decrypt + CMAC K2 verify + monotonic counter), composed for the activation flow; fail-closed when the issuer subsystem is absent.
- `src/index.ts` — rework the `/agent/activate` route (lines 69-134) to the real SUN flow; replace the `agent_pubkey` fallback with a strict requirement; remove `generateMockAgentPubkey` (lines 389-396); remove the now-unused `createHash` import (line 3); add a module-scope vault handle so the activate route can reach the vault.
- Tests that cover activation (`tests/wp0*-*.test.ts`) — rewrite the simulation-asserting block in `tests/wp01-gate.test.ts`; add new fail-closed tests for activation.

### Explicitly excluded

- `paymentBroker.ts` LNbits mock dead-code removal and test-helper relocation — REPAIR GROUP R2.
- Scripts repair (`scripts/live-wp04-test.mjs`) and documentation repair (`package.json` description, `README.md`, `.env.example`) — REPAIR GROUP R3.
- CLINK rail build (pinned references clink 37c4f34, bridgelet 46ca819, Lightning.Pub c0bdc6d) — separate work package.
- Live enroll (`/bot-mother/birth` live path, AUTH-LIVE-ENROLL) — the 501 gate stays.
- Any deployment, migration execution, or production configuration change — out of scope for a plan; deploy requires a valid Founder Deployment Authorization.
- F-SEC-04 — stays out of R1; if it touches activation, it is handled in its own loop.
- `config.ts` — intentionally excluded (see residue note in section 4); the `SATNAMD_NFC_VERIFIER_KEY` boot requirement stays for R1.
- `src/lib/nfcIssuer.ts` — already real; imported, never modified.
- `src/lib/vault/` — already real; imported, never modified (the new verifier duck-types the vault surface it needs).

## 3. Evidence and inputs used

Read in full, read-only: `src/lib/nfc/verifier.ts` (60 lines), `src/index.ts` (654 lines), `src/lib/nfc/challenge.ts`, `src/lib/auth/pinVerifier.ts`, `src/lib/nfcIssuer.ts`, `src/lib/vault/index.ts`, `tests/wp01-gate.test.ts`, `tests/wp02-gate.test.ts`, `tests/wp06-fail-closed-boot.test.ts`, `tests/wp06-issuer-mounts.test.ts`, `tests/setup-env.ts`, `package.json`, `tsconfig.json`, plus the pre-production declaration and the stub-mock inventory in the planning folder. Never opened `.env`.

Grep round-trip (captured 2026-09-28, this session):

- `generateMockAgentPubkey` — live hits: `src/index.ts:107` (call site) and `src/index.ts:389` (definition). No test references it. Remaining hits are untracked `.bak-*` recovery files, not live source.
- DEMO HMAC markers (`demo simulation`, `HMAC-SHA256`, `createHmac`) — live hits: `src/lib/nfc/verifier.ts:1` (createHmac import), `:5` ("demo simulation"), `:13` (HMAC-SHA256), `:41` (createHmac usage); `tests/wp01-gate.test.ts:8` (import) and `:55` (usage). Documentation hits (R3 scope): `README.md:56`, `.env.example:15`.

Boundary SHAs (preserve artifacts, stated in section 13): baseline HEAD `1eef762b601fd42b759d9f9088b0e9e09a0baf58`; earlier boundaries `f196bb8` (WP-BUILD-04), `d7101a5` (WP-BUILD-03), `563a896` (WP-BUILD-02), `171043a` (WP-BUILD-01), `c7c82f6` (F-SEC-03), `5ff48e3` (F-SEC-01), `b977e4c` (F-SEC-02), `6fcc14f` (initial adopt-from-disk snapshot). Note: `b977e4c` (F-SEC-02) removed the earlier demo tag-response generator but the verifier simulation and `generateMockAgentPubkey` survived as residue — that residue is what R1 removes.

## 4. Findings (why these are defects under the declaration)

- The verifier module accepts any `tagResponse` equal to `HMAC-SHA256(challengeHex, SATNAMD_NFC_VERIFIER_KEY)` — the "card" is the shared secret itself, no hardware involved. It is wired at `src/index.ts:95` on the primary auth path (NFC tap + PIN → capability). Every activation today authenticates via simulation. Direct conflict with declaration item 2.
- `generateMockAgentPubkey(ch.sessionId)` fabricates `sha256(sessionId)` when `agent_pubkey` is absent or not hex64, and that fabricated key is bound into a REAL signed capability (`issueCapability` with `signFn: signPayload`) and published as a session-grant event (kind 30079) carrying the fake pubkey. Direct conflict with declaration item 2.
- The real primitives already exist in `src/lib/nfc/nfcIssuer.ts` (real AES-CMAC RFC 4493 derivation, real K1 decrypt of `p`, real K2 CMAC verify of `c` with genuine NTAG424 constants, real monotonic counter via `vault.advanceCounter`, real bounded-memory rate limiter) and are already mounted at `/api/nfc/scan` behind `SATNAMD_ENABLE_ISSUER=true`. The repair is a rewire, not a rebuild.
- Residue note (out of R1 scope): `config.ts` still requires `SATNAMD_NFC_VERIFIER_KEY` at boot (F-SEC-03) because `config.ts` is excluded from this group's allow-list. After R1 the variable is required-but-unused by verification. The removal of that requirement, plus the `README.md`/`.env.example` claims about the HMAC simulation, belong to R3 documentation/config repair. This residue is stated, not silently accepted: it is a stale config claim, not a mock on the auth path.

## 5. File allow-list (strict) with justification

1. `C:\Users\ov1kn\satnamd\src\lib\nfc\verifier.ts` — REQUIRED. This is the DEMO HMAC simulation module itself (60 lines). It is deleted-from-repo and replaced with the real SUN verification contract.
2. `C:\Users\ov1kn\satnamd\src\index.ts` — REQUIRED. Activation route wiring (lines 69-134), the `generateMockAgentPubkey` call site (line 107) and definition (lines 389-396), the unused `createHash` import (line 3), and the module-scope vault handle. No other file contains the wiring to fix.
3. `C:\Users\ov1kn\satnamd\tests\wp01-gate.test.ts` — REQUIRED. Contains the "NFC dynamic verifier (NTAG 424 simulation)" block (lines 52-71) that asserts the simulation behavior, plus the `createHmac` import (line 8). Both must be replaced with real-SUN assertions.
4. `C:\Users\ov1kn\satnamd\tests\wp06-activation-fail-closed.test.ts` — REQUIRED (new file). Adds the HTTP-level fail-closed activation tests (no-hardware-activation-refused; missing/malformed-agent-pubkey-rejected; real-SUN accept binds only the supplied pubkey). Kept as a NEW file, not appended to `wp06-issuer-mounts.test.ts` (690 lines, tightly scoped to issuer routes), so R1's diff stays one reviewable change-group (LRN-2026-204). It reuses the spawn-harness pattern and the vector-level `p`/`c` simulator already proven in `wp06-issuer-mounts.test.ts:43-58`.
5. Unchanged and untouched: `src/lib/nfcIssuer.ts`, `src/lib/vault/**`, `src/lib/nfc/challenge.ts`, `src/lib/auth/pinVerifier.ts`, `src/lib/config.ts`, `src/lib/capability.ts`, `src/lib/registrar.ts`, `package.json`, `tests/setup-env.ts`, `tests/wp06-fail-closed-boot.test.ts` (stays green: `config.ts` still enforces the verifier-key boot secret).

## 6. Replacement design (verbatim)

### 6A. `src/lib/nfc/verifier.ts` — real SUN verification, delete-from-repo the DEMO HMAC simulation

The module becomes the single NFC-verification surface for activation, composing the REAL contract from `nfcIssuer.ts`. It no longer imports `node:crypto` `createHmac`, no longer reads `config`, no longer holds any verifier key, and never simulates a card. The old `VerifyResult` type, `getVerifierKeyHex`, and the `Ntag424Verifier` demo object are deleted.

```ts
/**
 * NTAG 424 Dynamic Crypto Verifier — REAL SUN verification.
 *
 * Real contract (implemented in src/lib/nfc/nfcIssuer.ts, unchanged):
 *   K1 AES-128 ECB decrypt of p  -> [0xc7][UID 7B][counter 3B BE];
 *   K2 CMAC over the decrypted plain, first 8 bytes compared constant-time
 *   against c (genuine NTAG424 constants);
 *   monotonic counter advance in the vault rejects replays.
 *
 * Fail-closed: no issuer key, no provisioned card, invalid format, MAC mismatch,
 * or stale counter -> { ok: false } with a fixed reason. Never simulates a card.
 * Never accepts a static UID, static URL, or boolean string.
 */
import { parseScanPayload, verifyScanMac, deriveCardId } from "../nfcIssuer.js";

export type SunActivationResult =
  | { ok: true; cardId: string; uidHex: string; ctr: number; lastCtr: number }
  | { ok: false; reason:
      | "issuer_not_ready" | "issuer_not_initialized" | "issuer_revoked"
      | "bad_len" | "bad_format" | "marker" | "uid"
      | "card_not_provisioned" | "card_revoked"
      | "cmac_mismatch" | "stale_replay" | "counter_failed" };

/** Structural (duck-typed) vault surface — the real Vault satisfies this. */
export type SunVault = {
  loadIssuerKey(): Promise<{ ok: true; key: Uint8Array; ver: number } | { ok: false; reason: string }>;
  getCounterState(id: string): Promise<{ lastCtr: number; version: number; state: string; uid: string } | null>;
  advanceCounter(id: string, nextCtr: number): Promise<{ ok: true; value: number } | { ok: false; reason: "stale" | "not_found" | "invalid" | "unseal_failed" }>;
};

export async function verifySunActivation(vault: SunVault, pHex: string, cHex: string): Promise<SunActivationResult> {
  const issuerRes = await vault.loadIssuerKey();
  if (!issuerRes.ok) {
    return { ok: false, reason: issuerRes.reason === "revoked" ? "issuer_revoked" : "issuer_not_initialized" };
  }
  const parsed = parseScanPayload(issuerRes.key, pHex);
  if (!parsed.ok) return { ok: false, reason: parsed.reason }; // bad_len | bad_format | marker | uid
  const uidHex = Buffer.from(parsed.uid).toString("hex");
  const cardId = deriveCardId(issuerRes.key, parsed.uid);
  const state = await vault.getCounterState(cardId);
  if (!state) return { ok: false, reason: "card_not_provisioned" };
  if (state.state !== "configured") return { ok: false, reason: "card_revoked" };
  const mac = verifyScanMac(issuerRes.key, state.version, parsed.uid, parsed.plain, cHex);
  if (!mac.ok) return { ok: false, reason: mac.reason }; // cmac_mismatch
  const adv = await vault.advanceCounter(cardId, parsed.ctr);
  if (!adv.ok) return { ok: false, reason: adv.reason === "stale" ? "stale_replay" : "counter_failed" };
  return { ok: true, cardId, uidHex, ctr: parsed.ctr, lastCtr: adv.value };
}
```

The route (6B) maps result reasons to HTTP codes and owns rate limiting.

### 6B. `src/index.ts` — `/agent/activate` rework, strict agent identity, removals

Top of file: keep `import { initVault } from "./lib/vault/index.js";` and add a module-scope vault handle:

```ts
import { initVault, type Vault } from "./lib/vault/index.js";
// module-scope handle so /agent/activate can reach the vault; assigned in main() after initVault.
let vault: Vault | null = null;
```

Import the new verifier (replacing the `verifyNfcResponse` import at line 6) and keep the real issuer imports already at line 16 (`parseScanPayload` is not needed by the route anymore — the sequence lives in the verifier; keep `issuerRateLimiter`):

```ts
import { verifySunActivation } from "./lib/nfc/verifier.js";
```

In `main()`, right after `const vault = await initVault();` (line 399), assign the handle:

```ts
async function main() {
  const vaultInstance = await initVault();
  vault = vaultInstance;
```

`/agent/activate` (replaces lines 69-134):

```ts
// POST /agent/activate — NFC (real NTAG424 SUN) + PIN → capability
// Body: { challengeId, p, c, pin, agent_pubkey, providerAllowlist, relayAllowlist, max_sats, max_payments, allowedKinds }
// p = 32-hex encrypted PICCData; c = 16-hex SUN MAC. The demo-era tagResponse
// (HMAC-SHA256 simulation) is REJECTED — no simulation path exists.
app.post("/agent/activate", requireBearer, async (req, res) => {
  const { challengeId, p, c, pin, agent_pubkey, providerAllowlist, relayAllowlist, max_sats, max_payments, allowedKinds, tagResponse } = req.body ?? {};

  if (!challengeId || typeof challengeId !== "string") {
    return res.status(400).json({ ok: false, error: "missing_challengeId" });
  }
  if (tagResponse !== undefined) {
    // Explicit fail-closed marker for the demo-era field; it can never authenticate.
    return res.status(400).json({ ok: false, error: "invalid_p", reason: "demo_tagResponse_rejected" });
  }
  if (typeof p !== "string" || !/^[0-9a-f]{32}$/.test(p)) {
    return res.status(400).json({ ok: false, error: "invalid_p", reason: "p_32hex_required" });
  }
  if (typeof c !== "string" || !/^[0-9a-f]{16}$/.test(c)) {
    return res.status(400).json({ ok: false, error: "invalid_c", reason: "c_16hex_required" });
  }
  if (!pin || typeof pin !== "string") {
    return res.status(400).json({ ok: false, error: "missing_pin" });
  }

  const challenge = getChallenge(challengeId);
  if (!challenge) {
    return res.status(400).json({ ok: false, error: "stale", reason: "challenge_not_found_or_expired" });
  }
  const consumed = consumeChallenge(challengeId);
  if ("error" in consumed) {
    const reason = consumed.error === "stale" ? "stale: challenge already used (replay)" : consumed.error;
    return res.status(400).json({ ok: false, error: "stale", reason, details: consumed.error });
  }
  const ch = consumed as { challengeHex: string; sessionId: string };

  // REAL NTAG424 SUN verification — never a simulation.
  if (!vault) {
    return res.status(503).json({ ok: false, error: "nfc_failed", reason: "issuer_not_ready" });
  }
  const sun = await verifySunActivation(vault, p, c);
  if (!sun.ok) {
    const status =
      sun.reason === "issuer_not_ready" || sun.reason === "issuer_not_initialized" || sun.reason === "issuer_revoked" ? 503 :
      sun.reason === "card_not_provisioned" ? 404 :
      sun.reason === "card_revoked" ? 403 :
      sun.reason === "stale_replay" ? 409 :
      sun.reason === "counter_failed" ? 500 : 401;
    console.log(`[nfc] activate SUN fail reason=${sun.reason}`);
    return res.status(status).json({ ok: false, error: "nfc_failed", reason: sun.reason });
  }
  // Per-card rate limit (task-fixed 10/min) after identity derivation, before PIN.
  const rl = issuerRateLimiter.check(`activate:${sun.cardId}`);
  if (!rl.ok) {
    return res.status(429).json({ ok: false, error: "rate_limited", reason: "rate_limited", retryAfterMs: rl.retryAfterMs });
  }
  console.log(`[nfc] activate SUN ok cardId=${sun.cardId.slice(0, 8)}... ctr=${sun.lastCtr}`);

  const bucketKey = `${req.ip ?? "unknown"}:${ch.sessionId}`;
  const pinRes = await verifyPin(pin, bucketKey);
  if (!pinRes.ok) {
    const status = pinRes.reason === "rate_limited" ? 429 : 401;
    return res.status(status).json({ ok: false, error: "pin_failed", reason: pinRes.reason, retryAfterMs: pinRes.retryAfterMs, attemptsLeft: pinRes.attemptsLeft });
  }

  // STRICT agent identity — no fabricated fallback, ever.
  const agentPubkey = typeof agent_pubkey === "string" && /^[0-9a-f]{64}$/.test(agent_pubkey) ? agent_pubkey.toLowerCase() : null;
  if (!agentPubkey) {
    return res.status(400).json({ ok: false, error: "invalid_agent_pubkey", reason: "hex64_agent_pubkey_required" });
  }

  const cap = issueCapability({
    agent_pubkey: agentPubkey,
    audience: "hermes-desktop",
    providerAllowlist: Array.isArray(providerAllowlist) ? providerAllowlist : [],
    relayAllowlist: Array.isArray(relayAllowlist) ? relayAllowlist : ["wss://relay.openagents.casa"],
    max_sats: typeof max_sats === "number" ? Math.min(max_sats, 100000) : 500,
    max_payments: typeof max_payments === "number" ? Math.min(max_payments, 10) : 1,
    registrar_pubkey: getRegistrarPubkey(),
    signFn: signPayload,
    sessionId: ch.sessionId,
    allowedKinds: Array.isArray(allowedKinds) ? allowedKinds : undefined,
  });

  void publishSession(cap).then((r) => {
    console.log(`[strfry] session publish result ok=${r.ok} relay=${r.relay}${r.ok ? "" : ` reason=${(r as { reason: string }).reason}`}`);
  }).catch((e) => {
    console.log(`[strfry] session publish threw ${(e as Error).message}`);
  });

  res.json({
    ok: true,
    capability: cap,
    capability_redacted: redactForLog(cap),
  });
});
```

Removals: `generateMockAgentPubkey` (lines 389-396) — deleted from the repo, never replaced. The `createHash` import (line 3) — deleted (its only use was inside `generateMockAgentPubkey`).

Missing/mismatched semantics, stated precisely: missing or malformed `agent_pubkey` → 400 `invalid_agent_pubkey` (implemented in R1). Identity mismatch against an authenticated caller identity → 403: that rule already exists at the sign-time binding (`/agent/sign` proxy path returns 403 `CLIENT_IDENTITY_MISMATCH` via `authorizeProxySigningRequest`); activation itself has no second identity source to compare against today, so R1 does not invent one. No fabricated identity ever binds to a signed capability, at activation or at sign time.

### 6C. Tests (verbatim acceptance behavior)

`tests/wp01-gate.test.ts` — replace the `NFC dynamic verifier (NTAG 424 simulation)` describe block (lines 52-71) with real-SUN unit tests against the new `verifySunActivation`, using the vector-level simulator pattern already proven in `wp06-issuer-mounts.test.ts:43-58` (build a valid `p`/`c` for a known issuer key; assert accept, flipped-`c` cmac_mismatch, malformed lengths, and fail-closed reasons). Remove the `createHmac` import (line 8). The PIN and capability describe blocks stay unchanged.

`tests/wp06-activation-fail-closed.test.ts` — NEW file, HTTP level, reusing the spawn-harness pattern from `wp06-issuer-mounts.test.ts` (temp vault root, synthetic secrets, explicit env overrides, free port):

1. "no hardware: activation refuses when the issuer subsystem is absent" — daemon spawned WITHOUT `SATNAMD_ENABLE_ISSUER` (default off) and an unseeded vault; `POST /agent/activate` with a valid vector `p`/`c`, correct PIN, and a valid hex64 `agent_pubkey` → status 503, `error: nfc_failed`, `reason: issuer_not_initialized`; assert no capability was issued (`GET /capability/:sessionId` → 404 or equivalent) and the response contains no capability object.
2. "missing agent_pubkey is rejected; no capability is issued" — daemon with issuer enabled + seeded issuer key + provisioned card; valid `p`/`c` + correct PIN, NO `agent_pubkey` → status 400 `invalid_agent_pubkey`; malformed (non-hex64) `agent_pubkey` → status 400 `invalid_agent_pubkey`; assert no capability issued in both cases.
3. "real SUN accept binds the capability ONLY to the supplied pubkey" — same seeded setup; valid `p`/`c` + correct PIN + `agent_pubkey` = a fixed hex64 string → status 200, `capability.agent_pubkey` equals the supplied pubkey, and the capability's pubkey is NOT `sha256(sessionId)` of any session.
4. "demo-era tagResponse field is rejected" — body with `tagResponse` (and no `p`/`c`) → status 400, `reason: demo_tagResponse_rejected`.
5. "replayed p/c after a successful activation returns 409 stale" — second use of the same `p`/`c` (same counter) → 409 `stale_replay`.
6. "tampered c returns 401 cmac_mismatch" — flipped one hex char of `c` → 401 `nfc_failed` `cmac_mismatch`.

## 7. Acceptance criteria (per step, with exact commands)

Every criterion is verifiable and falsifiable, and every claim below traces to repository evidence in this session's checkpoint (`checkpoint-wp-repair-r1-plan-2026-09-28.md`).

Implementation step (Implementation Agent):

- AC-1: `npm run type-check` exits 0 (tsc 0 errors) with the new verifier, the reworked route, and the updated tests compiling.
- AC-2: `npm test` (full vitest run) is green, including the rewritten `wp01-gate.test.ts` and the new `tests/wp06-activation-fail-closed.test.ts`.
- AC-3: `npx vitest run tests/wp06-activation-fail-closed.test.ts` passes — this is the no-hardware-activation-refused test (criterion 1) and the missing-agent-pubkey-rejected test (criterion 2) by name.
- AC-4: grep zero in live source: `rg -n "generateMockAgentPubkey" src tests scripts bin` exits 1 (no matches) — the function and its call site are gone.
- AC-5: grep zero in live source: `rg -n "demo simulation|HMAC-SHA256" src tests` exits 1 (no matches) — the DEMO HMAC simulation and its test assertions are gone. (Documentation hits at `README.md:56` and `.env.example:15` are R3 scope and are excluded from this criterion; the criterion is scoped to live source.)
- AC-6: no capability is ever issued without both a real SUN pass AND a present, hex64 `agent_pubkey` — asserted by tests 1, 2, 4 of section 6C (fail-closed paths) and test 3 (binding proof).

QA step (Test & QA Agent):

- AC-7: QA Verification Report reproduces AC-1 through AC-5 from a clean checkout of the R1 change-group and records the exact command outputs and exit codes.

Security re-review step (Security Agent):

- AC-8: Security re-review confirms: no secrets in logs (log lines are value-free, fixed-reason whitelist: `[nfc] activate SUN ok cardId=<8>... ctr=<n>` and `[nfc] activate SUN fail reason=<reason>`); no simulation path remains reachable; the `tagResponse` field is rejected; the fabricated-identity path is gone.

## 8. Test plan summary

Unit: `wp01-gate.test.ts` verifier block rewritten to the real SUN contract (vector-level accept/reject). HTTP: new `wp06-activation-fail-closed.test.ts` with the six behaviors in section 6C, exercising the daemon end-to-end against a temp vault. Regression: full `npm test` must stay green, including `wp06-fail-closed-boot.test.ts` (unchanged — `config.ts` still requires `SATNAMD_NFC_VERIFIER_KEY`; this file does not reference the verifier module). `wp06-issuer-mounts.test.ts` is untouched and proves the real SUN primitives continue to pass.

## 9. Security-review triggers

This plan is security-sensitive (authentication path, crypto verification, identity binding) and is routed for Security Agent plan review BEFORE implementation and Security re-review AFTER QA, per the declaration's repair obligation. Triggers: authentication and capability binding; AES-CMAC SUN cryptography; rejection codes on an auth endpoint; no new dependency (reuses pinned `@noble/ciphers` 2.1.1 already in `package.json`); no lockfile change; no CI/CD change.

Design note flagged for the Security review (`[REQUIRES VERIFICATION]`, LRN-2026-153): the deployed SUN contract in `nfcIssuer.ts` MACs the decrypted PICCData (UID || counter) with K2 — it does not bind the server challenge inside the MAC. Replay protection is therefore the monotonic counter (vault `advanceCounter` rejects stale counters) plus the single-use server challenge consumption retained in the route. Fail-closed default stands regardless: format checks, MAC verify, counter monotonicity, and single-use challenge — never a simulation. The Security review decides whether challenge-in-MAC binding must be added before hardware integration; if that decision surfaces a residual High, the plan escalates per section 12.

## 10. Data, tenant, privacy, and integration impact

- No new data collection; no PII; no payment data; no tenant model change.
- The `/agent/activate` request contract changes (see section 12, decision 1): the demo-era `tagResponse` field is rejected and replaced by `p` (32-hex) and `c` (16-hex). The Hermes caller must be updated to send real SUN fields; until then activation refuses — by design.
- The session-grant event (kind 30079) now always carries the caller-supplied verified pubkey — never a fabricated hash-of-session identity.
- Vault data (issuer key, card counters, card profiles) is read and advanced by the activation path for the first time; the vault module itself is unchanged and its custody/revoke semantics are preserved.

## 11. Deletion disposition (stated)

The DEMO HMAC simulation in `src/lib/nfc/verifier.ts` and `generateMockAgentPubkey` in `src/index.ts` are **delete-from-repo**: removed from the source tree entirely, not excluded from build, not gated behind auth, not hidden from navigation, not commented out. Nothing that simulates a card or fabricates an identity survives in any form in live source. (Per LRN-2026-071: this is the chosen disposition; where wording could be read destructively, the meaning is unambiguous — the code is deleted, and recovery is guaranteed by the preserve artifact in section 13.)

## 12. Loop-vs-escalate call

Loop (standard repair, no founder gate needed): deleting the two mocks, wiring the real SUN contract, the fail-closed refusal codes, and the test updates are exactly the declaration's repair loop (Engineering-Lead plan -> Security plan review -> Implementation -> QA -> Security re-review, boundary commit at passed gates).

ESCALATE — three founder decisions are required BEFORE implementation (each with recommendation):

1. `/agent/activate` request contract change. The demo-era `tagResponse` field is rejected; the route now requires real SUN fields `p` (32-hex) and `c` (16-hex), matching what a physical NTAG424 tag produces and what the already-real `/api/nfc/scan` contract consumes. Options: (a) accept the contract change and update the Hermes caller to send `p`/`c` — recommended, it is the only honest path; (b) keep `tagResponse` as an accepted alias — not recommended, it keeps a simulation-shaped field on the product path. Security/risk implication: (a) closes the simulation; (b) leaves a stub-shaped surface.
2. New operational dependency and gate: successful activation now requires the issuer subsystem — `SATNAMD_ENABLE_ISSUER=true` (so `/nfc/issuer/init` and `/nfc/provision` are mounted), an initialized issuer key in the vault, and a provisioned card with counter state. When absent, activation refuses fail-closed with clear codes (503 `issuer_not_initialized`, 404 `card_not_provisioned`, 403 `card_revoked`, 409 `stale_replay`, 401 `cmac_mismatch`). The dependency on `SATNAMD_ENABLE_ISSUER` is named and the gate is this: no issuer state, no activation — never a simulation. Options: (a) accept the gate — recommended, this is the declaration's fail-closed posture; (b) keep activation usable without the issuer — not possible honestly, that is the mock being repaired.
3. Product consequence pending hardware authorization: physical NTAG424 tag hardware is an EXTERNAL-LIVE-CONTACT boundary not yet authorized (declaration item 3). Until the founder authorizes hardware provisioning, `/agent/activate` cannot succeed for any real card — it refuses with clear codes. Options: (a) run with the issuer path enabled and provision hardware when authorized — recommended; (b) leave activation closed until the hardware authorization — also fail-closed and acceptable; either way, no simulation is re-enabled. Cost/token implication: none for (b); hardware provisioning is a physical-world step for (a), out of this package.

What happens if deferred: the two mocks remain live on the production-shaped auth path, directly violating the founder's 2026-09-28 certification, and every activation continues to authenticate via simulation.

Blocked section pending these decisions: the transition of `/agent/activate` to `Ready for Implementation`. The plan itself is complete.

Escalation triggers carried forward: architecture change (the contract change in decision 1) and the new operational dependency (decision 2) are already escalated above. Any scope growth, any new dependency beyond pinned `@noble/ciphers`, or any residual High finding from Security review escalates to the founder with a recommendation.

## 13. Preserve-before-delete artifact (stated)

Before any R1 edit, the entire tree exists at baseline commit `1eef762b601fd42b759d9f9088b0e9e09a0baf58` (HEAD, WP-BUILD-05) — this commit IS the preserve artifact for every deletion in R1; it was created before this plan and before any R1 change. Earlier boundary SHAs retained for full recovery of any intermediate state: `f196bb8` (WP-BUILD-04), `d7101a5` (WP-BUILD-03), `563a896` (WP-BUILD-02), `171043a` (WP-BUILD-01), `c7c82f6` (F-SEC-03), `5ff48e3` (F-SEC-01), `b977e4c` (F-SEC-02), `6fcc14f` (initial adopt-from-disk snapshot). No new `.bak-*` file is required for R1 — the git baseline satisfies LRN-2026-071 (a wrong disposition interpretation remains recoverable by `git checkout 1eef762 -- src/lib/nfc/verifier.ts src/index.ts tests/`). Existing untracked `.bak-*` files in the tree are unrelated to R1 and are left untouched (Standard D prunes them at close-out).

## 14. Migration and rollback requirements

- No database or schema migration. The vault's issuer key, card counters, and card profiles are unchanged formats.
- Rollback: restore the baseline for the three touched paths (`git checkout 1eef762 -- src/lib/nfc/verifier.ts src/index.ts tests/wp01-gate.test.ts`) and delete the new test file; `npm run type-check` and `npm test` must be green after rollback.
- No data backfill; the counter state advances only on real SUN passes.

## 15. Observability and health-check requirements

- Log lines are value-free and whitelist-shaped (fixed reasons, 8-char prefixes): `[nfc] activate SUN ok cardId=<8>... ctr=<n>` and `[nfc] activate SUN fail reason=<reason>`. No `p`, `c`, challenge, pin, pubkey, or key material is ever logged.
- `/health` unchanged. The issuer routes (`/api/nfc/scan`) are untouched and remain the independent scan path.

## 16. Deployment requirement and authorization need

None for this plan. R1 is a local change-group committed at its passed gate under the Work-Package Commit Rule (Standard 9), referencing plan id `28-plan-n424-mfa-lnbits-removal`. Any future deployment of R1 requires a valid Founder Deployment Authorization matching the exact artifact, environment, scope, and window; deployment is explicitly out of scope here.

## 17. Work breakdown, routing, and sequencing

1. Engineering Lead (this plan) — COMPLETE for planning; awaits the three founder decisions in section 12.
2. Security Agent — plan review of section 6 design and section 9 note; verdict (no residual High expected; if found, escalate per section 12).
3. Implementation Agent — ONE change-group (LRN-2026-204): `verifier.ts` rewrite; `index.ts` route rework + removals + vault handle; `wp01-gate.test.ts` rewrite; new `wp06-activation-fail-closed.test.ts`. Checkpoint file mandated in its brief; no commits mid-group.
4. Test & QA Agent — run AC-1..AC-5 verbatim; QA Verification Report with command outputs and exit codes.
5. Security Agent — re-review (AC-8).
6. Engineering Lead — confirm the released work matches this plan; boundary commit at passed gate (or founder gate record).
7. Repository Steward — durable records at founder-directed close-out (Standard E); not for R1 commit.

Sequencing is strictly linear 1→2→3→4→5→6; no parallel edits on the same files.

## 18. Recommended next action

Founder: answer the three numbered decisions in section 12 (recommended: accept all three), then route this plan to Security Agent plan review, then to Implementation. No code is edited, committed, pushed, or installed by this plan.

## 19. Footer findability (this plan)

- File exists: `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-repair-r1-plan.md` — written 2026-09-28.
- Grep round-trip (one): `generateMockAgentPubkey` and `demo simulation|HMAC-SHA256` hits in live source were captured before writing this plan (section 3) and are the acceptance baseline for AC-4/AC-5; the checkpoint records the session state at each step.
- Commit evidence: none — plan only, no commit created (per task instruction and Standard 9: no mid-turn commits).
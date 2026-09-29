---
type: plan
date: 2026-09-28
project: satnam-v0.2
status: active
tags: [satnam, fix-plan, f-sec-01, f-sec-02, f-sec-03, fail-closed, mfa, lnbits-removal, n424]
---

# WP FIX PLAN 2026-09-28 — Three verified High-severity defects (F-SEC-01/02/03), bounded change-groups

Marker: WP-FIX-PLAN-2026-09-28.

Checkpoint line quoted per instruction: `- session id: wp-fix-plan-2026-09-28`.

## 1. Objective

Convert three verified High-severity defects from the satnamd security assessment into three bounded, verbatim-executable change-groups that Implementation, QA, and Security can run in later loop steps. Plan only in this dispatch. No code changes, no commit, no push, no install, no live contact, and no access to `C:\Users\ov1kn\satnamd\.env` occur here.

- Group 1 — F-SEC-02: delete the demo mock tag response and its generator.
- Group 2 — F-SEC-01: fail-closed pay — refuse when no rail is configured.
- Group 3 — F-SEC-03: fail-closed boot — missing or placeholder critical secrets stop the daemon.

The mock-elimination list in `dry-run-correction-addendum.md` (read in full) is the governing scope. LNbits is being removed, not hardened; CLINK is the replacement rail but is not wired yet, so pay refuses until then.

## 2. Inputs used

- `dry-run-correction-addendum.md` (read in full, 46 lines) — governing scope; mock-elimination list maps to the three findings.
- `wp-satnamd-sec-assessment.md` (read in full, 183 lines; findings at lines 83, 85, 87; blocker narrative lines 11-25) — findings ledger, minimum verifications, VPS deploy conditions.
- On-disk confirmation reads in `C:\Users\ov1kn\satnamd`: `src\index.ts` (lines 1-110, 340-412), `src\lib\paymentBroker.ts` (lines 1-200, 200-299, 300-458), `src\lib\config.ts` (full, 34 lines), `src\lib\nfc\verifier.ts` (full, 70 lines), `src\lib\registrar.ts` (full, 75 lines), `package.json` (42 lines), `tsconfig.json` (21 lines), `tests\wp01-gate.test.ts` (145 lines), `tests\wp04-payment-broker.test.ts` (192 lines), `scripts\mock-nfc-tap.ts` (11 lines), `scripts\mock-lnbits.ts` (69 lines).
- Read-only git queries on `C:\Users\ov1kn\satnamd`: `git rev-parse HEAD` = `6fcc14f6d98d14c0aa4b8eb95f403e0c55185e37`; `git status --porcelain` = empty (clean tree).
- `.env` was never opened, printed, or copied. Log files were never opened.

## 3. Assumptions and claims requiring verification

1. The security assessment baselines are accurate and are extended, not re-proved (assessment Section 13). Defect records were confirmed on disk by reading the cited lines; they match the findings.
2. The `.env` file at the tree root is treated as present but unread; Group 3's fail-closed boot makes the test suite independent of `.env` content via a vitest setup file (dotenv never overrides an already-present env key), so no `.env` access is ever needed.
3. `[REQUIRES VERIFICATION]` — typecheck was never run in the baselines (assessment Section 14). `tsc --noEmit` is a gate for every group and will surface any latent issue at Implementation time.
4. `[REQUIRES VERIFICATION]` — `node --import tsx src/index.ts` is the boot command used by the new wp06 boot test; tsx ^4.20.3 in devDependencies supports `--import tsx`. The boot test itself verifies this.
5. No dependency addition is required by any group (confirmed against `package.json` lines 18-28). The only new files are vitest test infrastructure (`vitest.config.ts`, `tests/setup-env.ts`, `tests/wp06-fail-closed-boot.test.ts`) which use the already-present vitest devDependency. If any group discovers it needs a new package, that group is escalated to the founder before proceeding.
6. `scripts\mock-lnbits.ts` is standalone (imports only express, node:crypto, bolt11) and is not part of any group. It is an LNbits-removal artifact belonging to the CLINK wiring group.

## 4. Preserve artifact and deletion disposition

- Preserve baseline (LRN-2026-071/080): satnamd commit `6fcc14f6d98d14c0aa4b8eb95f403e0c55185e37` (confirmed HEAD) plus the current working tree (confirmed clean via `git status --porcelain` empty). Full SHA stated. Before any edit, Implementation confirms `git status --porcelain` is still empty and HEAD is still `6fcc14f6d98d14c0aa4b8eb95f403e0c55185e37`; any drift is reported before proceeding.
- Deletion disposition, Group 1 (F-SEC-02): **delete-from-repo** for the generator code — the `generateMockTagResponse` export in `src\lib\nfc\verifier.ts`, the `_demo_mockTagResponse` and `_demo_note` fields in `src\index.ts`, and the `scripts\mock-nfc-tap.ts` file whose sole purpose is to call the deleted generator. Not hidden, not excluded from build, not gated behind a flag — removed from the repository. Recoverable from the preserve baseline commit.
- No other deletion occurs in any group.

## 5. Commit evidence (this dispatch)

No commit was created. No `git add`, commit, remote, or push ran in this dispatch. The only writes are this plan and the checkpoint file in the planning folder. Boundary commits happen at each Implementation group gate under the Work-Package Commit Rule.

## 6. Sequencing and routing

Dispatch order is strictly sequential — no parallel dispatches touch the same files:

```text
Dispatch 1 (Group 1, F-SEC-02) -> gate (tsc 0, wp01 green, grep zero) -> boundary commit
Dispatch 2 (Group 2, F-SEC-01) -> gate (tsc 0, wp04 green, grep zero) -> boundary commit
Dispatch 3 (Group 3, F-SEC-03) -> gate (tsc 0, full suite green, wp06 boot proof) -> boundary commit
Then: Test & QA verification report -> Security Agent re-review -> founder on deploy/CLINK items.
```

Rationale: `src\lib\nfc\verifier.ts` is touched by Group 1 (delete generator) and Group 3 (ephemeral removal) in non-overlapping regions; Group 3's instructions are written against the post-Group-1 file state. `tests\wp01-gate.test.ts` (Group 1) and `tests\wp04-payment-broker.test.ts` (Group 2) are distinct files. `src\index.ts` is touched by Group 1 only; the pay route (lines 356-373) requires no edit (see Group 2 note).

---

# GROUP 1 — F-SEC-02: delete demo mock tag response and generator

## 1.1 Objective

The `/agent/nfc-challenge` response must contain only real challenge data. The `_demo_mockTagResponse` field (computed with the configured verifier key) and its generator are deleted so no verifier-key material can reach any response. Deletion disposition: delete-from-repo (Section 4).

## 1.2 Evidence confirmed on disk

- `src\index.ts` lines 6, 58-60 (import + `_demo_mockTagResponse` / `_demo_note` fields in the challenge response).
- `src\lib\nfc\verifier.ts` lines 17-18 (comment), 31-35 (exported generator), 50 (internal use), 67 (object member).
- `scripts\mock-nfc-tap.ts` lines 3, 10 (imports and calls the generator; sole purpose is fabricating a valid tag response).
- `tests\wp01-gate.test.ts` lines 9, 54 (imports and calls the generator in a test).

## 1.3 File allow-list (strict — no other files)

1. `src\index.ts`
2. `src\lib\nfc\verifier.ts`
3. `tests\wp01-gate.test.ts`
4. `scripts\mock-nfc-tap.ts` (deletion)

## 1.4 Verbatim edit steps

Step 1.4.1 — `src\lib\nfc\verifier.ts`, header comment (lines 16-18). Replace:

```ts
 *
 * Helper: generateMockTagResponse(challengeHex) is exposed for `scripts/mock-nfc-tap.ts` and tests.
 */
```

with:

```ts
 */
```

Step 1.4.2 — `src\lib\nfc\verifier.ts`, delete the exported generator (lines 31-35). Delete exactly:

```ts
export function generateMockTagResponse(challengeHex: string, keyHex?: string): string {
  const k = keyHex ?? getVerifierKeyHex();
  const key = Buffer.from(k, "hex");
  return createHmac("sha256", key).update(challengeHex, "hex").digest("hex");
}
```

Step 1.4.3 — `src\lib\nfc\verifier.ts`, internal verification computation (line 50). Replace:

```ts
  const expected = generateMockTagResponse(challengeHex, keyHex);
```

with:

```ts
  const k = keyHex ?? getVerifierKeyHex();
  const expected = createHmac("sha256", Buffer.from(k, "hex")).update(challengeHex, "hex").digest("hex");
```

(Do not touch `verifyNfcResponse` otherwise; its verification computation is real logic and must remain.)

Step 1.4.4 — `src\lib\nfc\verifier.ts`, `Ntag424Verifier` object (line 67). Replace:

```ts
export const Ntag424Verifier = {
  generateMockTagResponse,
  verifyNfcResponse,
```

with:

```ts
export const Ntag424Verifier = {
  verifyNfcResponse,
```

Step 1.4.5 — `src\index.ts`, import (line 6). Replace:

```ts
import { verifyNfcResponse, generateMockTagResponse } from "./lib/nfc/verifier.js";
```

with:

```ts
import { verifyNfcResponse } from "./lib/nfc/verifier.js";
```

Step 1.4.6 — `src\index.ts`, challenge response (lines 58-60). Delete exactly:

```ts
    // helper for demo without hardware: mock tagResponse (do not expose verifier key)
    _demo_mockTagResponse: generateMockTagResponse(c.challengeHex),
    _demo_note: "mockTagResponse is for demo/testing only; production verifies real NTAG 424 SUN CMAC",
```

The response object then ends with `expiresAtIso: new Date(c.expiresAt).toISOString(),` followed by `});`. Do not reorder or add fields.

Step 1.4.7 — `scripts\mock-nfc-tap.ts`: delete the file (delete-from-repo, Section 4). Its only import is the deleted generator; leaving it would leave a broken script.

Step 1.4.8 — `tests\wp01-gate.test.ts`, imports. Replace line 9:

```ts
import { verifyNfcResponse, generateMockTagResponse } from "../src/lib/nfc/verifier.js";
```

with:

```ts
import { verifyNfcResponse } from "../src/lib/nfc/verifier.js";
```

Step 1.4.9 — `tests\wp01-gate.test.ts`, add node:crypto import immediately after the vitest import (line 7). Insert:

```ts
import { createHmac } from "node:crypto";
```

Step 1.4.10 — `tests\wp01-gate.test.ts`, test computation (line 54). Replace:

```ts
    const resp = generateMockTagResponse(c.challengeHex, TEST_KEY);
```

with:

```ts
    const resp = createHmac("sha256", Buffer.from(TEST_KEY, "hex")).update(c.challengeHex, "hex").digest("hex");
```

(The test key `TEST_KEY = "aa".repeat(32)` is unchanged and remains test-only.)

## 1.5 Acceptance criteria (exact test or command)

- AC-1.1 — `npx tsc --noEmit` exits 0 (src compiles after the deletion).
- AC-1.2 — `npx vitest run tests/wp01-gate.test.ts` passes (NFC verifier tests green with inline HMAC).
- AC-1.3 — `npx vitest run` passes for the full suite as it stands before Group 3 (wp01/wp02/wp03/wp04/wp05 green). If any unrelated test fails, stop and report; do not broaden the fix.
- AC-1.4 — grep proof of deletion over the compiled and tested surfaces: `rg -n "generateMockTagResponse|_demo_mockTagResponse|_demo_note" src tests` returns 0 matches. Known exception, explicitly NOT a group failure: `scripts\live-wp04-test.mjs` lines 69 and 74 still reference `_demo_mockTagResponse`; that script is unexamined, never run, Low-severity F-SEC-13, and out of this dispatch's scope — it is flagged in Section 8 for the CLINK/deployment-artifacts group to review, fix, or retire. It is not compiled by tsc and not run by vitest, so it cannot block any gate.
- AC-1.5 — response-capture proof (assessment minimum verification): start the server with valid test env (`npx tsx src/index.ts` with the four secrets set to valid test values, e.g. token = 64 "a"s, verifier key = 64 "b"s, PIN hash = `$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy`, registrar seckey = 64 "c"s), then run:

```powershell
$r = Invoke-RestMethod -Method Post -Uri http://127.0.0.1:7778/agent/nfc-challenge -Headers @{ Authorization = "Bearer $('a' * 64)" }
$r.PSObject.Properties.Name -join ","
```

Assert the property list is exactly `ok,challengeId,sessionId,challengeHex,expiresAt,expiresAtIso` and contains no `_demo` key. Record the captured response properties in the verification report.

AC-1.5 acceptance now rests on (a) the corrected-command diagnostic output already recorded in `wp-fix-g1-report.md` (PROPS=ok,challengeId,sessionId,challengeHex,expiresAt,expiresAtIso; HAS_DEMO=False; EXACT_MATCH=True) and (b) a re-run of the corrected command at Implementation resume.

## 1.6 Rollback

- Pre-commit: `git restore src/index.ts src/lib/nfc/verifier.ts tests/wp01-gate.test.ts scripts/mock-nfc-tap.ts` restores every change including the deleted script (baseline is the clean commit 6fcc14f).
- Post-commit: `git revert <group-1-commit-sha>` and confirm the generator, fields, and script are back.

## 1.7 Loop vs escalate: LOOP

Deletion of a mock surface; no architecture change, no new dependency, no scope growth, no residual High introduced. Proceeds to Implementation in the Bug-Repair Loop.

---

# GROUP 2 — F-SEC-01: fail-closed pay — refuse when no rail is configured

## 2.1 Objective

The pay path must refuse with a clear rail-not-configured error when no payment rail is configured. LNbits is being removed, not hardened; CLINK is the replacement rail but is not wired yet. Until a rail is wired, no rail is configured and pay refuses fail-closed with 503. No mock success, no deterministic fake preimage, no balance bypass, no deterministic preimage fallback on the real path.

## 2.2 Evidence confirmed on disk

- `src\lib\paymentBroker.ts` lines 129-131 (balance bypass: `Number.MAX_SAFE_INTEGER` when no key), 151-163 (mock-success branch with deterministic fake preimage), 197-200 (deterministic preimage fallback inside the real path), 386-394 (balance check + degraded-proceed), 410-411 (pay call site).
- `src\index.ts` lines 356-373 (pay route). The route already maps any `payWithPolicy` error through `statusCode` (line 367) — **no edit to the pay route is required or allowed in this group.** The fail-closed refusal originates in the broker and the route passes it through unchanged.

## 2.3 File allow-list (strict — no other files)

1. `src\lib\paymentBroker.ts`
2. `tests\wp04-payment-broker.test.ts`

Note: `src\index.ts` is explicitly excluded from this group. The pay route (lines 356-373) needs no change: `const status = (result as { statusCode: number }).statusCode ?? 403;` already surfaces a 503 from `payWithPolicy`. No index.ts edit here.

## 2.4 Verbatim edit steps

Step 2.4.1 — `src\lib\paymentBroker.ts`, header comment (line 19). Replace:

```ts
 *  - LNbits wallet balance sufficient (when real LNbits reachable; mock assumes sufficient)
```

with:

```ts
 *  - configured rail balance sufficient (no rail is configured today; pay refuses fail-closed)
```

Step 2.4.2 — `src\lib\paymentBroker.ts`, add the rail gate helper immediately after `getLnbitsConfig` (after line 127, before `async function lnbitsGetBalance`). Insert:

```ts

// ---- Rail configuration (fail-closed) ----
// LNbits is being removed (founder decision 2026-09-28). The replacement rail is CLINK
// and is not wired yet. Until a rail is wired, no rail is configured and pay refuses
// fail-closed. This gate is the single place the CLINK wiring group flips to configured.
function isRailConfigured(): boolean {
  return false;
}
```

Step 2.4.3 — `src\lib\paymentBroker.ts`, remove the balance bypass (line 131). Replace:

```ts
  if (!adminKey) return { ok: true, balanceSats: Number.MAX_SAFE_INTEGER }; // mock path: assume sufficient when no key
```

with:

```ts
  if (!adminKey) return { ok: false, reason: "no_rail_configured" }; // fail-closed: never assume sufficient
```

Step 2.4.4 — `src\lib\paymentBroker.ts`, delete the mock-success branch (lines 155-163). Delete exactly:

```ts
  // mock path: when no admin key OR url is mock host, return deterministic preimage
  const isMock = !adminKey || url.includes("127.0.0.1:3333") || process.env.LNBITS_MOCK === "1";
  if (isMock) {
    // deterministic preimage = sha256(paymentHash) hex64
    const preimage = createHash("sha256").update(expectedHash || bolt11Str).digest("hex");
    // simulate small delay
    await new Promise((r) => setTimeout(r, 10));
    return { ok: true, paymentHash: expectedHash || createHash("sha256").update(bolt11Str).digest("hex").slice(0, 64), preimage };
  }
```

Step 2.4.5 — `src\lib\paymentBroker.ts`, remove the deterministic preimage fallback on the real path (lines 197-200). Replace:

```ts
    if (!preimage || !HEX64.test(preimage)) {
      // fallback deterministic (still keep idempotency semantics; mark as mock fallback)
      preimage = createHash("sha256").update(paymentHash || bolt11Str).digest("hex");
    }
```

with:

```ts
    if (!preimage || !HEX64.test(preimage)) {
      return { ok: false, reason: "lnbits_preimage_missing" };
    }
```

Step 2.4.6 — `src\lib\paymentBroker.ts`, insert the rail gate inside `payWithPolicy` immediately after the idempotency block (after line 384, before the `// 7) balance check` comment). Insert:

```ts

  // 6.5) fail-closed rail gate: no rail is configured until CLINK is wired (F-SEC-01)
  if (!isRailConfigured()) {
    return { ok: false, reason: "rail_not_configured", details: "no payment rail configured; pay refused until the CLINK rail is wired", statusCode: 503 };
  }
```

(Gate placement is deliberately after policy checks — capability, provider allowlist, BOLT11 parse, expiry, amount, mandate ceiling, idempotency — so the existing policy tests keep exercising those checks, and only the payment execution is refused while no rail exists.)

Step 2.4.7 — `src\lib\paymentBroker.ts`, comment (line 386). Replace:

```ts
  // 7) balance check (real LNbits only; mock assumes sufficient)
```

with:

```ts
  // 7) balance check (only reached when a rail is configured)
```

Step 2.4.8 — `src\lib\paymentBroker.ts`, comment (line 410). Replace:

```ts
  // 8) pay via LNbits (or mock)
```

with:

```ts
  // 8) pay via configured rail (LNbits transition code; CLINK pending)
```

Step 2.4.9 — `src\lib\paymentBroker.ts`, remove the now-dead `Number.MAX_SAFE_INTEGER` guard in the balance check (line 388; the bypass that produced `MAX_SAFE_INTEGER` is removed in step 2.4.3, so the guard is dead code and must not remain). Replace:

```ts
  if (bal.ok && bal.balanceSats !== Number.MAX_SAFE_INTEGER && bal.balanceSats < parsed.amountSats) {
```

with:

```ts
  if (bal.ok && bal.balanceSats < parsed.amountSats) {
```

Step 2.4.10 — `tests\wp04-payment-broker.test.ts`, header (line 2). Replace:

```ts
 * WP-04 Payment Broker — mandate-gated LNbits pay (mock)
```

with:

```ts
 * WP-04 Payment Broker — mandate-gated pay (fail-closed; no rail configured -> 503)
```

Step 2.4.11 — `tests\wp04-payment-broker.test.ts`, replace the entire `it` block at lines 129-152 (currently `"valid small invoice → paid (mock preimage deterministic) and then replay → already_paid 409"`) with:

```ts
  it("valid request but no rail configured → rail_not_configured 503 (fail-closed)", async () => {
    const cap = issueCapability({ agent_pubkey: AGENT, registrar_pubkey: getRegistrarPubkey(), providerAllowlist: [PROVIDER_GOOD], relayAllowlist: [RELAY], max_sats: 500, max_payments: 5 });
    const h = hashFor("valid-pay-1");
    const inv = generateTestBolt11(3, h);
    const first = await payWithPolicy({ sessionId: cap.sessionId, providerPubkey: PROVIDER_GOOD, jobId: JOB_ID, bolt11: inv });
    expect(first.ok).toBe(false);
    if (!first.ok) {
      expect(first.reason).toBe("rail_not_configured");
      expect(first.statusCode).toBe(503);
    }
    // nothing was recorded as paid: no rail → no payment, no dedup entry
    expect(_isAlreadyPaidForTests(h)).toBe(false);
    // replay same hash: still refused, still not paid (already_paid semantics resume when a rail exists)
    const replay = await payWithPolicy({ sessionId: cap.sessionId, providerPubkey: PROVIDER_GOOD, jobId: OTHER_JOB, bolt11: inv });
    expect(replay.ok).toBe(false);
    if (!replay.ok) {
      expect(replay.reason).toBe("rail_not_configured");
      expect(replay.statusCode).toBe(503);
    }
  });
```

Step 2.4.12 — `tests\wp04-payment-broker.test.ts`, replace the entire `it` block at lines 154-168 (currently `"different hash with same session → paid independently"`) with:

```ts
  it("different hashes, no rail → both refused rail_not_configured 503", async () => {
    const cap = issueCapability({ agent_pubkey: AGENT, registrar_pubkey: getRegistrarPubkey(), providerAllowlist: [PROVIDER_GOOD], relayAllowlist: [RELAY], max_sats: 500 });
    const h1 = hashFor("valid-pay-2a");
    const h2 = hashFor("valid-pay-2b");
    const inv1 = generateTestBolt11(3, h1);
    const inv2 = generateTestBolt11(4, h2);
    const r1 = await payWithPolicy({ sessionId: cap.sessionId, providerPubkey: PROVIDER_GOOD, jobId: JOB_ID, bolt11: inv1 });
    const r2 = await payWithPolicy({ sessionId: cap.sessionId, providerPubkey: PROVIDER_GOOD, jobId: OTHER_JOB, bolt11: inv2 });
    expect(r1.ok).toBe(false);
    expect(r2.ok).toBe(false);
    if (!r1.ok) expect(r1.reason).toBe("rail_not_configured");
    if (!r2.ok) expect(r2.reason).toBe("rail_not_configured");
  });
```

Step 2.4.13 — `tests\wp04-payment-broker.test.ts`, replace the entire `it` block at lines 170-176 (currently `"amount exactly at cap (500) → allowed"`) with:

```ts
  it("amount at cap but no rail → rail_not_configured 503", async () => {
    const cap = issueCapability({ agent_pubkey: AGENT, registrar_pubkey: getRegistrarPubkey(), providerAllowlist: [PROVIDER_GOOD], relayAllowlist: [RELAY], max_sats: 500 });
    const h = hashFor("at-cap");
    const inv = generateTestBolt11(500, h);
    const res = await payWithPolicy({ sessionId: cap.sessionId, providerPubkey: PROVIDER_GOOD, jobId: JOB_ID, bolt11: inv });
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.reason).toBe("rail_not_configured");
      expect(res.statusCode).toBe(503);
    }
  });
```

Do not touch the remaining policy tests (approval_required 401, unauthorized 403, over_budget 403, invoice_expired 400, expired capability 401, invalid_bolt11 400, invalid provider 400) — they exercise checks that run before the rail gate and must keep passing unchanged. `createHash` remains used by `hashFor`; keep the import.

## 2.5 Acceptance criteria (exact test or command)

- AC-2.1 — `npx tsc --noEmit` exits 0.
- AC-2.2 — `npx vitest run tests/wp04-payment-broker.test.ts` passes: the new rail_not_configured 503 tests AND the unchanged policy tests all green.
- AC-2.3 — Targeted fail-closed proof (assessment minimum verification): the three new unit tests above are the targeted test — a valid request with no rail configured returns `rail_not_configured` with statusCode 503, and `_isAlreadyPaidForTests` stays false (no payment, no dedup entry). Recorded in the ledger.
- AC-2.4 — Code-read/grep proof that no deterministic preimage fallback or mock rail remains in `paymentBroker.ts` (steps 2.4.3, 2.4.4, 2.4.5, and 2.4.9 removed the mock branch, the deterministic fallback, the balance bypass, and the dead `MAX_SAFE_INTEGER` guard):

```powershell
rg -n "LNBITS_MOCK|Number.MAX_SAFE_INTEGER|deterministic preimage|isMock" src/lib/paymentBroker.ts
```

returns 0 matches.

- AC-2.5 — Code-read proof that `isRailConfigured()` returns `false` (the only rail state today) and that the rail gate sits before the balance and pay calls in `payWithPolicy`.

## 2.6 Rollback

- Pre-commit: `git restore src/lib/paymentBroker.ts tests/wp04-payment-broker.test.ts`.
- Post-commit: `git revert <group-2-commit-sha>`.

## 2.7 Loop vs escalate: LOOP

Fail-closed refusal inside the existing broker; no architecture change, no new dependency, no scope growth. The CLINK rail wiring itself is explicitly NOT this group (see Section 8) and will require a founder gate when proposed. This group does not trigger escalation.

---

# GROUP 3 — F-SEC-03: fail-closed boot

## 3.1 Objective

Missing or placeholder `SATNAMD_TOKEN`, `SATNAMD_NFC_VERIFIER_KEY`, `SATNAMD_PIN_HASH`, or `SATNAMD_REGISTRAR_NSEC` must stop the daemon at boot (non-zero exit), never warn-and-continue, and never silently generate ephemeral per-boot keys. The chosen mechanism is a module-load throw in `config.ts` (uncaught throw during import exits non-zero), plus defense-in-depth throws in `verifier.ts` and `registrar.ts` replacing the ephemeral fallbacks.

## 3.2 Evidence confirmed on disk

- `src\lib\config.ts` lines 4-13 (warn-and-ignore hex validation), 26-33 (warnings only for missing/weak token, verifier key, PIN hash).
- `src\lib\nfc\verifier.ts` lines 1, 20-29 (ephemeral per-boot key fallback).
- `src\lib\registrar.ts` lines 1, 18-20, 34-39 (ephemeral per-boot identity fallback).
- No vitest config or setup file exists in the tree (glob confirmed).

## 3.3 File allow-list (strict — no other files)

1. `src\lib\config.ts` (rewrite)
2. `src\lib\nfc\verifier.ts` (ephemeral removal — non-overlapping with Group 1 edits)
3. `src\lib\registrar.ts` (ephemeral removal)
4. `tests\setup-env.ts` (new)
5. `vitest.config.ts` (new)
6. `tests\wp06-fail-closed-boot.test.ts` (new)

## 3.4 Verbatim edit steps

Step 3.4.1 — `src\lib\config.ts`: replace the entire file content with exactly:

```ts
import dotenv from "dotenv";
dotenv.config();

// Fail-closed boot (F-SEC-03): missing or placeholder critical secrets must stop the
// daemon, never warn-and-continue. A thrown module-load error exits non-zero before
// any route is mounted, so money and identity routes never start without their secrets.
function fatal(message: string): never {
  throw new Error(`[satnamd] FATAL ${message}`);
}

function requireHexEnv(name: string, bytes: number): string {
  const v = (process.env[name] ?? "").trim();
  if (!v) fatal(`${name} is required (${bytes} bytes hex, ${bytes * 2} hex chars)`);
  const hex = v.toLowerCase();
  if (!/^[0-9a-f]+$/.test(hex) || hex.length !== bytes * 2) {
    fatal(`${name} must be ${bytes} bytes hex (${bytes * 2} hex chars)`);
  }
  return hex;
}

function requireHexEnvAny(names: string[], bytes: number): string {
  for (const n of names) {
    const v = (process.env[n] ?? "").trim();
    if (v) return requireHexEnv(n, bytes);
  }
  fatal(`one of ${names.join("/")} is required (${bytes} bytes hex, ${bytes * 2} hex chars)`);
}

function requireToken(): string {
  const v = (process.env.SATNAMD_TOKEN ?? "").trim();
  if (!v) fatal("SATNAMD_TOKEN is required (32 random bytes hex)");
  if (v === "change-me-generate-32-bytes-hex" || v.length < 16) {
    fatal("SATNAMD_TOKEN is placeholder or weak; set 32 random bytes hex");
  }
  return v;
}

function requirePinHash(): string {
  const v = (process.env.SATNAMD_PIN_HASH ?? "").trim();
  if (!v) fatal("SATNAMD_PIN_HASH is required; generate via: npx tsx scripts/hash-pin.ts <6-digit-pin>");
  if (!/^\$2[aby]\$/.test(v)) fatal("SATNAMD_PIN_HASH must be a bcrypt hash ($2a$/$2b$/$2y$ prefix)");
  return v;
}

export const config = {
  host: process.env.HOST ?? "127.0.0.1",
  port: parseInt(process.env.PORT ?? "7778", 10),
  token: requireToken(),
  relayUrl: process.env.SATNAMD_RELAY_URL ?? "ws://127.0.0.1:7777",
  nfcVerifierKeyHex: requireHexEnv("SATNAMD_NFC_VERIFIER_KEY", 32),
  pinHash: requirePinHash(),
  registrarSeckeyHex: requireHexEnvAny(["SATNAMD_REGISTRAR_NSEC", "SATNAMD_REGISTRAR_SECKEY"], 32),
  registrarPubkeyHex: (process.env.SATNAMD_REGISTRAR_PUBKEY ?? "").toLowerCase().replace(/^[^0-9a-f]*([0-9a-f]{64}).*$/, "$1"),
};
```

Note: `registrarSeckeyHex` keeps the `SATNAMD_REGISTRAR_SECKEY` alias via `requireHexEnvAny`. `registrarPubkeyHex` behavior is unchanged (informational; the registrar still warns on mismatch, which is not a fail-open). The `.env.example` comment reconciliation is NOT part of this group (deployment-artifacts group, addendum build order #7).

Step 3.4.2 — `src\lib\nfc\verifier.ts`, import (line 1). Replace:

```ts
import { createHmac, randomBytes } from "node:crypto";
```

with:

```ts
import { createHmac } from "node:crypto";
```

Step 3.4.3 — `src\lib\nfc\verifier.ts`, replace the ephemeral fallback (lines 20-29). Replace:

```ts
// ephemeral fallback key if env not set (regenerated each boot, not stable)
let ephemeralKeyHex: string | null = null;
function getVerifierKeyHex(): string {
  if (config.nfcVerifierKeyHex) return config.nfcVerifierKeyHex;
  if (!ephemeralKeyHex) {
    ephemeralKeyHex = randomBytes(32).toString("hex");
    console.warn("[nfc] using ephemeral verifier key (set SATNAMD_NFC_VERIFIER_KEY for stable demos)");
  }
  return ephemeralKeyHex;
}
```

with:

```ts
// Fail-closed (F-SEC-03): config.ts refuses boot without a real verifier key.
// Never generate an ephemeral per-boot key — that silently changes verification behavior.
function getVerifierKeyHex(): string {
  if (!config.nfcVerifierKeyHex) {
    throw new Error("[satnamd] FATAL SATNAMD_NFC_VERIFIER_KEY not configured; refusing NFC verification (fail-closed boot)");
  }
  return config.nfcVerifierKeyHex;
}
```

(These edits apply to the post-Group-1 file state, where `getVerifierKeyHex` is still called by `verifyNfcResponse`.)

Step 3.4.4 — `src\lib\registrar.ts`, import (line 1). Replace:

```ts
import { generateSecretKey, getPublicKey } from "nostr-tools/pure";
```

with:

```ts
import { getPublicKey } from "nostr-tools/pure";
```

Step 3.4.5 — `src\lib\registrar.ts`, KEEP `bytesToHexLocal` (lines 18-20). Do NOT delete it. On-disk evidence (registrar.ts line 59) shows it is still used inside `signPayload` (`return bytesToHexLocal(sig);`), and `signPayload` survives this group unchanged — only the line-36 ephemeral-branch use dies with Step 3.4.6. Deleting lines 18-20 verbatim would introduce TS2304 at line 59 and fail AC-3.1. Smallest safe fix: leave the helper in place (AMENDMENT-345-2026-09-28, see footer). AC-3.1 restated unchanged.

Step 3.4.6 — `src\lib\registrar.ts`, replace the ephemeral identity branch (lines 34-39). Replace:

```ts
  } else {
    const sec = generateSecretKey();
    seckeyHex = bytesToHexLocal(sec);
    pubkeyHex = getPublicKey(sec);
    console.warn(`[registrar] ephemeral key generated pubkey=${pubkeyHex.slice(0, 8)}... (set SATNAMD_REGISTRAR_NSEC for stable demo)`);
  }
```

with:

```ts
  } else {
    // Fail-closed (F-SEC-03): config.ts refuses boot without a registrar seckey.
    // Never generate an ephemeral identity per boot — that silently changes identity behavior.
    throw new Error("[satnamd] FATAL SATNAMD_REGISTRAR_NSEC not configured; refusing identity operations (fail-closed boot)");
  }
```

Keep the `SATNAMD_REGISTRAR_PUBKEY` mismatch warning (lines 30-32) unchanged — it is informational and non-fail-open.

Step 3.4.7 — `tests\setup-env.ts` (new file). Write exactly:

```ts
/**
 * Test-only secrets for the vitest suite. These are synthetic values, never real
 * secrets, never derived from C:\Users\ov1kn\satnamd\.env. Set BEFORE config.ts
 * module evaluation so dotenv (which never overrides an already-present env key)
 * cannot load live values into tests. Group 3 (F-SEC-03) makes config.ts fail
 * closed at boot; tests must therefore provide all required secrets deterministically.
 */
process.env.SATNAMD_TOKEN ??= "a".repeat(64); // 32 bytes hex, test-only
process.env.SATNAMD_NFC_VERIFIER_KEY ??= "bb".repeat(32); // 32 bytes hex, test-only
process.env.SATNAMD_PIN_HASH ??= "$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy"; // bcrypt("123456") test vector
process.env.SATNAMD_REGISTRAR_NSEC ??= "cc".repeat(32); // 32 bytes hex, test-only
```

Step 3.4.8 — `vitest.config.ts` (new file). Write exactly:

```ts
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    setupFiles: ["tests/setup-env.ts"],
  },
});
```

Step 3.4.9 — `tests\wp06-fail-closed-boot.test.ts` (new file). Write exactly:

```ts
/**
 * WP-06 fail-closed boot tests (F-SEC-03).
 * Proves the daemon refuses to start (non-zero exit, FATAL on stderr) when any
 * critical secret is missing or placeholder. Spawns src/index.ts in a child
 * process with the four secrets overridden to empty/placeholder so dotenv cannot
 * inject live .env values (dotenv never overrides an already-present key).
 */
import { describe, it, expect } from "vitest";
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function boot(overrides: Record<string, string>): Promise<{ code: number | null; stderr: string }> {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ["--import", "tsx", "src/index.ts"], {
      cwd: ROOT,
      env: { ...process.env, ...overrides },
    });
    let stderr = "";
    child.stderr.on("data", (d) => { stderr += String(d); });
    const timer = setTimeout(() => { child.kill("SIGKILL"); reject(new Error("boot did not exit within 15s (server started despite missing secrets?)")); }, 15_000);
    child.on("exit", (code) => { clearTimeout(timer); resolve({ code, stderr }); });
    child.on("error", (err) => { clearTimeout(timer); reject(err); });
  });
}

const EMPTY: Record<string, string> = {
  SATNAMD_TOKEN: "",
  SATNAMD_NFC_VERIFIER_KEY: "",
  SATNAMD_PIN_HASH: "",
  SATNAMD_REGISTRAR_NSEC: "",
};

const VALID_TOKEN = "a".repeat(64);
const VALID_VERIFIER = "bb".repeat(32);
const VALID_PIN = "$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy";

describe("fail-closed boot (F-SEC-03)", () => {
  it("exits non-zero with FATAL when all critical secrets are missing", async () => {
    const r = await boot(EMPTY);
    expect(r.code).not.toBe(0);
    expect(r.stderr).toContain("FATAL SATNAMD_TOKEN");
  });

  it("exits non-zero with FATAL on placeholder token", async () => {
    const r = await boot({ ...EMPTY, SATNAMD_TOKEN: "change-me-generate-32-bytes-hex" });
    expect(r.code).not.toBe(0);
    expect(r.stderr).toContain("FATAL SATNAMD_TOKEN");
  });

  it("exits non-zero with FATAL on weak token (<16 chars)", async () => {
    const r = await boot({ ...EMPTY, SATNAMD_TOKEN: "short" });
    expect(r.code).not.toBe(0);
    expect(r.stderr).toContain("FATAL SATNAMD_TOKEN");
  });

  it("exits non-zero with FATAL when verifier key is missing", async () => {
    const r = await boot({ ...EMPTY, SATNAMD_TOKEN: VALID_TOKEN });
    expect(r.code).not.toBe(0);
    expect(r.stderr).toContain("FATAL SATNAMD_NFC_VERIFIER_KEY");
  });

  it("exits non-zero with FATAL when verifier key is malformed", async () => {
    const r = await boot({ ...EMPTY, SATNAMD_TOKEN: VALID_TOKEN, SATNAMD_NFC_VERIFIER_KEY: "nothex" });
    expect(r.code).not.toBe(0);
    expect(r.stderr).toContain("FATAL SATNAMD_NFC_VERIFIER_KEY");
  });

  it("exits non-zero with FATAL when PIN hash is missing", async () => {
    const r = await boot({ ...EMPTY, SATNAMD_TOKEN: VALID_TOKEN, SATNAMD_NFC_VERIFIER_KEY: VALID_VERIFIER });
    expect(r.code).not.toBe(0);
    expect(r.stderr).toContain("FATAL SATNAMD_PIN_HASH");
  });

  it("exits non-zero with FATAL on non-bcrypt PIN hash", async () => {
    const r = await boot({ ...EMPTY, SATNAMD_TOKEN: VALID_TOKEN, SATNAMD_NFC_VERIFIER_KEY: VALID_VERIFIER, SATNAMD_PIN_HASH: "change-me" });
    expect(r.code).not.toBe(0);
    expect(r.stderr).toContain("FATAL SATNAMD_PIN_HASH");
  });

  it("exits non-zero with FATAL when registrar seckey is missing", async () => {
    const r = await boot({ ...EMPTY, SATNAMD_TOKEN: VALID_TOKEN, SATNAMD_NFC_VERIFIER_KEY: VALID_VERIFIER, SATNAMD_PIN_HASH: VALID_PIN });
    expect(r.code).not.toBe(0);
    expect(r.stderr).toContain("one of SATNAMD_REGISTRAR_NSEC/SATNAMD_REGISTRAR_SECKEY is required");
  });
});
```

## 3.5 Acceptance criteria (exact test or command)

- AC-3.1 — `npx tsc --noEmit` exits 0 (src compiles after the config rewrite and fallback removals).
- AC-3.2 — `npx vitest run` passes for the FULL suite: all existing tests (wp01-wp05) stay green via `tests\setup-env.ts`, and the new `tests\wp06-fail-closed-boot.test.ts` passes, proving boot with empty env exits non-zero with FATAL (boot test log captured by vitest; this is the assessment's minimum verification for F-SEC-03).
- AC-3.3 — Grep proof that no per-boot ephemeral generation remains in the three files this group changes:

```powershell
rg -n "generateSecretKey|randomBytes|ephemeralKeyHex" src/lib/config.ts src/lib/nfc/verifier.ts src/lib/registrar.ts
```

returns 0 matches. (Scoped to the group's allow-list deliberately: `src\lib\botMother.ts` lines 6 and 41 also use `generateSecretKey`, but that module is the unwired birth path, F-SEC-10, explicitly out of scope and untouched by this dispatch.)

- AC-3.4 — Code-read proof: `config.ts` throws (no `console.warn` path) for missing/placeholder TOKEN, verifier key, PIN hash, and registrar seckey; `verifier.ts` and `registrar.ts` throw rather than generate if ever reached without their key.

## 3.6 Rollback

- Pre-commit: `git restore src/lib/config.ts src/lib/nfc/verifier.ts src/lib/registrar.ts` and delete the new files (`Remove-Item tests/setup-env.ts, vitest.config.ts, tests/wp06-fail-closed-boot.test.ts`).
- Post-commit: `git revert <group-3-commit-sha>` plus deletion of the new files if the revert does not remove untracked additions.

## 3.7 Loop vs escalate: LOOP

Fail-closed boot behavior; no new dependency (vitest.config.ts and setup-env.ts use the existing vitest devDependency), no architecture change, no scope growth. Test-infrastructure additions are required to keep the suite deterministic and independent of the unread `.env`; they are not a dependency or scope expansion.

---

# 7. Dependency confirmation

No dependency additions are needed for any group. Confirmed against `package.json` lines 18-28: all changes use existing dependencies (`node:crypto`, express, vitest devDependency) or delete code. If, during Implementation, any group discovers it needs a new package (npm or otherwise), that group is marked ESCALATED and returned to the founder for decision before any install. Per the dispatch rule, none is expected.

# 8. Explicitly out of scope (this dispatch and all three groups)

1. CLINK rail wiring — protocol client, kit pin-with-provenance vs protocol-client-from-spec decision, relay contact, consumer guards. Founder-gated (addendum build order #6).
2. Full LNbits removal cleanup beyond the three findings — `scripts\mock-lnbits.ts`, `getLnbitsConfig` removal, `.env.example` reconciliation, preimage-fragment log line (paymentBroker.ts line 432). These die with the CLINK wiring / deployment-artifacts groups.
3. `scripts\live-wp04-test.mjs` (lines 69, 74) — unexamined, never-run, Low F-SEC-13 script that consumes the deleted `_demo_mockTagResponse`. It becomes a broken consumer after Group 1. It is not compiled by tsc and not run by vitest, so it blocks no gate; the CLINK/deployment-artifacts group must review, fix, or retire it. Not absorbed into any group in this dispatch (it was not read here, and the assessment conditions review before staging).
4. Mount wiring beyond these three — issuer mounts (F-SEC-11), birth mounts (F-SEC-10). Untouched.
5. Other assessment findings — F-SEC-04 (live .env + ceremony; remains open, founder-gated, no `.env` access allowed), F-SEC-05 (CORS), F-SEC-06 (rate limiting), F-SEC-07 (real CMAC / noble-ciphers; founder-gated dependency decision), F-SEC-08 (dependency pinning), F-SEC-09 (relay pinning), F-SEC-12 (log hygiene), F-SEC-13 (live-wp04-test.mjs review), F-SEC-14, F-SEC-15. Untouched.
6. Vault/custody module, issuer wiring, birth wiring, deployment artifacts (addendum build order #3, #4, #5, #7).
7. Deploy, push, live contact (relay, LNbits, hardware, VPS), secret ceremony, real-value assets. Prohibited until the founder authorizes each surface per-occurrence.
8. `C:\Users\ov1kn\satnamd\.env` — never opened, printed, or copied; Group 3's test infrastructure makes the suite independent of it.

Adjacent observation (not a group change): `paymentBroker.ts` lines 391-394 (degraded-proceed on balance-fetch failure) is unreachable while no rail is configured because the rail gate refuses first; per "LNbits is being removed, not hardened", that path is not hardened here and dies with the LNbits removal in the CLINK group. The preimage-fragment log line at line 432 remains for the log-hygiene group (F-SEC-12), not this dispatch.

# 9. Residual risk after all three groups

- F-SEC-04 remains open (High): live `.env` beside code with no ceremony, no backup, no rotation. This dispatch is prohibited from touching it. Founder-gated; the Security Agent prepares the decision, the founder makes it (assessment Section 12, manual step 4).
- Payment-success coverage is suspended: `already_paid` dedup and real-preimage success paths cannot be exercised until a rail exists. The code paths remain; their behavioral tests resume in the CLINK wiring group. This is a test-coverage gap, not a fail-open.
- No other residual High is introduced or left by Groups 1-3.

# 10. Quality gate checklist (pre-implementation review by Engineering Lead)

- [ ] Objective restated and bounded per group
- [ ] Request classification: security-sensitive High findings; gates match (plan + Security review + founder decisions where required)
- [ ] Scope included/excluded explicit (Sections 2.3, 3.3, 8)
- [ ] Every acceptance criterion verifiable and falsifiable with a named command (Sections 1.5, 2.5, 3.5)
- [ ] Security triggers evaluated: Security re-review of implementation outputs before any deploy consideration (addendum gate)
- [ ] Work breakdown names owner agent per group (Implementation; QA + Security follow in later loop steps)
- [ ] Dependencies and sequencing explicit (Section 6; no dependency additions, Section 7)
- [ ] Migration/rollback per group (Sections 1.6, 2.6, 3.6)
- [ ] Preserve artifact and deletion disposition stated (Section 4)
- [ ] Assumptions and [REQUIRES VERIFICATION] items listed (Section 3)
- [ ] No secrets, PII, or production data included
- [ ] No commit created; boundary commits occur at Implementation gates

# 11. Modality

Text-only, Tier 0. No image, screenshot, chart, diagram, or video source was used. No vision model was invoked.

# 12. Findability footer

- File existence: this plan exists at `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-fix-plan-2026-09-28.md` (confirmed by successful write). Checkpoint exists at `...\28-plan-n424-mfa-lnbits-removal\checkpoint-wp-fix-plan-2026-09-28.md` (written first, before any other command, session id wp-fix-plan-2026-09-28).
- One grep round-trip over `C:\Users\ov1kn\satnamd\src`, `tests`, and `scripts` for the affected surfaces (`generateMockTagResponse|_demo_mockTagResponse|_demo_note|LNBITS_MOCK|ephemeralKeyHex|generateSecretKey|Number.MAX_SAFE_INTEGER|rail_not_configured`): 24 matches total — `src\lib\nfc\verifier.ts` lines 17, 21, 24, 25, 28, 31, 50, 67 (8); `src\index.ts` lines 6, 59, 60 (3); `src\lib\paymentBroker.ts` lines 131, 156, 388 (3); `src\lib\registrar.ts` lines 1, 35 (2); `src\lib\botMother.ts` lines 6, 41 (2, F-SEC-10 unwired birth — untouched); `tests\wp01-gate.test.ts` lines 9, 54 (2); `scripts\mock-nfc-tap.ts` lines 3, 10 (2); `scripts\live-wp04-test.mjs` lines 69, 74 (2, F-SEC-13 — flagged, out of scope). These are the pre-implementation baseline occurrences this plan eliminates; the post-implementation greps in AC-1.4, AC-2.4, and AC-3.3 prove zero on the surfaces each group changes.
- Marker quoted: WP-FIX-PLAN-2026-09-28.
- AMENDMENT-AC15-2026-09-28: AC-1.5 capture command corrected from GET-default to `-Method Post` (route /agent/nfc-challenge is app.post, src/index.ts line 49; the command as written returned HTTP 404). Evidence: corrected-command diagnostic recorded in `wp-fix-g1-report.md` (PROPS=ok,challengeId,sessionId,challengeHex,expiresAt,expiresAtIso; HAS_DEMO=False; EXACT_MATCH=True). Amended-by: Engineering Lead (session wp-amend-ac15-2026-09-28).
- AMENDMENT-345-2026-09-28: Step 3.4.5 amended to KEEP `bytesToHexLocal` — do not delete registrar.ts lines 18-20. Reason: the plan's "now-unused" premise is false; evidence registrar.ts:59 still calls it inside `signPayload` (`return bytesToHexLocal(sig);`), which survives Group 3, so verbatim deletion introduces TS2304 and fails AC-3.1. Keeping the helper is the smallest safe fix and preserves behavior exactly; AC-3.1 restated unchanged. Date 2026-09-28, amended-by Engineering Lead, session wp-amend-345-2026-09-28.
- AMENDMENT-AC32-2026-09-28: Step 3.4.9 registrar-missing assertion changed from `toContain("FATAL SATNAMD_REGISTRAR_NSEC")` to `toContain("one of SATNAMD_REGISTRAR_NSEC/SATNAMD_REGISTRAR_SECKEY is required")`. Reason: plan-internal inconsistency at the acceptance criterion — Step 3.4.1's verbatim config.ts emits the FATAL line via `requireHexEnvAny` as `one of SATNAMD_REGISTRAR_NSEC/SATNAMD_REGISTRAR_SECKEY is required (32 bytes hex, 64 hex chars)`, so stderr never contains the substring "FATAL SATNAMD_REGISTRAR_NSEC" and that exact assertion failed 1 of 93 in AC-3.2. Evidence: boot exited non-zero (fail-closed proven); 92 other tests green; both artifacts written exactly per plan; edits applied and verified on disk (6 allow-listed files, tree clean except those). No code was improvised; the fix is the smallest change making the test assert the message the plan mandates. AC-3.2 intent unchanged: stderr must contain the registrar-secret FATAL line. Date 2026-09-28, amended-by Engineering Lead, session wp-amend-ac32-2026-09-28.
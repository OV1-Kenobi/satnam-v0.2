---
type: plan
date: 2026-09-28
project: n424-mfa-lnbits-removal
status: active
tags: [satnamd, wp-build-01, aes-cmac, noble-ciphers, rfc4493, crypto, n424]
---

# WP-BUILD-01 CHANGE-GROUP PLAN — Real AES-CMAC replacing the SHA-256 stub in satnamd

Marker: WP-BUILD-01-CHANGE-GROUP-2026-09-28

Session id: wp-build01-plan-2026-09-28. Plan id: 28-plan-n424-mfa-lnbits-removal.
Checkpoint: C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\checkpoint-wp-build01-plan-2026-09-28.md

This document is the verbatim implementation plan for WP-BUILD-01 as scoped by the founder's current task instruction (exact pin @noble/ciphers 2.1.1, already installed) and bounded by the approved build plan at C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-satnamd-build-plan.md (Section 5, WP-BUILD-01) and the dry-run correction addendum at ...\dry-run-correction-addendum.md (item: "SHA-256 CMAC stub: REPLACE with real AES-CMAC via exact-pinned noble-ciphers with RFC 4493 vector tests"). Plan only. No code edits, no installs, no commits, no push, no live contact were performed to produce this document.

## 1. Objective

Replace the SHA-256 truncation labeled CMAC in `C:\Users\ov1kn\satnamd\src\lib\nfcIssuer.ts` (stub at lines 12–16) with real AES-CMAC from the already-installed, founder-pinned `@noble/ciphers` 2.1.1, keeping the stable `prfCmac(key: Uint8Array, msg: Uint8Array): Uint8Array` signature, and add an RFC 4493 vector test file proving conformance. No mount wiring in this change-group.

Request class: Security-sensitive (new dependency on a money-adjacent crypto path). Minimum flow per the approved build plan: change plan + Security review gate + founder decision — founder decision recorded by the current task (exact pin 2.1.1 directed), Security review of implementation outputs required before merge/release routing.

## 2. Scope — strict file allow-list (exactly four files)

1. `C:\Users\ov1kn\satnamd\package.json` — add one dependency line: `"@noble/ciphers": "2.1.1"` (exact, no caret). Nothing else.
2. `C:\Users\ov1kn\satnamd\package-lock.json` — update ONLY the root package `packages[""].dependencies` block to add `"@noble/ciphers": "2.1.1"` (the install-requires-it condition is met; see Section 4). No other lockfile change.
3. `C:\Users\ov1kn\satnamd\src\lib\nfcIssuer.ts` — replace the SHA-256 stub body of `prfCmac` (lines 12–16) and the now-unused `createHash` import (line 7). Nothing else in the file.
4. `C:\Users\ov1kn\satnamd\tests\wp06-aes-cmac-vectors.test.ts` — NEW file with RFC 4493 CMAC-AES-128 vector tests plus a deterministic deriveCardKeys regression test.

Explicitly excluded (not touched by this change-group, each with reason):

- `C:\Users\ov1kn\satnamd\src\lib\nfc\verifier.ts` — listed in the approved build plan's broader WP-BUILD-01 allow-list but deliberately NOT modified here. The SHA-256 stub lives in nfcIssuer.ts lines 12–16; verifier.ts's HMAC-SHA256 challenge-response simulation is a separate surface whose real SUN verification (decrypt p with K1, verify c with K2 CMAC, counter monotonicity) is deferred to WP-BUILD-03 against hardware under separate authorization per the build plan's test strategy ("scan-accept plus replay-reject stays Not Yet (deferred to WP-BUILD-03 against hardware under separate authorization)"). The founder's task instruction names `src/lib/nfcIssuer.ts prfCmac replacement` as the code edit; task instruction is the authority for this change-group.
- `src/lib/nfcIssuer.ts` `verifyScanStub` (lines 33–38) — the length-only scan stub is not a SHA-256 stub and its real replacement requires hardware/CMAC-plus-counter verification; deferred to WP-BUILD-03. Not modified.
- `src/index.ts` — issuer mounts remain unwired (line 409 is a comment only). Not modified.
- `src/lib/nfc/cmac.ts` — does not exist in the tree (verified: `src/lib/nfc/` contains only `verifier.ts` and `challenge.ts`). Nothing to do.
- No other dependency, skill, plugin, hook, MCP server, or integration is added, changed, or activated.

## 3. Inputs and repository evidence used

- Approved build plan, WP-BUILD-01 section, read in full (C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-satnamd-build-plan.md).
- Dry-run correction addendum, read in full (same folder, dry-run-correction-addendum.md).
- `src/lib/nfcIssuer.ts` read in full (44 lines; SHA-256 stub confirmed at lines 12–16; `createHash` import at line 7; verifyScanStub at lines 33–38).
- `src/lib/nfc/` globbed: only `verifier.ts` and `challenge.ts` exist; `cmac.ts` absent.
- `src/lib/nfc/verifier.ts` and `challenge.ts` read (allow-list context; challenge.ts uses `createHash` for audit hashPrefix logging — that file is NOT on the issuer path and is NOT touched).
- `package.json` read in full (dependencies block lines 18–28; no @noble/ciphers; all runtime deps use caret ranges — pinning this dependency exact per founder direction).
- `tsconfig.json` read in full (NodeNext; `tests` excluded from tsc; `strict: true`).
- Installed package evidence, read-only: `C:\Users\ov1kn\satnamd\node_modules\@noble\ciphers\package.json` — version 2.1.1, license MIT, exports map, engines node >= 20.19.0.
- Installed API evidence, read-only: `node_modules\@noble\ciphers\aes.js` line 1135 and `aes.d.ts` lines 153–174 (cmac export); `index.js`/`index.d.ts` (root module cannot be imported — throws by design; submodules only).
- `package-lock.json`: `node_modules/@noble/ciphers` entry at lines 504–515 (version 2.1.1, resolved registry URL, integrity sha512-bysYuiVfhxNJuldNXlFEitTVdNnYUc+XNJZd7Qm2a5j1vZHgY+fazadNFWFaMK/2vye0JVlxV3gHmC0WDfAOQw==, MIT); nostr-tools 2.25.2 dependency reference at line 2495 (`"@noble/ciphers": "2.1.1"`); root `packages[""].dependencies` block (lines 10–19) does NOT yet list @noble/ciphers.
- Baseline test inventory: `tests/` contains wp01-gate, wp02-gate, wp03-gate, wp03-f1-fix, wp04-payment-broker, wp05-signer-proxy, wp06-fail-closed-boot test files plus setup-env.ts. Grep over tests for `nfcIssuer|deriveCardKeys|prfCmac|cmac` returned no matches — no baseline test asserts stub-derived values, so the swap does not require updating any existing test.
- Git boundary evidence: `git log` on C:\Users\ov1kn\satnamd shows HEAD c7c82f6 with three earlier boundary commits (Section 11).
- `.env` was never opened. No secrets, PII, payment data, or production data are referenced in this plan.

## 4. Dependency specification — exact pin, import path, and API (verified on disk)

### 4.1 Pin and provenance

- Package: `@noble/ciphers`, exact version `2.1.1` (no caret, no tilde) — founder-directed pin.
- Already installed at `C:\Users\ov1kn\satnamd\node_modules\@noble\ciphers` at version 2.1.1 (node_modules package.json version field: `"version": "2.1.1"`).
- Already resolved in `package-lock.json` (line 504 entry: version 2.1.1, resolved `https://registry.npmjs.org/@noble/ciphers/-/ciphers-2.1.1.tgz`, integrity `sha512-bysYuiVfhxNJuldNXlFEitTVdNnYUc+XNJZd7Qm2a5j1vZHgY+fazadNFWFaMK/2vye0JVlxV3gHmC0WDfAOQw==`, license MIT). No new download is required.
- Transitive path in the codebase: the lockfile pins `"@noble/ciphers": "2.1.1"` as a dependency of `nostr-tools` 2.25.2 (line 2495). 2.1.1 is the codebase's in-use version.
- Provenance posture recorded for Security review: registry npmjs.org; tarball hash as above; maintainer/author Paul Miller (paulmillr), repository github.com/paulmillr/noble-ciphers; license MIT; engines node >= 20.19.0 (already satisfied — the package is installed and resolved in this tree). SCA/audit posture and secret-scan/SAST coverage for the implementation output remain [REQUIRES VERIFICATION] and are carried to the Security Agent review, per the build plan's entry gate.

### 4.2 Exact import path (IMPORTANT — verified on disk)

The root module `@noble/ciphers` MUST NOT be imported. The installed `index.js` (line 25) throws `'root module cannot be imported: import submodules instead. Check out README'`, and the exports map exposes only submodule keys (`./aes.js`, `./utils.js`, etc. — no `./aes` extensionless key). Under NodeNext module resolution, extensionless `@noble/ciphers/aes` would fail with ERR_PACKAGE_PATH_NOT_EXPORTED. The correct, guaranteed import is:

```ts
import { cmac } from "@noble/ciphers/aes.js";
```

(The installed README example in index.js uses the same `.js`-suffixed form: `import { ctr, cfb, cbc, ecb } from '@noble/ciphers/aes.js';`.)

### 4.3 Exact API (verified on disk, aes.js line 1135 / aes.d.ts lines 171–174)

```ts
export declare const cmac: {
  (key: Uint8Array, message: Uint8Array): Uint8Array;   // one-shot
  create(key: Uint8Array): _CMAC;                        // streaming
};
```

- Symbol: `cmac` (named export of `@noble/ciphers/aes.js`).
- One-shot signature: `cmac(key: Uint8Array, message: Uint8Array): Uint8Array` — returns the 16-byte tag for a 16-byte (AES-128) key. `IssuerKey` is 16 bytes, so this is AES-128 CMAC.
- Streaming form: `cmac.create(key).update(data).digest()` — not required for this change-group (all prfCmac calls are one-shot).
- Doc comment in aes.d.ts lines 167–170: "AES-CMAC (Cipher-based Message Authentication Code). Specs: RFC 4493." — the implementation is RFC 4493 conformant per the package's own declaration.
- Helper note: `hexToBytes`/`bytesToHex` are exported from `@noble/ciphers/utils.js` (same already-installed package). Using them in tests does NOT introduce a second dependency; this plan prefers Node `Buffer` for hex conversion to keep the import surface minimal.

### 4.4 package-lock.json — why an update IS required

The lockfile already contains the `node_modules/@noble/ciphers` entry (line 504) and the nostr-tools dependency reference (line 2495), so NO download or re-resolution is needed. However, the root package `packages[""].dependencies` block (lines 10–19) does not yet list @noble/ciphers. Once package.json gains the direct dependency, the lockfile root entry must list it too or `npm ci` fails with "out of date" — that is the install-requires-it condition. The required lockfile change is therefore exactly one line added to the root dependencies block (Section 7, Step 2), with no other lockfile mutation.

## 5. RFC 4493 test vectors (CMAC-AES-128, Section 4 of RFC 4493)

The three standard vectors (the standard key with the three canonical message lengths) plus Example 4 for complete RFC 4493 coverage. Expected values are public RFC constants; if any vector fails against the installed 2.1.1, that is an escalation trigger (Section 13), never a reason to adjust the test to the code.

| Example | Key (hex) | Message (hex) | Message length | Expected AES-CMAC (hex) |
|---|---|---|---|---|
| 1 | 2b7e151628aed2a6abf7158809cf4f3c | (empty) | 0 bytes | bb1d6929e95937287fa37d129b756746 |
| 2 | 2b7e151628aed2a6abf7158809cf4f3c | 6bc1bee22e409f96e93d7e117393172a | 16 bytes | 070a16b46b4d4144f79bdd9dd04a287c |
| 3 | 2b7e151628aed2a6abf7158809cf4f3c | 6bc1bee22e409f96e93d7e117393172aae2d8a571e03ac9c9eb76fac45af8e5130c81c46a35ce411 | 40 bytes | dfa66747de9ae63030ca32611497c827 |
| 4 | 2b7e151628aed2a6abf7158809cf4f3c | 6bc1bee22e409f96e93d7e117393172aae2d8a571e03ac9c9eb76fac45af8e5130c81c46a35ce411e5fbc1191a0a52eff69f2445df4f9b17ad2b417be66c3710 | 64 bytes | 51f0bebf7e3b9d92fc49741779363cfe |

Examples 1–3 are the "three standard test keys/messages" (the RFC 4493 standard key 2b7e151628aed2a6abf7158809cf4f3c with 0-byte, single-full-block 16-byte, and multi-block 40-byte messages). Example 4 (64 bytes, two full blocks plus partial) completes the RFC 4493 example set.

## 6. Work breakdown — named owners

| Step | Owner (future authorized session) | Artifact |
|---|---|---|
| 1–4 edits below | Implementation Agent (single change-group; checkpoint file first write) | package.json, package-lock.json, src/lib/nfcIssuer.ts, tests/wp06-aes-cmac-vectors.test.ts |
| 5 gates (tsc, vitest, grep, npm ls) | Implementation Agent runs; Test and QA Agent verifies | logs + vector pass count |
| Security review of implementation outputs | Security Agent (before merge/release routing) | SCA/provenance + vector conformance review record |
| Boundary commit at passed gate | Implementation Agent per Work-Package Commit Rule | local commit referencing 28-plan-n424-mfa-lnbits-removal WP-BUILD-01 |

Sequencing: strictly sequential, one change-group. No parallel work on these files.

## 7. Verbatim step-by-step edit instructions

Run all commands in `C:\Users\ov1kn\satnamd`. The implementing session MUST create its checkpoint file (per dispatch resilience standard) before the first command, then execute steps in order, updating the checkpoint after each step.

### Step 1 — package.json: add the exact dependency line

Read `package.json`. In the `dependencies` block, insert one line BEFORE `"@noble/secp256k1": "^1.7.1",` (alphabetical: `@noble/ciphers` < `@noble/secp256k1`):

```json
  "dependencies": {
    "@noble/ciphers": "2.1.1",
    "@noble/secp256k1": "^1.7.1",
    "bcryptjs": "^3.0.2",
```

Exact pin, no caret, no tilde. No other line in package.json changes.

### Step 2 — package-lock.json: add the direct reference to the root dependencies block

Preferred (deterministic, no node_modules change): run

```powershell
npm install --package-lock-only --no-audit --ignore-scripts
```

This reconciles only the lockfile. Because @noble/ciphers 2.1.1 is already resolved in the lockfile (line 504 entry) and already present in node_modules, no download occurs and no node_modules mutation happens. Fallback if the command attempts unexpected network access: manually edit the root block `packages[""].dependencies` (currently lines 10–19) to add `"@noble/ciphers": "2.1.1",` as its first entry, matching Step 1's alphabetical position, and change nothing else in the lockfile.

### Step 3 — src/lib/nfcIssuer.ts: replace the SHA-256 stub with real AES-CMAC

Edit 3a — replace the import line (line 7):

Old:

```ts
import { createHash, randomBytes } from "node:crypto";
```

New:

```ts
import { randomBytes } from "node:crypto";
import { cmac } from "@noble/ciphers/aes.js";
```

Edit 3b — replace the prfCmac stub body (lines 12–16):

Old:

```ts
function prfCmac(key: Uint8Array, msg: Uint8Array): Uint8Array {
  // Stub CMAC — replace with @noble/ciphers AES-CMAC when installed; stub passes tsc + deterministic for tests
  const h = createHash("sha256").update(key).update(msg).digest();
  return h.subarray(0, 16);
}
```

New:

```ts
function prfCmac(key: Uint8Array, msg: Uint8Array): Uint8Array {
  // Real AES-CMAC (RFC 4493, NIST SP 800-38B) via @noble/ciphers 2.1.1 (exact pin).
  // IssuerKey is 16 bytes -> AES-128; cmac(key, msg) returns the 16-byte tag.
  return cmac(key, msg);
}
```

The function signature `prfCmac(key: Uint8Array, msg: Uint8Array): Uint8Array` is unchanged. `prfCmac` remains module-private (not exported). `verifyScanStub` (lines 33–38) and the trailing Express-mount comment (lines 40–44) are NOT modified. Header comment (lines 1–6) already describes AES-CMAC PRF and stays.

### Step 4 — NEW file tests/wp06-aes-cmac-vectors.test.ts

Create the file with exactly the following content. Import style matches the existing test convention (`import { describe, it, expect } from "vitest";`, relative source imports with `.js` specifier per NodeNext; existing tests use `../src/...` from `tests/`).

```ts
/**
 * WP-BUILD-01 — AES-CMAC conformance (RFC 4493) plus deriveCardKeys regression.
 * Proves the installed @noble/ciphers 2.1.1 `cmac` implements RFC 4493 CMAC-AES-128
 * on the standard vectors, and that nfcIssuer's prfCmac-driven derivation is
 * deterministic and structurally correct after the SHA-256 stub replacement.
 */
import { describe, it, expect } from "vitest";
import { cmac } from "@noble/ciphers/aes.js";
import { deriveCardKeys } from "../src/lib/nfcIssuer.js";

const KEY = Buffer.from("2b7e151628aed2a6abf7158809cf4f3c", "hex");

// RFC 4493 Section 4 examples (CMAC-AES-128). Expected values are public RFC constants.
const RFC4493_VECTORS: { msgHex: string; expected: string }[] = [
  { msgHex: "", expected: "bb1d6929e95937287fa37d129b756746" }, // Example 1, 0 bytes
  { msgHex: "6bc1bee22e409f96e93d7e117393172a", expected: "070a16b46b4d4144f79bdd9dd04a287c" }, // Example 2, 16 bytes
  { msgHex: "6bc1bee22e409f96e93d7e117393172aae2d8a571e03ac9c9eb76fac45af8e5130c81c46a35ce411", expected: "dfa66747de9ae63030ca32611497c827" }, // Example 3, 40 bytes
  { msgHex: "6bc1bee22e409f96e93d7e117393172aae2d8a571e03ac9c9eb76fac45af8e5130c81c46a35ce411e5fbc1191a0a52eff69f2445df4f9b17ad2b417be66c3710", expected: "51f0bebf7e3b9d92fc49741779363cfe" }, // Example 4, 64 bytes
];

describe("RFC 4493 AES-CMAC vectors (@noble/ciphers 2.1.1)", () => {
  it.each(RFC4493_VECTORS)("passes RFC 4493 example (message length $msgHex.length / 2 bytes)", ({ msgHex, expected }) => {
    const tag = cmac(new Uint8Array(KEY), Buffer.from(msgHex, "hex"));
    expect(tag).toHaveLength(16);
    expect(Buffer.from(tag).toString("hex")).toBe(expected);
  });
});

describe("nfcIssuer deriveCardKeys after real-CMAC replacement", () => {
  const issuerKey = new Uint8Array(KEY); // 16 bytes -> AES-128
  const uid = Buffer.from("04010203040506", "hex");

  it("derives 16-byte K0..K4 and a 16-hex-char id, preserving version", () => {
    const ck = deriveCardKeys(issuerKey, uid, 0);
    expect(ck.k0).toHaveLength(16);
    expect(ck.k1).toHaveLength(16);
    expect(ck.k2).toHaveLength(16);
    expect(ck.k3).toHaveLength(16);
    expect(ck.k4).toHaveLength(16);
    expect(ck.id).toMatch(/^[0-9a-f]{16}$/);
    expect(ck.version).toBe(0);
  });

  it("is deterministic across calls (regression lock-in)", () => {
    const a = deriveCardKeys(issuerKey, uid, 0);
    const b = deriveCardKeys(issuerKey, uid, 0);
    expect(Buffer.from(a.k0)).toEqual(Buffer.from(b.k0));
    expect(Buffer.from(a.k1)).toEqual(Buffer.from(b.k1));
    expect(Buffer.from(a.k2)).toEqual(Buffer.from(b.k2));
    expect(Buffer.from(a.k3)).toEqual(Buffer.from(b.k3));
    expect(Buffer.from(a.k4)).toEqual(Buffer.from(b.k4));
    expect(a.id).toBe(b.id);
  });
});

// Optional regression snapshot (label it as such): after the RFC 4493 vectors pass,
// record the exact deriveCardKeys output for the fixed issuerKey/uid/version above as
// hex constants and assert equality. Values are computed from the verified-conformant
// real CMAC at implementation time — this is a stability snapshot, not an independent vector.
```

The mandatory conformance proof is the four RFC 4493 KATs. The deriveCardKeys tests exercise the integration through the swapped prfCmac without encoding stub-era values (none exist in the baseline suite — verified by grep).

## 8. Acceptance criteria per step with exact test commands

All commands run in `C:\Users\ov1kn\satnamd`. Capture raw output to the evidence paths named below.

- Step 1 acceptance: `package.json` contains exactly `"@noble/ciphers": "2.1.1",` in `dependencies`; no caret/tilde; no other dependency line changed. Evidence: `git diff package.json` shows a one-line insertion.
- Step 2 acceptance: the lockfile root `packages[""].dependencies` block contains `"@noble/ciphers": "2.1.1",`; the `node_modules/@noble/ciphers` entry (line 504) is unchanged (still 2.1.1); no other lockfile diff. Gates:

```powershell
npm ls @noble/ciphers        # must report @noble/ciphers@2.1.1, no invalid/unsatisfied
npm ci --dry-run             # exit 0: lockfile consistent with package.json
```

- Step 3 acceptance: `src/lib/nfcIssuer.ts` has no `createHash`, no `sha256`, no "Stub CMAC" text; `prfCmac` body calls `cmac(key, msg)`; signature unchanged. Gates:

```powershell
rg -n "createHash|sha256|Stub CMAC" src/lib/nfcIssuer.ts   # must find NO matches (exit 1)
rg -n "noble/ciphers" src/lib/nfcIssuer.ts                 # must find exactly 1 match: the aes.js import
```

- Step 4 acceptance: the vector file exists and the RFC 4493 KATs pass (4/4), plus deriveCardKeys tests pass. Gate:

```powershell
npx vitest run tests/wp06-aes-cmac-vectors.test.ts
```

- Full-gate acceptance (change-group exit gate, per approved build plan):

```powershell
npx tsc --noEmit > "C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\evidence\wp-build01-tsc.log" 2>&1
# exit code must be 0 and the log empty
npx vitest run > "C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\evidence\wp-build01-vitest.log" 2>&1
# exit 0; the log must show ALL suites passing including tests/wp06-aes-cmac-vectors.test.ts with 4/4 vectors
```

Acceptance is met only when: tsc exit 0 with empty output; vitest exit 0 with the vector file showing the RFC 4493 KATs passing plus the full baseline suite green (baseline: all pre-existing test files — no baseline test asserts stub-derived values, verified by grep, so no existing test update is expected); the grep gate is clean; `npm ls @noble/ciphers` reports 2.1.1; `npm ci --dry-run` exits 0; no issuer mount uncommented. Each gate is falsifiable: any non-zero exit, any skipped test, any vector mismatch, any remaining `sha256`/`createHash`/`Stub CMAC` text in nfcIssuer.ts, or any lockfile drift fails the gate.

## 9. Deletion disposition (adopted from LRN-2026-071)

The SHA-256 stub is replaced: delete-from-repo of the stub BODY — the `createHash("sha256").update(key).update(msg).digest()` + `subarray(0, 16)` body and the "Stub CMAC — replace with @noble/ciphers AES-CMAC when installed; stub passes tsc + deterministic for tests" comment are removed from `src/lib/nfcIssuer.ts`, and the now-unused `createHash` import line is removed from the file. The function signature `prfCmac(key: Uint8Array, msg: Uint8Array): Uint8Array` is KEPT. `verifyScanStub` is NOT deleted, hidden, or quarantined (it is a scan-path stub, not a SHA-256 stub; real scan verification is WP-BUILD-03). No route, content, or surface other than the stub body is removed. This disposition reading is unambiguous: the stub body is deleted from the repo and replaced by real code in the same function; the signature survives.

## 10. Preserve-before-delete (adopted from LRN-2026-071)

The deleted stub body is non-regenerable only in the sense that it is a deliberate removal; it remains recoverable from tracked git history, so the preserve artifact is the existing boundary commit set — no branch or stash is required. Preserve artifacts (state as recorded from `git log` on C:\Users\ov1kn\satnamd):

- Baseline (current HEAD, pre-change-group state): c7c82f66ac8f1ef98ac644720ab35f239eb10762 — "fix(satnamd): fail-closed boot when critical secrets missing (F-SEC-03)"
- Earlier boundary commit: 5ff48e3cbd963a242f87dabb866c7f8f8216a3e7 — "fix(satnamd): fail-closed pay when no rail configured (F-SEC-01)"
- Earlier boundary commit: b977e4c9531242963a5a2ea212a9725c9ad98d4e — "fix(satnamd): remove demo mock tag response and generator (F-SEC-02)"
- Earlier boundary commit: 6fcc14f6d98d14c0aa4b8eb95f403e0c55185e37 — "chore(satnamd): initial adopt-from-disk snapshot"

If the wrong disposition were ever suspected, the stub body can be restored from any of these commits. No new preserve artifact is created by this change-group.

## 11. Rollback

- If the WP-BUILD-01 gate PASSES and the boundary commit is created (local commit per Work-Package Commit Rule, message referencing 28-plan-n424-mfa-lnbits-removal WP-BUILD-01): rollback is `git revert <wp-build01-commit-sha>` in C:\Users\ov1kn\satnamd, then re-run `npx tsc --noEmit` and `npx vitest run` to confirm return to baseline (c7c82f6 state: stub-era code, no vector file).
- If the gate FAILS before any commit: restore the three edited files from the baseline and delete the new test file:

```powershell
git checkout -- package.json package-lock.json src/lib/nfcIssuer.ts
Remove-Item tests/wp06-aes-cmac-vectors.test.ts
npx tsc --noEmit
npx vitest run
```

No separate backup files are needed: the pre-edit state is tracked at the boundary commit set in Section 10. The prior lockfile is restored by the `git checkout -- package-lock.json` step. Rollback is complete only when tsc exits 0 and vitest returns to the baseline suite state.

## 12. Commit evidence

No commit was made to produce this plan (plan only). The implementing session, at a passed gate, creates ONE local commit for this change-group (per the Work-Package Commit Rule) with a message referencing the plan id; the gate message must state the commit SHA. No push, no branch creation, no remote operation is authorized by this plan.

## 13. Loop-vs-escalate call

Loop (fix within the change-group, re-run gates) when the deviation is self-contained and inside the allow-list — e.g., a formatting difference in the new test file, an import specifier variant that resolves to the same already-installed symbol, or a whitespace/JSON-formatting difference in the edited files.

Escalate to the Engineering Lead (and the founder where the item is a founder-gated decision) when ANY of the following occurs — do not patch around it:

1. The installed API does not match this plan — e.g., `cmac` is not exported from `@noble/ciphers/aes.js`, or its signature differs from `(key: Uint8Array, message: Uint8Array) => Uint8Array`. (Verified NOT the case today on disk; re-verify at implementation time.)
2. A second dependency is required — any import from a package other than `@noble/ciphers` (the already-installed 2.1.1). Importing `@noble/ciphers/utils.js` helpers does NOT count: same package, same version, already installed. Any NEW package, or any version drift of @noble/ciphers away from 2.1.1, escalates (AUTH-KIT-INSTALL gate: Security review plus explicit founder approval).
3. The RFC 4493 vectors FAIL against the installed 2.1.1 — that would mean the package does not implement RFC 4493 as documented; escalate rather than adjusting vectors to code.
4. Any need to touch a file outside the strict allow-list — e.g., verifier.ts SUN wiring, src/index.ts mount edits, or updating an existing baseline test that unexpectedly asserts stub-derived values (grep says none exist; if one surfaces, that is a discovery to escalate, not silently edit).
5. Any lockfile operation attempts a download or version change (i.e., the "already installed, no download" premise breaks).

## 14. Security-review triggers and routing

This change-group triggers Security Agent review: new dependency on a money-adjacent crypto path (SUN/Cmac on the issuer path), provenance plus SCA/audit posture [REQUIRES VERIFICATION] carried from the build plan entry gate, and vector conformance. Routing after implementation: Implementation gate -> Test and QA verification -> Security review -> (no release/deploy in this change-group; deploy requires a separate Founder Deployment Authorization). Open Critical findings block merge/release routing; open High findings require written founder risk acceptance. No risk is accepted in this plan.

## 15. Data, tenant, privacy, and integration impact

No customer data, PII, payment data, or production exports are handled. No mount wiring occurs, so no new authenticated surface exists after this change-group. The swap changes only the internal PRF; deriveCardKeys/verifyScanStub exports and the unwired mount comments are unchanged. The PWA must not code against issuer paths until WP-BUILD-03 lands.

## 16. Migration, rollback, observability, health-check

No migration. Rollback per Section 11. Observability: no new logs in this change-group (prfCmac is pure computation; existing verifier.ts logging untouched). Health-check: none added; the unauthenticated /health route is WP-BUILD-06/07 scope.

## 17. Deployment requirement and authorization need

No deployment, merge to production, migration, or production configuration change is authorized by this plan or performed by this session. Future deploy requires a valid Founder Deployment Authorization matching exact artifact, environment, scope, and window, plus closed or accepted findings.

## 18. Assumptions and conflicts

- Founder task instruction is the authority for the exact pin (2.1.1), the strict allow-list (four files), and the pre-verified install premise. Where the approved build plan's WP-BUILD-01 allow-list additionally names verifier.ts, this change-group deliberately narrows to the founder's list; the difference is recorded in Section 2 and does not reduce security gates (SUN wiring remains founder-gated under WP-BUILD-03).
- The build plan's baseline gate outputs (tsc 0, 85 vitest passes) are taken as recorded; the current tree also contains the wp06-fail-closed-boot suite added by the F-SEC-03 boundary commit, so the exact pre-change pass count is re-established by the implementing session's baseline vitest run, not assumed here.
- Node engine compatibility: @noble/ciphers 2.1.1 requires node >= 20.19.0; satisfied on disk because the package is already installed and resolved in this tree (lockfile engines recorded), so no node upgrade is required or authorized.
- [REQUIRES VERIFICATION] items carried to implementation/Security review: SCA/audit posture and secret-scan/SAST coverage of the implementation output; exact baseline vitest pass count at implementation time; re-verification that `cmac` is still exported exactly as declared in Section 4.3 at the moment of implementation.

## 19. Recommended next action

Founder approves this change-group plan (or amends), then authorizes the single implementation dispatch (Implementation Agent) with checkpoint-file mandate, bounded to the four-file allow-list, gated on tsc 0 plus full vitest green plus the RFC 4493 vector pass plus the grep gate, followed by Test and QA verification and Security review before any merge/release consideration.

## 20. Findability footer

File existence: this artifact exists at C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-build01-plan.md (confirmed by successful write). Checkpoint exists at C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\checkpoint-wp-build01-plan-2026-09-28.md (written first, session id wp-build01-plan-2026-09-28, plan id 28-plan-n424-mfa-lnbits-removal). Grep round-trip: search for marker WP-BUILD-01-CHANGE-GROUP-2026-09-28 in the plan folder returned matches in this file (marker line plus this footer line — one grep round-trip completed and recorded here).
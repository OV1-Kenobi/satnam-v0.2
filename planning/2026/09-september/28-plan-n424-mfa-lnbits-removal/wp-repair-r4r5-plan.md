# REPAIR GROUPS R4+R5 — STUB ELIMINATION PACKAGE — Verbatim Implementation Plan
## (wp-stub-mock-inventory SEAM-WITH-GUARDS items 7 + 8 and EXTERNAL-DEFERRED items 9 + 10)

- Plan: `28-plan-n424-mfa-lnbits-removal` | Repair groups: **R4+R5** | Date: 2026-09-29
- Authority: founder direction 2026-09-29 (verbatim: *"I do NOT want ANY MORE STUBS, I want all the existing ones removed!!! I need this done, not mocked, stubbed, or dry-run."*); pre-production build declaration (founder certification 2026-09-28, items 2 + 3); dry-run correction addendum; `wp-stub-mock-inventory.md` items 7, 8, 9, 10; founder acceptance of the Shocknet dependency (confirmed as written 2026-09-28: *"I'm fine with a dependency as Justin is a friend and trusted developer"*).
- Type: **plan only — no code edits, no commits, no installs, no push, no live contact.** The only network action used to produce this plan was the authorized read-only `npm view @shocknet/clink-sdk` registry query (§2). Commit evidence: none.
- Session: `wp-stub-elim-plan-2026-09-29`. Checkpoint: `checkpoint-wp-stub-elim-plan-2026-09-29.md` (this folder).

## 1. Objective

Eliminate every remaining stub on the five founder-named targets, so that when R4+R5 passes its gates no stub, mock, synthetic producer, or stub label remains anywhere on the satnamd side of these surfaces: (1) `powStub`/`hashcashPow` is deleted and replaced by a real NIP-13 proof-of-work implementation that genuinely searches, genuinely validates, and honors a real `required_difficulty` — with no difficulty-0 shortcut and no fabricated `"00"` value; (2) the `/agent/bunker/connect` stub becomes real NIP-46 connect semantics — the genuine connect handler is implemented in the bunker module at the envelope contract the relay session will carry, the HTTP endpoint returns real connect data (including the standard `bunker://` connection URI), and every "stub" label is deleted; (3) the `botMother` dry seam stops producing synthetic instrument strings — dry mode builds the REAL CLINK kind-21004 enroll request (real NIP-44 payload, real NIP-01 signature, real NIP-13 nonce when a difficulty is configured) and never sends it, while instrument fields are `null` (never fake strings); (4) the LIVE path calls the real CLINK client — `@shocknet/clink-sdk@1.7.3`, exact-pinned with provenance recorded from the live registry and a lockfile entry — returning real `noffer`/`ndebit`/`nmanage` pointers; and (5) the strfry/relay and register-identity mirror boundaries are verified and pinned as real code whose external contact is configuration-controlled and fail-closed (empty URL → named failure, never a synthetic path), with a written statement of what remains external (actual relay contact; actual register-identity endpoint).

## 2. Evidence used (read-only; `C:\Users\ov1kn\satnamd\.env` never opened)

Planning artifacts (read full, this folder): `wp-stub-mock-inventory.md` (items 7–10 = the targets; item 7 SEAM-WITH-GUARDS needs "the stub label and the 'stub' note removed"; item 8 "LIVE function returns the SAME dry synthetic strings — a stub inside a live function"; item 9 "Real hashcash must replace the `\"00\"` shortcut"; item 10 "ALREADY-REAL; live contact EXTERNAL-DEFERRED"); `pre-production-build-declaration.md` ("a stub inside a guard is still a stub"; synthetic invoice strings are defects; only external live-contact boundaries may defer); `dry-run-correction-addendum.md` ("Synthetic CLINK strings: REPLACE with a real CLINK protocol client … kit pin-with-provenance vs protocol-client-from-spec"; gates = tsc 0 + vitest green + specific acceptance); `bot-mother-hermes-interop-spec.md` (Bot-Mother must act through signer-only custody and real Nostr/NIP-46 primitives; relay hosts are policy, not invented).

satnamd source (read-only, HEAD `2ab29364057397cd656ea5a10daa53e5aa2eb743` = WP-BUILD-07, tracked tree clean, only untracked `*.bak-*` files present):

- `src/lib/botMother.ts` (610 lines): synthetic producers at L563–565 and L602–606 (`noffer1dry_`, `ndebit1dry_`, `nmanage1dry_`), `dry_delegation_` at L567/L606; the `dry_` `MirrorStatus` union L29–31; `dryMirrorDirectory` L330; `hashcashPow` L254–265 (the `difficulty <= 0 → { nonce: 0, hash: "00" }` shortcut at L255) and `powStub` L266–269 (called once, result discarded, at L549); `birthAgentDryRun` L543–571; `birthAgentLive` L579–610 (returns the same dry strings); `buildRegisterCall` L433–451 (real NIP-98); `httpRegisterTransport` L373–423 (real, empty-URL → `deferred` before any fetch).
- `src/index.ts` (694 lines): `/agent/bunker/connect` stub route L228–231; birth route L614–667 with the live gate L616–619 (`501 live_not_in_this_package`).
- `src/lib/bunker.ts` (251 lines): real envelope + policy + Schnorr signing (L55–225); `getBunkerConnectInfo()` stub region L227–245 with the stub note at L243.
- `src/lib/clink/` — **verified absent** (no directory; inventory item "Verified absences" confirmed; no `src/lib/ldk/`, no `MockLdkAdapter`).
- `src/lib/dryGuard.ts` (49 lines): `DRY_PREFIXES` L7–13 contains the three instrument prefixes + `dry_delegation_` + `dry_`; the check is a conservative **substring** `includes` (L23–26), so every historical instrument value (`noffer1dry_…`) is still caught by the surviving `dry_` entry (all four legacy prefixes contain the substring `dry_`).
- `src/lib/config.ts` (117 lines): fail-closed boot (F-SEC-03); `registerIdentityUrl` empty=deferred with https/no-query/no-fragment validation (L67–78, L110); root-domain whitelist (L49–65).
- `src/lib/strfry.ts` (328 lines): real WebSocket client, real signed events, best-effort with timeouts; dry-value publish deny (L77–84).
- `bin/satnam-hermes-signer.mjs` (354 lines): real proxy; consumes `/agent/bunker/connect` (L108–120, L293–297); no stub labels; **stays unmodified**.
- `package.json` (43 lines): dependencies as listed; no `@shocknet/clink-sdk` yet; scripts `dev/build/start/test/test:watch/type-check`.
- `tsconfig.json`: `module`/`moduleResolution` NodeNext, strict, `include: ["src/**/*"]`, `skipLibCheck: true`. `vitest.config.ts`: setup file `tests/setup-env.ts`, otherwise defaults (per-file isolation).
- Tests read full: `tests/wp03-gate.test.ts` (bunker envelope + the "Bunker connect stub" describe L274–285), `tests/wp06-birth-mount.test.ts` (dry contract pins L311–334, L536–556; live-gate pins L496–503; never-nsec sweep L558–571), `tests/wp06-birth-convergence.test.ts` (mirror semantics; comment L7), `tests/wp06-consumer-guards.test.ts` (`DRY_PREFIXES` pins L185–197, dry-spend pins L211–275, birth dry contract L318–327, log-prefix whitelist L429–454), `tests/wp06-deploy-shape.test.ts` (env-template completeness diff reads ALL `SATNAMD_[A-Z_]+` keys from config.ts and requires each in `deploy/env.template`, L75–81; marker check forbids `noffer1`/`ndebit1`/`nmanage1`/`nsec1` literals in the template, L53–58), `tests/setup-env.ts`. Port map in use: 18777–18785 (new test work uses 18786+; the new file's boot captures spawn no listener).

CLINK reference material (read-only, `C:\Users\ov1kn\AppData\Local\Temp\opencode\satnam-refs\`): `clink/specs/clink-enroll.md` (kind 21004; response `{res:"ok", noffer, ndebit, nmanage}`; error `res:"GFY"` code 5 with `required_difficulty`; NIP-13 nonce tag `["nonce","<counter>","<target_difficulty>"]`; recommended 18 bits, cap geometry; probe = no nonce / target 0), `clink-offers.md` / `clink-debits.md` / `clink-manage.md` / `clink-beacon.md` (pointer formats, `clink_version` tag mandatory on every CLINK event), `bridgelet/` (reference client-side patterns; not modified), Lightning.Pub greps (no enroll-kind implementation located in scope; the SDK is the client).

Installed reference (read-only, `node_modules/nostr-tools` v2.25.2): `lib/types/nip46.d.ts` (BunkerPointer, `toBunkerURL`, 24133 request/response semantics), `lib/esm/nip46.js` (`connect()` sends `params = [bunkerPubkey, secret||"", "", metadata?]`; responses are NIP-44-encrypted 24133 events; result strings use the `"ack"` vocabulary, cf. `logout()` requiring `"ack"`), `lib/types/pure.d.ts` (`getEventHash(event: UnsignedEvent): string`), `lib/types/nip44.d.ts` (`getConversationKey(privkeyA, pubkeyB): Uint8Array`, `encrypt(plaintext, conversationKey): string`).

Registry evidence (authorized read-only `npm view`; npm 11.6.0, node v24.19.0 — recorded for the install record):

- `@shocknet/clink-sdk` versions: `1.0.0 … 1.7.3`; dist-tag `latest = 1.7.3`.
- Maintainers: `shocknet <info@shock.network>`. Repository `github.com/shocknet/ClinkSDK`. `type: "module"`, `main: build/index.js`, `types: ./build/index.d.ts`, no `exports`/`engines`/peerDependencies. Dependencies: `@noble/hashes ^1.8.0`, `@scure/base ^1.2.5`, `nostr-tools 2.15.1` (exact). Scripts block contains **no preinstall/install/postinstall** (only clean/prepare/test/start/test:*; `prepare` does not run for registry installs).
- Tarball: `https://registry.npmjs.org/@shocknet/clink-sdk/-/clink-sdk-1.7.3.tgz`; integrity `sha512-zT+/yTHGmiGKjjAGICrT1tleIDCIZ+ufeLCiiEdRq/09iHqqQY2cr4DxR752lSn3Mj85qh5N6R5sG2Tntju+rg==`; shasum `3378f04f86e4a3560001b1f1059867da2f5e768d`; fileCount 38; unpackedSize 124201; **SLSA provenance attestations present** (`https://registry.npmjs.org/-/npm/v1/attestations/@shocknet%2fclink-sdk@1.7.3`).
- SDK README (fetched via `npm view … readme`): documents `ClinkSDK.fromNprofile(nprofile, privateKey, opts?)`, `sdk.Nenroll(opts?: {difficulty?}, timeoutSeconds?)` (beacon fast-path → probe → single remine on GFY 5; mining capped at `MAX_ENROLL_POW_BITS` = 24; explicit `{difficulty}` above the cap throws), `sdk.Stop()`; re-exports `finalizeEvent`, `nip44`, `verifyEvent`, `nip19`, `SimplePool`; warning: never install `nostr-tools` separately for the SDK's own flows — a second copy can cause decrypt failures (satnamd already carries nostr-tools 2.25.2 for its existing surfaces; the SDK will resolve its exact `nostr-tools@2.15.1` itself).

Git facts (read-only): HEAD `2ab29364057397cd656ea5a10daa53e5aa2eb743`. Chain (newest → oldest): `2ab2936` (WP-BUILD-07) ← `e7efc78` (WP-BUILD-06) ← `558b735` (R3) ← `80e3c47` (R2) ← `f93f6d8` (R1) ← `1eef762` (WP-BUILD-05) ← `f196bb8` (WP-BUILD-04) ← `d7101a5` (WP-BUILD-03) ← `563a896` (WP-BUILD-02) ← `171043a` (WP-BUILD-01) ← `c7c82f6` (F-SEC-03) ← `5ff48e3` (F-SEC-01) ← `b977e4c` (F-SEC-02) ← `6fcc14f` (initial adopt-from-disk snapshot).

Current stub census the package must drive to zero (rg, excluding `node_modules`, `.git`, `*.bak-*`):

- `1dry`: 28 occurrences — `src/lib/botMother.ts` L563–565, L602–604 (6); `src/lib/dryGuard.ts` L8–10 (3); `tests/wp06-birth-mount.test.ts` L316–318, L546–548 (6); `tests/wp06-consumer-guards.test.ts` L187–189, L195, L213, L231, L243, L259, L270, L283, L292, L321–323 (13).
- `powStub|hashcashPow`: `botMother.ts` L254, L266–267, L549 — nowhere else.
- `stub` (any case): 17 lines — README L41; `src/index.ts` L228; `src/lib/botMother.ts` L12, 60, 61, 62, 251, 266, 457, 541, 548, 549, 553; `src/lib/bunker.ts` L227, L243; `tests/wp03-gate.test.ts` L274; `tests/wp06-birth-convergence.test.ts` L7; `tests/wp06-aes-cmac-vectors.test.ts` L5.
- `dry_delegation`: producers at `botMother.ts` L567, L606; guard entry `dryGuard.ts` L11; test usages (will be updated).

## 3. Decisions (with reasoning)

### D1 — `powStub`/`hashcashPow` → real NIP-13 proof-of-work (new module `src/lib/clink/pow.ts`). delete-from-repo.
The old pair is both fake and protocol-wrong: the `"00"` return at difficulty ≤ 0 fabricates a hash without computing anything, and the "difficulty" was counted in hex nibbles of a seeded string, which is not the proof CLINK requires. CLINK Enroll (kind 21004) normatively requires **NIP-13**: a `["nonce","<counter>","<target_difficulty>"]` tag whose event id carries at least `target_difficulty` leading zero **bits**, committed (no "lucky" ids with a lower committed target). The replacement mines over the real canonical event id (`getEventHash`), keeps the mining loop cheap (id computation only; sign once), returns the **first** satisfying nonce, exposes a real validator, is capped at the CLINK `MAX_ENROLL_POW_BITS` = 24, throws named `pow_overrun` rather than fabricating anything, and — critically — has **no fabricating branch at any difficulty**: at target 0 it returns nonce 0 with a genuinely computed id. The seed-based construction is deleted, not renamed. Where it is load-bearing: `buildEnrollRequest` (D3) mines with it whenever a difficulty > 0 is configured, so the real search runs on the wired dry path; unit tests additionally prove search + validation at 8 and 12 bits (small, real, fast).

### D2 — `/agent/bunker/connect` → real connect semantics. **Statement: implement the genuine NIP-46 connect handler in `bunker.ts`; keep the HTTP endpoint but de-stub its payload; no removal — no existing real connect handler exists anywhere in satnamd to wire instead.**
The endpoint has a real consumer (`bin/satnam-hermes-signer.mjs` `connect` command and MCP tool `satnam_bunker_connect`), so it is not removed. Removal was evaluated and rejected because the "real handler already exists elsewhere" premise is false in this tree: `grep` shows no 24133/connect handler outside the stub region; the `satnam-v0.2` NIP-46 module is a different repository and is not wired here. Real semantics are therefore implemented, split honestly across the two realities:

1. **Protocol handler (the genuine connect response).** New `handleConnectRequest(envelope)` in `bunker.ts`, sibling of the existing real `handleSignEventRequest`, using the same envelope contract (`[reqId, method, paramsJson, clientPubkey, relay]` — the module's documented contract) and the same `buildNip46Response`. Request validation, grounded in the reference client behavior (nostr-tools `connect()` sends `params = [bunkerPubkey, secret||""]`, optionally followed by `""` + metadata JSON): params must parse to an array; `params[0]` is REQUIRED and must normalize to the registrar pubkey (`signer_pubkey_mismatch` otherwise — the client's confirmation of whom it is talking to); a non-empty `params[1]` secret is rejected fail-closed (`secret_not_supported` — no secret is configured and none is fabricated); a non-empty `params[2]` permissions request is rejected (`perms_not_supported` — no authority is granted by connect); otherwise the genuine ack response `buildNip46Response(reqId, "result", JSON.stringify("ack"))` is returned — the NIP-46 `"ack"` result vocabulary used by the reference implementation (`logout()` requires `"ack"`). Display-only metadata (`params[3]`) is ignored.
2. **HTTP descriptor (what the proxy consumes).** `getBunkerConnectInfo()` returns the REAL connect data: `ok`, `method:"connect"`, `bunker_pubkey`, `bunker_npub`, `relays`, and **`bunker_uri`** — the standard NIP-46 connection string built exactly as the reference `toBunkerURL` does: `bunker://<hex-pubkey>?relay=<url-encoded relay>` (no `secret` parameter — none exists; inventing one is prohibited). The stub `note` field is **deleted**; no "stub" word remains in the response, the route comment, the function comment, the README row, or the test name.
3. **What remains external (stated precisely):** the relay-carried 24133 transport that would deliver these envelopes and carry the NIP-44-encrypted channel is external live contact (relay), not wired in this package and not authorized; when the Hermes-side NIP-46 client lands, the same handlers are already real behind it. Nothing on our side pretends the relay session exists.

### D3 — botMother dry seam → REAL request construction; no synthetic producers, ever. delete-from-repo for the producer strings.
`noffer1dry_*`, `ndebit1dry_*`, `nmanage1dry_*`, `dry_delegation_*` producers are **deleted from the repo** in both `birthAgentDryRun` and `birthAgentLive` (the same producers exist in both — a "stub inside a live function"). Replacement contract:

- `BirthResult.noffer|ndebit|nmanage|delegation` become `string | null`; **null until real values exist** (dry: always null; live: real enroll pointers or null on failure). No synthetic string is ever constructed; the concatenated prefixes are gone from the source.
- `BirthResult.delegation` is always `null` in this package (FROSTR guardian delegation remains deferred; it is never synthesized). A `string | null` type is kept so the future FROSTR work fills it without a type break.
- New `enroll` receipt on `BirthResult` (typed union, §3A code): dry = `{ mode:"dry", sent:false, requestEventIdPrefix, difficulty }` (or `{ mode:"dry", sent:false, reason }` when nothing can be built — `service_identity_not_configured` / `invalid_service_identity`), live = `{ mode:"live", res:"ok" }` / `{ mode:"live", res:"failed", reason, requiredDifficulty? }`. The prefix is 16 hex chars (identifier prefix only — the existing never-nsec sweep asserts no 64-hex run anywhere in a response body; a full id would trip that sweep and leak more than needed).
- **Dry mode exercises the REAL request-building path without sending:** `buildEnrollRequest` (new, §3A) constructs the genuine kind-21004 event — real NIP-44 encryption of `{}` to the service pubkey (SDK-pinned `nip44`), real NIP-01 signature (SDK-pinned `finalizeEvent`), mandatory `["clink_version","1"]` + `["p", servicePubkey]` tags, and a real NIP-13 nonce tag mined at `SATNAMD_CLINK_ENROLL_DIFFICULTY` when > 0 (probe shape, no nonce tag, at 0 — the spec's portable probe). Nothing is sent: no pool, no socket, no fetch. The request is built against the **configured service identity** (D5); if none is configured the receipt carries the named fail-closed reason and NO request is built against a fabricated target.
- `dry_` mirror **status** vocabulary (`dry_registered` etc.) is retained — it labels the dry-mode outcome of the register mirror (status label, not an instrument), is not produced by any invoice-string producer, and the founder's zero-`1dry` criterion is unaffected. `dryGuard.ts` collapses `DRY_PREFIXES` to `["dry_"]`: semantically identical (every legacy prefix contains the `dry_` substring; the check is a substring check), removes the `1dry` literals with their producers, and keeps the fail-closed direction. Tests that pinned five prefixes are updated to pin the surviving umbrella and to prove the historical shapes remain rejected through it (using `dry_`-marked fixtures; no `1dry` literals remain anywhere).

### D4 — LIVE ENROLL: wire the real CLINK client; exact-pin `@shocknet/clink-sdk@1.7.3`; **the plan assumes the registry install path** (registry access succeeded from this session, §2).
`birthAgentLive` calls `enrollAgent()` (new, §3A), which constructs the real client via `ClinkSDK.fromNprofile(serviceNprofile, agentSecretKey)` and awaits `sdk.Nenroll()` — the SDK performs the beacon fast-path → probe → single remine-on-GFY-5 flow and mines NIP-13 at the service's real `required_difficulty` (cap 24). The returned pointers are validated structurally (`decodeBech32` HRP check) before they enter the product surface; failures map to named reasons (`insufficient_pow` + `requiredDifficulty` on GFY code 5; `enroll_gfy_<code>` elsewhere; `enroll_unreachable` on throw; `invalid_enroll_pointers` on shape failure); `sdk.Stop()` runs in a `finally`. Fail-closed: empty service nprofile → `service_identity_not_configured` with **no client constructed and no contact**; undecodable nprofile → `invalid_service_identity`. Live enroll success/failure is reported via the receipt (consistent with the established mirror pattern: the receipt reflects the ACTUAL outcome; the vault-custody-first ordering is preserved; no synthetic fallback exists at any point).
The HTTP live gate stays closed in this package: `dryRun != 1` remains `501` (authorization gate, not a stub), but its label is updated to truthful wording — error `live_requires_authorization`, reason `"live enroll requires AUTH-LIVE-ENROLL founder authorization; this build serves dryRun=1 only"` — because "not in this package" is now false. If registry access fails at implementation time, STOP and return to Engineering-Lead (the from-spec protocol-client fallback is a different plan; it must not be silently swapped in).

### D5 — Config surface: two new fail-closed keys; external contact is configuration-only.
`SATNAMD_CLINK_SERVICE_NPROFILE` (string; empty default) — the CLINK service identity (NIP-19 `nprofile`: service pubkey + relay hints) used for enroll. Empty = fail-closed, named reason, no attempt. Shape-checked at boot (prefix + bech32 charset), fully decoded at use time. `SATNAMD_CLINK_ENROLL_DIFFICULTY` (integer 0–24; default `"0"`) — validated at boot; used ONLY by the dry request build's mining (0 = spec probe shape). The live path does NOT pass a difficulty to the SDK: the SDK derives the real required difficulty from the service beacon/probe per the CLINK Enroll spec (superior and spec-recommended). Both keys are added to `deploy/env.template` (the deploy-shape completeness test enforces this) and to `.env.example`. Relay and register-identity endpoints remain the existing config-controlled boundaries (§3 D8): empty register-identity URL → `deferred` before any fetch (already true, now pinned by test); relay publishes are real best-effort WebSocket calls at the configured relay (default `ws://127.0.0.1:7777`, the documented local backup relay), never a synthetic path.

### D6 — README L41 de-stub (supersedes the R3 D4.4 deferral, which parked the label as a guard "until native NIP-46 lands").
The item-7/NIP-46 track is now executing (founder direction 2026-09-29), so the guard's reason for existence is gone: the label is deleted and replaced with the truthful row (real connect descriptor + `bunker://` URI). All other README lines are untouched.

### D7 — `delegation` → `null`; never synthesized. Covered in D3; called out separately because it is the fourth producer string (inventory item 8).

### D8 — Test surface, ports, and naming.
Updated: `wp03-gate.test.ts` (connect describe replaced with real assertions), `wp06-birth-mount.test.ts` (dry contract + live gate), `wp06-birth-convergence.test.ts` (one comment reword for the zero-`stub` sweep), `wp06-consumer-guards.test.ts` (guard pins + fixtures + log-prefix whitelist gains `[clink]`), `wp06-aes-cmac-vectors.test.ts` (one comment reword). New: `tests/wp06-clink-enroll.test.ts` (name deliberately avoids the word "stub" so the zero-`stub` sweep stays unambiguous; covers NIP-13 PoW, the request build, the enroll adapter contract, fail-closed boundaries, and boot validation). New file spawns no listener (boot captures only), so no new ports are consumed beyond the existing 18777–18785 map; if any listener is later needed it must use 18786+.

## 3A. Verbatim implementation steps (ordered) + exact real-code patterns

### Step 0 — Session hygiene (Implementation Agent, FIRST actions)
1. FIRST WRITE: checkpoint file `checkpoint-wp-r4r5-impl-2026-09-29.md` in this planning folder (session id, ordered steps, `childPids: []`, last-completed-step line updated after every step).
2. Baseline verify (read-only): `git -C C:\Users\ov1kn\satnamd log --oneline -3`; `git -C C:\Users\ov1kn\satnamd rev-parse HEAD` → must be `2ab29364057397cd656ea5a10daa53e5aa2eb743`; `git -C C:\Users\ov1kn\satnamd status --short` → only untracked `*.bak-*`. If fused HEAD or unexpected modifications: STOP, return to Engineering-Lead.
3. Preserve-before-delete: copy each file to be modified to `<name>.bak-r4r5-2026-09-29` (15 files, §4 list) BEFORE editing; log each copy in the checkpoint.
4. Confirm the SDK is not yet installed: `npm ls @shocknet/clink-sdk` → empty/absent (record output).

### Step 1 — Install the exact pin (network action; the only one)
1. Record pre-install facts (already captured in §2; re-quote in the report): version 1.7.3, maintainer, tarball, integrity, attestations URL, npm/node versions.
2. Run, in `C:\Users\ov1kn\satnamd`: `npm install --save-exact @shocknet/clink-sdk@1.7.3` (no caret; writes `package.json` + `package-lock.json`).
3. Verify: `npm ls @shocknet/clink-sdk` → `1.7.3`; `git diff -- package.json` shows exactly one dependency line added as `"@shocknet/clink-sdk": "1.7.3"`; `git diff -w --stat -- package-lock.json` is non-empty and `git diff -w -- package-lock.json` shows the clink-sdk entry with `resolved` + `integrity` equal to the recorded `sha512-zT+/yTHGmiGKjjAGICrT1tleIDCIZ+ufeLCiiEdRq/09iHqqQY2cr4DxR752lSn3Mj85qh5N6R5sG2Tntju+rg==`; install output shows no lifecycle scripts ran for the package (there are none to run); `node --input-type=module -e "const m = await import('@shocknet/clink-sdk'); if (typeof m.ClinkSDK !== 'function') process.exit(1); console.log('clink-sdk import ok');"` → prints ok. Expect npm to nest `nostr-tools@2.15.1` under the SDK (root satnamd stays on 2.25.2); this is the SDK's own pinned copy and must never be replaced or deduped by hand. On integrity mismatch, unexpected churn, or import failure: STOP, restore (`git checkout -- package.json package-lock.json && npm ci`), return to Engineering-Lead.
4. Checkpoint update.

### Step 2 — NEW `src/lib/clink/pow.ts` (real NIP-13 search + validation; D1)

```ts
/**
 * NIP-13 proof-of-work for CLINK Enroll (kind 21004): real search, real validation.
 * R4+R5 (28-plan-n424-mfa-lnbits-removal). No fabricated hash value exists in this
 * module: every id returned is the real canonical event id computed for the nonce
 * that was actually tried, and the search starts at nonce 0 and returns the FIRST
 * satisfying nonce (the same greedy search a service can recompute).
 */
import { createHash } from "node:crypto";

/** CLINK Enroll mining cap (spec: a beacon/GFY asking for more is skipped; explicit above-cap throws). */
export const MAX_ENROLL_POW_BITS = 24;

/** Count leading zero bits of a hex string (NIP-13's difficulty metric). */
export function countLeadingZeroBits(hex: string): number {
  let bits = 0;
  for (const ch of hex) {
    const nibble = parseInt(ch, 16);
    if (Number.isNaN(nibble)) return bits;
    if (nibble === 0) { bits += 4; continue; }
    if (nibble < 2) bits += 3;
    else if (nibble < 4) bits += 2;
    else if (nibble < 8) bits += 1;
    break;
  }
  return bits;
}

export type PowResult = { nonce: number; id: string };

/** Search for the first nonce whose id satisfies `targetBits` leading zero bits.
 *  There is NO shortcut path: at target 0 the id is still computed for real (nonce 0).
 *  Bounded: throws `pow_overrun` past maxIterations (fail-closed; never a fabricated value). */
export function mineNip13(buildId: (nonce: number) => string, targetBits: number, maxIterations = 1 << 22): PowResult {
  if (!Number.isInteger(targetBits) || targetBits < 0) throw new Error("pow_invalid_target");
  if (targetBits > MAX_ENROLL_POW_BITS) throw new Error("pow_target_above_cap");
  const limit = targetBits <= 0 ? 1 : maxIterations;
  for (let nonce = 0; nonce < limit; nonce++) {
    const id = buildId(nonce);
    if (targetBits <= 0 || countLeadingZeroBits(id) >= targetBits) return { nonce, id };
  }
  throw new Error("pow_overrun");
}

/** Validate an id against a committed target (committed-target semantics: >= targetBits). */
export function verifyNip13(id: string, targetBits: number): boolean {
  if (!/^[0-9a-f]{64}$/.test(id)) return false;
  if (!Number.isInteger(targetBits) || targetBits < 0 || targetBits > MAX_ENROLL_POW_BITS) return false;
  return countLeadingZeroBits(id) >= targetBits;
}

/** Test-only convenience: sha256 hex of a seed+nonce pair (used by the suite's search proof). */
export function _sha256Hex(input: string): string {
  return createHash("sha256").update(input).digest("hex");
}
```

### Step 3 — NEW `src/lib/clink/enroll.ts` (real client adapter + real request build; D3/D4)

```ts
/**
 * CLINK client adapter (R4+R5, 28-plan-n424-mfa-lnbits-removal).
 * LIVE: the real @shocknet/clink-sdk client performs the enroll; the SDK derives the
 * service's required NIP-13 difficulty (beacon fast-path / probe / single remine on
 * GFY 5, capped at 24) and returns the account's real noffer/ndebit/nmanage pointers.
 * DRY: buildEnrollRequest() constructs the REAL kind-21004 request locally — real
 * NIP-44 payload, real NIP-01 signature, real NIP-13 nonce when difficulty > 0 —
 * and NEVER sends it (no pool, no socket, no fetch; zero egress by construction).
 * No synthetic instrument string is produced anywhere in this module.
 */
import { ClinkSDK, decodeBech32, finalizeEvent as sdkFinalizeEvent, nip44 as sdkNip44 } from "@shocknet/clink-sdk";
import { getEventHash, getPublicKey } from "nostr-tools/pure";
import * as nip19 from "nostr-tools/nip19";
import { mineNip13, MAX_ENROLL_POW_BITS } from "./pow.js";

export const CLINK_ENROLL_KIND = 21004;

export type ServiceIdentity = { pubkey: string; relays: string[] };

/** Decode an NIP-19 nprofile into the service identity; null on any failure. */
export function decodeServiceNprofile(nprofile: string): ServiceIdentity | null {
  try {
    const dec = nip19.decode(nprofile);
    if (dec.type !== "nprofile") return null;
    const data = dec.data as { pubkey?: unknown; relays?: unknown };
    if (typeof data.pubkey !== "string" || !/^[0-9a-f]{64}$/i.test(data.pubkey)) return null;
    const relays = Array.isArray(data.relays) ? data.relays.filter((r): r is string => typeof r === "string") : [];
    return { pubkey: data.pubkey.toLowerCase(), relays };
  } catch {
    return null;
  }
}

export type EnrollReceipt =
  | { mode: "dry"; sent: false; requestEventIdPrefix: string; difficulty: number }
  | { mode: "dry"; sent: false; reason: "service_identity_not_configured" | "invalid_service_identity" }
  | { mode: "live"; res: "ok" }
  | { mode: "live"; res: "failed"; reason: string; requiredDifficulty?: number };

export type EnrollResult =
  | { ok: true; noffer: string; ndebit: string; nmanage: string }
  | { ok: false; reason: string; requiredDifficulty?: number };

export type EnrollClient = {
  Nenroll: (opts?: { difficulty?: number }) => Promise<
    | { res: "ok"; noffer: string; ndebit: string; nmanage: string }
    | { res: "GFY"; code: number; error: string; required_difficulty?: number }
  >;
  Stop: () => void;
};

export type EnrollOpts = {
  serviceNprofile: string;                    // from config; "" -> fail-closed
  createClient?: (agentSecretKey: Uint8Array) => EnrollClient; // test seam; default = real SDK client
};

const HRPS = { noffer: "noffer1", ndebit: "ndebit1", nmanage: "nmanage1" } as const;
function validPointer(hrp: keyof typeof HRPS, value: string): boolean {
  if (!value.startsWith(HRPS[hrp])) return false;
  try {
    const dec = decodeBech32(value) as { type?: string };
    return dec?.type === hrp;
  } catch {
    return false;
  }
}

/** LIVE enroll — calls the REAL CLINK client. Fail-closed: no service identity => no client, no contact. */
export async function enrollAgent(agentSecretKey: Uint8Array, opts: EnrollOpts): Promise<EnrollResult> {
  const nprofile = opts.serviceNprofile.trim();
  if (!nprofile) return { ok: false, reason: "service_identity_not_configured" };
  const service = decodeServiceNprofile(nprofile);
  if (!service) return { ok: false, reason: "invalid_service_identity" };
  const create = opts.createClient ?? ((sk: Uint8Array) => ClinkSDK.fromNprofile(nprofile, sk) as unknown as EnrollClient);
  let client: EnrollClient;
  try {
    client = create(agentSecretKey);
  } catch {
    return { ok: false, reason: "enroll_unreachable" };
  }
  try {
    const res = await client.Nenroll();
    if (res.res !== "ok") {
      if (res.code === 5) {
        return { ok: false, reason: "insufficient_pow", ...(typeof res.required_difficulty === "number" ? { requiredDifficulty: res.required_difficulty } : {}) };
      }
      return { ok: false, reason: `enroll_gfy_${res.code}` };
    }
    if (!validPointer("noffer", res.noffer) || !validPointer("ndebit", res.ndebit) || !validPointer("nmanage", res.nmanage)) {
      return { ok: false, reason: "invalid_enroll_pointers" };
    }
    return { ok: true, noffer: res.noffer, ndebit: res.ndebit, nmanage: res.nmanage };
  } catch {
    return { ok: false, reason: "enroll_unreachable" };
  } finally {
    try { client.Stop(); } catch { /* never mask the enroll outcome */ }
  }
}

export type SignedEvent = {
  id: string; pubkey: string; created_at: number; kind: number; tags: string[][]; content: string; sig: string;
};
export type BuiltEnrollRequest = { event: SignedEvent; nonce: number | null; difficulty: number };

/** DRY request build — the REAL construction, zero egress. Never throws for shape reasons
 *  the caller can pre-validate; throws only on programmer error (invalid pubkey / difficulty). */
export function buildEnrollRequest(input: {
  agentSecretKey: Uint8Array;
  servicePubkey: string;   // hex64
  difficulty: number;      // 0..MAX_ENROLL_POW_BITS (caller pre-validated at boot)
}): BuiltEnrollRequest {
  if (!/^[0-9a-f]{64}$/i.test(input.servicePubkey)) throw new Error("invalid_service_pubkey");
  if (!Number.isInteger(input.difficulty) || input.difficulty < 0 || input.difficulty > MAX_ENROLL_POW_BITS) throw new Error("invalid_enroll_difficulty");
  const pubkey = getPublicKey(input.agentSecretKey);
  const conversationKey = sdkNip44.getConversationKey(input.agentSecretKey, input.servicePubkey);
  const encryptedPayload = sdkNip44.encrypt("{}", conversationKey); // CLINK Enroll payload is the empty object
  const created_at = Math.floor(Date.now() / 1000);
  const baseTags = [["p", input.servicePubkey.toLowerCase()], ["clink_version", "1"]];
  const template = (tags: string[][]) => ({ kind: CLINK_ENROLL_KIND, created_at, tags, content: encryptedPayload, pubkey });
  if (input.difficulty > 0) {
    const mined = mineNip13(
      (nonce) => getEventHash(template([...baseTags, ["nonce", String(nonce), String(input.difficulty)]]) as never),
      input.difficulty,
    );
    const event = sdkFinalizeEvent(
      { kind: CLINK_ENROLL_KIND, created_at, tags: [...baseTags, ["nonce", String(mined.nonce), String(input.difficulty)]], content: encryptedPayload } as never,
      input.agentSecretKey,
    ) as unknown as SignedEvent;
    return { event, nonce: mined.nonce, difficulty: input.difficulty };
  }
  // difficulty 0: the spec's portable probe shape — no nonce tag; the id is still genuinely computed.
  const event = sdkFinalizeEvent(
    { kind: CLINK_ENROLL_KIND, created_at, tags: baseTags, content: encryptedPayload } as never,
    input.agentSecretKey,
  ) as unknown as SignedEvent;
  return { event, nonce: null, difficulty: 0 };
}
```

Notes for Implementation: the two `as unknown as` casts bridge our declared structural types to the SDK's emitted types; if the installed `build/index.d.ts` exposes exact types, prefer replacing the casts with the real types. Mechanical import-name adjustments to match the installed d.ts are permitted and must be recorded; behavioral deviations STOP the session (loop rules §9). The SDK's `nip44`/`finalizeEvent` are used here exactly per the SDK README's "import from the SDK" guidance; `getEventHash` comes from satnamd's existing `nostr-tools/pure` (cross-copy id equality is asserted by the new tests).

### Step 4 — `src/lib/config.ts` (add two fail-closed keys; D5)
Insert after `requireValidRegisterIdentityUrl` (after L78):

```ts
// R4+R5 — CLINK enroll service identity (NIP-19 nprofile: service pubkey + relay hints).
// Empty = fail-closed: the enroll is never attempted and no synthetic target exists.
// Shape-checked here; fully decoded in src/lib/clink/enroll.ts at use time.
function requireNprofileOrEmpty(input: string): string {
  const v = input.trim();
  if (v === "") return "";
  if (!/^nprofile1[023456789acdefghjklmnpqrstuvwxyz]+$/.test(v)) {
    fatal("SATNAMD_CLINK_SERVICE_NPROFILE must be an nprofile1... string (or empty)");
  }
  return v;
}

// Expected NIP-13 difficulty for the DRY request build (0 = spec probe shape).
// Used ONLY for local mining in dry mode; the live SDK derives the real required
// difficulty from the service beacon/probe per the CLINK Enroll spec.
function requireEnrollDifficulty(input: string): number {
  const v = input.trim();
  if (!/^[0-9]{1,2}$/.test(v)) fatal("SATNAMD_CLINK_ENROLL_DIFFICULTY must be an integer 0..24");
  const n = parseInt(v, 10);
  if (n > 24) fatal("SATNAMD_CLINK_ENROLL_DIFFICULTY must be an integer 0..24");
  return n;
}
```

Add to the `config` object (after `registerIdentityRootDomain`, L116):

```ts
  // R4+R5 — CLINK enroll: empty nprofile = fail-closed (named reason, no attempt).
  clinkServiceNprofile: requireNprofileOrEmpty(process.env.SATNAMD_CLINK_SERVICE_NPROFILE ?? ""),
  clinkEnrollDifficulty: requireEnrollDifficulty(process.env.SATNAMD_CLINK_ENROLL_DIFFICULTY ?? "0"),
```

### Step 5 — `src/lib/botMother.ts` (delete producers; wire enroll; D1/D3/D4/D7)

- Header comment (L1–18): rewrite to the post-R4+R5 truth — dry builds the real kind-21004 request and sends nothing; instrument fields are null; live uses the real CLINK client; `dryRun=0 or absent → 501 live_requires_authorization (AUTH-LIVE-ENROLL)`. No "stub"/"synthetic" wording.
- Imports: add `import { enrollAgent, buildEnrollRequest, decodeServiceNprofile, type EnrollReceipt } from "./clink/enroll.js";`.
- Types (L29–67): `BirthResult` becomes:

```ts
export type BirthResult = {
  agentNpub: string;      // npub of the freshly generated keypair (real BIP-340 pubkey)
  agentNsecRef: string;   // "agent/{safeLabel}.nsec" — VAULT PATH REFERENCE ONLY, never the nsec
  noffer: string | null;  // real CLINK offer pointer from enroll; null until live enroll succeeds
  ndebit: string | null;  // real CLINK debit pointer from enroll; null until live enroll succeeds
  nmanage: string | null; // real CLINK manage pointer from enroll; null until live enroll succeeds
  nip05: string;          // "{safeLabel}@shockwallet.app" (account-address display value; unchanged)
  delegation: string | null; // always null in this package: FROSTR guardian delegation is deferred, never synthesized
  enroll: EnrollReceipt;  // WHAT ACTUALLY HAPPENED on the enroll path (dry build evidence or live outcome)
  mirror: BirthMirrorReceipt;
  dryRun: boolean;
};
```

- DELETE the whole PoW block L250–269 (`hashcashPow` + `powStub`).
- `birthAgentDryRun` (L543–571): delete the `powStub(0)` call and the four synthetic returns; replace the return with:

```ts
export async function birthAgentDryRun(label: string): Promise<BirthResult> {
  const sk = generateSecretKey();
  const pk = getPublicKey(sk);
  const npub = nip19.npubEncode(pk);
  // R4+R5 — real request construction, zero egress: build the genuine kind-21004
  // enroll request (real NIP-44 payload, real signature, real NIP-13 nonce at the
  // configured difficulty) against the configured service identity; NEVER send it.
  let enroll: EnrollReceipt;
  const nprofile = config.clinkServiceNprofile;
  if (!nprofile) {
    enroll = { mode: "dry", sent: false, reason: "service_identity_not_configured" };
    console.log("[clink] dry enroll skipped reason=service_identity_not_configured");
  } else {
    const service = decodeServiceNprofile(nprofile);
    if (!service) {
      enroll = { mode: "dry", sent: false, reason: "invalid_service_identity" };
      console.log("[clink] dry enroll skipped reason=invalid_service_identity");
    } else {
      const built = buildEnrollRequest({ agentSecretKey: sk, servicePubkey: service.pubkey, difficulty: config.clinkEnrollDifficulty });
      enroll = { mode: "dry", sent: false, requestEventIdPrefix: built.event.id.slice(0, 16), difficulty: built.difficulty };
      console.log(`[clink] dry enroll request built id=${built.event.id.slice(0, 8)} difficulty=${built.difficulty}`);
    }
  }
  console.log(`[birth] dry ok label=${label.slice(0, 8)}...`);
  const mirror = await mirrorAgentIdentity({
    label,
    agentSecretKey: sk,
    domain: `agent.${config.registerIdentityRootDomain}`,
    dry: true,
  });
  return {
    agentNpub: npub,
    agentNsecRef: `agent/${label}.nsec`,
    noffer: null,
    ndebit: null,
    nmanage: null,
    nip05: `${label}@shockwallet.app`,
    delegation: null,
    enroll,
    mirror,
    dryRun: true,
  };
}
```

- `birthAgentLive` (L579–610): after the vault store and before the return, call the real client and map the receipt; replace the synthetic returns:

```ts
  const enr = await enrollAgent(sk, { serviceNprofile: config.clinkServiceNprofile });
  const enroll: EnrollReceipt = enr.ok
    ? { mode: "live", res: "ok" }
    : { mode: "live", res: "failed", reason: enr.reason, ...(enr.requiredDifficulty !== undefined ? { requiredDifficulty: enr.requiredDifficulty } : {}) };
  console.log(enr.ok
    ? `[clink] enroll ok label=${label.slice(0, 8)}...`
    : `[clink] enroll failed label=${label.slice(0, 8)}... reason=${enr.reason}`);
  // ... mirrorAgentIdentity({ ... dry: false }) unchanged ...
  return {
    agentNpub: npub,
    agentNsecRef: `agent/${label}.nsec`,
    noffer: enr.ok ? enr.noffer : null,
    ndebit: enr.ok ? enr.ndebit : null,
    nmanage: enr.ok ? enr.nmanage : null,
    nip05: `${label}@shockwallet.app`,
    delegation: null,
    enroll,
    mirror,
    dryRun: false,
  };
```

All other botMother behavior (NIP-98 verify, replay store, rate limits, label sanitize, mirror, logs) is unchanged. The comment at L12 and L457 ("never a stub") and L541/L548–549/L553 wording are rewritten to eliminate the word "stub" entirely. `_clearDryMirrorDirectoryForTests`, mirror receipts, and the `dry_` mirror statuses are unchanged.

### Step 6 — `src/lib/bunker.ts` (real connect semantics; D2)
Replace the L227–245 region with the descriptor + handler below (keep `parseNip46Request`, `buildNip46Response`, `normalizePubkey` imports as-is):

```ts
/** /agent/bunker/connect — real NIP-46 bunker connection descriptor for the WP-05 proxy:
 *  registrar pubkey, npub, relays, and the standard bunker:// connection URI
 *  (bunker://<hex-pubkey>?relay=<url-encoded relay>). No secrets; no session state. */
export function getBunkerConnectInfo(): {
  ok: true;
  method: "connect";
  bunker_pubkey: string;
  bunker_npub: string;
  relays: string[];
  bunker_uri: string;
} {
  const pubkey = getRegistrarPubkey();
  const relays = [config.relayUrl];
  const uri = new URL(`bunker://${pubkey}`);
  for (const relay of relays) uri.searchParams.append("relay", relay);
  return {
    ok: true,
    method: "connect",
    bunker_pubkey: pubkey,
    bunker_npub: nip19.npubEncode(pubkey),
    relays,
    bunker_uri: uri.toString(),
  };
}

/** Genuine NIP-46 connect method handling (signer side, envelope contract shared with
 *  handleSignEventRequest). The reference client sends params = [bunkerPubkey, secret||""]
 *  (optionally ["", metadataJson] after that). Validation is fail-closed: the signer
 *  confirmation is required and must match the registrar pubkey; a client-supplied secret
 *  is rejected (none is configured; none is fabricated); a permissions request is rejected
 *  (connect grants no authority). Success returns the standard "ack" result. The relay
 *  transport that will carry these envelopes is the external-contact boundary and is not
 *  wired in this package. */
export function handleConnectRequest(envelope: unknown):
  | { ok: true; response: Nip46Response }
  | { ok: false; response?: Nip46Response; reason: string } {
  const parsed = parseNip46Request(envelope);
  if (!parsed.ok) return { ok: false, reason: parsed.reason };
  const { req } = parsed;
  if (req.method !== "connect") {
    return {
      ok: false,
      response: buildNip46Response(req.reqId, "error", JSON.stringify({ error: "method_not_allowed", reason: req.method })),
      reason: "method_not_allowed",
    };
  }
  let params: unknown;
  try { params = JSON.parse(req.paramsJson); } catch { params = undefined; }
  if (!Array.isArray(params)) {
    return { ok: false, response: buildNip46Response(req.reqId, "error", JSON.stringify({ error: "malformed_params" })), reason: "malformed_params" };
  }
  const signerConfirm = typeof params[0] === "string" ? normalizePubkey(params[0]) : null;
  if (signerConfirm === null || signerConfirm !== getRegistrarPubkey()) {
    return { ok: false, response: buildNip46Response(req.reqId, "error", JSON.stringify({ error: "signer_pubkey_mismatch" })), reason: "signer_pubkey_mismatch" };
  }
  const secret = typeof params[1] === "string" ? params[1] : "";
  if (secret !== "") {
    return { ok: false, response: buildNip46Response(req.reqId, "error", JSON.stringify({ error: "secret_not_supported" })), reason: "secret_not_supported" };
  }
  const perms = typeof params[2] === "string" ? params[2] : "";
  if (perms !== "") {
    return { ok: false, response: buildNip46Response(req.reqId, "error", JSON.stringify({ error: "perms_not_supported" })), reason: "perms_not_supported" };
  }
  return { ok: true, response: buildNip46Response(req.reqId, "result", JSON.stringify("ack")) };
}
```

Also: extend the module header doc block (L9–24) with one line noting connect is handled (`connect` + `sign_event`), and remove the word "stub" everywhere in the file.

### Step 7 — `src/index.ts` (route comments + live gate wording; D2/D4)
- L228 comment → `// POST /agent/bunker/connect — NIP-46 bunker connect descriptor (real connect data: pubkey, npub, relays, bunker:// URI) for the WP-05 proxy`. The route body (`res.json(getBunkerConnectInfo())`) is unchanged.
- L616–619 gate → 

```ts
      const dryRun = typeof req.query.dryRun === "string" ? req.query.dryRun : "";
      if (dryRun !== "1") {
        return res.status(501).json({ ok: false, error: "live_requires_authorization", reason: "live enroll requires AUTH-LIVE-ENROLL founder authorization; this build serves dryRun=1 only" });
      }
```

- Birth route comment L607–613: reword to state that dry mode builds a real (unsent) request and live is authorization-gated (no "stub"/"synthetic" wording).
- No other route changes.

### Step 8 — `src/lib/dryGuard.ts` (collapse; D3)
`DRY_PREFIXES` becomes `["dry_"]` (single umbrella entry) with the comment updated: every legacy instrument prefix contains the `dry_` substring, so the conservative substring check retains full historical coverage; the instrument literals are removed with their producers; producers remaining in-tree are the mirror `dry_` statuses. `isDryValue` / `assertNotDryForSpend` / `dryBadge` / `allowDryExecution` logic unchanged.

### Step 9 — README + env templates
- `README.md` L41 → `| POST | /agent/bunker/connect | Bearer | NIP-46 bunker connect info: registrar pubkey, npub, relays, and the bunker:// connection URI (WP-05 proxy consumption) |`
- `deploy/env.template`: add (near the existing SATNAMD rows, after the relay key):

```
# CLINK enroll service identity (NIP-19 nprofile1... = service pubkey + relay hints). Empty = fail-closed: enroll is never attempted.
SATNAMD_CLINK_SERVICE_NPROFILE=
# NIP-13 difficulty for the DRY request build (0 = spec probe shape). Live enroll derives the real difficulty from the service beacon/probe.
SATNAMD_CLINK_ENROLL_DIFFICULTY=0
```

- `.env.example`: add the same two keys with equivalent comments (after the relay line). Both templates MUST NOT contain the literals `noffer1`/`ndebit1`/`nmanage1`/`nsec1` (deploy-shape marker test) and the two keys MUST appear for the completeness diff.

### Step 10 — Existing test updates (exact intent)
- `tests/wp03-gate.test.ts`: replace the "Bunker connect stub (WP-05 proxy consumption)" describe (L274–285) with a real connect describe: (a) descriptor — `ok`/`method`/pubkey/npub/relays as before, plus `bunker_uri` parsed back via `new URL(...)`: `protocol === "bunker:"`, `hostname === getRegistrarPubkey()`, `searchParams.get("relay") === info.relays[0]`; negative sweep unchanged (`json` must not match `/nsec1|nwc:|lnbc|preimage|bolt11|SATNAMD_TOKEN/i`); (b) `handleConnectRequest` — valid connect (`["req-c1","connect", JSON.stringify([getRegistrarPubkey(),""]), AGENT, ALLOWED_RELAY]`) → `response[1] === "result"`, `JSON.parse(response[2]) === "ack"`, `response[3] === getRegistrarPubkey()`; wrong signer confirm → error `signer_pubkey_mismatch`; non-empty secret → `secret_not_supported`; non-empty perms → `perms_not_supported`; wrong method → `method_not_allowed`; malformed params → `malformed_params`; malformed envelope → `malformed_envelope` (no response). Import `handleConnectRequest` in the test's import block.
- `tests/wp06-birth-mount.test.ts`: unit dry contract (L311–334) → `noffer/ndebit/nmanage` `toBeNull()`; `delegation` `toBeNull()`; `enroll` equals `{ mode:"dry", sent:false, reason:"service_identity_not_configured" }` (this file's env has no CLINK keys); keep npub/nsec/ref + no-64-hex + no-nsec assertions. HTTP dry loop (L536–556) → same null assertions + `mirror.status === "dry_registered"`. Live-gate test (L496–503) → new error `live_requires_authorization` both legs. `birthAgentLive` unit test → add `expect(r.enroll).toMatchObject({ mode:"live", res:"failed", reason:"service_identity_not_configured" })` and `r.noffer === null`. Header comment: drop "live is 501" phrasing for the new gate wording.
- `tests/wp06-birth-convergence.test.ts`: header comment L7 `never a stub` → `never a placeholder`. No behavioral changes.
- `tests/wp06-consumer-guards.test.ts`: prefix block (L185–197) → `DRY_PREFIXES` has length 1; `isDryValue("dry_marked_abcd1234") === true` family + substring pin (`"xxdry_yy"`, `"prefix dry_ suffix"`); remove all `1dry` literals. Spend pins (L211–275) → switch fixtures to `dry_marked_*` values (behavior identical: guard-first 400 / throw / publish deny). Birth dry contract (L318–327) → nulls + `enroll` receipt + `mirror.status.startsWith("dry_")` + no-nsec. Log whitelist (L444) → add `"[clink]"` to `KNOWN`. Hardening pay fixture L435 → `dry_logpin_value`. No other changes (paymentBroker pins untouched).
- `tests/wp06-aes-cmac-vectors.test.ts`: header comment L5 `SHA-256 stub replacement` → `SHA-256 → AES-CMAC replacement (WP-BUILD-01)`.

### Step 11 — NEW `tests/wp06-clink-enroll.test.ts` (structure; §6-G runs it)
Top of file: set `process.env.SATNAMD_CLINK_SERVICE_NPROFILE = nip19.nprofileEncode({ pubkey: "ab".repeat(32), relays: ["wss://relay.example.invalid"] })` and `process.env.SATNAMD_CLINK_ENROLL_DIFFICULTY = "8"` BEFORE dynamic-importing `../src/lib/botMother.js` (pattern: `tests/wp06-birth-convergence.test.ts`); static imports limited to vitest, `node:crypto`, `node:fs/promises`, `node:path`, `nostr-tools/nip19`, `nostr-tools/pure`, `@shocknet/clink-sdk`, and `../src/lib/clink/pow.js` + `../src/lib/clink/enroll.js` (none touch config). Describe blocks:

1. **NIP-13 proof-of-work (real search + validation):** `countLeadingZeroBits` vectors (`"00ff…"→8`, `"0fff…"→4`, `"1fff…"→3`, `"3fff…"→2`, `"7fff…"→1`, `"8fff…"→0`); `mineNip13` at 8 and 12 bits over `(n) => _sha256Hex("wp06-pow-" + n)` → `verifyNip13(id, target)` true, id 64-hex, and the search proof: for all `n < nonce`, `countLeadingZeroBits(_sha256Hex("wp06-pow-" + n)) < target`; tamper proof: first char of id flipped → `verifyNip13` false; no-shortcut proof: target 0 → `nonce === 0` **and** `id === _sha256Hex("wp06-pow-0")` (a real computed value, not a placeholder); bound proof: `mineNip13(() => "f".repeat(64), 4, 10)` throws `/pow_overrun/`; cap proof: target 25 throws `/pow_target_above_cap/`.
2. **CLINK enroll request build (dry, zero egress):** `buildEnrollRequest` at difficulty 0 → kind 21004, tags `[["p",svc],["clink_version","1"]]`, NO nonce tag, `verifyEvent(event)` true, cross-copy id equality (`getEventHash({kind,created_at,tags,content,pubkey})` === `event.id`), NIP-44 round-trip via SDK `nip44.decrypt(event.content, sdkNip44.getConversationKey(sk, svc))` === `"{}"`; at difficulty 8 → nonce tag `["nonce","<n>","8"]`, `verifyNip13(event.id, 8)` true, lower nonces all fail, signature valid.
3. **CLINK enroll adapter (live client contract):** `enrollAgent(sk, { serviceNprofile: "" })` → `service_identity_not_configured` and the injected `createClient` is NOT called; invalid nprofile → `invalid_service_identity`; fake client returning ok with pointers produced by the SDK's own `nofferEncode`/`ndebitEncode`/`nmanageEncode` → mapped `ok`, `Stop()` called exactly once; fake GFY code 5 → `insufficient_pow` + `requiredDifficulty`; fake pointer with wrong HRP → `invalid_enroll_pointers`; fake client that throws → `enroll_unreachable`, `Stop()` still called.
4. **Live path calls the real client (source pin + import smoke):** `src/lib/clink/enroll.ts` source contains `ClinkSDK.fromNprofile(`, `.Nenroll(`, `.Stop()`; `await import("@shocknet/clink-sdk")` exposes `typeof ClinkSDK === "function"` and `typeof decodeBech32 === "function"` (proves the dependency is installed and the wiring targets it; no network involved).
5. **Configured dry birth (no network):** `vi.stubGlobal("fetch", () => { throw new Error("network attempted in dry"); })`; `birthAgentDryRun("agentic01")` (dynamic import) → `dryRun` true, `noffer/ndebit/nmanage/delegation` null, `enroll` = `{ mode:"dry", sent:false, difficulty:8 }` + `requestEventIdPrefix` matching `/^[0-9a-f]{16}$/`, `mirror.status === "dry_registered"`, and fetch never invoked.
6. **Fail-closed boundaries (mirror + relay):** import `mirrorAgentIdentity` via the dynamic module: `mirrorAgentIdentity({ label:"agentic01", agentSecretKey, domain:"agent.satnam.pub", dry:false })` with the fetch thrower installed → status `deferred`, reason `register_identity_endpoint_not_configured`, fetch never invoked; `publishEvent(event, "")` (from `./src/lib/strfry.js` imported dynamically) → resolves `{ ok:false, reason:"connect_failed" }` with no throw and no listener.
7. **Boot validation (fail-closed config):** spawn `node --import tsx src/index.ts` with full valid env but `SATNAMD_CLINK_ENROLL_DIFFICULTY=99` → non-zero exit, output contains `SATNAMD_CLINK_ENROLL_DIFFICULTY must be an integer 0..24`; and with `SATNAMD_CLINK_SERVICE_NPROFILE=not-an-nprofile` → non-zero exit, output contains `must be an nprofile1`. (Boot captures spawn no listener; record child PIDs per resource hygiene.)

### Step 12 — Verification battery + boundary commit
Run §6 A–M; record raw outputs; boundary commit at passed gate per the Work-Package Commit Rule with message `STUB ELIMINATION PACKAGE R4+R5: real NIP-13 pow, NIP-46 connect, CLINK enroll wiring (@shocknet/clink-sdk 1.7.3 exact pin) [28-plan-n424-mfa-lnbits-removal]`. No push. Then QA, then Security re-review.

## 4. Strict file allow-list (with justification per path)

1. `package.json` — add the exact-pin dependency line only (D4).
2. `package-lock.json` — lockfile entry generated by the exact install (D4; provenance digest recorded §2).
3. `src/lib/clink/pow.ts` — NEW: real NIP-13 search + validation (D1).
4. `src/lib/clink/enroll.ts` — NEW: real CLINK client adapter + real request build (D3/D4).
5. `src/lib/config.ts` — two fail-closed config keys (D5).
6. `src/lib/botMother.ts` — delete synthetic producers + pow pair; wire enroll; typed nulls + receipt (D1/D3/D4/D7).
7. `src/lib/bunker.ts` — real connect handler + de-stubbed descriptor (D2).
8. `src/index.ts` — connect route comment; live-gate wording (D2/D4).
9. `src/lib/dryGuard.ts` — `DRY_PREFIXES` collapse (D3).
10. `README.md` — L41 row de-stub (D6).
11. `.env.example` — two new keys (D5).
12. `deploy/env.template` — two new keys (D5; enforced by the deploy-shape completeness test).
13. `tests/wp03-gate.test.ts` — connect describe replacement (D2/D8).
14. `tests/wp06-birth-mount.test.ts` — dry contract + live-gate updates (D3/D4).
15. `tests/wp06-birth-convergence.test.ts` — comment reword only (D8 zero-`stub` sweep).
16. `tests/wp06-consumer-guards.test.ts` — guard pins + fixtures + `[clink]` log prefix (D3/D8).
17. `tests/wp06-aes-cmac-vectors.test.ts` — comment reword only (D8).
18. `tests/wp06-clink-enroll.test.ts` — NEW test file (D8).

Anything else touched — `bin/`, `scripts/`, `src/lib/paymentBroker.ts`, `src/lib/strfry.ts` logic, `src/lib/vault/**`, `deploy/*` other than `env.template`, `tsconfig.json`, `vitest.config.ts`, `.gitignore`, or any dependency beyond the one exact pin — is scope growth: STOP and return to Engineering-Lead. The implementation report must list every path actually touched against this list.

## 5. Work breakdown (owner per task) and sequencing

- Task R4R5-0 (Implementation): Step 0 hygiene + baseline verify + `.bak-r4r5-2026-09-29` preserve copies. Acceptance §6-L.
- Task R4R5-1 (Implementation): Step 1 exact-pin install + provenance/lockfile verification. Acceptance §6-H/I.
- Task R4R5-2 (Implementation): Steps 2–9 source + docs changes. Acceptance §6-A/B/C/E/F.
- Task R4R5-3 (Implementation): Steps 10–11 test updates + new file. Acceptance §6-D/G/J/K.
- Task R4R5-4 (Implementation): Step 12 battery + boundary commit. Acceptance §6-M.
- Task R4R5-5 (Test & QA): independent re-run of §6 A–M; verify no path outside §4 in the diff; verify no network occurred in tests (no listener contact; fetch-stub tests pass; vitest network-free by construction of the assertions).
- Task R4R5-6 (Security): plan review BEFORE implementation (new dependency + connect handler + guard removal + gate wording); re-review after implementation; release recommendation.
- Sequencing: R4R5-0 → R4R5-1 → R4R5-2 → R4R5-3 → R4R5-4 strictly (the install must precede any import; source before tests; tests before battery). No two agents edit the same files concurrently. Security plan review precedes R4R5-0.

## 6. Acceptance criteria (exact commands; run in `C:\Users\ov1kn\satnamd` unless stated)

- [ ] **A — typecheck 0:** `npx tsc --noEmit` → exit 0, zero errors.
- [ ] **B — full suite green:** `npm test` → all tests pass (record file/test counts and raw tail output path).
- [ ] **C — no synthetic instrument strings:** `rg -n "1dry" src tests` → **zero matches** (stronger than the founder's src-only criterion; also run `rg -n "1dry" src` → zero). Additionally `rg -n "noffer1dry|ndebit1dry|nmanage1dry|dry_delegation" src tests` → zero matches.
- [ ] **D — no stub labels (any case):** `rg -in "stub" src bin tests README.md deploy` → zero matches.
- [ ] **E — pow pair gone:** `rg -n "powStub|hashcashPow" src tests` → zero matches.
- [ ] **F — real PoW honors real difficulty:** `npx vitest run tests/wp06-clink-enroll.test.ts` → green, INCLUDING: 8-bit and 12-bit mining tests (first-satisfying-nonce search proof: all lower nonces fail), validation rejects tampered ids, target-0 returns a genuinely computed id (no shortcut), overrun + cap throw named errors, and the difficulty-8 `buildEnrollRequest` produces an event whose id satisfies 8 leading zero bits with the committed nonce tag.
- [ ] **G — dry mode exercises the real request build with no network:** the configured-dry-birth test passes with the fetch stub that throws if any network is attempted; receipt `{ mode:"dry", sent:false, difficulty:8 }` with a 16-hex `requestEventIdPrefix`; instrument fields `null`.
- [ ] **H — live path calls the real client:** source pin on `src/lib/clink/enroll.ts` (`ClinkSDK.fromNprofile(`, `.Nenroll(`, `.Stop()`) + SDK import smoke test (`typeof ClinkSDK === "function"`) pass; adapter contract tests map ok/GFY/throw/fail-closed outcomes with `Stop()` in all client-constructed paths.
- [ ] **I — dependency exact-pin + provenance:** `npm ls @shocknet/clink-sdk` → `@shocknet/clink-sdk@1.7.3`; `rg -n "@shocknet/clink-sdk" package.json` → `"@shocknet/clink-sdk": "1.7.3"` (no caret); `rg -n "clink-sdk" package-lock.json` shows `resolved` tarball URL + `integrity` equal to the recorded `sha512-zT+/yTHGmiGKjjAGICrT1tleIDCIZ+ufeLCiiEdRq/09iHqqQY2cr4DxR752lSn3Mj85qh5N6R5sG2Tntju+rg==`; install output shows no lifecycle scripts ran; import smoke prints ok.
- [ ] **J — connect real:** `npx vitest run tests/wp03-gate.test.ts` → green including descriptor URI round-trip (`bunker://` + relay param) and handler ack/mismatch/secret/perms/method/malformed cases.
- [ ] **K — boundaries fail-closed:** the new file's boundary tests pass: empty register-identity URL → `deferred` before any fetch; empty relay URL → named `connect_failed` with no throw; boot with invalid CLINK env → non-zero exit with the exact FATAL messages.
- [ ] **L — preserve + scope:** `.bak-r4r5-2026-09-29` copies exist for all 15 modified files (created before edits); `git status --short` shows only §4 paths (modified/new) plus the untracked `.bak-*` family; `git diff --stat` matches the §4 list (15 modified + 3 new).
- [ ] **M — commit evidence:** boundary commit(s) created at the passed gate with the §3A Step 12 message; no push; commit SHA(s) reported in the gate message.

## 7. Deletion disposition (stated as required)

Synthetic producers (`noffer1dry_*`, `ndebit1dry_*`, `nmanage1dry_*`, `dry_delegation_*` — both the dry and live producers) and the stub labels/notes (`README.md:41` row text; `src/index.ts:228` comment; `src/lib/bunker.ts:227,243` comment + `note` field; `src/lib/botMother.ts` L12, 60–62, 251, 266, 457, 541, 548–549, 553 wording; the three test labels) are **delete-from-repo**: the strings cease to exist in the tree. Not exclude-from-build, not gate-behind-auth, not hide-from-navigation — none of those softer semantics is acceptable for producer code the founder has ordered removed. The deleted `hashcashPow`/`powStub` block is likewise delete-from-repo. Recovery remains possible from the baseline commit (P8 §8) and the `.bak-r4r5-2026-09-29` copies — the byte content is committed history, so no separate branch is required to make the deletion reversible; ambiguity in "remove the stubs" is resolved by this plan's explicit allow-list and reasons, not by the most literal reading alone.

## 8. Preserve-before-delete + baseline + rollback

- **Preserve artifact (named BEFORE any deletion/edit):** baseline commit **`2ab29364057397cd656ea5a10daa53e5aa2eb743`** (HEAD at plan time, verified this session read-only) **plus the chain** `2ab2936 ← e7efc78 ← 558b735 ← 80e3c47 ← f93f6d8 ← 1eef762 ← f196bb8 ← d7101a5 ← 563a896 ← 171043a ← c7c82f6 ← 5ff48e3 ← b977e4c ← 6fcc14f`. Additionally, `.bak-r4r5-2026-09-29` local copies of all 15 modified files are created in Step 0 BEFORE the first edit. All deleted content is non-regenerable only in the sense of authoring effort; it is fully preserved in the baseline commit history, and the new modules are additive.
- **Baseline verify at implementation time [REQUIRES VERIFICATION]:** Step 0 re-checks HEAD and clean status; if HEAD has moved (e.g., a Steward commit landed), the new HEAD is recorded as the operative baseline only if it descends from `2ab2936` and the touched files are unchanged versus this plan's reads; otherwise STOP.
- **Rollback (package-atomic):** `git -C C:\Users\ov1kn\satnamd checkout -- <the 15 modified paths>` **and** restore dependency state (`git checkout -- package.json package-lock.json && npm ci`) — code and dependency roll back together because `botMother`→`enroll`→SDK is a boot-time import chain; a half-rollback (code reverted, SDK left installed, or vice versa) must not ship. Then re-run §6-A/B and confirm the daemon boots. Rolled-back state equals baseline `2ab2936` plus untracked `.bak-*`. If a rollback is executed, the gate records `Rolled Back` state and reason.

## 9. Security-review triggers + loop-vs-escalate

Triggers (plan review + re-review): **new third-party runtime dependency** (`@shocknet/clink-sdk@1.7.3`: exact pin, maintainers, tarball, integrity, SLSA provenance, no install scripts, nested `nostr-tools@2.15.1` — enumerate post-install and confirm none ran); **new network-capable code path** (SDK client; reachable only via `birthAgentLive`, which is HTTP-gated by the 501 authorization gate and config-gated by the service identity; dry path has zero egress by construction); **authority-adjacent surface** (`handleConnectRequest` — connect grants no authority, secret/perms rejected, signer confirmation enforced); **guard-coverage change** (dryGuard prefix collapse — coverage equivalence argument: substring `dry_` is retained and all legacy prefixes contain it; tests updated accordingly); **gate-label change** (501 error string only; gate behavior and order unchanged — flag for Security to confirm no consumer relied on the old string); **deletion of synthetic producers** (no fallback path may remain; verified by greps and tests); **log-surface change** (new `[clink]` prefix; value-free lines only).
Loop-vs-escalate (two-failure branch rule applies per LRN-2026-048/075): **loop within the allow-list** for localized test failures, type errors in the new files, mechanical d.ts-driven import/type adjustments in `enroll.ts` (recorded), iteration-bound tuning — maximum two attempts per failure, then escalate with the checkpoint path. **Escalate to Engineering-Lead** (plan amendment, `Blocked`) for: any file outside §4 needed; semantic deviation of the installed SDK from the documented `Nenroll`/`ClinkSDK` flow; nostr-tools dedupe/conflict requiring a root-dependency change; deploy-shape test fallout beyond the two new keys. **Escalate to Founder (stop work, `Awaiting Founder Decision`)** for: integrity/provenance mismatch at install; any required live network contact during implementation/tests; any need to open or change the live gate beyond wording; any Security finding above Low; any discovered secret/PII; any request to accept risk. No production, deploy, migration, or live authorization is sought by this plan.

## 10. Out of scope (explicitly NOT in R4+R5)

1. **Actual relay network contact during tests** — tests use injected transports/fakes and the fetch stub; no test may contact a relay, the register-identity endpoint, or any live service. Actual relay contact (relay.satnam.pub / relay.shock.network) and the actual register-identity endpoint remain EXTERNAL-DEFERRED, reachable only by configuration under future authorization.
2. **Deployment / release / migration / production configuration** — none; no Founder Deployment Authorization exists or is sought.
3. **F-SEC-04** — untouched; not triggered by this plan.
4. **Hardware** (NTAG 424 provisioning/ceremony) — untouched.
5. **Claim / Foundry** — HELD by founder; untouched.
6. **The payment rail flip** (`paymentBroker` `rail_not_configured` gate) — stays fail-closed; CLINK rail (pay) wiring is separate work.
7. **The relay-carried NIP-46 24133 session** (subscribe/decrypt/publish loop) — external-contact boundary; handlers only in this package (D2).
8. **FROSTR guardian delegation** — stays deferred; represented as `null`, never synthesized.
9. Adjacent documentation strings not in the targets (e.g., README `/agent/pay` row wording; `.env.example` NFC sentence) — deliberately untouched to keep this diff bounded; flagged for a future doc sweep.
10. The untracked `*.bak-*` corpus and `.gitignore` hygiene — Repository Steward territory.

## 11. Observability / health-check / deployment needs

New value-free log lines only (`[clink] dry enroll request built id=<8-char prefix> difficulty=<n>`; `[clink] dry enroll skipped reason=<named>`; `[clink] enroll ok|failed label=<8-char> reason=<named>`). No new endpoints, no health-check changes, no deployment artifacts beyond the two env-template rows. Deployment requirement: none — local Work Package boundary commit(s) at passed gates; no push, no deploy.

## 12. Assumptions, conflicts, [REQUIRES VERIFICATION]

- **Conflict recorded, not reconciled silently:** the WP6 CLINK trust assessment (`wp6-clink-trust-assessment.md`, 2026-09-28, verdict "Blocked / remove-until-proven") versus the founder's decision in the current task (2026-09-29) to accept the Shocknet dependency and pin the exact published version. Per the conflict order, the explicit founder instruction in the current task prevails; this plan proceeds on the exact-pin install path and records the registry provenance (§2) for the Security review. If the founder's acceptance is meant to attach conditions beyond provenance capture, that is a founder decision item — this plan cannot discover it.
- [REQUIRES VERIFICATION] at implementation time: (1) baseline HEAD/clean-tree re-check (§8); (2) installed SDK surface matches the README-documented API (import smoke + tsc; mechanical adjustments permitted, semantic deviations stop); (3) lockfile entry integrity equals the recorded digest; (4) no lifecycle scripts ran (none exist in the registry scripts block; confirm install output); (5) cross-copy id equality (SDK `finalizeEvent` id vs `nostr-tools/pure` `getEventHash`) is asserted by the new test — if it fails, STOP (the dry build's mining basis is wrong).
- Assumptions: the SDK's relay I/O stays inside the SDK (no pool injection anywhere — required by the SDK README's second-copy warning); the live gate remains closed so no live enroll is executable in this package; the `.env` file is never opened; test isolation means the new file's env mutations do not leak (vitest per-file isolation; no other file sets the CLINK keys).
- Claim discipline: every registry value in §2 was captured from the read-only `npm view` in this session (commands and outputs recorded in the session checkpoint); everything about post-install behavior is labeled as verified-at-implementation rather than asserted.

## 13. Recommended next action

Route to **Security plan review** (triggers §9), then Implementation (R4R5-0 → R4R5-1 → R4R5-2 → R4R5-3 → R4R5-4), then QA (R4R5-5), then Security re-review (R4R5-6), then Repository Steward for the boundary-commit/evidence sweep. Work state: `Ready for Implementation` only after the Security plan review passes; any §9 escalation condition returns the package to `Awaiting Founder Decision` (or `Blocked`) with the reason stated.

## 14. Findability footer (file-existence + one grep round-trip; dispositions; claims)

- This plan: `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-repair-r4r5-plan.md` — existence verified after write (see session report). Checkpoint: `checkpoint-wp-stub-elim-plan-2026-09-29.md` (same folder).
- One grep round-trip (run at plan time, satnamd read-only, excluding `*.bak-*`): `rg -n "1dry|powStub" src tests` → expected pre-R4+R5 hits: 28 `1dry` occurrences (botMother 6, dryGuard 3, birth-mount 6, consumer-guards 13) + 4 `powStub`/`hashcashPow` occurrences (botMother L254/L266/L267/L549). Post-R4+R5 the same command must return zero — the executable proof of the package.
- Deletion disposition: synthetic producers + stub labels = **delete-from-repo** (§7). Preserve artifact: baseline commit `2ab29364057397cd656ea5a10daa53e5aa2eb743` + chain (§8). Commit evidence: **no commit (plan only)** for this session; implementation boundary commits per §3A Step 12.
- Modality: text-only, Tier 0 (no vision needed; no images processed). No secrets, credentials, PII, or production data are contained in this plan; `.env` was never opened.
- Claims: registry facts = Verified Fact (recorded command outputs, §2); source line references = Verified Fact (read this session); all forward-looking behavior = Requires Verification at implementation/QA per §12.

## 15. Plan quality gate (Engineering-Lead self-check)

- [x] Objective restated and bounded to inventory items 7–10 / founder's five targets.
- [x] Scope included/excluded explicit (§4 allow-list; §10 out-of-scope).
- [x] Every acceptance criterion verifiable/falsifiable with exact commands (§6 A–M).
- [x] Security triggers evaluated; Security plan review + re-review routed (§9).
- [x] Owner agent per task; dependencies/sequencing explicit (§5).
- [x] Migration/rollback (§8), observability/deployment (§11) stated; no deploy authority sought.
- [x] Assumptions/conflicts flagged incl. the WP6-vs-founder conflict; [REQUIRES VERIFICATION] listed (§12).
- [x] Deletion disposition per item + preserve-before-delete named (§7–§8).
- [x] Real-code patterns for hashcash (NIP-13) and the CLINK request build included verbatim (§3A Steps 2–3).
- [x] No secrets, PII, or production data in this plan. No code edited, no install performed, no commit created (plan only).

---
*End of R4+R5 verbatim implementation plan — plan only, no implementation. Next: Security plan review → Implementation → QA → Security re-review.*

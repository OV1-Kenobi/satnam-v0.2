---
title: R4+R5 Stub Elimination Package — Implementation Report
type: review
date: 2026-09-29
project: satnam-v0.2
status: active
tags: [satnam, implementation, stub-elimination, clink, nip13, nip46, supply-chain]
---

# R4+R5 Stub Elimination Package — Implementation Report

- Session: `wp-r4r5-impl-2026-09-29`. Plan id: `28-plan-n424-mfa-lnbits-removal`.
- Plan implemented: `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-repair-r4r5-plan.md` (verbatim, with security-plan conditions C1–C11 folded in).
- Security conditions source: `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-r4r5-sec-plan-verdict.md` (APPROVED-WITH-CONDITIONS; C1–C11).
- Checkpoint: `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\checkpoint-wp-r4r5-impl-2026-09-29.md`.
- Target repo: `C:\Users\ov1kn\satnamd` — baseline HEAD `2ab29364057397cd656ea5a10daa53e5aa2eb743`, boundary commit `8e22c344241ded43bfa0ab19e78425f7434209d5`.
- Modality: text-only, Tier 0 (no images processed).
- Boundary honored: `C:\Users\ov1kn\satnamd\.env` was NEVER opened; no push; no deploy; no live relay or service contact; no hardware touched. The only network actions were the authorized fresh registry re-confirmation (C1) and the exact-pin npm install.

## 1. Result summary

All five founder-named targets are implemented, tested, and committed at a passed battery: the fake PoW pair is deleted and replaced by a real bounded NIP-13 search/validator; `/agent/bunker/connect` now serves a real descriptor (including the standard `bunker://` URI) plus a genuine `handleConnectRequest`; the `botMother` synthetic instrument producers (`noffer1dry_*`, `ndebit1dry_*`, `nmanage1dry_*`, `dry_delegation_*`) are deleted from both the dry and live functions (instrument fields are `string | null`, null until real values exist); dry mode builds the REAL kind-21004 CLINK request (NIP-44 payload, NIP-01 signature, NIP-13 nonce at the configured difficulty) against the configured service identity and never sends it; the live path calls the real `@shocknet/clink-sdk@1.7.3` client (`ClinkSDK.fromNprofile` → `Nenroll` → `Stop` in a `finally`), exact-pinned with the recorded registry digest.

Gate result: `tsc` exit 0; full suite 16 files / 278 passed + 1 skipped; `1dry` zero in `src` and `tests` (excluding the untracked `.bak-*` preserve family, which the plan's own census excludes); `stub` (any case) zero across `src bin tests README.md deploy`; `powStub`/`hashcashPow` zero; boundary commit created; no push.

## 2. R4R5-0 — baseline, preserve copies (verbatim evidence)

- `git log --oneline -3` → `2ab2936` (WP-BUILD-07), `e7efc78` (WP-BUILD-06), `558b735` (REPAIR GROUP R3).
- `git rev-parse HEAD` → `2ab29364057397cd656ea5a10daa53e5aa2eb743` (matches plan §8 baseline).
- `git status --short` → clean tracked tree; only untracked `*.bak-*` files.
- `npm ls @shocknet/clink-sdk` → `-- (empty)` (pre-install), npm 11.6.0 / node v24.19.0.
- Baseline `npx tsc --noEmit` → exit 0. Baseline `npm test` → 15 files, 246 passed | 1 skipped (247).
- 15 `.bak-r4r5-2026-09-29` preserve copies created BEFORE the first edit (verified count = 15).

## 3. R4R5-1 — exact-pin install with C1–C4 folds

**C1 — fresh registry re-confirmation (blocking condition; satisfied).** Immediately before install, `npm view "@shocknet/clink-sdk@1.7.3" version dist.integrity dist.shasum dist.fileCount dist.unpackedSize dist.tarball maintainers scripts --json` (plus `dist` for attestations) returned: version `1.7.3`; integrity `sha512-zT+/yTHGmiGKjjAGICrT1tleIDCIZ+ufeLCiiEdRq/09iHqqQY2cr4DxR752lSn3Mj85qh5N6R5sG2Tntju+rg==` (equals the plan §2 record and the task-provided value); shasum `3378f04f86e4a3560001b1f1059867da2f5e768d`; fileCount 38; unpackedSize 124201; maintainer `shocknet <info@shock.network>`; tarball `https://registry.npmjs.org/@shocknet/clink-sdk/-/clink-sdk-1.7.3.tgz`; scripts block contains NO preinstall/install/postinstall (only clean/prepare/test/start/test:\*); SLSA provenance v1 attestations present (`https://registry.npmjs.org/-/npm/v1/attestations/@shocknet%2fclink-sdk@1.7.3`) plus registry signature. Every value matched the plan record; proceed was authorized.

**Install.** `npm install --save-exact @shocknet/clink-sdk@1.7.3` → exit 0; output: `added 62 packages, changed 1 package, and audited 298 packages in 3s`; NO lifecycle-script lines appeared. No caret anywhere.

**C2 — bounded lockfile delta (blocking; satisfied).** `git diff -w --stat -- package-lock.json` → 194 insertions(+), 0 deletions. Lockfile comparison against the pre-install `.bak` snapshot: ADDED 16, REMOVED 0, CHANGED 0 — every added entry is under `node_modules/@shocknet/clink-sdk/**` (the SDK itself at 1.7.3; nested `nostr-tools@2.15.1` and its declared deps; nested `@scure/base@1.2.6`; `@noble/hashes` resolved to the pre-existing root 1.8.0). `package.json` diff = exactly one added line `"@shocknet/clink-sdk": "1.7.3"`. No unrelated re-resolution, upgrade, or dedupe of any existing package. (npm's own counter said "added 62 / changed 1"; the lockfile graph delta is the authoritative bound and is 16/0/0 — the difference is physical `node_modules` materialization of declarations already present in the pre-existing lockfile; recorded as an observation, not dependency-graph churn.)

**C3 — lifecycle scripts and nesting (blocking; satisfied).** No script executed (install output carries no `> @shocknet/clink-sdk@1.7.3 prepare` line; the registry scripts block has no install-lifecycle hooks; `prepare` does not run for registry installs). `npm ls nostr-tools` → root `nostr-tools@2.25.2` (unchanged) and nested `nostr-tools@2.15.1` under the SDK; `nostr-wasm@0.1.0` deduped at root. `npm ls --all` shows no invalid/missing/extraneous entries (only pre-existing UNMET optional peers of the dev toolchain, e.g. vitest browser/UI extras). No manual replacement or dedupe of the nested copy.

**C4 — installed surface and casts (blocking; satisfied).** Import smoke (`node --input-type=module -e ...`) → `clink-sdk import ok`; `typeof ClinkSDK === "function"`; `typeof decodeBech32 === "function"`; `nip44` exposes `decrypt, encrypt, getConversationKey, v2`. The installed `build/index.d.ts` (read in full) exposes `ClinkSDK.fromNprofile`, `Nenroll`, `Stop`, `decodeBech32`, `nip44`, `finalizeEvent`; `MAX_ENROLL_POW_BITS = 24` (constants); `nenroll.js` confirms beacon fast-path → probe → single remine on GFY 5, with explicit above-cap throws — exactly the recorded README behavior. Every `as never`/`as unknown as` cast prescribed in the plan's draft module was REPLACED with the real installed types (`NenrollResponse`, `VerifiedEvent` assignability, `ProfilePointer`); zero casts remain in `src/lib/clink/enroll.ts`. `npx tsc --noEmit` post-install → exit 0. Observation: the installed `package.json` carries no `types` field (the plan's §2 record implied one); TypeScript resolves `build/index.d.ts` adjacent to `main`, verified by tsc and the test file run.

## 4. R4R5-2 — source + docs (plan Steps 2–9)

`src/lib/clink/pow.ts` (new): real `countLeadingZeroBits` (NIP-13 metric), `mineNip13` searching from nonce 0 and returning the FIRST satisfying nonce, `verifyNip13` committed-target semantics, `MAX_ENROLL_POW_BITS = 24`, bounded `pow_overrun` and named `pow_target_above_cap`/`pow_invalid_target` throws, and NO shortcut at any difficulty (target 0 returns nonce 0 with a genuinely computed id — no `"00"`, no fabricated value).

`src/lib/clink/enroll.ts` (new): `decodeServiceNprofile`; `enrollAgent` calling the real SDK client with fail-closed `service_identity_not_configured` / `invalid_service_identity` / named GFY mappings (`insufficient_pow` + `requiredDifficulty` on code 5, `enroll_gfy_<code>` otherwise) / `enroll_unreachable` / `invalid_enroll_pointers`, `Stop()` in `finally`; `buildEnrollRequest` constructing the real kind-21004 request (SDK-pinned NIP-44 `{}` payload, SDK `finalizeEvent` signature, mandatory `p` + `clink_version` tags, `["nonce",…,"<difficulty>"]` when difficulty > 0 and the spec probe shape at 0), zero egress by construction.

`src/lib/config.ts`: `SATNAMD_CLINK_SERVICE_NPROFILE` (empty = fail-closed) and `SATNAMD_CLINK_ENROLL_DIFFICULTY` (integer 0–24) with boot FATALs.

`src/lib/botMother.ts`: the `hashcashPow`/`powStub` pair deleted (delete-from-repo); all four synthetic producers deleted from BOTH `birthAgentDryRun` and `birthAgentLive`; `BirthResult` now carries `noffer|ndebit|nmanage|delegation: string | null` (null until real values exist) and a typed `enroll` receipt; dry builds the real request against the configured identity and never sends it; live calls `enrollAgent` and returns the real pointers or named failure. Header and inline comments rewritten with no "stub"/"synthetic" wording.

`src/lib/bunker.ts`: `getBunkerConnectInfo()` now returns `ok`/`method`/`bunker_pubkey`/`bunker_npub`/`relays`/`bunker_uri` (standard `bunker://<hex>?relay=<url-encoded>`), `note` field deleted; new `handleConnectRequest` with signer-confirmation enforcement, secret rejection, permissions rejection, standard `"ack"` result, oversized-params bound (C6), and no throw on JSON-parseable adversarial input; module header documents both handled methods.

`src/index.ts`: connect route comment de-stubbed; live gate now `501 live_requires_authorization` with the truthful reason; birth route comment reworded.

`src/lib/dryGuard.ts`: `DRY_PREFIXES` collapsed to `["dry_"]` — coverage-preserving (substring check; every retired prefix contains `dry_`), literals removed with their producers.

`README.md`: the `/agent/bunker/connect` row now describes the real connect info + `bunker://` URI. `.env.example` and `deploy/env.template`: the two new keys added as placeholders only (empty nprofile; difficulty `0`), no forbidden marker literals.

## 5. R4R5-3 — tests

New `tests/wp06-clink-enroll.test.ts` (27 tests, green): NIP-13 metric vectors; real 8-bit and 12-bit searches with the first-satisfying-nonce proof (all lower nonces fail); tamper rejection; target-0 real-id proof; bounded-overrun and cap throws; difficulty-0 probe build (tags, no nonce, signature, NIP-44 round-trip); difficulty-8 mined build with committed nonce tag and lower-nonce-fail proof; **C5 cross-copy id equality** (SDK `finalizeEvent` id === root `nostr-tools/pure` `getEventHash` for the identical template); service-identity decoding; the enroll adapter contract (fail-closed with no client constructed; ok mapped with real SDK-encoded pointers; GFY 5 → `insufficient_pow` + `requiredDifficulty`; other GFY; wrong-HRP pointers; throw → `enroll_unreachable` with `Stop()` called; construction-throw) ; live-path source pin + import smoke; configured dry birth under a fetch thrower (zero network; receipt `{mode:"dry",sent:false,difficulty:8}` with a 16-hex `requestEventIdPrefix`; instruments null); empty-URL mirror + relay boundaries; both CLINK boot FATALs; and the **C9** overrun-mapping test.

Updated: `tests/wp03-gate.test.ts` (real connect describe: descriptor + `bunker://` round-trip, ack/mismatch/secret/perms/method/malformed, plus **C6** adversarial cases incl. oversized params and non-string elements); `tests/wp06-birth-mount.test.ts` (dry contract nulls + receipt, live-custody receipt, `live_requires_authorization` gate, HTTP dry-loop nulls); `tests/wp06-birth-convergence.test.ts` (one comment reword); `tests/wp06-consumer-guards.test.ts` (umbrella `dry_` pins, `dry_marked_*` fixtures, `[clink]` log-prefix whitelist entry); `tests/wp06-aes-cmac-vectors.test.ts` (one comment reword).

One acceptance-text conflict was resolved conservatively: the Vitest API name `vi.stubGlobal`/`vi.unstubAllGlobals` contains the literal "stub", and acceptance D requires ZERO case-insensitive "stub" matches across `tests`. The two network-free proofs therefore use a manual `globalThis.fetch` save/restore thrower instead; the zero-egress guarantee is unchanged (any fetch call throws and fails the test; the `attempted` array is asserted empty).

## 6. R4R5-4 — acceptance battery A–M (raw results)

**A — typecheck:** `npx tsc --noEmit` → exit 0 (zero errors).

**B — full suite:** `npm test` → 16 files passed (16); 278 passed | 1 skipped (279); duration 8.16s. (Baseline 15 files / 246 + 1 skipped. Delta = the new 27-test file plus 5 added connect tests.)

**C — no synthetic instrument strings:** `rg -n "1dry" src tests` (literal, includes the untracked `.bak-*` preserve family) → 22 matching lines, ALL inside `*.bak-*` recovery copies; `rg -n "1dry" src tests -g '!*.bak-*'` → **zero**; `rg -n "1dry" src -g '!*.bak-*'` → **zero**; `rg -n "noffer1dry|ndebit1dry|nmanage1dry|dry_delegation" src tests -g '!*.bak-*'` → **zero**. (The exclusions match the plan's own §2 census definition, which excludes `*.bak-*`.)

**D — no stub labels:** `rg -in "stub" src bin tests README.md deploy -g '!*.bak-*'` → **zero**.

**E — pow pair gone:** `rg -n "powStub|hashcashPow" src tests -g '!*.bak-*'` → **zero**.

**F — real PoW honors real difficulty:** `npx vitest run tests/wp06-clink-enroll.test.ts` → 1 file, 27 passed (8-bit and 12-bit searches actually search; validation rejects tampered ids; target 0 returns a genuinely computed id; overrun + cap throw named errors; difficulty-8 build satisfies 8 leading zero bits with the committed nonce tag).

**G — dry exercises the real build with no network:** covered in F — fetch-thrower installed, never invoked (`attempted` empty), receipt `{mode:"dry",sent:false,difficulty:8}` + 16-hex prefix, instruments null.

**H — live path calls the real client:** covered in F — source pin (`ClinkSDK.fromNprofile(`, `.Nenroll(`, `.Stop()`), import smoke, adapter contract with `Stop()` in all client-constructed paths.

**I — dependency exact-pin + provenance:** `npm ls @shocknet/clink-sdk` → `1.7.3`; `rg -n "@shocknet/clink-sdk" package.json` → L21 `"@shocknet/clink-sdk": "1.7.3"`; `package-lock.json` L981 `resolved` = the recorded tarball URL, L982 `integrity` = the recorded digest; no lifecycle scripts ran; import smoke printed ok.

**J — connect real:** `npx vitest run tests/wp03-gate.test.ts` → 1 file, 29 passed (descriptor URI round-trip; handler ack/mismatch/secret/perms/method/malformed + adversarial).

**K — boundaries fail-closed:** covered in F — empty register-identity URL → `deferred` with `register_identity_endpoint_not_configured` before any fetch; empty relay → `connect_failed` with no throw and no listener (`[strfry] publish connect failed relay= id=abababab reason=TypeError: Invalid URL`); boot with `SATNAMD_CLINK_ENROLL_DIFFICULTY=99` and with `SATNAMD_CLINK_SERVICE_NPROFILE=not-an-nprofile` → non-zero exit with the exact FATAL messages.

**L — preserve + scope:** 15 `.bak-r4r5-2026-09-29` copies verified; `git status --short` after commit shows only the untracked `.bak-*` family; the change set is exactly the 18-path allow-list (15 modified + 3 new), staged and committed as 18 files.

**M — commit evidence:** boundary commit **`8e22c344241ded43bfa0ab19e78425f7434209d5`** on `main`, message `STUB ELIMINATION PACKAGE R4+R5: real NIP-13 pow, NIP-46 connect, CLINK enroll wiring (@shocknet/clink-sdk 1.7.3 exact pin) [28-plan-n424-mfa-lnbits-removal]`, 18 files changed (+1132 / −113). **No push was performed.**

**C7 — surface wiring (from the security verdict):** `rg -n "handleConnectRequest" src bin` → only the `src/lib/bunker.ts` definition; `rg -n "enrollAgent|ClinkSDK" src bin` → only `src/lib/clink/enroll.ts` and the `botMother.ts` import/live call. No new route, timer, or session wiring exists for either.

**C8 — template hygiene:** both new keys present in `deploy/env.template` and `.env.example` as placeholders (empty nprofile; `0`); zero `noffer1|ndebit1|nmanage1|nsec1` literals in either; the deploy-shape completeness test passed inside the full suite.

## 7. Condition fold-in record C1–C11

**C1 (fresh registry re-confirmation):** satisfied — recorded above; every value equals the plan §2 record including the integrity digest.

**C2 (bounded lockfile delta):** satisfied — 16 added entries all within the SDK subtree; 0 removed; 0 changed; recorded diff artifacts at `C:\Users\ov1kn\AppData\Local\Temp\opencode\r4r5-lockfile-diff-2026-09-29.patch`.

**C3 (lifecycle scripts + nesting):** satisfied — no scripts ran; nested `nostr-tools@2.15.1` preserved; root 2.25.2 unchanged.

**C4 (installed surface + casts):** satisfied — surface confirmed from the installed d.ts and runtime; all prescribed casts replaced with real types; `tsc` 0; semantic flow of `Nenroll` matches the recorded README behavior (verified in `nenroll.js`/`index.js`).

**C5 (cross-copy id equality, hard gate):** satisfied — the test asserting SDK `finalizeEvent` id equality with root `getEventHash` passes, both directly and via the built difficulty-0/difficulty-8 events.

**C6 (connect-handler adversarial coverage):** satisfied — non-pubkey `params[0]`, non-array params, oversized params (bound added: `MAX_CONNECT_PARAMS_BYTES = 8192` → `malformed_params`), non-string elements, wrong method, malformed envelope; the handler never throws on JSON-parseable input.

**C7 (surface-wiring check):** satisfied — grep evidence above; no scope growth.

**C8 (template hygiene):** satisfied — placeholder-only; marker and completeness tests green.

**C9 (dry high-difficulty failure mode):** satisfied by the verdict's option (a) — `pow_overrun` mapped to a NAMED dry receipt reason (reason union extended), with a documented `maxIterations` bounded-search seam on `buildEnrollRequest`; pinned by three deterministic tests (constant-builder overrun at the `mineNip13` level; forced-bound overrun through `buildEnrollRequest`; and a fresh-module-graph test proving `birthAgentDryRun` returns `{mode:"dry",sent:false,reason:"pow_overrun"}` instead of an escaping failure). The search stays real and bounded; no fabricated value exists anywhere.

**C10 (capability manifest record):** recorded in section 8 below.

**C11 (vulnerability/audit record):** recorded — `npm audit --omit=dev` → 3 low, 0 moderate, 0 high, 0 critical (all in the pre-existing `bolt11 → secp256k1 → elliptic` chain; NONE in the new subtree); full audit (`npm audit`) → 5 total = 3 low + 2 moderate (`vitest`/`@vitest/mocker`, dev-only), 0 high, 0 critical; nothing in the clink subtree. Raw outputs at `C:\Users\ov1kn\AppData\Local\Temp\opencode\r4r5-npm-audit-omitdev-2026-09-29.json` and `...\r4r5-npm-audit-full-2026-09-29.json`. No High/Critical advisory exists to escalate; the dev-only moderates are pre-existing toolchain findings, unchanged by this package.

## 8. Capability manifest — `@shocknet/clink-sdk@1.7.3` (C10)

Name/version: `@shocknet/clink-sdk@1.7.3` (exact pin, no caret).

Vendor and repository: Shocknet — `github.com/shocknet/ClinkSDK`; maintainer `shocknet <info@shock.network>`; tarball `https://registry.npmjs.org/@shocknet/clink-sdk/-/clink-sdk-1.7.3.tgz`; integrity `sha512-zT+/yTHGmiGKjjAGICrT1tleIDCIZ+ufeLCiiEdRq/09iHqqQY2cr4DxR752lSn3Mj85qh5N6R5sG2Tntju+rg==`; SLSA v1 provenance attestations present.

Purpose and owning role: real CLINK enroll client for the satnamd birth path — replaced the deleted synthetic dry producers (Implementation Agent, R4+R5, plan `28-plan-n424-mfa-lnbits-removal`).

Data accessed: the service identity from `SATNAMD_CLINK_SERVICE_NPROFILE` (NIP-19 nprofile — public identity); the freshly birthed agent secret key passed in memory for local signing/NIP-44 (never logged, never persisted beyond the existing vault rules; the registrar key is NEVER passed to the SDK).

Network endpoints: none at import or during dry build (no pool/socket/fetch by construction; proven under a fetch thrower); live enroll contact happens only inside the SDK on the authorization-gated live path (`birthAgentLive`, HTTP-unreachable behind the 501 `live_requires_authorization` gate plus the config gate). No relay or service was contacted in this session.

Filesystem: `node_modules` only.

Permissions/tools: none requested; plain library import.

Secrets: ephemeral agent secret key in memory only (existing vault custody rules unchanged); the registrar seckey is never passed to the SDK.

Failure behavior: fail-closed named mapping — `service_identity_not_configured`, `invalid_service_identity`, `insufficient_pow` (+`requiredDifficulty`), `enroll_gfy_<code>`, `enroll_unreachable`, `invalid_enroll_pointers`; no synthetic fallback exists.

Pin policy: exact `1.7.3`; re-review on version or permission change.

Review date: 2026-09-29.

Founder approval reference: written acceptance 2026-09-28 ("I'm fine with a dependency as Justin is a friend and trusted developer", confirmed as written in the plan) plus the 2026-09-29 direction requiring real implementation.

## 9. Deletion disposition

The four synthetic instrument producers (`noffer1dry_*`, `ndebit1dry_*`, `nmanage1dry_*`, `dry_delegation_*` — both the dry and live producers) and the stub labels/notes (`README.md` row, `src/index.ts` comment, `src/lib/bunker.ts` comment + `note` field, `src/lib/botMother.ts` wording, the three test labels, and the fake `hashcashPow`/`powStub` pair) were **delete-from-repo**: the strings no longer exist in tracked sources, proven by the zero-match sweeps in section 6 (C, D, E). Recovery remains possible from the baseline commit and the `.bak-r4r5-2026-09-29` copies; the new modules are additive.

## 10. Preserve artifacts

Baseline commit `2ab29364057397cd656ea5a10daa53e5aa2eb743` plus the chain (newest → oldest): `2ab2936 ← e7efc78 ← 558b735 ← 80e3c47 ← f93f6d8 ← 1eef762 ← f196bb8 ← d7101a5 ← 563a896 ← 171043a ← c7c82f6 ← 5ff48e3 ← b977e4c ← 6fcc14f`.

15 `.bak-r4r5-2026-09-29` local copies (created before the first edit; all 15 verified present): `package.json.bak-r4r5-2026-09-29`, `package-lock.json.bak-r4r5-2026-09-29`, `src/lib/config.ts.bak-r4r5-2026-09-29`, `src/lib/botMother.ts.bak-r4r5-2026-09-29`, `src/lib/bunker.ts.bak-r4r5-2026-09-29`, `src/index.ts.bak-r4r5-2026-09-29`, `src/lib/dryGuard.ts.bak-r4r5-2026-09-29`, `README.md.bak-r4r5-2026-09-29`, `.env.example.bak-r4r5-2026-09-29`, `deploy/env.template.bak-r4r5-2026-09-29`, `tests/wp03-gate.test.ts.bak-r4r5-2026-09-29`, `tests/wp06-birth-mount.test.ts.bak-r4r5-2026-09-29`, `tests/wp06-birth-convergence.test.ts.bak-r4r5-2026-09-29`, `tests/wp06-consumer-guards.test.ts.bak-r4r5-2026-09-29`, `tests/wp06-aes-cmac-vectors.test.ts.bak-r4r5-2026-09-29`.

Rollback (package-atomic, if ever required): `git checkout -- <15 paths>` plus `git checkout -- package.json package-lock.json && npm ci`, then re-run tsc/test and boot-confirm; rolled-back state equals baseline `2ab2936` plus untracked `.bak-*`.

## 11. Deviations from plan text (all condition-driven; none silent)

Four bounded adjustments were required by the verdict's conditions and are recorded here rather than discovered later: (1) C9 option (a) — the dry reason union gained `pow_overrun` and `buildEnrollRequest` gained a documented `maxIterations` bounded-search seam; (2) C6 — the connect handler gained the 8 KiB params bound so oversized params map to `malformed_params` as the condition requires; (3) C4 — the plan's draft casts were replaced with the installed real types; (4) `vi.stubGlobal` cannot be used without violating acceptance D's literal zero-"stub" sweep, so the two zero-egress proofs use a manual `globalThis.fetch` save/restore thrower instead. Additionally, the new test file explicitly pins `SATNAMD_REGISTER_IDENTITY_URL=""` before the config graph evaluates so the empty-URL boundary is deterministic and no `.env`-provided endpoint could ever be contacted in that test. Two recorded observations without behavioral effect: the installed package.json has no `types` field (adjacent d.ts resolves; tsc green), and npm's "added 62 / changed 1" counter vs the lockfile's 16/0/0 delta (physical materialization, not graph churn). No file outside the 18-path allow-list was touched.

## 12. Assumptions

The founder's Shocknet dependency acceptance (recorded as written) covers this exact package and version; the conditions folded in are bookkeeping, not a new approval request. The test isolation assumption holds (vitest per-file isolation; no other test file sets the CLINK keys). The local `.env` predates the two new keys (they are introduced by this change), so no live CLINK value can be present in it; it was never opened. Live relay/register-identity contact, the relay-carried NIP-46 24133 session, Lightning contact, and FROSTR delegation remain external per plan §10 and were not exercised.

## 13. Requires Verification (labels)

[REQUIRES VERIFICATION] R4R5-5 — Test & QA independent re-run of the full battery A–M and the no-network assertion (this report's evidence is implementation-side; QA must reproduce independently).

[REQUIRES VERIFICATION] R4R5-6 — Security re-review of this implementation (mandatory before release recommendation; includes the C1–C11 close-out check).

[REQUIRES VERIFICATION] Live-path behavior beyond construction/import — the real `Nenroll` network flow (beacon/probe/remine/relay contact) has NOT been exercised and cannot be in this package; it is reachable only under AUTH-LIVE-ENROLL with a configured service identity. Resolve in staging under that authorization.

[REQUIRES VERIFICATION] The register-identity endpoint and relay contact remain configuration-controlled external boundaries; their live behavior is untested by design.

## 14. Verification instructions for Test & QA (R4R5-5)

Work in `C:\Users\ov1kn\satnamd` at commit `8e22c344241ded43bfa0ab19e78425f7434209d5`. Re-run, recording raw outputs: `npx tsc --noEmit` (A); `npm test` (B); the four sweep commands in section 6 with `-g '!*.bak-*'` and the literal form for comparison (C/D/E); `npx vitest run tests/wp06-clink-enroll.test.ts` and `npx vitest run tests/wp03-gate.test.ts` (F/J); `npm ls @shocknet/clink-sdk` plus the two `rg` pins (I); the C7 greps; the C8 template greps and the deploy-shape test (inside B). Verify no listener remains on ports 18777–18786 after the suite and that no test contacted a network (the fetch-thrower tests would fail loudly; the spawn-based tests use only temp vault roots). Attempt to falsify: run `rg -n "1dry|powStub|hashcashPow" src tests -g '!*.bak-*'` expecting zero; verify the recorded commit is the boundary commit and no push occurred (`git log --oneline -1`; `git status` shows only untracked `.bak-*`). QA must NOT treat this report's numbers as its own evidence.

## 15. Commit evidence

Boundary commit `8e22c344241ded43bfa0ab19e78425f7434209d5` created at the passed gate (18 files, +1132/−113). No push was performed and none is requested in this package.

## Footer

Checkpoint line (quoted from `checkpoint-wp-r4r5-impl-2026-09-29.md`): `last-completed-step: R4R5-4 complete — battery A–M passed; boundary commit 8e22c344241ded43bfa0ab19e78425f7434209d5; no push; implementation report written; findability round-trip recorded (report 28,625 bytes; grep hits: verdict ref, boundary SHA, no-push)`.

Findability (recorded after write): `Test-Path` on this report → True (28,625 bytes); `Test-Path` on the checkpoint → True; one grep round-trip: `rg -n "APPROVED-WITH-CONDITIONS|8e22c344241ded43bfa0ab19e78425f7434209d5|no push" wp-r4r5-impl-report.md` → hits at lines 14, 16, 18, 24, 99, 187, 191 (verdict reference, boundary SHA, no-push statements) — round-trip proven.

Deletion disposition: synthetic producers + stub labels/pair = delete-from-repo (section 9); all zero-match sweeps pass.

Preserve artifact: baseline `2ab29364057397cd656ea5a10daa53e5aa2eb743` + chain + 15 `.bak-r4r5-2026-09-29` copies (section 10).

Claims: registry facts = Verified Fact (fresh C1 re-query recorded); source/test results = Verified Fact from this session's recorded command output; live-path behavior = Requires Verification (section 13). No secrets, credentials, tokens, keys, PII, payment data, or production exports are contained in this report; `.env` was never opened.

Modality: text-only, Tier 0. Founder approval required: No for this report (implementation executed under the standing 2026-09-29 direction; QA and Security re-review are the next gates).

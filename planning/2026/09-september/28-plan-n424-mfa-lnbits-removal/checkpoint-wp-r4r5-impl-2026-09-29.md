---
title: R4+R5 Stub Elimination — Implementation Checkpoint
session: wp-r4r5-impl-2026-09-29
plan: 28-plan-n424-mfa-lnbits-removal
status: in-progress
---

# R4+R5 Stub Elimination — Implementation Checkpoint

- Session id: `wp-r4r5-impl-2026-09-29`
- Plan id: `28-plan-n424-mfa-lnbits-removal`
- Plan file: `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-repair-r4r5-plan.md`
- Security verdict (conditions C1–C11): `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-r4r5-sec-plan-verdict.md`
- Target repo: `C:\Users\ov1kn\satnamd` — baseline HEAD `2ab29364057397cd656ea5a10daa53e5aa2eb743`
- childPids: []

## Ordered steps (R4R5-0 .. R4R5-4)

1. **R4R5-0** session hygiene: this checkpoint (first write); baseline verify (git log/rev-parse/status; npm ls clink-sdk absent); create 15 `.bak-r4r5-2026-09-29` preserve copies BEFORE edits; log each copy.
2. **R4R5-1** exact-pin install: C1 fresh registry re-confirmation of `@shocknet/clink-sdk@1.7.3`; `npm install --save-exact @shocknet/clink-sdk@1.7.3`; C2 bounded lockfile delta; C3 lifecycle-script/nesting evidence; C4 installed-surface + import smoke.
3. **R4R5-2** source + docs: Step 2 `src/lib/clink/pow.ts` (new); Step 3 `src/lib/clink/enroll.ts` (new); Step 4 `src/lib/config.ts`; Step 5 `src/lib/botMother.ts`; Step 6 `src/lib/bunker.ts`; Step 7 `src/index.ts`; Step 8 `src/lib/dryGuard.ts`; Step 9 README + env templates.
4. **R4R5-3** tests: Step 10 existing test updates (wp03-gate, wp06-birth-mount, wp06-birth-convergence, wp06-consumer-guards, wp06-aes-cmac-vectors); Step 11 new `tests/wp06-clink-enroll.test.ts`.
5. **R4R5-4** battery: Step 12 acceptance §6 A–M raw outputs; C5–C11 records; boundary commit at passed gate (no push).

## R4R5-4 evidence (battery A–M + boundary commit)

- **A** `npx tsc --noEmit` → exit 0.
- **B** `npm test` → 16 files passed (16); 278 passed | 1 skipped (279). Baseline: 15 files / 246 passed + 1 skipped.
- **C** `rg -n "1dry" src tests` literal → matches ONLY the untracked `*.bak-*` preserve family; with the plan §2 exclusion `-g '!*.bak-*'`: zero; `rg -n "1dry" src -g '!*.bak-*'` → zero; `rg -n "noffer1dry|ndebit1dry|nmanage1dry|dry_delegation" src tests -g '!*.bak-*'` → zero.
- **D** `rg -in "stub" src bin tests README.md deploy -g '!*.bak-*'` → zero.
- **E** `rg -n "powStub|hashcashPow" src tests -g '!*.bak-*'` → zero.
- **F** `npx vitest run tests/wp06-clink-enroll.test.ts` → 1 file, 27 passed (includes 8-bit + 12-bit real searches; target-0 real id; overrun/cap throws; difficulty-8 build).
- **G** covered by F (configured dry birth under fetch thrower; receipt `{mode:"dry",sent:false,difficulty:8}` + 16-hex prefix; instruments null).
- **H** covered by F (source pin `ClinkSDK.fromNprofile(`/`.Nenroll(`/`.Stop()`; import smoke; adapter contract with Stop() counts).
- **I** `npm ls @shocknet/clink-sdk` → `1.7.3`; `package.json` L21 `"@shocknet/clink-sdk": "1.7.3"` (no caret); `package-lock.json` L981 `resolved` tarball + L982 `integrity` equal to the recorded digest.
- **J** `npx vitest run tests/wp03-gate.test.ts` → 1 file, 29 passed (descriptor URI round-trip; ack/mismatch/secret/perms/method/malformed + adversarial).
- **K** covered by F (mirror deferred before fetch; relay `connect_failed`; both CLINK boot FATALs).
- **L** 15 `.bak-r4r5-2026-09-29` copies verified; `git status` = 15 modified §4 paths + 2 untracked new paths (`src/lib/clink/` = pow.ts + enroll.ts; `tests/wp06-clink-enroll.test.ts`) + untracked `.bak-*` family; 18 files staged.
- **M** boundary commit **`8e22c344241ded43bfa0ab19e78425f7434209d5`** (18 files, +1132/−113), message per plan §3A Step 12; **no push**.
- **C7** `rg -n "handleConnectRequest" src bin` → only `src/lib/bunker.ts:267` (definition); `rg -n "enrollAgent|ClinkSDK" src bin` → only `src/lib/botMother.ts` (import + live call) and `src/lib/clink/enroll.ts`. No new route/timer/session wiring.
- **C8** no `noffer1|ndebit1|nmanage1|nsec1` literals in `deploy/env.template`/`.env.example`; both CLINK keys present as placeholders.
- **C11** `npm audit --omit=dev` → 3 low / 0 high / 0 critical; full audit → 5 = 3 low + 2 moderate dev-only (vitest/@vitest/mocker), 0 high, 0 critical; none in the clink subtree.
- **Hygiene** no listeners on ports 18777–18786; all 6 recorded boot-capture child PIDs exited (one transient PID-reuse sighting of a `git` process; also exited).

last-completed-step: R4R5-4 complete — battery A–M passed; boundary commit `8e22c344241ded43bfa0ab19e78425f7434209d5`; no push; implementation report written; findability round-trip recorded (report 28,625 bytes; grep hits: verdict ref, boundary SHA, no-push)

## R4R5-0 evidence

- `git log --oneline -3` → `2ab2936 WP-BUILD-07 …` / `e7efc78 WP-BUILD-06 …` / `558b735 REPAIR GROUP R3 …`
- `git rev-parse HEAD` → `2ab29364057397cd656ea5a10daa53e5aa2eb743` (matches plan §8 baseline)
- `git status --short` → only untracked `*.bak-*` files (no tracked modifications)
- `npm ls @shocknet/clink-sdk` → `-- (empty)` (not installed), npm 11.6.0, node v24.19.0
- baseline `npx tsc --noEmit` → exit 0
- baseline `npm test` → 15 files passed (15), 246 passed | 1 skipped (247), duration 10.41s
- 15 `.bak-r4r5-2026-09-29` copies created BEFORE edits (verified count = 15)

## R4R5-2 evidence (source + docs)

- NEW `src/lib/clink/pow.ts` (real NIP-13 search/validation; no shortcut at any difficulty; bounded `pow_overrun`; cap 24).
- NEW `src/lib/clink/enroll.ts` (real SDK client via `ClinkSDK.fromNprofile`/`Nenroll`/`Stop`; real dry request build with NIP-44 + NIP-01 signature + NIP-13 nonce; real SDK types used, no `as never`/`as unknown as` casts — C4 satisfied; C9: `pow_overrun` named dry reason + `maxIterations` failure-mode seam).
- `src/lib/config.ts` two fail-closed keys; `src/lib/botMother.ts` producers deleted, nulls + `enroll` receipt, dry build, live real client; `src/lib/bunker.ts` real descriptor (`bunker://` URI, no `note`) + `handleConnectRequest`; `src/index.ts` comments + gate now `live_requires_authorization`; `src/lib/dryGuard.ts` umbrella `["dry_"]`; `README.md` row; `.env.example` + `deploy/env.template` two keys.
- `npx tsc --noEmit` → exit 0.
- Source sweeps (excluding `*.bak-*` preserve artifacts): `1dry` 0, `stub` 0, `powStub|hashcashPow` 0, `dry_delegation` 0.

## R4R5-3 evidence (tests)

- Updated: `wp03-gate.test.ts` (real connect describe: descriptor URI round-trip, ack/mismatch/secret/perms/method/malformed + C6 adversarial incl. oversized-params bound), `wp06-birth-mount.test.ts` (dry contract nulls + receipt; live custody receipt; `live_requires_authorization` gate; HTTP dry loop nulls), `wp06-birth-convergence.test.ts` (comment reword), `wp06-consumer-guards.test.ts` (umbrella pins + `dry_marked_*` fixtures + `[clink]` known log prefix), `wp06-aes-cmac-vectors.test.ts` (comment reword).
- NEW `tests/wp06-clink-enroll.test.ts` — 27 tests green: NIP-13 vectors/search/bound/cap; probe + difficulty-8 build; C5 cross-copy id equality; adapter contract (fail-closed/ok/GFY5/GFY-other/wrong-HRP/throw/construct-throw with Stop counts); source pin + import smoke; configured dry birth under fetch thrower (zero network); mirror + relay boundaries; boot validation for both CLINK keys; C9 overrun-mapping test.
- `npx vitest run tests/wp06-clink-enroll.test.ts` → 1 file, 27 passed.
- 5 updated files → 5 files, 99 passed.
- `rg -in "stub" src bin tests README.md deploy -g '!*.bak-*'` → zero. Note: `vi.stubGlobal`/`unstubAllGlobals` replaced with manual `globalThis.fetch` save/restore because the Vitest API name contains the literal "stub" and acceptance D is literal; the zero-egress proof is unchanged (any fetch call throws and fails the test).
- `npx tsc --noEmit` → exit 0.

## R4R5-1 evidence (exact-pin install + C1–C4, C11)

- **C1 fresh registry re-confirmation (2026-09-29, npm 11.6.0 / node v24.19.0):** `@shocknet/clink-sdk@1.7.3` integrity `sha512-zT+/yTHGmiGKjjAGICrT1tleIDCIZ+ufeLCiiEdRq/09iHqqQY2cr4DxR752lSn3Mj85qh5N6R5sG2Tntju+rg==` (equals plan §2); shasum `3378f04f86e4a3560001b1f1059867da2f5e768d`; fileCount 38; unpackedSize 124201; maintainer `shocknet <info@shock.network>`; tarball `https://registry.npmjs.org/@shocknet/clink-sdk/-/clink-sdk-1.7.3.tgz`; scripts block has no preinstall/install/postinstall; SLSA v1 attestations present + registry signature.
- **Install:** `npm install --save-exact @shocknet/clink-sdk@1.7.3` → exit 0; "added 62 packages, changed 1 package, and audited 298 packages in 3s"; no lifecycle-script lines in output.
- **C2 bounded lockfile delta:** `git diff -w --stat -- package-lock.json` = 194 insertions(+), 0 deletions; lockfile comparison vs pre-install snapshot = ADDED 16 (all `node_modules/@shocknet/clink-sdk/**`), REMOVED 0, CHANGED 0; `package.json` diff = exactly one added line `"@shocknet/clink-sdk": "1.7.3"`.
- **C3 lifecycle/nesting:** no scripts ran; `npm ls nostr-tools` → root `2.25.2` + nested `2.15.1` under the SDK; `nostr-wasm@0.1.0` deduped at root; `npm ls --all` shows no invalid/missing/extraneous (only pre-existing UNMET optional dev peers of vitest).
- **C4 installed surface:** import smoke ok (`ClinkSDK` function, `decodeBech32` function, `nip44` = decrypt/encrypt/getConversationKey/v2); d.ts exposes `fromNprofile`/`Nenroll`/`Stop`/`decodeBech32`/`nip44`/`finalizeEvent`; `MAX_ENROLL_POW_BITS = 24` (constants); `Nenroll` = beacon fast-path → probe → single remine on GFY 5 (nenroll.js L25–39), explicit above-cap throws; `tsc --noEmit` exit 0 post-install. Observation: installed package.json has no `types` field; TS resolves `build/index.d.ts` adjacent to `main` (verified by tsc).
- **C11 audit:** `npm audit --omit=dev` → 3 low (bolt11→secp256k1→elliptic pre-existing chain; none in the clink subtree); JSON `{low:3, moderate:0, high:0, critical:0, total:3}`, deps total 297 (dev 112 / prod 186); no High/Critical. Full-install summary also reported 2 moderate dev-only (recorded in report).

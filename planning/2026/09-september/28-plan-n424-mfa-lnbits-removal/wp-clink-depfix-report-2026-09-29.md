# WP clink-depfix — Report

- session id: `wp-clink-depfix-2026-09-29`
- plan id: `28-plan-n424-mfa-lnbits-removal`
- executor: Implementation-Agent
- repo: `C:\Users\ov1kn\Documents\satnam-v0.2`
- branch: `split/clean-42-2026-09-28`
- remote: `origin` = `https://github.com/OV1-Kenobi/satnam-v0.2.git`
- date: 2026-09-29
- modality: **text-only, Tier 0** (no image/OCR/visual source; no vision path used or required)
- checkpoint: `planning/2026/09-september/28-plan-n424-mfa-lnbits-removal/checkpoint-wp-clink-depfix-2026-09-29.md`

## Outcome

**COMPLETED.** Dead dependency declaration removed, orphaned dry-phase clink modules deleted, all acceptance checks run with raw output recorded, committed and pushed to the existing branch. PR #1's three `npm ci`-dependent CI jobs (typecheck, test, build) are unblocked at the dependency-resolution level.

Two items are explicitly **not** claimed clean, and are escalated rather than papered over:

1. Acceptance criterion 5(a) is **PARTIALLY MET** — zero in all code/config/manifest scope, but six string hits remain in three documentation/planning files. Doc edits are outside the strict allow-list, so none were made. Detail in §3(a).
2. `src/config/env.ts` (`isClinkEnabled`, `features.clink`) becomes an unused export cluster after the deletion. It is outside the allow-list, so it was left intact. Detail in §6.

## 1. Scope — allow-list compliance

| # | Allow-listed action | Status |
|---|---|---|
| 1 | Remove `"@shocknet/clink-sdk"` from `package.json` | Done (also dropped the now-dangling comma on the preceding line — required for valid JSON) |
| 2 | Delete `src/lib/clink/client.ts`, `sdk.ts`, `index.ts` + empty dir | Done via `git rm`; dir auto-removed once empty |
| 3 | Re-verify zero references myself | Done — §2 |
| 4 | `.bak-clinkfix-2026-09-29` snapshots before change | Done — §4, 4/4 byte-identical |
| 5 | Acceptance set (a)–(e) with raw output | Done — §3 (5a partial, escalated) |
| 6 | Commit with specified message; record SHA | Done — SHA `640d6eb` |
| 7 | Push branch; record remote SHA | Done — remote `640d6eb` |

**Files touched: exactly 4** — `package.json` (modified) and the three clink modules (deleted). Diffstat:

```
 package.json            |  3 +--
 src/lib/clink/client.ts | 47 -----------------------------------------------
 src/lib/clink/index.ts  |  2 --
 src/lib/clink/sdk.ts    | 35 -----------------------------------
 4 files changed, 1 insertion(+), 86 deletions(-)
```

Nothing else: `git status --porcelain --untracked-files=all` showed no untracked files, and no other path was modified, reformatted, or reordered. The dependency block was **not** alphabetically re-sorted (minimal diff; the dead line was last).

## 2. Evidence re-verification (before acting)

All three claims in the brief were independently re-verified, not taken on trust.

- **Declaration present as stated:** `package.json` line 41 read `"@shocknet/clink-sdk": "^0.1.0"`. Dependency block held exactly 22 entries — matching the "22/22 PASS (limit 22)" note in the planning record.
- **Registry range claim verified independently** (read-only public metadata, no credentials):
  - `npm view @shocknet/clink-sdk versions` → `1.0.0 … 1.7.3` (30 versions; no `0.1.x`).
  - `npm view @shocknet/clink-sdk@^0.1.0 version` → **404**, `The requested resource '@shocknet/clink-sdk@^0.1.0' could not be found`. Confirms the range resolves to nothing (ETARGET class).
- **Lockfile has no clink entry:** `rg -n clink package-lock.json` → exit 1 (no match); confirmed structurally, `"clink anywhere in lockfile: false"`.
- **No importer of the package:** `rg -n "@shocknet/clink-sdk" src netlify tests scripts package.json package-lock.json netlify.toml tsconfig.json vite.config.ts` → **exit 1, zero matches**.
- **No importer of the local modules:** searched alias and relative forms (`@/lib/clink`, `~/lib/clink`, `from './clink'`, `clink/client`, `clink/sdk`, `clink/index`, `lib/clink`) across `src/ netlify/ tests/ scripts/`. The **only** hits were the modules' own `@module` doc comments (`src\lib\clink\sdk.ts:2`, `src\lib\clink\client.ts:2`). Zero real importers.
- **`check-invariants.mjs` has no clink reference** (`rg clink scripts/check-invariants.mjs` → exit 1). `check-deps.mjs` enforces deps ≤ 22; baseline was `PASS — 22/22`, post-change `PASS — 21/22`. Removing a dependency cannot break S8.
- **Provenance of the deleted files:** `git log -- src/lib/clink` → commit `c4ba6d0 [28-plan-n424-mfa-lnbits-removal split 2/9] clink plus ldk stubs`.

**Dry-scaffolding characterization confirmed by reading the files**, consistent with the founder's "no more stubs" directive:

- `client.ts` — `syntheticBolt11()` returns `` `lnbc1dry_${amountMsats}_dryrun` ``, carrying its own comment *"Not a valid lightning invoice — flagged DRY_RUN"*.
- `sdk.ts` — `DryClinkSdk.noffer()` fabricates `lnbc1dry_…`; `enroll()` fabricates a pubkey via `'0'.repeat(64)`; `getLiveSdk()` returns the dry class, with the comment *"Keeping as Dry for Phase 0 so `npm install` not required to pass tsc"* — i.e. the stub existed specifically to keep `tsc` green without a real dependency. That is precisely the dead scaffolding this WP removes.

## 3. Acceptance set — exact commands and raw results

### (a) `rg '@shocknet/clink-sdk'` — **PARTIALLY MET (escalated, see §5)**

Code/config/manifest scope — the scope named by allow-list item 3:

```
$ rg -n --hidden "@shocknet/clink-sdk" src netlify tests scripts package.json package-lock.json netlify.toml tsconfig.json vite.config.ts
rg exit=1        # 1 = no matches
```

**Zero.** ✓

Repo-wide, excluding `.bak` snapshots and `node_modules`:

```
$ rg -n --hidden --glob '!.bak-clinkfix-2026-09-29' --glob '!node_modules' --glob '!.git' "@shocknet/clink-sdk" .
rg exit=0        # matches found
```

6 hits in 3 files — **all prose, none executable**:

| File | Lines | Nature |
|---|---|---|
| `planning/2026/09-september/27-prd-n424-mfa/BOT-MOTHER-Summary-for-OpenCode-Review.md` | 26, 104, 123, 161 | Historic planning record, carries a NON-CANONICAL provenance header |
| `docs/PHASE1-LIVE-SCAFFOLD.md` | 9 | Doc describing the dry scaffold's live path |
| `gitbook/developer-reference/libraries/clink/README.md` | 3 | Public developer-reference prose (no version) |

So criterion 5(a) as literally written ("across the repo must be zero") is **not** satisfied, while the same criterion restricted to the scope that item 3 itself defines **is** satisfied. These two instructions are in tension; I did not resolve the tension by editing outside the allow-list. Item 155 reference already describes the deleted `src/lib/clink/sdk.ts:getLiveSdk()`, so `docs/PHASE1-LIVE-SCAFFOLD.md` is now stale. Escalation + smallest proposed resolution in §5.

### (b) Local clink module paths — **MET**

```
$ rg -n --hidden -e "lib/clink" -e "clink/client" -e "clink/sdk" -e "clink/index" -e "@/lib/clink" -e "clink.js" src netlify tests scripts
rg exit=1        # 1 = no matches
```

**Zero across all four scopes.** `src/lib/clink` existence check → `False`. `git ls-files "*clink*"` → only `gitbook/developer-reference/libraries/clink/README.md` (documentation). ✓

### (c) Typecheck — **MET**

```
$ npx tsc --noEmit
tsc exit=0
```

**Exit 0, no output.** ✓

### (d) Test suite — **MET**

Run as CI runs it (`ci.yml` test job uses `npm test -- --run --reporter=verbose`); bare `npm test` is `vitest` in watch mode and would not terminate, so `--run` was used:

```
$ npm test -- --run
 Test Files  56 passed | 1 skipped (57)
      Tests  1589 passed | 3 skipped (1592)
   Duration  103.49s
vitest exit=0
```

**Full suite green, exit 0.** The 1 skipped file / 3 skipped tests are pre-existing skip markers in the suite, neither added nor touched by this change (no test file references clink — `rg -l clink tests src` returned only `src/config/env.ts`). ✓

### (e) `package.json` / `package-lock.json` sync — **MET**

**Method used (primary): `npm ci --dry-run`** — the same command CI runs, in its non-mutating reporting mode:

```
$ (Get-FileHash package-lock.json) -> 5B9B25B9E51A2833508101B1FE975F76E7FE358BAB632B53D10B1844CFD6A26A
$ npm ci --dry-run
change ws 8.21.3 => 8.20.0
changed 1 package in 2s
201 packages are looking for funding
ci-dry-run exit=0
$ (Get-FileHash package-lock.json) -> 5B9B25B9E51A2833508101B1FE975F76E7FE358BAB632B53D10B1844CFD6A26A
$ git status --porcelain package-lock.json
(empty)
```

**Exit 0 with no ETARGET.** Lockfile SHA-256 identical before and after; `git status` clean for the lockfile. (The `change ws 8.21.3 => 8.20.0` line is npm's dry-run *plan* output for a transitive peer; it reports, it does not write.)

**Method 2 — structural lock↔manifest comparison** (offline, deterministic, `node -e` against both files):

```
post-change:  package.json deps: 21 | lock root deps: 23 | missing in lock: [] | extra in lock: ["argon2-browser","websocket-polyfill"]
pre-change:   HEAD deps: 22        | lock root deps: 23 | MISSING FROM LOCK: ["@shocknet/clink-sdk"]
```

This is the **causal proof of the defect and of the fix**: before the change, `@shocknet/clink-sdk` was the *only* manifest dependency absent from the lockfile root — exactly the manifest/lock divergence that fails `npm ci`. After the change, nothing is missing. The two `extra in lock` entries are pre-existing (they are present in the untouched lockfile and in master, whose CI is green), which empirically demonstrates such extras are tolerated; only the *missing* entry broke `npm ci`.

**Why this explains the CI pattern:** `ci.yml` has exactly three jobs that run `npm ci` — `typecheck`, `test`, `build` — and `security-invariants` runs none. That matches "3 of 5 checks red", and master's green CI (master lacks the declaration) is consistent.

## 4. Deletion disposition and preserve artifacts

**Disposition: delete-from-repo.** The three modules are removed from the tracked tree on this branch. They are recoverable two independent ways:

1. **Branch history** — `git show 640d6eb^:src/lib/clink/client.ts` (and `sdk.ts`, `index.ts`); last full revision was `a4a819b`.
2. **Local `.bak` snapshots** (gitignored scratch, not committed — correct, they must not enter the PR).

**Pre-change SHA (preserve artifact): `a4a819be30ac76656cf1154dd6b6996cb975c41e`** — verified as HEAD at the start of work.

Snapshots created **before** any change, in `satnam-v0.2\.bak-clinkfix-2026-09-29\`:

| Snapshot | Original | SHA-256 (verified MATCH) |
|---|---|---|
| `package.json.bak-clinkfix-2026-09-29` | `package.json` | `1F23C4EB2E03A92C9989A58A2C19378051E41E66F1BACF6514D9D33405FB4B7E` |
| `src__lib__clink__client.ts.bak-clinkfix-2026-09-29` | `src/lib/clink/client.ts` | `F8CEA45E9CEA25A0B28FF57C3FB51E3358DF33B7FF89B463D756C83AA75B5CCC` |
| `src__lib__clink__sdk.ts.bak-clinkfix-2026-09-29` | `src/lib/clink/sdk.ts` | `0B12101921151BF393E8D6589C769D2948F586696C4A5925162F5736EF073FF5` |
| `src__lib__clink__index.ts.bak-clinkfix-2026-09-29` | `src/lib/clink/index.ts` | `672C135CC58800F71A844E1ABB54F2FD7865F0B2D930B4AE98B2FD22DA73516D` |

Backups were named with `src__lib__clink__` path encoding so the origin path is unambiguous; each was verified byte-identical to its original (`4/4 MATCH`). Confirmed ignored: `git check-ignore -v` → `.gitignore:24:*.bak-*`.

## 5. Escalations

**E1 — criterion 5(a) is unsatisfiable inside the allow-list.** Making the repo-wide string count zero requires editing three files that are not in the allow-list: one is a dated planning record with a non-canonical provenance header (editing a historical record is itself undesirable), one is `docs/PHASE1-LIVE-SCAFFOLD.md` (genuinely stale after this change), and one is public GitBook developer-reference prose that names no version. I did not edit any of them. **Smallest proposed resolution:** a separate, bounded doc-sync WP updating `docs/PHASE1-LIVE-SCAFFOLD.md` (remove the `src/lib/clink/sdk.ts:getLiveSdk()` bullet / restate that CLINK lives in satnamd) and optionally the planning record's superseded notes. **This does not block PR #1** — no CI job reads these files; the red checks were `npm ci` jobs, now unblocked.

**E2 — unused export cluster left intact.** Deleting `client.ts` leaves `isClinkEnabled()` (`src/config/env.ts:311`) and the `features.clink` flag (`env.ts:41,186`) with no consumer. Removing them is outside the allow-list and risks disturbing env-config tests, so they were left untouched. Flagged for the Engineering Lead as a candidate follow-up only.

**E3 — related dry stubs observed, deliberately not touched.** `src/lib/ldk/` also carries dry scaffolding (`mock.ts`, `native.ts`); `src/lib/ldk/index.ts:2` does export from `./mock.js`, but nothing outside `src/lib/ldk/` imports the cluster (`rg 'lib/ldk'` across src/netlify/tests → exit 1). Given the founder's "no more stubs" directive this is a likely future target, but it is outside this WP's allow-list and was **not** touched.

## 6. Assumptions and Requires Verification

**Assumptions (stated, not proven):**

- `npm ci --dry-run` performs no filesystem writes, so `node_modules` was left unaltered. Supported by the lockfile hash being unchanged and the working tree being clean, but `node_modules` itself is gitignored and was **not** independently hashed before/after. `[REQUIRES VERIFICATION]` (low impact — CI installs fresh).
- The mapping of "3 of 5 red checks" to the three `npm ci` jobs is inferred from `ci.yml` (only 4 jobs defined; a 5th check likely comes from a non-GitHub source such as Netlify). The mechanism is confirmed; the exact "5" is inferred.
- Local Node is v24.19.0 / npm 11.6.0; CI pins Node 20. Version-skew was not tested against Node 20 locally. `[REQUIRES VERIFICATION]` — resolved in CI on push.

**Requires Verification:**

1. `[REQUIRES VERIFICATION]` CI on the pushed commit is green for `typecheck`, `test`, `build` — must be confirmed by reading the GitHub Actions run for `640d6eb`, not assumed. Local evidence is strong but CI is the system of record.
2. `[REQUIRES VERIFICATION]` That no other contributor's open work-in-progress imports the three deleted modules. Repo-wide grep says no importer exists **at `640d6eb`**; a WIP branch could theoretically hold one. Recovery path is documented in §4.
3. `[REQUIRES VERIFICATION]` The three documentation/planning references (E1) remain stale until a separate doc-sync WP is authorized.

## 7. Commit evidence

```
branch:  split/clean-42-2026-09-28
parent:  a4a819be30ac76656cf1154dd6b6996cb975c41e   (verified remote tip before push)
commit:  640d6eb2f27580bfdad8443c71a8573508df5cc3
message: fix(deps): remove dead @shocknet/clink-sdk declaration and orphaned dry clink modules (CLINK now lives in satnamd) [28-plan-n424-mfa-lnbits-removal]
stat:    4 files changed, 1 insertion(+), 86 deletions(-)
```

Push (fast-forward, no force, no upstream reconfiguration):

```
$ git push origin split/clean-42-2026-09-28
   a4a819b..640d6eb  split/clean-42-2026-09-28 -> split/clean-42-2026-09-28
push exit=0

$ git ls-remote --heads origin split/clean-42-2026-09-28
640d6eb2f27580bfdad8443c71a8573508df5cc3    refs/heads/split/clean-42-2026-09-28
```

**Remote SHA after push: `640d6eb2f27580bfdad8443c71a8573508df5cc3`.** One push, to the branch only.

> Note: this branch's configured upstream was `origin/master` (status read `...origin/master [ahead 14]`). The push was therefore issued with an **explicit** refspec, never a bare `git push`, precisely so the commit could not land on `master`. `master` was not pushed to, merged into, or otherwise touched. No force-push was used.

## 8. Security and data hygiene

- `.env` was **not** opened, read, or referenced; no secret, token, credential, PII, or production data was read, copied, or logged.
- `satnamd` was **not** touched in any way.
- The only network calls were read-only public npm registry metadata (`npm view`) and `npm ci --dry-run` resolution; no credentials were supplied.
- No dependency was added; no lockfile entry changed; no install script or unreviewed lifecycle command was run. `node_modules` was not re-installed.
- The `.bak` snapshots are gitignored and **not** in the commit — verified by a clean `git status` and by the committed diffstat above.
- No new hooks, plugins, MCP servers, or tooling were introduced.
- Workspace trust checks performed before editing: read `ci.yml`, `scripts/check-deps.mjs`, and `scripts/check-invariants.mjs` in full before relying on any of them; no suspicious hooks, obfuscated scripts, or agent-redirecting content was found.

## 9. Recommended next handoff

1. **Founder / DevOps & Release** — confirm the CI run for `640d6eb2f27580bfdad8443c71a8573508df5cc3` is green on `split/clean-42-2026-09-28` (closes RV-1). Merging PR #1 to `master` remains **outside this WP's authority** and requires explicit Founder Authorization; this WP is a **local-edit + feature-branch-push** only.
2. **Engineering Lead** — decide E1 (doc sync), E2 (unused `features.clink` cluster), E3 (LDK stub cluster per the founder's no-more-stubs directive). Each needs its own allow-list.
3. **Test & QA** — verify the acceptance set reproduces: `rg` (a)/(b), `npx tsc --noEmit`, `npm test -- --run`, and re-derive the lock↔manifest comparison in §3(e).

---

### Footer — findability

Report file: `planning/2026/09-september/28-plan-n424-mfa-lnbits-removal/wp-clink-depfix-report-2026-09-29.md`
Round-trip check (file-existence + content):

```
$ Test-Path -LiteralPath "<report path>"                 -> True
$ rg -c "wp-clink-depfix-2026-09-29" "<report path>"     -> 4
$ rg -c "640d6eb2f27580bfdad8443c71a8573508df5cc3" "<report path>" -> 5
```

Marker `wp-clink-depfix-2026-09-29` resolves in this report; the fixed commit SHA `640d6eb2f27580bfdad8443c71a8573508df5cc3` resolves via `git show`.

**Modality:** text-only, Tier 0 — no vision route used, no image or video source involved.
**Founder approval required:** **No** for the work performed (local edits + one push to an existing feature branch, under explicit founder direction). **Yes** before merging PR #1 to `master` or any other production action.

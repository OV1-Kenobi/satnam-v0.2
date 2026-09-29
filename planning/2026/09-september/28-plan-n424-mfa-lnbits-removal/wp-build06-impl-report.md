# WP-BUILD-06 Implementation Report — consumer dry guards + hardening

- Change plan reference: `planning/2026/09-september/28-plan-n424-mfa-lnbits-removal/wp-build06-plan.md` (marker WP-BUILD-06-PLAN-2026-09-28), executed VERBATIM with the 13 gated conditions from `wp-build06-sec-plan-verdict.md` (marker WP-BUILD-06-SEC-PLAN-VERDICT-2026-09-28) folded in.
- Branch/worktree: `C:\Users\ov1kn\satnamd`, branch `main` (local-only; no push).
- Commit SHA(s): boundary `e7efc783bf513a200ecc7f2577df8dc0e8a3bc00` ("WP-BUILD-06: consumer dry guards + hardening (production-dry separation) [28-plan-n424-mfa-lnbits-removal]"); baseline `558b735d7b4677d807582f7b81900b42e2375dc9`.
- Artifact candidate: the boundary commit itself (no deploy artifact; no deployment authorized).
- Modality: text-only Tier 0. `C:\Users\ov1kn\satnamd\.env` was NEVER opened (all spawned daemons used explicit synthetic env overrides; dotenv cannot override present keys).

## Implementation Handoff

- Files created: `src/lib/dryGuard.ts` (new, 49 lines), `tests/wp06-consumer-guards.test.ts` (new, 24 tests).
- Files modified: `src/lib/paymentBroker.ts`, `src/index.ts`, `src/lib/config.ts`, `src/lib/vault/index.ts`, `src/lib/strfry.ts`, `src/lib/registrar.ts`.
- Explicitly NOT touched (per allow-list): `src/lib/botMother.ts` (producers as-is), `src/lib/nfc/verifier.ts` (no-change with read evidence: the SUN path takes hex-only `p`/`c`; `dry_` markers contain non-hex chars so no dry-labeled value can traverse it — pinned by the hex-shape assertion in the consumer-coverage test), vault paths/storage/seal/pinGate, capability, mandate, bunker, signerProxy, nfc/challenge, nfcIssuer, pinVerifier, setup-env, docs, deploy, package.json/lock.
- Scope exclusions honored: no CLINK wiring, no live enroll, no deploy/flag flips, F-SEC-04 untouched, no new dependency/skill/plugin/hook/MCP, OBS-3/OBS-4/C9 deferred with plan rationale, R1-lane `:71`/`:80`/`:243` and `:81` live string untouched, `SATNAMD_ENABLE_BIRTH`/`SATNAMD_ENABLE_ISSUER` stay OFF except inside test-spawned daemons.

### Acceptance criteria mapping (criterion → test/evidence)

1. Typecheck: `npx tsc --noEmit` → exit 0, empty output (before and after edits).
2. Full suite: `npx vitest run` → 14 files, 237 passed + 1 skipped (pre-existing `it.skipIf(win32)` file-mode test, also skipped at baseline), 0 failures. Baseline at dispatch: 13 files, 213 passed + same 1 skip.
3. dry-invoice-rejected-from-spend: `npx vitest run tests/wp06-consumer-guards.test.ts -t "dry-invoice-rejected-from-spend"` → 8 passed. Unit pins all five prefix families true, substring behavior true, live bolt11/plain-label/non-strings false; `payWithPolicy` dry → `{reason: dry_value_rejected, statusCode: 400}` even with no capability (pins guard-before-capability normative order); registrar `signPayload` dry throws / live signs; `publishEvent` dry denies without network; HTTP POST `/agent/pay` dry → 400 `dry_value_rejected`.
4. dry-badge-rendered: `-t "dry-badge-rendered"` → 6 passed. Preview dry → 200 `{dry: true, badge: "Dry"}`; live invoice → 200 `{dry: false, badge: "Live"}`; non-dry garbage still 400 (regression); birth dry contract pinned (`dryRun: true`, `noffer1dry_`/`ndebit1dry_`/`nmanage1dry_`/`dry_delegation_` prefixes, `dry_`-prefixed mirror status, no `nsec1`); intent/receipt literals carry two `badge: "Live"` and no dry marker.
5. production-assert: `-t "production-assert"` → 5 passed. `NODE_ENV=production SATNAMD_ALLOW_DRY=true` boot → non-zero exit + FATAL separation line (fails if shipped — the assert); padded `" true "` also FATAL (trim pin, condition 5); production boot with dry denied stays clean and dry birth → 403 `dry_disabled_in_production`; dev boot (NODE_ENV unset) → clean `listening on`, unchanged.
6. Grep-zero + coverage + secret scan: dry literals (`noffer1dry_|ndebit1dry_|nmanage1dry_|dry_delegation_`) appear ONLY in `src/lib/botMother.ts` + `src/lib/dryGuard.ts`; consumer call sites enumerate exactly pay (`paymentBroker.ts:257`), preview (`index.ts:418`), birth gate (`index.ts:622`), sign (`registrar.ts:56`), publish (`strfry.ts:81`); secret-scan regex over the full diff → zero matches; `git diff <baseline>..HEAD -- package.json package-lock.json` → empty.
7. Hardening: `-t "hardening"` → 5 passed. Log-whitelist (captured guard/surface lines: known prefixes, no 64-hex, no nsec/rawBody/preimage/PRIVATE KEY); OBS-1 (11 rapid inits → 200, nine 409s, 11th 429 with numeric `retryAfterMs`); OBS-2/C6 (`mark_clear_failed` fixed reason, function-scoped); C-1 sweep (both tokens gone; demo-era + historical removal notes unchanged vs baseline).
8. No-new-dependency gate: package diff empty (above).
9. Report + gate message: this file; boundary commit stated above (Work-Package Commit Rule; pushes founder-gated, none made).

### Tests added/updated

- Added `tests/wp06-consumer-guards.test.ts` (24 tests in 4 describes matching the plan's `-t` filters). No existing test modified; none weakened, skipped, or over-mocked.

### Commands run and results (raw outputs retained in session; ports 18782-18785 all verified free after)

- `npx tsc --noEmit` (baseline + post-edit): exit 0, empty.
- `npx vitest run` (baseline): 13 files / 213 passed / 1 pre-existing skip. (post-change): 14 files / 237 passed / 1 same skip.
- Four `-t` filter runs: 8 / 6 / 5 / 5 passed respectively (24/24 total file run).
- `git grep -n -i -E "lnbits|mock|demo|degraded" -- src/lib/paymentBroker.ts src/index.ts`: post-change shows only baseline context (demo-era ×3, capability-demo ×1, broker historical ×2) — the two C-1 tokens gone, no other diff.
- `git diff 558b735..HEAD -- package.json package-lock.json`: empty.
- Secret-scan over `git diff`: zero matches.
- `Test-NetConnection` 127.0.0.1:18782/18783/18784/18785: all TcpTestSucceeded=False (free); suite `afterAll` additionally asserts `/health` refuses on both daemon ports.

### Baseline state vs final state

- Baseline `558b735`: tsc 0; 13 files / 213 passed / 1 skip; tracked tree clean.
- Final `e7efc78`: tsc 0; 14 files / 237 passed / 1 same skip; tracked tree clean; 8 files changed (+632/−7), 6 `.bak-wp-build06-2026-09-28` snapshots retained locally (never staged/committed).

### Known limitations

- Preview dry-unparseable shape (`{ok: true, parsed: null, unparseable: true, reason}`) and the config production default-deny are LOOP-class resolutions documented below, not plan-verbatim lines; QA/Security confirm.
- `config.allowDry` is exported for inspectability; the runtime gate consumed is `allowDryExecution()` (single source of runtime truth). Both agree in all tested combinations.
- Rate limiters remain single-instance in-memory (documented bound, unchanged).

### Pre-existing failures observed (not caused by this change)

- None. The single skip (`wp06-vault-custody.test.ts:163`, POSIX-only file-mode test skipped on win32) predates this package and is unchanged.

### Security-sensitive areas touched

- Money-path settlement guard (`payWithPolicy` first statement), registrar signing path, relay publish path, production-dry boot assert + birth 403 gate, issuer init limiter, one vault reason string. Per-package Security review of this implementation runs before release routing (verdict condition 13). No risk accepted here.

### Dependency/configuration changes

- None. No new dependency, skill, plugin, hook, MCP server, or integration. No `package.json`/`package-lock.json` edit.

### Migration or deployment implications

- NONE. No migration, no deploy, no flag flip, no production configuration change authorized or performed.

### Verification instructions for QA

1. `git log --oneline -2` shows `e7efc78` atop `558b735`; `git status --short` (tracked) is clean.
2. `npx tsc --noEmit` → 0. `npx vitest run` → 14 files green.
3. Re-run the four `-t` filters above; re-run the two `rg` gates + secret scan + package-diff gate; all must reproduce the stated outputs.
4. Verify spend-guard order by code read (`paymentBroker.ts` ~line 252: guard precedes capability check) per verdict condition 2 — the no-capability dry test pins it behaviorally.
5. Recommended next handoff: Test & QA verdict, then per-package Security review, then release routing. Founder approval required: YES for package start item already granted by this dispatch; YES for any flag flip or future deploy; NO for this local report artifact.

### Deviations (2, both LOOP-class, escalated here rather than improvised further)

1. Config production default (condition 4 vs snippet): the verbatim `?? "true"` default would FATAL production boot even with ALLOW_DRY unset, contradicting Section 6 prose, condition 4, and criterion 5 (unset → clean boot + 403). Implemented production default-deny (`?? (production ? "false" : "true")`, still `.trim()`ed, explicit `"true"` still FATAL). Fail-closed direction preserved; proven by the passing production-assert captures.
2. Preview dry-unparseable input: real BOLT11 can never contain a dry marker (charset), so "a dry input still parses" cannot occur; dry-unparseable preview returns labeled 200 `Dry` (plan's required outcome) while non-dry garbage keeps the existing 400. Additive-only for parseable inputs.

### Assumptions

- Baseline gate outputs (tsc 0, 213 passed) re-proven by own runs before edits. Dry markers in `DRY_PREFIXES` are the complete producer vocabulary (producer grep survey). `bolt11` load-bearing, unchanged. Nothing assumed about `.env` (never opened; test daemons immune via explicit env).

### Requires Verification

- Gate re-runs by QA/Security with attached outputs. Production-assert captures under a production-like env (done here with synthetic secrets; staging resolution named at deploy authorization). NIP-98 end-to-end behind a real proxy (C9, WP-BUILD-07). Live-path settlement once a rail exists (deploy-gated). Cross-process limiter semantics (unchanged bound). Hardware/backup/threshold drills (named authorizations).

### Deletion disposition

- Per plan Section 21: N/A — nothing deleted, removed, hidden, or quarantined. The C-1 `:384`/`:401` edits are comment amendments, not deletions. No preserve snapshot beyond the commit chain required.

### Preserve artifacts

- Git chain: `e7efc78` (WP-BUILD-06 boundary, this package) atop `558b735` (R3) ← `80e3c47` (R2) ← `f93f6d8` (R1) ← `1eef762` (WP-BUILD-05) ← `f196bb8` ← `d7101a5` ← `563a896` ← `171043a` ← `c7c82f6` ← `5ff48e3` ← `b977e4c` ← `6fcc14f`.
- Local-only `.bak-wp-build06-2026-09-28` snapshots (6): `src/index.ts`, `src/lib/config.ts`, `src/lib/paymentBroker.ts`, `src/lib/registrar.ts`, `src/lib/strfry.ts`, `src/lib/vault/index.ts` — retained per Standard D (prune only after push, which is founder-gated and not done).
- Child-PID evidence: `C:\Users\ov1kn\AppData\Local\Temp\opencode\wp-build06-child-pids-2026-09-28.txt` (33 spawn lines across runs, ports 18782-18785; all reaped, all ports verified free).

### Commit evidence

- Boundary SHA `e7efc783bf513a200ecc7f2577df8dc0e8a3bc00` (gate passed; 8 files, +632/−7; no `.bak-*`, no secrets). No push (founder-gated; not instructed).

### Findability footer

Marker: WP-BUILD-06-IMPL-2026-09-28.

- File existence: this report exists at `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-build06-impl-report.md`. Checkpoint exists at `...\checkpoint-wp-build06-impl-2026-09-28.md` (written FIRST, before any command; session id `wp-build06-impl-2026-09-28`, plan id `28-plan-n424-mfa-lnbits-removal`; final line quoted above: `last completed step: 14 ...`). Grep round-trip: search for marker `WP-BUILD-06-IMPL-2026-09-28` in the plan folder returns a match in this file (marker line plus this footer line — one grep round-trip completed and recorded here).

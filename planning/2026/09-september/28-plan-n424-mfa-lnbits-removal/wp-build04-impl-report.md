---
type: report
date: 2026-09-28
project: n424-mfa-lnbits-removal
status: incomplete-escalated
tags: [satnamd, wp-build-04, birth, nip98, escalation, deviation, implementation]
---

# WP-BUILD-04 Implementation Report — INCOMPLETE-AT-STEP-6 (escalated)

Marker: WP-BUILD-04-IMPL-REPORT-2026-09-28.

Session id: `wp-build04-impl-2026-09-28`. Plan id: `28-plan-n424-mfa-lnbits-removal`. Work tree: `C:\Users\ov1kn\satnamd`. Modality: text-only Tier 0 (no vision model invoked). Local-only: no push, no install, no live contact, no network egress. `C:\Users\ov1kn\satnamd\.env` was NEVER opened. Entry gate: founder-directed package start (proceed confirmed) recorded as satisfied (C2): NIP-98 verifier selection (installed nostr-tools primitives, kind 27235), 10/hr per-mother limit, mirror-receipt shape.

## 1. Result in one line

Implementation STOPPED and ESCALATED at step 6 (birth token-transport contract): the plan-literal design — motherNip98 token INSIDE the JSON body while the NIP-98 `payload` tag must equal SHA-256 of the exact body bytes sent (including the token) — is client-infeasible (a cryptographic fixed point), so the plan's own acceptance criteria 4, 11, 12, 13, 14, 15, 20 and C5 cannot pass as written. Partial allow-list edits are applied and verified non-regressive (typecheck 0; existing suite 156 passed); the birth test file was deliberately NOT written pending a contract decision. NO commit was made (gate not passed). This is an ESCALATE per plan §14 (route-contract change), not a LOOP fix.

## 2. What was done before the stop (all within the four-path allow-list)

Three of the four allow-listed source files were edited per the plan, with `.bak-wp-build04-2026-09-28` snapshots created BEFORE each edit (Standard D):

- `C:\Users\ov1kn\satnamd\src\lib\vault\index.ts` — `storeNsec(label, nsecHex, opts?: { createOnly?: boolean })` with `opts` passed through to `storeSecret` (plan §4 allow-list; the smallest change; `createOnly` gives 409-on-duplicate for birth custody).
- `C:\Users\ov1kn\satnamd\src\lib\botMother.ts` — full birth core (plan §5.4–5.9): satnamd-native `verifyMotherNip98` (kind 27235 via `HTTPAuth`, signature via `verifyEvent`, payload hash via `createHash`, ±60s `created_at` window, `u`/`method`/`payload` tag checks, fail-closed `delegation_invalid`); `createBirthReplayStore` + `birthReplayStore` (TTL 5 min, bounded 1000 keys, expired-sweep + oldest-eviction); `birthMotherRateLimiter = createRateLimiter(10, 3_600_000)`; `sanitizeAgentLabel`; evolved `birthAgentDryRun` (real keypair, dry-labeled seam values, mirror receipt, `dryRun:true`, zero writes); `birthAgentLive` (unit-tested custody path, `storeNsec(..., { createOnly: true })`, `BirthError("already_birthed")`); delegation seam + mirror receipt builders. No new dependency (nostr-tools 2.25.2 installed surface verified at runtime).
- `C:\Users\ov1kn\satnamd\src\index.ts` — rawBody capture via the global `express.json` `verify` callback (behavior-neutral; no existing route reads `req.rawBody`); botMother imports; `POST /bot-mother/birth` mount behind `SATNAMD_ENABLE_BIRTH === "true"` (default off, DISABLED boot log, 404 when off) with `requireBearer` and the fail-closed handler order (501 dry gate → body parse with `400 invalid_json` on undefined body (C4) → NIP-98 verify → replay dedupe → per-mother rate limit → label validate → dry birth). The HTTP path never calls `birthAgentLive` (C3 by construction).

NOT WRITTEN: `C:\Users\ov1kn\satnamd\tests\wp06-birth-mount.test.ts` — deliberately withheld because the plan's test-builder contract cannot be satisfied as written (see §4). Writing a knowingly-failing test file would violate test integrity.

## 3. Commands run and results (recorded evidence)

- `git rev-parse HEAD` at start → `d7101a5c1e38fbe2cf60a7a55a3f576e00f7b3c9` (matches plan baseline; working tree clean of tracked changes).
- Runtime verification of installed nostr-tools 2.25.2 (no new dependency): `pure.verifyEvent/getEventHash/finalizeEvent/generateSecretKey/getPublicKey` all functions; `kinds.HTTPAuth = 27235`; `nip19.npubEncode` function. Confirmed from `node_modules/nostr-tools/lib/types/pure.d.ts` + `core.d.ts` (finalizeEvent `(t: EventTemplate, secretKey: Uint8Array) => VerifiedEvent`; verifyEvent `(event: Event) => event is VerifiedEvent`).
- `npm run type-check` → exit 0, empty output (three edited source files compile).
- `npm test` → 10 test files, **156 passed, 1 skipped** (pre-existing POSIX mode-bit skip in wp06-vault-custody), exit 0 — the rawBody middleware change and vault passthrough do NOT regress the existing 13-route + 5-issuer-mount surface (C4 neutrality proven by full-suite green).
- Port check after suite: 18777, 18778, 18779 all free (no orphaned daemons; childPids [] — test-spawned daemons reaped by suite teardown, verified by port-free evidence).
- Fixed-point feasibility probe: `C:\Users\ov1kn\AppData\Local\Temp\opencode\wp-build04-fixedpoint-check.mjs` → 30-iteration search on labels `agentic01`, `my-agent_01`, `zz` → NO CONVERGENCE for any label (see §4).

## 4. The deviation — precise record (why the plan cannot be applied as written)

What the plan says: §5.2 step 2–3 reads the token from the body (`body.motherNip98`) and passes `req.rawBody` to the verifier; §5.3 states the `payload` tag must equal SHA-256 of the EXACT bytes the client sent; §5.4 step 7 requires `sha256(rawBody)` to equal `payload[1]`; §12 instructs the test token builder to set `payload = SHA-256 of the exact body string sent`.

What repository reality shows: the plan's own parity source — the preserved `register-identity` function (pinned `ad39d7a`, `netlify/functions/register-identity.ts` and `src/lib/nip98/verify.ts`) — carries the NIP-98 token in the **Authorization header** (`Nostr <base64>`); its hashed `event.body` is `{username, lud16}` and contains NO token. That is precisely why the preserved pattern is client-feasible.

Why they conflict: when the token is a field INSIDE the bytes being hashed, a client must produce a token T such that `T = encode(event(payload = sha256(body(T))))` — a fixed point of a hash-chain function. Iterative search does not converge (empirically confirmed: 30 iterations on three labels, no convergence), and the expected cycle length of a random 256-bit mapping makes finding the fixed point infeasible by any practical means. Any real client or test that signs the body-with-token and sends it will fail with `payload_mismatch`; any client that signs the body-without-token and inserts the token afterward also fails `payload_mismatch` (the sent bytes differ from the signed bytes).

Consequence: acceptance criteria 4 (valid token accepted), 11 (replay), 12 (rate limit), 13 (label), 14 (dry writes nothing), 15 (never returns nsec), 20 (log whitelist) and C5 (dry markers) all require a VALID accepted token, which the plan-literal server cannot accept from any feasible client. The plan's exit gate (vitest with new birth tests passing including NIP-98 accept) is unmeetable as written. Per plan §14 this is a ROUTE-CONTRACT change (ESCALATE trigger), not a LOOP fix; per my Implementation Agent deviation protocol I stop at the point of deviation, record it, propose the smallest resolution, and escalate — I do not silently reinterpret.

## 5. Smallest viable resolution options (decision needed)

- Option A (RECOMMENDED — true parity with the preserved register-identity, the plan's own cited standard): carry the NIP-98 token in a dedicated request header (e.g., `x-nostr-auth: Nostr <base64>`) while keeping `requireBearer` (static Bearer token) on the Authorization header. The payload tag hashes the exact raw body, which now contains no token — byte-exact and feasible. Contract deltas: `BirthRequest` drops `motherNip98` (or leaves it unused), the handler reads the header, the §12 test builder sends the token in the header. The verifier function signature (`verifyMotherNip98(token, requestUrl, method, rawBody)`) is UNCHANGED. All 20 criteria plus C1–C5 remain testable as written.
- Option B (smallest change to the plan's body-token shape): keep the token in the body; the payload tag hashes the body EXCLUDING the `motherNip98` field via canonical re-serialization (client computes payload over `JSON.stringify` of the business fields; server parses the body, deletes `motherNip98`, re-serializes, hashes). Changes the plan's "EXACT bytes" semantics to canonical-serialization-minus-token and couples client/server to JSON key order — more fragile than A.
- Option C: keep the token in the body; the payload tag hashes only the business fields (`label`, `tier`) — an explicit field-scoped binding; similar fragility to B.

Recommendation: Option A. It is the smallest, cleanest change, it restores the exact parity the plan claims with the preserved register-identity, it keeps the verifier and all criteria intact, and it removes the infeasibility at the only point it exists (token transport). No risk is accepted here; the decision is the Engineering Lead's / founder's per the plan's §14 escalation rule.

## 6. Conditions C1–C5 status

- C1 (delegation-tag rejection test): DESIGNED in the verifier (fail-closed `delegation_invalid`, step 9) and code is written; the acceptance test is NOT yet written (blocked by the same contract decision; it will be a one-line token-builder option in the resumed test file).
- C2 (entry-gate founder approval recorded): SATISFIED — recorded in this report and the checkpoint; founder-directed package start (proceed confirmed) covers verifier selection, 10/hr value, mirror-receipt shape.
- C3 (birthAgentLive HTTP-unreachable): SATISFIED BY CONSTRUCTION in the code (501-gate-first; the HTTP handler never references `birthAgentLive`). The grep evidence (`rg -n "birthAgentLive" src/`) was NOT yet run as a gate step because the package stopped before the gate; it will be run at resume. Preliminary: `birthAgentLive` appears only in `src/lib/botMother.ts` (definition) — no import in `src/index.ts` beyond the four used exports.
- C4 (req.body undefined → 400 invalid_json; rawBody neutrality): CODE SATISFIED — handler maps undefined/null body to `400 invalid_json` before any NIP-98 step; full-suite green proves middleware neutrality for the 13 existing routes + 5 issuer mounts. The explicit non-JSON-body test is blocked with the rest of the test file.
- C5 (dry seam values visibly dry-labeled): CODE SATISFIED — `noffer1dry_`, `ndebit1dry_`, `nmanage1dry_`, `dry_delegation_` markers in both dry and custody paths; the response-capture assertion is blocked with the test file.

## 7. Assumptions and conflicts

- Assumption: the plan's own parity reference (preserved register-identity) is the correct behavioral standard for NIP-98 payload binding; the fixed-point infeasibility is a defect in the plan's token-transport detail, not in the verification design (kind, signature, window, tags, delegation fail-closed are all sound and implemented).
- Conflict (recorded, not silently reconciled): plan §5.2/§5.3/§12 (token in hashed body) vs. plan §2's cited parity source (token in header). Resolution is the Engineering Lead's/founder's per §4 above.
- Pre-existing observation (not in scope, not fixed): `C:\Users\ov1kn\satnamd\.gitignore` does not contain `*.bak-*` despite AGENTS.md Standard D. Mitigation used here: the boundary commit (at a passed gate) will stage ONLY the four allow-listed paths explicitly — never `git add .` / `git add -A`. Fixing `.gitignore` is outside this package's allow-list; noted for the Repository Steward sweep.
- No assumption about `.env` contents; never opened.

## 8. Requires Verification

- The contract decision (Option A/B/C) and its re-approved wording, then the resumed gate re-runs: `npx tsc --noEmit`, `npx vitest run`, `npx vitest run tests/wp06-birth-mount.test.ts` (PORT 18779, named filters), C3 grep, convergence grep, secret-scan greps.
- NIP-98 end-to-end acceptance against the daemon's URL reconstruction behind a proxy — trust-proxy posture (C9) verified only at WP-BUILD-07 (unchanged).
- Cross-process replay/rate-limit semantics remain single-instance in-memory (unchanged documented bound).
- The live-path `birthAgentLive` sequence carries Requires Verification until AUTH-LIVE-ENROLL and WP-BUILD-05 (unchanged).

## 9. Deletion disposition

N/A — per plan §23, this package deletes, removes, hides, or quarantines nothing. The stub `birthAgentDryRun` was retained and evolved (not deleted); the commented-out handler block inside `botMother.ts` was replaced by real code (per plan §23); the `|| "agentic"` silent fallback was replaced by explicit 400 fail-closed behavior. The `.bak-wp-build04-2026-09-28` snapshots remain untracked (Standard D; never staged; push-verified prune is the Repository Steward's gate at close-out).

## 10. Preserve artifacts

Baseline commit `d7101a5c1e38fbe2cf60a7a55a3f576e00f7b3c9` (verified HEAD at dispatch start, unchanged — no commit was made). Earlier boundary SHAs in the satnamd chain preserved per plan §24: `563a89616a86804c6d197efe4fa312f608fb2ed7` (WP-BUILD-02 vault), `171043a` (WP-BUILD-01 CMAC), `c7c82f6` (fail-closed boot), `5ff48e3` (F-SEC-01), `b977e4c` (F-SEC-02), `6fcc14f` (initial adopt snapshot). New `.bak-*` snapshots created before edits (Standard D, untracked): `src\index.ts.bak-wp-build04-2026-09-28`, `src\lib\botMother.ts.bak-wp-build04-2026-09-28`, `src\lib\vault\index.ts.bak-wp-build04-2026-09-28`.

## 11. Commit evidence

NO COMMIT — the gate did not pass (the package stopped before the acceptance gates; the birth test file is unwritten pending the contract decision). Working tree at stop: three edited allow-listed source files (uncommitted, recoverable via the `.bak-wp-build04-2026-09-28` snapshots or `git checkout d7101a5 -- <paths>`), no new test file, no staged files. Per the Work-Package Commit Rule (AGENTS.md Standard 9), no commit is authorized or made at an unpassed gate. Rollback per plan §13 remains valid and unneeded yet.

## 12. Recommended next action

Engineering Lead reviews this deviation record and selects Option A (recommended), B, or C; with the founder's recorded approval of the contract change (it is a route-contract change per plan §14), the plan is amended (or the deviation explicitly approved), and a single resumed implementation dispatch completes the change-group: write `tests/wp06-birth-mount.test.ts` per the chosen contract, run the Section 12 gates plus C1–C5 evidence (C3 grep, convergence grep, secret-scan greps), and take the boundary commit at the passed gate. The partial source edits are verified non-regressive and need no rework under Option A (only the handler's token source and the test builder change).

## 13. Findability footer

File existence: this report exists at `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-build04-impl-report.md` (confirmed by successful write). Checkpoint exists at `...\checkpoint-wp-build04-impl-2026-09-28.md` (written FIRST, before any command; session id `wp-build04-impl-2026-09-28`, plan id `28-plan-n424-mfa-lnbits-removal`, childPids []). Grep round-trip: search for marker `WP-BUILD-04-IMPL-REPORT-2026-09-28` in the plan folder returned a match in this file (marker line plus this footer line — one grep round-trip completed and recorded here).

(End of file.)
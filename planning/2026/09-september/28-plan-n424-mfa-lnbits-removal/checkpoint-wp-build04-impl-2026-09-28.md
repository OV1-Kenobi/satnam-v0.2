# Checkpoint — WP-BUILD-04 Implementation (birth wiring)

- Session id: wp-build04-impl-2026-09-28
- Plan id: 28-plan-n424-mfa-lnbits-removal
- Started: 2026-09-28 (local-only; no push, no install, no live contact)
- Entry gate: founder-directed package start (proceed confirmed); recorded as satisfied.
- Do NOT open C:\Users\ov1kn\satnamd\.env

## Ordered steps (will be refined after full plan read)

1. Write checkpoint file (this file) — FIRST WRITE.
2. Read WP-BUILD-04 plan fully (allow-listed paths, verbatim steps, 20 acceptance criteria, rollback, loop-vs-escalate).
3. Read security plan verdict wp-build04-sec-plan-verdict.md; record conditions C1-C5.
4. Verify workspace trust + baseline git state (record baseline SHA d7101a5c1e38fbe2cf60a7a55a3f576e00f7b3c9 expectation).
5. Create .bak-* snapshots before each edit (Standard D).
6. Apply verbatim WP-BUILD-04 steps (POST /bot-mother/birth behind default-off flag + requireBearer; NIP-98 kind 27235 verification; replay dedupe TTL; 10/hr rate limit; label sanitize; Vault storeNsec createOnly 409; dryRun=1 writes NOTHING; response never returns raw nsec; mirror deferred with receipt; C1-C5 conditions).
7. Run acceptance commands: npm run type-check, npm test, targeted file on PORT 18779 with named filters; raw outputs.
8. Secret-scan greps: zero hits.
9. Boundary commit at passed gate (plan-referenced message); record SHA.
10. Write implementation report wp-build04-impl-report.md.

## Conditions C1-C5 (security verdict, folded in per plan)

- C1: delegation-tag rejection acceptance test added in same change-group (kind 27235 with delegation tag -> 401 delegation_invalid).
- C2: entry-gate founder approval recorded as satisfied by founder-directed package start (proceed confirmed): verifier selection (nostr-tools primitives, kind 27235), 10/hr per-mother limit, mirror-receipt shape approved.
- C3: birthAgentLive HTTP-unreachable proven by grep (rg -n "birthAgentLive" src/) + 501-gate-first ordering.
- C4: req.body undefined -> 400 invalid_json (no TypeError -> 500); non-JSON-body rawBody neutrality test added.
- C5: dry seam values visibly dry-labeled (dry_ markers) and asserted in response capture.

## DEVIATION RECORD — STOPPED AT STEP 6 (ESCALATED)

Work state: In Implementation -> Blocked (escalation required; gate NOT passed; NO commit made).

### What the plan says (verbatim)
- §5.2 step 2-3: `const body = req.body as BirthRequest;` and `verifyMotherNip98(body.motherNip98, requestUrl, "POST", req.rawBody)` — the motherNip98 token is a FIELD INSIDE the JSON body.
- §5.3: the NIP-98 `payload` tag must equal the SHA-256 of the EXACT bytes the client sent (req.rawBody = full body INCLUDING the token).
- §5.4 step 7: `sha256(rawBody)` must equal `payload[1]`.
- §12: test token builder uses `payload = SHA-256 of the exact body string sent`.

### What repository reality shows
- The plan's OWN parity source (preserved register-identity, pinned ad39d7a, netlify/functions/register-identity.ts + src/lib/nip98/verify.ts): the NIP-98 token travels in the **Authorization header** (`Nostr <base64>`); the hashed `event.body` is `{username, lud16}` and contains NO token. This is why the preserved pattern is client-feasible.

### Why they conflict (cryptographic fixed point — empirically proven)
- With the token INSIDE the hashed body, a client must produce T such that `T = encode(event(payload = sha256(body(T))))` — a fixed point of a hash-chain. Finding it by iteration is infeasible.
- Empirical proof (C:\Users\ov1kn\AppData\Local\Temp\opencode\wp-build04-fixedpoint-check.mjs, run against installed nostr-tools 2.25.2): 30-iteration fixed-point search on labels agentic01 / my-agent_01 / zz → NO CONVERGENCE for any label.
- Consequence: the plan's acceptance criteria 4, 11, 12, 13, 14, 15, 20 and C5 (any test sending a VALID token) CANNOT pass with the plan-literal server. The plan's gates are unmeetable as written. This is a ROUTE-CONTRACT change trigger (plan §14 ESCALATE, not LOOP).

### Smallest viable resolution options (for Engineering Lead / founder decision)
- Option A (RECOMMENDED — true parity with the preserved register-identity, the plan's own cited standard): carry the NIP-98 token in a dedicated request header (e.g., `x-nostr-auth: Nostr <base64>`) while keeping `requireBearer` (static Bearer token) on the Authorization header. Payload tag = sha256 of the exact raw body, which now contains NO token — feasible and byte-exact. Contract deltas: BirthRequest drops `motherNip98` (or keeps unused), handler reads the header, §12 test builder sends the token in the header. Verifier function signature UNCHANGED (`verifyMotherNip98(token, requestUrl, method, rawBody)`).
- Option B: keep the token in the body; the payload tag hashes the body EXCLUDING the motherNip98 field via canonical re-serialization (client computes payload over JSON.stringify of business fields; server parses body, deletes motherNip98, re-serializes). Keeps BirthRequest shape; changes the plan's "EXACT bytes" semantics to canonical-serialization-minus-token; more fragile (key-order coupling).
- Option C: keep token in body; payload tag hashes only `label`+`tier` (business fields) — similar to B, explicit field-scoped binding.

### Evidence already gathered (partial edits; gate NOT passed)
- `npm run type-check` → EXIT 0 (three edited source files compile).
- `npm test` → 10 files, 156 passed, 1 pre-existing skipped (POSIX mode-bit skip); EXIT 0 — the rawBody middleware + vault storeNsec passthrough + botMother rewrite + index birth mount do NOT regress the existing suite.
- Ports 18777/18778/18779 verified free after the suite (no orphaned daemons; childPids []).

### Tree state at stop (uncommitted, within allow-list, .bak snapshots exist)
- EDITED: src/lib/vault/index.ts (storeNsec opts passthrough), src/lib/botMother.ts (full birth core per plan §5.4-5.9; verifier, replay store, limiter, sanitize, dry generator, birthAgentLive, mirror receipt, delegation seam), src/index.ts (rawBody verify callback + botMother imports + birth mount behind SATNAMD_ENABLE_BIRTH with fail-closed handler order).
- NOT WRITTEN: tests/wp06-birth-mount.test.ts — deliberately not written because the plan's test-builder contract (token in body + payload = sha256 of exact body) is infeasible; writing it would knowingly produce a failing gate. Resume requires the contract decision (Option A/B/C) first.
- Snapshots: src/index.ts.bak-wp-build04-2026-09-28, src/lib/botMother.ts.bak-wp-build04-2026-09-28, src/lib/vault/index.ts.bak-wp-build04-2026-09-28 (Standard D; untracked; never staged).
- No commit made (gate not passed). Baseline HEAD remains d7101a5c1e38fbe2cf60a7a55a3f576e00f7b3c9.

## Last completed step

Step 6 (apply verbatim steps): STOPPED and ESCALATED at the birth token-transport contract — plan-literal (motherNip98 inside hashed body) is client-infeasible (empirical fixed-point non-convergence); parity source (register-identity) uses header transport. Partial source edits applied and verified (typecheck 0; existing suite 156 passed); test file NOT written pending Engineering Lead/founder contract decision (Options A/B/C above). NO commit. Report written at wp-build04-impl-report.md. INCOMPLETE-AT-STEP-6.
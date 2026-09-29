# REPAIR GROUP R3 — Verbatim Implementation Plan: scripts + docs repairs
## (stub-mock inventory REPLACE-NOW items 5 and 6)

- Plan: `28-plan-n424-mfa-lnbits-removal` | Repair group: **R3** | Date: 2026-09-28
- Authority: pre-production build declaration (founder certification 2026-09-28); stub-mock inventory
  `wp-stub-mock-inventory.md` REPLACE-NOW items 5 (scripts/live-wp04-test.mjs broken demo-era references)
  and 6 (documentation surface: package.json, README.md, .env.example demo claims).
- Founder directive: FINISH WHAT YOU STARTED — complete all remaining repair groups through the loop automatically.
- Type: **plan only — no code edits, no commits, no installs, no script runs, no live contact** (commit evidence: none).

## 1. Objective

Remove the last broken demo-era operator tooling and correct the documentation surface so both read
pre-production fail-closed: retire the two dead demo scripts, reword every demo/mock/ephemeral-key claim
to the fail-closed reality, and leave exactly one real utility (`scripts/hash-pin.ts`) standing — with
per-step acceptance criteria an independent verifier can execute without guessing.

## 2. Evidence used (read-only; `.env` never opened)

- `pre-production-build-declaration.md` (full, 34 lines): item 2 — a stub/mock surfacing as product is a
  defect; payment without a configured rail refuses fail-closed and the CLINK rail (not an LNbits mock)
  is the replacement; dry-run framing superseded.
- `wp-stub-mock-inventory.md` items 5–6 + verdict line (6 REPLACE-NOW items; R3 = items 5 + 6).
- `scripts/live-wp04-test.mjs` full (182 lines): L69 destructures deleted `_demo_mockTagResponse`;
  L74 sends it as `tagResponse`; L161 records `lnbitsMock: "http://127.0.0.1:3333 (isMock deterministic
  when url contains 3333)"`; header L4 requires the "LNBITS mock path (deterministic preimage)";
  T1 (L100–103) asserts the deterministic `sha256(payment_hash)` preimage the fail-closed rail no longer
  serves; L169 writes evidence to a stale cross-repo path.
- `scripts/mock-lnbits.ts` full (69 lines): full mock LNbits server (wallet/payments/status/health on
  127.0.0.1:3333, deterministic `sha256(payment_hash)` preimage, "no real sats moved", "hardware-free demo").
- `scripts/hash-pin.ts` (12 lines): real bcrypt utility — stays (inventory item 19, ALREADY-REAL).
- `package.json`: L4 description says "TypeScript demo"; scripts block (`dev/build/start/test/test:watch/
  type-check`) contains **no entry that runs the mock server or live test** — verified, nothing to remove.
- `README.md`: L1 title "(TypeScript Demo)"; L41 "NIP-46 connect stub"; L48 "mock LNbits when
  `LNBITS_ADMIN_KEY` absent"; L56 "HMAC-SHA256(challenge, ...) for demo without hardware ...
  (`src/lib/nfc/ntag424.ts` placeholder)"; L69 "**Current (demo): local proxy**"; L12 architecture line
  names an "HMAC verifier"; L84 "(recommended for demo)"; L115 "(post-demo, ...)".
- `.env.example`: L9 "If absent, satnamd generates ephemeral key at boot and logs pubkey" + L10 "Set a
  durable key before demo"; L26 "Mock fallback when absent (deterministic preimage, no real sats)";
  L27–30 `LNBITS_URL=http://127.0.0.1:3333` + `MOCK_LNBITS_*` pair wired at the deleted mock.
- Fail-closed authorities confirming the docs are factually wrong: `src/lib/config.ts:89`
  (`requireHexEnvAny` — registrar seckey required at boot) and `src/lib/registrar.ts:34-38`
  (throws FATAL rather than generating any ephemeral identity; "Never generate an ephemeral identity
  per boot").
- Grep sweeps (repo root, excluding `*.bak-*`): `_demo_mockTagResponse` occurs only in
  `scripts/live-wp04-test.mjs:69,74` (product side rejects it: `src/index.ts:80-81` returns 400
  `demo_tagResponse_rejected`); no test file imports or references `live-wp04-test` or `mock-lnbits`;
  `scripts/` is referenced only by `hash-pin.ts` itself, its doc line in `.env.example:18`, and
  `config.ts:41` (both legitimate, stay); `ephemeral` in `.env.example` is only the false L9 claim
  (README:117 "ephemeral session key" is legitimate NIP-46 wording and stays).
- `scripts/` listing: exactly three files (`hash-pin.ts`, `live-wp04-test.mjs`, `mock-lnbits.ts`).

## 3. Decisions (per item, with reasoning)

### D1 — `scripts/live-wp04-test.mjs` → RETIRE (delete-from-repo). Not repaired.
1. It is broken beyond a touch-up: L69 reads a response field that was deleted (yields `undefined`),
   so the activate probe (L72–80) can never exercise the real path — and the current product correctly
   rejects that field with 400 `demo_tagResponse_rejected` (`src/index.ts:80-81`).
2. Its core payment assertion (T1 deterministic preimage, L100–103, plus header L4 and evidence L161)
   expects the mock LNbits path the fail-closed rail no longer serves (pay without a configured rail
   refuses 503). Repairing it to "expect 503" would keep a live-designated script asserting a refusal —
   that duplicates what the vitest gate suite already proves without live contact.
3. F-SEC-13 (its `live-` designation): a file named `live-*` is a live-contact tool. Under the
   pre-production declaration a live-designated script that encodes a dead mock path is a trap for the
   next operator — REPAIR keeps the trap with new paint; RETIRE removes it. Any future live probe is a
   new, separately authorized artifact, never an edit of this file.
4. Additional rot: stale `test-token-...-wp01-demo` default (L11), stale cross-repo evidence path (L169).
   Deletion disposition: **delete-from-repo** (see §7).

### D2 — `scripts/mock-lnbits.ts` → RETIRE (delete-from-repo). QUARANTINE rejected.
1. The R1/R2 precedent deleted mocks from `src` (paymentBroker mock dead code; TEST_PRIVKEY/test-BOLT11
   relocation). Keeping the matching mock *server* alive — even behind a TEST-ONLY header — preserves
   the exact dead path the fail-closed rail removed and invites re-wiring (`.env.example:27` still
   defaults `LNBITS_URL` at the mock's port).
2. The declaration is explicit: "the CLINK rail is the replacement being built — not an LNbits mock."
   A quarantined mock server contradicts that sentence while serving no consumer: grep confirms zero
   test imports, zero package.json entries, zero docs references outside its own header and the R3
   rewords below. Test BOLT11 needs are already covered by in-test fixtures (inventory item 20).
3. QUARANTINE's only argument (hardware-free manual pay probing) is void: manual pay probing against a
   deterministic-preimage server cannot prove anything about the fail-closed product, which refuses 503
   without a configured rail by design.
4. Deletion disposition: **delete-from-repo** (see §7).

### D3 — `scripts/hash-pin.ts` → KEEP, unmodified.
Real bcrypt utility (inventory item 19, ALREADY-REAL); referenced by `.env.example:18` and
`config.ts:41`. No change. Any edit to it in the R3 diff is scope growth — reject.

### D4 — Documentation surface → REWORD in place to the pre-production fail-closed reality.
Exact replacement strings (old → new, verbatim):

1. `package.json:4` description:
   OLD: `"Satnamd — headless sovereign control plane (TypeScript demo). Turns NFC 424 tap + PIN into 20-min agent capability."`
   NEW: `"Satnamd — headless sovereign control plane (pre-production). Turns NFC 424 tap + PIN into 20-min agent capability."`
   (Description line ONLY — no dependency, script, version, or engine changes.)
2. `README.md:1` title:
   OLD: `# satnamd — Headless Sovereign Control Plane (TypeScript Demo)`
   NEW: `# satnamd — Headless Sovereign Control Plane (Pre-Production)`
3. `README.md:12` architecture line:
   OLD: `├─ NFC challenge service (fresh 32B challenge, 60s expiry, single-use, HMAC verifier)`
   NEW: `├─ NFC challenge service (fresh 32B challenge, 60s expiry, single-use, AES-CMAC SUN verifier)`
4. `README.md:41` — **KEEP the word "stub" unchanged.** This line documents inventory item 7
   (`/agent/bunker/connect` NIP-46 connect stub), disposition SEAM-WITH-GUARDS: the visible stub label
   IS the guard until native NIP-46 in the Hermes client lands (EXTERNAL-DEFERRED). Rewording it here
   would remove a load-bearing guard — explicitly out of R3 scope.
5. `README.md:48` pay row tail:
   OLD: `mock LNbits when \`LNBITS_ADMIN_KEY\` absent`
   NEW: `refuses 503 \`rail_not_configured\` when no payment rail is configured (fail-closed; CLINK rail pending)`
6. `README.md:56` NFC simulation note:
   OLD: `- NTAG 424 dynamic crypto is simulated with HMAC-SHA256(challenge, SATNAMD_NFC_VERIFIER_KEY) for demo without hardware. Production will use AES-CMAC SUN verification (\`src/lib/nfc/ntag424.ts\` placeholder).`
   NEW: `- NTAG 424 authentication uses real AES-CMAC SUN verification (\`src/lib/nfcIssuer.ts\`); activation refuses fail-closed without provisioned issuer state. No HMAC simulation path exists in the product surface.`
   (Verbiage assumes the R1 verifier replacement has landed — sequence R3 docs verification AFTER R1;
   if R1 has not landed when R3 implements, the implementer stops and returns to Engineering-Lead
   rather than shipping docs ahead of code.)
7. `README.md:69` proxy label:
   OLD: `**Current (demo): local proxy \`satnam-hermes-signer\`**`
   NEW: `**Current (pre-production): local proxy \`satnam-hermes-signer\`**`
8. `README.md:84` setup label:
   OLD: `**Setup — proxy (recommended for demo)**`
   NEW: `**Setup — proxy (recommended pre-production path)**`
9. `README.md:115` future label:
   OLD: `**Future — native NIP-46 (post-demo, when Hermes supports it)**`
   NEW: `**Future — native NIP-46 (when Hermes supports it)**`
10. `.env.example:9-10` ephemeral-key claim (factually contradicts `config.ts:89` + `registrar.ts:34-38`):
    OLD:
    `# Registrar identity — hex seckey (32 bytes). If absent, satnamd generates ephemeral key at boot and logs pubkey.`
    `# Set a durable key before demo:  openssl rand -hex 32`
    NEW:
    `# Registrar identity — hex seckey (32 bytes). REQUIRED: daemon refuses boot (FATAL, fail-closed) without it; no ephemeral identity is generated (see src/lib/config.ts, src/lib/registrar.ts).`
    `# Set a durable key before boot:  openssl rand -hex 32`
11. `.env.example:26-30` mock-fallback block:
    OLD:
    `# Real LNbits (Lunanode or local): set both URL and admin key. Mock fallback when absent (deterministic preimage, no real sats).`
    `LNBITS_URL=http://127.0.0.1:3333`
    `LNBITS_ADMIN_KEY=`
    `MOCK_LNBITS_PORT=3333`
    `MOCK_LNBITS_BALANCE_SATS=100000`
    NEW:
    `# Payment rail: unset = pay refuses 503 rail_not_configured (fail-closed; no mock rail, no synthetic preimage). CLINK rail pending.`
    `# LNBITS_URL=`
    `# LNBITS_ADMIN_KEY=`
    (Comment out the URL default so nothing points at the deleted mock's port; drop both `MOCK_LNBITS_*`
    lines with the deleted server. Deletion disposition for docs: **reword-in-place**, §7.)

### D5 — `package.json` script entries → NO-OP with a guard.
Verified: no script entry runs the mock server or live test (scripts block is
`dev/build/start/test/test:watch/type-check` only). Therefore nothing to remove — and the R3 diff
**must not add** any such entry. If a future operator wants a manual probe, that is a new founder-gated
proposal, not part of R3.

## 4. Strict file allow-list (with justification per path)

1. `scripts/live-wp04-test.mjs` — DELETE (D1; broken live-designated probe encoding a dead mock path).
2. `scripts/mock-lnbits.ts` — DELETE (D2; mock server contradicting the CLINK-replacement decision).
3. `README.md` — REWORD lines 1/12/48/56/69/84/115 ONLY (D4; demo-claim repair; L41 stub guard untouched).
4. `.env.example` — REWORD lines 9-10 and 26-30 ONLY (D4; ephemeral-key + mock-fallback contradictions).
5. `package.json` — REWORD line 4 description ONLY (D4; "TypeScript demo" → "pre-production").
6. `scripts/hash-pin.ts` — READ-ONLY reference (D3; stays; proves the one real utility survives).

Anything else touched in the R3 diff — `src/`, `tests/`, `bin/`, dependencies, lockfile, versions,
engines, new files, `.env`, live services — is scope growth: stop and return to Engineering-Lead.
No dependency changes. No version bumps (nothing about R3 changes compatibility or APIs).

## 5. Work breakdown (owner per task) and sequencing

- Task R3-1 (Implementation Agent): delete the two scripts (§7 disposition + preserve artifact required
  BEFORE deletion). Acceptance §6-A.
- Task R3-2 (Implementation Agent): apply the D4 rewords verbatim (same diff, after deletions).
  Acceptance §6-B. Depends on R3-1 (so grep-zero checks run once against the final tree).
- Task R3-3 (Implementation Agent): run the full verification battery (§6-C) and record raw outputs.
- Task R3-4 (Test & QA Agent): independent QA verification report against §6 (re-run battery, confirm
  `hash-pin.ts` intact, confirm no test references the deleted scripts).
- Task R3-5 (Security Agent): plan-review + re-review per the security-review triggers (§8); release
  recommendation with any findings at Low or above named.
- Order constraint: R3 docs-verification language (README:56 NEW) is valid only post-R1 (real SUN
  verifier landed). If R1 is not landed, R3-2 waits — implementer does not ship docs ahead of code.
  Parallelism: R3-1 and R3-2 are same-diff sequential (delete first, then reword, then verify); no two
  agents edit the same files concurrently.

## 6. Acceptance criteria (each verifiable, falsifiable, bounded to R3)

### 6-A — deletions (post-R3-1, pre/post R3-2 stable)
- [ ] A1: `scripts/live-wp04-test.mjs` does not exist on disk.
- [ ] A2: `scripts/mock-lnbits.ts` does not exist on disk.
- [ ] A3: `scripts/hash-pin.ts` exists unmodified (12 lines, bcrypt utility intact).
- [ ] A4: `scripts/` contains exactly one file (`hash-pin.ts`).
- [ ] A5 (exact command): `rg -n "_demo_mockTagResponse" --glob "!*.bak-*" C:\Users\ov1kn\satnamd` → zero
      matches (the only non-backup occurrences were the deleted L69/L74).
- [ ] A6 (exact command): `rg -n "mock-lnbits|live-wp04-test|MOCK_LNBITS|lnbitsMock|isMock deterministic" --glob "!*.bak-*" C:\Users\ov1kn\satnamd` → zero matches outside this plan file and the
      session log (no source, test, config, or doc still points at the deleted scripts).

### 6-B — rewords (post-R3-2)
- [ ] B1: `package.json:4` reads `(pre-production)`; the words `demo`/`Demo` occur nowhere in
      `package.json`.
- [ ] B2: `README.md` contains none of: `TypeScript Demo`, `TypeScript demo`, `(demo):`, `(recommended
      for demo)`, `(post-demo`, `for demo without hardware`, `ntag424.ts`, `mock LNbits when` —
      verified by exact command: `rg -n "TypeScript [Dd]emo|\(demo\)|\(recommended for demo\)|post-demo|for demo without hardware|ntag424\.ts|mock LNbits when" README.md` (run in
      `C:\Users\ov1kn\satnamd`) → zero matches. (`NIP-46 connect stub` at L41 MUST still match —
      guard preserved; `ephemeral session key` at L117 MUST still match — legitimate NIP-46 wording.)
- [ ] B3 (exact command): `rg -n -i "ephemeral|generates ephemeral|Mock fallback when absent|deterministic preimage, no real sats" C:\Users\ov1kn\satnamd\.env.example` → zero matches.
- [ ] B4: `.env.example` contains the fail-closed registrar sentence (FATAL/no-ephemeral with the
      `config.ts`/`registrar.ts` pointer) and the 503 `rail_not_configured` sentence; no uncommented
      `LNBITS_URL` or `MOCK_LNBITS_*` line remains.
- [ ] B5: `package.json` scripts block still has no entry referencing `mock` or `live-wp04` —
      exact command: `rg -n "mock|live-wp04" C:\Users\ov1kn\satnamd\package.json` → zero matches —
      and no dependency/version/engine line differs from baseline (exact command:
      `git -C C:\Users\ov1kn\satnamd diff -- package.json` shows ONLY the line-4 description hunk).

### 6-C — full verification battery (R3-3, re-run by QA in R3-4; exact commands, run in `C:\Users\ov1kn\satnamd`)
1. `npx tsc --noEmit` → exit 0, zero errors (proves no source still imports a deleted symbol; the
   deleted files were never imported, so this must stay clean).
2. `npm test` (vitest run) → full suite green, zero failures (proves no test depended on the deleted
   scripts — expected: none did).
3. `rg -n "_demo_mockTagResponse" --glob "!*.bak-*" .` → zero matches.
4. `rg -n "mock-lnbits|live-wp04-test|MOCK_LNBITS" --glob "!*.bak-*" .` → zero matches.
5. `rg -n -i "ephemeral" .env.example` → zero matches.
6. `git -C C:\Users\ov1kn\satnamd status --short` → shows ONLY the intended changes: `D scripts/live-wp04-test.mjs`, `D scripts/mock-lnbits.ts`, `M README.md`, `M .env.example`, `M package.json`
   (plus no other modified/untracked files; `.bak-*` files untouched and uncommitted).
7. `git -C C:\Users\ov1kn\satnamd diff --stat` → exactly 5 paths (2 deletes + 3 modifies), no new files.

## 7. Deletion disposition (per item, stated explicitly)

- `scripts/live-wp04-test.mjs`: **delete-from-repo** (RETIRE, D1). Rationale §3-D1. Not
  exclude-from-build (it was never built), not gate-behind-auth, not hide-from-navigation — the file
  must cease to exist in the tree so no operator can execute a live-designated mock probe.
- `scripts/mock-lnbits.ts`: **delete-from-repo** (RETIRE, D2). Rationale §3-D2. Same exclusion of
  softer dispositions: a labeled-but-present mock server is the defect, not the fix.
- `README.md` / `.env.example` / `package.json`: **reword-in-place** (D4). No deletions; history
  preserved via git.
- Ambiguity rule applied: "repair or archive" (inventory item 5) resolved here as delete-from-repo with
  written reasoning — never by literal reading alone.

## 8. Preserve-before-delete + rollback

- Preserve artifact (REQUIRED BEFORE any deletion): baseline commit **`80e3c47`** (founder-named R3
  baseline) PLUS the earlier boundary SHAs on record for this program — inventory HEAD
  `1eef762b601fd42b759d9f9088b0e9e09a0baf58` (WP-BUILD-05, clean tree at sweep time) and any
  R1/R2 boundary commits landed before R3 implements. Implementer step zero: `git -C
  C:\Users\ov1kn\satnamd log --oneline -5` and `git status --short` (clean tree confirmed), verify
  `80e3c47` resolves (`git cat-file -t 80e3c47` → `commit`); if it does not resolve, STOP and return
  to Engineering-Lead — do not delete against an unverified baseline. [REQUIRES VERIFICATION at
  implementation time: this plan was written read-only and did not mutate or inspect satnamd git state.]
- Rollback (if any §6 check fails or a gate rejects): `git -C C:\Users\ov1kn\satnamd checkout -- README.md .env.example package.json` for rewords; `git -C C:\Users\ov1kn\satnamd checkout 80e3c47 -- scripts/live-wp04-test.mjs scripts/mock-lnbits.ts` (or the verified baseline SHA) for
  deletions; re-run §6-C; boundary: rollback restores the exact pre-R3 tree — no partial rewords left
  behind (B5 diff check is the proof).

## 9. Security-review triggers + loop-vs-escalate

- Triggers: deletion of a network-service mock (attack-surface reduction — confirm no live wiring
  remains at `:3333`); docs changes on auth/payment/fail-closed semantics (confirm every new sentence
  matches code: `config.ts:89`, `registrar.ts:34-38`, 503 `rail_not_configured`); F-SEC-13 live
  designation removal (confirm no new live-contact tooling is introduced).
- Loop-vs-escalate: R3 rides the **standard loop** (Security plan review → Implementation → QA →
  Security re-review, boundary commits at passed gates). **Escalate to founder** (return to `Awaiting
  Founder Decision`, stop work) on: any architecture change, scope growth beyond §4, any new
  dependency/skill/plugin/MCP/integration, any residual High (or any Critical) finding, any discovery
  that something outside §4 still wires to the mock port or the deleted field, or R1 not landed
  (README:56 sequencing conflict). No architecture change is anticipated — this is deletion + reword.

## 10. Out of scope (explicitly NOT in R3)

1. CLINK rail design/build (the replacement rail — separate work).
2. Live enroll / AUTH-LIVE-ENROLL / opening any 501 gate.
3. Deployment, release, migration, or production configuration (no Founder Deployment Authorization
   exists for R3; none is sought).
4. F-SEC-04 (untouched; not triggered by this plan).
5. **Never RUN `scripts/live-wp04-test.mjs`** — not for a "before" snapshot, not for a depot scan, not
   for verification. It is a live-designated script that contacts `127.0.0.1:7778`/`7777` and asserts
   mock-rail semantics; executing it risks touching live services. The depot scan of it is the
   read-only evidence already captured in §2. Verification is static (§6-C), never execution.
6. Inventory items 1–4, 7–20 (R1/R2/R4+ territory), stale-comment cleanups in `capability.ts`/`mandate.ts`,
   and any README lines beyond §D4.

## 11. Observability / health-check / deployment needs

- None. R3 changes no runtime behavior, adds no endpoints, mounts no rail, and needs no health checks.
  Deployment requirement: **none** — local Work Package boundary commit(s) at passed gates per the
  standing Work-Package Commit Rule; no push, no deploy, no migration. Authorization need: Security
  reviews + gate passage only; no Founder Deployment Authorization.

## 12. Assumptions, conflicts, [REQUIRES VERIFICATION]

- A1: `80e3c47` resolves in the satnamd repo at implementation time. [REQUIRES VERIFICATION — step zero
  of R3-1, §8.]
- A2: no hidden consumer of the deleted scripts exists outside grep reach (e.g., external runbooks).
  Mitigation: A6/B5 greps + `git status` clean-except-intended check; residual risk accepted as Low.
- A3: README:56 NEW wording is true post-R1. Sequencing guard in §5 handles the conflict if R1 lags.
- Conflict noted, not silently reconciled: README:41 "connect stub" is listed inside inventory item 6's
  doc surface but governed by item 7's SEAM-WITH-GUARDS disposition — R3 KEEPS it (§D4.4). Any gate that
  demands its removal is redirected to the item-7/NIP-46 track, not absorbed into R3.
- Claims requiring verification at implementation: baseline SHA resolution (§8); post-edit §6-C raw
  outputs (tsc/vitest/rg/git) recorded by the implementer and re-run by QA.

## 13. Recommended next action

Route this plan for **Security plan review** (R3 triggers, §9), then Implementation (R3-1 → R3-2 → R3-3),
then QA (R3-4), then Security re-review (R3-5). Work state: `Ready for Implementation` ONLY after the
required Security plan-review gate passes; any §9 escalation condition returns it to `Awaiting Founder
Decision` with the reason stated.

## 14. Findability footer (file-existence + one grep round-trip)

- This plan: `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-repair-r3-plan.md` (exists after this session writes it).
- Authorities: `...same folder...\pre-production-build-declaration.md` (exists — read full, §2);
  `...same folder...\wp-stub-mock-inventory.md` (exists — items 5–6 read full, §2).
- Subjects: `C:\Users\ov1kn\satnamd\scripts\live-wp04-test.mjs` (exists pre-R3, 182 lines — read full);
  `C:\Users\ov1kn\satnamd\scripts\mock-lnbits.ts` (exists pre-R3, 69 lines — read full);
  `C:\Users\ov1kn\satnamd\scripts\hash-pin.ts` (exists — stays); `C:\Users\ov1kn\satnamd\package.json`
  (L4 + scripts block read); `C:\Users\ov1kn\satnamd\README.md` (L1/12/41/48/56/69/84/115 read);
  `C:\Users\ov1kn\satnamd\.env.example` (L9-10/26-30 read; `.env` never opened).
- One grep round-trip proving the R3 problem statement (run in `C:\Users\ov1kn\satnamd`, pre-R3):
  `rg -n "_demo_mockTagResponse|Mock fallback when absent|generates ephemeral key at boot|TypeScript demo|mock LNbits when" --glob "!*.bak-*" scripts/ package.json README.md .env.example`
  → expected pre-R3 hits: `scripts/live-wp04-test.mjs:69,74`, `.env.example:9,26`, `package.json:4`,
  `README.md:1,48,56`; post-R3 the same command (minus the deleted `scripts/` hits, which become
  path errors) must return zero matches on all surviving files — the executable proof of R3.

## 15. Plan quality gate (Engineering-Lead self-check)

- [x] Objective restated, bounded to inventory items 5–6; R3 of six REPLACE-NOW items.
- [x] Scope included/excluded explicit (§4 allow-list; §10 out-of-scope; never execute the live probe).
- [x] Every acceptance criterion verifiable/falsifiable with exact commands (§6).
- [x] Security triggers evaluated; Security review routed (§9).
- [x] Owner agent per task; dependencies/sequencing explicit (§5, incl. R1→R3 docs ordering).
- [x] Migration/rollback (§8), observability/deployment (§11) stated; no deploy authority sought.
- [x] Assumptions/conflicts flagged; [REQUIRES VERIFICATION] items listed (§12).
- [x] Deletion disposition per item + preserve-before-delete named (§7–§8); no working hypothesis
      presented as fact.
- [x] No secrets, PII, or production data in this plan. No code edited, no commit created (plan only).

---
*End of R3 verbatim repair plan — plan only, no implementation. Next: Security plan review.*

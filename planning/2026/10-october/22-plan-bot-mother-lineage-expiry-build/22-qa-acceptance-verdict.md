---
type: review
date: 2026-10-21
project: satnam-v0.2
status: complete
gate: G5 — independent QA acceptance verification
role: test-qa-agent
plan_id: 22-plan-bot-mother-lineage-expiry-build
verdict: PASS-WITH-CONDITIONS
range: fb72356..79d1073
commits: [e3329db WP-A, 80e0910 WP-B, c469a89 WP-E, 43a8612 WP-C, dd8f4a4 WP-D, 7d744f9 WP-D test, 79d1073 WP-F]
tags: [bot-mother, spawn-log, lineage, expiry, delegated-authority, credential-envelope, bot-authorize, pin-gate, card-authorization, migration-015, qa, g5, satnam-v0.2]
---

# QA acceptance verdict — G5

**Verdict: PASS-WITH-CONDITIONS.** Nine of the twelve work-order §6 criteria are satisfied with executed evidence I produced myself; two (criterion 8, the tombstone write, and criterion 9, concurrent births) have **no executed test at all** and rest on code reading plus SQL facts that no engine has seen; one (criterion 4) is executed for the sign half and unexecuted for the bind half. `npm run lint`, `npm test -- --run` and `npm run build` are green in my own runs, the eleven independence checks confirm, and I found one genuine, previously-unrecorded defect (a replacement-reason race) plus four coverage/record gaps. None is an authority bypass; the change-group's security posture is unchanged from G4.

**Path note.** The work order §5 names the G5 QA output `05-qa-verdict.md`. This task ordered `22-qa-acceptance-verdict.md` in the same folder. The task instruction governs the path; this is the only G5 QA document, and it should be read as the `05-qa-verdict.md` of §5.

---

## 1. Artefact identity and method

**Assessed artefact.** `C:\Users\ov1kn\Documents\satnam-v0.2`, branch `master`, HEAD `79d1073449e8d95a85e67728fb32104de22c277f`. Range `fb72356..HEAD`, seven commits (`e3329db`, `80e0910`, `c469a89`, `43a8612`, `dd8f4a4`, `7d744f9`, `79d1073`), 29 files, +14,583 / −318. The working tree carries **no uncommitted code**: `git status --porcelain` shows only planning artefacts (untracked planning files and one pre-existing modified planning file). `dist/` is gitignored (`.gitignore:5`), so my build wrote no tracked change.

**Read in full before acting:** `00-work-order.md` (§6 = the criteria), `11-founder-decision-tap-tiers-and-scope-clarification.md`, `16-amendment-d2-deferrability-and-withdrawal.md`, `18-amendment-r-wpb-1-row-version.md`, `19-security-implementation-verdict.md` (all 319 lines), `09-design-final-engineering-lead.md` (all 1,471 lines, §12 test plan and acceptance mapping included). Read additionally, because the close-out conditions are dispositioned in them: `20-birth-sequence-order-wpf.md`, `21-wp-f-change-group-record.md`, and the WP-F closure blocks in `17-implementation-corrections-wp-c.md`. Read at source: `src/lib/nip46/bunker.ts` (749), `src/lib/authority/credential.ts` (990), `src/lib/bots/spawn-log.ts` (617), `src/lib/nfc/card-authorization.ts` (509), `src/lib/nfc/card-counter.ts`, `database/migrations/015_bot_lineage_and_expiry.sql` (714, in full), `netlify/functions/register-identity.ts` (3,101 — the write-path, sweep, append, credential, `bot_bind`, `bot_delegate` and `bot_authorize` regions in full), `tsconfig.json`, `package.json`, `scripts/check-invariants.mjs` (S8/S9 region), the nineteen-code union in `presence.ts` (both spellings), and the relevant test bodies: `tests/lib/nip46-bunker-authority.test.ts`, `tests/lib/nfc-card-authorization.test.ts`, `tests/functions/register-identity-bot-actions-lineage.test.ts`, the `bot_bind`/`bot_delegate` regions of `tests/functions/register-identity-bot-actions.test.ts`, and the header of `tests/database/migration-015.test.ts`.

**Read-only discipline.** No code change, no commit, no push, no branch switch, no database, relay, `.env` or credential contact. The only writes are the checkpoint, this file, and the two run logs named below in the temporary directory. `npm run build` is the one command with a filesystem side effect; it wrote the gitignored `dist/`.

---

## 2. My own runs, with real tails and exit codes

All three commands were run by me at `79d1073`, output captured to `C:\Users\ov1kn\AppData\Local\Temp\opencode\qa-g5-*.log`.

**`npm run lint` (`tsc --noEmit`) — exit code 0.**

```
> satnam-v2@0.2.0-alpha.1 lint
> tsc --noEmit
```

No diagnostics. This is the repository's whole compile gate: `package.json` has **no `typecheck` script** (work-order §6 criterion 12 names `npm run typecheck`, which does not exist; the design's §12.1 row 12 flags this rather than substituting silently). `lint` is the equivalent.

**`npm test -- --run` — exit code 0.**

```
 Test Files  78 passed | 1 skipped (79)
      Tests  2087 passed | 3 skipped (2090)
   Duration  103.28s (transform 11.31s, setup 15.84s, collect 32.09s, tests 218.67s, environment 90.92s, prepare 12.93s)
```

I produced this number myself; it is **eleven tests more** than G4's 2,076, which is WP-F's added tests. Plain `npm test` is vitest in watch mode, as the brief warns, so `-- --run` was used.

**Focused battery — `npx vitest run` over the six change-group test files — exit code 0.**

```
 Test Files  6 passed (6)
      Tests  243 passed (243)
   Duration  2.12s
```

(bunker-authority, nfc-card-authorization, authority/credential, bots/spawn-log, database/migration-015, functions/register-identity-bot-actions-lineage.)

**`npm run build` (`tsc && vite build`) — exit code 0.**

```
dist/assets/AgentsPage-pdKdgxb0.js   148.85 kB │ gzip: 34.96 kB
dist/assets/react-vendor-jAJ_FBiu.js 161.10 kB │ gzip: 53.59 kB
✓ built in 10.95s
```

**`node scripts/check-invariants.mjs` — exit code 0, and NOT evidence.** I ran it once, to measure rather than cite. It printed `All 12 invariants passed` while emitting **eight shell-execution failures** — `'grep' is not recognized as an internal or external command` (repeated) and `File not found - "*.mjs"` — because `execSync` routes through `cmd.exe`. The checks that route through `grepFiles` (S1, S2, S4, S5, S6, S10, S11) received empty stdout from a command that never ran and treated it as "no matches = pass"; S9's `countFiles` emitted a partial failure. **This exit code is a false green on this host and I do not cite it.** The dependency and function counts below are my own independent counts, not its output.

---

## 3. The twelve §6 acceptance criteria, one at a time

**1. An expired `delegated_authority` row cannot sign, with a typed reason — PASS.** Executed: `nip46-bunker-authority.test.ts` scenario "3i delegation death date has passed" produces `expired-delegation`; it is one of the nineteen scenarios I ran (243-test focused battery, green). Source: `bunker.ts:512-527` compares `credential.deleg_expires_at` to the local clock and refuses `expired-delegation`, with `authority-credential-expired` for the window at `:528-533`. **Scope, as the design states it:** the device enforces the credential's copy of the row's expiry, not the live row (`09` §12.1 row 1), and the credential is clamped so `not_after <= deleg_expires_at` — so an expired row stops *new* signing at the next refresh and stops an old credential by the window. "Exact with respect to a local clock this design does not defend."

**2. A revoked `delegated_authority` row cannot sign — PASS.** Executed: scenario "3h delegation revoked" → `delegation-not-active` (`bunker.ts:551-557`). **As of issuance, bounded by W** (`09` §12.1 row 2): a credential minted before the revocation keeps working until `not_after`, because it records `deleg_status: 'active'`. That limit is the design's own restatement, not a silent shortfall.

**3. An absent `delegated_authority` row cannot sign — PASS.** Executed: scenario "3g binding-half credential (no delegation)" → `delegation-absent` (`bunker.ts:543-549`). A binding-half credential is an authority statement that cannot sign. Exact.

**4. A binding past `expires_at` cannot bind or sign — PASS (sign) / UNVERIFIABLE (bind).** *Sign:* executed — scenario "3f binding death date has passed" → `expired-binding` (`bunker.ts:504-510`), which also applies SEC-008 to the binding date. *Bind:* the code refuses it — `bot_bind` validates every present `expires_at` through `validateDelegationExpiry` (`register-identity.ts:1848-1854`), which returns `expires_at must be in the future` for `parsedMs <= nowMs` (`:347`), a 400 before any write — **but no test in the tree exercises a past `expires_at` on `bot_bind`**. The only past-expiry test is for `bot_delegate` (`register-identity-bot-actions.test.ts:857-866`). The design's §12.1 row 4 promised "past date refused both ways"; one way is executed. Code reading is not executed evidence, so the bind half is UNVERIFIABLE.

**5. A binding whose status is not `active` cannot sign — PASS.** Executed: scenario "3e binding suspended" → `binding-not-active` (`bunker.ts:536-541`). **As of issuance, bounded by W** (`09` §12.1 row 5), the same window limit as criterion 2.

**6. An unparseable `expires_at` is treated as expired, matching SEC-008 — PASS, with one named code-level deviation.** The fail-closed property holds everywhere and is executed for the pairing: `tests/lib/nip46-bunker.test.ts` (unmodified in the range, green) pins that an unparseable pairing `expiresAt` refuses `expired-pairing` and that an *absent* one still means never (`bunker.ts:196-204`, `:237-245`). On the credential path: an unparseable `binding_expires_at` or `deleg_expires_at` refuses `expired-binding` / `expired-delegation` (`bunker.ts:505`, `:521`), and an unparseable `not_after` refuses — but as **`authority-credential-malformed`, not `authority-credential-expired`**, because the strict parser (3b) runs before 3d and `not_after` is a required member with an ISO grammar. The test says so in its own title ("the strict parser is the enforcement point") and the design's §12.1 row 6 predicted "the expiry code" for `''` and `'not-a-date'`. Both codes are refusals, nothing unparseable is ever treated as valid, and 3d keeps the expired branch as unreachable defence in depth. **Deviation recorded as finding QA-G5-2; it does not change the verdict.**

**7. A `birth` writes exactly one `spawn_events` row carrying a `spec_hash` and a `prev_hash` matching the prior row in its group — PASS.** Executed: `register-identity-bot-actions.test.ts:761-766` asserts the appended row's `event_type`, `row_version: 1`, `prev_hash === GENESIS_PREV_HASH`, a 64-hex `row_hash` **and a 64-hex `spec_hash`**; the lineage file's "a second birth in the group chains to the first" asserts the second birth's `parent_row_hash` **equals the first birth's `spawn_row_hash`**, same genesis, `spawn_seq` 2; "a matching retry completes an inert draft" asserts `spawn_events` has **length 1** after a completion. Source: `appendSpawnEvent` (`register-identity.ts:787-868`) reads the head, hashes with it, inserts once; `spec_hash` is computed from the ten-key spec by the real canonicaliser. The "exactly one per binding" half is the database's `se_birth_once` — a SQL fact, see §6.

**8. A tombstone is written when a binding is expired or revoked, and at most once per binding per lifecycle termination — UNVERIFIABLE.** The code exists and reads correctly: `sweepTombstones` (`register-identity.ts:915-979`) skips un-born bindings, skips already-dead ones, skips `suspended` (K3), writes `expired` for `expires_at <= now()` and `revoked` for `status = 'revoked'`, through the same append protocol. **But no test executes it and no test asserts a tombstone write anywhere in the tree.** Every `bot_delegate` test in the lineage file is a refusal, and the sweep sits *after* all refusals (`:2262-2266`), so the only test that reaches it is the success test in the pre-existing file (`register-identity-bot-actions.test.ts:809`), whose fixture has no dead binding to tombstone. The at-most-once guarantee is `se_tombstone_once` (a SQL fact). Grep evidence: `sweepTombstones` appears in no test file; `tombstone` appears in tests only in the migration text assertions, the canonicaliser's row-shape rules, and `exportBirthProof`'s refusal. This is an acceptance criterion the work order required QA to test independently, and the committed suite gives it no executed evidence.

**9. Two concurrent births in one group cannot both claim the same `prev_hash`; the loser fails deterministically rather than corrupting the chain — UNVERIFIABLE.** The construction is right on reading: `se_chain_unique` is declared `UNIQUE (group_id, prev_hash)` (`015:370-371`), `appendSpawnEvent` retries **only** on an exact `23505` naming `se_chain_unique` (`:852`) and otherwise refuses conservatively (RV-1: the PostgREST shape is unverified), and exhaustion returns a typed `409 spawn-chain-contended` having written nothing (`:863-867`). **No test exercises any of it.** The Supabase doubles do not emulate unique indexes, `spawn-chain-contended` appears in no test, and the harness's own `spawnInsert` injection option (`register-identity-bot-actions.test.ts:131`, wired at `:273`/`:432`) is **never used by any test** — a capability built for exactly this and left unexercised. Both halves of the criterion (the arbiter and the deterministic loser) are therefore code reading plus an unexecuted SQL constraint.

**10. The existing pairing-expiry behaviour in the bunker is unchanged and its tests still pass — PASS.** `tests/lib/nip46-bunker.test.ts` is **byte-identical across `fb72356..HEAD`** (`git diff` returns nothing), so the pinned expectations — absent `expiresAt` means never, an expired pairing refuses before any prompt, the empty-kind-array behaviour — are the same tests, and they pass in my run. The two preserved checks are re-evaluated idempotently by a shared helper (`bunker.ts:169` then `:181-204`), disclosed in WP-C and in the code comment. The one permitted behaviour change on that path (the per-kind test now checks every element, K7 item 4) is a kind-scope change, not a pairing-expiry change, and is tested.

**11. No new production dependency and no new Netlify function — PASS.** My own counts, both ends of the range: production `dependencies` = **21** at HEAD and **21** at `fb72356`; `package.json` and `package-lock.json` are **unchanged** in the range (`git diff --name-status` returns nothing). Top-level `netlify/functions` **`.ts` files** = **8** at both ends (check-username, issuer-registry, nip05-resolver, nwc-proxy, register-identity, simpleproof-anchor, unified-comms, well-known-agent); the tracked file set is identical, and `bot_authorize` is an action inside `register-identity.ts` (the allowlist gains one string), which is S9's sanctioned extension. Note for the record: five `*.bak-*` files exist **on disk** under `netlify/functions` (two dated 2026-10-21); they are matched by `.gitignore:24` (`*.bak-*`) and are **not tracked and not committed**, so they neither count as functions nor violate the commit rule — but a bare `Get-ChildItem` count returns 14 and a reader must know the rule.

**12. `npm run typecheck`, `npm test` and `npm run build` pass, with output captured — PASS.** There is no `typecheck` script; I ran `npm run lint` (`tsc --noEmit`), `npm test -- --run` and `npm run build`, all exit 0, tails in §2. The substitution is the design's own flagged one, not a silent one.

---

## 4. The C-6-specific criteria

**The nineteen typed reasons each have their own trigger and no two collide — PASS.** Executed, not asserted: `nip46-bunker-authority.test.ts` defines nineteen scenarios — one per published reason — and the test "produces nineteen DISTINCT codes — no two triggers collide" runs all nineteen, collects the thrown codes, asserts the set has size 19 and equals the published list sorted (`:546-563`). I read all nineteen scenario bodies: 3a absent credential, 3b outside the closed set, 3c other subject, 3d window passed, 3l self rung, 3e suspended, 3f binding death date, 3g no delegation, 3h revoked, 3i delegation death date, 3j non-signing method, 3k kind not delegated, 3m undeclared scope, 3p no card, 3q bad token shape, 3r bad CMAC, 3r counter does not advance, 3r no live ceremony, 3r token for a different event. The union carries all nineteen at **both** spellings (`presence.ts:111-140` field and constructor), and the class stays `Nip46PresenceError`. Two nuances I record rather than smooth over: `authority-credential-malformed` is *produced* from several distinct malformed conditions (that is the design's single code for one class, not a collision), and `authority-credential-expired` is reachable from both 3d and 3l — the design intends one code per condition class. The test proves **one distinct code per trigger**, which is the criterion.

**The card arm fires only for Tier 2 acts and never for Tier 1 event signing — PASS, with the design's own precision.** The positive half is structural and executed: `authorizeRequest` is five-arity (`authorizeRequest.length === 5` asserted) and has **no card parameter and no verifier**, so no Tier 1 event signing routed through it can involve a card; the test "lets routine Tier 1 event signing authorise with NO card arm anywhere" runs a kind:1 note through it successfully and then shows the same request refused `card-authorization-absent` through the delegated predicate. The negative half is by absence: the card arm lives only inside `authorizeDelegatedRequest`, and **that function has no production caller** — I confirmed it myself (`rg` over `src` and `netlify` returns only the definition and two comments in `bunker.ts`; the test walks every `.ts`/`.tsx` and asserts the only mentioning file is the module). **The precision the design already states and I confirm:** there is no runtime Tier classifier — nothing in the type system stops a future caller passing a routine event to the delegated predicate. What prevents it today is that there is no caller, plus the grep test. The server-side Tier 2 acts (`bot_bind`, `bot_delegate`, `bot_authorize`, `bot_approval_policy`) import no NFC module and contain no `sun_message`, `operation_token` or `card_authorization` (test at `:722-730`; I re-read the source and agree).

**A Tier 2 act is refused without a token — PASS.** Executed: scenario "3p no card authorisation presented" → `card-authorization-absent` (`bunker.ts:610-615`); a malformed token shape is `card-authorization-mismatch` at 3q before the tap is spent; and the verifier itself refuses a non-hex token `card-token-invalid` **without advancing the counter** (test "refuses a non-hex token as card-token-invalid without spending the tap").

**A Tier 2 act is refused with a stale SUN / with a non-advancing counter — PASS.** These are one condition in the implementation and one code: `card-counter-stale`. Executed twice: `nfc-card-authorization.test.ts` C6.7 ("a replayed SUN is refused (the floor advances; single use)") and C6.7b ("concurrent advances for one card admit exactly one"), and the bunker scenario "3r the counter does not advance" (present the same authorisation twice with a freshly armed ceremony so the refusal cannot be blamed on a consumed key). The counter advances only after CMAC success and the store is mandatory — C6.8 proves that constructing the verifier without a store refuses `card-verifier-unavailable` rather than skipping.

**A Tier 2 act is refused with a token bound to a different event — PASS.** Executed: bunker scenario "3r the token is bound to a different event" → `card-token-invalid`; and at the verifier level C6.3 (event B), C6.4 (kind 4), C6.5 (subject Y), C6.6 (card A's token with card B's SUN). The gate computes the event hash itself from the signing request (`nip01EventHash`) and never accepts a caller-supplied digest, which is what makes the binding real.

---

## 5. The seven G4 close-out conditions, dispositioned

**1. Correct the birth-sequence record and name the proof-read recovery — DISPOSITIONED.** The true order (append, activate, grant, prove) is recorded in `20-birth-sequence-order-wpf.md` §1 with line anchors, the response now carries `spawn-proof-unavailable` plus a `recovery` sentence naming `exportBirthProof`, and the test "a PROOF failure after activation leaves live authority and returns the NAMED recovery" is executed and green: it injects a chain that cannot verify, asserts the 500, the binding is `active`, the birth and grant exist, the recovery text, and that no 64-hex value leaks in the body.

**2. Validate `relay_hints` with the published grammar before the insert — DISPOSITIONED.** The server imports the hasher's own exported grammar object (`RELAY_URL = /^wss:\/\/[\x21-\x7E]{1,2048}$/`, `canonical/json.ts:165`) and applies it, per entry plus a twenty-entry array bound, **before any read or write** in both `bot_bind` (`:1769-1788`) and `bot_delegate`'s `relay_url` (`:2141-2153`). The tests are executed: uppercase scheme, control character, over-length entry and over-count array each return a typed 400 and leave no binding row and no birth event.

**3. Make the prepare-mode statement precise and its test complete — DISPOSITIONED.** The branch header (`:2373-2396`) and the prepare comment (`:2533-2541`) state "no authority state, no bot-action budget record, no credential" and name the two preamble writes. The test asserts exactly that: `businessWrites` empty, `state.updates` empty, no `rate_limits` row with `endpoint = 'register-identity:bot'`, and — the half the old test omitted — that the preamble writes *do* occur (`increment_rate_limit` RPC seen, one `nip98_seen_events` insert).

**4. Name the operator action for the activated-without-grant prefix — DISPOSITIONED.** Implemented as a completion transition: `completeBindingDraft`'s active branch (`:1066-1105`) plus `readRoleGrantStatuses` (`:695-712`) distinguishes finished / no-grant / inactive-grant, and a matching retry writes the missing grant and re-exports the proof. Two tests executed: "an ACTIVE binding whose GRANT is missing is completed by a matching retry" and "a COMPLETED bind still refuses a repeat with 409 and writes nothing".

**5. Correct the two WP-C closure records — DISPOSITIONED AS A RECORD; THE DESIGN AMENDMENT REMAINS OWED AND IS DECLARED.** Closure blocks are appended to `17` for C-WPC-1 and C-WPC-2; C-WPC-2's closure states C1 is satisfied by the seven-required-parameter arity, the executed arity assertions and the runtime `TypeError`, and adds the standing rule that a test-file `@ts-expect-error` is not evidence. **What is not done:** no design amendment publishes the 32-hex `cmac` grammar — `09` §7.4 step 1 still writes `^[0-9a-f]{16}$` — and `17`'s closure says so explicitly and names the Engineering Lead as owner. I confirm the code's grammar is `^[0-9a-f]{32}$` (`card-authorization.ts:190-202`) and that a 16-hex tag can never verify against `cmac.ts`'s 16-byte tag, so the code is right and the document is stale.

**6. Carry the four Info findings and the R1–R4 status — DISPOSITIONED.** `21-wp-f-change-group-record.md` §2 carries SEC-G2-BM-55…-58 with impact, owner and status ("recorded, not fixed"), and §3 carries R1–R4 with where each stands. I re-verified two of them at source: `AUTHORITY_MAX_FUTURE_ISSUED_AT_MS` is indeed declared twice (`credential.ts:90`, `register-identity.ts:418`), and the completion comparison's five fields (`BINDING_DRAFT_FIELDS`, `:434-440`) omit `relay_hints` and `nprofile`.

**7. Do not report the migration as verified — HONOURED.** `015` is unapplied and bannered, `010`'s banner is in place, and neither `21` §4 nor this verdict reports any SQL object as verified. See §6 below.

---

## 6. Independence checks I ran myself (not taken from any report)

1. **Production dependencies: 21 at HEAD, 21 at `fb72356`.** `package.json` and the lockfile are unchanged in the range. S8's cap of 22 has one unused slot; the work order's "all are used" holds.
2. **`netlify/functions` top-level `.ts` files: 8 at HEAD, 8 at `fb72356`**, tracked set identical. No new function. (Five gitignored, untracked `*.bak-*` files sit on disk; they are not committed and not functions.)
3. **`authorizeDelegatedRequest` has no production call site.** `rg` over `src` and `netlify` returns only `bunker.ts` — the definition at `:428` and two comments. Confirmed independently of the test that asserts it.
4. **`verifyOperationSignature` is on no authorisation path.** It appears exactly twice in the whole tree: its definition in `ntag424.ts:336` and the deliberate non-use note in `card-authorization.ts:43`. No import, no call, and `src/lib/authority/` and `netlify/functions/register-identity.ts` do not reference it.
5. **Migrations `008`–`011` carry their banners and are unmodified.** `git diff --name-status fb72356..HEAD -- database/` returns exactly one line: `A  database/migrations/015_bot_lineage_and_expiry.sql`. `git hash-object` for each of the four equals its `fb72356` blob (byte-identical). All four banners read `DRAFT FOR REVIEW ONLY - DO NOT APPLY` on line 2.
6. **No `.env` file and no credential committed.** No `.env` is tracked at HEAD (only `.env.example`, which is pre-existing) and none is added in the range. A scan of the whole non-planning diff for service-role keys, `sk-`-shaped tokens and PEM headers returns only the pre-existing test placeholder `SUPABASE_SERVICE_ROLE_KEY = 'test-service-role-key'` in test files and the labelled generated test signing key (`hex('11').repeat(32)`) that can authorise nothing outside the double.
7. **`tsconfig.json` excludes `tests`.** `include: ["src", "types", "netlify"]`, `exclude: ["node_modules", "dist"]`; `npm run lint` and `npm run build` are both `tsc` over that config. Every `@ts-expect-error` inside a test file is therefore inert and is not counted as evidence anywhere in this verdict.
8. **`check-invariants.mjs` is fail-open here, measured.** Eight shell-execution failures in my run (see §2). Its exit code is not evidence, and the S8/S9 counts above are my own.
9. **The nineteen-code union is present at both spellings** (`presence.ts:111-140`), as the design requires, so a one-site edit cannot compile silently.
10. **`RELAY_URL` is the hasher's own object, imported by the server**, not a re-declared regex — I read both call sites.
11. **The append protocol and sweep are in the function, not in `spawn-log.ts`.** `spawn-log.ts` is pure (no I/O, no clock), as its header claims; the write path is `register-identity.ts:787-979`. Nothing was hidden in the leaf module.

---

## 7. What I could not verify — the explicit UNVERIFIABLE list

**Every SQL fact in `015`. The migration has never been parsed or executed by PostgreSQL.** The unique indexes (`se_chain_unique`, `se_birth_once`, `se_tombstone_once`), every `se_*` and `da_*` CHECK, the three append-only objects (`spawn_events_append_only()`, the row trigger `se_append_only`, the statement-level `se_no_truncate`), the `DEFERRABLE INITIALLY DEFERRED` self-reference and its commit-time behaviour, the `'withdrawn'` refusal and its SQLSTATE `0A000`, the `SECURITY INVOKER` setting, `ON DELETE RESTRICT`'s effective action, the RLS policy `se_service_only` and the `REVOKE` from `anon, authenticated` are all **readings of DDL text**. They are operator-checklist step 10 items — a parse-and-execute check on a disposable instance with the two B1 live assertions and the B2 refusal recorded. `tests/database/migration-015.test.ts` says so in its own header: those are file facts, and a test asserting them without a database "would silently pass and claim a fact nobody checked". **A green `npm test` does not prove any of them, and no close-out text may say they are verified.**

**Criterion 9's concurrency behaviour, and criterion 8's tombstone write.** Both need either an executing test or a database. The unit doubles do not emulate unique indexes or constraint errors, the `spawnInsert` injection facility is unused, and no test drives `sweepTombstones` with a dead binding. Their guarantees are the two unique indexes plus the retry loop — unexecuted.

**Criterion 4's bind half.** Implemented and readable, not tested.

**PostgREST's error shape for a named constraint (RV-1).** The retry loop's discrimination depends on the constraint name being recoverable from `error.message`; I observed no live PostgREST. The failure direction is conservative (an unrecoverable name refuses rather than guessing), which is correct but unproven.

**The `timestamptz` rendering that `renderTimestamp` and the completion comparison consume.** Not observed against a live database; an unexpected rendering fails closed.

**Real NFC hardware.** No test touches a real tag; the card tests use `cmac.ts`-generated fixtures and a mock vault. Real-tag behaviour — including the SUN counter's wire byte order (RV-2) and whether a genuine reader emits exactly the three canonical parameters — is unverified. The card is not load-bearing until a FROST share lands, and nothing here changes that.

**The PIN tests mock argon2id**, so they prove order of operations and attempt accounting, not KDF strength.

**Anything about deployment, relays or a live sign path.** No database, relay or `.env` was contacted. `authorizeDelegatedRequest` is wired to nothing, so the delegated Tier 2 signing path has never run end to end, and `satnamd`'s reader of `delegated_authority` remains unbuilt.

---

## 8. Defects and gaps I found that the implementers did not record

**QA-G5-1 — Low — the replacement-reason requirement is enforced by a read, not inside the transaction, so a concurrent delegation can be superseded and labelled `'superseded'` without the operator ever choosing.** `bot_delegate` reads the active rows (`register-identity.ts:2235-2245`), refuses when one exists and no `replacement_reason` was supplied (`:2247-2253`), and then calls the atomic function with `const effectiveReason = replacementReason ?? 'superseded'` (`:2273`). If another guardian's delegation lands between the read and the RPC, the function's `SELECT … FOR UPDATE` finds it, revokes it with `revocation_reason = 'superseded'`, and records it as a routine rotation — the exact mislabelling D-2's vocabulary exists to prevent (`09` §4.2: "the operator must choose, and the request refuses without it"). Nothing is corrupted and no authority is bypassed (both callers must already be active guardians/stewards of the group, and the index guarantees one live row either way), but the guarantee is a write-path convention under race, which is the class of claim this change-group exists to eliminate. This is **not** among SEC-G2-BM-51…-58 and not in `21`'s carried list. A remedy needs a contract decision, not just a patch: the function's `ELSIF p_reason <> 'superseded'` branch means a first delegation *must* pass `'superseded'`, so the caller cannot signal "I supplied no reason" through the current signature. Suggested options: add a boolean/explicit reason parameter so the function can distinguish, or have the caller pass the supplied reason only and map the function's `23514` to `replacement-reason-required`.

**QA-G5-2 — Info — the design's §12.1 row 6 predicts the expiry code for an unparseable `not_after`, and the executed test asserts `authority-credential-malformed`.** The behaviour is fail-closed and correct (the strict parser is the enforcement point, 3d's expired branch is unreachable defence in depth), and the test's own title discloses it — but the design text was not revised and the G4 register did not carry it. The record should state the implemented mapping.

**QA-G5-3 — Coverage gap (the substantive finding) — two §6 acceptance criteria have no executed test.** Criterion 8 (tombstone write, and its at-most-once property) and criterion 9 (concurrent births, deterministic loser) are exactly the two criteria the work order singled out as the new record's core. `sweepTombstones` is called from one place and tested nowhere; the contention path's `spawn-chain-contended` refusal, its retry, and the append-failure codes are tested nowhere; the mock facility built for the last of these (`spawnInsert`) is dead. The migration's text assertions are honest about being text, but the application-level behaviour they would need to complement is absent. I would not close a gate whose two headline criteria are evidenced by reading alone without the founder seeing that fact.

**QA-G5-4 — Info — the bind-path past-expiry refusal is untested** (criterion 4's other half), despite `09` §12.1 row 4 promising "past date refused both ways".

**QA-G5-5 — Info (record) — the G4 verdict's §2 register, which claims to be "every place the code departs from the governing text", omits that `tests/functions/register-identity-bot-actions.test.ts` changed by +312/−34 lines.** The design's §11.3 said that file would receive "two changes only"; the tree extends its mock harness and adds tests. The change is legitimate and necessary (the mock must model the new sequence), and the file's own comments mark the intentional expectation changes — but a reviewer comparing the plan to the diff will find a divergence the register does not mention.

**Also recorded, not defects:** the sweep's only trigger is `bot_delegate` (`:2266`); `bot_bind` and `bot_authorize` do not sweep, so a group whose only write-touch is a birth never tombstones. `09` §4.4 places the sweep there and Q2 answers the trigger point as that write path, but the objective sentence's "next successful write-touch in the group" and `09` §12.1 row 8's restatement are broader than the implementation. And SEC-G2-BM-57's over-strong comment ("a request that will be refused writes nothing") is still in place at `:2263-2265`, exactly as `21` §2 says it would be.

---

## 9. Conditions on this verdict

1. **Add executed tests for criteria 8 and 9 before any claim that the change-group is verified:** the sweep writing exactly one tombstone for an expired binding and one for a revoked binding, a second sweep writing nothing, `suspended` skipped, an un-born binding skipped; and the append contention path — a simulated `se_chain_unique` `23505` retried to success, exhaustion returning the typed `409 spawn-chain-contended` with no row written. Use the `spawnInsert` facility that already exists.
2. **Add the bind-path past-expiry refusal test** (criterion 4's bind half) and the `bot_authorize`/`bot_bind` refusal for an unparseable `expires_at` if the mapping in QA-G5-2 is to be pinned.
3. **Resolve or explicitly carry QA-G5-1** with a contract decision; do not leave the reason vocabulary's guarantee race-dependent and undocumented.
4. **Correct the two record items:** `09` §12.1 row 6's predicted code (QA-G5-2) and the G4 register's omission (QA-G5-5).
5. **Keep the migration unverified.** `015` stays unapplied, `010`'s banner stays, operator checklist step 10 is the named pre-apply evidence, and no green `npm test` may be reported as proving any SQL fact. Nothing in this verdict is deployment authority.

---

## 10. Required output format

**Objective.** Execute G5, the independent QA acceptance verification of the committed change-group `fb72356..79d1073`: read the governing documents in full, run the tests, lint and build myself, give every work-order §6 criterion and every C-6 criterion a PASS/FAIL/UNVERIFIABLE verdict with evidence, run the eleven independence checks, and state plainly what cannot be verified.

**Inputs used.** The mandated reading list in full (`00`, `11`, `16`, `18`, `19`, `09`); `20`, `21` and the closure blocks of `17` for the condition dispositions; the changed source and migration at HEAD read in full where they carry a criterion; the change-group's test bodies; `package.json`, `tsconfig.json`, `scripts/check-invariants.mjs`; and my own executions of `npm run lint`, `npm test -- --run`, `npm run build`, the six-file focused battery, and one measured run of `check-invariants.mjs`.

**What I found, drafted or changed.** Found: nine of twelve §6 criteria pass with executed evidence; criteria 8 and 9 have no executed test and rest on unexecuted SQL facts plus code reading; criterion 4's bind half is unexecuted; the nineteen typed reasons are proven distinct by an executed nineteen-scenario battery; the card arm is structurally absent from Tier 1 and its predicate has no production caller; all eleven independence checks confirm; one genuine unreported defect (the replacement-reason race) and four coverage/record gaps. Drafted: this verdict and the checkpoint updates. Changed: nothing in the repository's code, migrations, tests or configuration; `dist/` was rewritten by the mandated build and is gitignored.

**Assumptions and conflicts.** The work order §5 names this artefact `05-qa-verdict.md`; the task ordered `22-qa-acceptance-verdict.md` — the task governs the path and this is the only G5 QA document. Work-order criterion 12 names `npm run typecheck`, which does not exist; `npm run lint` is the repository's compile gate and was run. Criterion 6's "treated as expired" is met as a fail-closed property but with a different code for `not_after` than the design predicted. Criteria 1, 2 and 5 are "as of issuance, bounded by W", which is the design's own restatement and is stated here rather than smoothed.

**Claims requiring verification.** Every SQL fact in §7 remains `[REQUIRES VERIFICATION]` until operator checklist step 10 is run. PostgREST's error shape, the `timestamptz` rendering, the SUN counter's wire byte order, and real-tag behaviour remain the design's RVs. The two unexecuted criteria are the substantive gap and are named as such. No claim in this verdict rests on a model's memory; every code claim carries a file and line, and every executed claim is from my own run at `79d1073`.

**Risks, blockers or dependencies.** No Critical or High finding. The residual risks are the unexecuted criteria 8 and 9, the replacement-reason race, and the operator dependence for the two named recoveries; all are bounded and none is an authority bypass. `015` remains blocked on `010`'s banner and unproven on any engine. The card remains not load-bearing until the FROST share lands. Tier 1 remains out of this change-group by the founder's decision.

**Recommended next action.** Close G5 as PASS-WITH-CONDITIONS with conditions 1–5 carried as named items, condition 1 (the two missing criterion tests) to be executed before the change-group is described as verified; then proceed to the Steward close-out. Do not apply `015`, do not lift any banner, and do not describe the migration as verified.

**Founder approval required: Yes.** Two of the twelve work-order acceptance criteria cannot be shown satisfied by executed evidence, so closing this gate with them open — and any decision to accept rather than fix QA-G5-1 — is a founder-level acceptance decision, not a QA one. Nothing here authorises a migration apply, a banner lift, a deploy or any live contact.

---

*Path created by this task: `C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\10-october\22-plan-bot-mother-lineage-expiry-build\22-qa-acceptance-verdict.md`. Checkpoint: `checkpoint-qa-g5-2026-10-21.md` in the same folder, created before the first command and updated at each step. No other repository file was written; no code change, commit, push, branch switch, database, relay, `.env` or credential contact was made. My own executions: `npm run lint` exit 0; `npm test -- --run` exit 0 (78 files passed / 1 skipped, 2,087 tests passed / 3 skipped); `npm run build` exit 0; focused six-file battery exit 0 (243 tests); `check-invariants.mjs` exit 0 but measured fail-open and not cited as evidence.*

---

## 11. Lesson candidates (staged inline, not written to any ledger)

**2026-10-21 — A criterion that needs a database is not covered by a test double that ignores constraints.** The two headline criteria of this change-group (the tombstone write, and two births racing for one `prev_hash`) are enforced by a unique index the doubles do not emulate, so the suite is green and the criteria are unproven. When a double cannot express the mechanism the criterion names, say the criterion is UNVERIFIABLE rather than letting the suite's green stand in for it. Source: satnam G5, QA-G5-3.

**2026-10-21 — A test-harness facility that no test uses is evidence of the gap, not of the coverage.** `spawnInsert` was built to inject an append failure and is referenced by no test; the injection point is the footprint of the missing case. Grep the harness for unused options when checking a claim about failure paths. Source: satnam G5, criterion 9.

**2026-10-21 — A requirement enforced by a read is not enforced under concurrency.** `replacement_reason` is required by a pre-RPC read while the write defaults the reason, so a racing insert is silently labelled a routine rotation. When a vocabulary carries meaning (routine vs compromise), the choice must be enforced where the write is atomic, or the meaning is advisory. Source: satnam G5, QA-G5-1.

**2026-10-21 — "Fail-closed" and "the predicted code" are different claims.** An unparseable `not_after` is refused (good) but with `authority-credential-malformed` where the design's test row predicted the expiry code, because a stricter check runs earlier. Both are refusals; only one is what the record said would happen. Check the code the caller actually receives, not the property the code intends. Source: satnam G5, QA-G5-2.

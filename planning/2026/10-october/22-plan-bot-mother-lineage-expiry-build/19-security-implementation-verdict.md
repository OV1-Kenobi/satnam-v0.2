---
type: review
date: 2026-10-21
project: satnam-v0.2
status: complete
gate: G4 — post-implementation security review (last security gate before QA close-out)
role: security-agent
plan_id: 22-plan-bot-mother-lineage-expiry-build
verdict: APPROVE-WITH-CONDITIONS
range: fb72356..7d744f9
commits: [e3329db WP-A, 80e0910 WP-B, c469a89 WP-E, 43a8612 WP-C, dd8f4a4 WP-D, 7d744f9 WP-D follow-up test]
tags: [bot-mother, spawn-log, lineage, expiry, delegated-authority, credential-envelope, bot-authorize, pin-gate, card-authorization, migration-015, security-verdict, g4, satnam-v0.2]
---

# Security Implementation Verdict — G4

**Verdict: APPROVE-WITH-CONDITIONS — the committed code implements the approved design's security properties in substance, the `bot_authorize` authorisation surface is a correctly ordered and fail-closed service-role mint with a genuinely authority-read-only prepare mode, and my own runs are green (260/260 on the security battery, 2076/2076 on the full suite, `npm run lint` exit 0); the conditions are record corrections and one small write-path validation fix, none of which reopens a design gate or names a live authority bypass.**

This is a review of committed code, not of a design. The design questions are settled by `09`, `13`, `11`, `16` and `18`; this verdict asks only whether the tree does what those documents say, and where it does not, whether the difference is safe and whether it was disclosed.

---

## 1. Artefact identity, scope and method

**Assessed artefact.** `C:\Users\ov1kn\Documents\satnam-v0.2` at `7d744f9d935f1184e567790305fd88260834ad1d`, branch `master`. Range `fb72356..7d744f9`, six commits, 29 files, +14,174 / −318. The working tree carries no uncommitted code: the only entries are untracked planning artefacts and one pre-existing modified planning file, so the review covers everything that would ship.

**Method.** I read every governing document in full first (`09`, 1,471 lines; `13`, 824; `11`, 68; `16`, 54; `18`, 46; `17`, 70; `02`, 413; `06`, 414; `12`, 400; `14`, 276), then read the entire diff and every changed source file in full where the diff was dense: `netlify/functions/register-identity.ts` (2,936 lines), `src/lib/authority/credential.ts`, `src/lib/canonical/json.ts`, `src/lib/bots/spawn-log.ts`, `src/lib/authority/store.ts`, `src/lib/nfc/card-authorization.ts`, `src/lib/nfc/card-counter.ts`, `src/lib/nfc/pin-gate.ts`, `src/lib/nip46/bunker.ts`, the `presence.ts` union, the `vault.ts`/`types.ts` changes, `binding-payload.ts` and `useNfc.tsx`. I read the migration in full, the change-group's test bodies for the authorisation, birth, completion and delegated paths, the WP-C and WP-D checkpoints, `tsconfig.json`, `package.json`, the shared rate-limit library and the NIP-98 replay library.

**Deterministic evidence, my own runs.** `npx vitest run` on the seven security-relevant files: 7 files passed, 260 tests passed. Whole suite: 78 files passed / 1 skipped, 2,076 tests passed / 3 skipped. `npm run lint` (`tsc --noEmit`): exit 0, no diagnostics. I did not accept the implementation's reported numbers; these are mine, taken at the reviewed HEAD.

**Read-only discipline.** No code change, no commit, no push, no branch switch, no database, relay, `.env` or credential contact. `scripts/check-invariants.mjs` was not run: it is fail-open on this host (`15-explainer-windows-vacuity-caveat.md`), so citing it as evidence would be hollow. The invariants I was asked to check by reading were checked by reading, and §8 says which and how.

---

## 2. Determination 1 — does the committed code do what the approved design says?

**Yes, in substance, across all five slices; the divergences that exist are either disclosed and harmless, or they are the findings in §9, and none of them is an authority bypass.** I checked the security-bearing statements one at a time. The following register is every place the code departs from the governing text, whether disclosed or not.

1. **The birth-proof read is in the opposite position from the recorded order.** The commit message for `dd8f4a4` says "insert suspended, append the birth (commit point), **prove**, activate, grant". The code does insert (`:1768`), append (`:1829`), activate (`:1847`), grant (`:1866`), and only then reads the proof (`:1879`). The dispatch brief for this gate repeats the commit message's order but places the read "between the append and the activation"; neither the commit message nor the brief describes the tree. **This was not disclosed as a deviation** — the record asserts the design's order. It is finding SEC-G2-BM-51, and it is the only item in this register where the record is materially inaccurate rather than merely imprecise.

2. **The delegated path runs the two death-date checks before the two status checks.** `09` §7.6's table puts 3d (window), 3e (binding status), 3f (binding expiry), 3g, 3h, 3i in that order. `authorizeDelegatedRequest` evaluates 3d, then the binding death date (3f) and the delegation death date (3i), and only then 3e and 3h (`bunker.ts:472-557`). **Disclosed** in the WP-C checkpoint (deviation 4) and in the function's own comment: performed as one lump, the `not_after` clamp makes the two specific expiry reasons unreachable, so the step was split. All checks are conjunctive and fail-closed; the order has no security effect. No finding.

3. **The bunker's 3d uses `not_after > issued_at + W` (inequality); the credential verifier requires equality with the clamp.** `credential.ts:766-779` requires `not_after` to equal `min(issued_at + W, death dates)`, which is the patch's stronger rule; the bunker's own 3d retains the older inequality and the equality is reached through 3l's `verifyCredential` call. The net verdict is the same (a shortened `not_after` is refused at 3l as malformed), and the design's own 3d text was never revised (G2d R1). This is the carried R1, not a new divergence; I record it as a residual, not a finding, because the effective behaviour is the stricter one.

4. **`authorizeRequest` evaluates its first two checks twice.** The shared helper runs first (`bunker.ts:169`), then the preserved 17-line block (`:181-204`) runs the same two predicates again. **Disclosed** (WP-C deviation 5) and explained in the code. Idempotent, no side effect. No finding.

5. **The SUN `cmac` grammar is 32 hex in the code and 16 hex in `09` §7.4.** **Disclosed** in `17` (C-WPC-1), in `card-authorization.ts:190-202`, and in the WP-C checkpoint. Acknowledged in §7 below. It is the only grammar in which a genuine tag can verify.

6. **The `@ts-expect-error` assertions in tests are inert.** **Disclosed** in `17` (C-WPC-2) and in the tests themselves. Acknowledged in §7 below.

7. **`src/lib/canonical/json.ts` and `src/hooks/useNfc.tsx` were modified although the WP-C dispatch's file list did not name them.** **Disclosed** in the WP-C checkpoint (deviations 2 and 3). The `json.ts` change is additive (the `card-authz` domain), and §11.2 of the design makes that file the only place a hashed payload may be stringified; the `useNfc` change is compile-forced by PIN-2's signature change and by C-G2c-6's `'default'` removal. The existing domains' bytes are unchanged. No finding.

8. **`bot_delegate` refuses a delegatee with no birth event (`binding-not-born`) before it writes a delegation.** This check is not one of the six numbered steps in `09` §4.4; it is an addition the code explains (`:2066-2077`): `spec_hash` is a required credential member and the birth row is its only source, so delegating to an unbirthed subject would write authority that could never be signed for. **Not disclosed in the plan text, but beneficial and fail-closed.** It is an addition, not a departure; I record it here so the close-out carries it.

9. **`bot_authorize` loads the subject's birth row before the prepare/commit split, and applies the `activeRows.length > 1` ambiguity refusal to both halves.** The design has the ambiguity refusal at the mint (`09` §4.4) and requires `spec_hash` for the credential; neither read is a numbered step in `13` §5.3. Both are necessary and fail-closed. No finding.

10. **The proof-read failure is a 500 after live authority.** See finding SEC-G2-BM-51; this is the consequence of item 1, not a separate departure.

11. **The write path's relay-hint validation is not the published grammar.** `register-identity.ts:1680-1684` and `:1996-2000` use `/^wss:\/\/[^\s]+$/i`; the published grammar is `^wss:\/\/[\x21-\x7E]{1,2048}$`, case-sensitive (`json.ts:158`). This is finding SEC-G2-BM-52. It is not disclosed.

12. **A hand-inserted human-role binding produces a 500 rather than the designed 400 `commitment-malformed`.** `buildAuthorityCredential` puts the binding's role into the credential; `commitmentDigest` refuses a role outside `adult|offspring` inside `canonicalPayload`, and that throw is not caught at step 8/step 12's digest call, so the branch's generic catch returns 500. The design's SEC-G2-BM-46(d) says "produces `commitment-malformed`". Fail-closed, no credential, no write. Finding SEC-G2-BM-55, Info.

13. **The future-`issued_at` constant is duplicated.** `credential.ts:90` exports `AUTHORITY_MAX_FUTURE_ISSUED_AT_MS`; `register-identity.ts:410` defines its own copy instead of importing it. Both are 30 minutes today. Finding SEC-G2-BM-56, Info.

14. **The sweep-before-RPC ordering can write tombstones on a request the RPC then refuses.** `bot_delegate` runs `sweepTombstones` at `:2113` and then the RPC at `:2121`; a `'withdrawn'` refusal or an ambiguity refusal therefore leaves the sweep's tombstones in place, while the comment at `:2110` says "a request that will be refused writes nothing". The tombstones are true deaths, so this is a comment/precision defect, not an integrity defect. Finding SEC-G2-BM-57, Info.

15. **The completion-path five-field comparison omits `relay_hints` and `nprofile`.** `BINDING_DRAFT_FIELDS` is exactly the design's five (`:426-432`), so this is per design; but a completing steward can therefore change the birth spec's relay hints while the binding row keeps the original value, leaving the two records describing different hint sets. Finding SEC-G2-BM-58, Info.

16. **The new HTTP strings exceed the five the brief names.** Besides `binding-not-born`, `spawn-chain-contended`, `spawn-chain-unverifiable`, `binding-conflict` and `binding-draft-mismatch`, the branches introduce `delegatee-not-active`, `delegatee-expired`, `replacement-reason-invalid`, `withdrawal-not-supported`, `ambiguous-delegation`, `birth-already-recorded`, `tombstone-already-recorded`, `spawn-append-failed`, `spawn-read-failed`, `sweep-read-failed`, `binding-read-failed`, `delegation-read-failed`, `issuer-read-failed` and `binding-activation-failed`. All are fail-closed and all are returned only to an authenticated caller who has already passed the role check on that group; the 500-class ones return the generic `Internal server error` body and log the detail. See §6.

Nothing else in the diff departs from the governing text in a way that changes a trust boundary. The migration matches `09` §3–§4 as amended by `16` and `18`; the canonicaliser matches `09` §8; the credential matches `09` §3.2/§8.5 and `13` §3/§6; the delegated path matches `09` §7.6 with the disclosed ordering change; `bot_bind` and `bot_delegate` match `09` §3.3/§4.4 with the disclosed proof-read placement and the beneficial `binding-not-born` addition.

---

## 3. Determination 2 — the `bot_authorize` authorisation surface

**This is the highest-risk new code, and it holds.** I traced every path independently; the following is what I verified, in the order the code executes it, not the order the comment claims.

**NIP-98 is first, and it is the shared gate.** `verifyNip98` is called at `:1296` with the request URL, method and body bytes, before any action branch; a failure returns 401 and nothing else runs. The action allowlist (`:1345-1348`) contains `bot_authorize` as the tenth string, inside the existing file, so S9's file count is unchanged.

**The bot-action rate limit is applied to this action, to both modes, and before any work.** `checkBotActionRateLimit` is the first statement in the branch (`:2239`), ahead of the body-shape checks and before the mode branch. It reads the caller's own `endpoint='register-identity:bot'` counter, so the action neither escapes the limit nor consumes the NIP-05 registration budget. Only a successful **commit** records an event (`:2506`); prepare does not. This matches `13` §5.2 and §5.3 steps 2 and 13. My own run includes the follow-up commit's test: ten calls' worth of budget already spent → 429 in **both** prepare and commit, with no business write.

**The role check is second, and it is the existing predicate.** `requireActiveGuardianOrSteward` (`:2301`) is the same query the other bot writes use: `group_members` filtered on the exact group, the caller's pubkey, role in `guardian|steward`, and `status='active'`. A non-member, an invited row, and a member of another group all get 403 with no row content.

**The subject's binding is loaded by `(subject_pubkey, group_id)`, never by the caller's pubkey.** `loadBindingRow` (`:2309`) uses the request's `subject_pubkey`; `pubkey` remains the authenticated caller throughout. This is the `13` §5.2 disambiguation, and the test that a guardian with no binding of their own can still commit for a subject proves it.

**The delegation is loaded by `(id, group_id)` and must be to the subject.** `loadDelegationRow` (`:2313`) filters on both columns, so a cross-tenant id is a 404 with no row content (my run: the test asserting the response does not contain the other group's id). The equality `delegation.delegatee_pubkey === subject_pubkey` (`:2314`) closes the "sign delegation A while authorising key B" shape; a mismatch is 409 and no credential.

**The issuer comes only from rows.** On the delegation half it is `delegated_authority.delegator_pubkey`; on the binding half it is `role_grants.granted_by_pubkey` for the active grant on `(group_id, subject_pubkey)`, with `issuer-not-found` when there is none and `issuer-ambiguous` when more than one distinct grantor exists (`:2350-2353`, `:641-674`). **No caller-supplied issuer is read anywhere.** A caller cannot name somebody else as issuer: if they did, step 9 would compare the caller with that other key and refuse.

**The order is: digest comparison before issuer equality before signature verification before dead-row refusal.** Step 7 validates `issued_at` (`:2392-2418`: parseable, not 30 minutes or more in the future, window not closed). Step 8 rebuilds the twelve-member commitment from the loaded rows and the supplied `issued_at` and compares it with the client digest; a mismatch is 409 `commitment-stale` and no mint (`:2420-2435`). Step 9 requires `pubkey === issuerPubkey`; a mismatch is 403 (`:2440-2446`) **before** any Schnorr verification, so a group guardian who is not the issuer cannot use commit as a signature oracle. Step 10 verifies the BIP-340 signature over the **recomputed** digest under the **resolved** issuer (`:2449-2455`). Step 11 refuses a non-active or expired binding and a non-active or expired delegation (`:2458-2479`). Step 12 mints with `issued_at` = the committed value and `not_after` = the clamp (`:2481-2503`). Step 13 records the rate-limit event (`:2506`). This is the design's order, with the two extra reads noted above.

**Can a caller influence the commitment or the issuer?** The caller chooses four inputs: `mode`, `subject_pubkey`, `delegation_id` and `issued_at` (plus the signature). None of them changes a signed binding fact that the rows do not already contain. `subject_pubkey` selects which rows are read; `delegation_id` selects an in-group delegation whose delegatee must be that subject, and whose delegator must be the caller for step 9 to pass; `issued_at` is client-supplied but is inside the digest the issuer signs, so changing it changes the bytes the issuer signed, and the server recomputes over the supplied value and refuses a mismatch. The binding facts (`binding_ref`, `role`, `binding_status`, `binding_expires_at`, `group_id`) come from the row. The delegation facts come from the row the caller named, and that row was written by `bot_delegate` under the delegator's own NIP-98 identity. **There is no path to mint a credential naming an issuer the rows do not carry, and no path to change a signed fact without the issuer's signature.** A replayed commit inside the window produces a credential with the same committed `issued_at` and the same authority — idempotent, as `13` step 14 says.

**Does prepare write nothing?** It writes no authority row, no bot-action rate-limit row and no credential: the prepare branch (`:2365-2390`) contains no insert, no update, no `recordBotActionRateLimitEvent` and no mint, and my run's test asserts no business-table insert and no update. **It is not, however, literally true that prepare causes no database write at all**, and this is the one place where the brief's phrasing and the code's own comment overstate the property: every authenticated request to this function first consumes a shared IP-tier counter through the `increment_rate_limit` RPC (`:1276-1287`, `_lib/rate-limit.ts`) and records its NIP-98 event id in `nip98_seen_events` (`:1310-1326`, `_lib/nip98-replay.ts:245-248`). Those two preamble writes are pre-existing controls that apply to every action, are not authority state, and are not influenced by the prepare parameters; the test's `businessWrites` helper excludes exactly them. The accurate statement is: **prepare writes no authority state and records no bot-action budget.** Finding SEC-G2-BM-53, Low.

**The remaining two points.** Prepare runs steps 1–6 and so does not enforce step 9's issuer equality — any active guardian/steward may prepare, which G2d R4 accepted as a group-scoped read — and it omits step 11, so it can return a commitment for a dead row that commit will refuse. Both are stated in the code comment (`:2370-2376`) and both are fail-closed. I found no authorisation gap in this surface: no cross-tenant read, no vacuous issuer comparison, no digest-oracle, and no write path that mints without a verified signature.

---

## 4. Determination 3 — the birth sequence

**The safe prefix property holds; the recorded order does not match the code, and the difference is in the safer direction for authority but the less recoverable direction for the proof.**

The code's sequence is: insert the binding `suspended` (`:1768-1783`); append the birth event (`:1829-1844`), which is the commit point; activate the binding (`:1847-1851`); insert the role grant, treating a duplicate as success (`:1866-1876`); read the whole group chain and export the four proof values (`:1879`); re-read the live binding, build the phase-1 commitment and return (`:1884-1912`). The completion path is the same shape with the append conditional on an existing birth (`:1046-1076`).

**Can a failure leave live authority without a birth event?** No. The binding is inserted `suspended`, and activation is only reached after `appendSpawnEvent` has returned successfully. If the append throws — a chain contention exhaustion, a birth-already-recorded race, a DB error, or a canonicalisation throw — the branch returns its refusal and the binding remains suspended. The only route to `active` in this path is the statement after a successful append. The completion path has the same property. There is no prefix of the sequence in which a caller holds authority and the chain holds no birth.

**Can a failure leave a birth event with no live authority?** Yes, and that is the design's chosen least-bad state. If activation fails (`:1852-1858`) or the process dies between the append and the activation, the chain has a birth and the binding is `suspended`: inert, and recoverable by a retry with the same five parameters, which the completion path accepts. This is Q1's state, and the code handles the suspended case correctly.

**Which is worse?** Live authority without a birth event is worse, unambiguously, because it is an identity that can act with no record of why it exists, and the record is the deliverable. The code makes that state unreachable in this path, so the answer to the brief's question is: the code is safe against the worse failure, and the actual divergence does not create it.

**What the divergence does create.** Because the proof read is *after* activation and grant rather than before them, a proof-read failure returns a 500 while the binding is live and the birth exists. There is no read action that re-exports the birth proof, and a retry of `bot_bind` sees `stored.status === 'active'` and refuses with 409 `binding-conflict` (`:1005-1007`). So the authority state is safe but the **four proof values are lost for that birth unless an operator reads the chain directly** — and the loss is silent to the caller, who sees only a generic 500. The proof read only fails when the chain does not verify (a malformed row, a fork, a duplicate hash) or the read itself fails; with a correct writer and the constraints in place that is rare, but it is a real availability/evidence gap, and the commit message's claim that the read sits before activation means the record does not tell a later reader that the gap exists. This is SEC-G2-BM-51.

**Was the deviation disclosed?** The commit message asserts the design's order, so no: the record says "append, prove, activate, grant" and the code does "append, activate, grant, prove". The WP-D checkpoint does not mention it. The dispatch brief's premise ("between the append and the activation") is also not what the code does. I record the correction here so the close-out carries the real order.

---

## 5. Determination 4 — the completion path

**The five-field comparison is present, covers exactly the design's five fields, runs before any write, and refuses with a typed 409.** `BINDING_DRAFT_FIELDS` (`:426-432`) is `role`, `parent_binding_id`, `birth_depth`, `custody_mode`, `expires_at`. `completeBindingDraft` reads the stored row (`:988-1003`), refuses an `active` row as a conflict (`:1005-1007`), refuses any status other than `suspended` (`:1008-1014`), renders both expiries through the one renderer (`:1016-1029`), compares all five (`:1030-1044`), and only then appends, if the birth is absent, and activates. A mismatch returns 409 `binding-draft-mismatch` naming the differing fields; **no birth event and no role grant are written** — my run's test asserts both stores are untouched, and the test with a different steward's `custody_mode` proves the refusal is on the stored draft rather than on the caller.

**Role, parent, depth, custody and expiry are all covered.** There is no field in the design's C9 set that the comparison omits. Two adjacent parameters are not compared, and I record them rather than treat the set as wider than it is: `relay_hints` and `nprofile` are outside the five, so a completing steward can change the birth spec's relay hints while the binding row retains the original. The authority-relevant facts are all inside the comparison, so this is a data-consistency observation (SEC-G2-BM-58, Info), not an authorisation defect.

**One state is not recoverable by retry.** If the grant insert fails after activation — a DB error rather than the idempotent 23505 case — the binding is active with a birth and no grant. A retry now takes the duplicate path, sees `status === 'active'`, and refuses 409 `binding-conflict`; the grant is never written. The authority is live, but a binding-half `bot_authorize` will fail `issuer-not-found` because `role_grants` has no grantor for the subject. The design's Q1 offered "a completion transition or a named operator runbook"; the code has the suspended case and the idempotent-grant half, but not this prefix. It is fail-closed for binding-half credentials and does not block delegation-half credentials, but it has no named recovery. SEC-G2-BM-54, Low, carried as a Q1 remainder.

---

## 6. Determination 5 — the five new fail-closed codes

Each is genuinely fail-closed: it is a refusal before a credential, a write, or a proof export. Each is returned only after NIP-98 and, where rows are read, after the active-guardian/steward check on the exact group; none is reachable unauthenticated, and none resolves a row outside the caller's group.

1. **`binding-not-born`** (409). Used at `bot_delegate:2070-2077` and `bot_authorize:2356-2363`. It refuses a delegation or a credential for a subject with no birth row, because `spec_hash` has no other source. Fail-closed. It reveals to an in-group guardian/steward that the subject's birth is missing — the same class of fact `binding-not-found` already reveals to the same audience; no cross-tenant leak, no row content.

2. **`spawn-chain-contended`** (409). Raised only after three `se_chain_unique` retries (`:825-829`). It writes nothing beyond the failed attempts (no row was accepted) and tells the caller to retry. Fail-closed; the message names contention only.

3. **`spawn-chain-unverifiable`** (500). Raised when the whole-group chain read fails verification after an append (`:837-861`). It refuses to export a proof from an unverified chain, which is the right direction; the HTTP body is the generic `Internal server error` and the detail is logged, so no chain shape, hash, or row content is returned. Fail-closed and non-leaky.

4. **`binding-conflict`** (409). The duplicate-binding answer when the existing row is active or is not suspended (`:998-1014`). It reveals to an in-group authority that the pubkey is already bound in that group — the same fact the pre-existing 409 already stated. Fail-closed; it never completes a row it cannot prove matches.

5. **`binding-draft-mismatch`** (409). Returned only from the completion path after the five-field comparison, and it names the differing fields (`:1033-1044`). The caller is an active guardian/steward of the group and could read the row's facts through `prepare`; it writes nothing. Fail-closed.

The additional strings in item 16 of §2 behave the same way. The only one that names internal state without a typed prefix is `spawn-chain-unverifiable`, and its body is generic by construction. **I found no code that leaks a row, a hash, a key, a credential, or another tenant's identifier to a caller who has not passed the group check.** The 404s for a cross-tenant `delegation_id` are asserted not to echo the other group's id in my run.

---

## 7. Determination 6 — the card arm, `authorizeDelegatedRequest`, and the Tier 2 map

**No production call site — independently confirmed.** A repository-wide search for `authorizeDelegatedRequest` over `src/`, `netlify/`, `tests/` and the planning tree returns the definition (`src/lib/nip46/bunker.ts:428`), its own references in the module, and test imports/calls only. The test `has no production caller of authorizeDelegatedRequest (§7.12.3)` walks every `.ts`/`.tsx` under `src` and `netlify` and asserts the only mentioning file is `src/lib/nip46/bunker.ts`; it passes in my run. `authorizeRequest` contains no call to it (the test greps the region between the two declarations).

**`verifyOperationSignature` is not imported or called by any authorisation path — independently confirmed.** The only source occurrence is its definition in `src/lib/nfc/ntag424.ts:336`; the only other mention is the deliberate non-use note in `card-authorization.ts:43`. `src/lib/authority/` does not import it, `card-authorization.ts` does not import it, and `register-identity.ts` imports nothing from `src/lib/nfc/` at all. The function remains exported and unmarked, as the design records; the non-import assertion is the durable guard.

**The Tier 2 map is as WP-D claims.** `register-identity.ts` contains no NFC import, no `sun_message`, no `operation_token` and no `card_authorization` (the test asserts all four by regex and passes). The four Tier 2 server acts — `bot_bind`, `bot_delegate`, `bot_authorize`, `bot_approval_policy` — are gated by NIP-98, an active guardian/steward predicate, the bot-action rate limit, and database constraints, and none has a card arm. The card arm exists only inside `authorizeDelegatedRequest` steps 3p–3r, and that predicate has no caller, so it gates no act at all in this change-group. **The one precision I add:** "the card arm applies only to Tier 2 signing acts" is a design rule plus a grep test, not a runtime classification. Nothing in the type system or the function body prevents a future caller from passing a Tier-1 routine event; what prevents it today is that there is no caller and the design binds the next change-group to add the classifier and the caller in the same change (`13` §7.12.3). The code is honest about that — the test names it, and no comment claims enforcement.

**The card mechanism itself is sound within its own limits.** The strict SUN parser refuses aliases, duplicates, unknown parameters, uppercase hex, a short counter and the `vault:` uid; the counter store is mandatory and the advance is serialised and happens only after CMAC success; the token is built by the gate from the event it computed; the `PinGateHandle` is the same instance that verified the PIN; and the branded result carries the request and the subject. The tests cover C6.1–C6.10, the counter race, the wrong-instance case, and the `vault:` rejection. The limits the design states remain the true limits: a compromised device declines the tap, and the card is not load-bearing until the FROST share lands.

---

## 8. Determination 7 — the two WP-C corrections

**C-WPC-1 — the SUN `cmac` grammar. ACKNOWLEDGED, and the code is right.** I verified the claim at its source: `src/lib/nfc/cmac.ts` returns a 16-byte AES-128-CMAC tag (`cmac()` at `:55-87`), and `verifyCmac` refuses a length mismatch outright (`:89-93`). A 16-hex (8-byte) `cmac` can therefore never verify; the design's `^[0-9a-f]{16}$` would make C6.1's happy path unrepresentable while every refusal test still passed. The implemented `^[0-9a-f]{32}$` (`card-authorization.ts:190-202`) refuses everything the shorter grammar refuses and additionally refuses only lengths no real tag can produce. There is no widening of the accepted set beyond what the verifier can accept, and no weakening. **Correct resolution:** publish the 32-hex grammar in a design amendment so the governing text and the code agree (the Engineering Lead's action; the code comment already records the deviation), and keep the strict parser's other refusals unchanged. This is the second grammar in the programme found to have been transcribed from a description rather than measured against its encoder; the method lesson stands.

**C-WPC-2 — the `@ts-expect-error` assertions are inert. ACKNOWLEDGED, with a required correction to the closure record.** `tsconfig.json` includes `src`, `types` and `netlify` only; `npm run lint` is `tsc --noEmit`, so it never compiles `tests/`, and a `@ts-expect-error` inside a test proves nothing. The design's C1 verification sentence ("QA verifies by running `npm run lint`, which compiles the `@ts-expect-error` assertion") was false for this repository. **The security property C1 asked for is still satisfied**, and by stronger executed evidence than the compile-time assertion would have been: `authorizeDelegatedRequest` declares seven required parameters with no optional parameter and no default, so a five-argument call cannot reach a delegated decision in a typed caller; `authorizeRequest.length === 5` and `authorizeDelegatedRequest.length === 7` are asserted; and the runtime call with five arguments throws (`TypeError`) rather than returning a permissive result. **Correct resolution:** correct the closure record to say C1 is satisfied by the runtime refusal and the arity assertions, not by a compiling `@ts-expect-error`; and record that no future gate may cite a test-file `@ts-expect-error` as executed evidence until a second tsconfig includes the tests (a separate, larger change, not needed for this close-out). I do not require the second tsconfig now; I do require the record to stop claiming the first one worked.

---

## 9. Findings ledger — SEC-G2-BM-51 to -58

The series continues from SEC-G2-BM-50. These are plan-local identifiers; nothing was written to the Company OS ledger, and a ledger entry remains a separate founder-directed action.

**SEC-G2-BM-51 — Low — the birth-proof read sits after activation and grant, while the commit message and the design's literal order place it before activation; a proof failure leaves live authority and loses the proof values unrecoverably, and the record asserts the wrong order.**

Evidence: `register-identity.ts:1829` (append), `:1847-1851` (activate), `:1866-1876` (grant), `:1879` (proof read); `git show dd8f4a4 --format=%B` states "append the birth (commit point), prove, activate, grant". The proof read is `readBirthProof`, which verifies the whole group chain and refuses to export from an unverified one. The branch's `catch` maps its 500 to the generic body.

Impact: no live-authority-without-birth is created (activation follows a successful append); the worse state is unreachable. The residual is availability and evidence: a chain that fails verification, or a read failure, at that point returns 500 after the authority is live, and a `bot_bind` retry is refused as `binding-conflict` because the row is active, so the four proof values cannot be re-exported through any action. The record's order claim means a later reader will not know the gap exists. This is **non-blocking** for QA close-out: the authority state is safe and the failure requires a chain-integrity fault or a transient read error. It is a condition because the record must be corrected and the recovery named.

**SEC-G2-BM-52 — Low — the server-side `relay_hints` validation is the lenient client regex, not the published grammar; a hint the canonicaliser refuses produces a 500, and in one class it does so after the binding row is written.**

Evidence: `register-identity.ts:1680-1684` accepts `/^wss:\/\/[^\s]+$/i`; the published grammar is `/^wss:\/\/[\x21-\x7E]{1,2048}$/`, case-sensitive (`canonical/json.ts:158`). The binding insert happens at `:1768`; `computeSpecHash` (which enforces the published grammar) runs inside `appendSpawnEvent` at `:753`. A hint carrying a C0 control character or longer than 2048 characters passes the server check and the `010:178` `^wss://` prefix check, is inserted with the binding, and then throws at canonicalisation, returning 500 and leaving an inert suspended binding. An uppercase `WSS://` hint passes the server's `/i` check but is refused by the database's case-sensitive `^wss://` check, so the insert itself returns 23514 and the branch returns 500 rather than 400.

Impact: fail-closed in every case — no birth, no activation, no grant, no authority. The control-character case leaves an inert draft that a later matching retry can complete or that an operator can clean up. It is a validation-order defect and a write-before-fail path, not an authority defect; the caller is an active guardian/steward of the group. **Non-blocking** in severity, but it is the one item in this verdict I recommend fixing before close-out rather than recording, because the fix is to validate the published grammar before the insert and it removes two 500 classes.

**SEC-G2-BM-53 — Low — "prepare writes nothing" is imprecise, and the test named for it does not assert the rate-limit half.**

Evidence: the prepare branch (`:2365-2390`) has no authority write and does not call `recordBotActionRateLimitEvent`; but every authenticated request first consumes the shared IP-tier counter (`:1276-1287`) and inserts a NIP-98 replay row (`:1310-1326`). The test `returns the commitment and the digest, writes no row and records no rate-limit event` asserts `businessWrites(state) === []` and `state.updates === []`, where `businessWrites` excludes `rate_limits` and `nip98_seen_events`; it therefore does not assert that no `rate_limits` row is inserted. The property holds by code reading, not by that assertion.

Impact: none on authority. The risk is evidential: a closure record that says "prepare writes nothing at all" is false in the literal sense, and a test whose name overstates its assertion is exactly the class of record defect this programme has corrected before. **Non-blocking**; condition 3 corrects both the sentence and the assertion.

**SEC-G2-BM-54 — Low — the activated-without-grant prefix is not recoverable by retry and has no named operator action.**

Evidence: the grant insert follows activation at `:1866`; a non-23505 error returns 500 (`:1873-1876`). A retry takes the duplicate path, and `completeBindingDraft` refuses an `active` row (`:1005-1007`). The grant is what `resolveBindingIssuer` needs on the binding half (`:641-674`), so a binding-half commit for that subject returns 409 `issuer-not-found`. The design's Q1 offered a completion transition or a named runbook; the code covers the suspended case and treats a duplicate grant as success, but not this prefix.

Impact: fail-closed for binding-half credentials; delegation-half credentials can still be minted by a guardian through `bot_delegate`; the sign path is unwired. The state is live authority with a birth, which is the safe side, but it is an unexplained stuck state. **Non-blocking**; condition 4 names the recovery.

**SEC-G2-BM-55 — Info — a hand-inserted human-role binding produces a 500 at the commitment digest, not the designed 400 `commitment-malformed`.**

Evidence: `buildAuthorityCredential` copies `binding.role` (`:1148`); `commitmentDigest` → `buildCommitment` → `canonicalPayload('authority-commitment', …)` refuses a role outside `adult|offspring` (`canonical/json.ts:649-662`), and the throw is not caught at `:2428` or `:2484`, so the branch catch returns 500. The design's SEC-G2-BM-46(d) says the role edge is fail-closed as `commitment-malformed`.

Impact: no credential, no write; the only route to the state is a hand-inserted row (the application restricts bot roles). It is a fail-closed error-mapping difference, not an authority issue. **Non-blocking; recorded.**

**SEC-G2-BM-56 — Info — the future-`issued_at` bound is defined twice.**

Evidence: `AUTHORITY_MAX_FUTURE_ISSUED_AT_MS` is exported at `credential.ts:90` and re-declared at `register-identity.ts:410`; both are 30 minutes. The design's "one constant set lives in one place" is about the policy constants; a later change to one copy would silently diverge from the other. **Non-blocking; recorded.**

**SEC-G2-BM-57 — Info — the sweep-before-RPC order can write tombstones on a request the RPC then refuses, and the comment says otherwise.**

Evidence: `sweepTombstones` at `:2113`, RPC at `:2121`; the `'withdrawn'` refusal and the 23505 ambiguity refusal therefore leave the sweep's tombstones in place. The comment at `:2110` says "a request that will be refused writes nothing". Every tombstone the sweep writes is a true outstanding death, so the record is not corrupted; the comment is too strong. **Non-blocking; recorded.**

**SEC-G2-BM-58 — Info — the completion comparison omits `relay_hints` and `nprofile`, so a completing steward can change the birth spec's hint set while the binding row keeps the original.**

Evidence: `BINDING_DRAFT_FIELDS` is the design's five (`:426-432`); `buildBirthSpec` includes `relay_hints` (`:1179`); the completion path appends with the request's spec (`:1048-1058`) and does not update the binding's `relay_hints`. Relay hints are discovery metadata and carry no authority; the two records can disagree. **Non-blocking; recorded.**

---

## 10. Determination 8 — secrets and the five invariants read by hand

I scanned every changed file and the full diff for key material, tokens, PII and hardcoded credentials. **None was added.** The only secret-shaped strings are in tests: the pre-existing `SUPABASE_SERVICE_ROLE_KEY = 'test-service-role-key'` placeholder in two test files, and a deterministic test signing key (`hexToBytes('11'.repeat(32))`) with test signatures in the lineage test, clearly labelled as a generated test key that never leaves the file and that can authorise nothing outside the double. Neither is a credential. No `.env` value, no production key, no PII, no payment data and no private export appears in the diff.

The five invariants that cannot be machine-checked on this host were checked by reading, as the brief requires:

1. **S1 — no key-material columns in SQL.** I read `015` in full. It creates no `nsec`, `encrypted_nsec`, `secret_key` or `private_key` column. The one free-form column, `spawn_events.spec jsonb`, is written from a ten-key literal in `buildBirthSpec` and hashed through a canonicaliser that refuses any member outside the ten-key set; `se_spec_not_key_material` is the defensive guard. S1 holds for this migration and this write path.

2. **S2 — no JWT imports.** The new code imports `@supabase/supabase-js` (pre-existing), `@noble/curves`, `@noble/hashes`, and local modules. No `jsonwebtoken`, no `jose`, no `JWT_SECRET`, no JWT import. S2 holds.

3. **S5 — no OPFS in `netlify/functions/`.** `register-identity.ts` uses Supabase only; the vault and OPFS code is in `src/`, under the client. S5 holds.

4. **S6 — no CMAC values in `netlify/functions/`.** `register-identity.ts` contains no `cmac`, no `sun_message`, no `operation_token`, no `card_authorization`; the card arm is entirely client-side and has no server path. S6 holds.

5. **S11 — no console logging of key material.** I read every added `console.*` statement: they log refusal codes and status codes, database error messages (constraint names and messages, not values), and one fixed string about a missing parent pubkey. None logs a PIN, key, share, proof, token, secret, CMAC, SUN message or credential. S11 holds.

The S8/S9 counts also hold by reading: `package.json` and the lockfile are untouched, so production dependencies remain 21 (one slot of headroom), and no file was added under `netlify/functions/` — the new action is inside the existing function. The test that pins both counts passes in my run.

---

## 11. Determination 9 — the migration

**I read `015_bot_lineage_and_expiry.sql` in full (714 lines).** It carries the draft/do-not-apply banner, the dependency set `008→013`, `011→014`, `010→015` with the statement that numeric order is not a valid apply order, the operator checklist including the required pre-apply parse-and-execute check, and no down-migration.

**No migration `008`–`011` was touched.** `git diff --name-status fb72356..HEAD -- database/` returns exactly one addition, `015_bot_lineage_and_expiry.sql`; the four files are byte-identical across the range. Their banners remain in place and the test that reads them passes.

**`row_version` matches amendment `18`.** The column is `smallint NOT NULL` with no default, constrained by `se_row_version_current CHECK (row_version = 1)`, commented with the "future version bump is a new digest domain and a widened constraint, never a silent default" sentence, and the operator checklist gains the constraint as an apply-step assertion. The verifier reads it from the row (`spawn-log.ts:128-142`, `toSpawnRow` at `register-identity.ts:696-714`), never from a caller argument; the test that a row whose stored version differs from the one its hash commits to fails rather than verifying under the current rule passes in my run.

**The deferrable self-reference and the `'withdrawn'` refusal are present.** `superseded_by` is declared `uuid REFERENCES delegated_authority(id) ON DELETE RESTRICT DEFERRABLE INITIALLY DEFERRED`; `da_supersede_and_insert` refuses `p_reason = 'withdrawn'` with `feature_not_supported` (SQLSTATE `0A000`) as its first statement, before the `SELECT`, the `UPDATE` and the `INSERT`; the column vocabulary keeps `'withdrawn'` for a future revoke-only path and the comments say the function does not implement it. The `da_superseded_by_iff_superseded` CHECK uses `IS NOT DISTINCT FROM` and the six-case truth table is correct; `ON DELETE RESTRICT` makes the declared and effective actions agree, and the comment states the retention honestly (G2d R3).

**The rest of the DDL matches the design:** `expires_at` with the offspring-required and after-creation CHECKs and the partial index; the fifteen-column `spawn_events` with `created_at` as text under the published grammar; the birth/tombstone shapes; the `expired|revoked` terminal vocabulary; the three chain indexes with the one-per-binding tombstone; all three append-only objects; the unique partial active-delegation index; the three markers and their CHECKs; the `SECURITY INVOKER`/`search_path` function; the RLS policy and the `REVOKE` from `anon, authenticated` leaving `service_role` out.

**What the migration is not.** It has never been through a PostgreSQL engine; the file says so, and the unit suite reads it as text. Every constraint, trigger, deferrability and RLS fact is a reading of DDL, not an observation. Operator checklist step 10 is the named, required pre-apply parse-and-execute check with the two B1 live assertions and the B2 refusal; it must be run on a disposable instance and recorded before any apply, and no green `npm test` may be reported as proving it.

---

## 12. What I could not verify

No database was contacted, so every SQL fact is a reading of DDL text and documented PostgreSQL semantics: the constraint and trigger behaviour, the deferred self-FK's commit-time check, the `23503`/`23514` codes, the RLS/REVOKE effect, and the function's rotation behaviour are unproven until the operator checklist's step 10 is run. `015` remains unapplied and bannered; I did not verify its application state against any environment, and the record says it has never been applied.

PostgREST's `23505` constraint-name shape (RV-1) is unverified. The retry loop depends on it: only an exact `se_chain_unique` name is retried, and an unrecoverable name is refused conservatively. I did not observe a live PostgREST. The timestamptz rendering that `renderTimestamp` and the completion comparison consume was likewise not observed; an unexpected rendering would fail closed (a mismatch or a 500), not verify wrongly.

The SUN counter's wire byte order (RV-2) and the NIP-01 `JSON.stringify` equivalence with the signing step (G2c RV-4) remain unverified. The latter now affects only the card arm, which has no production caller; the former is contained by keeping the client floor separate from the daemon's.

No real tag or hardware was used; the card tests are `cmac.ts`-generated fixtures. `satnamd` is deferred and out of this repository; its reader of `delegated_authority` remains unbuilt, so RV-4 (external writers) is unchanged. `check-invariants.mjs` was not run because it is fail-open here; S1/S2/S5/S6/S11 were read by hand and are recorded in §10. I did not run a build (`npm run build`); `npm run lint` and the full test suite are my executed evidence, and the change adds no bundler-facing surface beyond what those cover.

I could not verify the production deployment posture, and I make no claim that anything is deployed, enabled, or live. The design's own limits stand: the device clock is not defended, the card is not load-bearing until the FROST share lands, and the credential's window bounds the artefact's age, not the authority's liveness after issuance.

---

## 13. Conditions that must be met before QA closes the change-group

These are close-out conditions, not a reopening of any design gate. Each names the artefact and the verification.

1. **Correct the birth-sequence record, and name the recovery for a proof-read failure.** Either move `readBirthProof` before the activation (which would make the recorded order true and leave a repairable suspended-plus-birth state on failure), or keep the code order and correct the commit message/WP-D record to state the actual order and add a named operator path to re-export the proof for an active, born binding. Add a test that injects a proof failure and asserts the resulting state and the documented recovery. Owner: Engineering Lead → Implementation. Verified by the code order, the corrected record, and the test.

2. **Validate `relay_hints` against the published grammar before the binding insert.** Use `^wss://[\x21-\x7E]{1,2048}$`, case-sensitive, per entry, plus an array-count bound, in both `bot_bind` and (for `relay_url`) the delegation path where applicable; add negative tests for an uppercase scheme, a control character, an over-length entry and an over-count array, and assert no binding row is written on each refusal. Owner: Implementation. Verified by the four tests and `businessWrites` remaining empty.

3. **Make the prepare-mode statement precise and its test complete.** State "no authority row, no bot-action rate-limit record and no credential" rather than "writes nothing at all", and note the two preamble writes common to every authenticated request. Extend the prepare test to assert that no `rate_limits` row under `register-identity:bot` is inserted. Owner: Implementation. Verified by the revised sentence and the assertion.

4. **Name the operator action for the activated-without-grant prefix.** Either add a completion transition for `(birth exists, status = active, grant missing)` or document a runbook that inserts the grant through the service-role path, and add a detection test. Owner: Engineering Lead. Verified by the document and the test.

5. **Correct the two WP-C closure records.** C-WPC-1: the design amendment publishes the 32-hex `cmac` grammar and the code comment already names the deviation; Engineering Lead acknowledgement still owed. C-WPC-2: the closure record states C1 is satisfied by the runtime refusal and the arity assertions, and records that a test-file `@ts-expect-error` is not executed evidence until a tsconfig includes the tests. Owner: Engineering Lead (acknowledgement), Security (record correction, this verdict). Verified by the amended design and the corrected record.

6. **Carry the four Info findings into the close-out record** (SEC-G2-BM-55 to -58) with owners, and record the R1–R4 status: R1's effective behaviour is enforced by the credential verifier's equality check (the design's 3d text remains to be revised by the Engineering Lead); R2's two stale Tier 1 lines remain in `09` (documentary, not code); R3's remedy sentence is corrected in the migration comment; R4's prepare read breadth is stated in the code comment. None blocks QA; each must not be lost.

7. **Do not report the migration as verified.** No close-out text may say the constraints, triggers, deferrability, RLS or the withdrawal refusal are proven until operator checklist step 10 has been run on a disposable PostgreSQL instance and the observed SQLSTATEs recorded. `015` stays unapplied and `010`'s banner stays in place.

---

## 14. Required output format

**Objective.** Execute G4, the post-implementation security review the founder required before QA: read the committed diff `fb72356..7d744f9`, test the implementation against the approved design, verify the `bot_authorize` authorisation surface, the birth sequence, the completion path, the new fail-closed codes, the card arm and the Tier 2 map, acknowledge or reject the two WP-C corrections, read the migration in full, check the diff for secrets and the five hand-checkable invariants, and return one verdict with conditions for close-out.

**Inputs used.** The Company OS authority set read first in the mandated order (`AGENTS.md`, `agents/engineering/security-agent.md`, `context/security/agent-and-skill-security-policy.md`, `context/security/production-change-policy.md`, `security/findings-ledger.md`); the governing plan documents read in full (`09`, `13`, `11`, `16`, `18`, `17`, `02`, `06`, `12`, `14`); the full diff and the changed source files read in full where dense; `database/migrations/010_bot_identity_and_delegation.sql` regions 150–264; `database/migrations/015_bot_lineage_and_expiry.sql` in full; `tsconfig.json`; `package.json`; `netlify/functions/_lib/rate-limit.ts`; `netlify/functions/_lib/nip98-replay.ts`; `src/lib/nfc/cmac.ts`; the change-group's test files (every test name read, with the bodies read in full for the authorisation surface, the birth sequence, the completion path, the delegated path and the migration header); the WP-C and WP-D checkpoints; and my own executions of the focused security battery, the full suite and `npm run lint`.

**What I found, drafted or changed.** Found: the code implements the design's security properties in substance; `bot_authorize` enforces NIP-98, the rate limit, the role, the row-sourced issuer, the recomputed-digest comparison, issuer equality, signature verification and dead-row refusal in a fail-closed order, and its prepare mode performs no authority write, no bot-action rate-limit record and no mint; the birth sequence cannot produce live authority without a birth event, but the proof read is after activation and grant rather than before it, and the commit message asserts the wrong order; the completion path compares all five design fields and writes nothing on a mismatch, but one activated-without-grant prefix is unrecoverable by retry; the five named fail-closed codes are genuinely fail-closed and non-leaky; `authorizeDelegatedRequest` has no production caller, `verifyOperationSignature` is not on any authorisation path, and the Tier 2 map is as claimed (with the precision that the card rule is a design-plus-grep boundary, not a runtime classifier); the two WP-C corrections are both correct and are acknowledged, with the C-WPC-2 record requiring correction; the migration matches amendment `18` and amendment `16`, no `008`–`011` was touched, and `015` remains unapplied; no secrets or PII were added; S1/S2/S5/S6/S11 hold by reading. Drafted: this verdict and the checkpoint update. Changed: nothing in the repository's code, migrations, tests or configuration.

**Assumptions and conflicts.** One dispatch premise conflicts with the tree: the proof read is after activation and grant, not between the append and the activation, and the commit message asserts yet another order — I have recorded the actual order rather than reconciling it silently. The design's 3d text still lacks the equality/future-bound revision that the credential verifier enforces, so a reader of `09` alone would see the older rule; this is the carried R1, and the effective code is the stricter one. "Prepare writes nothing" is true of authority state and false of the two preamble writes every authenticated request performs; the verdict states the precise version. The card arm's Tier 2 boundary is a rule plus a grep test, not a classifier; the design says so and the code does not claim otherwise.

**Claims requiring verification.** The SQL facts in §12 remain `[REQUIRES VERIFICATION]` until operator checklist step 10 is run. PostgREST's error shape and timestamptz rendering, the SUN counter byte order, the NIP-01 serialisation equivalence, and the absence of external writers to `delegated_authority` remain the design's RVs. No claim in this verdict depends on a model's memory; every code claim carries a path and line, and every executed claim is from my own run at the reviewed HEAD.

**Risks, blockers or dependencies.** No open Critical or High finding. The residual risks are the availability/evidence gap at the proof read, the validation-order defect that can produce a 500 after an inert write, and the operator dependence for the activated-without-grant state; all three are bounded, fail-closed and conditioned above. `015` remains blocked on `010`'s banner and is unproven on any engine; the `delegated` rung remains blocked on the token refusal; the card remains not load-bearing until the FROST share; Tier 1 remains ungated in this change-group by the founder's own decision. The security service itself is unwired on the sign path, which is a scope fact and not a defect.

**Recommended next action.** Close the change-group through QA with conditions 1–7 carried as named close-out items. Fix condition 2 in the same pass if the implementation window allows, because it is a small validation-order change that removes two 500 classes; correct conditions 1, 3 and 5 as record work; carry 4 and 6 to the Engineering Lead. Do not apply `015`, do not lift any banner, and do not describe the migration as verified until the operator checklist step 10 is recorded.

**Founder approval required: No** for this verdict. The conditions are engineering and QA actions within the already-approved change-group. Founder approval becomes required only if the team elects to accept, rather than fix, condition 2 (the write-path validation order) or condition 4 (the unrecoverable active-without-grant prefix); in that case the residual must be put to the founder in writing with its consequence, and the standing prohibitions — `015` unapplied, `010`'s banner in place, no production contact — remain in force either way.

---

## 15. Lesson candidates (staged inline, not written to any ledger)

**2026-10-21 — A commit message is evidence and can be wrong.** The WP-D message asserted "append, prove, activate, grant"; the code appends, activates, grants, and then proves. A post-implementation gate must read the order from the source, not from the message that describes it, and a mismatch is itself a record defect even when the code is safe. Source: satnam G4, SEC-G2-BM-51.

**2026-10-21 — "Writes nothing" must name its universe.** A read-only authority mode can still cause the per-request preamble writes (shared rate-limit counter, NIP-98 replay row). State "no authority state, no budget record, no credential" and test exactly that; an absolute sentence invites a true-but-misleading closure claim. Source: satnam G4, SEC-G2-BM-53.

**2026-10-21 — A validation grammar on the write path must be the grammar the hasher enforces, or the failure lands after the write.** The server's lenient `wss://` regex admitted values the canonicaliser refuses, so the insert succeeded and the hash threw. When one component hashes what another validates, validate with the hasher's grammar before the first write. Source: satnam G4, SEC-G2-BM-52.

**2026-10-21 — A completion path that refuses an active row cannot repair an active row with a missing child write.** The five-field comparison covers the draft, not every later prefix; if the sequence can stop after activation and before the grant, the retry refuses the very state it should finish. Enumerate the post-activation prefixes, not only the draft. Source: satnam G4, SEC-G2-BM-54.

**2026-10-21 — A test whose name claims more than its assertions is a record defect.** The prepare test was named "writes no row and records no rate-limit event" while its helper excluded the rate-limit table from the assertion. The name is what a later reader trusts; make the assertion match it or rename the test. Source: satnam G4, SEC-G2-BM-53.

---

*Path created by this task: `C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\10-october\22-plan-bot-mother-lineage-expiry-build\19-security-implementation-verdict.md`. Checkpoint: `checkpoint-security-g4-2026-10-21.md` in the same folder, created before the first command and updated at each step. No other file was written; no code change, commit, push, branch switch, database, relay, `.env` or credential contact was made. My own executions: focused security battery 7 files / 260 tests passed; full suite 78 files passed / 1 skipped, 2,076 tests passed / 3 skipped; `npm run lint` exit 0.*

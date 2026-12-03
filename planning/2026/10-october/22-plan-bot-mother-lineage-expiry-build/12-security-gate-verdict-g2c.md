---
type: review
date: 2026-10-21
project: satnam-v0.2
status: complete
gate: G2c — security gate before Implementation (G3)
role: security-agent
plan_id: 22-plan-bot-mother-lineage-expiry-build
verdict: APPROVE-WITH-CONDITIONS
supersedes: none — supplements 02-security-design-verdict.md and 06-security-design-verdict-g2b.md
tags: [bot-mother, spawn-log, lineage, expiry, delegated-authority, credential-envelope, device-custody, bunker, assurance-ladder, migration-015, pin-gate, ntag424, security-verdict, satnam-v0.2]
---

# Security Gate Verdict — G2c

**Verdict: APPROVE-WITH-CONDITIONS — all eleven K conditions and all three High findings are genuinely closed and the D-1 fourth path is the right construction, but the credential's validity window and statuses are not issuer-signed, C-6 has not been scoped to the founder's Tier 2 and leaves a real gap between the tiers, and four implementation-level gaps remain; Implementation may not open until the six conditions in §6 are met.**

This is a design review. No code was written, no migration was created or applied, no database, relay, `.env` file or credential was contacted, no branch or commit was created, and no process was spawned. Commit SHAs created by this task: **none**.

---

## 1. What I assessed, and how

The assessed artefact is `09-design-final-engineering-lead.md` (1,471 lines, read in full), governed by `11-founder-decision-tap-tiers-and-scope-clarification.md` (68 lines, read in full). I checked my own conditions in `06-security-design-verdict-g2b.md` (414 lines, read in full) one at a time, and I checked the design's factual claims against the files it cites rather than accepting its citations.

I verified, myself, in this session:

1. The PIN gate's lockout ordering, token-oracle path, verifier/key identity, and attempt-state persistence (`pin-gate.ts`, 349 lines, read in full).
2. The SUN verifier's optional counter store, the lenient decoder, and `verifyOperationSignature`'s embedded key (`ntag424.ts`, regions 100–459, read in full).
3. Both hardcoded vault directory lists, `storeOtsReceipt`, `deriveNfcWrappingKey`, the NFC unlock path, `Vault.path`, `storeNfcKey`, and the pairing getter's seven-field return (`vault.ts`, cited regions, read in full).
4. The NIP-98 gate, `requireActiveGuardianOrSteward`, the action allowlist, `bot_bind`'s role restriction and grant write, and `bot_delegate`'s token refusal and insert (`register-identity.ts`, regions 320–499 and 755–1014, read in full).
5. The `nostr_identity_bindings` and `delegated_authority` columns, the non-unique active index, and `role_grants.granted_by_pubkey` (`010`, lines 130–359, read in full).
6. The bunker's `requestedKinds[0]` check and the two optional-scope skips (`bunker.ts`, regions 140–249, read in full); the twice-spelled error union (`presence.ts`, 55–84).
7. `verifyAttestationBinding`'s structural-only check (`nip03.ts`, 60–100); the three append-only objects in `014` (full).
8. The pinned bunker tests (`tests/lib/nip46-bunker.test.ts`, 190–279) and `package.json` (full).
9. The prior revision's `spawn_events` DDL, its `'suspended'` terminal vocabulary, its pair tombstone index, and its `anchored` test bullet (`05`, regions 125–244 and 600–719).

I did not accept a single assertion of closure from the designer. Where a claim did not survive the check, it is recorded in §4 and reflected in the condition table in §6.

---

## 2. K1–K11, condition by condition

**Summary: eleven closed, none open, one (K9) closed in substance with a wrong cross-reference, and one (K7) carrying an internal contradiction that does not reopen it.** The claim in the design's §9 and in G1c's self-report that all eleven are closed is substantially true. I tested it and it holds.

| # | Condition | State | What I verified |
|---|---|---|---|
| K1 | Row hash states `prev_hash` and the domain tag | **CLOSED** | §8.4 publishes `SHA-256(domain_tag || ascii(prev_hash) || canonical_json)`; §8.6 states coverage; tests 1–3 prove dependency and tamper |
| K2 | `anchored` fail-closed | **CLOSED** | Rung deleted; `seam_anchor` and `seam_share_commitment` non-null refused; tests 1–4 |
| K3 | `suspended` not terminal | **CLOSED** | Removed from vocabulary and sweep; one-per-binding index; tests 1–4 |
| K4 | Empty kind set malformed | **CLOSED as worded** | Strict condition vocabulary; attenuation refuses empty; tests 1–4. The null case is SEC-G2-BM-41 |
| K5 | Verifier requires an assurance level | **CLOSED** | `options` and `requiredAuthorisation` required; discriminated union; tests 1–4 |
| K6 | `ots` in both lists and backup round trip | **CLOSED** | Both literals verified at `vault.ts:636`/`:1047`; test 1–3 |
| K7 | Five precision corrections | **CLOSED** | Items 1, 2, 3, 5 delivered; item 4 delivered but contradicts §11.3/§11.5 (SEC-G2-BM-44) |
| K8 | `spec` closed set enumerated | **CLOSED** | Ten keys at §8.4; equality test |
| K9 | Ceremony commitment in an immutable carrier | **CLOSED in substance** | Sentence is in §13's ceremony row; K9's own §12/§7.11 references are wrong (SEC-G2-BM-45) |
| K10 | D-2 schema-enforced and distinguishable | **CLOSED** | Unique partial index, markers, atomic function, required reason, mint refuses ambiguity, honest restatement. One CHECK is weaker than its comment (SEC-G2-BM-43) |
| K11 | Two qualifiers in the acceptance table | **CLOSED** | Both bullets in §12.1, adjacent to the table |

### K1 — closed

The formula is published in full, and the byte order is stated: tag, then predecessor, then payload. The concatenation is unambiguous for the reason given (the tag ends at `0x00`; `prev_hash` is exactly 64 ASCII bytes; the payload's length is implicit). `prev_hash` is expressly outside the payload, which is what lets a writer hash before it knows `seq`. The three tests are the right three: identical payloads with different predecessors must differ, a tampered predecessor must fail recomputation, and the DDL comment and verifier string must match the design token for token. §8.6 correctly states that `row_hash` covers `prev_hash` and the eleven members but not `spec` bytes.

The one residual is not a reopening: the genesis predecessor value (the zero sentinel) is not restated in §8.4. It survives in `05` §1.4 and `05:624` as "the zero sentinel", but §8 says an implementer needs neither `01` nor `05`. Recorded as SEC-G2-BM-46, Low.

### K2 — closed, by removal

The word `anchored` no longer names a rung. I searched the design: it appears only in the narrative of what was deleted, in the K2 test description, and in the deferred anchor axis (`anchor: 'none' | 'structural' | 'confirmed'`). The deferred axis is a second return value, not an ordered rung, which is the construction I recommended at G2b. `seam_anchor` and `seam_share_commitment` are refused as `authority-credential-malformed` when non-null in `cred_version: 1`, and the K2 tests cover a credential with no signature arms carrying a well-formed but unrelated kind:1040 id. The grep assertion that `verifyAttestationBinding` is not imported by `src/lib/authority/` is the right guard, and I verified the function is structural only (`nip03.ts:75-91`): no signature check, no proof parse, no block height.

One documentary trap remains: the surviving `05` §10 test plan still contains "`anchored` requires a structurally valid kind:1040 reference" (`05:719`), and the design's diff plan describes `tests/lib/authority/credential.test.ts` as "As `05` §10, extended" without deleting that bullet. The design governs and the bullet is superseded, but a G3 implementer reading the test plan as carried could reintroduce the rung. Recorded as part of SEC-G2-BM-48, Low.

### K3 — closed, and stronger than the condition asked

Three edits, all present: the vocabulary becomes `expired | revoked`; the sweep's terminal set skips `suspended`; the tombstone index becomes `UNIQUE (binding_id) WHERE event_type = 'tombstone'`. The third goes beyond K3 and closes the adjacent case K3 did not name — an expiry followed by a revocation writing two deaths. I verified the prior revision's vocabulary did include `'suspended'` and its index was the pair (`05:205-207`, `:219-220`), so the change is real and not a restatement.

The tests are the right sequence: birth → suspend → reinstate yields zero tombstones and the binding still signs; birth → revoke yields one; birth → expire → revoke yields one and the second sweep writes nothing; a direct `'suspended'` tombstone insert is refused. The second sweep "writes nothing" is an observable behaviour that pins the implementation; the design does not say whether the sweep pre-checks for an existing tombstone or catches the unique violation. That is an implementation choice with a pinned outcome, not an ambiguity that changes the security property. I do not raise it.

One adjacent case is unreachable and should be named when a writer exists: an expired binding whose `expires_at` is later extended would produce a life-after-death, because the one-per-binding index records the first death. No extension writer exists in this change-group, so it is not reachable today. I record it as a residual, not a finding.

### K4 — closed as worded; the null analogue is not

The empty conditions string is refused, the condition vocabulary is the three-member strict set, and `verifyAttenuation` never sees an empty child set. The reasoning is correct and better than "safe": the repository's own library treats the empty set as the widest value (`nip26/verify.ts:169`, `nip98/verify.ts:228`), so refusing it removes the contradiction rather than picking a side. The tests cover no `kind=` term, an empty child against a non-empty parent, an empty parent, and an unknown condition.

The adjacent case is `deleg_allowed_kinds: null` on a delegation credential. It is a nullable member in the credential type, the sequence's 3k says `kind not in credential.deleg_allowed_kinds` without a null rule, and 3i/3d skip null death dates. A natural implementation using an optional chain would skip the kind check — the same class of fail-open K4 was written to remove. This is SEC-G2-BM-41, Medium, and it is a condition.

### K5 — closed

`verifyCredential(parsed, options)` with `options` required and `requiredAuthorisation` required is the right shape: a call without options does not compile. The discriminated union is correct. The bunker requires `issuer-bound`, which is the right requirement for a delegation credential, and `delegated` rises by changing one constant when tokens exist. The four tests cover a `self` credential under an `issuer-bound` requirement, a missing options object, an `issuer-bound` credential under a `delegated` requirement, and a `delegated` credential under its own requirement.

### K6 — closed

I verified the two lists are the identical nine elements with no `'ots'` (`vault.ts:636`, `:1047`) and that `storeOtsReceipt` writes `ots/{eventId}.json` (`:1005`). The test is the right one: store a receipt, export, import into a fresh vault, read it back deep-equal; grep both lists; keep the credential round trip in the same file so it cannot silently regress. Two words, one file, no dependency.

### K7 — closed; item 4 contradicts two prohibition sentences

Items 1, 2, 3 and 5 are delivered exactly as the condition asked: the dead ten-year term is gone and `not_after` is clamped to the death dates; the relay grammar is printable ASCII; `cred_digest` is labelled an integrity check; the objective sentence is performed in §1.5 rather than asserted. Item 4 is delivered on the delegated path by construction — the array does not exist — and on the five-argument path by a required multi-kind refusal test.

But §11.3 says `authorizeRequest` "keeps its … behaviour", and §11.5 says "Must not change `authorizeRequest`'s behaviour". Item 4 requires exactly that change for a two-element array containing a non-delegated kind. The pinned empty-array test still passes under `.every()` (an empty array is vacuously every), so no pinned expectation breaks; the contradiction is in the prohibition's wording, not in the test outcome. Recorded as SEC-G2-BM-44, Low: say "must not change the pinned behaviour" and name the multi-kind tightening as the one permitted change.

### K8 — closed

The ten keys are enumerated in the governing document, with a worked example, and the test requires equality in both directions against the write-path allowlist. A set difference in either direction fails. This is what G2b's C7 partial needed.

### K9 — closed in substance, wrong cross-references

The sentence is present, in the ceremony row of the deferrals table: "The commitment must live in an immutable carrier — a kind:1040 content or a non-replaceable kind anchored by one, never a parameterised-replaceable kind." That binds the deferred design. The condition is met.

The references are wrong. K9 says "§12's ceremony row" and "QA reads §12"; the ceremony row is in §13, and §12 is the test plan. K2 says the two-axis split is "named in §12"; it is in §13. §7.11's `seam_ceremony` row says "Ceremony seam (§12)"; the deferral row is §13. A QA reader following K9 literally will read the test plan and find no sentence, then either fail a delivered condition or mark it missing. Recorded as SEC-G2-BM-45, Low.

### K10 — closed; one CHECK does not fire in the case its comment describes

The four required properties are delivered: a partial unique index on `(group_id, delegatee_pubkey) WHERE status = 'active'`; a distinguishable marker (`revocation_reason` with a closed vocabulary, plus `superseded_by`/`superseded_at`); an atomic `SECURITY INVOKER` function with `FOR UPDATE`; a mint that refuses `ambiguous-delegation` rather than choosing. The restatement of what the mechanism can actually deliver — a device accepts the superseded credential until `not_after`, and refuses it after a refresh — is the honest correction G2b asked for, and it is better than the original test wording.

One defect in the DDL intent: `da_superseded_by_iff_superseded` is `CHECK ((revocation_reason = 'superseded') = (superseded_by IS NOT NULL))`. In Postgres a CHECK passes when the expression is TRUE **or NULL**. When `revocation_reason` is NULL, the left side is NULL and the whole comparison is NULL, so a row with `superseded_by` set and no reason passes — the exact shape the comment says is forbidden. This is SEC-G2-BM-43, Low; the function always writes a reason, so the path is correct and the constraint is weaker than declared, not a bypass of the active-row index. The declared `ON DELETE SET NULL` on `superseded_by` also conflicts with `da_superseded_at_iff_superseded_by`: a delete of the successor would clear one column and leave the other, so the delete fails rather than nulling. That is fail-closed, but the declared action is not the effective one.

### K11 — closed

Both qualifiers are in §12.1, immediately below the table and labelled as required there: "exact" is exact with respect to a local clock the design does not defend; and neither predicate has a production call site, so criteria 1–6 are proven by unit tests of a function the signing path does not yet call. The second qualifier is true and I verified it: `authorizeRequest` has nine calls, all in `tests/lib/nip46-bunker.test.ts:195-267`, and the design adds no caller for `authorizeDelegatedRequest`.

---

## 3. The three High findings from G2b

All three are genuinely closed, not reworded. I checked the mechanism, not the assertion.

**SEC-G2-BM-20 — the digest formula omitted `prev_hash`. CLOSED.** §8.4 publishes the composition in full: `SHA-256(domain_tag("spawn-row", row_version) || ascii(prev_hash) || utf8(canonical_json(row_payload)))`. It states that `prev_hash` enters between the tag and the payload and nowhere else, that it is ASCII and exactly 64 lowercase-hex bytes, and that it is not in the payload. §8.6 states what `row_hash` covers. The K1 tests are the two that make the chain commitment provable rather than declared: identical payloads with different predecessors must produce different hashes, and a tampered predecessor must fail the row's own recomputation. This is a fix to the construction, not a sentence added next to a broken one. The only residual is the genesis sentinel (SEC-G2-BM-46).

**SEC-G2-BM-21 — `anchored` was reachable without `delegated`. CLOSED by removal.** The rung is deleted, not reordered and not gated. The vocabulary is `self`, `issuer-bound`, `delegated`; `delegated` is defined as `issuer-bound` plus the token arms, and the verifier computes `issuer-bound` first, so a credential with no issuer signature cannot reach `delegated` whatever its token says. `seam_anchor` non-null is refused until the anchor work lands, which removes the second half of the finding (SEC-G2-BM-22) from the shipped surface as well. This is stronger than the condition's two permitted routes, and it is the route I recommended.

**SEC-G2-BM-23 — `suspended` was terminal, so a reinstate wrote a permanent false death. CLOSED.** `'suspended'` leaves the vocabulary and the sweep's terminal set; a suspended binding is skipped whether or not it was born; the tombstone index becomes one per binding, so an expiry-then-revocation cannot write a second death either. The tests pin the exact sequence (suspend → reinstate → zero tombstones → revoke → one). The change is real: I verified the prior revision admitted `'suspended'` and used the pair index.

---

## 4. Findings ledger

The series continues from SEC-G2-BM-37. Identifiers are plan-local. No ledger was written.

### SEC-G2-BM-38 — High — the credential's validity window and statuses are not issuer-signed, so `issuer-bound`'s currency claim is unsupported

*Evidence.* The commitment has nine members: `binding_expires_at`, `binding_ref`, `commit_version`, `deleg_allowed_kinds`, `deleg_expires_at`, `deleg_ref`, `group_id`, `role`, `subject_pubkey` (§3.2). §8.6 states that `commitment_digest` "does not cover `issued_at`; statuses; every other credential member". §8.5 states that `cred_digest` is an unkeyed integrity check at every rung. The verifier's 3d checks `not_after <= issued_at + W` and `not_after <= binding_expires_at` / `deleg_expires_at`; `issued_at` and `not_after` are both device-held credential members, and only the two death dates are inside the issuer's signature. The credential's `binding_status` and `deleg_status` are checked by 3e and 3h, and both are outside the commitment.

*What breaks if this ships as written.* A device, or anyone who can write the credential record, can set `issued_at` and `not_after` to any pair that satisfies `not_after <= issued_at + W` and does not exceed the signed death dates — for example, `issued_at` in the past and `not_after` at the delegation's expiry — and can set both statuses to `active`. `verifyCredential` will return `issuer-bound`, because the nine signed facts are untouched. The `W = 24 h` bound on revocation lag (§5.1) is therefore a bound on an honest device's self-restraint, not a property of the artefact; and a peer verifying offline cannot distinguish a credential the server minted from one the device refreshed itself. The design's §8.6 acknowledges the omission but calls the fields "server assertions inside a window" — the window is not server-asserted. §3.5 item 5 says "That the credential is current. The window bounds that", which is the over-claim.

*Why it matters even under device custody.* The design's assumption "the device honours its own credential store" (§14.1) covers the *signer's* own decision, and a compromised device bypasses everything anyway. It does not cover the *peer* for whom `issuer-bound` is said to be "checkable offline with no server and no relay" (§3.4). For that peer, the window and the statuses are self-declarations. The credential envelope's purpose (C-5) is to be believed by parties who trust neither Satnam nor a relay; this is the one part of it that is not.

*Condition.* C-G2c-1 in §6.

### SEC-G2-BM-39 — High — C-6 is not scoped to Tier 2, and the gap between the tiers is open

*Evidence.* The founder's decision (`11` Part 1) defines Tier 2 as "anything that moves money, changes authority, or writes to the spawn log", with tap and PIN; Tier 1 as routine signing inside a pre-approved mandate, enforced server-side by the daemon, with no tap; and leaves as never holding a card. Part 2 says the design's per-event statement "is true only of Tier 2" and that "the acceptance criteria and the C-6 description must be read as scoped to high-consequence signing, with Tier 1 explicitly out of this change-group."

The design's C-6 has no tier branch. Every `authorizeDelegatedRequest` call reaches 3p–3r and requires a card; there is no kind-based, value-based or approval-policy classifier anywhere in §7. §7.11 states "One tap and one PIN per event. A bot cannot sign unattended under this design" — the exact statement the founder says is true only of Tier 2. The schema's default delegation kind set is 1, 4 and 42 (`010:216`), and `bot_delegate` accepts any non-empty integer set; those are routine events, not money, authority changes or spawn-log writes. The three Tier 2 categories the founder names are not gated by C-6: money is `satnamd` (deferred, out of repo); authority changes are `bot_bind`, `bot_delegate`, `bot_authorize` and the sweep, all server-side NIP-98 + role actions with no card arm; spawn-log writes are server-side. And §12.1 states that `authorizeDelegatedRequest` is "wired to nothing in this change-group".

*What breaks if this ships as written.* The card is applied to the acts the founder classified as Tier 1 and is absent from the acts he classified as Tier 2. A leaf — an offspring — never holds a card by the founder's rule, so it cannot pass 3p and has no path through the gate at all; its only possible signing path is outside the gate. Tier 1 has no mandate enforcement in this change-group because the daemon is deferred. The result is the gap the question asks about, in its exact form: **an act that is neither high-consequence enough for the card nor covered by a mandate can be signed with no gate at all.** Today that is every routine signing act, and every leaf act by construction. The design discloses that the only predicate has no caller (§12.1), but disclosure is not a scope decision, and §7.11 asserts the opposite of the governing decision.

*Condition.* C-G2c-2 in §6.

### SEC-G2-BM-40 — Medium — `bot_authorize` step 5 cannot be implemented as written, and the new action omits the bot-action rate limit

*Evidence.* The request carries `group_id`, `subject_pubkey`, `delegation_id?`, `commitment_digest` and `issuer_signature` — no `issuer_pubkey` (§3.3). The commitment does not contain `issuer_pubkey`; §3.2 says so explicitly ("`issuer_pubkey` is not inside the commitment"). Step 5 then says: "Require `pubkey === issuer_pubkey`, where `issuer_pubkey` is the recomputed commitment's issuer". The recomputed commitment has no issuer member, so the sentence cannot be executed as written. On the delegation half the source is unambiguous — `delegated_authority.delegator_pubkey`, which `bot_delegate` writes from the authenticated caller (`register-identity.ts:990`) — and the design names it. On the binding half the design names "the authenticated birthing authority", but `nostr_identity_bindings` has no birthing-authority column (010:152-167). The fact exists in `role_grants.granted_by_pubkey` (`010:286`, written at `register-identity.ts:873`), and the design does not name it. Separately, step 3 says "the binding by `(pubkey, group_id)`" while steps 1 and 5 use `pubkey` for the authenticated caller; it must mean `subject_pubkey`, and the overloading is exactly the kind of ambiguity this design has otherwise removed. Most consequentially, step 3 loads the delegation by `id` and `group_id` but never requires `delegated_authority.delegatee_pubkey === subject_pubkey`: the commitment's `subject_pubkey` and `deleg_ref` are independent members, so a delegator who signs the mismatched pairing can obtain a credential whose `deleg_ref` names a delegation granted to key A while the credential authorises key B. The verifier cannot detect this offline, because the delegation row is not in the credential. Finally, `bot_authorize` does not call `checkBotActionRateLimit`, which both `bot_bind` (:769) and `bot_delegate` (:898) apply.

*What breaks if this ships as written.* An implementer must invent the issuer source. The natural fallback — set `issuer_pubkey` to the caller and compare the caller to itself — makes step 5 vacuous and lets any active guardian/steward of the group mint a binding-half `issuer-bound` credential naming themselves as the issuer. That credential cannot sign (3g refuses `deleg_ref === null`), so it is not a signing bypass, but it is an authority statement broader than D-1's "the delegator signs". The missing delegatee check is the more serious limb: it breaks the one invariant D-1 exists to establish — that the scope a credential carries is the scope the server granted to *this* subject. The authority granted is still within the delegator's power (they could delegate the same kinds to B directly), so it is a false-record and revocation-coupling defect rather than an escalation; but the row would name A while the credential authorises B, and a later revocation of A's delegation would revoke B's authority. The missing rate limit is a smaller, authenticated DoS/cost vector on a new authority write.

*Condition.* C-G2c-3 in §6.

### SEC-G2-BM-41 — Medium — a delegation credential with null `deleg_allowed_kinds` / `deleg_expires_at` has no stated behaviour, and the natural implementation skips the check

*Evidence.* The credential type permits null for `deleg_allowed_kinds`, `deleg_status` and `deleg_expires_at` (§8.5 rows 7, 10, 8). The sequence's 3g refuses only `deleg_ref === null`; 3h compares `deleg_status !== 'active'` (null refuses, correctly); 3i says "`deleg_expires_at` present and (`NaN` or past)" — a null is not present, so the check is skipped; 3d's inequality `not_after <= deleg_expires_at` is likewise skipped when the member is null. 3k says `signingRequest.kind not in credential.deleg_allowed_kinds` with no null rule; a TypeScript implementation using `credential.deleg_allowed_kinds?.includes(kind)` returns `undefined`, and `!undefined` is true → the throw, or, if written as a positive guard, the check is skipped. The strict parser's rules are per-member ("every member present, no member outside the closed set, every grammar"), not cross-member. The same gap exists for the signature arms: a credential with `issuer_pubkey` non-null and `issuer_signature` null parses, fails `issuer-bound`, and can still return `self` if "internally consistent" is not defined to forbid half an arm.

*What breaks if this ships as written.* A hand-edited or restored record — the exact shape §9 K5 contemplates — can carry a delegation credential with a null kind list and a null delegation expiry. On the signing path, the kind check is the only per-kind authorisation control after the credential check, and the null case can make it vanish; on the expiry side, the delegation's death date can vanish while `not_after` is extended to `binding_expires_at`. This is the same class as K4's empty-set defect, in a different spelling, and K4's own reasoning ("the empty set is the widest value under a naive test") applies verbatim.

*Condition.* C-G2c-4 in §6.

### SEC-G2-BM-42 — Medium — the card token is bound at verification but not at signing, and the ceremony-key handoff to the verifier is not designed

*Evidence.* `authorizeDelegatedRequest` returns `{ authorized: true }` (§7.5). The signing step is outside the function, and the return carries neither the `SigningRequest` nor a reference to it. The token is bound to the request at verification: the verifier parses the SUN, computes `event_hash` from the request, rebuilds the payload, and compares the HMAC (§7.4). But after `{ authorized: true }`, the caller holds the original request object and can pass a different event to the signer. The card ceremony's meaning is "the human authorised *this* event"; the type does not carry it. The design already uses a bundle on the input to make "you cannot call the delegated path without the card arm" a property of the type (§7.5); the same discipline is absent on the output.

A second half: PIN-4 says `ceremony_key` lives only in the gate instance; PIN-2 says `createOperationToken` requires a live key from a successful `verifyPin` in the same instance. The `CardAuthorizationVerifier` interface (§7.4) takes only the `CardAuthorization`, the `SigningRequest` and `subject_pubkey`; it does not show how the verifier obtains the gate instance that verified the PIN. The hook caches one gate per uid (`useNfc.tsx:159-166`), so the wiring is possible, but the design's diff plan does not name it. If the verifier constructs its own gate, every verification fails `card-verifier-unavailable` (fail-closed, not a bypass) — but C-6 cannot work end-to-end as designed.

*What breaks if this ships as written.* A caller bug can spend a valid card ceremony on event A and sign event B; the C6.3 test ("a token minted for event A cannot authorise event B") proves the verifier's payload binding, not the caller's use of the verified request. The ceremony-key handoff gap makes the "one gate" claim a wiring assumption rather than a design fact.

*Condition.* C-G2c-5 in §6.

### SEC-G2-BM-43 — Low — `da_superseded_by_iff_superseded` passes when `revocation_reason` is NULL

*Evidence.* `CHECK ((revocation_reason = 'superseded') = (superseded_by IS NOT NULL))` (§4.2). Postgres CHECK constraints pass on TRUE **or NULL**; with `revocation_reason` NULL the left operand is NULL, the comparison is NULL, and a row with `superseded_by` non-null and no reason is accepted. The comment says "only a replacement carries a successor". The function always writes a reason, so the ordinary path is correct; a direct SQL writer can produce the shape the constraint was written to forbid. Separately, `superseded_by uuid REFERENCES delegated_authority(id) ON DELETE SET NULL` would clear `superseded_by` while `superseded_at` remains, violating `da_superseded_at_iff_superseded_by`; the delete of a successor fails rather than nulling, which is fail-closed but not the declared action.

*Condition.* Non-blocking; fix in the same pass. Use `IS NOT DISTINCT FROM` or add `revocation_reason IS NOT NULL`; change the FK to `ON DELETE RESTRICT` or state the effective refusal.

### SEC-G2-BM-44 — Low — K7 item 4 requires a behaviour change that §11.3 and §11.5 forbid

*Evidence.* K7 item 4: QA runs "the multi-kind refusal test on `authorizeRequest` (which must now refuse a two-element array containing a non-delegated kind)". §11.3: "`authorizeRequest` keeps its five arguments and its behaviour". §11.5: "Must not change `authorizeRequest`'s behaviour or `tests/lib/nip46-bunker.test.ts`'s expectations." The pinned empty-array test (`[1], []` → authorized) still passes under `.every()`, so the intended change does not break the pinned expectation; the prohibition is simply wider than the intent.

*Condition.* Non-blocking; reword §11.5 to "must not change the pinned behaviour" and name the multi-kind tightening as the one permitted change.

### SEC-G2-BM-45 — Low — K2 and K9 point at §12 for material that is in §13

*Evidence.* K2: "the two-axis split … is named in §12 as the design for the version that implements anchoring" — it is in §13's anchor row. K9: "§12's ceremony row, and the seam description in §7.11's table entry for `seam_ceremony`, both carry the sentence" — the ceremony row is §13, and the §7.11 row says only "Ceremony seam (§12)". K9's test: "QA reads §12 and confirms the sentence is present" — §12 is the test plan and does not contain it. The substance is present in §13; the references are systematically off by one.

*Condition.* Non-blocking; correct the four references.

### SEC-G2-BM-46 — Low — three precision gaps in the commitment and the row hash

*Evidence.* (a) §3.2 says the three delegation facts are added "when `deleg_ref` is non-null", while §8.3 rule 1 says every member of the closed set is present and "absence is not null". The commitment must be stated as always nine members with nulls, not a conditional shape; otherwise the binding-half and delegation-half digests have different member sets and a third-party verifier cannot know which to rebuild. (b) The exact conversion from a `timestamptz` column (`binding_expires_at`, `deleg_expires_at`) to the timestamp grammar `^[0-9]{4}-…[.][0-9]{3}Z$` is not specified. Phase 1 and phase 2 must render identically or every commit returns `commitment-stale`; a Postgres text rendering with microseconds or an offset is outside the grammar. (c) The genesis `prev_hash` value is not restated in §8.4; `05` §1.4 and `05:624` carry "the zero sentinel", but §8 says an implementer needs neither `01` nor `05`.

*Condition.* Non-blocking; three sentences.

### SEC-G2-BM-47 — Low — PIN-5 separates the token key, not the verifier/KEK identity, and the design says both

*Evidence.* PIN-5 defines `ceremony_key = HMAC-SHA256(argon2id(pin, card_uid, …), ascii("satnam:pin-token-key:1"))`. The argon2id output is unchanged, so the stored verifier remains the raw 32 bytes; `deriveNfcWrappingKey` is the same function with the same salt and parameters (`vault.ts:423-428`), and the NFC unlock path uses the 32-byte value directly as the wrapping key (`:586-593`). §2.6 says C-6 "separates the token key from the wrapping key" — accurate. §7.8 says PIN-5 "closes §2.6's key reuse" — over-broad: the verifier/KEK identity remains, and only the third use (MAC) is separated. The honest-limit paragraph correctly says a vault reader can derive the token key; it does not say the verifier is still the KEK.

*Condition.* Non-blocking; say "closes the token-key reuse; the verifier/KEK identity remains and is the stage-two triage item". The founder's Part 4 sequencing already puts that triage after this change-group, so this is a wording correction, not a scope change.

### SEC-G2-BM-48 — Low — two documentary traps around superseded material

*Evidence.* (a) `verifyOperationSignature` remains exported and unmarked; the design records that it must never be an authorisation check, but adds no assertion that `src/lib/authority/` or `src/lib/nfc/card-authorization.ts` does not import it. K2's grep covers `verifyAttestationBinding` only. (b) `05` §10's credential test plan still contains "`anchored` requires a structurally valid kind:1040 reference" (`05:719`), and §11.2 describes `tests/lib/authority/credential.test.ts` as "As `05` §10, extended" without deleting that bullet. The design governs and the rung is deleted, but a G3 implementer could reintroduce the rung as a test name and then as code.

*Condition.* Non-blocking; add the non-import assertion and delete the 05 test bullet explicitly in the diff plan.

### SEC-G2-BM-49 — Low (carried from G2b) — two G2b findings remain open and unmentioned

*Evidence.* G2b's SEC-G2-BM-33 (the credential-deletion method has no caller, so deleting an nsec leaves the authority record and every backup copy) was marked "Folded into K7", but K7's five items do not include it and the design's §11.3 adds `deleteAuthorityCredential` with no call site. G2b's SEC-G2-BM-36 (the delivery path to a remote-custody subject's device) is also unmentioned. Both are Low/Info. The design's §6.4 records adjacent defects but not these.

*Condition.* Non-blocking; name the operator action or the `deleteNsec` change for -33, and state the local-custody assumption for -36.

### SEC-G2-BM-50 — Medium — PIN-6's card-UID regex breaks the pre-existing registration PIN path

*Evidence.* §7.8 PIN-6 requires `^[0-9a-f]{8,16}$` before the gate's `_storeVerifier` builds a path from `cardUid + '#verifier'` (`pin-gate.ts:269-275`). The only production call site of `setupPin` passes `vault:${derivedNpub}` (`AuthPage.tsx:653-655`), which is not hex. Applying PIN-6 to the gate's `config.cardUid` rejects it, so registration PIN setup — and therefore the stored verifier — fails. §2.4 says the `vault:` uid "remains valid for the pre-existing registration PIN and must not be accepted by the card verifier", but PIN-6 does not implement the distinction; it changes the gate method both paths use. This finding is numbered at the end of the series because it was found on the final pass; its severity is Medium.

*What breaks if this ships as written.* A functional regression in a production path (registration), in a change-group whose own no-regression discipline requires the pre-existing path to keep working. If the implementer "fixes" it by exempting any string starting with `vault:`, the exemption must still constrain the remainder — `^vault:[0-9a-f]{64}$`, not an arbitrary suffix — or the path-traversal protection PIN-6 exists to add is lost for that prefix.

*Condition.* C-G2c-6 in §6.

---

## 5. The seven determinations, answered

### 5.1 K1–K11 closure

Eleven closed, none open. The detailed assessment is §2. The designer's claim is substantially true; the two qualifications are K9's wrong cross-references (SEC-G2-BM-45) and K7's internal contradiction (SEC-G2-BM-44), neither of which reopens a condition. The three High findings are separately and genuinely closed (§3).

### 5.2 The three High findings

- **The digest formula's `prev_hash` composition is restated in full.** Yes: §8.4 gives the exact byte order and the ASCII encoding, and §8.6 gives the coverage. The formula is reproducible from the governing document. Closed.
- **The `anchored` rung is deleted entirely rather than reordered.** Yes: the vocabulary is `self`, `issuer-bound`, `delegated`; `delegated` is structurally dependent on `issuer-bound`; `seam_anchor` is refused until the anchor work lands. The deferred anchor axis is a separate return value, not a rung. Closed by removal.
- **`suspended` is removed from the terminal vocabulary so a reinstate cannot write a false death.** Yes: removed from `se_terminal_status_vocab` and from the sweep, and the tombstone index is one per binding. The tests pin suspend → reinstate → zero tombstones. Closed, and stronger than asked.

### 5.3 The D-1 fourth path as implemented

**Is `issuer-bound` genuinely stronger than `self`?** Yes. At `self` the verifier learns that the record parses and its unkeyed digest matches; at `issuer-bound` a specific key has signed a commitment over group, role, binding identity, binding expiry, subject, and (by the extension) the delegation's scope and expiry. The self-signature rule correctly refuses to award `issuer-bound` when `issuer_pubkey === subject_pubkey`; that refuses the inflation in the one place it would otherwise recur.

**Is it genuinely weaker than or equal to `delegated`?** Yes, by construction rather than by ordering. `delegated` is defined as `issuer-bound` plus the NIP-26 arms, the strict conditions parse, `issuer_pubkey === nip26_delegator_pubkey`, and the cross-plane consistency; the verifier computes `issuer-bound` first and cannot return `delegated` if it fails. A credential with a token but no issuer signature cannot reach `delegated`.

**Can a credential claim it without the server having constructed the commitment?** Offline, yes — and the design is right that this is not a forgery. `verifyCredential` recomputes the nine-member commitment from the credential's own members and verifies the signature; it has no way to know whether the server built those bytes or the issuer's device did. What the rung proves is "key K signed these facts", which is exactly what §3.4 says. The server-construction property is a *mint-path* control: step 4 recomputes from rows and refuses a mismatch, so a credential that reaches a device through `bot_authorize` was built from server rows. §3.5 item 2 states the analogous limit for the delegator-of-record link ("offline, `issuer_pubkey` is just a key"); it should add the construction limit in the same sentence. This is a one-sentence precision point, not a finding.

**Does the new `bot_authorize` action introduce an authorisation gap of the kind rejected at G2 in `bot_authority_snapshot`?** No. The G2 finding was an unauthorised *cross-tenant read* of authority metadata. `bot_authorize` is a *write*: NIP-98 first (`:439-445`), then `requireActiveGuardianOrSteward` on the exact `group_id`, then rows loaded by `(subject, group_id)` and `(delegation id, group_id)`, with no row content in a refusal. A caller outside the group is refused before any row load; a caller inside the group is entitled to the rows the credential carries. The narrower authorisation-precision gap is SEC-G2-BM-40: step 5's issuer source is unimplementable as written, and the binding-half check can be made vacuous by setting the issuer to the caller. That must be fixed, but it is not the G2 gap.

### 5.4 C-6 as narrowed, and the gap between the tiers

**Is the narrowing coherent as policy?** Yes. Tiering by consequence is the right model, and the subject rule is sound in principle: a durable branch can hold a card and sign unattended within a mandate; an ephemeral leaf should not need a tap to work, and its protection should be the scope of the mandate it inherits and the death of its authority at expiry.

**Does the design's C-6 correctly restrict itself to Tier 2?** No. It gates every delegated signing request, with no classifier, no approval-policy lookup, and no kind- or value-based distinction. Its default kinds (1, 4, 42) are routine. §7.11 asserts the per-event, no-unattended-signing model that the founder's decision says is true only of Tier 2. The design has not been amended for the governing decision.

**Does anything sit in the gap between the two tiers?** Yes, and it is the thing to look at hardest. The exact gap is:

1. **Tier 1 signing is ungated in this change-group.** The mandate is deferred to the daemon, and the only card-gated predicate is `authorizeDelegatedRequest`, which §12.1 says is wired to nothing. A routine signing act inside what will later be a mandate therefore has neither a card nor a mandate today.
2. **Every leaf act is in the gap by construction.** Leaves never hold a card (founder's rule). The design's delegated path requires a card at 3p–3r for every subject, including `role: offspring`. An offspring therefore cannot pass the only gate that exists; its only possible signing path is outside it. The design does not mention leaves, and its credential has no branch/leaf distinction in the card requirement.
3. **The founder's three Tier 2 categories are not card-gated by C-6.** Money is `satnamd` (deferred); authority changes are the server actions (`bot_bind`, `bot_delegate`, `bot_authorize`, the sweep) with NIP-98 + guardian/steward and no card; spawn-log writes are server-side. If the founder meant "anything that changes authority" literally, the design provides no card gate for any of them. If he meant "high-consequence *event signing*", then the set is empty in this change-group and C-6 is a mechanism awaiting a Tier 2 act — which is a legitimate scope, but it must be said.
4. **The card is applied to the wrong side of the boundary.** The acts C-6 actually gates are the routine events the founder classified as Tier 1. That is over-gating on the signing path and under-gating on the authority path.

This is not a request to rebuild C-6. The token construction, the strict SUN parser, the mandatory counter store, the PIN-path integrity requirements, and the nineteen codes are all sound. What is missing is a scope statement and, if the founder wants enforcement rather than a mechanism, a Tier 2 classifier and a caller. The condition is C-G2c-2.

### 5.5 The gate-built token payload

**Does the design actually build the payload from the event about to be authorised?** Yes. §7.3 defines `card_authz_payload` with `card_uid`, `event_hash`, `kind`, `operation`, `subject_pubkey`, `sun_counter`, `token_version`; `event_hash` is the NIP-01 id computed from the `SigningRequest`; the verifier's steps 4–5 compute it and rebuild the payload before calling `verifyOperationToken`. §7.4's `CardAuthorization` carries only `sun_message` and `operation_token` — no parsed uid, counter or event hash — so the caller cannot supply any of the gate's inputs.

**Does any path admit a caller-supplied payload?** Not as an authorisation. The mint API `createOperationToken(operationPayload)` remains payload-generic (PIN-2 removes the PIN but keeps the bytes), so a caller inside the process can mint a token over any payload; the verifier rebuilds the payload and a mismatch fails. The design's blanket sentence "The gate never accepts an `event_hash` as an input parameter" is true of the verifier and should be scoped to it. The real residual is SEC-G2-BM-42: the verified request is not carried into the signing step, so the ceremony binds to a claim about the event rather than to the act.

### 5.6 The seven-fact commitment

**Do the three added delegation facts create new exposure if signed?** No. They are `deleg_ref`, `deleg_allowed_kinds` and `deleg_expires_at`; the credential already carries the same values, and the commitment is ephemeral (returned in phase 1, recomputed in phase 2). Signing them *reduces* exposure: without `deleg_allowed_kinds`, a credential could carry any kind list under a valid issuer signature. The one nuance is that `deleg_allowed_kinds` is the row's list as the server read it, not a cryptographic condition the issuer imposed; §3.5 item 3 says exactly that, and since the delegator wrote the row through `bot_delegate`, the issuer is vouching for a list he supplied. The three facts are a sound refinement of D-1's four.

**Does the design state them precisely enough to implement?** Mostly. The member table gives type, nullability, source and purpose; the canonicaliser gives key order, array sorting and the grammars; the domain tag and version rule are exact. Three gaps, all Low (SEC-G2-BM-46): the "when `deleg_ref` is non-null" wording must become "nine members always, with nulls"; the `timestamptz` → ISO-3 rendering must be stated so phase 1 and phase 2 agree; and the genesis `prev_hash` sentinel should be restated. There is also a role-grammar edge: the commitment's `role` is `adult | offspring`, while `nostr_identity_bindings.role` admits `guardian | steward`; `bot_bind` restricts bot rows to `adult | offspring` (`register-identity.ts:303`, `:792`), so the only way to hit the edge is a hand-inserted row, which the canonicaliser will refuse — fail-closed, but worth one sentence.

**What the seven facts do not cover is the exposure.** The commitment omits `issued_at` and the two statuses, which are the members the window and the status checks depend on. That is SEC-G2-BM-38, High. The answer to "does the seven-fact commitment create exposure" is therefore: the seven are sound; the omission is the problem.

### 5.7 What the design asserts about the pre-existing NFC and PIN modules

**`verifyOperationSignature` verifies a key embedded in the signature — accurate.** I read `ntag424.ts:344-369`: it parses `curve`, `publicKey` and `signature` from the same JSON blob and verifies the operation hash against the embedded key. Anyone can generate a keypair, sign the hash, and embed their own public key. It proves self-consistency, not authorisation. C-6 does not use it, and the design says so. It remains exported and unmarked; add a non-import assertion for the new modules (SEC-G2-BM-48). It does not block C-6.

**The stored PIN verifier is byte-identical to the vault wrapping key — accurate.** `PinGate._deriveVerifier` is `argon2id(utf8(pin), utf8(cardUid), {t:3, m:65536, p:4, dkLen:32})` (`pin-gate.ts:238-245`); `_deriveKey` returns it unchanged; `deriveNfcWrappingKey` is the same function with the same parameters (`vault.ts:423-428`), and the NFC unlock path uses the 32-byte value directly as the wrapping key (`:586-593`). PIN-5 separates the *token* key with an HMAC label; it does not separate the stored verifier from the KEK. The design's honest-limit paragraph correctly says a vault reader can derive the token key; it does not say the verifier/KEK identity remains. That is SEC-G2-BM-47, Low. It does not block C-6 as scoped: the PIN's claim is "a factor against a device thief who cannot unlock the vault", and a thief who cannot unlock cannot read the verifier. The founder's stage-two triage is the right home for the remaining identity, and the design has now established the fact the triage needs.

**The token function has no consumer — accurate.** `createOperationToken` is defined at `pin-gate.ts:176`, wrapped at `useNfc.tsx:235-243`, exported at `:404`, and called nowhere. C-6 builds the first consumer, `card-authorization.ts`, which calls `verifyOperationToken`. But the consumer itself has no caller (§12.1), so the chain is: nothing → `card-authorization` → `pin-gate`. C-6 therefore delivers a module, a test suite and the PIN-path integrity requirements, not a production gate. The design states this in K11's second qualifier and §12.1, which is the honest thing to do; the founder should read it as a scope fact, not as a defect in the module.

**Must any of them be resolved before C-6 can be implemented?** No for the three reports, with one qualification. `verifyOperationSignature` must not be imported (a grep assertion, one line); the verifier/KEK identity does not block C-6's stated threat model and is correctly deferred; the no-consumer fact does not block the module. The qualification is the *claim*: C-6 must not be described as gating production signing until a caller is wired, and it is not so described. One design-introduced issue in the same module does block, and it is not one of the three reports: PIN-6's regex breaks the registration `vault:` uid (SEC-G2-BM-50), so it must be scoped before G3 rather than discovered in QA.

---

## 6. Conditions before Implementation opens

Implementation may **not** open until C-G2c-1 to C-G2c-5 are met in the design text. Each is a design amendment, not a rebuild; none requires a database, a relay, a credential or a migration apply. SEC-G2-BM-43 to -49 are non-blocking corrections to make in the same pass.

### C-G2c-1 — Authenticate the credential's window and statuses, or narrow the claim (from SEC-G2-BM-38)

The design must do one of the following, and the founder must confirm which:

**(a) Sign them.** Add `issued_at` and the two status members (`binding_status`, `deleg_status`) to the commitment, set in phase 1 before the issuer signs; require the credential's `issued_at`/statuses to equal the committed values at verification; and state how a refresh obtains a new signed commitment (the issuer's signature per window, a pre-signed batch of windows, or another named authority). This makes `W` a property of the artefact and makes `issuer-bound` say something about status. It changes the signed fact set from nine to twelve, so it is a further refinement of the D-1 reading and needs the founder's confirmation.

**(b) Narrow the claim.** Keep the nine facts, and state in §3.4, §3.5 item 5, §5.1 and §8.6 that `issuer-bound` proves the issuer's attestation of those nine facts only; that `issued_at`, `not_after` and the statuses are honest-device properties, not peer-verifiable; and that `W` bounds an honest device's self-restraint, not a peer's belief or a compromised device. Remove "the window bounds that" as a statement about what the credential proves.

The design cannot keep both the nine-fact signature and the claim that the window bounds currency. That is the defect.

### C-G2c-2 — Scope C-6 to the founder's tiers and state the gap (from SEC-G2-BM-39)

The design must:

1. Define the Tier 2 set in the design's own vocabulary — which acts count as money, authority changes, and spawn-log writes — and state which of them are event-signing acts in this change-group. If none is, say so plainly: C-6 is a mechanism awaiting a Tier 2 act, and the card arm is not exercised by any current caller.
2. State the Tier 1 gap: until the daemon's mandate enforcement lands, routine signing inside a mandate has no card and no mandate. State the leaf consequence: an offspring never holds a card, so it has no path through `authorizeDelegatedRequest`; its authority is the inherited mandate and its expiry, neither of which is enforced here.
3. Replace §7.11's "one tap and one PIN per event; a bot cannot sign unattended under this design" with the founder's scoping: per-event tap is the Tier 2 rule; Tier 1 is out of this change-group and deferred to the daemon.
4. If the founder intends the card to gate *all* event signing transitionally as an over-gate, record that as a founder decision with its operational cost, not as a design claim that contradicts the governing file.

### C-G2c-3 — Make `bot_authorize`'s issuer check executable (from SEC-G2-BM-40)

The design must name the issuer source on both halves: `delegated_authority.delegator_pubkey` on the delegation half; `role_grants.granted_by_pubkey` on the binding half (the column exists at `010:286`, written at `register-identity.ts:873`), or refuse a binding-half commit in `cred_version: 1` and require `delegation_id`. It must require `delegated_authority.delegatee_pubkey === subject_pubkey` and `delegated_authority.group_id === group_id` before the commitment is recomputed, and disambiguate step 3's `(pubkey, group_id)` as `subject_pubkey`. It must apply `checkBotActionRateLimit` to the new branch as the other two bot branches do.

### C-G2c-4 — Enforce the cross-member invariants in the strict parser (from SEC-G2-BM-41)

The design must state, and the parser must enforce: `deleg_ref` non-null requires `deleg_status`, `deleg_allowed_kinds` and `deleg_expires_at` non-null, with a non-empty kind list; `issuer_pubkey` and `issuer_signature` are both null or both non-null; the three `nip26_*` members are all null or all non-null; and 3k refuses a null kind list rather than skipping it. The K4 empty-set test should be joined by a null-kind test and a half-arm test.

### C-G2c-5 — Carry the verified request into the signing step and name the ceremony-key handoff (from SEC-G2-BM-42)

The design must make the authorised object carry the request it authorised — a branded result (`{ authorized: true; signing_request: SigningRequest }`) or a signing callback — so a caller cannot verify event A and sign event B. It must also state how the `CardAuthorizationVerifier` obtains the `PinGate` instance that verified the PIN: the same instance per uid, injected, or a ceremony handle. Without that sentence, "one gate" is a wiring assumption.

### C-G2c-6 — Scope PIN-6 to the card path and keep the registration `vault:` uid working (from SEC-G2-BM-50)

The design must state how the gate distinguishes a card UID from a software identity UID: a `uid_kind`/constructor parameter, a separate card-gate type, or a grammar that admits `^vault:[0-9a-f]{64}$` for the registration path while the card verifier admits only `^[0-9a-f]{8,16}$`. It must add a regression test that `setupPin`/`verifyPin` still work with the `vault:<npub>` uid, and that the card verifier rejects that uid. This is a no-regression condition, not a new feature.

### Non-blocking corrections (same pass, do not hold G3)

- **SEC-G2-BM-43:** fix the three-valued CHECK and state the effective `ON DELETE` behaviour.
- **SEC-G2-BM-44:** reword §11.5 to "must not change the pinned behaviour".
- **SEC-G2-BM-45:** correct the four §12 → §13 references.
- **SEC-G2-BM-46:** state nine members always; state the `timestamptz` → ISO-3 conversion; restate the 64-zero genesis; state the role edge.
- **SEC-G2-BM-47:** say "closes the token-key reuse", not "closes the key reuse".
- **SEC-G2-BM-48:** add the `verifyOperationSignature` non-import assertion; delete the `05` §10 `anchored` bullet explicitly.
- **SEC-G2-BM-49:** name the `deleteNsec`/authority-record action and the remote-custody delivery assumption.

---

## 7. What I could not verify

1. **No test, typecheck, build or invariant check was run.** The design contains no code; there is nothing new to run. I read `package.json` (21 production dependencies, 22 dev, no `typecheck`, `test` is vitest watch) but did not run `check-invariants.mjs`.
2. **No database was contacted.** Every SQL fact is a reading of DDL text and of documented Postgres semantics. The three-valued CHECK behaviour in SEC-G2-BM-43 is documented behaviour, not observed; the behaviour of `ALTER TABLE … ADD CONSTRAINT` against a bannered table is unobserved; the PostgREST error shape that the `23505` discrimination depends on remains RV-1.
3. **SEC-G2-BM-38 depends on the verifier reconstruction described in the design, not on code.** No verifier exists. The conclusion follows from §8.6's own coverage table and the sequence's 3d, which are unambiguous on the text.
4. **The NIP-01 serialisation equivalence.** The design computes `event_hash` with `JSON.stringify([0, pubkey, created_at, kind, tags, content])` and says it is the same value the signing step will produce. I did not read `nostr-tools`' `getEventHash`; this is **[REQUIRES VERIFICATION]** and should be pinned by a test that signs through the real signer and compares ids.
5. **The SUN counter byte order** (design RV-2) remains unverified. The design is correct that C-6 does not depend on cross-side comparability; the client floor is its own.
6. **The Schnorr-over-digest convention** (design RV-3) was not checked against `@noble/curves`; the design relies on existing usage at `nip26/verify.ts:149-158`, which I did not re-read in this pass.
7. **The genesis sentinel value.** I found "the zero sentinel" at `05:624` and §1.4 but no explicit 64-zero string; SEC-G2-BM-46 asks for it to be restated.
8. **The `bot_authorize` action was not executed** against any function runtime; its PostgREST error shapes and its actual row-read behaviour are design text only.
9. **The `verifyOperationSignature` call graph** is confirmed (no caller), but I did not trace every dynamic import in the app; the non-import assertion in SEC-G2-BM-48 is the durable guard.

None of these changes the verdict. Every blocking condition stands on the design text and the code I read directly.

---

## 8. Required output format

**Objective.** Execute G2c, the security gate that decides whether Implementation may open: check my own K1–K11 and the three High findings against the final design and the source it cites, assess the D-1 fourth path, the C-6 narrowing and the tier gap, the gate-built token payload, the seven-fact commitment, and the pre-existing NFC/PIN surface, and return a verdict with exact conditions. Design review only.

**Inputs used.** `11-founder-decision-tap-tiers-and-scope-clarification.md` (governing, read in full), `09-design-final-engineering-lead.md` (1,471 lines, read in full), `06-security-design-verdict-g2b.md` (414 lines, read in full), `08-founder-decisions-and-n424-dual-use-scope.md` (read in full), `00-work-order.md` (read in full), `04-founder-decisions-and-architecture-amendment.md` (read in full); and, read directly rather than taken from citations: `src/lib/nfc/pin-gate.ts` (full), `src/lib/nfc/ntag424.ts` (regions 100–459), `src/lib/vault/vault.ts` (regions 410–449, 505–534, 575–614, 625–677, 822–904, 1025–1069), `netlify/functions/register-identity.ts` (regions 320–499, 755–1014), `database/migrations/010_bot_identity_and_delegation.sql` (130–359), `src/lib/nip46/bunker.ts` (140–249), `src/lib/nip46/presence.ts` (55–84), `src/lib/ots/nip03.ts` (60–100), `database/migrations/014_sign_event_audit_append_only.sql` (full), `tests/lib/nip46-bunker.test.ts` (190–279), `package.json` (full), `src/hooks/useNfc.tsx` (150–269), and `05-design-revision-engineering-lead.md` (regions 125–244, 600–719).

**What I found, drafted or changed.** Found: the design's factual claims about the PIN gate, the SUN verifier, `verifyOperationSignature`, the vault lists, the pairing getter, the action allowlist and the append-only triggers are accurate. Found against the design: the credential's `issued_at`, `not_after` and both statuses are outside the issuer's signature, so the `W` bound and the status checks are self-asserted and `issuer-bound`'s currency claim is unsupported; C-6 gates every delegated signing event and none of the founder's Tier 2 acts, has no tier classifier, and leaves Tier 1 and every leaf act ungated; `bot_authorize` step 5 refers to an issuer the commitment does not carry and the binding row does not record; a delegation credential with null kind/expiry members has no stated refusal; and the verified request is not carried into the signing step. Drafted: nothing outside this verdict and the checkpoint. Changed: nothing outside this planning folder.

**Assumptions and conflicts.** The founder's decision `11` governs, and its Part 2 narrowing of C-6 to Tier 2 is not reflected in the design's mechanism or in §7.11 — surfaced as SEC-G2-BM-39 rather than reconciled. The seven-fact reading is the orchestrator's inference from "proceed", flagged as reversible in `11` Part 3; I treat the three added facts as sound and do not reopen them, but the omitted window/status facts are a separate founder decision (C-G2c-1). The design's `self`/`issuer-bound`/`delegated` ladder is sound; I do not propose a fourth rung.

**Claims requiring verification.** The NIP-01 `JSON.stringify` equivalence with the signing step's `getEventHash`; the SUN counter byte order (RV-2); the Schnorr-over-digest convention (RV-3); the PostgREST `23505` shape (RV-1); the apply-step behaviour of the DDL against bannered tables; and the genesis sentinel value. Each is named in §7; none is load-bearing for the blocking conditions except the NIP-01 equivalence, which C6.3's test should pin.

**Risks, blockers and dependencies.** `015` remains blocked on `010`'s banner and nothing here proposes lifting it. `delegated` remains blocked on the token refusal and is not reversed. The card's load-bearing property remains blocked on the FROST share, deferred with its seam named. The principal residual design risks are now: the window is mistaken for an authenticated bound (SEC-G2-BM-38); the card gate is mistaken for a Tier 2 control (SEC-G2-BM-39); and the tested predicate is mistaken for a production gate because it has no caller (§12.1). The first two are conditions; the third is disclosed and should be stated to the founder as a scope fact.

**Recommended next action.** Return the design for C-G2c-1 to C-G2c-5. Put C-G2c-1 and C-G2c-2 to the founder in parallel, because they change the signed fact set and the C-6 scope; C-G2c-3 to -5 are one-page amendments the Engineering Lead can make without a new decision. Do not open G3 until the five are in the design text. Keep the non-blocking corrections in the same pass. Do not apply `015` and do not lift any banner.

**Founder approval required: Yes.** For C-G2c-1 (whether the window and statuses are signed, which changes the D-1 fact set and the refresh model), for C-G2c-2 (the Tier 2 set, the Tier 1 gap, and the leaf consequence), and for the standing posture that `015` remains unapplied and `010`'s banner remains in place.

---

## 9. Lesson candidates (staged inline, not written to any ledger)

**2026-10-21 — A validity window is not a bound unless the time is signed.** A credential whose `issued_at` and `not_after` sit outside the issuer's signature can be refreshed by its holder; the window then bounds an honest device's self-restraint, not the artefact. When a design says "the window bounds revocation lag", check which bytes the signature covers. Source: satnam G2c, SEC-G2-BM-38.

**2026-10-21 — A tiered policy that names categories but no classifier puts the gate on the wrong acts.** The gap between two tiers is where the ungated act lives, and it is found by asking which acts are in neither set — not by reading either set. Source: satnam G2c, SEC-G2-BM-39.

**2026-10-21 — An authorisation check cannot be specified by naming a value the artefact does not carry.** "Require the caller to equal the recomputed commitment's issuer" is unexecutable when the commitment has no issuer member; the implementer's fallback is usually the caller comparing to itself. Name the column. Source: satnam G2c, SEC-G2-BM-40.

**2026-10-21 — A nullable member that feeds an allowlist check is the empty-set defect in another spelling.** Optional chaining turns "null" into "no restriction" exactly where the check was meant to restrict. State the cross-member invariant in the parser, not in the caller. Source: satnam G2c, SEC-G2-BM-41.

**2026-10-21 — A verification result that does not carry the verified object binds the ceremony to a claim, not to the act.** `{ authorized: true }` is a boolean; the event the human saw is not in it. Carry the request or sign inside the gate. Source: satnam G2c, SEC-G2-BM-42.

---

*Path created by this task: `C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\10-october\22-plan-bot-mother-lineage-expiry-build\12-security-gate-verdict-g2c.md`. Checkpoint: `checkpoint-security-g2c-2026-10-21.md` in the same folder, created before the first command. No other file was written; no commit, branch or process was created; no database, relay, `.env` file or credential was touched.*

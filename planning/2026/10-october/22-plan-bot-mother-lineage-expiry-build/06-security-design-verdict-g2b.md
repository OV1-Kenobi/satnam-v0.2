---
type: review
date: 2026-10-21
project: satnam-v0.2
status: complete
gate: G2b — Security re-review of the design revision after the architecture amendment
role: security-agent
plan_id: 22-plan-bot-mother-lineage-expiry-build
verdict: APPROVE-WITH-CONDITIONS
supersedes: none — supplements 02-security-design-verdict.md, whose C1–C12 are checked here
tags: [bot-mother, spawn-log, lineage, expiry, delegated-authority, credential-envelope, device-custody, bunker, assurance-ladder, migration-015, security-verdict, satnam-v0.2]
---

# Security Design Verdict — G2b

**Verdict: APPROVE-WITH-CONDITIONS — the revision closes nine of my twelve conditions, two partially and one by deletion; the architecture change is correctly reasoned and the credential envelope is the right shape, but three High findings sit in the artefact the founder's architecture now depends on, and the answer to D-1 turns on a fourth path the revision did not consider.**

This verdict is written against `C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\10-october\22-plan-bot-mother-lineage-expiry-build\05-design-revision-engineering-lead.md` (933 lines, read in full), governed by `04-founder-decisions-and-architecture-amendment.md` (122 lines, read in full), checking `02-security-design-verdict.md` (413 lines, read in full) and `00-work-order.md` (124 lines, read in full). Every load-bearing source claim in the revision's §2 was checked against the file and line it cites, and the results are recorded below.

Design review only. No code was written, no migration was created or applied, no database, relay or `.env` file was contacted, no credential was read, no branch or commit was created, no subagent was dispatched, and no process was spawned. Commit SHAs created by this task: **none**.

---

## 1. Assessed scope, method, and one correction to my own prior verdict

The assessed artefact is a design document, so this review tests its internal consistency against the code and schema it claims to describe, and tests the design's own security claims against the properties the founder's architecture requires.

I verified, myself, in this session, and not by accepting the revision's citations: the two hardcoded vault directory lists and the OTS write path; the pairing getter's field drop and the echo verifier that depends on the dropped field; the absence of any production call site for `authorizeRequest`; both NIP-26 condition parsers and the chain verifier; the single `delegated_authority` write path and its null token; the absence of any binding or delegation revocation writer; the Proof of Life event kind and its four named defects; the `014` trigger's error code; `validateExpiry`'s empty-string behaviour and `isWssRelay`'s case flag; the two pinned bunker tests; the non-unique active-delegation index and the `delegated_authority` column list; the OPFS directory-creation path; and the absence of a `typecheck` script. The results are recorded in the findings and in the closure table, and two of my earlier beliefs did not survive the check.

The first is a correction to my own G2 verdict, and it should be on the record because the designer is right and I was wrong. My G2 verdict recorded `Nip46PairingState` as spanning `types.ts:92-113` while listing `declaredMethods` and `signEventKinds` among its members. Those two fields are at `types.ts:132` and `:140`; the interface ends at `:141`. The range I cited was short by twenty-eight lines. The *finding* — that the pairing state carries no `binding_id`, no `group_id` and no subject identity — is unaffected, because neither field is an identity field, but the citation was wrong and the revision's §2.1 corrects it correctly.

The second is a claim I suspected and then withdrew. I expected the revision's §3.2.3 to be wrong that a refused deletion "raises `restrict_violation`", because a plain `RAISE EXCEPTION` defaults to `P0001`. It is not wrong: `014_sign_event_audit_append_only.sql:52` sets `USING ERRCODE = 'restrict_violation'`. The design text matches the DDL. I record the check and the withdrawal so that the finding list does not carry an error I did not make.

The scope of the review is the design, its DDL intent, its test plan, and the three decisions it surfaces. It is not an implementation review; G4 is where the code is read.

---

## 2. Closure of my twelve G2 conditions, one at a time

**C1 — C-2's status stated correctly, the permissive path not the default, type-safe. CLOSED.** All three limbs are delivered. §5.4 states, in the founder's own required words, that the predicate is "a correctness pre-check" and not an enforcement boundary, and it names what bounds a compromised device instead. §5.5 re-maps acceptance criteria one to six onto "on a device that honours its own credential store", with an exactness column that separates date facts from status facts. §5.1 replaces the optional sixth parameter with two separately named functions, and a `@ts-expect-error` test proves a five-argument call to the delegated function does not compile. My G2 condition expressly accepted "two functions with names that state their posture", and that is what this is. Three precision defects survive, recorded as findings SEC-G2-BM-25, -28 and -35: the table's "exact" lacks the clock qualifier that §4.6.4 carries; §5.5 says the five-argument function is "untouched" while §9 says it becomes a wrapper; and neither function has a production call site, which §2.12 states as a fact about the tree but §5 and §5.5 do not carry into the acceptance mapping. None of the three reopens C1, because C1 asked for honesty about the layer and type safety, and both are present.

**C2 — the snapshot action authorised and its delegation selection defined. MOOT as to authorisation; OPEN as to selection.** The founder deleted `bot_authority_snapshot` (`04:38`), and the revision carries no action, no branch, no read predicate and no audit line, because there is no action. I checked the diff plan in §9: it adds nothing to the allowlist at `register-identity.ts:484-487`. The most serious finding of G2 is therefore removed rather than mitigated, which is a better outcome and I say so plainly. The *selection* half is not moot and is not closed here. Several active delegations per delegatee remain legal — I confirmed `idx_da_active` is a plain, not unique, index at `010:266-267` — and the revision moves the question from "which row does the resolver pick" to "which row does the server mint", which is the right move but is an answer only if the mint cannot face two candidates. That is D-2, and my assessment in §7 is that the revision's recommended answer is directionally right and structurally incomplete.

**C3 — the hash covers bytes reproducible from the row. CLOSED.** `created_at` becomes `text` under `se_created_at_shape` (`§3.2.1`), so the hashed bytes and the stored bytes are the same bytes and no rendering rule depends on the API. A row-level round-trip test is named in §10, and version dispatch is stated explicitly in §4.2.5 rather than left as decoration. This is the correct one of the two mechanisms I offered. The separate composition defect in SEC-G2-BM-20 does not undo C3: reproducibility of the payload is fixed; what the payload commits to is a different question, and it is the next finding.

**C4 — the sweep cannot tombstone an unborn binding. CLOSED as worded.** §7.2 excludes any binding with no `birth` event, and the exclusion is evidence-based rather than time-based, which is why it is correct and not merely narrow. The three tests I required are named in §10. I close it as written and I do not pretend it covers the adjacent case: a binding that *has* been born and is then suspended reversibly is still treated as dead, and that is a new High finding (SEC-G2-BM-23) rather than a reopening of C4.

**C5 — `bot_delegate` refuses a dead delegatee. CLOSED.** §7.4 requires the delegatee lookup to select `status, expires_at` — I confirmed the present code selects only `id` at `register-identity.ts:973-978` — and to refuse before the insert, and §7.2 moves the sweep after all refusals so a request that will be refused writes nothing. That is both horns handled in the right order.

**C6 — the string domain is per member and admits valid relay URLs. CLOSED.** §4.2.4 states a grammar per member class rather than one character class, and the relay grammar is case-sensitive, matching `010:178` rather than the `i`-flagged client regex I confirmed at `binding-payload.ts:103`. The required acceptance and rejection tests are in §10. One residual: `[^\s]` excludes whitespace but admits C0 control characters, so a relay hint can carry `\u0001`. That is SEC-G2-BM-28, Low, and it does not reopen the condition, which was about `/` and case.

**C7 — `spec` is a content-free store with a write-path allowlist. PARTIALLY CLOSED.** The mechanism is delivered: a module-level allowlist in `spawn-log.ts` that throws on an unknown key, an unchanged-store assertion after rejection, a bounded relay hint, a 64-hex-in-`relay_hints` rejection, the corrected S1 statement, and the removal of the dead `se_spec_hash_not_key_material`. What is not delivered is the set itself. The revision says "the closed ten-key set" and never enumerates the ten keys; the enumeration lives in the superseded `01-design-engineering-lead.md` at its §4.5, and §1.3's carried-forward list does not name it. A G3 implementer told to follow the revision as governing cannot write the allowlist without going to a document the revision says it supersedes in part. That is SEC-G2-BM-30, Low as a security matter and blocking as a design matter.

**C8 — the FK/trigger interaction is declared and tested. CLOSED.** §3.2.3 chooses the declared-refusal horn explicitly, keeps the foreign keys, keeps `SET NULL` as declared intent, and declares that a deletion raises `restrict_violation` and is refused. I verified the error code is what the design says it is. §3.2.2 changes `group_id` to `RESTRICT` so the group case fails up front with the constraint the operator actually hit. The dependency of the two partial unique indexes on that refusal never firing is written on the indexes rather than left implicit, which is the part a future reader would otherwise get wrong.

**C9 — the completion path binds to the request. CLOSED.** §7.3 compares `role`, `parent_binding_id`, `birth_depth`, `custody_mode` and `expires_at`, and refuses with a typed 409 on any mismatch with no write. The three cases are named in §10.

**C10 — the two ambiguous acceptance criteria are restated and matched by tests. PARTIALLY CLOSED.** Two of three limbs are delivered. The tombstone criterion is restated as "on the next successful write-touch in the group, every outstanding death is recorded", with the negative test. The loser criterion is restated as "no shared `prev_hash`; retry, or a typed 409 on exhaustion", with both cases. The third limb — "the §1 objective sentence must be amended to match" — is asserted at §7.2 ("the objective sentence carries the qualifier") but no such sentence exists in this document. The sentence that carries the unqualified claim — "every birth and every death lands in an append-only hash-chained record" — is at `01:25`, in the document this revision supersedes. So the revision asserts a correction it has not made, in a document that now governs. That is SEC-G2-BM-35, Info, and it is a two-sentence fix.

**C11 — the verifier asserts connectedness. CLOSED.** §10 names the three assertions and the fork test that must fail with the offending `seq`, and the SQL probe remains correctly labelled as an apply-step assertion rather than something `npm test` proves. One caveat that belongs to SEC-G2-BM-20: the connectedness walk compares each row's `prev_hash` to the previous row's `row_hash`, which passes whether or not the row hash itself commits to the predecessor. The walk is necessary and not sufficient.

**C12 — the canonicalisation standard is named accurately. CLOSED.** §4.2.1 names "RFC 8785 JCS after a declared pre-normalisation (array ordering)", puts the pre-normalisation into the published contract, and pins it with a sorted-from-unsorted vector. The domain separation is published with it. This is a complete and accurate response.

So: nine closed, two partial, one moot. That is a materially better outcome than any revision I have reviewed in this plan, and the two partials are both documentary rather than architectural.

---

## 3. Findings ledger

The series continues from SEC-G2-BM-19. Identifiers are plan-local; nothing was written to any ledger, and a ledger entry remains a separate founder-directed action.

**SEC-G2-BM-20 — High — the published digest formula omits `prev_hash`, so the chain's tamper-evidence is unspecified and a literal implementation loses it.**

*Evidence.* §4.2.3 publishes `digest = sha256( domain_tag || utf8( canonical_json ) )` with three domains. The prior design published `row_hash = lowercase_hex( SHA-256( ascii(prev_hash) || utf8(canonical_row) ) )` (`01:414`), and G2 accepted the fixed-64-byte prefix argument on that basis. The revision carries the prefix argument forward by name (§1.3) but never states where `prev_hash` enters the new formula, and §4.2.4's grammar table and §4.5's verification steps do not restate it either. `prev_hash` is expressly *not* inside `canonical_json` (`01:456`).

*What breaks if this ships as written.* A G3 implementer following §4.2.3 as written computes `row_hash` over the payload and the domain tag only. The chain still *looks* correct, because the writer sets `prev_hash` to the head's `row_hash` and the connectedness walk compares those two values — so every test in §10 passes. What is lost is the commitment: a row's hash no longer covers its predecessor, so a writer with table access can re-point any row at a different predecessor, or splice a sub-chain from another group with the same payloads, without changing a single hash. The deliverable of C-3 is a tamper-evident record, and this is the one property that makes it one.

*Condition.* K1.

**SEC-G2-BM-21 — High — `anchored` is reachable without `delegated`, so the assurance ladder can return a rung above the evidence.**

*Evidence.* §4.3.3 defines `anchored` as "`seam_anchor` names a kind:1040 event whose structural binding verifies". It does not require a NIP-26 token or an issuer signature. The refusal rules bar two adjacent shapes — `issuer_signature` without a verifying `nip26_signature`, and `seam_anchor` without a well-formed anchor — but neither bars `anchored` with no signature arms at all.

*What breaks if this ships as written.* A credential with a null token, a null issuer signature, and a reference to any well-formed kind:1040 event returns `anchored`. Read against the ladder's own ordering, that is a rung above `delegated`, asserted on evidence that establishes nothing about authorisation. The design's central and correct principle is that assurance is derived and never declared; this is the same failure arriving through the verifier's own rule rather than through the document. The founder's architecture will have relying parties — peers, Circles, later `satnamd` — whose entire trust decision is that return value.

*Condition.* K2.

**SEC-G2-BM-22 — Medium — the anchor check does not establish that the anchor is about this credential, and the block-height claim in §6.3 is not supported by the verifier it cites.**

*Evidence.* `verifyAttestationBinding` (`src/lib/ots/nip03.ts:75-91`) checks that the event's kind is 1040, that an `e` tag with a non-empty value exists, that the content is a non-empty string, and that a digest derived from the tagged id is 64 hex. It verifies no signature, parses no proof, and never reads a block height. The credential's `seam_anchor` is an event id; nothing requires that event to commit to this credential or to `birth_row_hash`. Separately, §6.3 states that a third party can check "that the claimed block height is consistent with the anchor". With a kind:1040 carrier there is no block-height field to check — `nip03.ts` carries `e`, `p` and `alt` and a base64 proof — and the verifier does not parse the proof. The design's own §4.3.3 and RV-3 are careful to call this verifier "structural only"; §6.3 is stronger than both.

*What breaks if this ships as written.* At the deferred anchor seam, any live 1040 event in existence would satisfy the rung, and the honest-limits paragraph would claim a consistency check the code cannot perform. The second half matters because that paragraph is where a reader is meant to learn what the design does not prove.

*Condition.* K2 (the same fail-closed treatment removes both halves from the shipped surface).

**SEC-G2-BM-23 — High — a tombstone on `suspended` records a permanent death for a reversible state.**

*Evidence.* §3.2.4's `se_terminal_status_vocab` admits `'suspended'`; §7.2's sweep treats a born binding with `status = 'suspended'` as terminal; `se_tombstone_once` on `(binding_id, terminal_status)` and the append-only trigger make that row permanent. The work order's criterion says "a tombstone is written when a binding is expired or revoked" (`00-work-order.md:78`) — it does not name suspended. And the in-repository UI describes suspension as a signing block, not a death: `BotBindingPanel.tsx:167` reads "suspended or revoked stops signing". `010:156` admits `suspended` as a status with no statement that it is terminal.

*What breaks if this ships as written.* An operator suspends a bot for a week and reinstates it. The next write-touch in the group appends a `suspended` tombstone. The binding is later revoked, and a second tombstone is written under a different `terminal_status`, so the chain now records two deaths for one identity — one of which never happened. `se_tombstone_once` prevents a correction and the trigger prevents deletion, so the false death is permanent. This is the same class of harm as SEC-G2-BM-04, which I rated High: a permanent, self-inflicted corruption of the evidence record. C4 closed the unborn case; this is the born-and-reversible case, and it is reachable by ordinary operation rather than by a race.

*Condition.* K3.

**SEC-G2-BM-24 — Medium — an empty kind set is unrestricted on both parsers, but passes the subset rule as if it were the narrowest.**

*Evidence.* `parseDelegationConditions` returns `allowedKinds: []` for a conditions string with no `kind=` terms (`nip26/verify.ts:80-104`). `verifyDelegation` applies the kind check only `if (parsed.allowedKinds.length > 0)` (`:169`), so an empty set permits every kind. `nip98`'s `verifyEventSatisfiesConditions` returns true for an empty or whitespace conditions string (`nip98/verify.ts:228`), and `constructDelegationConditionsString([])` emits `''` (`nip26/construct.ts:96-116`). §4.4.2's attenuation rule is `set(c.allowedKinds) ⊆ set(p.allowedKinds)`, and the empty set is a subset of every set, so a child token with no kind conditions passes attenuation while being *wider* than its parent.

*What breaks if this ships as written.* At the deferred `delegated` rung, a child that omits kind conditions would be accepted as attenuated and would then authorise every kind on the library path. The design elsewhere refuses the empty set at the schema level (`da_allowed_kinds_not_empty`, `010:247-249`) and in the client validator (`binding-payload.ts:131-143`), which shows the repository already treats an empty set as invalid; the credential verifier must do the same rather than treat it as narrow.

*Condition.* K4.

**SEC-G2-BM-25 — Medium — no consumer requires any assurance rung, so a `self` credential is accepted wherever a caller forgets to compare.**

*Evidence.* `verifyCredential` "returns the level it can actually prove" (§4.3.3, §4.5 step 7). No signature in the design takes a required level, and no call site in the change-group compares the returned level to a requirement. Every credential in this change-group is `self` (§4.3.3 says so), so the comparison is currently vacuous by construction — which is precisely why it must be designed now rather than remembered later.

*What breaks if this ships as written.* The answer to "what stops a `self` credential being presented where `anchored` is required" is: nothing in the credential, and nothing in the API. It depends on every future relying party writing the comparison. That is the same shape of defect as the one C1 closed for the bunker — the safe outcome depending on caller discipline with the unsafe one available by omission.

*Condition.* K5.

**SEC-G2-BM-26 — Medium — OTS receipts remain excluded from the encrypted backup, and the credential's anchor seam is built on them.**

*Evidence.* `exportEncryptedBackup` iterates a hardcoded nine-entry list that omits `'ots'` (`vault.ts:1047-1061`), while `storeOtsReceipt` writes to `'ots'` (`:1005`), and `types.ts:597-599` still documents the backup as "the entire vault contents". I confirmed both lists are byte-identical apart from nothing and neither contains `ots`. The revision records the defect accurately at §2.7 and chooses not to fix it at §4.8.1.

*What breaks if this ships as written.* The founder's direction is that credentials should reference NIP-03 events "carrying whatever OTS proofs they need for their attestation chains" (`04:26`). A device restored from backup loses every receipt while the backup promises completeness. The anchor event may be re-fetchable by id from a relay, which bounds the loss, but the local proof — the thing the receipt exists to be — is gone, and it is gone silently. The revision's own test plan names the test that would catch this ("the record survives `exportEncryptedBackup` → `importEncryptedBackup` (this is the test that would catch the OTS defect of §2.7 recurring)", §10); as written that test would fail if extended to a receipt.

*Condition.* K6.

**SEC-G2-BM-27 — Low — `not_after`'s ten-year term is unreachable, and the mint does not clamp the credential to its own death date.**

*Evidence.* §4.6.1 sets `not_after = min(issued_at + W, issued_at + 10y)` with `W = 24 h`, so the second term can never be the minimum. §4.5 step 6 additionally refuses `not_after > issued_at + W`, which makes it doubly dead. Separately, nothing requires `not_after ≤ binding_expires_at` or `≤ deleg_expires_at`, so a credential minted shortly before an identity's death advertises a validity that extends past it.

*What this is.* Not a hole: steps 3f and 3i check the death dates on every verification, so the dead credential is refused. It is the same species of decoration I raised as Q4 against the prior design — a constraint that cannot fire, in a section whose point is that every rule is load-bearing — and it lets a credential describe itself as valid after the authority it carries has ended, which is exactly the kind of self-description the assurance work is trying to eliminate.

*Condition.* Folded into K7.

**SEC-G2-BM-28 — Low — the relay grammar excludes whitespace but admits C0 control characters.**

*Evidence.* §4.2.4's relay grammar is `^wss://[^\s]{1,2048}$`. In ECMAScript, `\s` covers whitespace and Unicode spaces but not `\u0000`–`\u0008`, `\u000E`–`\u001F`. `JSON.stringify` will emit those as escapes, so canonicalisation stays deterministic, but a relay hint can carry a control character that no URL parser accepts.

*What this is.* A boundary that is looser than the design says it is. The fix is one character class: `^wss://[\x21-\x7E]{1,2048}$`, which admits every legal ASCII URL character and nothing else; RFC 3986 requires non-ASCII to be percent-encoded, so nothing valid is lost.

*Condition.* Folded into K7.

**SEC-G2-BM-29 — Low — `cred_digest` and `fetched_at` are unauthenticated, so §4.5's "unmodified since the digest was taken" overstates what `self` proves.**

*Evidence.* `cred_digest` is a plain SHA-256 in the record wrapper (`§4.8.2`), and `fetched_at` is a device-written ISO string; neither is covered by `issuer_signature`, which is signed over the credential's canonical bytes with `issuer_signature` nulled (`§4.3.1`) and contains neither field. §4.5's closing paragraph says the record "is internally consistent, unmodified since the digest was taken".

*What this is.* At `self` the digest proves a bit-flip did not occur; it does not prove nobody with vault access rewrote the record, because anyone who can write the record can recompute the digest. The design's own principle — that at `self` the only thing proven to a third party is that the fields parse — is correct, and this sentence is the one place it slips.

*Condition.* Folded into K7.

**SEC-G2-BM-30 — Low — the `spec` closed set is named but not enumerated in the governing document.**

*Evidence.* §11's C7 says "the closed ten-key set is enforced in `spawn-log.ts`"; §10's test plan requires an unknown-key rejection; §3.2's DDL constrains `spec` only as an object with two substring checks. The ten members are enumerated at `01:373-404`, in the document this revision supersedes in part.

*What this is.* A G3 blocker in practice rather than a vulnerability: the allowlist cannot be implemented from the governing text, and an implementer who guesses it will produce a set that the G5 test cannot check against anything. It is the "no assumptions" rule applied to the design itself.

*Condition.* K8.

**SEC-G2-BM-31 — Medium — the Proof of Life carrier is a replaceable event kind, so the attestation and any challenge commitment it carries can be overwritten by their author.**

*Evidence.* `POL_EVENT_KIND = 30078` (`proof-of-life.ts:156`) with `POL_D_TAG = 'satnam:proof-of-life'` (`:159`), i.e. a NIP-78 parameterised-replaceable event addressed by `d` tag. The revision correctly identifies the kind mismatch against `ots/nip03.ts`'s kind:1040 (§2.10) and correctly points the `seam_anchor` at 1040 (§8). It does not state what the 30078 choice costs.

*What breaks if this ships as written.* A replaceable event is retained by relays only in its latest version, and its author can replace it at will. A proof-of-life attestation is meant to be non-repudiable and permanent. If the ceremony's challenge commitment lives in a 30078 event, the author can replace the event carrying the commitment — which is the one field the whole anti-replay argument rests on. The deferred design must put the attestation, and therefore the commitment, in an immutable carrier: kind:1040 content, or a non-replaceable kind anchored by one.

*Condition.* K9.

**SEC-G2-BM-32 — Low — the kind check inspects only `requestedKinds[0]`, and the delegated path inherits it.**

*Evidence.* `authorizeRequest` checks `requestedKinds[0]` only (`bunker.ts:189-199`), and §5.2's check 3j reproduces the shape: "`requestedKinds[0]` not in `deleg_allowed_kinds`". The revision tightens the empty-array case on the new path (§5.2's reason for 3j) but not the multi-element case.

*What this is.* In NIP-46 a `sign_event` request carries one event template, so a multi-element array is unlikely to occur in practice and the exposure is small. But the function's signature admits it, and a check whose name is `kind-not-delegated` should not pass a request that contains a non-delegated kind. The fix is to require every element of `requestedKinds` to be in the allowlist, which is a one-line change and strictly tighter.

*Condition.* Folded into K7.

**SEC-G2-BM-33 — Low — the credential-deletion method has no caller, so deleting an nsec leaves the authority record behind.**

*Evidence.* §4.8.1 records that `deleteNsec` removes only `{npub}.nsec` (`vault.ts:743-748`) and closes the gap with an explicit `deleteAuthorityCredential` (§4.8.2). §9's diff plan adds the method to `VaultOps` and `vault.ts` and names no call site.

*What this is.* Not an authority outcome — without the key, a credential authorises nothing — but the only erasure path in the product leaves an authority record and every backup copy of it in place, and the design says the record is custody-bearing material. Either `deleteNsec` removes the sibling record too, or the diff names the operator action that does.

*Condition.* Folded into K7.

**SEC-G2-BM-34 — Low — D-2's recommended supersession is not schema-enforced and is not distinguishable from a security revocation.**

*Evidence.* `idx_da_active` is non-unique (`010:266-267`), so "one active delegation per delegatee" would be a write-path convention only. `delegated_authority` has `revoked_at` but no reason column (`010:211-224`), and nothing in the repository writes either.

*What this is.* Two consequences. First, any other writer — `satnamd`, an operator, a future function — can create a second active row and the ambiguity returns silently, which is the bypass G2 found. Second, if supersession writes `status='revoked'` without a distinguishable marker, a later investigation cannot tell a routine replacement from a compromise response, and the classification is the whole point of an audit record.

*Condition.* K10.

**SEC-G2-BM-35 — Info — C10's third limb is asserted but not performed.**

*Evidence.* §7.2 says "the objective sentence carries the qualifier"; no objective sentence in this document carries it. The unqualified sentence is at `01:25`.

*Condition.* Folded into K7.

**SEC-G2-BM-36 — Info — the credential's delivery path to a remote-custody subject's device is not designed.**

*Evidence.* §4.9 mints the credential in the response to `bot_bind` and `bot_delegate`, which are called by the guardian or steward. `010:155` admits `custody_mode` values including `remote_signer`, and §4.1 deliberately excludes `custody_mode` from the credential.

*What this is.* Under the founder's PoC — several sub-keys on one device and one card — the subject's key and the credential are on the same device and the response reaches the right vault. For a `remote_signer` bot the key is elsewhere and no channel is described. The design should state the assumption it is relying on rather than leave it to be discovered when a remote signer is first enrolled.

**SEC-G2-BM-37 — Info — two counts in the revision are wrong, and one test name overstates what it tests.**

*Evidence.* §2.2 calls the pairing getter's literal "eight fields"; it returns seven (`vault.ts:876-884`), and the interface has ten members in total, not the nine my own G2 verdict implied. `tests/lib/vault.test.ts:340` is named "preserves all fields" and asserts four of them, which is why it cannot detect the getter drop — the revision's §2.2(b) conclusion is right and the test name is the reason.

*What this is.* Accuracy, not security. Recording it because a design's credibility on the claims I cannot check rests on its care with the ones I can.

---

## 4. The credential envelope (C-5), assessed directly

**The closed set is sound and the count is right.** I counted the twenty-five rows of §4.1: they are twenty-five, they are flat, and each has a stated source and a stated reason. The three deliberate omissions are each justified correctly. Excluding `custody_mode` is right — it names a signing route, not authority, and including it would invite a verifier to treat a route as a permission. Excluding `parent_binding_id` is right for the reason given, and the design is honest that descent is then checkable only through `birth_row_hash` and the spawn log rather than from the credential alone. Excluding a boolean `assurance` is the single most important decision in the section and it is correct: a declared rung is a claim, and a claim is what a credential is not allowed to make about itself.

Two observations on the set, neither a finding. There is no member binding `deleg_ref` to `subject_pubkey` — the delegation row has no `binding_id` and carries only `(group_id, delegatee_pubkey)` — so offline the link between the two references is unverifiable in isolation. At `delegated` the NIP-26 token closes this by construction, because the token string names the delegatee; at `self` nothing is proven anyway. And there is no issuer member when the signature arms are null, which is the correct consequence of `self` proving nothing about who issued the record.

**The reversal of the no-prefix decision is correct, and for the reason given.** My G2 review accepted the no-prefix argument for two domains on the ground that `prev_hash` is a fixed 64 bytes and the split is unambiguous. That argument was about *ambiguity within one concatenation*; it says nothing about *type confusion between two digests over different key sets*. At three domains the credential shares field names with the row payload, and two 64-hex strings that both "look like a digest of that data" can be handed to the wrong checker. Domain separation is the cheap, correct fix, and the `0x00` terminator is the right detail. But the reversal has two consequences the revision does not work through. The first is SEC-G2-BM-20: the formula as published no longer says where `prev_hash` goes. The second is that the tag carries a version (`:1`) while `cred_version` also selects a key set, so a future version change has two mechanisms that must agree and nothing says they do. Both are fixable in a sentence; the first is High because the sentence is missing.

**The assurance ladder is the right idea and its ordering is wrong.** "Derived by the verifier and never declared by the document" is exactly the principle this artefact needs, and the refusal rule — a credential whose content implies a level it cannot support is malformed — is a genuinely good control. The problem is not declaration, it is the verifier's own return rule. `anchored` as defined sits above `delegated` in the ladder's reading order but does not depend on it, so a credential with no authorisation evidence at all can return the highest rung. That is inflation by the verifier rather than by the document, and it is the failure mode the principle exists to prevent. The fix is either to define `anchored` as `delegated` plus an anchor, or — better — to report two independent values, an authorisation rung (`self` / `delegated`) and an anchor status (`none` / `structural` / `confirmed`), because they answer different questions and a single ordered scale invites exactly this confusion. The second finding, SEC-G2-BM-22, is that even a correctly ordered `anchored` would prove less than it sounds: nothing ties the referenced 1040 event to this credential or this birth row, and the verifier reads no block height.

**Can a document inflate its own rung?** Not by declaring one — there is no field for it, and that is right. It can inflate the rung *the verifier reports*, by carrying a well-formed anchor reference, which is SEC-G2-BM-21. It cannot forge a signature or a token, because those are checked. So the answer is: the document cannot claim a rung, and the verifier can currently award one it has not earned.

**What stops a `self` credential being presented where `anchored` is required?** Nothing, today, and that is SEC-G2-BM-25. The verifier returns a level; the relying party must compare. No signature in the design takes a required level, and no consumer in this change-group requires one. Since every credential here is `self`, the comparison is vacuous now — which is why it must be built now, before the first relying party exists and assumes the check is somewhere.

**The two-signature model is correctly motivated and currently inert.** I verified the premise: `DelegationConditions` has exactly three members and `constructDelegationConditionsString` emits only `kind=`, `created_at<` and `created_at>` (`nip26/types.ts:78-96`, `nip26/construct.ts:96-116`). NIP-26 genuinely cannot express group, role, binding identity or the binding's own expiry, so an envelope signature by the delegator is the only way to bind those facts to a key. Two signatures by the same key over two byte strings for two audiences is the right construction, and "the sub-key never signs its own authority" is the right principle.

Two things the founder should know about it. First, it is entirely theoretical in this change-group: `nip26_conditions` is null on every write path, and §4.3.3 says `self` is the level every credential reaches. Second, and more consequentially, §4.3.3's refusal rule makes `issuer_signature` *dependent* on a verifying `nip26_signature`. So the one signature that can bind group, role and binding identity cannot exist unless the NIP-26 token exists — which means the envelope's distinctive assertion is gated behind the field the repository refuses to populate. That coupling is an artefact of reusing `nip26_delegator_pubkey` for two roles; it is not forced by cryptography, and it is the hinge of my answer on D-1.

**The two-expiry model is sound, and the derivation is the most valuable paragraph in the revision.** An identity's death date and a credential's heartbeat answer different questions, and the observation that a permanent adult must not receive a permanent credential is the interaction that makes the whole window work. It is correct, it is not in the amendment, and the revision is right to call it the most important interaction. Two small defects: the ten-year term in `min(issued_at + W, issued_at + 10y)` can never bind and is refused by a later check anyway (SEC-G2-BM-27), and the mint does not clamp `not_after` to the identity's own death date, so a credential can describe itself as valid after the authority has ended.

**The window and the exact/windowed split are correct in mechanism and honestly labelled.** Date facts are self-checking and status facts are not, and the design's mapping of criteria one, three, four and six to exact and two and five to windowed is right. `W = 24 h` with refresh at half-life is a defensible choice for non-value signing, and the reasoning against fifteen minutes — that it would force a round trip for every signing burst, defeating the point of device custody — is the correct trade. Two qualifications belong in the table rather than four pages later: "exact" means exact with respect to a local clock the design explicitly does not defend (§4.6.4), and the status facts are currently unproducible because nothing writes a status (see §6 below).

---

## 5. The vault claim, verified independently

**The designer's factual claim is true.** I read both regions. `vault.ts:636` and `vault.ts:1047` contain the same nine-element literal — `identities`, `frost`, `nwc`, `nfc`, `nip46`, `agents`, `cashu`, `sig4sats`, `settings` — and neither contains `ots`. `storeOtsReceipt` writes to `this.path('ots', …)` at `:1005`. `exportEncryptedBackup` lists only those nine directories and skips only `.keep` (`:1048-1061`). And `types.ts:597-599` still documents the export as "an encrypted backup of the entire vault contents". So the defect the designer found is real, current, and precisely as described: any directory outside the two lists is created lazily by the OPFS backend — I confirmed `resolveDir` passes `{ create: true }` at `vault.ts:138` — and then silently omitted from backup.

**The consequence for OTS receipts is worse than "they are omitted".** A receipt is the local proof that an anchor exists. The founder's direction is that credentials reference NIP-03 events carrying their OTS proofs (`04:26`). If a device is restored from backup, the anchor events may still be re-fetchable by id, but the proofs are gone and the backup promised they would not be. That is why SEC-G2-BM-26 is a condition here rather than a note: the design is about to build the attachment point that depends on the data the vault already fails to carry.

**The placement decision is right, given the defect, and it is right for the reason given.** Putting the record in `identities/` requires no change to either list, keeps `listIdentities()` working because it filters `.nsec` (`:757`), is included in backup because the export skips only `.keep`, and avoids the OTS outcome. Creating a new `authority/` directory would reproduce the OTS defect in a new place, and the designer says so. Choosing not to make the credential a field of `Nip46PairingState` is also right, and the argument is decisive rather than stylistic: the getter drops unknown fields, so a credential stored there would vanish on read. I verified that getter myself — it returns a seven-field literal at `:876-884` while the store path spreads the whole object at `:851-859` — and I went one step further than the revision: `verifyPairingEcho` loads through that getter and refuses when `pairingSecret === undefined` (`bunker.ts:98-103`), so the drop does not merely lose fields, it makes echo verification unreachable through the vault. The designer's caution that this is "an observed defect, not a live bypass claim" is therefore both correct and, in one sense, understated: it is a live *functional* break of the pairing path, latent only because neither function has a production caller.

**Two consequences the placement carries that the design does not state.** First, `deleteNsec` deletes only the key, and the new `deleteAuthorityCredential` has no caller, so the default outcome of deleting an identity is an orphaned custody record (SEC-G2-BM-33). Second, `Vault.path` performs no sanitisation — the designer is right about this (`:512-514`) — so validating `subject_pubkey` against 64 hex before it reaches a path is not optional, and the revision correctly follows the `storeOtsReceipt` precedent rather than the `storeNsec` one. That is the right call and it should survive into G3 verbatim.

**One thing the designer's own finding implies and does not say.** If the two hardcoded lists are a correctness constraint on the vault rather than documentation, then `VaultDirectory` (`types.ts:71-79`) is already stale — it lists eight members and omits `settings`, which `initialize` creates — and treating it as documentation is a choice that should be recorded, not assumed. The design says this in §4.8.2 and it is the right reading; it just deserves to be a stated decision rather than a parenthetical.

---

## 6. "No code writes a revocation anywhere" — verified, and what it does to the design

**The claim is true.** A repository-wide search over `src/` and `netlify/` for revocation writes on bindings or delegations returns nothing. The only `status: 'expired'` writes in the tree are `src/lib/sig4sats/bond-manager.ts:609` and `:612`, a different domain, and there is no `revoked` writer at all — only comments, dashboard readers, and other subsystems' vocabularies. `010:220` admits `'revoked'` and `'expired'` as values, and `010:459`'s table comment declares "Revocation is status = revoked (plus revoked_at) or expiry" — declared, never performed. `delegated_authority` is written in exactly one place in the repository, the insert at `register-identity.ts:988-1001`.

**What that does to a design whose primary revocation mechanism is expiry.** Three things, and the design states the first two.

The first is that the revocation *act* is unexercised, so criterion two cannot be tested end-to-end and the sweep's `revoked` branch is fixture-tested. The revision says this at §2.4, §6.1, §10 and §14, and it is right to.

The second is that the latency budget is a design property with no measurable instance. The revision says this too.

The third it does not say, and it is the one that matters most for the founder's architecture. Because nothing writes a status, `binding_status` and `deleg_status` are **constant-valued in practice**: `'active'` for every row that exists, forever. So the "status facts are windowed" half of the exact/windowed split is a mechanism with no producer, and checks 3e and 3h cannot fail today. The founder has been told that expiry is the primary revocation mechanism and that status is the fast path; in the code as it stands, expiry is the *only* mechanism and status is decoration. That is not a reason to reject the design — the design is what makes the status path buildable — but it is a reason to say plainly that the credential's windowed half will not be exercised until D-2 or a dedicated revocation writer creates the first writer, and that when it does, the window's adequacy must be re-reviewed against a real revocation rather than against a fixture.

There is a related point about D-2 that belongs here. Supersession would create the first revocation writer in the repository. That is a security event in its own right: it converts `'revoked'` from a value nothing produces into a value the system produces routinely, on a path whose semantics are "a newer delegation replaced this one" rather than "an authority was withdrawn". Those are different facts and the schema cannot currently tell them apart (SEC-G2-BM-34).

---

## 7. D-1 — whether to build C-5 at `self`, design only, or reverse the prior token refusal

This is the most consequential question in the review and it deserves a direct answer.

**My recommendation is option (a): build the envelope, the verifier, the vault record and the gate at `self` assurance, and do not reverse the refusal in this change-group.**

The reasoning is not caution for its own sake. The prior refusal — recorded at `register-identity.ts:918-923` and `binding-payload.ts:17-21` — rests on two premises: that nothing in the package validates a token, and that `delegated_authority.delegation_token` is a column a future signer may read as delegation proof. Both premises are still true today. The first would become false only by building a validator, which is a new security property and not a side-effect of building an envelope. The second is a data-flow hazard that does not disappear because the reader moved: under device custody the token would be read by the mint path, stored in a column, copied into a device record, and verified by a third party. Four readers instead of one.

**Does the new architecture change the reasoning, or merely relocate the risk?** It relocates it and it amplifies it. Relocated: the authority claim now lives on a device as well as in a column, so the place where an unvalidated claim can be believed has moved from a server signer to every verifier the credential meets. Amplified, for three reasons. The device copy is long-lived and offline, so a verifier defect is exploitable without any server round trip and without any opportunity for the server to notice. The credential's whole purpose is to be believed by parties who trust neither Satnam nor a relay, so the number of independent verifiers — and therefore the blast radius of one verifier bug — grows with adoption rather than staying inside one service. And at `delegated` the credential would carry a token whose *conditions* determine what the sub-key may sign, so a defect in the strict parser is not a disclosure bug, it is an authorisation bug, on the artefact that authorises signing. None of that retires the original objection; all of it makes the objection more expensive to get wrong.

**There is a fourth path, and it is the strongest thing I can put in front of the founder.** The revision frames the choice as three options and treats `delegated` as reachable only by reversing the token refusal. That is not quite true, because the two signature arms are coupled by a design decision rather than by cryptography. As written, `issuer_signature` is verified against `nip26_delegator_pubkey`, and §4.3.3 refuses an `issuer_signature` that is not accompanied by a verifying NIP-26 signature. So the one signature that can bind group, role, binding identity and the binding's own expiry cannot exist without the token. But nothing requires that coupling. Give the credential an `issuer_pubkey` — which the server already knows, because the caller of `bot_delegate` is authenticated by NIP-98 as the delegator (`register-identity.ts:439-445`, `:967-970`) — and let the delegator sign a **server-constructed** commitment: the server builds the twenty-five-member draft from rows it wrote, returns it, the client signs the canonical bytes, the server verifies the signature before storing and before embedding it in the credential.

That artefact is not the thing the prior refusal was aimed at. The refusal was aimed at a *client-chosen, unvalidated authority claim* stored in a column a signer might read. A signature over bytes the server constructed, verified by the server at write time against a key it just authenticated, is a different object: the client contributes a signature, not a policy. It would reach a rung stronger than `self` for exactly the facts NIP-26 cannot express, without reversing the refusal and without accepting a client-supplied conditions string. It costs a two-phase write or a prepare/commit action, which is a scope addition and its own review — so it is not for this change-group either. But it is the cheapest route to a third-party-verifiable group-and-role authority, and it should be designed before option (c) is considered.

**Under what conditions would reversing the refusal be right?** If the founder chooses (c) notwithstanding, I would require all six of the following, and they are not negotiable individually. A single validation module that is the only place a token is admitted, with a strict parser in which an unknown condition is malformed. Signature verification against the delegator, delegatee binding to `subject_pubkey`, subset attenuation with the empty-set rule of SEC-G2-BM-24, and a `not_after` bound — all present, all tested. The delegator's signature produced on the delegator's device, with the conditions shown to the signer before signing, so a delegator cannot be made to grant a scope they never saw. A negative test battery covering unknown conditions, empty kinds, kinds outside the row's `allowed_kinds`, a delegatee that is not the subject, a widening chain, and a token replayed from another group. The column comment rewritten to say it holds a validated artefact, and the prior refusal explicitly superseded in writing by the founder in the record — otherwise the next reviewer reads the code comment and reopens the finding. And its own gate with its own security review, not folded into this one, because the review that approves an envelope must not also be the review that approves a new authority-acceptance path.

**What the founder should understand about option (a) before choosing it.** It delivers the vault record, the strict parser, the closed set, the domain-tagged digest, the two-function gate, the date-exact checks and the short window — all of which the architecture needs now, and all of which are real. It delivers no signed authorisation at all: every credential is `self`, and `verifyCredential` will say so. That is honest and machine-readable, which is the point. What it does not deliver is any statement about who authorised the credential that a peer can check. If the founder's wedge is a peer verifying authority without trusting an institution, that wedge is not delivered by this change-group under any of the three options except (c), and (c) has the cost above. The fourth path is where I would look next.

---

## 8. D-2 — delegation supersession

**The ambiguity is a real bypass, and the revision is right about its shape.** With a non-unique `idx_da_active` (`010:266-267`), two active delegations can exist for one delegatee — one broad, one narrow. A resolver that picks "any active delegation" turns a revoked narrow delegation into an authorisation if a broader one survives. The credential naming exactly one `deleg_ref` removes the resolver from the signing path, which is a genuine improvement: it moves the choice from a place where it was silent to a place where it can be audited. But it does not remove the choice; it moves it to the mint, and a mint that picks "the newest active row" while the operator believes "the row I just created" produces a credential the operator did not intend, with no error.

**The designer's recommended option — supersede in the same request — is directionally right and structurally incomplete.** Right, because it leaves exactly one active row, it gives the mint an unambiguous answer, and it does not brick the second delegation the way "refuse when ambiguous" would. Incomplete in three ways, and all three are cheap to fix in this change-group rather than later.

First, the guarantee is a write-path convention unless the schema enforces it. `idx_da_active` should become a **partial unique index** — `UNIQUE (group_id, delegatee_pubkey) WHERE status = 'active'` — so that any writer, present or future, including `satnamd` and an operator with SQL, cannot recreate the ambiguity. The database is unapplied (`010` is bannered), so there is no existing data to conflict, and `015` already depends on `010`; adding the index costs nothing and converts a convention into a fact. Without it, the ambiguity is one careless insert away from returning.

Second, supersession must be distinguishable from a security revocation. It writes `status = 'revoked'` on a row that nobody decided to revoke; the decision was to replace it. A later investigation that finds a `revoked` delegation cannot tell which of the two happened, and the schema has `revoked_at` but no reason. Add a nullable `superseded_by uuid` (or a `revocation_reason` text with a closed vocabulary) in `015`, with a CHECK tying it to `status = 'revoked'`, and have the supersession path set both it and `revoked_at`. `da_revoked_after_creation` (`010:257-259`) permits a null `revoked_at`, so this must be enforced rather than assumed.

Third, if supersession is approved, the mint must **refuse** rather than choose when it nonetheless finds more than one active row — a fail-closed guard for the case where the index was dropped, the data predates it, or a writer bypassed it. Refusing at mint is cheap; choosing silently is the defect G2 recorded.

My view on the two rejected options is that the revision's reasoning is correct. Carrying all active delegations is a privilege escalation because the union of kinds is wider than any one delegation, and the design is right to name that rather than treat it as a convenience. Refusing when ambiguous is safe and bricks a second delegation while nothing can revoke the first, which is true today and becomes false the moment supersession exists — so the ordering matters: supersession first, refusal second, never the reverse.

---

## 9. D-3 — the policy constants

**`W = 24 h` is defensible and the reasoning for it is correct, but it is not a money-plane constant and the design should say so in the decision itself.** The credential never authorises value (`§4.4.3`, `§6.2`), and the money plane fails closed with no grace and is enforced by `satnamd` against its own twenty-minute capability. So the failure `W` admits is bounded to non-value signing: a revoked sub-key can keep signing kinds one, four and forty-two for up to twenty-four hours from its last refresh, twelve hours in steady state. The concrete instance is a steward revoking an offspring's delegation at 09:00 while the offspring's device last refreshed at 08:59; for the next day the device will sign public posts and encrypted messages as that identity, on a device the steward believes is out of service. Under this change-group that window is not even bounded, because nothing writes a revocation; the twenty-four hours becomes real only when the first revocation writer exists (D-2 or a dedicated writer). The design says this and I credit it.

**`G = 7 d` is the harder constant, and I would not apply it to a first trust edge.** Seven days is a defensible grace for *renewing* an existing relationship, where refusing a real in-person meeting because a card was offline is the worse error and the edge can be withdrawn later. It is not defensible for *creating* a new one: a credential that has been dead for a week is evidence that the authority ended, and a new trust edge built on it is a new claim about a person rather than a maintenance of an old one. The design's own justification — "a trust edge can be withdrawn later, provided it is marked" — depends on a withdrawal mechanism that this change-group does not build and does not name. So the failure `G` admits is: a trust edge created from a credential known-dead for up to seven days, marked probationary in the attestation, with no path in the design to withdraw it. My recommendation, offered as policy for the founder rather than as a mechanism: `G = 7 d` for renewal of an existing edge, `G = 0` for the first edge with a peer, and the stale marker recorded in both cases. That is a one-line policy change with no effect on the mechanism, which is the right property for a constant.

**The exact/windowed split is correctly drawn.** Date facts are self-checking, status facts are not, and the mapping of criteria one, three, four and six to exact and two and five to windowed is the correct consequence of that difference rather than an accommodation. The single qualification I would put in the table itself is that "exact" means exact with respect to a local clock the design explicitly does not defend against (`§4.6.4`); a QA reader taking the table alone would mark it met without that qualifier.

---

## 10. The other assessments the task asked for

**The two named functions: the permissive outcome is no longer a default, but it is not unreachable.** `authorizeRequest` keeps its five arguments and its behaviour; `authorizeDelegatedRequest` takes seven; a `@ts-expect-error` test proves a five-argument call to the second does not compile. That removes exactly the defect I recorded, which was that the permissive outcome sat on the default value of an optional parameter. It satisfies C1 as I wrote it. It does not make the permissive path *structurally* unreachable: `authorizeRequest` is exported, callable, and documented as performing no authority check. The stronger construction — a branded result type that only the delegated function can produce, required by the signing seam — is not used. I would not block on it, but I would say plainly that what has been achieved is *explicitness*, not *unreachability*, and that the difference matters more under device custody than it did before, because the predicate is now the only gate on the device. If a capability token is cheap in G3, it is the durable fix; if not, it should be recorded as a residual rather than described as structural.

The ten typed reasons are consistent between §5.2's table and §5.3's list, and the revision correctly notes that the union is spelled twice (`presence.ts:67` and `:70`) — I verified both lines — so a one-site edit would compile in one place and fail in the other. That is a real trap avoided.

**SEC-008 applied four times, and the deliberate inversion.** The rule is applied to `not_after`, `binding_expires_at`, `deleg_expires_at` and the existing pairing expiry, and the design states the inversion in a three-row table: absent `pairing.expiresAt` means never expires (pinned by `tests/lib/nip46-bunker.test.ts:239-244`, which I verified), absent `binding.expires_at` means a permanent identity, absent `credential.not_after` means refusal. **The inversion is safe, and it is safe for structural reasons rather than documentary ones.** `not_after` is a non-nullable member of the credential type, and §4.5 step 1 requires every member of the closed set to be present, so absence is a parse failure before any expiry logic runs; the three separate statements of the rule are belt and braces. The footgun is real for an implementer who knows the pairing behaviour and writes `if (credential.not_after)`, which is a fail-open — but that shape is caught by the named test. One refinement: the test should **delete the key** from the parsed object rather than pass `undefined`, because `undefined` is what the type system already forbids and a JSON object without the key is the realistic hostile input. That is a one-line change to the test construction and it is the difference between testing the type and testing the parser.

**The two condition parsers.** Verified exactly as claimed. `nip26/verify.ts:100` reads `// Unknown conditions are silently skipped (forward compat)` and the loop does nothing with an unrecognised term. `nip98/verify.ts:246` reads `// Unknown condition types are treated as unsatisfied (strict mode)` and the `else` branch returns false. The consequence the revision draws is right: an `amount<5000` condition would be invisible on the library path and fatal on the authentication path. I would add one nuance the revision does not state, because it changes who is harmed: on the authentication path an unknown condition fails the *delegator's own* authorisation event, so a delegator who signs a token with an unknown term has disabled their delegatee rather than widened them. The dangerous direction is the library path, where a credential verifier built on `verifyDelegation` would accept a token carrying a condition it never enforces. That is exactly why the design's strict rule is correct, and it is correct for a better reason than "an authority carrier must fail closed": it is the only direction in which the two paths agree about what a token means.

**The Proof of Life carrier mismatch.** The mismatch is real and the revision finds it: `POL_EVENT_KIND = 30078` (`proof-of-life.ts:156`, documented with an `ots` tag that the tag list at `:498-509` never emits) while `src/lib/ots/nip03.ts` is kind 1040 with `e`, `p` and `alt` tags and the proof in content. The ceremony design is corrected at the seam — §8 points `seam_anchor` at a kind:1040 event id, and §6.3 says the deferred carrier must be 1040 "or an event that anchors to one, not today's kind:30078". That is the right correction. What the revision does not say is what 30078 costs, and the cost is not merely "a different kind": 30078 is a parameterised-replaceable event addressed by `d` tag, so a relay keeps only the latest version and the author can replace it at will. A proof-of-life attestation is meant to be non-repudiable and permanent, and the challenge commitment — the field the entire anti-replay argument rests on — would live in an event its own author can overwrite. That is SEC-G2-BM-31, and it means the deferral note needs one more sentence: the commitment must live in an immutable carrier, not a replaceable one.

**The honest concessions: correctly stated, with two over-claims inside them.** The SUN concession is the strongest part of the amendment response. Naming the two properties separately — liveness, which challenge-response gives, and originality, which it does not — and setting out the three conditions under which a card could claim originality (on-card generation, non-extractable key, no issuer copy) is more precise than the founder asked for, and treating the card as a carrier rather than an authenticator until those are proven is the correct posture. The ceremony concession is also correct: "freshness is checkable by the two participants; agreement is checkable by everyone" is exactly the right asymmetry, and the reason it is a property rather than a defect — an attacker replaying one party's old attestation cannot produce the counterpart's matching commitment — is sound. The card-as-carrier concession is likewise correct and correctly limited.

The two over-claims are both inside the honesty sections, which is where they matter most. §6.3 says a third party can check "that the claimed block height is consistent with the anchor", and the verifier the design cites cannot: `nip03.ts` carries no block-height field and `verifyAttestationBinding` does not parse the proof. And §4.5 says the record is "unmodified since the digest was taken", which at `self` is a checksum rather than an authenticator — anyone who can write the record can recompute the digest. The design is otherwise scrupulous about saying what it does not prove, which is why these two sentences stand out and why they should be corrected rather than left to a careful reader.

So the answer to "is the design claiming more assurance than it delivers" is: almost never, and in exactly two sentences, plus one structural case (the `anchored` rung) where the verifier's own rule would report more than it has earned.

---

## 11. Conditions that must be met before G3 opens

Each names the artefact and the test, because a condition QA cannot test at G5 is not a condition.

**K1 — the row-hash construction is stated in full, including `prev_hash` and the domain tag, and the chain commitment is proven.** The design must publish the formula it intends, in the form `row_hash = sha256(ascii(domain_tag) || ascii(prev_hash) || utf8(canonical_row))` or whatever form it chooses, and §4.5's verification step and §4.2.3's formula must agree. *Verified by:* two tests. Two rows with identical payloads and different `prev_hash` values must produce different `row_hash` values; and a row whose `prev_hash` is changed in a test double that bypasses the constraint must fail its own hash recomputation. QA runs both and reads the formula against the DDL comment. Closes SEC-G2-BM-20.

**K2 — the `anchored` branch is fail-closed in this change-group.** Either `verifyCredential` refuses any non-null `seam_anchor` as `authority-credential-malformed` until the anchor work lands, or it is built with (i) `anchored` requiring `delegated` and (ii) a check that the referenced kind:1040 event's `e` tag names an event that commits to this credential or to `birth_row_hash`. The first is simpler and is my recommendation. *Verified by:* a credential with no signature arms and a non-null `seam_anchor` returns `self` (or is refused), never `anchored`; and, if the second route is taken, a well-formed but unrelated 1040 event id does not yield `anchored`. QA runs both against a fixture. Closes SEC-G2-BM-21 and -22.

**K3 — `suspended` is not treated as a terminal state by the sweep.** Either remove `'suspended'` from the sweep's terminal set and from `se_terminal_status_vocab`, or introduce a distinct terminal state that a suspension can only reach by an explicit act. *Verified by:* birth, then suspend, then reinstate — no tombstone exists and the binding signs; then revoke — exactly one tombstone. QA runs the sequence. Closes SEC-G2-BM-23.

**K4 — an empty kind set is malformed, and the subset rule treats it as unrestricted rather than as narrowest.** *Verified by:* a token whose conditions are `created_at<…` with no `kind=` term is refused as `authority-credential-malformed`; and a child whose `allowedKinds` is empty and whose parent's is not fails `verifyAttenuation`. QA runs both. Closes SEC-G2-BM-24.

**K5 — the verifier takes a required assurance level and refuses below it.** `verifyCredential(record, { requiredAssurance })` returns a typed refusal when the proven level is below the requirement, or the design states in the acceptance mapping that no consumer in this change-group requires above `self` and that the parameter is a precondition for any later consumer. The first is testable and is my recommendation. *Verified by:* a call requiring `delegated` on a `self` credential refuses with the named code. QA runs it. Closes SEC-G2-BM-25.

**K6 — `ots` is added to both hardcoded directory lists, and the backup round-trip test covers a receipt.** *Verified by:* store an OTS receipt, export, import into a fresh vault, read the receipt back; and a grep showing `'ots'` present in both `vault.ts:636` and `:1047`. QA runs the test. This is a two-line change with no dependency and no new function. If the founder declines it, it becomes a recorded risk with the consequence named: anchor proofs vanish on device restore while the backup promises completeness. Closes SEC-G2-BM-26.

**K7 — four precision corrections, each a text change QA can read.** The dead ten-year term in `not_after` is removed and the mint clamps `not_after` to `min(issued_at + W, binding_expires_at, deleg_expires_at)`; the relay grammar becomes `^wss://[\x21-\x7E]{1,2048}$`; §4.5's "unmodified since the digest was taken" is qualified to say `cred_digest` is an integrity check and not an authenticator at `self`; the kind check requires every element of `requestedKinds` to be in the allowlist; and §7.2's claim about the objective sentence is either made true or removed. *Verified by:* QA reads the five sentences and runs the multi-kind refusal test. Closes SEC-G2-BM-27, -28, -29, -32 and -35.

**K8 — the `spec` closed set is enumerated in the governing document.** Either the ten members are listed in the revision, or `01-design-engineering-lead.md`'s §4.5 is declared normative for them by explicit reference. *Verified by:* QA compares the set in the design against the key list in the unknown-key rejection test, and requires equality. Closes SEC-G2-BM-30.

**K9 — the ceremony deferral note states that the challenge commitment must live in an immutable carrier.** The sentence is added to §8 and §6.3, and the deferred design is bound by it. *Verified by:* QA reads the note; the binding is a design constraint on work not yet built, so the test is textual and is recorded as such. Closes SEC-G2-BM-31.

**K10 — D-2's answer, if it is supersession, is schema-enforced and distinguishable.** `015` adds a partial unique index on `(group_id, delegatee_pubkey) WHERE status = 'active'`; the supersession path sets `revoked_at` and a distinguishable marker (a `superseded_by` column or a reason vocabulary) in the same request; and the mint refuses rather than chooses if it ever finds more than one active row. *Verified by:* two successive `bot_delegate` calls for one delegatee leave exactly one active row; the superseded row carries a non-null `revoked_at` and the marker; a direct insert of a second active row is refused by the index; and a credential minted before the supersession is refused after a refresh. QA runs all four. Closes SEC-G2-BM-34.

**K11 — the acceptance table carries two qualifiers.** §5.5 states that "exact" means exact with respect to a local clock the design does not defend, and that neither predicate has a production call site, so criteria one to six are proven by unit tests of a function the signing path does not yet call. *Verified by:* QA reads §5.5 and greps the tree for a caller, confirming both statements are present and true. Closes the two precision defects under C1.

---

## 12. What I could not verify

The following are limitations, stated as such, and none changes the verdict.

No test, typecheck, build or invariant check was run. There is nothing new to run: the design contains no code. The counts the revision repeats — twenty-one production and twenty-two dev dependencies, eight function files, `014` as the highest migration — are read by the revision from `package.json` and the invariant script, and I re-read `package.json`'s scripts block to confirm there is no `typecheck` script, but I did not re-run `check-invariants.mjs`.

No database was contacted, so every SQL fact here is a reading of DDL text. Specifically: the PostgREST error shape that §5.2's `23505` discrimination depends on (the revision's RV-1, unresolved); the behaviour of an FK `SET NULL` firing a `BEFORE UPDATE` row trigger, and of a cascade `DELETE` firing a `BEFORE DELETE` row trigger, which I take from documented Postgres semantics exactly as I did at G2; and whether `ALTER TABLE … ADD CONSTRAINT` against a table created by a bannered migration behaves as intended at apply time. The `014` trigger's `ERRCODE` I did verify, because it is text in the file.

`netlify/functions/register-identity.ts` was not read in full (1,431 lines). I read 780–1014 in full, which covers the birth path, the delegation path, the token refusal, the delegatee lookup and the insert, and I searched the whole file for `delegated_authority` and `nostr_identity_bindings`. Claims about regions outside those windows rest on the revision's citations.

`src/lib/nfc/proof-of-life.ts` was not read in full (824 lines). I read 60–180 and 460–560 in full and confirmed the `getNfcKey(cardUid, 'pubkey' as any)` call site by search. I did not trace the runtime consequence of that call — that `peerPubkey` becomes an empty string for any card not registered under an unofficial filename — because it depends on the card manager's behaviour, which I did not read.

`satnamd` was not searched again in this pass. The revision's RV-4 says G2's search found zero references to the authority tables and that it did not re-run it. I did not re-run it either, and no decision in this verdict depends on it: the credential is minted by this repository's function.

`tests/functions/register-identity-bot-actions.test.ts` was not read in this pass. The revision's claim that the two offspring cases at `:426-465` must change is carried from my G2 review, where I read them.

`nip26/graph.ts:260` — cited as the one production caller of `verifyDelegationChain`, which is why the revision changes the credential verifier rather than the library — was not read. The reasoning holds whether or not that count is exact, because not changing a shared library to serve a new caller is right on its own terms.

Whether the `anchored` branch can be exercised by a fixture in G5 depends on how the anchor seam is stubbed. K2's first route avoids the question by refusing any non-null anchor, which is why I recommend it.

---

## 13. Required output format

**Objective.** Perform the G2b independent security re-review of the revised design after the founder's architecture change to device-side credential custody: check my own twelve G2 conditions one at a time against the revision text and the source it cites, assess the new credential envelope as the load-bearing artefact, verify the vault claim and the "no revocation writer" claim independently, give a view on the three surfaced founder decisions, and return a verdict with conditions that QA can test at G5.

**Inputs used.** `04-founder-decisions-and-architecture-amendment.md` (governing, read in full), `05-design-revision-engineering-lead.md` (933 lines, read in full), `02-security-design-verdict.md` (413 lines, read in full), `00-work-order.md` (read in full); and, read directly for verification rather than taken from citations: `src/lib/vault/vault.ts` (regions 100–170, 500–680, 720–900, 985–1114), `src/lib/vault/types.ts` (regions 60–220, 425–545, 560–691), `src/lib/nip46/bunker.ts` in full, `src/lib/nip46/presence.ts` (55–114), `src/lib/nip26/verify.ts` (80–259), `src/lib/nip26/construct.ts` (85–144), `src/lib/nip98/verify.ts` (160–309), `src/lib/nfc/proof-of-life.ts` (60–180, 460–560, plus targeted search), `src/lib/ots/nip03.ts` in full, `src/lib/bots/binding-payload.ts` (100–154), `src/lib/circle-of-trust/types.ts` (20–94), `database/migrations/010_bot_identity_and_delegation.sql` (203–267, plus targeted search), `database/migrations/014_sign_event_audit_append_only.sql` in full, `netlify/functions/register-identity.ts` (780–1014, plus targeted searches), `tests/lib/nip46-bunker.test.ts` (228–297), `tests/lib/vault.test.ts` (336–380), `package.json` (scripts). The Company OS authority set was read first, in the mandated order.

**What I found, drafted, or changed.** The revision is a substantial improvement: it closes nine of my twelve conditions, two partially, and one by deletion rather than mitigation, and it corrects a line-range citation error in my own G2 verdict. It also discovers three facts I had not found — that `delegation_token` is null on the only write path, that no code writes a revocation anywhere, and that the two NIP-26 condition parsers disagree in opposite directions — and all three are true; I verified each independently. Against that, I record eighteen findings, three of them High, all in the new material. The first is that the domain-separated digest formula as published no longer says where `prev_hash` enters, so a literal implementation would produce a chain whose rows do not commit to their predecessors while every test in §10 still passes; that is the core tamper-evidence property of C-3. The second is that the `anchored` rung is defined independently of `delegated`, so a credential with no authorisation evidence can return the highest level — assurance inflation by the verifier's own rule, which is the one failure the "derived, never declared" principle exists to prevent. The third is that a born binding that is suspended reversibly is treated as dead, so an ordinary suspend-and-reinstate writes a permanent false death into an append-only record, which is the same class of harm as G2's C4 in the case C4 did not cover. The remaining findings are one Medium on empty kind sets passing attenuation, one on no consumer requiring a rung, one on OTS receipts still missing from backup while the anchor seam is built on them, one on the replaceable Proof of Life carrier, and eleven Low or Info precision items.

**Assumptions and conflicts.** Three conflicts are surfaced rather than reconciled. The revision asserts at §7.2 that "the objective sentence carries the qualifier"; no such sentence exists in the revision, and the unqualified one is in the document it supersedes — recorded as a partial closure of C10 rather than absorbed. The revision's §5.5 calls the five-argument function "untouched" while §9 says it becomes a wrapper; the behaviour and the test evidence are what matter, and the wording should be corrected. And the revision's D-1 frames `delegated` as reachable only by reversing a recorded security refusal, which is true of the two signature arms *as coupled by §4.3.3* but not of the underlying cryptography; I set that out in §7 as a fourth path rather than accepting the framing. One assumption is stated as such: the referential-action trigger behaviour behind SEC-G2-BM-20's companion constraint reasoning is taken from documented Postgres semantics, not observed.

**Claims requiring verification.** The PostgREST error shape that the `23505` constraint-name discrimination depends on; whether any writer outside this repository touches the authority tables (not re-searched in this pass); the runtime consequence of the `getNfcKey(cardUid, 'pubkey' as any)` call; and whether `nip26/graph.ts:260` is the only production caller of the chain verifier. Each is named where it bears on a finding, and none is load-bearing for the verdict, because every condition stands on the design text and the code I read directly.

**Risks, blockers and dependencies.** `015` remains blocked on lifting `010`'s banner, and nothing here proposes lifting it. `delegated` assurance remains blocked on D-1 and on reversing a recorded refusal, and I recommend it stay blocked. The revocation latency bound remains unmeasurable because no revocation writer exists, and this is a stronger statement than the revision makes: the status fields are constant-valued in practice, so the windowed half of the exact/windowed split cannot fail today. The principal residual design risk is that the credential's three seams are reserved now and attached later, so the assurance machinery is being built before the things that would exercise it; K2's fail-closed treatment is the mitigation.

**Recommended next action.** Return the revision for K1–K11. Put D-1, D-2 and D-3 to the founder in parallel, with D-1 carrying the fourth path in §7 because it changes the option set the founder is choosing from. Do not open G3 until K1–K6 and K8 are closed in the design text and K7, K9, K10 and K11 are either closed or explicitly deferred with a named owner. Keep the four carried G4/G5 items — Q1 through Q5 — on the checklist, and add one: re-review the window's adequacy at the moment the first revocation writer is built.

**Founder approval required: Yes.** D-1 (whether C-5 is built and at what assurance, and whether to consider the fourth path), D-2 (delegation supersession, which changes write semantics and creates the first revocation writer), D-3 (the policy constants, and specifically whether grace applies to a first trust edge), and K6 if the founder prefers to accept the OTS backup omission as a recorded risk rather than fix it.

---

*Path created by this task: `C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\10-october\22-plan-bot-mother-lineage-expiry-build\06-security-design-verdict-g2b.md`. Checkpoint: `checkpoint-security-g2b-2026-10-21.md` in the same folder, created before the first command. No other file was written, no commit or branch was created, no process was spawned, and no database, relay, `.env` file or credential was touched.*

---

## 14. Lesson candidates (staged inline, not written to any ledger)

**2026-10-21 — A domain-separation change to a hash construction is a change to the chain, not just to the digest.** When a prefix is moved into a domain tag, the document must restate the full composition (`tag || prefix || payload`), because every per-row and walk test still passes on a construction that has silently stopped committing to the predecessor. Source: satnam G2b, SEC-G2-BM-20.

**2026-10-21 — An assurance ladder must be ordered by dependency, not by prestige.** A higher rung that does not require the rung below it will be awarded on weaker evidence than the rung it outranks; prefer two independent axes (authorisation, anchoring) over one ordered scale. Source: satnam G2b, SEC-G2-BM-21.

**2026-10-21 — "Terminal status" must be checked against reversibility before an append-only record treats it as death.** A status that a UI describes as "stops signing" is not the same as a status that ends an identity, and the difference is permanent once written to an append-only chain. Source: satnam G2b, SEC-G2-BM-23.

**2026-10-21 — A prior refusal to store a client-supplied authority claim is not reversed by relocating the reader.** Device custody multiplies the readers and removes the server's chance to notice, so the cost of reversal goes up, not down; and where the refusal exists because the *content* is client-chosen, a signature over server-constructed bytes is a different artefact that may reach the same assurance without the reversal. Source: satnam G2b, D-1.

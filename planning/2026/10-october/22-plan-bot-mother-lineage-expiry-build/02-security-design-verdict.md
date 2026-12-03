---
type: review
date: 2026-10-21
project: satnam-v0.2
status: complete
gate: G2 — Security design review
role: security-agent
plan_id: 22-plan-bot-mother-lineage-expiry-build
verdict: APPROVE-WITH-CONDITIONS
tags: [bot-mother, spawn-log, lineage, expiry, bunker, canonicalisation, spec-hash, migration-015, security-verdict, satnam-v0.2]
---

# Security Design Verdict — G2

**Verdict: APPROVE-WITH-CONDITIONS — the migration and hash-chain core is sound enough to implement, but C-2's enforcement claim is not approved as designed, the new `bot_authority_snapshot` action as specified is an unauthorised read of tenant authority data, and five High findings must be closed in the design before G3 may open.**

This verdict is written against `C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\10-october\22-plan-bot-mother-lineage-expiry-build\01-design-engineering-lead.md` (1029 lines, read in full) and the canonical work order beside it (124 lines, read in full), with the three predecessor analysis files at `C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\10-october\21-plan-bot-mother-lineage-expiry-bridge\` read in full and `02-evidence-verdict-lineage-and-clock.md` treated as superseding where they differ.

No code was written, no migration was created or applied, no database, relay or `.env` file was opened, no credential was read, no branch or commit was created, and no subagent was dispatched. Commit SHAs created by this task: **none**.

---

## 1. Assessed scope and method

The assessed artefact is a design document, not an implementation, so this review tests the design's internal consistency against the code and schema it claims to describe. Every load-bearing claim in the design's §2 was checked against the file and line it cites. Every DDL intent in §3 was read against the migration house style it claims to copy (`010`, `011`, `014`). Every behavioural claim about the birth path was read against `netlify/functions/register-identity.ts`. Every claim about the bunker was read against both artefacts that carry that name.

The strongest single evidence step in this review was fetching RFC 8785 from `rfc-editor.org` and reading it, because the design explicitly assigned that check to this reviewer as RV-1 and because the canonicalisation section is where a silent break would live. That read both confirmed and corrected parts of §4; the results are in §4.1 below.

Surfaces covered: migration `015` DDL (all constraints, indexes, triggers, RLS), the canonicalisation and hash rules, the concurrency protocol, the bunker predicate and its new sixth parameter, the snapshot action, the birth and tombstone write paths, the acceptance-criteria mapping, the cap constraints (`S1`, `S8`, `S9`), the banner state of `008`–`015`, and the deploy ordering.

Surfaces not covered, stated as limitations rather than skipped: no test, typecheck or build was run (there is nothing new to run, and running the existing suite is G5's job); no database was contacted, so every SQL fact asserted here is a reading of DDL text, not an observed behaviour; `netlify/functions/register-identity.ts` was read in the regions the design cites rather than in all 1,431 lines; the `satnamd` tree was read as `bunker.ts`, `capability.ts`, `package.json` and a repository-wide search for database references, not in full.

---

## 2. The governing question: is the founder's instruction satisfiable, and where?

The founder's instruction in the current task was, verbatim, "Yes, the bunker should read delegated_authority." The work order operationalises that at `src/lib/nip46/bunker.ts` (`00-work-order.md` line 28). Two distinct artefacts carry the name "bunker", and the answer differs between them. This section is the most important thing in this verdict, so it is stated before the findings.

**The client bunker cannot read the table, and no change inside its own repository can make it.** `C:\Users\ov1kn\Documents\satnam-v0.2\src\lib\nip46\bunker.ts` imports only `./presence.js` and `../vault/types.js` (lines 28-40) and holds no database client; its module header pins the design intent that decrypted requests are held "in memory only" and the approval queue is "memory only, never persisted" (lines 9-12). The tables are service-role-only by RLS with a `*_service_only` policy on the `service_role` claim (`010_bot_identity_and_delegation.sql` lines 385-419) and `REVOKE ALL ON TABLE ... FROM anon, authenticated` with `service_role` deliberately excluded (lines 421-426). There are exactly four ways a browser could read those rows, and only one of them is defensible: ship a service-role key to the browser (unacceptable — it hands every tenant's authority graph to any PWA user), relax RLS or grants to `authenticated` (breaks tenant isolation outright), server-mediate the read and hand the browser a copy (this is what the design proposes as C-2a — note that in this option the bunker is not reading the table at all), or move the decision to a server that holds the credential.

There is a second, structural reason the client bunker cannot be the enforcement point, and it is stronger than the credential argument. The bunker has no way to know **which binding** a request is about. `Nip46PairingState` carries `ephemeralPubkey`, `ephemeralSecretKey`, `remotePubkey`, `connectUri`, `establishedAt`, `expiresAt`, `relays`, `declaredMethods` and `signEventKinds` (`src/lib/vault/types.ts` lines 92-113) — there is no `binding_id`, no `group_id`, and no subject identity. The design's own signature adds `binding` and `delegation` to `authorizeRequest` as parameters supplied by the caller (§6.2), which is the tell: the subject of the check must be told to the function, because the function cannot derive it. A check whose subject and whose verdict are both supplied by the party being checked is a pre-check, not a control.

**The daemon bunker is the only artefact that can be the enforcement point, and it cannot be made one inside this change-group.** `C:\Users\ov1kn\satnamd\src\lib\bunker.ts` is the one that actually authorises a signature. It holds the signing key through `_getSeckeyForSigning()` (line 177) and signs through `finalizeEvent` (lines 176-188); its gate is `authorizeAgentSigningRequest` (lines 117-173), which resolves an in-memory `Capability` by `sessionId` (`capability.ts` lines 36, 88-96) and denies with typed reasons. That is the shape a delegated-authority check belongs in: server-side, at the decision point, before the key is used, with a fail-closed denial that the caller cannot talk its way past.

But the daemon cannot read `delegated_authority` today, and not merely because nobody has written the code. `satnamd/package.json` has no database dependency at all, a repository-wide search returns **zero** references to `delegated_authority`, `nostr_identity_bindings` or `spawn_events`, and the code is explicit that it does not call Supabase (`src/index.ts` line 665: "NO Supabase call"). More decisively, the object it would join on does not exist: `Capability` carries `sessionId`, `agent_pubkey`, `audience`, allowlists, amounts and an expiry (`capability.ts` lines 11-27) but **no `group_id`, no `binding_id` and no `delegation_id`**. Without a tenant key on the capability, the daemon cannot even address the row it would check; it would have to be matched by `delegatee_pubkey` alone, which crosses tenant boundaries because `delegated_authority` is keyed on `(group_id, delegatee_pubkey)` with a non-unique index (`010` lines 219, 266-267).

So the honest answer is this. **The founder's instruction is satisfiable, and the technically coherent reading is the daemon bunker — but only with four things this change-group does not authorise: a Supabase client and a service-role credential inside `satnamd`; a tenant or delegation reference added to the `Capability` object and its issuance path; a fail-closed policy for database unavailability at signing time (a signing decision that depends on a network read is a new availability dependency); and its own security review, in a different repository, on a host that would then hold both the registrar secret key and the service-role key.** That is a founder decision to open a second change-group, not something the Engineering Lead or this gate may resolve by substitution.

The client reading is not technically coherent as an enforcement point, for the two reasons above. What the design does instead — C-2a, a server-mediated snapshot — is a legitimate mechanism, but it must be described for what it is: **a client-side pre-check that stops an honest client from signing after expiry.** It provides no protection against a modified client, which can pass a fabricated snapshot or decline to call the function at all. The design currently presents C-2 as satisfying the acceptance criteria "an expired `delegated_authority` row cannot sign" and "a binding whose status is not `active` cannot sign" (§6.3, §6.7, §10 decision 1). Those criteria are not met at system level by a client-side check, and the gate must not record them as met.

For this change-group the coherent options are therefore two, and both preserve the useful part of the work. Either keep the pure predicate and the seven typed reasons as a tested library function and explicitly record that C-2 is unwired (which is what §6.7's fallback already says), or keep it as the client pre-check with the limitation named in the acceptance-criteria mapping. The authoritative enforcement of delegated-authority expiry should be recorded as a founder decision to be taken at the daemon.

**Founder decision required: which reading governs?** This is a decision surface, not an agent's call, because the two readings produce different deliverables and the work order's `S9`-respecting snapshot only exists to serve the client reading.

---

## 3. Findings ledger

Plan-local identifiers are used (`SEC-G2-BM-nn`) because the satnam repository carries its own finding series and the Company OS ledger's next free block is `SEC-2026-168` after `SEC-2026-167`. Nothing was written to any ledger; a ledger entry is a separate, founder-directed action.

### SEC-G2-BM-01 — Critical scope error: C-2 is not an enforcement boundary

**Severity: High.** **Evidence:** design §6.2 (the snapshot is a parameter supplied by the caller), §6.7 (the client caches a server-mediated snapshot), §1 and §6.1 (`authorizeRequest` has no production call site — independently verified by a repository-wide search, which returns only the definition at `bunker.ts:148` and calls in `tests/lib/nip46-bunker.test.ts`); `src/lib/nip46/bunker.ts:148-202` (pure function); `src/lib/vault/types.ts:92-113` (pairing state carries no binding or group identity); `010:385-426` (service-role-only, revoked from `anon`/`authenticated`).

**What breaks if this ships as written.** The design will report that an expired delegation "cannot sign". In fact an honest client will refuse, and a modified client will sign. Because the same client holds the signing-key seam (`bunker.ts:9-12, 176-188` in the daemon; `bunker.ts` header lines 17-25 in the client), an attacker who controls the client does not need to defeat the check — he simply does not run it. The founder will believe a security property was delivered that was not, and the acceptance criteria will be marked met against the wrong layer.

**Condition (G3-blocking, C1).** The design revision must (a) state in §1, §6.7 and §10 that C-2 is a client-side correctness pre-check and is **not** an enforcement boundary against a compromised client; (b) re-map acceptance criteria 1–6 to "on a client that runs the check"; and (c) make the delegated call site type-safe so that omitting the snapshot is a compile error rather than a silent permissive path — a discriminated union or two separately named functions, with a `@ts-expect-error` test proving a five-argument call cannot reach a delegated decision. QA verifies by reading the revised mapping and by running `npm run lint`, which compiles the `@ts-expect-error` assertion.

### SEC-G2-BM-02 — The snapshot action has no caller authorisation and no delegation-selection rule

**Severity: High.** **Evidence:** design §6.7 ("returning the two rows for one `binding_id` scoped to one `group_id`") and §11 (the diff adds "one branch that reads the two rows scoped to `(group_id, binding_id)`"); no authorisation predicate is stated anywhere in §6.7, §10 or §11. `netlify/functions/register-identity.ts:484-487` is the action allowlist; `:335-361` is the `requireActiveGuardianOrSteward` helper that every existing bot write uses (`:806-809`, `:967-970`); `:439-445` is NIP-98 verification. `010:211-224` shows `delegated_authority` has **no `binding_id` column**: the only join is `(group_id, delegatee_pubkey)`, and `idx_da_active` (`010:266-267`) is not unique, so several live delegations per delegatee are permitted.

**What breaks if this ships as written.** NIP-98 proves *who* is asking; it does not prove *that they may ask*. As specified, any Nostr keypair that can produce a valid NIP-98 event can read the binding status, expiry, role, custody mode, parent, and the delegation's status, expiry, allowed kinds and delegator for any `(group_id, binding_id)` it can obtain. That is a cross-tenant read of the most sensitive authority metadata in the system, on a service-role path, with no audit row. Separately, "the delegation" is undefined: with two active delegations for one delegatee, one broad and one narrow, the resolver's choice decides whether a sign is authorised, and the design does not say how the choice is made. A resolver that picks "any active delegation" turns a revoked narrow delegation into an authorisation if a broader one survives.

**Condition (G3-blocking, C2).** The action must call an authorisation predicate **before** the read, and the only acceptable predicates are (i) caller is an active guardian or steward of that exact `group_id`, using the existing helper, or (ii) caller pubkey equals the binding's `pubkey` (self-read). The design must define delegation selection explicitly — recommended: return **all** delegations matching `(group_id, delegatee_pubkey)` and have the predicate require the specific envelope the request relies on, rather than selecting one silently — and must specify a metadata-only audit line (caller pubkey, group, binding, outcome). QA verifies with four cases: a non-member gets 403 with no row content; a member of a different group gets 403; an active guardian of the group gets 200; the binding's own pubkey gets 200 only for its own row.

### SEC-G2-BM-03 — `created_at` cannot be re-derived from the column as specified, so the verification algorithm fails on every row

**Severity: High.** **Evidence:** design §3.2 ("`created_at` is writer-supplied ... it must be a value the writer knows before it hashes"), §4.4 ("`created_at` is the writer-supplied `toISOString()` value that is also stored in the column, so the hash and the column can never disagree"), §4.6 ("Rebuild the canonical row payload from the row's own columns"), and §12, whose only round-trip test is on `spec`, not on the row.

**What breaks if this ships as written.** `created_at` is a `timestamptz`, and the value that comes back out of the database is produced by the database or the API layer, not by `Date.prototype.toISOString()`. The two renderings are not byte-identical — one carries a `Z`, the other an offset, and the separators and fractional-second digits are not guaranteed to match — so a verifier that follows §4.6 literally rebuilds a different string and computes a different digest. Every row fails its own check, and the design's central claim ("a third party can verify from the row alone") is false. The condition is deterministic, not probabilistic: it either happens or the implementer silently adds a normalisation rule that the design never specifies and no test pins. The exact PostgREST rendering is `[REQUIRES VERIFICATION]` against a live instance, but the defect does not depend on which rendering it is; it depends on the design naming none.

**Condition (G3-blocking, C3).** The design must state the exact rendering rule for every non-string column that enters a hash, and add a **row-level** round-trip test: hash → store through the persistence port → read back in the storage representation → re-canonicalise from columns → assert `row_hash` equality, and separately assert `spec` → `spec_hash`. Accepted mechanisms, for the Engineering Lead to choose: store `created_at` as a `text` column constrained to a strict `YYYY-MM-DDTHH:MM:SS.sssZ` regex, or keep `timestamptz` and require a single normalisation function used by both writer and verifier. QA verifies by running the round-trip test and by confirming the same normalisation appears exactly once in the module.

### SEC-G2-BM-04 — A suspended birth draft is indistinguishable from a suspended (terminal) binding, so a concurrent sweep writes a permanent false tombstone

**Severity: High.** **Evidence:** design §7.1 ("The binding is inserted with `status = 'suspended'`"), §7.2 ("A binding is terminal when `status IN ('revoked','suspended')` or when `expires_at IS NOT NULL AND now() > expires_at`"), §7.2 ("The sweep runs **after** the authority check ... and **before** the branch's first write"), and the DDL's `se_tombstone_once UNIQUE (binding_id, terminal_status)` plus the append-only trigger.

**What breaks if this ships as written.** The draft state and the terminal state are the same four letters. Between the binding insert and the flip to `active` there are at least two network round trips (the birth append and the flip). Any concurrent `bot_bind` or `bot_delegate` in the same group runs the sweep in that window, sees a `suspended` binding, classifies it as terminal, and appends a `suspended` tombstone for a child that is being born at that moment. The birth then completes and the binding goes `active`. The chain now records a death for a live identity, and it can never be corrected: `se_tombstone_once` prevents a replacement and the trigger prevents deletion. Worse, the *real* later suspension is now blocked by the same unique key, so the actual death goes unrecorded and the false one stands. That is permanent, self-inflicted corruption of the evidence record, which is the one thing this change-group exists to prevent.

**Condition (G3-blocking, C4).** The sweep must exclude any binding that has no `birth` event: a binding that was never born cannot die. The design must also state the concurrency window explicitly. QA verifies with three tests: a suspended draft with no birth event yields zero tombstones; an interleaved sweep during a birth yields zero tombstones for that binding; and a genuine suspension of an active, born binding yields exactly one.

### SEC-G2-BM-05 — `bot_delegate` grants authority to a binding that is not active or is already expired, and the sweep records the death immediately before the grant

**Severity: High.** **Evidence:** `netlify/functions/register-identity.ts:972-985` looks up the delegatee binding and selects **only `id`**; `:987-1001` inserts a delegation with `status: 'active'` and a future `expires_at`. `010:156` allows `suspended` and `revoked`; `010:220-221` is the delegation's own status and expiry. Design §7.2 places the sweep in `bot_delegate` after the authority check and before the first write, i.e. immediately before the delegation insert.

**What breaks if this ships as written.** A steward can revoke a bot, then issue it a fresh active delegation. The write path never inspects the binding's status or expiry, so the delegation row is live authority pointing at a dead identity. The sweep — which the design adds to this very branch — will then record the bot's death in the chain, and the next statement grants it authority anyway. The only thing that would stop the bot from signing is a decision-point check, which per SEC-G2-BM-01 does not exist in any signing path. This is the "live authority without a birth event" family of failure in its most direct form: live authority after a recorded death.

**Condition (G3-blocking, C5).** `bot_delegate` must refuse a delegatee whose binding `status` is not `active` or whose `expires_at` has passed, with a typed 400/409 and no delegation write. The design must also state that the sweep runs before the delegatee check, so a tombstone is not written for a request that is then refused, or reorder accordingly; either ordering is acceptable if stated and tested. QA verifies: revoked delegatee → refusal and no `delegated_authority` row; suspended delegatee → refusal; expired delegatee → refusal; active delegatee with a future expiry → 201.

### SEC-G2-BM-06 — The declared value domain cannot represent `relay_hints`, so a birth with relay hints throws

**Severity: Medium.** **Evidence:** design §4.2 (strings restricted to `[A-Za-z0-9._:~-]`, and "That covers ... `wss://` relay URLs"; any string outside the domain "must throw"); design §4.3 lists `relay_hints` as a spec member; `register-identity.ts:800-804` validates hints with `/^wss:\/\/[^\s]+$/i`; `010:162` stores them and `010:176-178` constrains them to `^wss://`.

**What breaks if this ships as written.** Every valid relay hint contains `/`, which is not in the declared character class, and the design requires an out-of-domain string to throw. A birth with any relay hint therefore fails canonicalisation: at best a 500, at worst a silently different domain in the shipped code. This is the exact drift the section is meant to prevent — the document's domain and the schema's domain disagree, and the document asserts they agree.

**Condition (G3-blocking, C6).** The domain must be stated **per member**, not as one class: an identifier grammar for pubkeys, UUIDs, roles, statuses and timestamps, and a separate `relay_url` grammar that admits `/`, `?`, `=`, `&`, `%` and a length bound consistent with the existing `^wss://` check. QA verifies with a canonicalisation test over `wss://relay.example/path?x=1` that succeeds and a test over a character outside the declared `relay_url` grammar that throws.

### SEC-G2-BM-07 — `spec jsonb` is an unconstrained content store; S1 is enforced only by a column-name pattern and two substring checks, and the column is immutable

**Severity: Medium.** **Evidence:** design §3.2 (`spec jsonb`, guarded only by `se_spec_is_object`, `se_spec_not_key_material` and `se_spec_hash_not_key_material`); design §4.3 (the ten-member closed set is a document statement, not a database constraint); `scripts/check-invariants.mjs:127-144` (S1 is a regex over SQL text for `encrypted_nsec|nsec\s+(TEXT|CHAR|VARCHAR|BYTEA)|secret_key|private_key`); `register-identity.ts:800-804` (caller-controlled `relay_hints`, `^wss:\/\/[^\s]+$`, no length or content bound); the append-only trigger (§3.3) makes every stored row undeletable.

**What breaks if this ships as written.** S1 passes because S1 looks at column names. A `jsonb` container can hold anything, and the only content checks are case-insensitive substring tests for the literal `nsec1`. A 64-hex secp256k1 private key, an NIP-49 `ncryptsec1…` string, a BIP-32 `xprv…`, or a mnemonic phrase all pass. A caller with steward authority in a group can put a 64-hex secret into `relay_hints` (the regex admits any non-whitespace after `wss://`), have it stored in `spec`, hashed into `spec_hash`, and made permanently undeletable by the append-only trigger — a write-only secret sink in a table whose stated posture is "no key material". This also defeats erasure: a record that cannot be deleted cannot satisfy a deletion request, which is a retention problem independent of the S1 wording.

**Condition (G3-blocking, C7).** The write path must enforce the closed ten-key set at module level and **throw** on an unknown key, with a reject-on-unknown-field test asserting the store is unchanged after rejection; `relay_hints` entries must be length-bounded and character-bounded; the design must state that S1 is satisfied by a write-path allowlist rather than by the column-name scan, and must remove or justify the no-op `se_spec_hash_not_key_material` check (`spec_hash` is hex by `se_spec_hash_shape`, so `nsec1` can never appear). QA verifies with the unknown-key test, an over-long relay hint test, and a rejection test for a 64-hex value in `relay_hints`.

### SEC-G2-BM-08 — `binding_id` and `delegation_id` are hashed but FK-nullable: either deletion is blocked, or the row becomes unverifiable

**Severity: Medium.** **Evidence:** design §3.2 (`binding_id uuid REFERENCES nostr_identity_bindings(id) ON DELETE SET NULL`, `delegation_id uuid REFERENCES delegated_authority(id) ON DELETE SET NULL`), §3.2's own rationale for omitting CHECKs on `binding_id` ("An FK-triggered `SET NULL` is an UPDATE, and an UPDATE re-validates CHECK constraints — so a constraint ... would make deleting a binding *fail*"), §4.4 (both identifiers are in the hashed payload), §3.3 (`BEFORE UPDATE OR DELETE ... RAISE EXCEPTION`), and `014:21-25` (triggers fire for every caller including `service_role`).

**What breaks if this ships as written.** The design spotted half the hazard and missed the other half. A `SET NULL` referential action performs an `UPDATE` on the referencing table, and a `BEFORE UPDATE` row trigger fires for it — so deleting a binding that has a birth event raises `restrict_violation` and fails. That is precisely the "evidence-preservation feature converted into a deletion blocker" the design says it is avoiding, reintroduced through the trigger instead of through a CHECK. If instead the trigger is narrowed to permit the nulling, the birth row's canonical payload no longer reproduces its own `row_hash`, because `binding_id` was part of the hash and is now `NULL`. In that case the chain link still verifies but the row's self-verification is permanently broken, and the design's promise that a deleted leaf "leaves a digest nobody can check" never arises is replaced by a worse one: a digest nobody can check because the committed value was erased.

**Condition (G3-blocking, C8).** The design must choose and state one of two mechanisms: (a) commit to identifiers in columns that no foreign key mutates (for example a `binding_ref uuid` and `delegation_ref uuid` with no FK, kept alongside nullable FK convenience columns), or (b) keep the FKs and declare that deletion of a referenced row is refused, with the deleted-identity path handled by an explicit tombstone first. Either way a test must pin the chosen behaviour: for (a), a unit test that a row whose FK column is nulled still verifies; for (b), a DDL assertion that the trigger refuses and a handler test that the refusal surfaces as a typed error rather than a 500. The SQL fact itself is carried to the founder-guided apply step, as the design already does for its other database facts.

### SEC-G2-BM-09 — `groups` cascade plus the append-only trigger makes group deletion fail, undeclared

**Severity: Medium.** **Evidence:** design §3.2 (`group_id uuid NOT NULL REFERENCES groups(id) ON DELETE CASCADE`), §3.3 (`BEFORE UPDATE OR DELETE ... FOR EACH ROW ... RAISE EXCEPTION`); `010:157` shows the same `ON DELETE CASCADE` pattern is pervasive in this schema.

**What breaks if this ships as written.** Deleting a group cascades a `DELETE` into `spawn_events`, the row trigger raises, and the group deletion fails. The failure surfaces at an unrelated call site (group deletion) with an error raised from a trigger on another table, and it is a permanent consequence: any group that has ever recorded a lineage event becomes undeletable. That may be the desired evidence posture, but it is a system-wide behaviour change that the work order did not ask for and the design does not mention.

**Condition (G3-blocking, part of C8).** The design must state the intended behaviour for group deletion and make the DDL match it: either `ON DELETE RESTRICT` with a comment that groups with lineage cannot be deleted, or cascade permitted with a documented compensating archive step. QA verifies by reading the DDL statement and the design text for agreement; the SQL probe is carried to the apply step.

### SEC-G2-BM-10 — The completion path can activate another steward's draft with parameters nobody requested

**Severity: Medium.** **Evidence:** design §7.1 ("If that binding has **no birth event** ... the branch completes it — appends the birth event, flips to active, inserts the grant — and returns 201"); `register-identity.ts:842-856` (the insert), `:792-839` (validation and server-computed lineage).

**What breaks if this ships as written.** The unique key is `(pubkey, group_id)` (`010:166`), so the completion path triggers for *any* caller who binds the same pubkey, not only the caller who created the draft. Steward B, binding a pubkey that steward A previously left as a suspended draft, completes A's row: A's `role`, `parent_binding_id`, `birth_depth`, `custody_mode` and `expires_at` are activated, and B's request parameters are silently discarded while B receives 201. The lineage record then states a configuration that nobody present asked for, and the `spec`/`spec_hash` commit to it permanently.

**Condition (G3-blocking, C9).** The completion path must compare the stored draft against the request on `role`, `parent_binding_id`, `birth_depth`, `custody_mode` and `expires_at`, and refuse with a typed 409 on any mismatch; on a match it may complete. QA verifies with a matching-draft test (201), a mismatched-role test (409, no event), and a mismatched-expiry test (409, no event).

### SEC-G2-BM-11 — The tombstone acceptance criterion is not what the design delivers

**Severity: Medium.** **Evidence:** `00-work-order.md` §6 ("A tombstone is written when a binding is expired or revoked"); design §7.2 ("A group that never writes again never tombstones; that is the accepted cost") and §8 Q4 (the same, stated plainly).

**What breaks if this ships as written.** The acceptance criterion is universal; the design is write-touch-conditional. QA cannot test the criterion as written without either failing a correct design or quietly testing the weaker property, and the second outcome is worse because it converts an unimplemented guarantee into a green tick. The same mismatch applies to the chain's stated purpose in §1 ("every birth and every death lands in ... record"), which is false for a death in a group that stops writing — and that is the most likely death, because an expired leaf's family may never act again.

**Condition (G3-blocking, C10).** Restate the criterion as "on the next successful write-touch in the group, every outstanding death is recorded", add the negative test (no write-touch → no tombstone), and add a test that the reconciliation query returns the outstanding death in that state. The §1 objective sentence must be amended to match. QA verifies the restated criterion against the two tests and reads the objective sentence for the qualifier.

### SEC-G2-BM-12 — `se_chain_unique` prevents collision, not forking; connectedness is neither enforced nor checked

**Severity: Medium.** **Evidence:** design §5.1 (chain uniqueness is the invariant), §5.2 (the writer reads the head), §4.6 ("the next row's `prev_hash` must equal this row's `row_hash`; the walk terminates at the genesis sentinel. A break is locatable to a `seq` value"); DDL intent has `se_prev_hash_shape` but no constraint or check tying `prev_hash` to an existing `row_hash`.

**What breaks if this ships as written.** Nothing forces a row's `prev_hash` to be the head it read or any existing hash. A non-conforming writer — a second service, a buggy retry, an operator with SQL — can insert a row whose `prev_hash` is an arbitrary 64-hex value. That row self-verifies under §4.6's "pure function of the row", and later rows can extend it, producing two chains in one group. `se_chain_unique` does not stop this: it only stops two rows sharing one predecessor. §4.6's backward walk does not distinguish a fork from a truncation, and it gives no rule for how many genesis-sentinel rows a group may have (the unique index allows exactly one, which is good, but the verifier does not assert it).

**Condition (G3-blocking, C11).** The verification algorithm must assert three things, not one: every non-genesis `prev_hash` resolves to a `row_hash` in the same group; exactly one genesis row exists per group; and walking back from the maximum `seq` reaches the sentinel in exactly `count(*)` steps. QA verifies with a module test that a hand-inserted fork fails verification with the offending `seq` named, plus the SQL assertion `NOT EXISTS (SELECT 1 FROM spawn_events e WHERE e.prev_hash <> repeat('0',64) AND NOT EXISTS (SELECT 1 FROM spawn_events p WHERE p.group_id = e.group_id AND p.row_hash = e.prev_hash))` carried to the apply step.

### SEC-G2-BM-13 — The retry protocol contradicts the design's own rejection of the lock, and the "loser fails" criterion is true only on exhaustion

**Severity: Low.** **Evidence:** design §5.3 (three attempts, randomised 25–75 ms), §5.4 ("A lock ... quietly violates the second [clause] by making the loser *succeed later*, which changes the semantics of a birth from 'append or fail' to 'append eventually'"), and `00-work-order.md` §6 ("the loser fails deterministically").

**What is wrong.** A bounded retry on `se_chain_unique` is exactly "succeed later, up to twice". The design criticises the lock for a semantic change it then adopts in bounded form. The property that actually holds is narrower and better: neither writer can corrupt the chain, and a writer that cannot be placed within the bound fails with a typed 409. As written, QA reading "the loser fails deterministically" will either fail a correct implementation or accept one that does not fail.

**Condition (G3-blocking, part of C10).** Restate the criterion in the test plan as "two writers cannot share a `prev_hash`; a first-attempt loser may succeed on retry with a freshly read head; an exhausted loser receives a typed 409 and writes nothing", and add both tests. QA verifies against the two tests.

### SEC-G2-BM-14 — RFC 8785 does not sort arrays; the design's array rule is a separate pre-normalisation and must be published as one

**Severity: Low.** **Evidence:** design §4.1 ("it is JCS-conformant by *construction*"), §4.2 ("Arrays declared order-insensitive are sorted before emission"), §4.6 (third-party verification); RFC 8785 §3.2.3 (read from `rfc-editor.org` this session): "JSON array data MUST also be scanned for the presence of JSON objects ... but array element order MUST NOT be changed", and Appendix A's sample canonicaliser maintains array order. RFC 8785 §3.2.2.2 confirms the escaping rule the design relies on, and §3.2.3 confirms that property sorting is by UTF-16 code units and that UTF-8/ASCII order is compatible for 7-bit names.

**What breaks if this ships as written.** A third party implementing "RFC 8785" from the RFC — which is what §4.6 invites — will not sort `relay_hints` or `delegation_allowed_kinds`, and will compute a different digest for the same logical row. The design's own escaping and key-ordering claims are **correct** and are hereby closed against the RFC text; only the array rule is misattributed.

**Condition (G3-blocking, C12).** Rename the standard as "RFC 8785 JCS applied after a declared pre-normalisation (array ordering)", include the pre-normalisation in the published verification contract, and add a test vector with a non-sorted input array whose digest matches the sorted form. QA verifies the wording and the vector.

### SEC-G2-BM-15 — "Born but not active" has no completion path, and a duplicate completion can return 500

**Severity: Low.** **Evidence:** design §7.1 ("If the flip to active fails ... A retry finds a birth event and returns 409, so an operator must complete the activation"), §13 (the same state carried as a deferral), §5.2 (`se_birth_once` "makes the retried birth idempotent"); `010:290` (`role_grants` has `UNIQUE (group_id, subject_pubkey, role)`).

**What is wrong.** The state is fail-closed (the binding is inert), so it is not an authority leak — but it is unrecoverable through the API: the same request that could repair it is refused with 409, and no tool is specified. Separately, two concurrent completions both append a birth (one wins via `se_birth_once`), both flip, and both insert the grant — the second grant insert violates `UNIQUE (group_id, subject_pubkey, role)` and returns 500 after the birth has been recorded and the binding activated, which is a misleading error for a benign duplicate.

**Condition (carried to G4/G5, Q1).** Either define a completion transition for `(birth exists, status = suspended)` that activates and returns 201, or provide a named operator runbook and surface the state in the response. The grant insert must treat a duplicate as success (idempotent grant) rather than 500. QA verifies with a simulated flip failure followed by a retry, and a double-completion test that ends at 201 and exactly one grant.

### SEC-G2-BM-16 — The reconciliation query does not enumerate unborn drafts or active bindings without a birth

**Severity: Low.** **Evidence:** design §7.2's reconciliation query (filters on terminal statuses only, joined through `e.binding_id = b.id`); §7.1's draft state; §1's objective.

**What is wrong.** The query finds deaths that were never recorded. It does not find the two states this design newly creates: a suspended draft with no birth event (a stuck half-birth), and an active binding with no birth event (which no invariant prevents if any path other than the four-step sequence sets `status = 'active'`). Both are exactly the anomalies a lineage record exists to surface.

**Condition (carried to G4/G5, Q2).** Extend the reconciliation query with both cases and add a test that each returns the expected row. QA verifies the query text and the test.

### SEC-G2-BM-17 — `se_birth_shape` permits an offspring birth with no parent at database level

**Severity: Info.** **Evidence:** design §3.2 (`se_birth_shape` requires `spec`, `spec_hash`, `role`, and a null `terminal_status`, but says nothing about `parent_pubkey`); the handler enforces a parent for offspring at `register-identity.ts:816-820`.

**What is wrong.** Only the application enforces the parent edge. A row with `role = 'offspring'` and `parent_pubkey IS NULL` would be accepted, and `parent_pubkey` is immutable, so the CHECK is safe to add (unlike anything touching `binding_id`).

**Condition (carried to G4/G5, Q3).** Add `CHECK (role <> 'offspring' OR parent_pubkey IS NOT NULL)` and a test that the insert is refused.

### SEC-G2-BM-18 — `se_spec_hash_not_key_material` can never fire

**Severity: Info.** **Evidence:** design §3.2 (`se_spec_hash_not_key_material CHECK (spec_hash IS NULL OR spec_hash !~* 'nsec1')`) beside `se_spec_hash_shape CHECK (spec_hash IS NULL OR spec_hash ~ '^[0-9a-f]{64}$')`.

**What is wrong.** A hex-only value cannot contain `nsec1`. The check is dead and gives a false impression of an S1 control. It is harmless but should be removed or replaced by the real control in SEC-G2-BM-07.

**Condition (carried to G4/G5, Q4).** Remove the dead check or state why it is retained.

### SEC-G2-BM-19 — The un-bannered migration tail is not applicable in numeric order either: `013` depends on `008`, and `014` depends on `011`

**Severity: Info.** **Evidence:** `013_read_posture_service_only.sql` lines 17-21 (drops policies "created by 001, 002, and 008") and lines 50-57 (`REVOKE ... nfc_issuer`, `nfc_cards`); `008_nfc_issuer_and_counters.sql:35,48` creates both; `014_sign_event_audit_append_only.sql:7` ("Depends on: 011_bot_audit_log.sql"); `011:2` carries `DO NOT APPLY`; `010:2` likewise; the design states only the `014`→`011` half (§9) and only the `015`→`010` dependency (§3).

**What is wrong.** The design's statement that "`014` is meaningless until `011` is lifted" is true but incomplete. `013`, which carries no banner, also fails without `008`, which does. An operator who applies the un-bannered tail to make progress will hit two hard failures. The design must not propose lifting any banner (it does not — verified), but it should state the true dependency set so the DevOps review at G5 can sequence the apply correctly.

**Condition (carried to G4/G5, Q5).** Add the full dependency set (`008`→`013`, `011`→`014`, `010`→`015`) to the `015` header comment and to §3, and state that the numeric order is not a valid apply order while the banners stand.

---

## 4. Explicit answers to the four attack areas

### 4.1 Canonicalisation (§4)

**Tested for: key-set drift, non-ASCII and control characters, null-versus-absent, array ordering, float introduction, and whether the fixed-64-byte-prefix argument holds.**

The **prefix argument holds**, and it is the strongest part of the section. Because `prev_hash` is exactly 64 ASCII bytes and `canonical_row` follows it, the concatenation has exactly one split point; two different `(prev, payload)` pairs cannot produce the same byte string, so there is no ambiguity and no separator is needed. The argument is contingent on the `^[0-9a-f]{64}$` CHECK actually being present and on the writer encoding ASCII bytes rather than UTF-16, both of which the design states. It is also worth being precise about what the argument is and is not: it proves the split is unambiguous, not that a row cannot be *replaced* by a different valid row. Replacement is prevented by the chain, not by the concatenation.

**Key-set drift is labelled but not resolved.** `row_version` and `spec_version` exist inside the hashed payload, and the design says they exist "so that a future change to the member set is a new version with a new digest domain" (§4.3). But §4.6's verification algorithm says "using the closed key set and the ordering rule" — it never says "select the key set by `row_version`". Two writer versions in service at once would therefore produce rows that verify under nothing: the old writer hashes its key set, the verifier rebuilds with the current one. That fails **closed** (verification fails loudly), which is the right failure direction, but it means a version bump silently orphans the rows written by the older writer unless the verifier dispatches on the version. The design must state the dispatch rule; otherwise `row_version` is decoration.

**Null-versus-absent is handled correctly in intent** — closed key set, every key always present, `null` emitted rather than omitted, and "absence of a value is the JSON literal `null`". This is the right rule and it is stated absolutely. What is *not* handled is the column-level equivalent: a `NULL` that the schema allows to change after hashing (SEC-G2-BM-08) is the same ambiguity one layer down.

**Array ordering is the one place the standard is misattributed** (SEC-G2-BM-14). RFC 8785 §3.2.3 does not sort arrays; it explicitly says array element order must not change. The design's sorting of `relay_hints` and `delegation_allowed_kinds` is a legitimate *pre-normalisation*, but it is the design's rule, not JCS, and a third-party verifier reading only the RFC will diverge. Publish it as part of the contract and pin it with a vector.

**Non-ASCII and control characters are excluded by the domain, and the escaping claim is correct for that domain.** RFC 8785 §3.2.2.2 requires control characters to be escaped, and everything outside that range to be emitted as-is except `\` and `"`. Within `[A-Za-z0-9._:~-]` none of those characters can occur, so `JSON.stringify` and JCS produce identical bytes. The design's claim therefore holds — but only the moment the domain is genuinely enforced, which is why SEC-G2-BM-06 and SEC-G2-BM-07 matter: the first proves the domain is *wrong* for `relay_hints`, and the second shows the domain has no database or write-path enforcement.

**Float introduction is correctly excluded.** RFC 8785 §3.1 and §3.2.2.3 constrain numbers to IEEE-754 doubles and require ECMAScript serialisation; the design instead excludes floats and restricts to safe integers, which is a stricter rule and removes the divergence class entirely. The `jsonb` round-trip argument depends on this, and the design says so. One residual: `JSON.stringify(-0)` is `"0"` per ECMAScript and Appendix B, so a canonicaliser that emits `-0` would diverge; the design should state that `-0` is normalised to `0` or excluded by the integer domain.

**"Can any field be changed without changing the hash?"** Yes, and the answer should be stated rather than implied. The row hash covers exactly the eleven members of §4.4. Outside it sit `seq` (position, deliberately excluded), `prev_hash` (the prefix, deliberately excluded), and `spec` (covered only by `spec_hash`). So `spec` can be changed without changing `row_hash` — that is by design, and the separate `spec`→`spec_hash` check is what catches it — but it means the row hash does not commit to the stored spec bytes, only to their digest. Combined with the missing row-level round-trip test (SEC-G2-BM-03), nothing currently proves the two agree. The design should say, in one sentence, exactly which columns are inside and outside the commitment; it currently leaves this to be inferred.

### 4.2 Concurrency (§5)

**Tested for: two writers both succeeding, chain truncation, a retry that skips a link, the genesis race, and whether the idempotency constraint makes a retried birth safe.**

**Two writers both succeeding is possible and correct.** Under contention the loser re-reads the head and appends after the winner, producing a linear chain. The acceptance criterion's phrase "the loser fails deterministically" describes only the exhausted case, which is a criterion-wording problem (SEC-G2-BM-13), not a chain-integrity problem.

**Chain truncation is prevented.** A writer cannot insert with an already-used `prev_hash`, so it cannot insert a second child of the same parent; and it cannot insert a child of a stale parent, because that `prev_hash` is taken. The only surviving integrity question is forking from an *unrelated* `prev_hash`, which the unique index does not prevent (SEC-G2-BM-12).

**A retry cannot skip a link.** The retry recomputes `prev_hash` from a fresh head read; the payload does not contain `prev_hash`, so the same logical event is re-placed at the new head. No link is skipped because a skipped link would require inserting with a `prev_hash` that some other row already occupies.

**The genesis race behaves correctly, and the sentinel is the right choice.** Two writers in an empty group both use `repeat('0',64)`; `se_chain_unique` admits exactly one; the loser retries against the winner's `row_hash`. The sentinel also makes the invariant expressible on every Postgres version without `NULLS NOT DISTINCT`, which the design cannot verify from here and wisely avoids needing. The collision argument (a real `row_hash` equal to sixty-four zeros) is correctly dismissed.

**The idempotency constraint is narrower than claimed.** `se_birth_once` prevents a *second* birth for the same binding, so a retried append cannot duplicate the event. But "idempotent after a lost response" (§3.2) is only true up to the birth append. After the append, a retry returns 409 and the binding may be stuck suspended (SEC-G2-BM-15). The constraint makes a retried birth *safe* (no duplicate, no corruption) but not *recoverable*; the design should say exactly that rather than using "idempotent" for both.

**The one concurrency defect that matters is not in §5 at all.** It is the interaction between the draft state and the sweep (SEC-G2-BM-04): two concurrent *requests* in one group, one birthing and one sweeping, produce a permanent false death record. That is a worse outcome than a 409, and it is not addressed by any of the three chain invariants because it is not a chain-ordering problem.

### 4.3 The optional sixth parameter (§6.2)

**Tested for: a fabricated object, `undefined` used to bypass, and whether "not a delegated path" is distinguishable from "a delegated path whose snapshot was withheld".**

**The three-state *intent* is sound; the three-state *polarity* is inverted.** `null` as "resolution failed, fail closed" is correct. `object` as "evaluate" is correct. `undefined` as "not a delegated path" is where the design puts the permissive outcome on the **default** value of an optional parameter. That means every future call site written by someone who does not know the parameter exists gets no enforcement, silently, and compiles. The design justifies this by preserving five existing tests unmodified (§6.2) — a test-preservation convenience, not a security argument. A `@ts-expect-error` test cannot be written against the current signature because the call is legal. The safe construction is either a required discriminated union (`{ mode: 'unscoped' } | { mode: 'checked', snapshot }`), which makes every permissive call a deliberate, greppable, reviewable act, or two functions with names that state their posture. Both are compatible with keeping `tests/lib/nip46-bunker.test.ts` untouched, by keeping the five-argument function as a thin wrapper that names itself as unscoped.

**A fabricated object defeats the check completely, because the check is in the client.** There is no signature on the snapshot and no binding to a server response; the caller constructs the object. Since the caller also holds the signing key seam in the same process, an attacker does not need to fabricate anything — he removes the call. This is the same finding as SEC-G2-BM-01 seen from the parameter's side, and it is the reason the parameter cannot be presented as a security control. If the snapshot were ever to become authoritative it would need a server signature over `(binding_id, group_id, status, expires_at, delegation_id, expires_at, issued_at, nonce)` verified by the bunker, and even then the client could ignore the verification. Authority belongs where the key is.

**"Not a delegated path" is not distinguishable from "a delegated path whose snapshot was withheld".** The function sees `undefined` in both cases. `null` is the design's answer to the second case, but nothing enforces that a failed resolution produces `null` rather than `undefined` — and the idiomatic JavaScript failure shape (`const snap = await fetch().catch(() => undefined)`) produces exactly the dangerous one. The protocol therefore depends on programmer discipline at every call site, with the unsafe state being the one you get by omission. The fix is structural, not documentary: one resolver with exactly one failure expression returning `null`, and a call site that passes the resolver's result directly, with a grep-level assertion that no `catch` in the delegated path returns `undefined`.

**Verdict on this construct: not acceptable as an enforcement mechanism; acceptable as a tested pre-check once the polarity is fixed and the limitation is stated.** The design is to be credited for naming the three meanings and for naming the `null`-as-skip failure in advance; the flaw is that it chose the permissive value as the default.

### 4.4 Decision 1 — the scope addition (C-2a)

This is answered in full in §2. In summary of the assessment itself, separate from the bunker question:

The proposal respects `S9` **in letter**: `check-invariants.mjs:253-262` counts files at the top level of `netlify/functions`, and an action inside `register-identity.ts` adds none. It respects `S8` trivially: no dependency. It does **not** respect `S9` in spirit, and the code says why in its own words — the action-routing layer exists because "action routing keeps the ≤8-function ceiling (S9)" (`register-identity.ts:472`). That comment shows actions are the sanctioned extension mechanism, so the count argument is fair. But the ceiling is a discipline about server-side surface, and a new action that returns service-role-only tenant authority data to any NIP-98 signer is a materially different risk class from the write actions it joins. The binding constraint is not the count; it is the missing authorisation check (SEC-G2-BM-02) and the absence of any audit row.

The caching rule is stated honestly (60-second TTL, revocation window named, §6.7), and 60 seconds is a defensible choice for a pre-check. It should not be described as the system's revocation latency, because the system's actual revocation latency is "until the next signing decision, if the client is honest".

Decision 1 is therefore **not approved as written**. It becomes approvable when the authorisation predicate, the delegation-selection rule, the audit line and the C-2 status statement are in the design.

---

## 5. Secondary assessments

### 5.1 Is mandatory offspring expiry, plus invalidating a test that expects 201, a safe behaviour change or a breaking change needing its own gate?

It is a deliberate breaking change to an API, and it does **not** need its own gate. The reasons are specific. The surface is not live: `010` is bannered and unapplied, the UI path is gated off by a module constant `LIVE_ENROLLMENT_AUTHORIZED = false` (`src/lib/claim/claim-path.ts:40`), and the migration-application gate is a second module constant asserted false by the test suite (`tests/functions/register-identity-bot-actions.test.ts:775-779`). The founder explicitly delegated the decision to the design ("The design must state whether `offspring` bindings require a non-null value and justify the choice", `00-work-order.md` §2 C-1). The design's justification is sound and is not merely a preference: the role vocabulary defines an offspring as dependent, the birth is the only moment the lifetime is knowable, `010` already enforces role-shaped rules in DDL, and applying a default to adults would invent a policy nobody asked for.

Three conditions attach, and they are implementation conditions rather than gate conditions. First, the three validators must move together — server `validateDelegationExpiry`, client `validateExpiry`, and `validateBotBind` — because `validateExpiry` returns `{ ok: true }` for `undefined`, `null` **and the empty string** (`binding-payload.ts:111-124`), so a naive "require it for offspring" check that only inspects `ok` will pass an empty string to the database and produce a 500 rather than a 400. Second, the two offspring cases at `tests/functions/register-identity-bot-actions.test.ts:426-465` must be changed to supply an expiry and to expect 400 where the design says so; that edit is the only change to a preserved test file and must be reviewed as an intentional expectation change, with the reason recorded in the test name or a comment, not absorbed. Third, the birth panel must be changed in the same change-group, because `buildBotBindPayload` returns null on invalid input (`BotBindingPanel.tsx:69-76`), which would otherwise leave the only in-repository writer unable to birth an offspring.

### 5.2 Does the four-step birth write leave live authority without a birth event, or a birth without live authority?

The ordering is **correct**, and it is the best-reasoned part of §7. The binding is inserted `suspended`, so the draft is inert under the check that would refuse a non-active binding; the birth append is the commit point; activation follows; the grant follows last. The worse of the two failures is unambiguously **live authority without a birth event**, because it is an identity that can act with no record of why it exists, and the record is the deliverable. The design makes that state unreachable within the path: every prefix of the sequence leaves either nothing, or an inert row, or an inert row plus an event, or a live row plus an event. The residual states are "birth recorded, binding not active" (safe, but stuck — SEC-G2-BM-15) and "birth recorded, binding active, grant missing" (a capability gap, correctly chosen as the least bad). Two caveats: nothing in the database ties `status = 'active'` to the existence of a birth event (SEC-G2-BM-16), so an out-of-band status update or a second writer can create live-without-record; and the completion path's parameter handling can activate a configuration nobody requested (SEC-G2-BM-10).

### 5.3 Can the lazy tombstone be starved, and what does that do to the evidence claim?

Yes, and trivially. The sweep fires only on a successful `bot_bind` or `bot_delegate` write in the group. A group that stops writing never records another death, and that is precisely the group most likely to contain an expired leaf: the family stops acting, the leaf's lifetime passes, and no tombstone is ever written. Two further starvation modes are worth naming because they are quieter. The sweep is best-effort — an unexpected error is logged and surfaced as `sweep_error` while the birth proceeds (§7.2) — so a persistent schema or transport error produces an unbounded silent gap. And the sweep is only wired into two of the three bot actions; a group that only writes approval policies never sweeps. The consequence for the evidence claim is that the chain proves "every recorded event is ordered and intact" and does **not** prove "every death is recorded". That is a real weakening of the deliverable and must be stated where the objective is stated, not only in §7.2. The reconciliation query is the right substitute, but it must actually enumerate the states in question (SEC-G2-BM-16).

### 5.4 Is `spawn_events` being service-role-only compatible with a leaf later proving its own descent?

No, not as built, and the design says so honestly in §8 Q5. A leaf — a browser session or a bot runtime — holds no service-role credential, the table has no read policy and no grant to `anon` or `authenticated`, and there is no read action. The predecessor design had the right answer to this and the current design dropped it: `01-orchestration-plan-and-bridge-design.md` §3.5 said the proof must be exported at birth *because the leaf dies*, and specified the four values the birth response must return (event id, row hash, parent's hash, epoch reference). The current design returns `expires_at`, `spawn_seq` and `spawn_row_hash` — one of the four, and without a read path a 64-hex string the leaf cannot use. So the record is currently an **operator-verifiable audit log**, not a leaf-provable lineage. That is a coherent and useful artefact; it is not what §1's objective claims. The design must either restate the objective or bring the export/read surface into scope.

### 5.5 Do the Merkle-root and reaper deferrals leave the four changes coherent, or a dangling dependency?

The reaper deferral is **coherent**, because the design correctly reframed expiry enforcement as living at the decision point and the reaper as reconciliation, and because the reconciliation query exists as the substitute. The Merkle-root deferral is **coherent in itself** (a root over a chain with no consumer is dead weight, and anchoring a root that does not exist would be backwards). What is **not** coherent is deferring *both* roots and the read/export surface: the predecessor's proof model needed either an anchored root or an exported bundle, and with neither, "provable lineage" has no consumer path at all. That is one dangling dependency, and it is the same one as §5.4: the proof surface. It does not block C-1, C-3 or C-4 as records; it blocks the objective sentence that says the lineage is provable.

---

## 6. Constraint verification

**`S1` — no key material in any column.** The design's DDL contains no key-material column and passes `check-invariants.mjs:127-144`, but that check is a column-name regex, and the design introduces a `jsonb` container that bypasses it while the design presents the two `!~* 'nsec1'` checks as the S1 control (SEC-G2-BM-07). S1 is **not satisfied in substance** until the write path enforces a closed key set and bounds the caller-controlled string field.

**`S8` — dependency cap.** The design's correction is **verified**. `package.json` declares exactly 21 production dependencies; `check-invariants.mjs:237-250` fails only above 22; `tests/functions/register-identity-bot-actions.test.ts:797-811` asserts 21 production and 22 dev, with a comment recording that the plan's "22" was the devDependency count. One slot of headroom exists, and the design correctly adds no dependency. The work order's "twenty-two and all are used" is wrong by one, as the design says.

**`S9` — function cap.** The design's approach is **verified as letter-compliant and spirit-straining**. `check-invariants.mjs:253-262` counts files, and eight exist (`:813-829`). An action on an existing function adds no file. The codebase itself treats action routing as the sanctioned way to respect the ceiling (`register-identity.ts:472`). But the new action is a *read* of service-role-only tenant data by any NIP-98 signer, which is a different risk class from the write actions it joins (SEC-G2-BM-02). The cap is not violated; the surface is widened, and the widening is what must be controlled.

**Banners.** **Verified not lifted, and not proposed to be lifted.** `008:2` and `009:2` read `DRAFT FOR REVIEW ONLY - DO NOT APPLY`; `010:2` and `011:2` add `- DO NOT PROMOTE WITHOUT FOUNDER GATE`; `012`, `013` and `014` carry no banner. The design states the dependency in §3, §9 and §14 and proposes no change. The existing test at `:781-790` asserts the `010`/`011` headers remain, so a lift would fail a test as well as the gate.

**Deploy ordering (`014` unbannered, `011` bannered).** The design's sentence is true but incomplete. `014` states its own dependency at line 7, and `013` — also unbannered — depends on `008` (it drops a policy created by `008` and revokes on `nfc_issuer`/`nfc_cards`, which only `008` creates). So the un-bannered tail cannot be applied in numeric order while the banners stand: `013` fails without `008` and `014` fails without `011`. `015` adds a third dependency, on `010`. The design must state the full set (SEC-G2-BM-19) and must not treat "no banner" as "applicable".

**Migrations 008–015 numbering.** Only `001`–`014` exist; `015` is free and correct. The design's claim is verified.

---

## 7. What I could not verify

The following are stated as limitations, not as findings, and none of them changes a verdict.

The exact serialisation PostgREST returns for a `timestamptz` was not observed, because no database was contacted. The defect in SEC-G2-BM-03 does not depend on it: the design specifies no rendering rule at all, so the algorithm is under-specified under every possible rendering.

No test suite, typecheck or build was executed. The counts asserted above are read from `package.json` and the test file, not from a run. The `@ts-expect-error` condition (C1) is therefore a proposed verification step, not an observed result.

`netlify/functions/register-identity.ts` was not read in full (1,431 lines). I read lines 25-70, 230-270, 305-370, 425-500, 760-900 and 897-1010, which cover every region the design cites for the birth, delegation, authorisation, rate-limit, NIP-98 and action-allowlist behaviour. Claims about regions outside those windows rest on the design's citations and are not independently confirmed.

The `satnamd` tree was not read in full. I read `src/lib/bunker.ts` and `src/lib/capability.ts` in full, read `package.json`, and ran a repository-wide search for database and table references. The conclusion that the daemon has no database path rests on that search returning zero references and on the absence of any database dependency; it is strong but it is a search result, not an architectural assertion by the daemon's author.

The target PostgreSQL version was not verified, and I did not evaluate `NULLS NOT DISTINCT`. The design does not need it, so nothing turns on this.

The Postgres behaviour that an FK `SET NULL` fires `BEFORE UPDATE` row triggers, and that a cascade `DELETE` fires `BEFORE DELETE` row triggers, is stated from the documented semantics of referential actions. It was not observed against a live instance. The design's own `014` commentary relies on triggers firing for every caller, so the premise is shared; if it were wrong, both SEC-G2-BM-08 and SEC-G2-BM-09 would change from "certain" to "requires verification", and the conditions would still stand because the design must state the intended behaviour either way.

`sitnamd`'s version-control state: a `.git` directory now exists at `C:\Users\ov1kn\satnamd`, so the predecessor's G-09 finding ("not under version control") appears stale. I did not inspect its history, remotes or depth, and I make no claim beyond the directory's presence.

---

## 8. Conditions that must be met before G3 may open

These are design-revision conditions. Each names the artefact QA or this gate will inspect, and each is closed by evidence rather than by assertion. G3 may not open until all twelve are met and this gate has re-checked them.

**C1 — C-2's status is stated correctly, and the permissive path is not the default.** The design revision states in §1, §6.7 and §10 that C-2 is a client-side pre-check and not an enforcement boundary; re-maps acceptance criteria 1–6 accordingly; and specifies a construction in which a five-argument call cannot reach a delegated decision, with a compiling `@ts-expect-error` test. *Verified by:* reading the revised sections and running `npm run lint`.

**C2 — The snapshot action is authorised and its delegation selection is defined.** The action calls an active-guardian/steward or self-read predicate before reading, returns all matching delegations or a defined selection, writes a metadata-only audit line, and returns no row content on refusal. *Verified by:* four handler tests (non-member 403, cross-group member 403, guardian 200, self-read 200) and a test with two active delegations producing the specified outcome.

**C3 — The hash covers bytes that can be reproduced from the row.** A rendering rule exists for every non-string column in a hash, and a row-level round-trip test re-derives `row_hash` from stored columns and `spec_hash` from stored `spec`. *Verified by:* the round-trip test and a grep showing one normalisation function.

**C4 — The sweep cannot tombstone an unborn binding.** The sweep excludes bindings with no `birth` event, and the concurrency window is stated. *Verified by:* three tests (draft yields nothing; interleaved sweep during a birth yields nothing; genuine suspension yields exactly one).

**C5 — `bot_delegate` refuses a dead delegatee.** The delegatee's `status` and `expires_at` are checked before the delegation insert, with a typed refusal. *Verified by:* revoked, suspended, expired and active cases.

**C6 — The string domain is per member and admits valid relay URLs.** *Verified by:* a canonicalisation test with `wss://relay.example/path?x=1` and a rejection test for an out-of-grammar character.

**C7 — `spec` is a content-free store with a write-path allowlist.** Unknown keys throw, `relay_hints` is bounded, and the S1 statement is corrected. *Verified by:* the unknown-key rejection test with an unchanged-store assertion, an over-long hint test, and a 64-hex-in-`relay_hints` rejection test.

**C8 — The FK/trigger interaction is declared and tested.** The design chooses either immutable committed identifiers or a declared deletion refusal, states the group-deletion behaviour, and pins both. *Verified by:* the chosen unit test plus DDL text agreement; the SQL probe is carried to the apply step.

**C9 — The completion path binds to the request.** Draft versus request comparison on role, parent, depth, custody and expiry, with a typed 409 on mismatch. *Verified by:* match, role-mismatch and expiry-mismatch tests.

**C10 — The two ambiguous acceptance criteria are restated and matched by tests.** Tombstone universality becomes write-touch-conditional; "the loser fails" becomes "no shared `prev_hash`; retry or typed 409 on exhaustion"; the §1 objective sentence carries the qualifier. *Verified by:* the restated mapping, the negative tombstone test, and the loser-success plus loser-exhaustion tests.

**C11 — The verifier asserts connectedness.** Every `prev_hash` resolves, exactly one genesis exists, and the walk length equals the row count. *Verified by:* a fork test that fails with the offending `seq`, plus the carried SQL assertion.

**C12 — The canonicalisation standard is named accurately.** "RFC 8785 JCS after a declared array pre-normalisation", with the pre-normalisation in the published contract and a sorted-from-unsorted vector. *Verified by:* the wording and the vector test.

---

## 9. Conditions carried to G4 and G5

**Q1 — The stuck-birth state is recoverable, and a duplicate grant is not a 500.** Either a completion transition exists for `(birth exists, suspended)` or a named operator runbook is documented; the grant insert treats a duplicate as success. *Verified by:* a flip-failure-then-retry test and a double-completion test.

**Q2 — The reconciliation query covers the states this design creates.** It enumerates unborn drafts and active-without-birth in addition to outstanding deaths. *Verified by:* the query text and a test per case.

**Q3 — `se_birth_shape` requires a parent for offspring.** *Verified by:* a refusal test.

**Q4 — The dead `se_spec_hash_not_key_material` check is removed or justified.** *Verified by:* the DDL text.

**Q5 — The full migration dependency set is stated.** `008`→`013`, `011`→`014`, `010`→`015`, with the statement that numeric order is not a valid apply order while the banners stand. *Verified by:* the `015` header and §3.

---

## 10. Founder decisions required

**Decision 1 — which reading of "the bunker should read `delegated_authority`" governs.** The options are set out in §2. The recommendation is to record that the authoritative enforcement point is the daemon bunker at `C:\Users\ov1kn\satnamd\src\lib\bunker.ts`, and to open a separate, separately reviewed change-group for it; and, for this change-group, to keep C-2 as a tested client-side pre-check with its limitation stated in the design and the acceptance mapping. The founder should understand the consequence of the alternative — treating C-2 as the enforcement point — which is that the stated security property is delivered only against an honest client.

**Decision 2 — the offspring lifetime default.** The design recommends no default. This gate agrees: inventing a lifetime for a dependent identity is a policy the founder should set in the open, and `binding-payload.ts:44-50` already refuses to invent one for a delegation. The decision is the founder's because it is a policy, not an implementation detail.

**Decision 3 — whether the proof surface belongs in this change-group.** The current scope produces an operator-verifiable audit log, not a leaf-provable lineage. If "provable lineage" is the point of the change-group, the export-at-birth surface (the predecessor's §3.5) or a read action must be added; if the audit log is the point, the objective sentence should say so. This gate does not recommend adding scope silently.

**Decision 4 — whether a findings-ledger entry is wanted.** These findings are recorded here under plan-local identifiers. Writing them to the Company OS ledger is a separate, founder-directed durable-store action, and nothing was written.

---

## 11. Required output format

**Objective.** Perform the G2 independent security design review of the Bot-Mother lineage and expiry build against the canonical work order, the design, and the three predecessor analysis files; return APPROVE, APPROVE-WITH-CONDITIONS or REJECT with actionable conditions; and answer explicitly whether the founder's instruction that the bunker should read `delegated_authority` is satisfiable and where.

**Inputs used.** The work order `00-work-order.md`; the design `01-design-engineering-lead.md`; the three bridge analysis files under `21-plan-bot-mother-lineage-expiry-bridge\`, with `02-evidence-verdict-lineage-and-clock.md` treated as superseding; `database/migrations/010_bot_identity_and_delegation.sql` (the cited regions and the RLS/REVOKE block), `014_sign_event_audit_append_only.sql` in full, and the headers of `008`, `009`, `011`, `012`, `013`; `src/lib/nip46/bunker.ts` and `satnamd/src/lib/bunker.ts` in full; `satnamd/src/lib/capability.ts` in full; `src/lib/vault/types.ts` and `src/lib/nip46/presence.ts` in the cited regions; `src/lib/bots/binding-payload.ts` in the cited regions; `src/lib/claim/claim-path.ts`; `netlify/functions/register-identity.ts` in the cited regions; `tests/functions/register-identity-bot-actions.test.ts` in the cited regions; `scripts/check-invariants.mjs` in the S1/S8/S9/S10 regions; `package.json`; `docs/bunker-nip46-spec.md`; and RFC 8785 fetched from `rfc-editor.org` and read in full. The Company OS authority set was read first, in the mandated order.

**What I found.** The migration and chain design is largely sound: the fixed-64-byte-prefix argument holds, the genesis sentinel is the right construction, `se_chain_unique` correctly prevents two rows sharing a predecessor, the suspended-then-append-then-activate ordering is the right shape, and forcing constraint validation rather than `NOT VALID` is the right posture. Nineteen findings are recorded, five of them High. The three that change the deliverable rather than refine it are: C-2 cannot be an enforcement boundary and the founder's instruction belongs at the daemon bunker; the new snapshot action as specified is an unauthorised cross-tenant read; and the draft state collides with the terminal state so a concurrent sweep can write a permanent false tombstone. Four further findings (timestamp round-trip, relay-hint domain, `spec` as a content store, and the FK/trigger interaction) would each independently prevent the record from being what it claims to be.

**Assumptions and conflicts.** Three conflicts were surfaced rather than reconciled. The work order names `src/lib/nip46/bunker.ts` as the place the founder's instruction is satisfied, and that path cannot satisfy it — this is the central conflict of the review and is returned as a founder decision. The work order says `S8` is "twenty-two and all are used"; the manifest has 21 production and 22 dev dependencies, and the design's correction is verified. The design says `014` is inert until `011` is lifted; that is true but incomplete, because `013` also depends on the bannered `008`. One assumption is stated as such: the referential-action trigger behaviour in SEC-G2-BM-08 and `-09` is taken from documented Postgres semantics and not observed against a live instance.

**Claims requiring verification.** The exact PostgREST serialisation of `timestamptz`; the target PostgreSQL version; whether `satnamd` has history behind the `.git` directory that now exists; and the referential-action trigger behaviour, which the SQL probes carried to the apply step will settle. Each is named where it bears on a finding, and none is load-bearing for the verdict, because every affected condition stands on the design's own text regardless of the observation.

**Risks, blockers and dependencies.** The blocking dependency is unchanged and correctly untouched: `015` cannot be applied until `010` is lifted, and nothing here proposes lifting it. The new blockers are design-level and are listed as C1–C12. The principal residual risk after they are closed is that C-2 will be described as enforcement when it is a pre-check; that is a founder-decision risk, not an engineering one, and it is why Decision 1 is stated first. A second residual is that the record is operator-verifiable only, which weakens the change-group's stated objective until a proof surface exists.

**Recommended next action.** Return the design to the Engineering Lead for the C1–C12 revisions, with Decision 1 put to the founder in parallel because it changes what "done" means for C-2. Do not open G3 until the revisions are re-checked here. Keep Q1–Q5 on the G4/G5 checklist so they are not lost between gates.

**Founder approval required: Yes.** Decision 1 (which bunker is the enforcement point) and Decision 3 (whether the proof surface belongs in this change-group) change scope and must be taken by the founder before G3. Decisions 2 and 4 are recorded for the founder but do not block.

---

*Path created by this task: `C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\10-october\22-plan-bot-mother-lineage-expiry-build\02-security-design-verdict.md`. Checkpoint: `checkpoint-security-design-2026-10-21.md` in the same folder. No other file was written, no commit or branch was created, and no database, relay, `.env` file or credential was touched.*

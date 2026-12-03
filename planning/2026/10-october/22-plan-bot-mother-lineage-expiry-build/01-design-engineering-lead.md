---
type: plan
date: 2026-10-21
project: satnam-v0.2
status: awaiting-security-design-review
gate: G1 — Design
role: engineering-lead
plan_id: 22-plan-bot-mother-lineage-expiry-build
supersedes: none
tags: [bot-mother, spawn-log, lineage, expiry, bunker, canonicalisation, spec-hash, migration-015, satnam-v0.2]
---

# Design — Bot-Mother lineage and expiry build (G1)

**Work order:** `C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\10-october\22-plan-bot-mother-lineage-expiry-build\00-work-order.md`

**Checkpoint:** `C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\10-october\22-plan-bot-mother-lineage-expiry-build\checkpoint-engineering-lead-2026-10-21.md`

**This document is design only.** No code was written, no migration file was created, no migration was applied, no database or relay was contacted, no `.env` was opened, no credential was read, no branch or commit exists, and no subagent was dispatched. The SQL below is DDL *intent*, expressed precisely enough that G3 can implement it without inventing decisions. It is not an artifact under `database/migrations/`.

---

## 1. Objective and the one structural decision that governs the whole design

The objective, restated in one sentence, is to make four things true with the smallest safe diff: a binding can carry a lifetime, the decision point refuses a signer whose delegation or binding no longer authorises it, every birth and every death lands in an append-only hash-chained record, and each birth carries a digest of what the child was authorised to be.

The predecessor verdict is binding on this design and I am not relitigating it: **expiry is already enforced at the decision point, and what is missing is the record** (`02-evidence-verdict-lineage-and-clock.md` lines 97-104, 111-115). The bunker already refuses an expired pairing before any approval surface is reached (`src/lib/nip46/bunker.ts:163-179`), and it already treats an unparseable date as expired under SEC-008 (`bunker.ts:168-173`). So C-2 is an *extension in the same shape*, not a new enforcement mechanism, and C-3 is the record that does not exist today.

Two facts discovered during this design change its shape, and both are stated up front because everything downstream depends on them.

The first is that **`authorizeRequest` has no production call site in this repository.** A repository-wide search for `authorizeRequest` returns the definition at `src/lib/nip46/bunker.ts:148`, its own internal references, and `tests/lib/nip46-bunker.test.ts` — nothing else. It is a pure, tested library function that no runtime path in this tree calls yet. That is liberating rather than alarming: the contract can be extended without breaking a live caller, and the extension is proven by tests before anything is wired to it.

The second is that **the module is deliberately I/O-free.** `bunker.ts` imports only `./presence.js` and `../vault/types.js` (lines 28-40); it holds no database client, and it must not acquire one — the file's own header pins the design intent that requests are decrypted with plaintext "held in memory only" and the approval queue is "memory only, never persisted" (`bunker.ts:9-12`). The tables the founder wants read are service-role-only with no public read policy (`010_bot_identity_and_delegation.sql:385-426`), so a browser-side signer physically cannot read them with any credential it is allowed to hold. Therefore the bunker does not *fetch*; it *decides on a snapshot it is handed*. Section 6 specifies the contract and section 6.9 specifies the one enabling surface that makes a snapshot obtainable inside the S9 function cap.

---

## 2. Evidence base — what I read, and the claims this design rests on

I read these files in full, on disk, in this session: `database/migrations/010_bot_identity_and_delegation.sql` (488 lines), `database/migrations/011_bot_audit_log.sql` (195 lines), `database/migrations/014_sign_event_audit_append_only.sql` (77 lines), `src/lib/nip46/bunker.ts` (306 lines), `src/lib/nip-skl/skill-registration.ts` (615 lines), `src/lib/bots/binding-payload.ts` (333 lines), `netlify/functions/register-identity.ts` (1431 lines), `tests/lib/nip46-bunker.test.ts` (337 lines), and `tests/functions/register-identity-bot-actions.test.ts` (870 lines). I read the migration directory listing, `src/lib/nip-skl/manifest.ts:123-142`, `src/lib/nip46/presence.ts:50-89`, `database/migrations/007_shared_rate_limiting.sql:45-82`, `src/lib/vault/types.ts:80-119`, `src/lib/claim/claim-path.ts` exports, `src/components/bots/BotBindingPanel.tsx` payload construction, and `scripts/check-invariants.mjs:236-260`.

The claims below are load-bearing. Each carries its citation.

**The four tables and the tenancy key exist as drafted and are unapplied.** `nostr_identity_bindings` is created at `010:152-167` with `status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','suspended','revoked'))` (`010:156`) and `parent_binding_id uuid REFERENCES nostr_identity_bindings(id) ON DELETE SET NULL` (`010:159`). `group_id` is the canonical tenant key (`010:59-62`). There is **no `expires_at`** on the binding — the column list at `010:153-166` has none — while `delegated_authority.expires_at` is `NOT NULL` with `da_expiry_after_creation` (`010:220-238`) and `role_grants.expires_at` is nullable (`010:287`). That asymmetry is gap G-03 and is exactly what C-1 closes.

**The four tables are service-role-only by RLS and revoked from the client roles.** Each table carries `ENABLE ROW LEVEL SECURITY` plus a single `*_service_only` policy keyed on `current_setting('request.jwt.claims', true)::jsonb ->> 'role' = 'service_role'` (`010:385-419`), and `REVOKE ALL ON TABLE ... FROM anon, authenticated` with `service_role` deliberately excluded (`010:421-426`). `sign_event_audit` follows the same shape (`011:143-154`).

**The append-only convention was intent-only in `011` and become DDL in `014`.** `011:59-63` records the gap in the file itself: append-only "is NOT enforced by DDL (no rule/trigger)" and the enforcement question was referred to Security. `014:43-57` implements it as a `plpgsql` trigger raising `restrict_violation` on UPDATE and DELETE, with a separate statement-level `BEFORE TRUNCATE` trigger because row triggers do not fire on TRUNCATE (`014:67-75`), and notes that triggers fire for every caller including `service_role` (`014:21-25`). `015` adopts the enforced form from the start.

**The append-ordered-log departure from the uuid-PK convention is already established and already reasoned.** `011:30-35` records it: an audit log's `bigserial` primary key is the insertion order, and the founder's column list specified it. `spawn_events` is the same species of table — an append-ordered log — so it follows `011`, not `001`/`002`.

**The canonical-payload idiom exists and is small.** `buildSkillManifest` builds a payload object with a fixed literal key order, sorts the array member, and `JSON.stringify`s it (`skill-registration.ts:106-113`); `registerSkill` recomputes it, hashes it, and replaces a `"pending"` placeholder tag with the digest (`skill-registration.ts:394-406`); `computeManifestHash` is `crypto.subtle.digest("SHA-256", bytes)` rendered as lowercase hex by per-byte `toString(16).padStart(2,"0")` (`manifest.ts:123-127`). WebCrypto is already the hashing route and needs no dependency.

**The birth write path is three separate PostgREST writes with no transaction.** `bot_bind` validates (`register-identity.ts:783-804`), checks authority as an active guardian/steward of the exact group (`:806-809`, via `requireActiveGuardianOrSteward` at `:335-361`), computes lineage server-side (`:811-840`), inserts the binding with `.select('id').single()` (`:842-856`), maps `23505` to 409 (`:859-861`), inserts the role grant (`:867-879`), records the rate-limit row (`:881`), and returns 201 (`:882-893`). Each `await` is an independent HTTP round trip to PostgREST. There is no transaction boundary anywhere in the branch.

**The authenticated pubkey is the human steward, not the bot.** `pubkey` comes from `verifyNip98` (`register-identity.ts:439-445`), which is called before any business logic as S10 requires (`:432`), and it is used as `granted_by_pubkey` (`:873`) and `delegator_pubkey` (`:990`). The birth is therefore authenticated as *a human authorised this request*, not *this mother birthed this child* — the distinction the predecessor verdict drew at `02:52-57`.

**The two expiry validators agree and are reused, not re-derived.** `validateDelegationExpiry` (`register-identity.ts:312-326`) refuses non-strings, unparseable dates, past dates, and anything beyond ten years, and returns a normalised `toISOString()`. The client mirror is `validateExpiry` (`binding-payload.ts:111-124`) with identical messages, anchored on the same ten-year constant (`binding-payload.ts:42`). The delegation payload builder always sends an expiry because the column is `NOT NULL`, and the file states the principle explicitly: the server refuses a payload with no expiry "rather than inventing a lifetime for an authority row" (`binding-payload.ts:44-50`).

**Ledger status: the bot tables are still bannered.** `008:2`, `009:2`, `010:2` and `011:2` all still read `DRAFT FOR REVIEW ONLY — DO NOT APPLY`, with `010` and `011` adding `— DO NOT PROMOTE WITHOUT FOUNDER GATE`. Nothing was lifted by this design and nothing may be.

**The highest migration number on disk is `014`.** The directory holds exactly `001` through `014`, so `015` is free and is the correct next number. `014` itself carries no `DO NOT APPLY` banner, because it only adds triggers to an already-drafted table — but it is meaningless until `011` is lifted.

**The caps are as follows, and the work order's figure is slightly wrong.** `scripts/check-invariants.mjs:236-249` enforces production dependencies `≤ 22`; the manifest currently declares **21** (`package.json` `dependencies`), one below the cap, which the existing test already records and explains at `tests/functions/register-identity-bot-actions.test.ts:797-811` ("the plan's '22' was wrong; devDependencies is 22"). `S9` caps Netlify Functions at eight (`check-invariants.mjs:252-260`) and eight exist (`:813-829`). The design adds **zero** dependencies and **zero** functions regardless, so the constraint is honoured whatever the true headroom is.

**The module error type is a closed union that tests match exactly.** `Nip46PresenceError.code` is typed `'invalid-client-pubkey' | 'malformed-presence-entry' | 'expired-pairing'` (`presence.ts:66-77`), and the test helper `expectPresenceError` asserts `instanceof` plus exact `code` equality (`nip46-bunker.test.ts:131-140`).

**One existing test will legitimately change.** `tests/functions/register-identity-bot-actions.test.ts:439-465` births an `offspring` with no expiry and expects 201. Under C-1 that must become 400. That is an intended behaviour change and is called out in the diff plan and the test plan rather than absorbed silently.

---

## 3. Migration `015` — design

**File:** `database/migrations/015_spawn_log_and_binding_expiry.sql`, created at G3. Nothing is created now.

**Dependency, stated plainly.** `015` alters `nostr_identity_bindings` and references `delegated_authority` and `groups`, all of which exist only in `010`, which is bannered (`010:2`). `015` is therefore **not applicable in any environment** until `010` is lifted and applied. The design does not unblock `010`, does not weaken its banner, and does not propose lifting it. `015` carries the same draft header so that no reader mistakes a design-approved migration for a runnable one; the header is lifted in the same founder action that lifts `010`, not before.

### 3.1 `expires_at` on the binding (C-1)

DDL intent:

```sql
ALTER TABLE nostr_identity_bindings
  ADD COLUMN expires_at timestamptz;

ALTER TABLE nostr_identity_bindings
  ADD CONSTRAINT nib_offspring_expiry_required
  CHECK (role <> 'offspring' OR expires_at IS NOT NULL);

ALTER TABLE nostr_identity_bindings
  ADD CONSTRAINT nib_expiry_after_creation
  CHECK (expires_at IS NULL OR expires_at > created_at);

CREATE INDEX IF NOT EXISTS idx_nib_expiry
  ON nostr_identity_bindings (group_id, expires_at)
  WHERE expires_at IS NOT NULL;

COMMENT ON COLUMN nostr_identity_bindings.expires_at IS
  'Lifetime of this bound identity. NULL means permanent. Required for role = offspring
   (nib_offspring_expiry_required); optional for adult, guardian and steward, so an adult
   does not silently acquire a death date. Enforced at the decision point in the bunker
   (authorizeRequest) and recorded in spawn_events as a tombstone, not by a scheduler.';
```

**Nullable means permanent, and that reading is enforced rather than implied:** both constraints are written so that `NULL` never satisfies a positive requirement, and a NULL is never coerced to now or to a default.

**Offspring expiry is mandatory. Answer to open question 1, with the reason.** The reason is not preference; it is that the role vocabulary already carries the distinction and the schema already enforces role-shaped invariants of this kind. `010:78-83` defines `offspring` as "a dependent identity created by an adult" and `adult` as an identity that "can act on its own and can found/birth dependents", and `010:449-450` repeats it on the column. An unbounded dependent is a contradiction of the word the schema chose. Three further reasons decide it:

The birth is the only moment the lifetime is knowable. Nothing later knows a sensible value; a backfill would have to invent one for an identity whose steward is gone. Requiring it at creation is the only place the information actually exists.

The constraint belongs in the database, not in a form. `010` already enforces role-shaped rules in DDL rather than trusting callers — `da_allowed_kinds_not_empty` (`010:247-249`), `apol_threshold_within_approvers` (`010:346-348`), `nib_relay_hints_wss` (`010:176-178`). A life-span policy that only the UI applies is not a policy.

Adults stay nullable because permanence is the correct default for them. The founder's own framing is that a birthed bot is an adult that acts on its own (`010:69-83`); giving every adult an implicit death date would be inventing a policy the work order did not ask for, and would retire the Bot-Mother herself on a schedule nobody set.

The cost is stated: an offspring must be given a date at birth and the caller must choose it. The design deliberately does **not** supply a default — see section 10, decision 2 — because inventing a lifetime is precisely what `binding-payload.ts:44-50` refuses to do for a delegation. The ten-year horizon already imposed by `validateDelegationExpiry` (`register-identity.ts:321-324`) and `validateExpiry` (`binding-payload.ts:120-122`) is reused unchanged, so no caller can set a hundred-year offspring by accident.

**Why `nib_expiry_after_creation` and not a stricter rule.** It mirrors `da_expiry_after_creation` (`010:236-238`) exactly and admits the only illegal state that matters: a row that is already dead at the instant it is created. It does not forbid a past `expires_at` on an updated row, because the tombstone path never writes `expires_at` and expiry is a clock fact, not a column fact.

**Degree of validation, stated because it is a deployment risk.** Both `ADD CONSTRAINT` statements validate existing rows when they run. `010` has never been applied (`010:2`; the repository's own test asserts the header is still present at `register-identity-bot-actions.test.ts:781-790`), so the table is empty in every environment this migration can reach and validation is a no-op. If some environment does hold pre-`010`-vintage rows, the migration **fails loudly** rather than exempting them with `NOT VALID`. That is the correct posture for a constraint that encodes a life-span policy: a silent exemption would produce exactly the class of unprovable row this change-group exists to eliminate. DevOps should treat a validation failure as "stop and report", not "add NOT VALID".

### 3.2 `spawn_events` — the append-only chain (C-3)

DDL intent, with the reasoning for each departure from the `001` house style:

```sql
CREATE TABLE IF NOT EXISTS spawn_events (
  seq             bigserial PRIMARY KEY,
  group_id        uuid NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  event_type      text NOT NULL CHECK (event_type IN ('birth','tombstone')),
  binding_id      uuid REFERENCES nostr_identity_bindings(id) ON DELETE SET NULL,
  subject_pubkey  text NOT NULL,
  parent_pubkey   text,
  delegation_id   uuid REFERENCES delegated_authority(id) ON DELETE SET NULL,
  role            text CHECK (role IN ('adult','offspring')),
  spec            jsonb,
  spec_hash       text,
  terminal_status text,
  created_at      timestamptz NOT NULL,
  prev_hash       text NOT NULL,
  row_hash        text NOT NULL
);
```

**`seq bigserial` rather than `uuid DEFAULT gen_random_uuid()`, following `011:30-35`.** The chain's order is `seq`, and an append-ordered log wants a monotonic integer. It is also the cheapest correct tiebreak when two rows share a `created_at`, which they can: `created_at` is writer-supplied from a different clock than the database's. The table is a log, not an entity registry, so it takes the log convention `011` established rather than the entity convention `001` established.

**`created_at` is writer-supplied and `NOT NULL`, with no `DEFAULT now()`.** This is deliberate and load-bearing: `created_at` is inside the hashed row payload (section 4.4), so it must be a value the writer knows before it hashes. A database default would make the hashed value unknowable at hash time. The consequence is stated in section 12: `created_at` is *evidence* of when the writer believed the event happened, not ordering — ordering is `seq`.

**`spec jsonb` is stored, and that is not redundant with `spec_hash`.** Without the spec itself, a verifier would have to reconstruct it from the current `nostr_identity_bindings` and `delegated_authority` rows. Those rows are mutable and `binding_id` is `ON DELETE SET NULL` (matching `011:36-39`'s evidence-survives-delete reasoning), so a leaf that has been deleted would leave a digest nobody can check. Storing the spec makes the digest self-contained: the row carries both the commitment and the thing committed to. `spec` is `jsonb` rather than `text` because canonicalisation is order-independent by construction (section 4), so a jsonb round trip re-canonicalises to the same bytes — the canonicaliser sorts keys, so JSONB's own key normalisation cannot change the digest. This holds only because the value domain excludes floats (section 4.2); a float would be re-normalised by `jsonb` and could change the bytes.

**`role` is duplicated from the binding on purpose.** The log must be readable without the binding, for the same reason `subject_pubkey` exists alongside `binding_id`.

**Named constraints, all with the `se_` abbreviation prefix (§house convention, `010:170-184`):**

```sql
ALTER TABLE spawn_events ADD CONSTRAINT se_subject_hex
  CHECK (subject_pubkey ~ '^[0-9a-f]{64}$');

ALTER TABLE spawn_events ADD CONSTRAINT se_parent_hex
  CHECK (parent_pubkey IS NULL OR parent_pubkey ~ '^[0-9a-f]{64}$');

ALTER TABLE spawn_events ADD CONSTRAINT se_prev_hash_shape
  CHECK (prev_hash ~ '^[0-9a-f]{64}$');

ALTER TABLE spawn_events ADD CONSTRAINT se_row_hash_shape
  CHECK (row_hash ~ '^[0-9a-f]{64}$');

ALTER TABLE spawn_events ADD CONSTRAINT se_spec_hash_shape
  CHECK (spec_hash IS NULL OR spec_hash ~ '^[0-9a-f]{64}$');

ALTER TABLE spawn_events ADD CONSTRAINT se_spec_is_object
  CHECK (spec IS NULL OR jsonb_typeof(spec) = 'object');

ALTER TABLE spawn_events ADD CONSTRAINT se_spec_not_key_material
  CHECK (spec IS NULL OR spec::text !~* 'nsec1');

ALTER TABLE spawn_events ADD CONSTRAINT se_spec_hash_not_key_material
  CHECK (spec_hash IS NULL OR spec_hash !~* 'nsec1');

ALTER TABLE spawn_events ADD CONSTRAINT se_birth_shape
  CHECK (event_type <> 'birth'
         OR (spec IS NOT NULL AND spec_hash IS NOT NULL
             AND role IS NOT NULL AND terminal_status IS NULL));

ALTER TABLE spawn_events ADD CONSTRAINT se_tombstone_shape
  CHECK (event_type <> 'tombstone'
         OR (spec IS NULL AND spec_hash IS NULL
             AND role IS NULL AND terminal_status IS NOT NULL));

ALTER TABLE spawn_events ADD CONSTRAINT se_terminal_status_vocab
  CHECK (terminal_status IS NULL
         OR terminal_status IN ('expired','revoked','suspended'));
```

`se_spec_not_key_material` and `se_spec_hash_not_key_material` continue S1's defensive posture from `010:180-184` and `011:112-119`: this table is never allowed to become a place where a pasted `nsec` survives.

**No CHECK references `binding_id`, and that omission is deliberate.** `binding_id` is subject to `ON DELETE SET NULL`. An FK-triggered `SET NULL` is an UPDATE, and an UPDATE re-validates CHECK constraints — so a constraint like `event_type <> 'birth' OR binding_id IS NOT NULL` would make deleting a binding *fail*, converting an evidence-preservation feature into a deletion blocker. The shape rules are therefore written against columns that no foreign key mutates.

**Indexes, each with the query it serves:**

```sql
CREATE UNIQUE INDEX IF NOT EXISTS se_chain_unique
  ON spawn_events (group_id, prev_hash);

CREATE UNIQUE INDEX IF NOT EXISTS se_birth_once
  ON spawn_events (binding_id) WHERE event_type = 'birth';

CREATE UNIQUE INDEX IF NOT EXISTS se_tombstone_once
  ON spawn_events (binding_id, terminal_status) WHERE event_type = 'tombstone';

CREATE INDEX IF NOT EXISTS idx_se_group_seq
  ON spawn_events (group_id, seq);

CREATE INDEX IF NOT EXISTS idx_se_binding_seq
  ON spawn_events (binding_id, seq);

CREATE INDEX IF NOT EXISTS idx_se_subject
  ON spawn_events (subject_pubkey);
```

`se_chain_unique` is the structural guarantee that two rows in one group can never share a `prev_hash`; it is the subject of section 5. `se_birth_once` makes "exactly one birth per binding" a database fact, which is what lets a retried birth be idempotent after a lost response. `se_tombstone_once` is the DDL form of "at most once per binding per lifecycle termination" — see section 7.2 for why the key is `(binding_id, terminal_status)` and not `(binding_id)`. `idx_se_group_seq` serves both the head read (`ORDER BY seq DESC LIMIT 1`) and the per-group walk a verifier performs. `idx_se_binding_seq` serves the tombstone-existence probe and any lifecycle view. `idx_se_subject` serves "show me every event about this pubkey", which is the query a third party actually asks.

### 3.3 Append-only enforcement, copied from the approved pattern

`015` adopts `014`'s enforced form rather than `011`'s intent-only form, because `011`'s own header says the gap exists and `014` proves the remedy is acceptable and accepted.

```sql
CREATE OR REPLACE FUNCTION spawn_events_append_only()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  RAISE EXCEPTION
    'spawn_events is append-only; % is not permitted (lineage evidence must be immutable)',
    TG_OP
    USING ERRCODE = 'restrict_violation';
END;
$$;

DROP TRIGGER IF EXISTS se_append_only ON spawn_events;
CREATE TRIGGER se_append_only
  BEFORE UPDATE OR DELETE ON spawn_events
  FOR EACH ROW EXECUTE FUNCTION spawn_events_append_only();

DROP TRIGGER IF EXISTS se_no_truncate ON spawn_events;
CREATE TRIGGER se_no_truncate
  BEFORE TRUNCATE ON spawn_events
  FOR EACH STATEMENT EXECUTE FUNCTION spawn_events_append_only();

COMMENT ON FUNCTION spawn_events_append_only()
IS 'Append-only guard for spawn_events: raises restrict_violation on UPDATE, DELETE or
    TRUNCATE, mirroring sign_event_audit_append_only (014) so lineage evidence cannot be
    silently rewritten, removed or bulk-erased through normal DML.';
```

The `SET search_path = public` clause matches `014:46` and `007:54` and is not optional on a function that can be called in an unexpected schema context.

### 3.4 RLS, REVOKE, and why the log is closed to browsers

`spawn_events` is service-role-only, in exactly the shape `010:385-392` and `011:143-150` use:

```sql
ALTER TABLE spawn_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY se_service_only
  ON spawn_events
  FOR ALL
  USING (
    current_setting('request.jwt.claims', true)::jsonb ->> 'role' = 'service_role'
  );

REVOKE ALL ON TABLE spawn_events FROM anon, authenticated;
```

The consequence for a browser-side proof later is named in section 8, answer 5, and it is a real limitation rather than a footnote: with no read policy and no grant, an unauthenticated or authenticated browser session sees **nothing**, so a public "prove my lineage" surface cannot be built by querying this table from the PWA. It requires a server-side read path on an existing function, or an exported bundle, or an anchored root published elsewhere. None of those is in this change-group.

### 3.5 Helper functions — one trigger function, no predicate helper

`010` needed `text_array_all_match` because PostgreSQL forbids subqueries inside CHECK constraints and the array-element guards required one (`010:47-50`, `010:111-136`). `015` needs no equivalent: every new guard is a scalar regex, a null test, a `jsonb_typeof` test, or an `IN` list, all of which express directly in a CHECK. The only new function is `spawn_events_append_only()`, which is not a predicate helper but the trigger body required by the `014` pattern. **No helper predicate is added.**

### 3.6 `COMMENT ON`, per house convention

Table and key-column comments, matching `010:428-486` and `011:156-193`:

```sql
COMMENT ON TABLE spawn_events IS
  'Append-only, hash-chained lineage log for bot identities. One row per birth or
   tombstone, chained per group_id (the canonical tenant key). Each row commits to the
   previous row''s row_hash in the same group; a group''s first row uses a prev_hash of
   sixty-four ASCII zeroes. row_hash = SHA-256(prev_hash || canonical_row_payload) as
   lower-case hex. Ordering is seq, never created_at. Append-only is enforced by trigger
   (see spawn_events_append_only), not by convention. No Merkle root, no anchoring and no
   scheduler in this migration; those are deferred. S1: no key material is stored — spec
   carries pubkeys, uuids, roles, kinds, relay hints and timestamps only.';

COMMENT ON COLUMN spawn_events.seq IS
  'Monotonic insertion order and the chain''s true order. bigserial follows 011''s
   append-ordered-log departure from the uuid-PK convention.';

COMMENT ON COLUMN spawn_events.event_type IS
  'birth = an identity was created; tombstone = a lifecycle termination was recorded.';

COMMENT ON COLUMN spawn_events.binding_id IS
  'The nostr_identity_bindings row this event is about. SET NULL on delete so the event
   survives its subject; subject_pubkey and role are the durable identifiers.';

COMMENT ON COLUMN spawn_events.subject_pubkey IS
  '64-hex public key of the identity this event is about (the child for a birth, the
   dying identity for a tombstone). Public key only (S1).';

COMMENT ON COLUMN spawn_events.parent_pubkey IS
  '64-hex public key of the birthing identity. NULL for a birth whose parent is
   Bot-Mother herself, and NULL for every tombstone.';

COMMENT ON COLUMN spawn_events.spec IS
  'The canonical specification this birth committed to, stored verbatim as an object so
   spec_hash can be recomputed from the log alone after the binding row is gone.';

COMMENT ON COLUMN spawn_events.spec_hash IS
  'SHA-256, lower-case hex, over the RFC 8785 restricted-domain canonical serialisation of
   spec. NULL for tombstones (se_tombstone_shape).';

COMMENT ON COLUMN spawn_events.terminal_status IS
  'Why the lifecycle terminated: expired | revoked | suspended. NULL for births. Together
   with binding_id it is the key of se_tombstone_once, so one termination reason is
   recorded at most once per binding.';

COMMENT ON COLUMN spawn_events.prev_hash IS
  'The row_hash of the previous event in the same group, or sixty-four ASCII zeroes for
   the group''s first event. NOT NULL: the zero sentinel keeps the (group_id, prev_hash)
   uniqueness rule exact without relying on NULL-distinctness behaviour.';

COMMENT ON COLUMN spawn_events.row_hash IS
  'SHA-256, lower-case hex, over the ASCII bytes of prev_hash followed by the UTF-8 bytes
   of the canonical row payload.';
```

---

## 4. Canonical serialisation and the two hash rules (C-4)

This section is the one the security review should read hardest, because canonicalisation drift is the failure mode that silently breaks a chain without breaking a test.

### 4.1 The standard, named explicitly

**RFC 8785 — JSON Canonicalization Scheme (JCS).** That is the named standard for both `spec_hash` and `row_hash`. It is not JCS-conformant by using a library; it is JCS-conformant by *construction*, because the payload domain is restricted until the only remaining degrees of freedom are key order and array order, both of which the rule fixes explicitly.

### 4.2 The restricted domain, and why the restriction is the safety mechanism

Every canonical payload produced under this rule obeys all of the following. Each restriction exists because it removes a place where two conforming implementations can disagree:

Keys are a **closed set of lowercase ASCII identifiers**, declared in this document and fixed in code as a frozen constant. No caller can add a key. Key ordering is therefore total and unambiguous: ascending by UTF-16 code unit, which for this key set is identical to ascending ASCII byte order.

Values are limited to: `null`, booleans, integers, and strings. **No floating-point numbers.** This removes ECMAScript/JCS number serialisation as a divergence source entirely, and it is also what makes the `jsonb` round trip safe in section 3.2.

Integer values are restricted to the safe-integer range and are emitted in plain decimal with no exponent, no leading `+`, and no leading zero.

String values are restricted to printable ASCII drawn from `[A-Za-z0-9._:~-]`. That covers 64-hex pubkeys, lowercase UUIDs, ISO-8601 UTC timestamps with milliseconds, roles, custody modes, event types, terminal statuses and `wss://` relay URLs. **No control character, no double quote, no backslash and no character above U+007E can occur**, so the escaping question disappears: JCS escapes only `"`, `\` and U+0000–U+001F, and none of those can be present. Any string that fails the domain check is a bug and must throw, not be escaped.

Object member names are never duplicated, and **a null is always emitted as `null`, never omitted.** Omission-versus-null is the single most common cause of two "canonical" payloads differing for the same data, so the rule is absolute: the key set is closed, every key is always present, and absence of a value is the JSON literal `null`.

Arrays are emitted in a declared order. Arrays declared order-insensitive are sorted before emission — `relay_hints` ascending by UTF-16 code unit, `delegation_allowed_kinds` ascending numerically — and duplicate entries are preserved (deduplication would be a second rule with its own edge cases; the writers do not produce duplicates and none is added to the contract). Arrays declared order-sensitive keep their order.

The serialisation has **no whitespace at all** — no spaces after `:` or `,`, no newlines, no indentation — and no trailing newline.

**What this buys, stated without overclaiming.** Under 4.2, `JSON.stringify` of a literal whose keys are already written in sorted order produces exactly the JCS bytes. That equivalence is a claim about the RFC text, and I did not fetch the RFC in this session, so it is registered as RV-1 in section 15 rather than asserted as verified. It is not load-bearing for safety, because the control that actually protects the chain is a set of *property tests* that are decidable without any reference implementation (section 12): same data with keys inserted in a different order must hash identically; the same two relay hints in the other order must hash identically; an omitted null versus a present null must hash differently; one changed character must change the hash. Those properties fail loudly if a canonicaliser is wrong, whereas a golden-vector test alone can only pin whatever a wrong implementation happened to produce.

### 4.3 `spec_hash` — exactly what bytes are hashed

`spec_hash = lowercase_hex( SHA-256( UTF-8 bytes of canonical_spec ) )`.

The bytes hashed are the UTF-8 encoding of the canonical JSON text, with no byte-order mark, no trailing newline, no length prefix, no domain-separation prefix and no salt. No domain-separation prefix is used because `spec_hash` and `row_hash` are computed over disjoint key sets, so a cross-protocol collision would require a chosen-prefix attack on SHA-256; adding a prefix would be a second rule for every future implementer to reproduce, for no demonstrated benefit. That reasoning is recorded so the reviewer can disagree with it deliberately rather than discover it as an omission.

`canonical_spec` is the canonical JSON of exactly these ten members, in this order:

```json
{
  "birth_depth": 0,
  "custody_mode": "local_signer",
  "delegation_allowed_kinds": [1,4,42],
  "expires_at": "2027-10-21T00:00:00.000Z",
  "group_id": "11111111-2222-3333-4444-555555555555",
  "parent_binding_id": null,
  "relay_hints": [],
  "role": "adult",
  "spec_version": 1,
  "subject_pubkey": "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb"
}
```

with these rules for each member:

`birth_depth` is the server-computed depth described at `register-identity.ts:811-840` — 0 for an adult, parent depth plus one for an offspring. It is in the spec because depth is part of what the child *is*, not merely where it sits.

`custody_mode` is one of `remote_signer`, `local_signer`, `nip07` (`010:155`). It is in the spec because it records the signing route, and S1 permits it precisely because it names a route and never a key (`010:53-56`).

`delegation_allowed_kinds` is the `delegated_authority.allowed_kinds` of the delegation the birth relied on, sorted ascending, or `[]` when no delegation existed at birth. Including it makes the spec state the authority envelope at birth rather than leaving it to a mutable row.

`expires_at` is the binding's lifetime as `toISOString()` (UTC, milliseconds, `Z`), or `null` for a permanent adult. It is in the spec because a child's lifetime is part of what it was authorised to be — the whole point of C-1 — and because it makes the spec self-contained if the binding is later updated.

`group_id` is the lowercase UUID of the tenant.

`parent_binding_id` is the parent binding's lowercase UUID, or `null` for an adult. It is duplicated from the row payload on purpose: the spec is the *configuration*, the row payload is the *event*, and both should be independently meaningful.

`relay_hints` is the binding's `relay_hints`, sorted ascending, or `[]`.

`role` is `adult` or `offspring`.

`spec_version` is the integer `1`. It exists so that a future change to the member set is a new version with a new digest domain rather than a silent reinterpretation of old rows.

`subject_pubkey` is the child's 64-hex public key.

### 4.4 `row_hash` — exactly what bytes are hashed

`row_hash = lowercase_hex( SHA-256( ascii(prev_hash) || utf8(canonical_row) ) )`.

`ascii(prev_hash)` is the 64-character lowercase hex string `prev_hash` encoded as **ASCII bytes**, producing exactly 64 bytes. The two byte strings are concatenated with **no separator**. This is unambiguous solely because the prefix is fixed at 64 bytes; that property is why no separator is needed and it is the reason the format constraint `se_prev_hash_shape` (`^[0-9a-f]{64}$`) is a correctness constraint and not cosmetic. A prefix of any other length would make the concatenation ambiguous, so the CHECK and the hash rule are one decision.

`canonical_row` is the canonical JSON of exactly these eleven members, in this order:

```json
{
  "binding_id": "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee",
  "created_at": "2026-10-21T09:14:22.431Z",
  "delegation_id": null,
  "event_type": "birth",
  "group_id": "11111111-2222-3333-4444-555555555555",
  "parent_pubkey": null,
  "role": "adult",
  "row_version": 1,
  "spec_hash": "9f2c...64 hex...",
  "subject_pubkey": "bbbb...64 hex...",
  "terminal_status": null
}
```

with these rules:

`binding_id` and `delegation_id` are lowercase UUIDs or `null`. They are in the payload because the chain must commit to *which rows* the event refers to, not only to the pubkeys.

`created_at` is the writer-supplied `toISOString()` value that is also stored in the column, so the hash and the column can never disagree.

`event_type` is `birth` or `tombstone`.

`parent_pubkey` is the birthing identity's 64-hex key, or `null` (Bot-Mother-rooted birth, or any tombstone).

`role` is `adult`/`offspring` for a birth and `null` for a tombstone, matching `se_birth_shape` and `se_tombstone_shape`.

`row_version` is the integer `1`, with the same purpose as `spec_version`.

`spec_hash` is the 64-hex digest from 4.3 for a birth and `null` for a tombstone.

`subject_pubkey` is the 64-hex key of the identity the event is about.

`terminal_status` is `expired`/`revoked`/`suspended` for a tombstone and `null` for a birth.

`seq` is **not** in the payload. It is assigned by the database and is not known when the hash is computed; it is the row's position, not its content. `prev_hash` is **not** in the payload either, because it is concatenated outside it — that separation is what lets a writer compute a hash without knowing where the row will land, while still committing to its predecessor.

### 4.5 The genesis rule

The first event in a group has `prev_hash = repeat('0', 64)` — sixty-four ASCII `0` characters. It is stored, not inferred, and it is `NOT NULL`.

This choice is deliberate and it replaces an earlier proposal. A `NULL` genesis would make `UNIQUE (group_id, prev_hash)` permit **two** first rows in the same group, because Postgres treats NULLs as distinct in a unique index. The alternatives were `NULLS NOT DISTINCT` (a Postgres 15 construct whose availability I cannot verify without contacting the database, which is forbidden) or a partial index on `WHERE prev_hash IS NULL` (a second index encoding the same rule). The zero sentinel needs neither, works on every supported version, and makes `se_chain_unique` a complete statement of the invariant.

Because `prev_hash` is constrained to `^[0-9a-f]{64}$`, a genesis hash can never collide with a real `row_hash` unless SHA-256 actually outputs sixty-four zero characters, which is not a practical concern and is not defended against.

### 4.6 The verification algorithm a third party runs

Given one row, verification is a pure function of the row and needs no other table:

Read `prev_hash` and `row_hash` from the row. Rebuild the canonical row payload from the row's own columns using the closed key set and the ordering rule. Confirm `row_hash = SHA-256(ascii(prev_hash) || utf8(canonical_row))`. For a birth, additionally rebuild the canonical spec from the stored `spec` column and confirm `spec_hash = SHA-256(utf8(canonical_spec))`. Walk backwards: the next row's `prev_hash` must equal this row's `row_hash`; the walk terminates at the genesis sentinel. A break is locatable to a `seq` value.

Two things this algorithm proves and two it does not, stated plainly. It proves **ordering and integrity of the recorded history**, and it proves **what the child was configured to be** at the moment of the birth. It does **not** prove that the birthing key actually authorised the birth, because no signature is stored on the row — the request was authenticated by NIP-98 at the time and the signature was not persisted (`02:52-57`). And it does not prove that the family tree is *correct*, only that it is *as recorded*. Both limits are inherent to C-3 as scoped, which asks for a record, not for a signature. Persisting the NIP-98 event id on the spawn row would close part of the first gap cheaply; it is listed as a deferred improvement, not added here, because the work order's event list is `birth` and `tombstone` and its column set is not opened.

### 4.7 What is reused from `manifest_hash`, and what is tightened

Reused unchanged: the *pattern* — build a canonical payload object, `JSON.stringify` it, hash the UTF-8 bytes with `crypto.subtle.digest("SHA-256", …)`, render lowercase hex byte-by-byte (`manifest.ts:123-127`), and carry the digest as a first-class value alongside the payload (`skill-registration.ts:106-113`, `:394-406`). No library, no new dependency, no change to the skills module.

Tightened, deliberately: the skills implementation relies on the literal key order written in source (`skill-registration.ts:108-113`), which is only canonical if nobody reorders the literal. This design instead sorts keys by a stated rule and restricts the value domain so the sort is total. That difference is the entire safety margin and should be recorded as such: an implementation that copies the skills module's *literal-order* habit rather than its *payload-plus-digest* shape has not implemented this design.

One more difference worth stating: the skills payload hashes `capabilities: [...capabilities].sort()`, i.e. a sorted array only (`skill-registration.ts:112`). This design sorts only the members *declared* order-insensitive (4.2) and preserves order elsewhere, because `relay_hints` ordering is already sorted at the schema level by nothing at all (`010:162`) and the kinds array is semantically a set, whereas a future ordered array would not be.

---

## 5. Concurrency: how two births are prevented from claiming one `prev_hash`

### 5.1 The invariants, stated as facts the database enforces

Three, and they are independent:

**Chain uniqueness.** For any group, no two rows share a `prev_hash`. Enforced by `se_chain_unique UNIQUE (group_id, prev_hash)`.

**One birth per binding.** A binding is born once. Enforced by `se_birth_once UNIQUE (binding_id) WHERE event_type = 'birth'`.

**One tombstone per binding per termination reason.** Enforced by `se_tombstone_once UNIQUE (binding_id, terminal_status) WHERE event_type = 'tombstone'`.

The first is the chain's integrity. The second and third are what make the append operations idempotent under retry — a subject section 7.3 depends on.

### 5.2 The write protocol: read the head, append, let the constraint arbitrate

The writer performs a compare-and-append:

It reads the current head for the group — `GROUP_ID` scoped, ordered by `seq` descending, one row — and takes `prev_hash = head.row_hash`, or the genesis sentinel when the group has no rows.

It computes `canonical_row` and `row_hash` (section 4.4) from that `prev_hash`.

It inserts the row. If the insert succeeds, the append is done and the new `row_hash` becomes the head for the next writer.

If the insert fails with SQLSTATE `23505` — a unique violation — the writer determines which constraint was violated, because the two violations mean opposite things:

A violation of `se_chain_unique` means another writer appended between this writer's head read and its insert. That is ordinary contention, and the correct response is to **re-read the head and retry** with a freshly computed `prev_hash` and therefore a freshly computed `row_hash`.

A violation of `se_birth_once` means this binding already has a birth event. That is **not** contention; it means the birth succeeded on a previous attempt whose response was lost. The correct response is to treat the birth as complete and return success, not to retry.

A violation of `se_tombstone_once` means this binding already carries a tombstone for that termination reason. The correct response is to skip that tombstone and continue, which is what makes the lazy sweep safe to run repeatedly.

Distinguishing them requires the constraint name, which PostgREST surfaces in the error message; the writer must match on the named constraint rather than on `23505` alone. That is a concrete implementation requirement, not a detail: mapping all `23505` to one outcome would either lose births or duplicate them.

### 5.3 The retry semantics, exactly

Bound: **three attempts total** for one append — the initial attempt plus two retries.

Retry only on `se_chain_unique`. Never retry a `se_birth_once` or `se_tombstone_once` violation.

Backoff: a randomised delay of 25–75 ms before each retry, drawn uniformly. The bound and the delay exist to make the failure deterministic and quick inside a Netlify function's execution budget; an unbounded retry would turn contention into a timeout, which is a worse failure than a clean refusal.

On exhaustion: throw a typed `SpawnChainContentionError` carrying the group id and the number of attempts. The bot branch maps it to **HTTP 409** with a message that names the condition (`spawn chain contention in this group; retry the birth`), and writes nothing further. The response must not be a 500, because a 500 says "we broke" and a 409 says "someone else wrote first" — and the second is the truth.

**The loser fails deterministically rather than corrupting the chain.** With the unique index in place, a loser *cannot* insert; the worst outcome is a bounded, typed refusal. That is the whole of the property the acceptance criterion asks for.

### 5.4 Why there is no advisory lock, no serialisable isolation and no queue

An earlier draft of this design proposed `pg_advisory_xact_lock(hashtext(group_id))` to serialise writers, which would have converted contention into queuing so that both births succeed. I rejected it, and the reason matters: the acceptance criterion asks that two concurrent births "cannot both claim the same `prev_hash`" and that "the loser fails deterministically". A lock satisfies the first and quietly violates the second by making the loser *succeed later*, which changes the semantics of a birth from "append or fail" to "append eventually" without telling anyone. The constraint-plus-retry design satisfies both clauses as written, keeps the failure observable, and needs no new locking surface in a database whose locking behaviour I have not measured.

Serialisable isolation was rejected for the same reason plus one more: it would need every writer of every table in the group to participate, and it buys nothing that `se_chain_unique` does not already guarantee.

### 5.5 The local composition is not the guarantee

The three-attempt bound lives in the application. A future writer that bypasses it still cannot corrupt the chain, because `se_chain_unique` is the guarantee and the retry loop is only an optimisation that turns most contention into success. This is worth stating because it is what makes the design robust to a second writer appearing: the second writer's *policy* may differ, but its *corruption* is impossible.

---

## 6. The bunker change (C-2)

### 6.1 What the function does today, precisely

`authorizeRequest(pairing, authorPubkey, presenceList, requestedMethod, requestedKinds)` is declared at `bunker.ts:148-154` and returns `{ authorized: true }` or throws `Nip46PresenceError`. Its five checks run in this order:

Presence — the author's client pubkey must be in the presence list, else `invalid-client-pubkey` (`bunker.ts:155-161`).

Pairing expiry — the existing gate, positioned between presence and method, with the comment that an expired pairing "must NEVER fall through to a user-facing approval prompt" and with SEC-008's rule that a malformed date is expired because `Date.now() > NaN` is always false (`bunker.ts:163-179`). The undefined case still means "never expires", pinned by `tests/lib/nip46-bunker.test.ts:239-244`.

Method — the requested method must be in `declaredMethods`, else `invalid-client-pubkey` (`bunker.ts:181-187`).

Per-kind allowlist — `requestedKinds[0]` must be in `signEventKinds` when both are present, else `invalid-client-pubkey` (`bunker.ts:189-199`).

Return (`bunker.ts:201`).

### 6.2 The signature change, and why the parameter is optional

```ts
export interface BindingAuthorityRow {
  readonly id: string;
  readonly status: 'active' | 'suspended' | 'revoked';
  /** ISO 8601 from the column, or null/undefined when the row is permanent. */
  readonly expiresAt?: string | null;
}

export interface DelegationAuthorityRow {
  readonly id: string;
  readonly status: 'active' | 'revoked' | 'expired';
  readonly expiresAt?: string | null;
  readonly allowedKinds: readonly number[];
}

export interface AuthoritySnapshot {
  readonly binding: BindingAuthorityRow | null;
  readonly delegation: DelegationAuthorityRow | null;
}

export async function authorizeRequest(
  pairing: Nip46PairingState,
  authorPubkey: string,
  presenceList: string[],
  requestedMethod: string,
  requestedKinds: number[],
  authority?: AuthoritySnapshot | null,
): Promise<{ authorized: true }>;
```

The sixth parameter is optional **and its three states mean three different things**, which is the crux of the design:

**`undefined`** (the parameter is absent) means *this caller is not asserting delegated authority*. All five existing call sites in `tests/lib/nip46-bunker.test.ts` take this path, so their behaviour is byte-identical and the SEC-002 regression suite passes unmodified. This is the only way to satisfy "the existing pairing-expiry behaviour is unchanged and its tests still pass" without editing the tests, and editing the tests to accommodate a new mandatory parameter would have destroyed the value of that suite as a regression guard.

**`null`** means *this caller asserts delegated authority and the rows could not be resolved*. Fail closed: `delegation-absent`. This is the state a resolver returns when its read fails, and it must never mean "skip".

**an object** means *here are the rows*. Every check below runs, and the object's `null` members are themselves refusals rather than absences to skip.

An implementation that makes `authority` required breaks every existing test and every unknown caller; an implementation that treats `null` as `undefined` converts a read failure into a signing authorisation. Both are named here so the reviewer can check the delivered code against them.

### 6.3 The ordered checks, and where they sit

The new checks are inserted **after the pairing expiry gate and before the method check**, in this exact order:

**3a. Binding presence.** `authority.binding === null` → `binding-absent`. An identity that cannot be identified cannot be authorised.

**3b. Binding status.** `binding.status !== 'active'` → `binding-not-active`. This covers `suspended` and `revoked` in one refusal, exactly as the `status` kill-switch note in `010:433-435` intends ("the signer must refuse sign-event unless status = active").

**3c. Binding expiry.** If `binding.expiresAt` is present and non-null, parse it and refuse with `expired-binding` when the parse yields `NaN` or when `Date.now() > parsed`. This is SEC-008 applied verbatim, including its asymmetry: an **absent** `expiresAt` still means permanent, because section 3.1 makes NULL mean permanent and does not default it.

**3d. Delegation presence.** `authority.delegation === null` → `delegation-absent`. This is the criterion "an absent `delegated_authority` row cannot sign", met by construction rather than by a query happening to return nothing.

**3e. Delegation status.** `delegation.status !== 'active'` → `delegation-not-active`. One code for both `revoked` and `expired`, because they are the same fact at the decision point (the authority is not live) and the audit distinction lives in the row, not in an error string. A value outside the union — possible only from an untyped JS caller or a schema drift — also refuses with this code, which is the fail-closed reading.

**3f. Delegation expiry.** Same shape as 3c: present and non-null, parse, `NaN` or past → `expired-delegation`. Absent means no time bound on the row; note that `delegated_authority.expires_at` is `NOT NULL` (`010:221`), so in practice this branch sees a value and the absent case exists only for the snapshot type's honesty.

**3g. Delegation kind.** When `requestedKinds.length > 0`, `requestedKinds[0]` must appear in `delegation.allowedKinds`, else `kind-not-delegated`. `requestedKinds[0]` rather than the whole array is deliberate: it matches the existing per-kind convention at `bunker.ts:189-199` exactly, so the module does not acquire two different rules for the same question. That the existing rule only inspects the first kind is a known limitation (section 13) and is not silently changed here, because changing it would alter existing behaviour for a request carrying several kinds and that is outside C-2.

Then the unchanged method check and the unchanged per-kind allowlist run.

### 6.4 Why that position and not another

Five reasons, each load-bearing:

**It preserves the existing precedence exactly.** An expired pairing still reports `expired-pairing` even when the binding and delegation are also dead, because the pairing check runs first. That is what "no regression" means operationally: not merely that the same code compiles, but that the same input produces the same reason as before.

**It keeps the existing structural guarantee that no expiry path reaches a prompt.** The pairing gate's comment says an expired pairing must never fall through to a user-facing approval prompt (`bunker.ts:163-165`). The new checks are in the same contiguous block, before any return and before any caller could enqueue a request, so the same guarantee now extends to bindings and delegations by construction rather than by a second, weaker argument.

**It orders substrate before authority before request shape.** Pairing (transport) → binding (identity) → delegation (authority) → method (request vocabulary) → kinds (data vocabulary) is a narrowing sequence: each check presumes the one before it. A delegation on a revoked binding is meaningless, so asking "is the binding live" first produces the more informative refusal and avoids a delegation read being reported as the reason an already-dead identity was refused.

**It does not disturb the checks that are purely about the request.** Method and per-kind allowlist are about what the client asked for; moving them after the authority checks means an unauthorised signer learns "you are not authorised", not "that method is not declared". That is both more truthful and less informative to an attacker probing the method vocabulary.

**It is testable in isolation.** Each new check is a pure function of the snapshot and the clock, so each maps to one test with no I/O (section 12).

### 6.5 The typed reason codes

Seven new codes are added to the `Nip46PresenceError` union at `presence.ts:66-77`:

`binding-absent`, `binding-not-active`, `expired-binding`, `delegation-absent`, `delegation-not-active`, `expired-delegation`, `kind-not-delegated`.

Four existing codes are untouched. The class name stays `Nip46PresenceError`: renaming it would touch five files and every test for no security benefit, and the class is already the module's general authorization error — `invalid-client-pubkey` is used for method and kind failures today (`bunker.ts:183-198`), so using it as the union for a binding failure is consistent with what the codebase already does. The union is narrowed only in the sense that it grows; no existing code stops compiling.

Extending the union is a type-level change with a runtime consequence: `presence.ts:67` and `:70` both spell the union out, so both must be updated together or the constructor's parameter type will not admit the new codes. That is a two-line change and it is named because a one-line edit would compile in one place and fail in the other.

### 6.6 SEC-008 applied to the new fields, and the difference between SQL and TypeScript

The rule is: **an unparseable date is expired.** It is applied identically at 3c and 3f, and the reason it must be applied twice is that the two fields are independent — a valid binding with a malformed delegation expiry must refuse, and vice versa.

There is a difference worth recording, because a reviewer will otherwise ask why the database side does not need the same rule. In the database, `expires_at` is `timestamptz`, so a malformed value cannot be stored: Postgres rejects it at write time. The SEC-008 hazard exists only in the transport layer, where the value arrives as a JSON string and `new Date("")` yields `NaN`. So the bunker's NaN rule is not defensive duplication of a database rule; it is the only place the rule can apply at all, because the bunker is the only place the value is ever a string. The tombstone sweep in section 7.2 therefore uses `now() > expires_at` with no NaN branch, and that asymmetry is correct rather than an omission.

### 6.7 How the snapshot is obtained (C-2a), and why this is the one addition beyond the four named changes

The tables are service-role-only with no public read (`010:385-426`), and `REVOKE ALL ... FROM anon, authenticated` (`010:423-426`) means a browser session has no grant at all. A PWA-side bunker therefore cannot read `delegated_authority` or `nostr_identity_bindings` directly, and a design that told it to would be a design that cannot run.

The smallest mechanism that respects both caps is **one new action on the existing function**, not a new function: `action: 'bot_authority_snapshot'` on `register-identity`, NIP-98 verified by the same preamble (`register-identity.ts:432-445`), replay-checked by the same store (`:453-469`), reading with the existing service-role client (`:32-42`), returning the two rows for one `binding_id` scoped to one `group_id`.

This is an addition to the function's action surface and it is not one of C-1 to C-4. I am naming it rather than smuggling it, and section 10 makes it a decision. Three supporting facts:

It does not add a function, so `S9` is respected at eight (`check-invariants.mjs:252-260`; eight exist at `register-identity-bot-actions.test.ts:813-829`).

It does not add a dependency, so `S8` is respected.

It must **not** consume the bot authority budget. `checkBotActionRateLimit` allows ten per hour per identity (`register-identity.ts:238-261`, `RATE_LIMIT_MAX_PER_PUBKEY = 10` at `:67`), which is correct for authority writes and absurd for a read performed at signing time. The snapshot action relies on the shared IP limiter and the replay store only. If a future reviewer insists on a per-pubkey counter, it must be a third endpoint label with its own threshold, not the bot authority one.

**The caching rule and its security cost.** Because a snapshot call per signature is too expensive, the client caches it with a bounded time-to-live. The design sets that TTL at **60 seconds** and states the consequence in the same breath: a revocation is not observed for up to the TTL plus one fetch latency. This is the "revocation-bypass window" already named in the repository's own relay evaluation (`planning/2026/09-september/30-plan-relay-data-architecture/wp-eval2-mirrors-design.md:144`), and 60 seconds is chosen because it is small enough to be defensible and large enough that a signing burst does not storm the endpoint. The TTL is a named constant with the window documented on it, not an incidental cache header.

**The fallback if the founder rejects C-2a.** The bunker change stands on its own and is fully tested, but nothing in the browser can supply a snapshot, so C-2 would be implemented-and-unwired and the G1 gate must say so. The alternative is a snapshot taken at bind time and cached for the life of the pairing: that enforces `expires_at` locally (a client clock is adequate for a time bound) but cannot observe a `status` change, so "a binding whose status is not active cannot sign" would be unmet. C-2a is therefore the only path that satisfies all the acceptance criteria, which is why it is recommended rather than optional.

### 6.8 No approval prompt on any expiry path

The requirement is structural rather than behavioural: `authorizeRequest` throws before returning, and it is the caller's next step that enqueues to the approval surface. Because every new check is inside `authorizeRequest` and before its single `return { authorized: true }` (`bunker.ts:201`), no new path exists by which an expired or revoked identity could reach an enqueue. The design adds no prompt, no callback and no "ask the human anyway" branch, and the tests assert the thrown code rather than a rendered state precisely so that a future prompt cannot be slipped in behind a passing test.

### 6.9 Preserving the pairing-expiry behaviour without regression, as a checkable claim

Four things are true after the change and each is demonstrated rather than asserted:

The pairing expiry code block is not edited. The checks are inserted after `bunker.ts:179` and before `bunker.ts:181`.

Every existing test in `tests/lib/nip46-bunker.test.ts:191-270` calls with five arguments and therefore takes the `undefined` path. They must pass **without modification**, and the diff plan deliberately does not touch that file — a file left untouched passing is stronger evidence than a file edited to pass.

A new test asserts precedence directly: expired pairing *and* expired delegation together must yield `expired-pairing`, not `expired-delegation`.

The undefined-`expiresAt`-means-permanent behaviour is re-asserted for the binding snapshot, because that is the one place a plausible implementation could copy the delegation branch (where `NOT NULL` makes absence impossible) and accidentally treat an absent binding date as expired.

---

## 7. The write paths for `birth` and `tombstone`

### 7.1 `birth` — who writes it, in what order, and what happens when it half-fails

**Who.** `netlify/functions/register-identity.ts`, in the `bot_bind` branch (`:764-894`), through a new pure module `src/lib/bots/spawn-log.ts`. Not the bunker (client-side, no DB), not `satnamd` (a different runtime, outside this repository and outside this change-group), and not a database function (see below).

**Order, and the reason for the order.** The branch keeps its existing validation and authority sequence and changes only from the binding insert onward. The new sequence is:

Every existing validation runs unchanged, including the offspring parent lookup and the server-computed depth (`:783-840`). A refused request writes nothing, which is what the existing 403 assertions require (`register-identity-bot-actions.test.ts:336`).

`expires_at` is validated with the existing `validateDelegationExpiry` (`:312-326`) and is **required** when `role === 'offspring'`, refused with 400 otherwise. This runs before any write, matching the file's established rule that an invalid expiry "must not leave an orphan personal group" (`:632-634`).

The binding is inserted with `status = 'suspended'` rather than `'active'`.

**This one change is the whole partial-failure design.** `suspended` is an existing value in the status CHECK (`010:156`), so it needs no schema change and no new vocabulary. A suspended binding cannot sign under the C-2 checks (6.3, check 3b), so a binding that exists without a birth event is **inert** — it can be seen, it cannot act. That is the fail-closed posture: the failure leaves a visible, harmless row rather than an invisible authorisation.

The birth event is appended through `appendSpawnEvent`, passing `prev_hash` read from the group head. Success is the commit point: from here the birth is recorded, and `se_birth_once` makes it permanent and single.

The binding is flipped to `status = 'active'`.

The `role_grants` row is inserted (`:869-879`), unchanged.

The response returns 201 with the prior fields plus `expires_at`, `spawn_seq` and `spawn_row_hash`.

**Partial failure, case by case, stated as a matrix so G3 cannot improvise:**

If validation or authority fails, nothing is written and the existing 400/403 is returned. No orphan, no event.

If the binding insert fails with `23505` on `UNIQUE (pubkey, group_id)` (`010:166`), the branch must **look up the existing binding** and decide. If that binding has **no birth event**, the earlier attempt died before its commit point: the branch completes it — appends the birth event, flips to active, inserts the grant — and returns 201. This is safe precisely because absence of a birth event proves the identity was never born; the binding row is a draft, not an identity. If that binding **has** a birth event, return 409 as today (`:859-861`), because the identity genuinely already exists. This makes `bot_bind` idempotent across a lost response and is the only repair path the design permits.

If the birth append fails with `SpawnChainContentionError` after three attempts, return 409 naming contention. The binding stays suspended and inert. A retry of the same request follows the completion path above.

If the birth append fails for any other reason, return 500. The binding stays suspended and inert, and the row is visible to the reconciliation query in 7.2.

If the flip to active fails, return 500. The birth event exists and is truthful — the child *was* born — and the binding is inert. A retry finds a birth event and returns 409, so an operator must complete the activation. This is the one state that needs a human, and it is stated as a known operational gap in section 13 rather than papered over.

If the role-grant insert fails, return 500. The birth is recorded, the binding is active, and the grant is missing — the least bad ordering, because authority is granted last and its absence is a capability gap rather than an authorisation with no record.

**Why not a database function wrapping all of this.** I considered a single `bot_birth(...)` plpgsql function that inserts the binding, the event and the grant in one transaction, which would eliminate the matrix above entirely. I rejected it for this change-group on security-surface grounds rather than convenience: it would introduce a `SECURITY DEFINER` function that writes three tables, which requires the `REVOKE ... FROM PUBLIC` / `GRANT ... TO service_role` pair that `007:71-74` had to add after an earlier defect, and it would move authority-bearing logic (`birth_depth`, role grant) out of the NIP-98-verified application path and into SQL where the existing test doubles cannot reach it. The four-step sequence keeps every write on the same service-role path with RLS enforced per statement, keeps the entire change inside TypeScript plus one additive migration, and — because the birth event is the commit point — achieves "no birth without a record". The cost is the matrix above, which is why it is written out in full rather than left to implementation.

### 7.2 `tombstone` — the lazy sweep, its trigger point, and the never-touched case

**Written by.** The same module, invoked from the same two branches of the same function: `bot_bind` (`:764`) and `bot_delegate` (`:897`). Both are group-scoped writes performed by an authorised steward, both already hold a service-role client, and both are already rate-limited. No scheduler, no new function, no new endpoint.

**The trigger point, stated exactly.** The sweep runs **after** the authority check succeeds (`requireActiveGuardianOrSteward`, `:335-361`) and **before** the branch's first write. The ordering is not stylistic. The existing suite asserts that a refused caller writes no business table (`register-identity-bot-actions.test.ts:336`); a sweep placed before the authority check would write `spawn_events` on a 403 and break that assertion — and, worse, would let an unauthorised caller cause writes. After the authority check, a 403 path is still a zero-write path, and a successful write-touch of the group is exactly the "next touch" the work order names.

**What it does, in order:**

Reads every binding in the group and computes which are terminal, in TypeScript. Reading all bindings for the group is bounded (a bot family is small, `idx_nib_group` exists at `010:187`) and avoids depending on PostgREST's `or` filter support in the test double. A binding is terminal when `status IN ('revoked','suspended')` or when `expires_at IS NOT NULL AND now() > expires_at`.

Reads the existing tombstones for the group as `(binding_id, terminal_status)` pairs.

Computes the work as the set difference, sorted by `binding_id` for determinism, so the same state produces the same chain order on every run.

Appends one tombstone per outstanding pair, each with its own head read and its own retry, in that sorted order. A `se_tombstone_once` violation means another writer got there first: skip and continue.

Returns a count, which the handler surfaces in the response as `tombstones_written` so the behaviour is observable rather than invisible.

**At most once per binding per lifecycle termination — why the key is `(binding_id, terminal_status)`.** A unique index on `binding_id` alone would forbid a second tombstone forever, which would make "suspend, reactivate, then revoke" impossible to record: the revocation would be silently dropped. Keying on the termination *reason* allows the legitimate history (a suspension tombstone, then later a revocation tombstone) while still making each individual termination single-shot. The residual gap is stated: a binding suspended, reactivated and suspended again would produce one tombstone for two suspensions, because there is no `revive` event type in scope and no column that would distinguish the epochs. That gap is a deferral (section 13) and is a direct consequence of C-3 permitting only two event types.

**What happens if a row is never touched again.** The honest answer, in three parts.

The security property is unaffected. The bunker refuses the dead binding on the very next signing request regardless of whether a tombstone exists (section 6.3), so an untombstoned death is a **reporting** defect, not an authority leak. This is the reframing the evidence verdict reached (`02:115-117`) and it is why the reaper is a reconciliation job rather than a control.

The evidence property is degraded for that binding only. Its death is not in the chain, so the chain has a gap exactly where that life ended. The chain remains internally consistent — every `row_hash` and `prev_hash` still verify — but a verifier cannot conclude "this identity is still alive" from the absence of a tombstone. That inference was never valid anyway; it is now explicitly invalid.

The gap is findable. The design specifies the reconciliation query (7.2, below) so a human can enumerate outstanding deaths at any time, and lists the scheduled reaper as deferred with the reason. A group that never writes again never tombstones; that is the accepted cost of choosing a lazy sweep over a scheduler, and it is the cost the work order asked for.

**The reconciliation query, specified here so it exists before the reaper does:**

```sql
SELECT b.group_id, b.id AS binding_id, b.pubkey, b.status, b.expires_at,
       CASE WHEN b.status = 'revoked'   THEN 'revoked'
            WHEN b.status = 'suspended' THEN 'suspended'
            ELSE 'expired' END AS terminal_status
FROM nostr_identity_bindings b
WHERE (b.status IN ('revoked','suspended')
       OR (b.expires_at IS NOT NULL AND b.expires_at <= now()))
  AND NOT EXISTS (
        SELECT 1 FROM spawn_events e
        WHERE e.binding_id = b.id
          AND e.event_type = 'tombstone'
          AND e.terminal_status =
              CASE WHEN b.status = 'revoked'   THEN 'revoked'
                   WHEN b.status = 'suspended' THEN 'suspended'
                   ELSE 'expired' END)
ORDER BY b.group_id, b.id;
```

**Is the sweep allowed to fail the request?** No, with one exception. If the sweep throws for an unexpected reason, the error is logged and surfaced as `sweep_error` in the response, and the birth proceeds. The reasoning is that a tombstone is evidence, not authority: blocking a birth because an evidence write failed would trade a real capability for a reporting nicety, and the security property does not depend on it. The exception is a chain-contention failure, which is logged distinctly because it indicates a writer competing for the same group head — the same condition the birth itself would then hit.

**Where the tombstone sits relative to the birth in the same request.** The sweep runs first. The chain therefore records terminations that were already true before it records the new life, which keeps the log's narrative in causal order: the dead are recorded as dead before the newborn is recorded as born. A tombstone for a *parent* and a birth of its *offspring* in one request would otherwise read as a birth into a family whose parent had not yet been marked dead.

---

## 8. Answers to section 8 of the work order

Section 8 of the work order is headed "Open questions the design must answer, not defer" and enumerates **six** items, not eight. I have answered all six below, and then answered the two further questions the body of the work order raises but section 8 does not list (C-1's index question and the task's demand for an explicit `row_hash` rule). That makes eight answered questions; the count discrepancy is reported in section 9 rather than reconciled silently.

**Question 1 — Is `offspring` expiry mandatory or optional, and why?**

Mandatory for `offspring`, optional (NULL = permanent) for every other role. Enforced by `nib_offspring_expiry_required`, a database CHECK rather than a client rule. The reasons are in section 3.1: the role vocabulary already defines an offspring as dependent (`010:78-83`), the birth is the only moment the value is knowable, `010` already enforces role-shaped rules in DDL, and giving adults an implicit death date would retire the Bot-Mother and every adult on a schedule nobody set. The accepted cost is that a caller must choose a date at birth; no default is invented (section 10, decision 2).

**Question 2 — Which canonicalisation is used for `spec_hash`, named explicitly?**

**RFC 8785, the JSON Canonicalization Scheme**, applied over a restricted payload domain that makes conformance decidable by inspection: closed ASCII key set sorted ascending by UTF-16 code unit, no floats, no control or non-ASCII characters, no duplicate keys, nulls always emitted rather than omitted, order-insensitive arrays sorted. The exact bytes hashed are the UTF-8 encoding of the canonical text, with no BOM, no trailing newline and no prefix. Section 4.3 states the ten members and their order. Section 4.7 states precisely what is reused from the existing `manifest_hash` idiom and what is tightened.

**Question 3 — Where exactly do the delegation and binding checks sit relative to the existing pairing, presence and method checks, and why is that order correct?**

After the pairing expiry gate at `bunker.ts:171-179` and before the method check at `:181-187`, in the order presence → pairing expiry → binding-absent → binding-not-active → expired-binding → delegation-absent → delegation-not-active → expired-delegation → kind-not-delegated → method → per-kind allowlist. Five reasons are given in section 6.4: it preserves the existing precedence so an expired pairing still reports `expired-pairing`; it keeps the "never reach a prompt" guarantee contiguous and structural; it orders substrate before authority before request shape; it stops an unauthorised signer learning the method vocabulary; and each check stays a pure function of the snapshot that maps to one test.

**Question 4 — What is the lazy tombstone trigger point, and what happens if a row is never touched again?**

The trigger point is any successful `bot_bind` or `bot_delegate` write in the group, after the authority check and before the branch's first write (section 7.2). It is a write-touch, not a read-touch, because a read from the browser cannot reach these tables at all. If a row is never touched again: the security property is unaffected (the decision point already refuses it), the chain has a gap where that death was, and the gap is enumerable by the reconciliation query in 7.2. The scheduled reaper that would close the gap is deferred, and the reason is stated: it needs either a scheduled function (blocked by `S9`) or an external routine (outside this repository).

**Question 5 — Is `spawn_events` service-role-only like `010` and `011`, and what does that mean for a browser-side proof later?**

Yes: `ENABLE ROW LEVEL SECURITY`, one `se_service_only` policy on the `service_role` claim, and `REVOKE ALL ON TABLE spawn_events FROM anon, authenticated`, copied from `010:385-426` and `011:143-154`. The consequence for a browser-side proof is direct and unfavourable: with no read policy and no grant, a browser session sees nothing at all, so a "prove my lineage" surface in the PWA cannot query this table. A public proof therefore requires one of three things that do not exist in this change-group — a server-side read action on an existing function, an exported bundle the client can hold, or an anchored root published somewhere the client can fetch. The third is what a Merkle root plus OTS/NIP-03 would eventually provide, and both are deferred. For now, third-party verification requires database read access or an operator-exported bundle, and saying otherwise would be a claim the design cannot support.

**Question 6 — How does the chain avoid a second writer, given `S10` and the single-writer posture?**

Four layers, and a fifth honest limit.

`S10` requires NIP-98 verification before business logic in every function (`register-identity.ts:432-445`), so there is no unauthenticated write path.

The only in-repository code that touches `nostr_identity_bindings` is `register-identity.ts` (reads at `:820-825`, `:973-978`; writes at `:842-856`), verified by repository-wide search. The spawn writer is added to that same file, so there is one writer in this tree.

At the database layer, only `service_role` holds INSERT: RLS plus `REVOKE` from `anon` and `authenticated`. A browser cannot write a row even if it knows the schema.

Ordering is not defended by convention but by `se_chain_unique`. Even if a second writer appeared, it could not claim an existing `prev_hash`; at worst it fails and retries. That is the property that makes the ledger robust to a writer this design does not know about.

The limit: a holder of the service-role key can insert a row with a fabricated `row_hash` computed over arbitrary bytes, because the database does not re-derive the hash — the hash rule lives in TypeScript. The chain is therefore tamper-**evident** against later mutation (the `014`-style triggers make UPDATE, DELETE and TRUNCATE impossible) and against concurrent writers, but it is tamperable **at write time** by a compromised service role. Closing that would require either computing the hash in the database (a second implementation of the canonicaliser, rejected in section 4.7) or a signature over the row (deferred, section 13). Stating it is the point; it should not be discovered by a reviewer as an omission.

**Question 7 — Does `expires_at` need an index, and which query pattern justifies it?**

Yes, and the justifying query is not "find expired bindings" but "find this group's expiring bindings", which is what the sweep and the reconciliation query both run: `group_id` equality plus an `expires_at` range, restricted to rows that have a date at all. Hence `idx_nib_expiry ON nostr_identity_bindings (group_id, expires_at) WHERE expires_at IS NOT NULL` (section 3.1). The partial predicate matters because most adult rows will be NULL, and indexing them would be dead weight. No index is added on `spawn_events.created_at`, because no query in this design orders by it — ordering is `seq`, and `idx_se_group_seq` serves the head read.

**Question 8 — What exactly does `row_hash` commit to, and how is it verified?**

`row_hash = lowercase_hex(SHA-256(ascii(prev_hash) || utf8(canonical_row)))`, where `prev_hash` is exactly 64 ASCII characters, so the concatenation needs no separator, and `canonical_row` is the eleven-member canonical JSON of section 4.4 with `seq` and `prev_hash` excluded. Verification is a pure function of one row plus its predecessor and is stated as an algorithm in section 4.6. `seq` is excluded because it is the row's position and is unknown at hash time; `prev_hash` is excluded from the payload because it is the prefix, which is what lets a writer commit to its predecessor without knowing where it will land.

---

## 9. Assumptions and conflicts, surfaced rather than reconciled

**The work order says eight open questions; section 8 lists six.** I answered all six listed and supplied two more from the body of the order (the index question from C-1 and the `row_hash` rule from the task's own deliverable list), which is why section 8 above has eight answers. If the founder intended two questions that are not in the file, they are not in the file and I have not invented them.

**The work order says `S8` caps production dependencies at "twenty-two and all are used".** `check-invariants.mjs:236-249` enforces 22; `package.json` declares **21** production dependencies; the existing test suite already records the discrepancy and explains that 22 is the *devDependency* count (`register-identity-bot-actions.test.ts:797-811`). One slot of headroom exists. The design still adds zero dependencies, so nothing turns on the correction, but the plan should not carry a false number forward.

**The work order's C-2 says the bunker "should read `delegated_authority`".** Taken literally as a direct read it is not implementable from the browser, because the table has no read policy and no grant for `anon` or `authenticated` (`010:385-426`). I have implemented the intent — the decision point evaluates the row — through an injected snapshot, and I have named the enabling surface (C-2a) as a scope addition rather than pretending it is part of C-2.

**`014` has no `DO NOT APPLY` banner while `010`–`011` do.** `014` adds triggers to a table that only `011` creates, so it is inert until `011` is lifted. I am not treating `014`'s unbannered state as evidence that `011` may be applied.

**One existing test's expectation is deliberately invalidated.** `register-identity-bot-actions.test.ts:439-465` expects an offspring birth with no expiry to return 201. Under C-1 it must return 400. This is the intended effect of making offspring expiry mandatory and is carried in the diff plan, not absorbed.

**`DelegationHealthPanel.tsx:351` counts `status === 'expired'` delegations, and nothing writes that value** (`02:101`). This design does not fix it and deliberately does not make the sweep write `status = 'expired'` on bindings — the binding status CHECK has no `expired` value (`010:156`), so it could not, and changing that CHECK is outside the four changes. The panel defect is reported as an observation and deferred.

---

## 10. Decision surface for the founder

One item is a genuine decision. The rest are recorded so the founder can see what was decided on evidence and disagree cheaply.

**1. C-2a — may C-2 add one read action to the existing `register-identity` function?**

The question: to make the bunker able to evaluate `delegated_authority` and the binding at signing time, something must expose those service-role-only rows to the signer. The smallest option is a new action, `bot_authority_snapshot`, on the function that already exists. It adds no Netlify function and no dependency, and it is NIP-98 verified by the same preamble as every other action.

The options are: (a) add the action, which makes C-2 enforceable end to end, with a 60-second snapshot cache and therefore a revocation window of up to 60 seconds plus one fetch; (b) do not add it, in which case the bunker change is implemented and fully tested but nothing in this repository can supply it, so C-2 ships unwired and the gate must record that; or (c) cache the snapshot from the bind response instead, which enforces `expires_at` locally but cannot observe a status change, so the "status is not active" criterion would be unmet.

My recommendation is (a). It is the only option that satisfies every acceptance criterion in section 6 of the work order, it respects both caps, and its security cost is a bounded, named revocation window rather than an unbounded one.

**2. What lifetime should an offspring receive by default, if any?**

The question: the design requires the caller to supply `expires_at` for an offspring and deliberately supplies no default, because inventing a lifetime is the thing `binding-payload.ts:44-50` refuses to do for a delegation. The consequence is that the binding panel must present an empty date field and cannot birth an offspring until a human fills it in.

The options are: (a) no default, human chooses every time (recommended, and what the design assumes); (b) a fixed default such as one year, matching the delegation default at `binding-payload.ts:51`; or (c) a default that varies by custody mode. My recommendation is (a), because a dependent identity's lifetime is a policy the founder should set once in the open rather than have encoded by an agent. If (b) is chosen it is a one-constant change and should be recorded as a founder decision, not inferred later from the code.

**3. Is the `spawn_events` spec column acceptable, given it duplicates data available on the binding?**

The question: storing the full spec (section 3.2) is what makes `spec_hash` verifiable after the binding is deleted or changed. The alternative is storing only the digest, which is smaller but unverifiable once the binding is gone — the precise failure this change-group exists to prevent. My recommendation is to store it. I am flagging it because it is a column beyond the minimum a reviewer might expect.

---

## 11. Diff plan — every file, and why

**Created**

`database/migrations/015_spawn_log_and_binding_expiry.sql` — the migration designed in section 3. Carries the same `DRAFT FOR REVIEW ONLY — DO NOT APPLY` header as `008`–`011`, because it depends on `010` (`010:2`) and must not look runnable before `010` is lifted.

`src/lib/bots/spawn-log.ts` — the single source of canonicalisation and hashing, plus the append and sweep functions. One module rather than several, because the canonicaliser, the hash rule and the append protocol are one decision and splitting them invites the drift section 4 exists to prevent. Contains no I/O: it takes a narrow port interface (read head, read bindings, read tombstones, insert row) so it is testable with an in-memory fake and so the Supabase client stays in the function.

`tests/lib/bots/spawn-log.test.ts` — canonicalisation properties, hash determinism, chain append, the three unique-constraint behaviours under emulation, retry-exhaustion, and the sweep. Named in section 12.

`tests/lib/nip46-bunker-authority.test.ts` — the seven new reason codes, ordering precedence, and the three meanings of the `authority` parameter. A new file rather than an edit to `tests/lib/nip46-bunker.test.ts`, so that file's unmodified pass is itself the regression evidence for the "pairing expiry unchanged" criterion.

`tests/functions/register-identity-bot-actions-lineage.test.ts` — birth event shape, `prev_hash` linkage, sweep ordering, 403-leaves-no-event, the suspended-draft and completion paths, and offspring expiry enforcement. A new file rather than an edit to the existing bot-actions suite, so that suite keeps proving the preserved behaviour.

**Modified**

`src/lib/nip46/bunker.ts` — adds the three snapshot types and the optional sixth parameter, and inserts checks 3a–3g at `:179`/`:181`. No other line changes; the pairing expiry block at `:163-179` is not touched. Reason: C-2.

`src/lib/nip46/presence.ts` — extends the `Nip46PresenceError` code union at `:67` and `:70` with the seven new codes. Reason: the typed-reason requirement, and the union is spelled twice.

`src/lib/bots/binding-payload.ts` — `BotBindInput` gains `expiresAt?: string`; `validateBotBind` requires it for `offspring` and validates it with the existing `validateExpiry`; `buildBotBindPayload` emits `expires_at` for offspring. Reason: C-1, and the payload builder is the documented single source for the signed body (`binding-payload.ts:8-11`), so a server-only change would leave the dry preview and the live body divergent — the exact fault that file exists to prevent.

`netlify/functions/register-identity.ts` — `bot_bind`: validate and require `expires_at` for offspring, insert the binding as `suspended`, append the birth, flip to active, insert the grant, handle the three `23505` cases, map contention to 409, return `expires_at`/`spawn_seq`/`spawn_row_hash`. `bot_delegate`: run the sweep after the authority check. If C-2a is approved: add `bot_authority_snapshot` to the action allowlist at `:484-487` and one branch that reads the two rows scoped to `(group_id, binding_id)`. Reason: C-2, C-3, C-4 and the C-2a enabling path.

`src/components/bots/BotBindingPanel.tsx` — add an `expiresAt` input for the offspring role and pass it in `bindInput` (`:69-76`). Reason: without it the panel's offspring payload fails client validation (`BotBindingPanel.tsx:76` calls `buildBotBindPayload`, which returns null), so the only in-repository writer UI would be unable to birth an offspring. The panel is a preview surface and live enrollment is gated off (`claim-path.ts:40`), so this is a correctness fix, not a live-behaviour change.

`src/lib/claim/claim-path.ts` — only if C-2a is approved and the snapshot needs a named constant alongside `REGISTER_IDENTITY_PATH` (`:26`). Reason: the file is the single place the function paths are declared and the existing module forbids scattering them.

`tests/functions/register-identity-bot-actions.test.ts` — one change only: the offspring cases at `:439-465` and `:426-437` must supply `expires_at` and the expectations must reflect the new 400. Reason: C-1 deliberately changes that behaviour. This is the only edit to a preserved test file and it is called out here so the reviewer can check that nothing else moved.

**Deliberately not modified**

`database/migrations/008` through `011` — banners untouched (`008:2`, `009:2`, `010:2`, `011:2`). `014` — reused as a pattern, not edited. `src/lib/nip-skl/*` — the idiom is copied, not changed, so the skills module keeps its own contract. `tests/lib/nip46-bunker.test.ts` — untouched, so its pass is evidence. `tests/lib/nip46-ceps-bindings*.test.ts` — untouched.

---

## 12. Test plan, mapped one-to-one onto section 6 of the work order

The work order requires that QA test each acceptance criterion independently. Below, each criterion names the test that proves it and what would make it fail. No test result is claimed here; nothing was run in this gate.

**Criterion 1 — an expired `delegated_authority` row cannot sign, with a typed reason.** Proved by `tests/lib/nip46-bunker-authority.test.ts` → "refuses a delegation whose expires_at is in the past with `expired-delegation`". Fails if the code is generic, if the message is used in place of the code, or if the request resolves.

**Criterion 2 — a revoked `delegated_authority` row cannot sign.** `...authority.test.ts` → "refuses a delegation whose status is revoked with `delegation-not-active`", plus a second case for `status: 'expired'` proving the same code covers both.

**Criterion 3 — an absent `delegated_authority` row cannot sign.** `...authority.test.ts` → "refuses when the snapshot carries no delegation (`delegation-absent`)" and "refuses when the whole snapshot is null (`delegation-absent`)". The second is what stops `null` being read as "skip".

**Criterion 4 — a binding past `expires_at` cannot bind or sign.** Two halves. Sign: `...authority.test.ts` → "refuses a binding whose expires_at is in the past with `expired-binding`". Bind: `register-identity-bot-actions-lineage.test.ts` → "refuses an offspring whose expires_at is not in the future" (400, no write), and "refuses an adult whose expires_at is in the past" so the rule is not offspring-only.

**Criterion 5 — a binding whose status is not `active` cannot sign.** `...authority.test.ts` → "refuses a suspended binding with `binding-not-active`" and "refuses a revoked binding with `binding-not-active`", plus "refuses when the binding row is absent (`binding-absent`)".

**Criterion 6 — an unparseable `expires_at` is treated as expired, matching SEC-008.** `...authority.test.ts` → "refuses a binding whose expires_at is `not-a-date` with `expired-binding`", "refuses a binding whose expires_at is the empty string with `expired-binding`", and the same pair for the delegation. The empty-string case is separate because `new Date("")` is the specific SEC-008 regression already pinned for the pairing at `nip46-bunker.test.ts:230-237`.

**Criterion 7 — a `birth` writes exactly one `spawn_events` row carrying a `spec_hash` and a `prev_hash` matching the prior row in its group.** `register-identity-bot-actions-lineage.test.ts` → "a successful adult birth writes exactly one birth row, with a 64-hex spec_hash and the genesis prev_hash"; "a second birth in the same group carries the first row's row_hash as prev_hash"; and "the birth row's spec re-canonicalises to its own spec_hash" (which is the end-to-end proof that the stored spec and the digest agree). Fails if two rows are written, if the hash is a placeholder, or if `prev_hash` is the genesis sentinel when a prior row exists.

**Criterion 8 — a tombstone is written when a binding is expired or revoked, at most once per binding per lifecycle termination.** `tests/lib/bots/spawn-log.test.ts` → "an expired binding yields exactly one tombstone with `terminal_status = 'expired'`"; "a revoked binding yields `terminal_status = 'revoked'`"; "a suspended binding yields `terminal_status = 'suspended'`"; "a second sweep over the same state writes nothing"; "an active binding with a future expiry yields nothing"; "a permanent binding (null expiry) yields nothing". Plus `register-identity-bot-actions-lineage.test.ts` → "the tombstone is appended before the birth in the same request", which asserts insert order, not just presence.

**Criterion 9 — two concurrent births cannot claim the same `prev_hash`, and the loser fails deterministically.** `spawn-log.test.ts` → "two appends racing for one head produce two rows with distinct prev_hash values and a verifiable chain" (the emulated fake returns `23505` on the second write and the retry re-reads the head), and "three consecutive collisions exhaust the retry budget and throw `SpawnChainContentionError` without writing". The fake port must emulate `se_chain_unique` by keying on `${group_id}|${prev_hash}`; if it only records inserts, this test proves nothing and must be rejected at review.

**Criterion 10 — the existing pairing-expiry behaviour is unchanged and its tests still pass.** Proved by `tests/lib/nip46-bunker.test.ts` passing **unmodified** (the file is not in the diff plan), plus one added precedence test in the new file: "an expired pairing and an expired delegation together report `expired-pairing`". The unmodified pass is the primary evidence and is strictly stronger than an edited test.

**Criterion 11 — no new production dependency and no new Netlify function.** Proved by `npm run check:invariants` (S8 at `check-invariants.mjs:236-249`, S9 at `:252-260`) and by the existing counts test (`register-identity-bot-actions.test.ts:797-829`), which asserts both the dependency count and the exact eight function filenames. Nothing in this design adds either, so the existing test is the whole proof.

**Criterion 12 — `npm run typecheck`, `npm test` and `npm run build` pass, with output captured as evidence.** Note the script names: `package.json` defines `build` as `tsc && vite build`, `lint` as `tsc --noEmit`, and `test` as `vitest`. There is **no script literally named `typecheck`**. QA must therefore run `npm run lint` for the typecheck leg (or `npx tsc --noEmit`), state which was run, and paste the real output or its saved path. Reporting "typecheck passed" against a script that does not exist would be a fabricated result. This is the one place the work order's wording and the repository disagree, and it is flagged rather than silently substituted.

**Where the tests cannot reach, stated now rather than discovered at G5.** Three properties are database facts, not application facts: the three unique indexes, the `not valid`-free CHECKs, and the append-only triggers. A unit test with a fake port proves the application *relies* on them; it does not prove they exist. Those are specified as SQL assertions to be run by the founder-guided apply step, quoted in this design only as intent:

`se_chain_unique` exists and is unique on `(group_id, prev_hash)`; `se_birth_once` and `se_tombstone_once` exist with their predicates; an `UPDATE` on any `spawn_events` row raises `restrict_violation`; a `DELETE` does too; a `TRUNCATE` does too; `has_table_privilege('anon','public.spawn_events','SELECT')` is false and the same for `authenticated`; a two-session concurrent-insert probe produces exactly one row per `prev_hash` and a `23505` on the loser. **None of these was run**, because running them requires an applied migration and a live database, both forbidden in this gate.

**Test-count honesty.** The three new test files add cases; they do not replace any. `npm test` runs `vitest` in watch mode, so QA must capture output from `npx vitest run` (or `npm run test:coverage`) to obtain a terminating run with a pass count.

---

## 13. What I deliberately deferred, with the reason

**Merkle roots and any `spawn_roots` table.** Deferred by the work order (§3) and by this design: a root over one group's chain is cheap to compute but has no consumer until there is an anchoring path, and a stored root that nobody verifies is dead weight in a migration that must be a clean single pass.

**OTS and NIP-03 anchoring.** Deferred. `simpleproof-anchor.ts` and `src/lib/ots` exist, but an anchor of a root that does not yet exist is a dependency on the deferred item. The evidence verdict's own note stands: OTS attests existence by time and nothing about authority (`00:129`).

**A scheduled reaper, a Netlify scheduled function, or any new function.** Deferred, and blocked: `S9` caps functions at eight and all eight exist (`check-invariants.mjs:252-260`), so a reaper endpoint has no home. The lazy sweep plus the reconciliation query in 7.2 is the substitute, and the cost is stated there.

**Revival after a tombstone.** There is no `revive` event type in C-3's scope, so a binding suspended, reactivated and suspended again records one tombstone for two suspensions. Fixing it needs either a third event type or an epoch column, both of which widen the table beyond "minimal".

**Persisting the NIP-98 event id (or the signature) on the spawn row.** This would let a verifier check that a specific authenticated request produced a specific event, closing the "signature is not persisted nor bound to the row" gap at `02:54-57`. It is deferred because the work order fixes the event set at `birth` and `tombstone` and does not open the column set; adding it is a one-column change in a later migration and is the single highest-value follow-on.

**A per-kind check over every requested kind rather than `requestedKinds[0]`.** Deferred because changing it alters existing behaviour for multi-kind requests, which C-2 does not authorise. The new delegation check copies the existing convention (`bunker.ts:189-199`) so the module does not hold two rules.

**A public or browser-readable proof surface.** Deferred, and constrained by RLS: answer 5 in section 8 states the three mechanisms that would be needed and why none is in scope.

**The split-brain guard at the leaf's start point.** The predecessor design proposed it (`01:75-77`); it belongs to the leaf runtime (`satnamd`), which is outside this repository and this change-group.

**Delegation token minting or validation.** Out of scope and deliberately still refused at the boundary (`binding-payload.ts:69-72`, `register-identity.ts:918-934`). Nothing in this design changes that refusal.

**Writing `status = 'expired'` on a binding when its date passes.** Impossible without widening the status CHECK (`010:156`) and outside C-1. The sweep records the tombstone and leaves status alone, which is why the `DelegationHealthPanel` observation is reported and not fixed.

**Any change to `parent_binding_id` or its `ON DELETE SET NULL`.** Excluded by the work order (§3) and correct to exclude: the spawn log becomes the authoritative lineage record and the FK stays a convenience index, which resolves the erasable-edge gap without touching a working schema (`01:79-81`).

**Rotation, re-birth and re-binding as events.** Deferred: C-3 names two event types, and a rotation would need a third plus a rule for what happens to the old binding's lifetime.

**A browser-side verifier UI.** Deferred with the proof surface; the verification algorithm is specified in 4.6 so the UI is a later presentation problem rather than a later design problem.

---

## 14. Risks, blockers and dependencies

**Blocking, and inherited.** `015` cannot be applied until `010` is lifted, and `010` is bannered (`010:2`). Nothing in this design changes that, and the design does not propose changing it. The live gate's other conditions are outside this change-group.

**Blocking for C-2's live effect.** Without C-2a (section 10, decision 1) the bunker extension cannot be fed in the browser. The code and tests would be complete; the property would not be live.

**Design risk 1 — canonicalisation drift.** Two implementations of the rule appearing later is the failure mode that breaks this silently. Mitigated by there being exactly one canonicaliser (`spawn-log.ts`), by the canonical payload being derived from stored columns so verification is possible without a second writer, and by the property tests in section 12 that fail on a wrong canonicaliser rather than pinning it.

**Design risk 2 — a partially written birth.** Mitigated by making the birth event the commit point and inserting the binding as `suspended`. The residual state needing a human is "birth recorded, binding not activated" (7.1), which is visible and inert rather than invisible and live.

**Design risk 3 — the sweep silently not running.** It is best-effort by design (7.2). Mitigated by returning `tombstones_written` and by the reconciliation query. A persistent failure is a reporting defect, not an authority leak, and saying so is the mitigation.

**Operational risk — `created_at` skew.** `created_at` comes from the writer's clock, not the database's, so two events can be recorded out of timestamp order relative to `seq`. The design makes `seq` the ordering and says so on the column comment, so a verifier does not infer ordering from time.

**Scope risk — the diff touches a preserved function.** `register-identity.ts` is described as "preserved" with additive branches only (`:760-763`). This change edits inside `bot_bind`, which is already one of the additive branches, and adds a sweep call to `bot_delegate`. The six preserved actions (`register`, `update`, `rotate`, `group_create`, `member_consent`, `agent_deploy`) are untouched, and the existing regression test still asserts their routing (`register-identity-bot-actions.test.ts:836-869`).

**Dependency — QA cannot prove the database facts.** Section 12 states which criteria are application-provable and which need an applied migration. G5 must not report the database facts as verified on the strength of unit tests.

---

## 15. Claims requiring verification

**RV-1 — RFC 8785 equivalence.** I did not fetch the RFC text in this session. The claim that sorted-key `JSON.stringify` over the restricted domain yields byte-identical JCS output is a claim about that text, resting on what I know of the scheme rather than on a source read here. **Verifier:** the security reviewer or implementer opens RFC 8785 and confirms the member-ordering rule (UTF-16 code unit order) and the string-escaping rule; if either differs from this design's assumption, the canonicaliser changes and so does every digest. **Fail-closed behaviour if unverified:** the property tests in section 12 still hold (order-independence, null presence, one-character sensitivity), so a mismatch would not silently corrupt the chain — it would produce a chain whose hashes are internally consistent under a rule that is not RFC 8785, which is a conformance defect rather than an integrity defect. That distinction is why this is an RV and not a blocker.

**RV-2 — PostgREST surfaces the violated constraint name.** Section 5.2 requires distinguishing `se_chain_unique` from `se_birth_once` and `se_tombstone_once`. I did not verify, in this session, that the Supabase/PostgREST error object exposes a field that reliably names the constraint. **Verifier:** the implementer inspects a real `23505` response shape, or falls back to a pre-check read (read the birth by `binding_id` before the insert) which is racy but harmless because the constraint remains the arbiter. **Fail-closed if unverified:** the branch must treat an indistinguishable `23505` as contention and retry, and after the budget return 409 — which never corrupts and never duplicates, but could report contention for a duplicate birth.

**RV-3 — `bigserial` and index behaviour on the target Postgres.** `011` already relies on `bigserial` (`011:77`) and on partial unique indexes (`010:359-361`), so the pattern is proven in this schema. I did not verify the server version in this session, and nothing here needs a version-specific feature — the zero-sentinel genesis exists precisely to avoid `NULLS NOT DISTINCT`.

**RV-4 — the eight-function and dependency counts at the moment of G3.** Verified as 8 and 21 today (section 2). If either moves before implementation, the "no new dependency, no new function" criterion is still met by this design, but the counts test at `register-identity-bot-actions.test.ts:797-829` would need to move with them.

**RV-5 — no script named `typecheck`.** Verified from `package.json` `scripts` in this session: `build`, `lint`, `test`, `test:coverage`, `check:invariants`, `check:deps` exist; `typecheck` does not. The work order's criterion 12 names `npm run typecheck`; QA must substitute and say so.

---

## 16. What did not happen

No code was written and no file under `src/`, `netlify/`, `tests/` or `database/migrations/` was created or modified. The only writes in this session are the checkpoint and this document, both inside the planning folder. No migration was applied, no database or relay was contacted, no `.env` was opened, no credential was read, no branch was created or switched, no commit was made, and no subagent was dispatched.

The provenance of every claim about existing behaviour is a file and line citation in section 2 or in place. Where I could not verify something, it is in section 15 rather than written as fact.

---

## 17. Required output format

**Objective.** Produce the G1 design for the Bot-Mother lineage and expiry change-group: migration `015`, the canonicalisation and hash rules, the concurrency rule, the bunker extension, the birth and tombstone write paths, answers to the open questions, a diff plan and a test plan — with no code and no live contact.

**Inputs used.** The canonical work order at `planning/2026/10-october/22-plan-bot-mother-lineage-expiry-build/00-work-order.md`; the three predecessor analysis files at `planning/2026/10-october/21-plan-bot-mother-lineage-expiry-bridge/`; migrations `007`, `010`, `011`, `014` and the directory listing `001`–`014`; `src/lib/nip46/bunker.ts`; `src/lib/nip46/presence.ts`; `src/lib/nip-skl/skill-registration.ts` and `manifest.ts`; `src/lib/bots/binding-payload.ts`; `netlify/functions/register-identity.ts`; `tests/lib/nip46-bunker.test.ts`; `tests/functions/register-identity-bot-actions.test.ts`; `src/lib/vault/types.ts`; `src/lib/claim/claim-path.ts`; `src/components/bots/BotBindingPanel.tsx`; `package.json`; `scripts/check-invariants.mjs`. Company OS authority files were read first as required.

**What I found, drafted or changed.** Found: expiry is enforced and unrecorded (`02:97-104`); `authorizeRequest` has no production caller and no database client; the birth path is three untransacted PostgREST writes; the four bot tables are service-role-only and revoked from client roles, which is what forces the snapshot design; the highest migration is `014`; `008`–`011` still carry their banners; production dependencies are 21 against a cap of 22, and there is no `typecheck` script. Drafted: the full design in sections 3 to 7, eight answered questions in section 8, one founder decision surface in section 10, an eleven-file diff plan in section 11, twelve criterion-mapped tests in section 12, and fourteen deferrals in section 13. Changed: nothing outside this planning folder.

**Assumptions and conflicts.** Recorded in section 9 and not silently reconciled: the work order says eight open questions and lists six; the work order's dependency figure is one higher than the manifest; "the bunker should read `delegated_authority`" is not literally achievable from the browser under the table's own RLS and is implemented through a snapshot instead; `014` lacks a banner while its dependency `011` has one; and one existing test's offspring-without-expiry expectation is deliberately invalidated by C-1.

**Claims requiring verification.** Five, in section 15: the RFC 8785 equivalence (RV-1); whether PostgREST names the violated constraint (RV-2); the target Postgres version insofar as it matters, which it does not for the zero-sentinel design (RV-3); the live dependency and function counts at implementation time (RV-4); and the absence of a `typecheck` script, which QA must substitute for (RV-5).

**Risks, blockers and dependencies.** `015` is blocked on `010`'s banner, which this design does not lift. C-2's live effect is blocked on decision 1. Canonicalisation drift is the principal design risk and is mitigated by one canonicaliser plus property tests. The database-level facts cannot be proven by unit tests and must not be reported as proven at G5. The operational residue is the "birth recorded, binding not yet activated" state, which needs a human and is listed as a deferral rather than hidden.

**Recommended next action.** Route this document to G2, the Security design review, with the analysis files and the work order; ask the reviewer to test section 4 (canonicalisation), section 5 (concurrency), section 6.2 (the three meanings of the `authority` parameter) and section 10 decision 1 (C-2a) hardest, since those four carry the design's real risk. Do not begin G3 until G2 returns and decision 1 is answered.

**Founder approval required: Yes.** Not for this design — the design gate is G2 and runs without the founder. Founder approval is required for the C-2a scope addition (section 10, decision 1), for the offspring lifetime default (decision 2), and at every later gate that touches the bannered migrations or any live database.

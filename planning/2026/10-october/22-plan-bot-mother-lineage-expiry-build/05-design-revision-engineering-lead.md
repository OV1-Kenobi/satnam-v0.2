---
type: plan
date: 2026-10-21
project: satnam-v0.2
status: awaiting-security-recheck
gate: G1b — Design revision after the founder's G2 decision surface
role: engineering-lead
plan_id: 22-plan-bot-mother-lineage-expiry-build
supersedes: 01-design-engineering-lead.md (in part — see §1.3)
governed_by: 04-founder-decisions-and-architecture-amendment.md
tags: [bot-mother, spawn-log, lineage, expiry, delegated-authority, credential-envelope, device-custody, bunker, canonicalisation, migration-015, satnam-v0.2]
---

# Design Revision — Bot-Mother lineage and expiry, after the architecture change (G1b)

**Work order:** `00-work-order.md`
**Founder decisions and architecture amendment:** `04-founder-decisions-and-architecture-amendment.md` — **governs over the work order where they disagree.**
**G2 verdict:** `02-security-design-verdict.md` (nineteen findings; C1–C12 to close here; Q1–Q5 carried to G4/G5).
**Prior design:** `01-design-engineering-lead.md` (revised in place; the parts that survived review are carried forward and marked as carried).
**Evidence verdict:** `../21-plan-bot-mother-lineage-expiry-bridge/02-evidence-verdict-lineage-and-clock.md`.

**This document is design only.** No code was written, no file under `src/`, `netlify/`, `tests/` or `database/migrations/` was created or modified, no migration was created or applied, no database, relay or `.env` file was contacted, no credential was read, no branch or commit exists, and no subagent was dispatched. The SQL below is DDL *intent* precise enough for G3 to implement without inventing decisions; it is not an artifact under `database/migrations/`. Commit SHAs created by this task: **none**.

**Checkpoint:** `checkpoint-engineering-lead-g1b-2026-10-21.md` in this folder, created before the first command.

---

## 1. What changed, and the three sentences that now govern the design

### 1.1 The founder's decision

The bunker question was not answered with A, B or C. The founder gave a fourth architecture: **the device that holds the user's nsecs also holds the `delegated_authority`** (`04:24-26`). Users keep custody of their keys *and* of their authorising credential. Multiple sub-accounts, each with its own sub-key and its own varying authorisation. The PoC direction is several key/sub-keys on one NFC smart card; credentials as self-authenticating as possible, referencing NIP-03 events carrying OTS proofs; peer-to-peer in-person ceremonies producing timestamped attestations that build Circles of Trust (`04:26`).

Four consequences are stated in the amendment and are load-bearing here: the client bunker can read its own vault, so it needs no database client (`04:34-36`); the `bot_authority_snapshot` action is **dropped entirely**, which removes G2's most serious finding rather than mitigating it (`04:38`); offline operation becomes possible, which the ceremonies require (`04:40`); and **`expires_at` becomes load-bearing rather than bookkeeping** (`04:42`).

### 1.2 The three sentences

**First.** There are **two authority planes** and they must not be conflated. The cryptographic plane is the sub-key's NIP-26 delegation conditions — kinds and time, no notion of value. The value plane is the mandate and the payment broker in `satnamd`. NIP-26 cannot express a spending cap, so a credential that satisfies the cryptographic plane can still be refused by the value plane, and a credential is **never** a payment authorisation (`04:56-60`).

**Second.** There are now **two expiries**, and neither substitutes for the other. C-1 gives an *identity* a death date (`nostr_identity_bindings.expires_at`). C-5 gives its *credential* a heartbeat (`not_after`, a short validity window). An adult binding is legitimately permanent — `expires_at IS NULL` — but a permanent identity must **not** get a permanent credential, or the freshness rule would be defeated for every adult in the system. This is the single most important interaction in the revision and it is not stated in the amendment; it is derived in §4.6.

**Third.** The acceptance criteria must now say **"on a device that honours its own credential store"**, not "on an honest client" (`04:104`). G2's C1 still applies; only its subject changes. §5.4 states the assumption in full and §5.5 re-maps every criterion to what is and is not proven.

### 1.3 What of the prior design survives, and what does not

**Carried forward essentially unchanged:** the `015` migration's `expires_at`, constraints and index (§3.1 here, with one change); the `spawn_events` table and its named-constraint style; the append-only trigger copied from `014`; the fixed-64-byte `prev_hash` prefix argument; the zero-sentinel genesis; the read-head/append/let-the-constraint-arbitrate protocol; the suspended-draft-then-birth-then-activate ordering; the lazy sweep's cost and its starvation analysis (with its trigger point moved, §7.2); the `manifest_hash` idiom reuse; the refusal to add a dependency or a Netlify function; the treatment of `S8`/`S9`/`S10` and the banners.

**Replaced:** §6 in its entirety (the snapshot parameter, the `bot_authority_snapshot` action and its 60-second cache are gone); §4's canonicaliser location (moved to a shared leaf module, §4.2 here, because there are now three digest domains); the "no domain-separation prefix" decision (reversed, §4.2.3, for a reason that did not exist when the prior design was written); §3.2's `created_at timestamptz` (now `text` with a strict regex, §3.2.1, closing G2 C3); the tombstone sweep's placement (now after *all* refusals, not immediately after the authority check, §7.2, because of C5); `spawn_events.group_id`'s `ON DELETE CASCADE` (now `RESTRICT`, §3.2.2, closing C8/C9).

**Deleted:** the `authority` parameter on `authorizeRequest`; the three-state `undefined | null | object` construct; C-2a; the 60-second snapshot TTL and its "revocation window" language; the claim that C-2 satisfies the sign-side acceptance criteria at system level.

---

## 2. Evidence base, and the corrections this pass makes

I read, in full, in this session: `src/lib/vault/types.ts` (691 lines), `src/lib/vault/vault.ts` (1303), `src/lib/nip46/bunker.ts` (306), `src/lib/nip46/presence.ts` (527), `src/lib/nip26/types.ts` (240), `src/lib/nip26/verify.ts` (305), `src/lib/nip26/construct.ts` (341), `src/lib/nfc/proof-of-life.ts` (824), `src/lib/bots/binding-payload.ts` (333), `src/lib/ots/nip03.ts` (92), `src/lib/circle-of-trust/types.ts` (182), `tests/lib/nip46-bunker.test.ts` (337). In regions: `010_bot_identity_and_delegation.sql` (1–300, 301–488), `netlify/functions/register-identity.ts` (305–414, 415–504, 740–1029), `src/lib/nip98/verify.ts` (160–239, 239–298), `src/lib/nip-skl/manifest.ts` (112–141). Plus targeted searches stated where used.

The prior design's factual corrections held, and this pass adds eleven. Each is cited, and each changes something below.

**2.1 The pairing-state interface is longer than G2 cited.** G2 records `Nip46PairingState` at `types.ts:92-113`. The interface runs to **`types.ts:141`**: the WP-2 additive fields `pairingSecret`, `declaredMethods` and `signEventKinds` are at `types.ts:114-140`. The *finding* is unchanged — there is still no `binding_id`, no `group_id` and no subject identity — but the range matters below (§2.2).

**2.2 `getNip46Pairing` silently drops the three WP-2 additive fields.** `storeNip46Pairing` writes the whole object (`vault.ts:851-859`, spreading `...pairing`), but `getNip46Pairing` returns a hand-built literal of eight fields (`vault.ts:876-884`) and omits `pairingSecret`, `declaredMethods` and `signEventKinds`. Any pairing loaded through the vault getter therefore arrives with those three `undefined`, and `bunker.ts:182` / `bunker.ts:191` both short-circuit on `undefined` — the method allowlist and the per-kind allowlist are **skipped, not failed**. I did not trace every caller of `getNip46Pairing` (that is outside this gate's scope), so I state this as an observed defect in the module, not as a live bypass claim. Two consequences the revision must honour: **(a)** the credential must not be stored as a field of `Nip46PairingState`, because the getter would lose it (this decides §4.8); **(b)** a test that constructs a pairing literal (as `tests/lib/nip46-bunker.test.ts:117-128` does) cannot detect this class of defect, so the credential round-trip test must go through a real `Vault`, not a literal.

**2.3 `delegation_token` is `NULL` on the only write path in the repository.** `register-identity.ts:987-1001` inserts into `delegated_authority` with `delegation_token: null` at `:993`, and the branch refuses any client-supplied token at `:923-934`. `binding-payload.ts:245-260` does the same client-side (`delegation_token: null` at `:257`), with the reason recorded at `binding-payload.ts:17-21`: an unvalidated token in a column a future signer may read as delegation proof would be a stored, unverified authority claim. **Therefore no NIP-26 token exists in the database for any delegation created by this repository, and the credential's cryptographic arm is empty by construction** — not merely unverified. This is the single most consequential discovery of this pass: it changes C-5 from "carry the delegation" to "carry the delegation *when one exists*, and declare the assurance honestly when none does" (§4.3).

**2.4 No code writes `status = 'revoked'` or `'expired'` on a binding or a delegation.** A repository-wide search over `src/` and `netlify/` returns only `src/lib/sig4sats/bond-manager.ts:609,612`, a different domain. The evidence verdict already noted that nothing writes `'expired'` (`02-evidence…:99`); the same is true of `'revoked'`. **The revocation act does not exist yet.** The design can bound revocation latency, but the latency cannot be exercised end-to-end, and acceptance criterion 8 ("a tombstone is written when a binding is … revoked") can only be tested against fixture state (§10, §11).

**2.5 The two NIP-26 condition parsers disagree on unknown conditions, in opposite directions.** `nip26/verify.ts:100-101` **silently skips** unknown conditions ("forward compat"). `nip98/verify.ts:246-249` treats them as **unsatisfied (strict mode)**. The same conditions string can therefore verify under the library and fail on the authentication path. This decides two things in §4.4: the credential verifier must be **strict** (matching the auth path, because an authority carrier must fail closed), and a value limit must **never** be smuggled into a conditions string — in the library path it would be invisible, in the auth path it would break authentication.

**2.6 The existing chain verifier does not check attenuation.** `verifyDelegationChain` (`nip26/verify.ts:214-247`) verifies each link's signature and contiguity (`:236-243`) and never compares a child's scope to its parent's. A delegation chain can therefore **widen** kinds and time. Attenuation is not a property the existing verifier provides; it must be a rule of the credential verifier (§4.4).

**2.7 The vault's storage mechanism is generic, but its backup is a hardcoded directory list.** `Vault.path(dir, filename)` (`vault.ts:512-514`) interpolates any `dir`; `writeEncrypted`/`readDecrypted` (`vault.ts:535-550`) are generic. But `initialize` creates a fixed set (`vault.ts:636`) and `exportEncryptedBackup` iterates a fixed set (`vault.ts:1047`), and neither includes `ots`. Meanwhile `storeOtsReceipt` writes to `'ots'` (`vault.ts:1005`). **OTS receipts are therefore already excluded from `exportEncryptedBackup`, although `types.ts:597-599` says the backup covers "the entire vault contents".** This is a pre-existing defect I am not fixing here, and it is the reason §4.8 puts the credential inside `identities/` rather than in a new directory.

**2.8 `Vault.path` does not validate its arguments.** `storeNsec(npub, …)` builds a path from a caller-supplied string (`vault.ts:729-733`), as does `storeNwcUri` (`vault.ts:798-806`). `storeOtsReceipt` is the exception that validates first (`vault.ts:998-1000`). The new credential method follows the OTS precedent, not the identity precedent (§4.8.3).

**2.9 `proof-of-life.ts` confirms the amendment's §3.3, and is weaker than "missing anti-replay".** There is **no challenge or nonce field anywhere** in `PolCeremony` (`proof-of-life.ts:93-153`). The only counter-like value is `cmacCounter` (`:82`, `:492`), which is card-originated and proves nothing about two ceremonies being distinct. `ceremony.timestamp` is set locally from `Date.now()` (`:200`, `:287`) and becomes both `created_at` and the content timestamp (`:514`, `:488`), so it is self-asserted. Three further defects bear directly on the deferred work: `welcomeMessageHash` is **fabricated** when absent (`:482-483`); `bilateral: true` is a **literal** in both the content and the tag (`:489`, `:502`); and `_lookupPubkeyForCard` calls `getNfcKey(cardUid, 'pubkey' as any)` (`:795`), a slot that `VaultOps` does not admit (`types.ts:443`, `types.ts:453` admit only `'k1' | 'k2'`), so `peerPubkey` is `''` for any card not registered under an unofficial filename. The current shape is therefore not yet a trustworthy attestation primitive at all, which is why §6.3 designs the challenge rather than patching a field.

**2.10 The Proof of Life carrier is kind:30078, not NIP-03.** `POL_EVENT_KIND = 30078` (`proof-of-life.ts:156`), documented with an `ots` tag that the tag list never emits (`:32` vs `:498-509`). The repository's actual NIP-03 implementation is `src/lib/ots/nip03.ts` — **kind:1040**, `e`/`p`/`alt` tags, base64 proof in content (`nip03.ts:8-15`, `:48-67`). The founder's direction ("NIP-03 events carrying OTS proofs") is a *different event kind* from the one PoL uses today. The deferral must say so, and the credential's anchor seam must reference kind:1040, not 30078 (§8).

**2.11 `isWssRelay` is case-insensitive while the schema check is not.** `binding-payload.ts:103` uses `/^wss:\/\/[^\s]+$/i`; `010:178` is `text_array_all_match(relay_hints, '^wss://')`, which is case-sensitive. `WSS://relay…` passes the client and is refused by the database at insert time — a 500 where a 400 belongs. The canonicalisation grammar in §4.2.4 must be the strict lowercase form, matching the schema, not the permissive client regex.

**2.12 Re-verified, unchanged:** `authorizeRequest` has **no production call site** — nine calls, all in `tests/lib/nip46-bunker.test.ts:195-267` (`src/lib/nip46/bunker.ts:148` is the definition). There is no script named `typecheck`; `lint` is `tsc --noEmit` (`package.json`). Production dependencies are 21 and devDependencies 22, against an `S8` cap of 22 (`scripts/check-invariants.mjs:236-250`). Eight function files exist against an `S9` cap of 8 (`:253-262`). The highest migration on disk is `014`, so `015` is free. `008`–`011` still carry their banners; nothing here proposes lifting one.

---

## 3. Migration `015` — revised

**File:** `database/migrations/015_spawn_log_and_binding_expiry.sql`, created at G3. Nothing is created now.

**Dependency, stated plainly.** `015` alters `nostr_identity_bindings` and references `delegated_authority` and `groups`, all created only by `010`, which is bannered (`010:2`). `015` is **not applicable in any environment** until `010` is lifted and applied. The design does not unblock `010`, does not weaken its banner, and does not propose lifting it. `015` carries the same draft header.

**The full dependency set for the DevOps review** (G2 Q5): `008`→`013`, `011`→`014`, `010`→`015`. Numeric order is **not** a valid apply order while the banners stand: `013` (`013:17-21`, `:50-57`) fails without `008`, and `014` states its own dependency on `011` at `014:7`. This goes in the `015` header comment, not only in this document.

### 3.1 `expires_at` on the binding (C-1) — carried, with two changes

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
  'Lifetime of this bound identity, and — after the device-custody change — the
   revocation bound a credential must not outlive. NULL means permanent and is
   required to be copied into the credential as null (the credential still gets a
   short not_after: a permanent identity does NOT get a permanent credential).
   Required for role = offspring (nib_offspring_expiry_required); optional for
   adult, guardian and steward. Enforced at the decision point and recorded in
   spawn_events as a tombstone; never written by a scheduler.';
```

**Change 1 — the comment.** The column's meaning changed from "lifetime" to "the revocation bound the credential must not outlive". The comment says so, because the next reader will otherwise treat it as bookkeeping.

**Change 2 — no other change.** Offspring expiry stays mandatory, for the four reasons already argued and accepted at G2 (`01:106-114`, `02:279`): the role vocabulary defines an offspring as dependent (`010:78-83`, `:449-450`); the birth is the only moment the lifetime is knowable; `010` already enforces role-shaped rules in DDL (`:247-249`, `:346-348`, `:176-178`); and giving adults an implicit death date would retire the Bot-Mother and every adult on a schedule nobody set.

**The ten-year ceiling is reused, not re-invented.** `validateDelegationExpiry` refuses beyond ten years (`register-identity.ts:321-324`) and `validateExpiry` mirrors it (`binding-payload.ts:42`, `:120-122`). No offspring can be given a century by accident.

### 3.2 `spawn_events` — revised

```sql
CREATE TABLE IF NOT EXISTS spawn_events (
  seq             bigserial PRIMARY KEY,
  group_id        uuid NOT NULL REFERENCES groups(id) ON DELETE RESTRICT,
  event_type      text NOT NULL CHECK (event_type IN ('birth','tombstone')),
  binding_id      uuid REFERENCES nostr_identity_bindings(id) ON DELETE SET NULL,
  subject_pubkey  text NOT NULL,
  parent_pubkey   text,
  delegation_id   uuid REFERENCES delegated_authority(id) ON DELETE SET NULL,
  role            text CHECK (role IN ('adult','offspring')),
  spec            jsonb,
  spec_hash       text,
  terminal_status text,
  created_at      text NOT NULL,
  prev_hash       text NOT NULL,
  row_hash        text NOT NULL
);
```

**3.2.1 `created_at` is `text`, not `timestamptz` — this closes G2 C3.** G2 demonstrated that the value returned by the API is not byte-identical to the writer's `toISOString()`, so a verifier rebuilding the payload from columns computes a different digest and **every row fails its own check** (`02:77-83`). Of the two mechanisms G2 accepted, this design takes the first: store the hashed bytes as the stored bytes.

```sql
ALTER TABLE spawn_events ADD CONSTRAINT se_created_at_shape
  CHECK (created_at ~ '^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$');
```

**The cost, stated rather than discovered.** The column loses server-side time arithmetic. That is acceptable *because*: ordering is `seq`, not time (`01:145`); `created_at` is evidence of when the writer believed the event happened, not a clock the database owns; and every server-side time comparison in this design is on a `timestamptz` that stayed a `timestamptz` — `nostr_identity_bindings.expires_at` (§3.1) and `delegated_authority.expires_at` (`010:221`). The departure from the `010:164` house convention is deliberate and is the same species of departure `011:30-35` already justifies for append-ordered logs.

**3.2.2 `group_id` is `ON DELETE RESTRICT`, not `CASCADE` — this closes the first half of G2 C8/C9.** With `CASCADE`, deleting a group cascades into `spawn_events`, the append-only row trigger raises, and the group deletion fails with an error raised from a trigger on another table (`02:127-131`). `RESTRICT` refuses **before** cascading, so the error names the constraint the operator actually hit, and the posture is explicit: **a group that has lineage cannot be deleted.** Nothing in the repository deletes groups with bindings today; the posture is declared, not newly imposed behaviour.

**3.2.3 `binding_id` and `delegation_id` keep their FKs and `SET NULL`, and deletion of a referenced row is declared refused — the second half of C8.** G2 showed the two horns: either the `SET NULL` fires an `UPDATE` that the append-only trigger refuses (deletion blocked), or the trigger is narrowed to permit it and the row's committed payload no longer reproduces its own `row_hash` (row silently unverifiable). This design takes the **first horn deliberately**: keep the FKs, keep `SET NULL` as declared intent, and declare that a `DELETE` of a binding or delegation that has a spawn event **raises `restrict_violation` from `se_append_only` and is refused**. Evidence survives because deletion is impossible, not because a witness column was nulled. No spawn row is ever mutated, so no row can become unverifiable.

Two residual facts, stated so G4 does not have to discover them:

The refusal is enforced by the trigger, so the failure surfaces as `restrict_violation` from `spawn_events_append_only`, not as a foreign-key error. The handler that would delete a binding does not exist (no `.delete()` on either bot table anywhere in `src/` or `netlify/`), so there is no call site to map the error today. The DDL assertion for the apply step pins it.

Because `binding_id` is never nulled in practice, `se_birth_once` and `se_tombstone_once` are effective. Were a `SET NULL` ever to pass, both partial unique indexes would admit multiple `NULL` rows (Postgres treats `NULL`s as distinct), and the "exactly once" guarantee would silently weaken. That dependency is written on the index comments, not left implicit.

**3.2.4 Named constraints.** All `se_`-prefixed, following `010:170-184`. Removed from the prior design: `se_spec_hash_not_key_material`, which can never fire because `se_spec_hash_shape` already forces 64 hex (`02:197-203`, G2 Q4). Added: `se_birth_parent_required`, closing G2 Q3.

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

ALTER TABLE spawn_events ADD CONSTRAINT se_birth_shape
  CHECK (event_type <> 'birth'
         OR (spec IS NOT NULL AND spec_hash IS NOT NULL
             AND role IS NOT NULL AND terminal_status IS NULL));

ALTER TABLE spawn_events ADD CONSTRAINT se_birth_parent_required
  CHECK (event_type <> 'birth' OR role <> 'offspring' OR parent_pubkey IS NOT NULL);

ALTER TABLE spawn_events ADD CONSTRAINT se_tombstone_shape
  CHECK (event_type <> 'tombstone'
         OR (spec IS NULL AND spec_hash IS NULL
             AND role IS NULL AND terminal_status IS NOT NULL));

ALTER TABLE spawn_events ADD CONSTRAINT se_terminal_status_vocab
  CHECK (terminal_status IS NULL
         OR terminal_status IN ('expired','revoked','suspended'));
```

**3.2.5 Indexes — carried unchanged.**

```sql
CREATE UNIQUE INDEX IF NOT EXISTS se_chain_unique
  ON spawn_events (group_id, prev_hash);

CREATE UNIQUE INDEX IF NOT EXISTS se_birth_once
  ON spawn_events (binding_id) WHERE event_type = 'birth';

CREATE UNIQUE INDEX IF NOT EXISTS se_tombstone_once
  ON spawn_events (binding_id, terminal_status) WHERE event_type = 'tombstone';

CREATE INDEX IF NOT EXISTS idx_se_group_seq   ON spawn_events (group_id, seq);
CREATE INDEX IF NOT EXISTS idx_se_binding_seq ON spawn_events (binding_id, seq);
CREATE INDEX IF NOT EXISTS idx_se_subject     ON spawn_events (subject_pubkey);
```

### 3.3 Append-only enforcement, RLS and comments — carried

The trigger pair is copied from `014:43-75` including `SET search_path = public` (`014:46`). RLS and `REVOKE` copy `010:385-426` exactly. Table and column comments copy the `010:428-486` style, with one addition: the `created_at` comment states that the column is the hashed bytes and must never be cast, reformatted or generated by the database, and the `row_hash` comment states the domain tag (§4.2.3).

**`spawn_events` is service-role-only, and that has a consequence for the founder's proof model.** A browser cannot read it (`010:423-426` pattern), so a leaf cannot prove its own descent by querying. The founder's Decision 3 answers this for the change-group: the proof surface is **export at birth** — the birth response returns the event identifier, the row hash, the parent's hash and the epoch reference (`04:19-21`). §7.1 makes the response carry those four values plus the credential.

---

## 4. C-5 — the credential envelope

This is new scope. It is designed here; §9 says which parts G3 builds.

### 4.1 What the device holds

One record per sub-identity, in the OPFS vault, alongside that sub-identity's nsec. The record is a **carrier of evidence plus a commitment to server state**, not a bearer token: it does not move value and it does not authorise a payment. Its job is to let the decision point answer five questions offline — *who is this, are they allowed to sign this kind, until when, is this copy still current, and what does the server's row say* — and to let a peer answer a sixth later — *did an authority actually issue this*.

The canonical member set is **closed, flat, 25 members**. Flat because the C-4 canonicalisation rule is easier to state and to re-implement for a flat object than for a nested one; nested objects would need a second ordering rule and a second set of edge cases.

| Member | Type | Null? | Source | Why it is in the credential |
|---|---|---|---|---|
| `birth_row_hash` | 64-hex | yes | `spawn_events.row_hash` of the birth | Lets a later anchor cover the birth record transitively; null for a binding with no birth event (a pre-015 draft) |
| `binding_birth_depth` | int | no | server-computed (`register-identity.ts:811-840`) | Depth is part of what the child *is* |
| `binding_expires_at` | ISO or null | yes | `nostr_identity_bindings.expires_at` | The death date the device must enforce exactly (§4.6) |
| `binding_ref` | uuid | no | `nostr_identity_bindings.id` | Names the row this credential is about — the identity problem G2 said the pairing state could not solve |
| `binding_status` | `active`\|`suspended`\|`revoked` | no | `nostr_identity_bindings.status` | The status the issuer saw; windowed (§4.6) |
| `cred_version` | int | no | `1` | Digest-domain dispatch; an unknown version is refused, never guessed (§4.2.3) |
| `deleg_allowed_kinds` | int[] | yes | `delegated_authority.allowed_kinds` | The value-plane row's kind list, needed for the cross-plane consistency check (§4.4.3) |
| `deleg_expires_at` | ISO or null | yes | `delegated_authority.expires_at` | Exact, self-checking (§4.6) |
| `deleg_ref` | uuid | yes | `delegated_authority.id` | Which delegation — the selection problem, answered by construction (§4.9, D-2) |
| `deleg_status` | `active`\|`revoked`\|`expired` | yes | `delegated_authority.status` | Windowed (§4.6) |
| `group_id` | uuid | no | `nostr_identity_bindings.group_id` | The tenant key (`010:59-62`); the credential is group-scoped |
| `issued_at` | ISO | no | server clock at mint | Start of the validity window; server time, not device time |
| `issuer_signature` | 128-hex | yes | delegator's Schnorr signature over the envelope bytes | What binds the crypto arm to *this* binding (§4.3) |
| `nip26_conditions` | string | yes | the conditions half of `delegated_authority.delegation_token` (deliberately `NULL` today — §2.3) | The cryptographic plane, verbatim |
| `nip26_delegator_pubkey` | 64-hex | yes | delegation tag | The key that signed both arms |
| `nip26_signature` | 128-hex | yes | delegation tag | Portable to any NIP-26 verifier |
| `not_after` | ISO | no | `min(issued_at + W, issued_at + 10y)` | The heartbeat; **absence is a refusal, not a pass** (§4.6.2) |
| `role` | `adult`\|`offspring` | no | `nostr_identity_bindings.role` | Role is authority-relevant in the schema's own vocabulary |
| `seam_anchor` | 64-hex or null | yes | reserved: NIP-03 kind:1040 event id | Deferred attachment point (§8) |
| `seam_card_ref` | hex or null | yes | reserved: card reference | Deferred attachment point (§8) |
| `seam_ceremony` | 64-hex or null | yes | reserved: challenge commitment | Deferred attachment point (§8) |
| `seam_circle` | hex or null | yes | reserved: Circles edge reference | Deferred attachment point (§8) |
| `spec_hash` | 64-hex | no | `spawn_events.spec_hash` | What the child was authorised to be (C-4) |
| `subject_pubkey` | 64-hex | no | `nostr_identity_bindings.pubkey` | The sub-key this credential authorises; also the NIP-26 delegatee, by construction (§4.4.2) |
| `value_mandate_ref` | string or null | yes | reserved: `satnamd` mandate id | The value plane, **by reference only**; null in this change-group |

**Three members deliberately absent.** `custody_mode` — it names a signing route and is not authority (`010:440-441`). `parent_binding_id` — lineage is the spawn log's job, and duplicating a nullable FK into a long-lived device record invites drift. A boolean `assurance` — **assurance is derived by the verifier from what it can prove, never declared by the document** (§4.3.3), because a self-declared assurance level is a claim, and the whole point of the ladder is that claims are not enough.

### 4.2 Canonical bytes

**4.2.1 The rule is the C-4 rule, unchanged in substance.** RFC 8785 JCS **after a declared pre-normalisation (array ordering)** — the naming G2 required (C12). Keys sorted ascending by UTF-16 code unit; values restricted to `null`, booleans, integers in the safe range, and strings from a per-member grammar; **no floats**; `null` always emitted, never omitted; no whitespace; no trailing newline. Arrays declared order-insensitive are sorted (`deleg_allowed_kinds` ascending numerically) and duplicates preserved. The pre-normalisation is part of the published contract and is pinned by a sorted-from-unsorted vector (§10).

**4.2.2 One canonicaliser, in a leaf module.** The prior design put the canonicaliser inside `spawn-log.ts`. There are now **three digest domains** — spawn row, spawn spec, authority credential — and the credential module must not import from a lineage module (wrong dependency direction) nor duplicate the rule (the exact drift §4 exists to prevent). The rule therefore lives in a new leaf `src/lib/canonical/json.ts`, imported by both, and the QA grep assertion "the normalisation appears exactly once" now has one file to check.

**4.2.3 Domain separation is added, reversing the prior decision.** The prior design argued no prefix was needed because `spec_hash` and `row_hash` cover disjoint key sets (`01:371`). That argument was sound for two domains and stops being sound at three, because the credential shares field *names* with the row payload (`group_id`, `subject_pubkey`, `role`, `expires_at`). A collision needs a chosen-prefix attack and is not a practical concern, but **type confusion at the API boundary is**: two 64-hex strings that both "look like a digest of that data" can be passed to the wrong checker. The fix is cheap and removes the class:

```
domain_tag = ascii("satnam:<domain>:<n>") || 0x00

digest = sha256( domain_tag || utf8( canonical_json ) )
```

with three domains: `satnam:spawn-row:1`, `satnam:spawn-spec:1`, `satnam:authority-credential:1`. The `0x00` terminator makes the tag unambiguous even if a future domain name is a prefix of another. Nothing has been materialised yet, so the change costs no migration and invalidates no row.

**4.2.4 The string grammars are per member (closing C6).** G2's SEC-G2-BM-06 showed that a single character class cannot admit `wss://` URLs while excluding control characters, and the prior design's class `[A-Za-z0-9._:~-]` excluded `/`, so every relay hint would have thrown. The grammars:

| Member class | Grammar | Note |
|---|---|---|
| pubkeys | `^[0-9a-f]{64}$` | lowercase only; matches `010:172`, `:227-232` |
| signatures | `^[0-9a-f]{128}$` | 64-byte Schnorr, lowercase hex |
| UUIDs | `^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$` | lowercase; `binding-payload.ts:79` is `i`-flagged and must not be reused here |
| timestamps | `^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$` | identical to `se_created_at_shape` (§3.2.1) |
| roles, statuses, enums | closed `IN` sets | never free text |
| relay URLs (`spec.relay_hints` only) | `^wss://[^\s]{1,2048}$` | **case-sensitive**, matching `010:178`, not the `i`-flagged `binding-payload.ts:103` |
| mandate refs (`value_mandate_ref`) | `^[A-Za-z0-9._:-]{1,128}$` | a reference, never a value |

**4.2.5 Version dispatch is explicit.** `cred_version`, `row_version` and `spec_version` select the key set; an **unknown version is a refusal**, not a best-effort parse. G2's point that `row_version` was decoration (`02:223`) is closed by this sentence and by the corresponding branch in the verifier. Two writer versions in service at once now produce rows that each verify under their own key set.

### 4.3 Who signs it, and what the signature proves

**4.3.1 Two signatures, two audiences.** At full strength the envelope carries two proofs by the **same key — the delegator**:

The **NIP-26 token** (`nip26_*`, four members) is signed by the delegator over `nostr:delegation:<subject_pubkey>:<conditions>` (`nip26/verify.ts:148-158`). It proves: *the delegator authorised the subject to sign these kinds no later than this time.* Its audience is **anyone** — a peer, a third-party verifier, a future system that has never heard of Satnam — because the token is standard-shaped and `nip26/verify.ts:140-181` is a dependency-free checker.

The **envelope signature** (`issuer_signature`) is signed by the same delegator over `domain_tag || canonical_credential` **with `issuer_signature` set to `null` in the bytes being signed**. It proves: *the delegator authorised this envelope's content* — which the NIP-26 token cannot, because NIP-26 has no group, no role, no binding identity and no notion of the binding's own `expires_at`. This is the answer to the amendment's Part 6 question "signed by the issuing authority or by the parent sub-key or both": **by the delegator, twice, over two different byte strings, for two different verifiers.** The sub-key never signs its own authority.

**4.3.2 What the signature does *not* prove, exhaustively.** That the delegator was itself authorised to delegate — a chain is needed, and multi-hop transport is deferred (§8), so a one-hop credential proves one hop. That the subject is present now — a challenge-response is needed, and this change-group has none for the vault path (§6.3, §6.4). That the credential is the latest — the window and the epoch-free design bound that (§4.6). That any value may move — **nothing about the value plane is proven by any signature here** (§6.2).

**4.3.3 The assurance ladder is derived, and refuses over-claiming.** `verifyCredential` returns the level it can actually prove:

`self` — no NIP-26 token and no issuer signature; integrity at rest is the vault's XChaCha20-Poly1305 (`vault.ts:331-361`), and the only thing proven to a third party is that the fields parse. **This is the level every credential in this change-group reaches**, because §2.3 shows the token is `NULL` on every write path.

`delegated` — a NIP-26 token that verifies against `subject_pubkey`, **and** an issuer signature that verifies against `nip26_delegator_pubkey`, **and** the cross-plane consistency of §4.4.3. Verifiable by a peer with trust in neither Satnam nor any relay.

`anchored` — `seam_anchor` names a kind:1040 event whose structural binding verifies (`ots/nip03.ts:75-91`). Note honestly that this verifier is *structural only* (`nip03.ts:70-74`: full Bitcoin verification is "performed by the second-client path"), so `anchored` means "an anchor event exists and is well-formed", not "a block confirms it".

**The refusal rule.** A credential whose content *implies* a level it cannot support is `authority-credential-malformed`: `issuer_signature` present without a verifying `nip26_signature`, or `seam_anchor` present without the anchor being structurally well-formed. A verifier never upgrades a credential because it looks confident.

### 4.4 Attenuation — how a sub-key is attenuated from its parent, given NIP-26 has no value vocabulary

**4.4.1 What the cryptographic arm can express, precisely.** `DelegationConditions` has exactly three members: `allowedKinds`, `notAfter`, `notBefore` (`nip26/types.ts:78-96`). The builder emits exactly `kind=`, `created_at<`, `created_at>` (`nip26/construct.ts:96-116`). **There is no value-bearing condition and no place to put one.** The founder's §3.2 is therefore correct at the level of the standard, and this repository confirms it at the level of the implementation.

**4.4.2 Attenuation on the cryptographic plane is a subset rule the existing verifier does not apply.** Define, for a child token `c` and its parent `p`:

`set(c.allowedKinds) ⊆ set(p.allowedKinds)`

and, where present, `c.notAfter ≤ p.notAfter` and `c.notBefore ≥ p.notBefore`, and `c.delegator_pubkey == p.subject_pubkey` (the parent's own credential names the delegator).

`verifyDelegationChain` (`nip26/verify.ts:214-247`) checks signature and contiguity (`:236-243`) and **never compares scopes** (§2.6). A chain built with the existing library can widen. The credential verifier therefore applies the subset rule itself, in `verifyAttenuation`, and a chain that widens is `authority-credential-malformed` — a strengthening of the credential, not a change to the library (changing `verifyDelegationChain` would alter behaviour for its one production caller, `nip26/graph.ts:260`).

**The parser trap, and why a value limit must never be smuggled into the conditions string.** `nip26/verify.ts:100-101` **silently ignores** unknown conditions for forward compatibility; `nip98/verify.ts:246-249` treats them as **unsatisfied**. An `amount<5000` condition would therefore be *invisible* on one path and *fatal* on the other. The design's rule is: **no condition outside the three-member vocabulary may ever appear in `nip26_conditions`**, and the credential verifier is **strict** — an unrecognised condition is `authority-credential-malformed`, matching the authentication path (`nip98/verify.ts:246-249`) rather than the library's forward-compatible skipping. This is a deliberate departure from the NIP-26 module's own semantics, and it is the only safe direction for an authority carrier.

**4.4.3 Attenuation on the value plane is a mandate tree in `satnamd`, and the credential only names it.** A child mandate's cap, payee allowlist and daily bucket must be `≤` the parent's; that comparison is arithmetic over values and belongs where values are (the daemon). The credential carries `value_mandate_ref` — an identifier, null today — and **cannot prove a cap**. The consequence for a reader, stated in the credential's own comments: *satisfying the cryptographic plane does not permit a spend; failing it does not necessarily stop one if the daemon authorises on other evidence.*

**The two planes must agree where they overlap, and the credential is the only place both are visible.** At `delegated` the verifier additionally requires `set(deleg_allowed_kinds) ⊆ set(parsed nip26 kinds)` and `deleg_expires_at ≤ nip26.notAfter`. A disagreement is `authority-credential-malformed`. That check is the design's answer to "must not be conflated": they are not conflated — they are **intersected**, so the effective authority is the narrower of the two.

### 4.5 Offline verification — the algorithm

Given a record and the verifying device's clock:

1. Parse with a strict reader: every required member present, no member outside the closed set, every member inside its grammar (§4.2.4). Any failure → `authority-credential-malformed`.
2. Dispatch the key set on `cred_version`; an unknown value → malformed.
3. Recompute `cred_digest` over the domain-tagged canonical bytes; if the record carries a `cred_digest`, compare and refuse on mismatch.
4. If `nip26_*` is non-null: rebuild `nostr:delegation:<subject_pubkey>:<conditions>`, verify the Schnorr signature against `nip26_delegator_pubkey` (`nip26/verify.ts:148-159`), require the conditions to be strict-parseable, and apply §4.4.2/§4.4.3.
5. If `issuer_signature` is non-null: verify it against `nip26_delegator_pubkey` over the canonical bytes with `issuer_signature` nulled.
6. Check `not_after`: unparseable or empty → expired (SEC-008); absent → malformed; `not_after > issued_at + W` → malformed (a credential may not grant itself a longer window); `now > not_after` → expired.
7. Report the **assurance level actually proven** (§4.3.3) and the credential's content. Verification does not assert current server state; only a comparison against the server can.

**What this proves and what it does not.** It proves the record is internally consistent, unmodified since the digest was taken, inside its own validity window, and — at `delegated` — that an authority signed both its scope and its content. It does **not** prove the binding is still active on the server, that no revocation happened after `issued_at`, that the device's clock is right, or anything about value. Those are §4.6 and §6.

### 4.6 The validity window, the two expiries, and clock skew

**4.6.1 `W = 24 hours`, with refresh at half-life.** `not_after = min(issued_at + W, issued_at + 10y)`. A device that refreshes at `issued_at + W/2` keeps steady-state latency at ≤ 12 h; the full 24 h is only consumed by a device that has been offline since its last refresh. The ceiling matters only for a caller who sets `W` absurdly high; it reuses the ten-year horizon this codebase already treats as the outer bound (`register-identity.ts:321-324`, `binding-payload.ts:120-122`).

Why 24 h and not fifteen minutes: the credential bounds **how long a revoked sub-key can keep signing non-value events**, and any value event additionally requires the daemon's live authorisation (§6.2). Fifteen minutes would force a network round trip for every signing burst, which is the thing the founder's direction exists to remove (`04:40`). Why not a week: a week of unauthorised signing after a revocation is not a bound anyone would accept. These are **policy constants in one module with the window documented on them**, and they are the founder's to set; the mechanism is the same at any value.

**4.6.2 Absence means opposite things in the two places, deliberately.** This is the subtlest rule in the revision and it will be misread if not stated as a table:

| Field | Absent | Why |
|---|---|---|
| `pairing.expiresAt` (`Nip46PairingState`) | **Never expires** — pinned by `tests/lib/nip46-bunker.test.ts:239-244` | Existing behaviour; changing it is a regression, not a fix |
| `binding.expires_at` | **Permanent identity** — a policy about a life | C-1's stated meaning (§3.1 of this design) |
| `credential.not_after` | **Refuse** — `authority-credential-malformed` | A cache with no TTL is unbounded revocation lag. There is no safe "permanent" reading of a stale copy |

The third row is the one that decides whether the architecture works. A permanent adult gets a credential that expires tomorrow.

**4.6.3 Date-based authority is exact; status-based authority is windowed.** A credential carries dates, and a date is self-checking: `binding_expires_at` and `deleg_expires_at` are compared to the local clock **on every verification**, so an expired date is caught the instant it passes, offline, with no freshness question at all. A credential also carries `status`, and a status is *not* derivable: a revocation that happens after `issued_at` cannot be seen by a device that has not refreshed. So:

**criteria 1, 3, 4 and 6 are met exactly, offline, on the device** — they are all date or absence facts;

**criteria 2 and 5 are met as of issuance, bounded by `W`** — they are status facts.

That split is not a concession invented here; it falls out of the architecture, and it is exactly why the founder called `expires_at` the primary revocation mechanism (`04:42`).

**4.6.4 Clock skew, stated rather than assumed.** `issued_at` and `not_after` are **server** time; the verifier's clock is not. Rules: a credential whose `issued_at` is more than five minutes in the *future* of the verifier is refused (`authority-credential-malformed`) — this catches a fast issuer against a slow device before it becomes a security question. A verifier whose clock is *behind* extends the effective window by the skew, and that cannot be detected locally; for social use it is absorbed by the grace window (§4.7); for value the daemon's server clock decides (§6.2). A device clock that is wrong is **not defended against** and the acceptance mapping says so.

### 4.7 Freshness, per plane — what a verifier does when it cannot check

| | Money plane | Social-attestation plane |
|---|---|---|
| Where enforced | `satnamd` before a payment is released (`payWithPolicy`), **deferred** (`04:102`) | The device and the peer, in the credential verifier |
| Does the credential authorise it? | **No. Never.** It names a mandate; it cannot prove a cap (§4.4.3) | Yes, up to its assurance level |
| Cannot check freshness | **Fail closed: refuse.** No grace, no record-and-proceed | **Accept inside a stated grace `G` and record the staleness** |
| Grace | none | `G = 7 days` past `not_after` |
| What must be recorded | the refusal and its reason | `freshness: "stale"` plus the measured age in the attestation, so the peer's trust edge is visibly probationary |
| Why | Lost value is irreversible; a refusal costs a retry | Refusing a real in-person meeting because a card was offline is the worse error, and a trust edge can be withdrawn later — provided it is marked |

The founder's recommendation was exactly this shape (`04:54`), and this design adopts it with the numbers named. `G` is a policy constant, not a mechanism.

### 4.8 Where the credential lives — the vault

**4.8.1 The answer is yes, but not without change, and the OTS precedent shows why the location matters.** The vault's *mechanism* is generic: `path(dir, filename)` (`vault.ts:512-514`) accepts any directory, and `writeEncrypted`/`readDecrypted` (`vault.ts:535-550`) are directory-agnostic. What is **not** generic is the two hardcoded directory lists: `initialize` (`vault.ts:636`) and `exportEncryptedBackup` (`vault.ts:1047`). A record in a directory outside those lists would be created lazily by the OPFS backend (`vault.ts:131-141` creates intermediate directories) and then **silently omitted from backup** — which is precisely what already happens to OTS receipts (`storeOtsReceipt` → `'ots'` at `vault.ts:1005`; neither list contains `'ots'`; `types.ts:597-599` still promises the backup covers "the entire vault contents"). What the vault *cannot* do today is carry the envelope as a **typed** record: `VaultOps` has no method for it. Three additions close that, and nothing else changes (§4.8.2).

**Therefore the credential goes in `identities/`**, which is in **both** lists. Three properties follow with no change to either list:

`listIdentities()` keeps working, because it filters `.nsec` (`vault.ts:757`).

`exportEncryptedBackup` includes it, because it skips only `.keep` (`vault.ts:1051`) and re-encrypts every other entry (`vault.ts:1055-1058`).

`deleteNsec` does **not** remove it (`vault.ts:743-748` deletes only `{npub}.nsec`). That is a gap, and the design closes it with an explicit `deleteAuthorityCredential` rather than by changing `deleteNsec` (which would surprise every existing caller).

**4.8.2 The exact changes.** The change is bounded, adds no dependency, and touches two files:

`types.ts` — add `AuthorityCredential` (the 25-member interface of §4.1) and `AuthorityCredentialRecord` (below) beside `Nip46PairingState` (`types.ts:92-141`) and `CashuProof` (`types.ts:184-196`), which is where every other vault record type lives. Keeping the types here, rather than in an `authority/` module, keeps the dependency graph acyclic: `authority/` imports the vault's types, exactly as `bunker.ts:40` already does.

`types.ts` — add three methods to `VaultOps`: `storeAuthorityCredential(subjectPubkey, record)`, `getAuthorityCredential(subjectPubkey)`, `deleteAuthorityCredential(subjectPubkey)`.

`vault.ts` — implement them at `this.path('identities', `${subjectPubkey}.authority`)`, using the existing `writeEncrypted`/`readDecrypted`, and **validating `subjectPubkey` against `^[0-9a-f]{64}$` before it reaches a path** — following `storeOtsReceipt` (`vault.ts:998-1000`) and not `storeNsec` (`vault.ts:729-733`), because `Vault.path` does not sanitise (§2.8).

`types.ts:71-79` (`VaultDirectory`) — unchanged. It is documentation, not enforcement (§2.7 shows `'ots'` already escapes it), and `identities` is already a member.

```ts
export interface AuthorityCredentialRecord {
  readonly cred_version: 1;
  readonly credential: AuthorityCredential;
  /** 64 lowercase hex over the domain-tagged canonical bytes of `credential`. */
  readonly cred_digest: string;
  /** ISO 8601, when this device wrote the record. Not the issue time. */
  readonly fetched_at: string;
}
```

**4.8.3 Why not the other three options.** Not a member of `Nip46PairingState`: the getter drops unknown fields (§2.2), so the credential would vanish on read — the decisive argument. Not `encryptBytes` + localStorage: `types.ts:671-679` describes that helper as being for data persisted *outside* the vault, which would put an authority record outside custody and outside backup. Not a new `authority/` directory: it would be omitted from backup until `vault.ts:1047` changed, and the OTS precedent says the omission would go unnoticed.

**4.8.4 What a restored backup means, stated because it is a real consequence.** `exportEncryptedBackup` will now carry the credential, so restoring a vault on another device restores its authority. That is consistent with custody: a backup already carries the nsec, which is strictly more powerful. And the window bounds the consequence: a restored credential stops working within `W` of its `issued_at` unless refreshed, so a stale backup grants at most a day of non-value signing.

### 4.9 Where a credential comes from — no new read surface

The founder dropped `bot_authority_snapshot` (`04:38`). Nothing replaces it as a read, because nothing needs to: **the credential is minted in the response to the write that creates or changes the authority**, which is the founder's Decision 3 posture extended by one field (`04:19-21`).

`bot_bind` inserts the binding and returns the **binding half** — a credential with `deleg_ref` and every `deleg_*` member null. It cannot sign under the revised C-2 (`delegation-absent`), which reproduces the database-era rule that a delegation is required to sign.

`bot_delegate` inserts the delegation and returns the **full credential**, superseding the binding half in the vault for that subject.

The server assembles the envelope from the rows it just wrote (it must read back the delegation's `id` anyway, `register-identity.ts:1000-1001`), computes the digest with the same leaf canonicaliser, and returns `{ …, authority_credential, authority_digest, spawn_seq, spawn_row_hash, parent_row_hash }`. The client stores the record **verbatim** rather than re-deriving it — store what you verify, and never let the client and the server each compute a digest that must agree.

**The selection problem is answered by construction.** G2's SEC-G2-BM-02 showed that `idx_da_active` is not unique, so several active delegations can exist for one delegatee (`010:266-267`) and a resolver's silent choice decides whether a sign is authorised. The credential names exactly one `deleg_ref`, so the question becomes "which delegation does the server put in the credential". That is Decision D-2 (§12), because every answer changes write semantics: refuse to mint when ambiguous (safe, but bricks a second delegation while nothing can revoke the first), carry all of them (a privilege escalation — the union of kinds), or **supersede the previous active delegation in the same request** (recommended: one active delegation per `(group_id, delegatee_pubkey)`, and it creates the first revocation-writing path in the repository, which §2.4 shows does not exist).

---

## 5. C-2 revised — the decision point against the locally held credential

### 5.1 Two functions, no default, and no permissive path

G2's C1 required that the permissive outcome not be the default of an optional parameter, and that a five-argument call cannot reach a delegated decision (`02:341`). Both are satisfied by naming the two functions.

```ts
/** Performs NO authority check. Retained only so the SEC-002 suite stays unmodified. */
export async function authorizeRequest(
  pairing: Nip46PairingState,
  authorPubkey: string,
  presenceList: string[],
  requestedMethod: string,
  requestedKinds: number[],
): Promise<{ authorized: true }>;

/** The delegated decision point. `credential === null` is a refusal, not a skip. */
export async function authorizeDelegatedRequest(
  pairing: Nip46PairingState,
  authorPubkey: string,
  presenceList: string[],
  requestedMethod: string,
  requestedKinds: number[],
  signingSubjectPubkey: string,
  credential: AuthorityCredential | null,
): Promise<{ authorized: true }>;
```

`authorizeRequest` keeps its exact five-argument signature and its exact behaviour, and delegates to the same private sequence the delegated function uses for the first two checks. `tests/lib/nip46-bunker.test.ts:195-267` (nine calls) therefore passes **unmodified**, which is stronger evidence than an edited suite.

The delegated function cannot be reached with five arguments: a `@ts-expect-error` test calls `authorizeDelegatedRequest` with five and asserts the compiler rejects it. G2 accepted that construction explicitly (`02:255`).

**`signingSubjectPubkey` is a parameter because the pairing state cannot supply it.** `Nip46PairingState` carries `remotePubkey` (the client), never the bunker's own identity (§2.1). The signer knows its own pubkey — it holds the key — so it declares it, and the predicate asserts the credential is *for that subject* (`authority-credential-subject-mismatch` otherwise). This does not restore the defect G2 found: the subject is not supplied by the *request*, and the credential's content is fixed at mint time by the server. What it does mean is stated in §5.4: a device that pairs a credential with the wrong key is inside the accepted trust assumption.

### 5.2 The ordered checks, at the same point in the sequence

Inserted **after the pairing expiry gate** (`bunker.ts:171-179`) and **before the method check** (`bunker.ts:181`). The pairing block is not edited. (Note for G3: `bunker.ts:163-170` contains a duplicated comment block from an earlier merge; do not insert between the duplicate and the code.)

| # | Check | Reason code |
|---|---|---|
| 3a | `credential === null` | `authority-credential-absent` |
| 3b | strict parse, closed key set, grammar, version dispatch (§4.5, steps 1–2) | `authority-credential-malformed` |
| 3c | `credential.subject_pubkey !== signingSubjectPubkey` | `authority-credential-subject-mismatch` |
| 3d | `not_after` missing → malformed; unparseable/empty or `now >` → expiry (§4.6.2) | `authority-credential-expired` |
| 3e | `binding_status !== 'active'` | `binding-not-active` |
| 3f | `binding_expires_at` present and `NaN` or past | `expired-binding` |
| 3g | `deleg_ref === null` (no delegation arm) | `delegation-absent` |
| 3h | `deleg_status !== 'active'` | `delegation-not-active` |
| 3i | `deleg_expires_at` present and `NaN` or past | `expired-delegation` |
| 3j | `requestedMethod` begins `sign_event` and `requestedKinds` is empty, or `requestedKinds[0]` not in `deleg_allowed_kinds` | `kind-not-delegated` |

Then the unchanged method check (`bunker.ts:181-187`) and per-kind allowlist (`:189-199`).

**Why 3d comes before 3e-3i.** A stale credential's other claims are not trustworthy — they describe a moment the device can no longer place. Reporting "expired credential" first tells the operator to refresh, and the refresh is what produces the *correct* status reason. Putting the authority checks first would report a status that may have changed since issuance, with false confidence.

**Why 3e/3f precede 3g-3i.** The binding is the identity; a delegation on a dead identity is meaningless. G2's own reasoning is preserved: substrate before authority before request shape (`01:628`).

**Why 3j is deliberately tighter on the new path only.** The existing per-kind rule inspects `requestedKinds[0]` and passes an empty array (`bunker.ts:189-199`, pinned at `tests/lib/nip46-bunker.test.ts:264-269`). On the delegated path an empty array would leave the kind arm unenforced, so the new function refuses `sign_event` with no kind. The old function is untouched, so the pinned test still passes and the tightening applies only where a credential is being relied upon.

### 5.3 The typed reasons

Ten codes, added to both spellings of the union (`presence.ts:67` **and** `presence.ts:70` — a one-line edit compiles in one place and fails in the other):

`authority-credential-absent`, `authority-credential-malformed`, `authority-credential-subject-mismatch`, `authority-credential-expired`, `binding-not-active`, `expired-binding`, `delegation-absent`, `delegation-not-active`, `expired-delegation`, `kind-not-delegated`.

The class stays `Nip46PresenceError`: `invalid-client-pubkey` is already the module's general authorisation code (`bunker.ts:183-198`), and renaming the class would touch five files and every test for no security benefit. No approval prompt is added on any path: every new check throws before the single `return { authorized: true }`, so no caller can enqueue behind it (`bunker.ts:201`; the pairing gate's comment at `:163-165` is the same structural guarantee).

### 5.4 The device-trust assumption, stated in full (G2 C1, new subject)

**What is enforced, and where.** The predicate runs in the same process that holds the signing key. A device that honours its own credential store will refuse an expired, absent, non-active or wrong-subject credential before the key is used. That is a **correctness pre-check**, and it is the same class of control that any offline-capable credential provides.

**What is not enforced.** A compromised device can ignore the predicate, present a fabricated credential, or decline to run the check — because it holds the key. No local check can prevent that. G2 established the structural version of this (`02:65`, `02:257`); the architecture change does not remove it, it changes *what may honestly be claimed*. The amendment states the position: "the answer is expiry plus revocation, not a server round trip", and the criteria must say "on a device that honours its own credential store" (`04:104`).

**What bounds the compromise.** Three things, none of which is the predicate: `not_after` (a stolen device's credential dies within `W` unless it refreshes, and a refresh requires the server to still consider the authority live); `expires_at` (a date the device cannot extend without a server-issued credential); and the value plane (a stolen key still cannot move money without the daemon, §6.2).

**What the founder should read as delivered.** An expired date cannot sign, on a device that runs the check — exactly. A revoked status cannot sign, on a device that runs the check, bounded by `W` — windowed. Neither is a statement about a hostile device, and no acceptance criterion is marked met on that basis.

### 5.5 Acceptance-criteria re-mapping — the table QA will use

| Work-order criterion | How the revised design meets it | Proven by | Exactness |
|---|---|---|---|
| 1. Expired `delegated_authority` cannot sign | `deleg_expires_at` compared to the local clock on every verification | bunker-authority test | **Exact, offline** — a date is self-checking |
| 2. Revoked `delegated_authority` cannot sign | `deleg_status` recorded at mint; refused while the credential is live | bunker-authority test | **As of issuance, bounded by `W`** |
| 3. Absent `delegated_authority` cannot sign | `deleg_ref === null` → `delegation-absent` | bunker-authority test | **Exact** |
| 4. Binding past `expires_at` cannot bind or sign | Sign: `binding_expires_at`; bind: 400 in `bot_bind` | bunker-authority + lineage tests | **Exact** (sign), **exact** (bind) |
| 5. Binding status not `active` cannot sign | `binding_status` at mint; refused while live | bunker-authority test | **As of issuance, bounded by `W`** |
| 6. Unparseable date treated as expired | SEC-008 applied to `not_after`, `binding_expires_at`, `deleg_expires_at` | bunker-authority test | **Exact** |
| 7. A birth writes one row with `spec_hash` and a matching `prev_hash` | `appendSpawnEvent` at the commit point | spawn-log + lineage tests | Exact within the app; the DB fact is an apply-step assertion |
| 8. Tombstone on expiry/revocation, at most once | Lazy sweep, `se_tombstone_once` | spawn-log tests | **Conditional on a later write-touch** (§7.2) |
| 9. Two births cannot share a `prev_hash`; loser fails deterministically | `se_chain_unique` + bounded retry; exhausted loser gets a typed 409 | spawn-log tests | Restated per C10 |
| 10. Existing pairing expiry unchanged | Five-argument function untouched; suite unmodified | `tests/lib/nip46-bunker.test.ts` passes as-is | Exact |
| 11. No new dependency, no new function | None added | `check:invariants` + the counts test | Exact |
| 12. `typecheck`, `test`, `build` pass | There is no `typecheck` script; QA runs `npm run lint` and says so | output captured | Flagged, not substituted silently |

---

## 6. The four hard problems from the amendment

### 6.1 Revocation latency, and the freshness policy that bounds it

**The latency budget, end to end.** A revocation is *designed* to be observed by three mechanisms of decreasing speed: the online fast path (a refreshed credential carries the new status, observed on the next refresh); the validity window (worst case `W` = 24 h from the last successful refresh; ≤ 12 h in steady state with half-life refresh); and the absolute death date (`binding_expires_at`, which the device enforces exactly and which never needs a refresh to take effect).

**What is not true, and must be said.** The revocation *act* does not exist: nothing in `src/` or `netlify/` writes `status = 'revoked'` on a binding or a delegation (§2.4). So the budget is a design property with no exercise path, and criterion 8's "revoked" branch is tested against fixture state. Naming this is more useful than designing a latency number that cannot be measured.

**Why no epoch counter.** The amendment offers three mechanisms and this design picks the window (`04:52`). An epoch counter would add a column, a bump discipline, and a new way to be wrong: a counter that fails to bump on one write path is worse than no counter, because it converts a stale credential into one that *looks* newer. The window needs no cooperation from any writer. What an epoch would give — ordering two credentials without content — cannot arise, because content includes `issued_at`, which differs on every mint.

**What a verifier that can reach the server does instead.** It compares the credential's authority-relevant members against the rows. That comparison is the refresh, and the refresh is what extends `not_after`. There is no separate status-list mechanism in this change-group; a status list is the deferred third option.

### 6.2 The two planes, and where each is enforced

**The cryptographic plane** is the NIP-26 token: kinds and time, signed by the delegator, verified by the credential verifier offline (§4.4). It is enforced **in the device** (and on the server, at the authentication path, when a delegation tag is presented — `nip98/verify.ts:178-211`).

**The value plane** is the mandate and the payment broker. It is enforced **in `satnamd` before a payment is released**, which this change-group neither touches nor designs (`04:102`). The evidence verdict records that the daemon has real clocks and fail-closed enforcement at the decision point (`02-evidence…:93`: `payWithPolicy` gates on an active, non-revoked capability documented as twenty minutes) — which is the right home and the reason the value plane does not belong in a device credential.

**The sentence the amendment asks for, verbatim in the design:** *NIP-26 cannot express a spending cap. A credential that satisfies the cryptographic plane proves only that the sub-key may sign these kinds until this time; it proves nothing about value. A credential that fails the cryptographic plane cannot sign at all, and therefore cannot initiate a spend — but that is a consequence of the missing signature, not of an enforcement of the cap. The cap is enforced by `satnamd`, and a sub-key whose credential is impeccable can still be refused there.*

**One consequence worth stating for the card work.** Because the value plane is where limits live, a stolen card holding every sub-key cannot exceed the *mandates* those sub-keys hold. The cap is the blast-radius control, and §6.5 depends on it.

### 6.3 The Proof of Life replay binding — a fresh peer-issued challenge, and where it is recorded

**The defect, confirmed and sharpened (§2.9).** Today an attestation commits to a self-asserted timestamp and a card-originated counter, and can even carry a fabricated welcome hash. Nothing binds it to *this* ceremony, so an old attestation is a valid proof of life forever and a photograph of a card is as good as the card — exactly the amendment's concern (`04:62-66`).

**The mechanism.** Each side generates a 32-byte CSPRNG nonce at the start of the ceremony and exchanges it out of band (the NFC tap, or a QR on the same device). Each attestation commits to the **pair**:

```
challenge_commitment = SHA-256( ascii(min(nonce_self, nonce_peer)) || ascii(max(nonce_self, nonce_peer)) )
```

Sorted ascending so both sides compute the identical value; the direction is already carried by the event's `p` tag and `e` tag, so the commitment does not need to be directional. The nonces themselves are **not published** — publishing them would let anyone recompute and reuse a commitment.

**Where it is recorded, so a third party can check the binding.** In three places, and all three are checkable:

`seam_ceremony` in the credential (the field reserved in §4.1).

A `["challenge", <commitment hex>]` tag on the ceremony attestation event — the deferred carrier, which per §2.10 must be a **kind:1040 NIP-03 event** (`ots/nip03.ts:48-67`) or an event that anchors to one, not today's kind:30078.

The two participants' attestations **cross-reference** each other (`e` and `p` tags), so a verifier can see that both sides adopted the same commitment.

**What a third party can and cannot check — stated, because the honest limit is the design.** A third party can check that two attestations agree on one commitment, that each is signed by the pubkey it names, that the anchor event is structurally well-formed, and that the claimed block height is consistent with the anchor. A third party **cannot** check that the nonces were fresh, because it does not hold them — and it should not, for the reason above. **Freshness is checkable by the two participants; agreement is checkable by everyone.** That asymmetry is the property, not a defect: an attacker replaying one party's old attestation cannot produce the counterpart's matching commitment for the new ceremony.

**Where the ceremony's own replay state lives.** A local, per-peer ledger of used commitments, refusing a duplicate (`MeetingProof` is the seam, §8). Deferral: the ceremony protocol itself.

### 6.4 What replaces SUN on the smart-card path

**Nothing replaces it. The honest statement is that the card path is a lower-assurance container than the N424 path, and the gap is precisely nameable.**

N424's value is **originality**: the tag holds a key and proves, by CMAC over a monotone counter, that *this physical tag* produced this response. A copy of the tag's data cannot produce a valid CMAC for a counter it has not reached — which is why the current Tier 3 flow is meaningful (`04:70`).

A general-purpose secure element can do **challenge-response**: the verifier sends a nonce, the card computes a MAC or signature with a key it never releases. That proves **possession of the key at this moment** — call it *liveness*. It does not prove *originality*: if the key is extractable, or was generated off-card and loaded by an issuer who retains a copy, a cloned card is indistinguishable from the real one.

So the replacement is partial and must be stated as two separate properties:

| Property | N424 (SUN/CMAC) | General-purpose card (challenge-response) |
|---|---|---|
| Liveness — the thing in front of me holds the key now | yes | **yes**, if the key is non-extractable and never leaves the element |
| Originality — this is the one and only instance | **yes** | **no**, unless three conditions hold that this design cannot verify: on-card key generation, non-extractable key, no issuer copy |

**Consequence for the credential.** `seam_card_ref` records a card reference; the deferred card work must additionally record *which* property was established. Until on-card generation and non-extractability are *proven* for a given card family, a credential carried by that card is `self` assurance at best and the card is a **carrier, not an authenticator** — which is exactly the distinction the amendment asked for (`04:72-74`). The N424 path keeps its SUN guarantee and is not weakened by anything here.

### 6.5 The card blast radius

**The problem, accepted.** Several sub-keys on one card means one theft compromises every role on it (`04:76`). Two answers, and neither is a card-layout decision (that is deferred):

**Cross-role revocation is made expressible.** Every credential carries `seam_card_ref`. A server-side "card compromised" act can therefore revoke every binding whose credential names that card in one operation, and `not_after` bounds how long a device that never hears about it can keep signing (`≤ W`). Without the field, cross-role revocation would have to be reconstructed from a card inventory that does not exist in this schema.

**The value plane contains the loss.** Because caps live in `satnamd` (§6.2), a stolen card holding every sub-key can spend at most the sum of the mandates those sub-keys hold — and a per-role mandate is smaller than a per-card one. This is the argument for *not* giving a multi-role card a single combined mandate, and it is a design constraint on the deferred card work, not a claim that the card is safe.

**The recommendation to carry forward, marked as a recommendation.** Per-role cards where the roles have materially different value exposure; multi-role cards only where the roles are low-value and the convenience is worth the radius. N424's memory limit is why multi-role cards are tempting, and that is a hardware trade, not a security one — deferred.

---

## 7. C-3 and C-4 write paths — revised placement and rules

### 7.1 `birth` — carried, with the response surface widened

The four-step sequence survives: insert `suspended` (`register-identity.ts:842-856` currently writes `status: 'active'` at `:847` — that single value changes), append the birth event (the commit point), flip to `active`, insert the grant (`:869-879`). The partial-failure matrix of `01:710-723` is carried unchanged, with one addition: on the `23505` completion path, the draft-versus-request comparison of G2's C9 applies (§7.3).

**Response.** `201` now carries `binding_id`, `group_id`, `role`, `birth_depth`, `expires_at`, `spawn_seq`, `spawn_row_hash`, `parent_row_hash`, `genesis_row_hash`, `authority_credential`, `authority_digest`. The founder's Decision 3 requires four values (`04:19-21`), and they map as follows: the **event identifier** is `spawn_seq` within the group's chain (the row hash is the same event's digest, so either serves); the **row hash** is `spawn_row_hash`; the **parent's hash** is `parent_row_hash` (the zero sentinel for a genesis birth); and the **epoch reference** is `genesis_row_hash` — the group's chain genesis, which is the only stable per-group anchor this schema has, and which stands in for an epoch without inventing a counter. The credential's `issued_at` and `cred_digest` are not part of that four; they identify the credential, not the event.

### 7.2 `tombstone` — the sweep, moved, and its starvation stated

**Placement changes, and the reason is C5.** The prior design ran the sweep immediately after the authority check (`01:730`). G2's C5 requires `bot_delegate` to refuse a dead delegatee **before** the delegation write, and the clean rule is that a request which is going to be refused writes nothing. The sweep therefore runs **after all validations that can refuse the request** (including the delegatee check) and **before the first business write**:

`authority → validation (including delegatee status/expiry) → sweep → insert`.

**The sweep excludes any binding with no `birth` event (C4).** A binding that was never born cannot die. This closes the false-tombstone race G2 found: between the `suspended` insert and the birth append there are at least two network round trips, and a concurrent sweep in that window would otherwise record a death for a child being born — permanently, because `se_tombstone_once` prevents a correction and the trigger prevents deletion (`02:85-91`).

**The concurrency window, stated:** `[binding inserted as suspended] → [birth appended]`. During that window a sweep in the same group must ignore the binding. The exclusion is not time-based (there is no clock to trust) but **evidence-based** (no birth row exists), which is why it is correct rather than merely narrow.

**Starvation, restated with the qualifier (C10).** The criterion is **"on the next successful write-touch in the group, every outstanding death is recorded"**, not "every death is recorded". A group that never writes again never tombstones; the reconciliation query finds the gap; the objective sentence carries the qualifier. G2's §5.3 analysis is accepted in full (`02:289`).

### 7.3 The completion path binds to the request (C9)

When the insert returns `23505`, the branch looks up the existing binding. If it has a birth event → `409` (as today, `:859-861`). If it has none, the branch compares the stored draft against the request on **`role`, `parent_binding_id`, `birth_depth`, `custody_mode` and `expires_at`** and refuses with a typed `409` on any mismatch, completing only on a match. This closes the path by which steward B could activate steward A's draft with parameters nobody present requested (`02:137`).

### 7.4 `bot_delegate` refuses a dead delegatee (C5)

`register-identity.ts:973-978` selects only `id`. It must select `status, expires_at` as well and refuse `suspended`, `revoked` and expired delegatees with a typed `400`/`409` **before** the delegation insert and **before** the sweep (`§7.2`).

### 7.5 The completion of the delegation write (D-2 dependent)

If D-2 is answered "supersede", the request sets any existing active delegation for the same `(group_id, delegatee_pubkey)` to `status = 'revoked', revoked_at = now()` in the same request, after the insert succeeds and before the response. That is the first code in the repository that writes a revocation (§2.4) and it gives criterion 8 a real path. If D-2 is answered "refuse when ambiguous", the mint refuses and the response names the superseded delegation; the write path is unchanged.

---

## 8. Attachment points for what is deferred

None of the following is built in this change-group. Each has a named seam **in the envelope or in an existing module**, so it attaches without redesign.

| Deferred item | Attaches at | The seam, precisely | State |
|---|---|---|---|
| Smart-card carrier | The credential record | `seam_card_ref` (card reference) + `vault.storeAuthorityCredential` as the record a card would carry. The card becomes a second *store* for the same record, not a second format | **Deferred.** §6.4 states the SUN gap; §6.5 states the blast radius |
| NIP-03 / OTS attestation chain | `seam_anchor` | The field references a **kind:1040** event id (`src/lib/ots/nip03.ts:48-67`); structural verification already exists (`nip03.ts:75-91`) and its limit is documented (`:70-74`) | **Deferred.** Not wired to PoL (§2.10). The vault already has `storeOtsReceipt`/`getOtsReceipt` (`types.ts:582-591`) but §2.7 shows they are excluded from backup |
| In-person ceremony protocol | `seam_ceremony` | The commitment of §6.3; `challenge_commitment` computed as defined; recorded in the attestation event's `challenge` tag and in the credential | **Deferred.** Today's `PolCeremony` has no challenge field (§2.9) |
| Circles of Trust integration | `seam_circle` + `MeetingProof` | `src/lib/circle-of-trust/types.ts:47-61` — `MeetingProof` gains a `challengeCommitment` and the trust engine counts **challenge-distinct** ceremonies, not distinct block heights (`types.ts:30-34` currently counts the latter) | **Deferred.** The type change is named so the integration is a field addition, not a redesign |
| Value plane / mandates | `value_mandate_ref` | A reference only; enforcement stays in `satnamd` (`04:102`) | **Deferred, whole change-group** |
| Multi-hop delegation chain | `nip26_delegator_pubkey` | The pointer to the parent's credential; a `cred_version: 2` may add a chain array. The *rule* is defined now (§4.4.2) | **Deferred** (transport), **specified** (rule) |
| `delegated` assurance (token minting) | `nip26_*` | Blocked on a founder decision that reverses a recorded security condition (§12, D-1) | **Deferred** |
| Anchoring the credential **and** the ceremony event | `seam_anchor` + `birth_row_hash` | The credential commits to the birth row, so an anchor over the credential transitively covers the birth; the ceremony event is anchored separately. **Answer to Part 6's last question: both, through two links, not one** | **Deferred** |

---

## 9. Revised diff plan

**Scope note.** This plan assumes **D-1** is answered "build C-5's envelope, verifier, vault record and gate" (§12). If it is answered "design only", remove these files from the plan: `src/lib/authority/credential.ts`, `src/lib/authority/store.ts`, the three `VaultOps` methods and their implementations, `authorizeDelegatedRequest` and the ten reason codes, and the three test files `credential.test.ts`, `store-vault.test.ts` and `nip46-bunker-authority.test.ts`. The plan then reduces to the `015` migration, the canonicaliser, the spawn log, and the C-1/C-3/C-4 write paths.

**Created**

`database/migrations/015_spawn_log_and_binding_expiry.sql` — §3. Draft header carried. Not runnable until `010` is lifted.

`src/lib/canonical/json.ts` — the single canonicaliser: `canonicalJson(domain, payload)`, the three domain tags, the per-member grammars (§4.2.4), `isIsoUtcMillis`, and version dispatch. Only file in the tree that may stringify a hashed payload.

`src/lib/bots/spawn-log.ts` — spec and row hashing, append protocol, retry, sweep, and the connectedness verifier (§11, C11). Narrow port interface for I/O so the Supabase client stays in the function.

`src/lib/authority/credential.ts` — `verifyCredential`, `credentialDigest`, `verifyAttenuation`, `parseCredential` (strict), and `buildCredential` for the server-side mint. Imports the types from `vault/types.ts` (type-only) and the canonicaliser from `canonical/json.ts`. **Imports nothing from `vault.ts` and nothing from `nip46/`.**

`src/lib/authority/store.ts` — `loadAuthorityCredential`, `saveAuthorityCredential`, `clearAuthorityCredential` over `VaultOps`, and a `AuthorityCredentialStore` seam mirroring `Nip46PresenceStore` (`presence.ts:130-139`) so tests can bind a fake.

`tests/lib/canonical-json.test.ts`, `tests/lib/bots/spawn-log.test.ts`, `tests/lib/authority/credential.test.ts`, `tests/lib/authority/store-vault.test.ts` (real `Vault`, not a literal — §2.2), `tests/lib/nip46-bunker-authority.test.ts`, `tests/functions/register-identity-bot-actions-lineage.test.ts`.

**Modified**

`src/lib/vault/types.ts` — `AuthorityCredential`, `AuthorityCredentialRecord`, and three `VaultOps` methods (§4.8.2).

`src/lib/vault/vault.ts` — the three implementations at `identities/{subject}.authority`, with a 64-hex subject check before path construction.

`src/lib/nip46/presence.ts` — ten codes at `:67` **and** `:70`.

`src/lib/nip46/bunker.ts` — add `authorizeDelegatedRequest`; `authorizeRequest` becomes a five-argument wrapper over the shared private sequence. **No edit inside `:163-179`.**

`src/lib/bots/binding-payload.ts` — `BotBindInput` gains `expiresAt?: string`; `validateBotBind` requires it for `offspring` using a presence check **before** `validateExpiry`, because `validateExpiry` returns `{ ok: true }` for `''` (`binding-payload.ts:112`); `buildBotBindPayload` emits `expires_at`.

`netlify/functions/register-identity.ts` — `bot_bind`: validate `expires_at` for offspring (reusing `validateDelegationExpiry`, `:312-326`), insert `suspended`, append the birth, flip to active, insert the grant, discriminate the three `23505` cases, map contention to `409`, and return the widened response (§7.1) including the binding-half credential. `bot_delegate`: select `status, expires_at` on the delegatee (`:973-978`), refuse a dead one, run the sweep, insert, and return the full credential. No new action; the allowlist at `:484-487` is unchanged.

`src/components/bots/BotBindingPanel.tsx` — an `expiresAt` input for `offspring`, passed in `bindInput` (`:69-76`). Without it the only in-repository writer UI cannot birth an offspring, because `buildBotBindPayload` returns `null` on invalid input (`:76`).

`tests/functions/register-identity-bot-actions.test.ts` — **one change only**: the two offspring cases at `:426-437` and `:439-465` must supply `expires_at` and expect `400` where the design says so. Called out so the reviewer can confirm nothing else moved.

**Deliberately not modified**

`008`–`011` (banners untouched); `014` (reused as a pattern); `src/lib/nip-skl/*` (idiom copied, not changed); `tests/lib/nip46-bunker.test.ts` (its unmodified pass is the regression evidence); `src/lib/nfc/proof-of-life.ts` (deferred — patching it without the ceremony protocol would create a second half-built primitive); `src/lib/ots/nip03.ts` (referenced, not changed); `src/lib/vault/vault.ts`'s `initialize`/`exportEncryptedBackup` lists (unchanged, because the credential lives in `identities/`).

---

## 10. Revised test plan

No test result is claimed here; nothing was run in this gate. Each condition of §11 names the test that proves it.

**Canonicalisation and hashing** — `tests/lib/canonical-json.test.ts`: key-order independence; array pre-normalisation pinned by a **sorted-from-unsorted vector** (C12); null-present versus null-omitted differ; one changed character changes the digest; the three domain tags produce three different digests for identical content; an unknown version refuses; `WSS://` is rejected by the relay grammar while `wss://relay.example/path?x=1` is accepted (§4.2.4).

**Spawn log** — `tests/lib/bots/spawn-log.test.ts`: the fake port **must** key on `${group_id}|${prev_hash}` to emulate `se_chain_unique`, or the concurrency test proves nothing; genesis; head-read-and-retry; the three `23505` outcomes distinguished by constraint name; retry exhaustion throws a typed error and writes nothing; **row round-trip** — hash → store → read back in the storage representation → re-canonicalise from columns → assert equality (C3); `spec` → `spec_hash` separately; **sweep** — an unborn draft yields zero tombstones, an interleaved sweep during a birth yields zero, a genuine suspension yields exactly one (C4); a second sweep writes nothing; the reconciliation query returns an outstanding death; **connectedness** — a hand-inserted fork fails with the offending `seq` named, a second genesis is refused, and the walk length equals the row count (C11).

**Credential** — `tests/lib/authority/credential.test.ts`: `self` is the level proven for a token-less credential; `delegated` requires both signatures and refuses one without the other; `anchored` requires a structurally valid kind:1040 reference; an unknown condition in `nip26_conditions` is **malformed** (strict rule, §4.4.2); a child that widens kinds or time fails `verifyAttenuation`; `deleg_allowed_kinds` outside the token's kinds is malformed (§4.4.3); `not_after` absent is malformed, `not_after` beyond `issued_at + W` is malformed, `not_after` past is expired, `not_after: 'not-a-date'` is expired; a credential whose `issued_at` is 30 minutes in the future is malformed.

**Vault** — `tests/lib/authority/store-vault.test.ts`, against a **real `Vault`**: store → get → equal; `cred_digest` recomputes; the record survives `exportEncryptedBackup` → `importEncryptedBackup` (this is the test that would catch the OTS defect of §2.7 recurring); `listIdentities()` does **not** list it; `deleteAuthorityCredential` removes it and leaves the nsec; `getAuthorityCredential` on an absent subject returns the vault's `IdentityNotFound` rather than `undefined`.

**Bunker gate** — `tests/lib/nip46-bunker-authority.test.ts`: each of the ten codes once; `expired-pairing` still wins over every credential refusal (precedence); a stale credential reports expiry **before** a dead binding (order, §5.2); a `sign_event` request with an empty kind list is refused on the delegated path and *still allowed* on the five-argument path (`tests/lib/nip46-bunker.test.ts:264-269` unchanged); a `@ts-expect-error` five-argument call to `authorizeDelegatedRequest` fails to compile (C1).

**Write paths** — `tests/functions/register-identity-bot-actions-lineage.test.ts`: one birth row with a 64-hex `spec_hash` and genesis `prev_hash`; a second birth in the group chains to the first; the birth row's `spec` re-canonicalises to its own `spec_hash`; the tombstone is appended before the birth in the same request; a suspended draft is inert; the completion path matches on five fields and refuses a role or expiry mismatch with `409` and no event (C9); a revoked, suspended or expired delegatee is refused with no delegation row (C5); an offspring with no expiry is `400`; an adult with a past expiry is `400`; a `403` writes nothing.

**Preserved behaviour** — `tests/lib/nip46-bunker.test.ts` passes **unmodified**; `npm run check:invariants` for S8/S9; the counts test at `tests/functions/register-identity-bot-actions.test.ts:797-829`.

**What QA cannot prove, stated now.** The three unique indexes, the CHECKs, the append-only triggers, `RESTRICT`, and `has_table_privilege('anon', …) = false` are database facts. A unit test proves the application *relies* on them; only the apply step proves they exist. Those assertions are listed in the `015` header as an operator checklist and must not be reported as verified on the strength of `npm test`. Likewise, no test in this change-group can exercise a *real* revocation, because no code writes one (§2.4); the sweep is tested against fixture state and the test name says so.

**Test-count honesty.** `npm test` runs `vitest` in watch mode; QA captures `npx vitest run` output. There is no `typecheck` script — `npm run lint` is `tsc --noEmit`, and QA must say which was run.

---

## 11. Closure of G2 conditions C1–C12

Each is closed by a change in this document and verified by a named artefact. The one that is **moot** is C2, and it says so rather than being dropped.

### C1 — C-2's status stated correctly, no permissive default, type-safe

**Changed.** §5.1 replaces the optional sixth parameter with two named functions; the permissive path is `authorizeRequest`, a wrapper that says in its own doc comment that it performs no authority check. §5.4 states the device-trust assumption with its new subject. §5.5 re-maps all twelve criteria, including the exact/windowed split.
**Verified by.** Reading §5.1, §5.4, §5.5; the `@ts-expect-error` test; `npm run lint`.

### C2 — The snapshot action is authorised and its delegation selection is defined

**Moot, by deletion.** The founder dropped `bot_authority_snapshot` entirely (`04:38`). SEC-G2-BM-02 (an unauthorised cross-tenant read on a service-role path) is therefore **removed, not mitigated** — there is no read surface, no authorisation predicate to write, and no audit line to add, because there is no action.
**What survives of the finding.** The *delegation-selection* half is not moot: several active delegations per delegatee are still permitted (`010:266-267`), and a credential must name exactly one. §4.9 replaces "which row does the resolver pick" with "which row does the server mint", and §12 Decision D-2 puts the three coherent answers to the founder with a recommendation.
**Verified by.** Reading §4.9 and the diff plan (no new action, no new branch); D-2's answer at G3.

### C3 — The hash covers bytes reproducible from the row

**Changed.** `created_at` is `text` under `se_created_at_shape` (§3.2.1), so the hashed bytes and the stored bytes are the same bytes; no rendering rule depends on the API. The verifier dispatches on version (§4.2.5).
**Verified by.** The row round-trip test through the port, plus a grep showing one normalisation function (`canonical/json.ts`).

### C4 — The sweep cannot tombstone an unborn binding

**Changed.** §7.2 excludes any binding with no birth event, and states the concurrency window as the interval between the suspended insert and the birth append. The exclusion is evidence-based, not time-based.
**Verified by.** The three sweep tests named in §10.

### C5 — `bot_delegate` refuses a dead delegatee

**Changed.** §7.4 requires `status, expires_at` on the delegatee lookup and a typed refusal before the insert; §7.2 moves the sweep after all refusals.
**Verified by.** Revoked, suspended, expired and active cases in the lineage tests.

### C6 — The string domain is per member and admits valid relay URLs

**Changed.** §4.2.4's per-member table, with a case-sensitive `wss://` grammar matching `010:178` rather than `binding-payload.ts:103`.
**Verified by.** The `wss://relay.example/path?x=1` acceptance and the `WSS://` rejection.

### C7 — `spec` is a content-free store with a write-path allowlist

**Changed.** The closed ten-key set is enforced in `spawn-log.ts` and **throws** on an unknown key; `relay_hints` entries are bounded by the grammar of §4.2.4; the S1 statement is corrected here — S1 is satisfied by the write-path allowlist, not by the column-name scan; `se_spec_hash_not_key_material` is removed (§3.2.4).
**Verified by.** The unknown-key rejection with an unchanged store, the over-long hint, and the 64-hex-in-`relay_hints` rejection.

### C8 — The FK/trigger interaction is declared and tested

**Changed.** §3.2.3 takes the "declared refusal" horn explicitly: FKs stay, `SET NULL` stays as declared intent, and a `DELETE` of a referenced binding or delegation raises `restrict_violation` and is refused. §3.2.2 changes `group_id` to `RESTRICT` so the group case fails up front. The dependency of the partial unique indexes on that refusal is written on the indexes.
**Verified by.** A unit test that the trigger refuses, a DDL assertion carried to the apply step, and the design text agreeing with the DDL.

### C9 — The completion path binds to the request

**Changed.** §7.3: compare on `role`, `parent_binding_id`, `birth_depth`, `custody_mode`, `expires_at`; typed `409` on mismatch, no write.
**Verified by.** Match, role-mismatch and expiry-mismatch cases.

### C10 — The two ambiguous criteria are restated and matched by tests

**Changed.** §7.2 restates the tombstone criterion as write-touch-conditional; §10 restates the loser criterion as "no shared `prev_hash`; retry, or a typed `409` on exhaustion"; the objective sentence carries the qualifier.
**Verified by.** The restated mapping, the negative tombstone test, and both loser cases.

### C11 — The verifier asserts connectedness

**Changed.** §10's three assertions: every non-genesis `prev_hash` resolves in the same group; exactly one genesis per group; the backward walk from the maximum `seq` reaches the sentinel in exactly `count(*)` steps.
**Verified by.** The fork test naming the offending `seq`, plus the carried SQL assertion.

### C12 — The canonicalisation standard is named accurately

**Changed.** §4.2.1 names it "RFC 8785 JCS applied after a declared pre-normalisation (array ordering)", puts the pre-normalisation in the published contract, and adds the sorted-from-unsorted vector. The domain separation of §4.2.3 is published with it.
**Verified by.** The wording and the vector test.

### Q1–Q5, carried — what this revision supplies each

**Q1** (stuck birth recoverable; duplicate grant not a `500`): unchanged from the prior design's answer — a completion transition for `(birth exists, suspended)`, and a duplicate grant treated as success. The revision adds §7.3's five-field comparison to that transition. **Still G4/G5's to verify.**

**Q2** (reconciliation enumerates the states this design creates): the query is extended below, provisionally.

```sql
-- (a) outstanding deaths, (b) unborn drafts, (c) active without a birth
SELECT b.group_id, b.id AS binding_id, b.pubkey, b.status, b.expires_at,
       CASE WHEN b.status = 'revoked'   THEN 'revoked'
            WHEN b.status = 'suspended' THEN 'suspended'
            WHEN b.expires_at IS NOT NULL AND b.expires_at <= now() THEN 'expired'
            ELSE 'unborn' END AS state
FROM nostr_identity_bindings b
WHERE (
        -- (a) terminal, not yet tombstoned
        ((b.status IN ('revoked','suspended'))
         OR (b.expires_at IS NOT NULL AND b.expires_at <= now()))
        AND NOT EXISTS (
              SELECT 1 FROM spawn_events e
              WHERE e.binding_id = b.id AND e.event_type = 'tombstone'
                AND e.terminal_status =
                    CASE WHEN b.status = 'revoked'   THEN 'revoked'
                         WHEN b.status = 'suspended' THEN 'suspended'
                         ELSE 'expired' END)
      )
   OR -- (b) a suspended draft that was never born
      (b.status = 'suspended'
       AND NOT EXISTS (SELECT 1 FROM spawn_events e
                       WHERE e.binding_id = b.id AND e.event_type = 'birth'))
   OR -- (c) active with no birth event
      (b.status = 'active'
       AND NOT EXISTS (SELECT 1 FROM spawn_events e
                       WHERE e.binding_id = b.id AND e.event_type = 'birth'))
ORDER BY b.group_id, b.id;
```

**Q3** (`se_birth_shape` requires a parent for offspring): closed in DDL at §3.2.4 (`se_birth_parent_required`). **Still G4/G5's to verify.**

**Q4** (dead `se_spec_hash_not_key_material`): removed at §3.2.4. **Still G4/G5's to verify.**

**Q5** (full dependency set): §3 states `008`→`013`, `011`→`014`, `010`→`015` and that numeric order is not a valid apply order; it goes in the `015` header. **Still G4/G5's to verify.**

---

## 12. Decisions for the founder

### D-1 — Is C-5 built in this change-group, and at what assurance?

**The question.** C-5 is in scope for the revised *design* (Part 5). Building it means the envelope type, the canonicaliser, the offline verifier, the vault record and the gate — six files plus tests, no new dependency, no new function. Building it does **not** reach `delegated` assurance, because the repository deliberately refuses to mint or store a NIP-26 token (§2.3), and reaching `delegated` requires reversing that refusal (`binding-payload.ts:17-21`, `register-identity.ts:923-934`) — a security decision recorded as SEC-CF-PLAN-02, not an engineering detail.

**Options.** (a) Build the envelope, verifier, vault record and gate at `self` assurance; leave `delegated` for a separately gated change-group that builds token minting *and* validation. (b) Design only; no code for C-5. (c) Build `self` **and** reverse the token refusal to reach `delegated`.

**Recommendation: (a).** It delivers the decision point the founder's architecture needs, keeps the change-group at one security property, and does not silently reverse a recorded condition. (c) triples the change-group and reopens a finding at G4 with no verification story.

### D-2 — What happens when a second active delegation exists for one delegatee?

**The question.** `idx_da_active` is not unique (`010:266-267`), so several active delegations per `(group_id, delegatee_pubkey)` are legal, and a credential can name only one. G2 flagged the silent-choice defect (SEC-G2-BM-02). Nothing can revoke a delegation today (§2.4), so "refuse when ambiguous" would brick the second delegation permanently.

**Options.** (a) **Supersede**: `bot_delegate` sets existing active delegations for that delegatee to `revoked` in the same request. One active row, unambiguous mint, and the first real revocation path in the repository. Changes write semantics. (b) Carry all active delegations in the credential — rejected: the union of kinds is a privilege escalation. (c) Refuse to mint when ambiguous — safe, but bricks.

**Recommendation: (a).** It is the only option that leaves the system usable, and its semantic change ("a new delegation replaces the old one for that delegatee") is the behaviour an operator would assume anyway.

### D-3 — The three policy constants

`W = 24 h` (credential validity), refresh at `W/2`, `G = 7 d` (social grace). These are policy, not mechanism; the founder may set different values and the design is unchanged. Stated because a number chosen by an agent in a security window should be visible.

---

## 13. Assumptions, conflicts and claims requiring verification

**Assumption 1 — the device clock is not defended against.** Stated as an assumption; §4.6.4 bounds the consequence. **Assumption 2 — a secure element used as a card carrier generates its key on-card and never releases it.** Not verifiable from here, and stated here only to be rejected: §6.4 does **not** assume it, and treats the card as a carrier until it is proven. **Assumption 3 — the apply-step behaviour of `RESTRICT` and of FK-triggered `UPDATE`s** is taken from documented Postgres semantics, not observed, exactly as G2 recorded (`02:331`).

**Conflict 1 — the work order's C-2 says the bunker reads `delegated_authority`.** Under the new architecture it reads its own vault; `04:104` governs. The work order's wording is superseded, and the acceptance criteria are re-mapped in §5.5 rather than left to disagree.

**Conflict 2 — the work order's `S8` says "twenty-two and all are used".** 21 production, 22 dev (§2.12). Carried as a correction, as before.

**Conflict 3 — the work order says `npm run typecheck`.** No such script (§2.12). QA substitutes `npm run lint` and says so.

**Conflict 4 — the prior design claimed the `authority` parameter preserved five existing tests.** It did, but at the cost G2 identified: the permissive value was the default. §5.1 preserves the tests *and* removes the default.

**RV-1 — the exact PostgREST error shape for a named constraint.** §5.2's `23505` discrimination depends on the constraint name being recoverable. If it is not, the fallback is a pre-check read, which is racy but harmless because the constraint remains the arbiter. Carried from the prior design, unresolved.

**RV-2 — that `getNip46Pairing` has no compensating caller.** §2.2 is an observation about the getter; whether a live path is affected depends on a caller I did not trace. G4 should resolve it.

**RV-3 — kind:1040 `verifyAttestationBinding` is structural only.** Stated at `nip03.ts:70-74` and repeated here so the anchoring deferral does not inherit a stronger claim than the code supports.

**RV-4 — that no other writer of `delegated_authority` exists outside this repository.** `satnamd` was searched by G2 and had zero references (`02:45`); I did not re-run that search. No design decision depends on it, because the credential is minted by this function.

---

## 14. Risks, blockers and dependencies

**Blocking, inherited.** `015` cannot be applied until `010` is lifted, and `010` is bannered. Nothing here proposes lifting it.

**Blocking for `delegated` assurance.** D-1's option (c) and the token refusal of §2.3. The credential is `self` until then, and every place that describes it says so.

**Blocking for the revocation claim.** No code writes a revocation (§2.4). The latency bound is designed and unexercised; the sweep's `'revoked'` branch is fixture-tested.

**Design risk 1 — a second canonicaliser.** Mitigated by putting the rule in one leaf module with one test file, and by the grep assertion that no other module stringifies a hashed payload.

**Design risk 2 — the credential and the row drift and nobody notices.** Mitigated by `not_after` (bounded) and by the refresh path (the write response). Two drift directions are fail-closed: a *lengthened* binding expiry or a *reactivated* status makes the device refuse earlier than the server would allow. Two are over-permissive and are bounded by `W`: a shortened binding expiry, and a revocation the device has not yet seen. The over-permissive pair is the accepted cost and is named in §5.4.

**Design risk 3 — the window is treated as enforcement.** The mitigation is §5.4 and §5.5 existing; the residual is a reader who skips them.

**Operational risk — `created_at` as text.** Any future query that treats it as a timestamp will fail loudly rather than silently, which is the correct direction, and the comment says so.

**Dependency — the test double must emulate `se_chain_unique`.** §10 says so explicitly; a fake that only records inserts proves nothing about criterion 9.

---

## 15. What did not happen

No code was written and no file under `src/`, `netlify/`, `tests/` or `database/migrations/` was created or modified. The only writes in this session are the checkpoint and this document, both inside the planning folder. No migration was created or applied, no database, relay or `.env` file was contacted, no credential was read, no branch was created or switched, no commit was made, and no subagent was dispatched. No banner was lifted or proposed to be lifted. Commit SHAs created: **none**.

---

## 16. Required output format

**Objective.** Produce the G1b revision of the Bot-Mother lineage and expiry design after the founder's answer to the G2 decision surface: revise the design against the device-custody architecture, design the new credential envelope (C-5), restate the bunker predicate (C-2) against a locally held credential, close G2's C1–C12, answer the four hard problems the amendment names, and revise the diff, test and deferral plans — design only, no code and no live contact.

**Inputs used.** `04-founder-decisions-and-architecture-amendment.md` (governing), `00-work-order.md`, `02-security-design-verdict.md`, `01-design-engineering-lead.md`, `../21-plan-bot-mother-lineage-expiry-bridge/02-evidence-verdict-lineage-and-clock.md`; and the source read in §2: the vault (`types.ts`, `vault.ts`), the bunker and presence modules, the NIP-26 module in full, `proof-of-life.ts`, `binding-payload.ts`, `ots/nip03.ts`, `circle-of-trust/types.ts`, `tests/lib/nip46-bunker.test.ts`, `010`, the cited regions of `register-identity.ts` and `nip98/verify.ts`, `manifest.ts`, `package.json`, `check-invariants.mjs`.

**What I found, drafted or changed.** Found: the vault can carry an authority envelope but only after three additions, and a record outside its two hardcoded directory lists would be silently excluded from backup — a defect OTS receipts already have; the pairing getter drops three written fields; `delegation_token` is `NULL` on every write path, so the cryptographic arm is empty by construction; nothing writes a revocation anywhere; the two NIP-26 condition parsers disagree on unknown conditions in opposite directions; the existing chain verifier does not check attenuation; PoL has no challenge and three further defects, and its carrier is kind:30078 while the repository's NIP-03 implementation is kind:1040. Drafted: the 25-member credential envelope with domain-tagged canonical bytes and a derived assurance ladder; the two-function bunker gate with ten typed reasons; the exact/windowed split that makes `expires_at` load-bearing; the two-plane intersection rule; the challenge-commitment design and the honest statement that SUN has no replacement on a general-purpose card; the revised `015` with `created_at` as text, `RESTRICT` on `group_id`, and the declared deletion refusal; and the revised diff, test and deferral plans. Changed: nothing outside this planning folder.

**Assumptions and conflicts.** Recorded in §13 and not silently reconciled: the work order is superseded by the amendment on C-2's meaning; `S8`'s figure is one high; `typecheck` does not exist; the prior design's optional parameter preserved the tests but inverted the polarity, and §5.1 fixes both; and three policy constants are named as recommendations rather than facts.

**Claims requiring verification.** Four, in §13: PostgREST's constraint-name recovery; whether `getNip46Pairing`'s field-drop has a live caller; the structural-only limit of the kind:1040 verifier; and whether any writer outside this repository touches `delegated_authority`.

**Risks, blockers and dependencies.** `015` is blocked on `010`'s banner; `delegated` assurance is blocked on D-1 and on reversing a recorded token refusal; the revocation latency bound cannot be exercised because no code writes a revocation. The principal residual design risk is a reader treating the validity window as an enforcement boundary, which §5.4 and §5.5 exist to prevent.

**Recommended next action.** Re-run G2 against this document, asking the reviewer to test §4.3–§4.6 (the envelope, the assurance ladder, attenuation and the window), §5.2 (the check order and the two-function shape) and §4.8 (the vault change) hardest, since those four carry the new risk. Put D-1, D-2 and D-3 to the founder in parallel, because D-1 changes what "done" means for C-5 and D-2 changes write semantics. Do not open G3 until G2 re-checks C1–C12 and D-1/D-2 are answered.

**Founder approval required: Yes.** For D-1 (whether C-5 is built and at what assurance), D-2 (delegation supersession), D-3 (the policy constants), and at every later gate that touches the bannered migrations or any live database.

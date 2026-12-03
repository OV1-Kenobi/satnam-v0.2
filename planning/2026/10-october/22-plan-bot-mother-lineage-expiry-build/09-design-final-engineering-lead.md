---
type: plan
date: 2026-10-21
project: satnam-v0.2
status: awaiting-implementation
gate: G1c — final design revision before Implementation (G3)
role: engineering-lead
plan_id: 22-plan-bot-mother-lineage-expiry-build
supersedes: 05-design-revision-engineering-lead.md (in part — see §1.4)
governed_by: 08-founder-decisions-and-n424-dual-use-scope.md
tags: [bot-mother, spawn-log, lineage, expiry, delegated-authority, credential-envelope, device-custody, bunker, canonicalisation, migration-015, pin-gate, ntag424, dual-use, frostr, satnam-v0.2]
---

# Final Design — Bot-Mother lineage and expiry, D-1 to D-4 and C-6 (G1c)

**Work order:** `00-work-order.md` (12 acceptance criteria, §6).
**Founder decisions and N424 dual-use scope:** `08-founder-decisions-and-n424-dual-use-scope.md` — **governs** over the work order, over `04-founder-decisions-and-architecture-amendment.md`, and over `05-design-revision-engineering-lead.md` where they disagree.
**Security verdict this document closes against:** `06-security-design-verdict-g2b.md` — conditions K1–K11, findings SEC-G2-BM-20 to -37.
**Prior G2 conditions, not to be regressed:** `02-security-design-verdict.md` — C1–C12.
**Prior revision, revised here and not restarted:** `05-design-revision-engineering-lead.md` (933 lines, read in full).

**This document is design only.** No code was written. No file under `src/`, `netlify/`, `tests/` or `database/migrations/` was created or modified. No migration was created or applied. No database, relay, `.env` file or credential was contacted. No branch was created or switched and no commit was made. No banner is lifted or proposed to be lifted. No smart-card hardware is designed and the FROST card share is not designed — only its attachment seam is named (§7.11). The SQL below is DDL *intent* precise enough for G3 to implement without inventing decisions; it is not an artifact under `database/migrations/`. Commit SHAs created by this task: **none**.

**Checkpoint:** `checkpoint-engineering-lead-g1c-2026-10-21.md` in this folder, created before the first command and updated after verification.

---

## 1. What this document is, and the four decisions it implements

### 1.1 The decisions, and where each lands

| Decision | Answer | Where it is implemented here | What it costs |
|---|---|---|---|
| **D-1** | The fourth path: the credential carries `issuer_pubkey`; the server constructs the commitment over group, role, binding identity and binding expiry; the delegator signs those server-constructed bytes | §3 — new member, new commitment object, new two-phase write, new rung `issuer-bound` | One new action (`bot_authorize`), one new signature round trip, one new credential member |
| **D-2** | B: a partial unique index so only one credential is live per subject, plus a supersession marker distinguishing scheduled rotation from compromise replacement | §4 — `da_one_active_per_delegatee`, `superseded_by`, `superseded_at`, `revocation_reason`, and an atomic supersede-and-insert function in `015` | One SQL function in `015`; the first routine revocation writer in the repository |
| **D-3** | `W = 24 h` for identity status, explicitly not a money-plane control; grace only for renewal of an existing edge, never a first one | §5 — the three-plane table, the `not_after` clamp, `G = 7 d` renewal / `G = 0` first edge | None; policy constants in one module |
| **D-4** | Fix now: add `ots` to both hardcoded vault directory lists | §6 — two array literals, verified at `vault.ts:636` and `:1047` | Two words |

**C-6 (new scope)** is designed in §7: the N424 tags authorise event signing as well as payments, both PIN-protected, through one gate with two consumers — of which **one consumer is built here**, because §7.1 shows the other does not currently exist.

### 1.2 The sentence that governs the whole document

Every assurance statement in this document is derived by a verifier from evidence it can check, and never declared by the artefact being checked. Where the evidence is absent, the verifier says so and refuses; it never rounds up. That principle is why D-1 adds a rung instead of a flag, why C-6 refuses rather than skips when the card arm is missing, and why §8 publishes the digest composition as bytes rather than as a description.

### 1.3 What changed since `05`, in one list

1. **The assurance ladder is rebuilt** (§3.4, §9): `anchored` is deleted, `issuer-bound` is inserted, and `delegated` now requires the rung below it by construction. G2b's High finding SEC-G2-BM-21 cannot recur because the rung it exploited no longer exists.
2. **The digest composition is published in full with `prev_hash` in it** (§8), including the five domains, the exact member lists, and the version-agreement rule that removes the double version mechanism G2b flagged.
3. **`suspended` leaves the terminal vocabulary** (§9, K3), and the tombstone index becomes one-per-binding so a later revocation cannot write a second death.
4. **The card arm is added to the delegated path** (§7), with a token bound to the event the gate itself hashes, a mandatory counter store, and a fail-closed verifier seam.
5. **The PIN gate's own integrity is specified** (§7.8), because the founder's "PIN-protected" claim is only as strong as the attempt accounting behind it, and the present accounting is bypassable.
6. **The `ots` defect is fixed rather than recorded** (§6).
7. **Supersession is made atomic in the database** (§4.3), because a partial unique index and a two-statement client write cannot both be correct.

### 1.4 What of `05` survives

**Survives unchanged and is not restated here:** the `015` skeleton and its constraint style (§3.1–§3.3 of `05`), `created_at` as `text` under `se_created_at_shape`, `group_id ON DELETE RESTRICT`, the declared deletion refusal, the append-only trigger pattern, the four-step birth sequence, the completion-path five-field comparison, the sweep placement after all refusals, the unborn-binding exclusion, the two-function bunker shape, the typed-reason discipline, the per-member string grammars, the vault placement in `identities/`, the two-plane intersection rule, and the deferral table's structure.

**Replaced by this document:** the assurance ladder (§3.4 here), the digest formula (§8), the `not_after` derivation (§5.3), the tombstone terminal vocabulary and index (§9 K3), the credential member set (25 to 27 members, §8.5), the credential mint flow (§3.3), the delegated-path signature and sequence (§7.5–§7.6), the `ots` decision (§6), and the D-2 schema (§4).

**Where `05` and this document disagree, this document governs.** `01-design-engineering-lead.md` is superseded in full; it is cited only for the two enumerations this document adopts verbatim (the ten `spec` keys and the eleven row members), and those are restated in §8.4 so no implementer needs to open it.

### 1.5 The objective sentence, with its qualifier — performed, not asserted

G2b recorded that `05` claimed its objective sentence carried the qualifier while no such sentence existed (SEC-G2-BM-35). This document states the objective itself, so the claim is performed:

> **Objective.** Make Bot-Mother lineage provable from the four values a birth exports, and make leaf expiry visible at the decision point — and, **on the next successful write-touch in the group**, record each outstanding death as a tombstone, at most once per binding.

The conditional clause is the mechanism, not a hedge: a group that never writes again never tombstones, and the reconciliation query is what finds the gap (`05` §7.2, §11 Q2). The unqualified sentence at `01:25` — "every birth and every death lands in an append-only hash-chained record" — is **superseded by this sentence** and `01` is not to be read as governing on this point.

---

## 2. Corrections this pass makes, with evidence

These are the findings that changed the design. Each was checked against the file and line cited, in this session. Several correct my own prior revision or the founder's framing; that is the point of the section.

### 2.1 The token function is payload-generic — confirmed — but it has no consumer

`createOperationToken(operationPayload: Uint8Array, pin: string)` (`pin-gate.ts:176-182`) is exactly what the founder described: `HMAC-SHA256(key = argon2id(pin, cardUid), message = operationPayload)`. The payload is opaque to the function. **The founder's reading is correct.**

What the founder's framing does not carry, and what changes C-6's scope: **nothing calls it.** A repository-wide search over `src/`, `netlify/` and `tests/` returns three files — the definition (`pin-gate.ts:176`), a hook wrapper that re-exports it (`useNfc.tsx:235-243`), and the unit test (`tests/lib/nfc-pin-gate.test.ts:222-247`). No payment path, no messaging path, no signing path consumes a token. The hook's `createOperationToken` is exported (`useNfc.tsx:404`) and never called.

**Consequence.** "One gate, two consumers" is the correct *target*, and it is not a description of the tree. C-6 builds the **first** consumer. The payment consumer is deferred (§12) for the reason in 2.2, and C-6 must not be described as unifying two existing consumers.

### 2.2 The payment-side PIN is a different construction, and it is not payload-bound

`satnamd/src/lib/vault/pinGate.ts:23-25` delegates to `verifyPin(pin, bucketKey)` in `satnamd/src/lib/auth/pinVerifier.ts:48-89`, which is:

- **bcrypt**, not argon2id (`pinVerifier.ts:1`, `:73`);
- against **one global hash** — `config.pinHash`, i.e. `SATNAMD_PIN_HASH` (`pinVerifier.ts:6`, `:65`) — not a per-card verifier;
- a **6-digit** format gate (`pinVerifier.ts:68`), where the client gate accepts 4–8 (`pin-gate.ts:8`);
- returning `{ ok }`, with **no token and no payload binding** — it authorises a release, not a specific invoice, payee and amount;
- rate-limited by **in-memory** buckets (`pinVerifier.ts:21`, `:33-42`), so a daemon restart clears the lockout.

So the payment path has *a* PIN and *a* SUN check, and they are two independent gates over two different secrets. The client `pin-gate.ts` — the payload-bound token the founder wants to share — is not part of it.

**Consequence.** C-6's "one gate" is the **token construction** (domain-tagged payload, HMAC under a PIN-derived key, verified against a vault-held value), not a shared module across two repositories. Making the payment consumer use it would require `satnamd` to adopt `@noble/hashes` (it has none — `pinGate.ts:6-8` says so explicitly) or to reimplement HMAC, which is an S8/dependency decision and a second change-group. That is the deferral in §12, with its seam named.

### 2.3 The client-side SUN counter check is currently skipped in practice

`verifySUNMessage` enforces monotonicity only when a floor is available:

```ts
let known = lastKnownCounter;
if (known === undefined && this.counterStore) known = await this.counterStore.get(decoded.uid);
if (known !== undefined && decoded.counter <= known) return { valid: false, error: "Counter replay detected" };
```
(`ntag424.ts:239-247`)

`setCounterStore` (`ntag424.ts:133-135`) has **no caller anywhere in the tree** — I searched. And the only production `verifySUNMessage` call passes no `lastKnownCounter`: `proof-of-life.ts:263-266` supplies only the message and the key. Therefore `known === undefined` on every client verification and the replay branch never fires.

**Consequence.** The founder's requirement — "a fresh SUN from the same card verifying against the vault-held SUN key **with an advancing counter**" — is not met by the existing client code. C-6 must make the counter store mandatory and its absence a refusal (§7.9). This is a defect in the *existing* module, discovered here, and it is load-bearing for the new path.

Contrast, stated so the asymmetry is not mistaken for parity: the **server** payment path does enforce it, atomically — `verifySunActivation` loads the issuer key, parses the PICC data, checks the card is provisioned and `configured`, verifies the CMAC, then calls `advanceCounter`, and maps a `stale` result to `stale_replay` (`satnamd/src/lib/nfc/verifier.ts:36-48`). The client has nothing equivalent.

### 2.4 The PIN gate's only production call site uses a synthetic identity, not a card

`AuthPage.tsx:653-655`:

```ts
const uid = `vault:${derivedNpub}`; // software identity — card UID analogue
const gate = createPinGate(getVault(), uid);
await gate.setupPin(pin);
```

So the PIN is set up at registration under `vault:<npub>`, and there is no card in the flow. The PIN is therefore **not card-bound today**, and no SUN can be verified against a `vault:` uid.

**Consequence.** C-6 must require a real card UID, parsed from a verified SUN message, on the signing path (§7.4). The `vault:` uid remains valid for the pre-existing registration PIN and must not be accepted by the card verifier. Two different purposes, two different uids, stated in the design rather than left to convention.

### 2.5 The lockout is bypassable by reload, and the token path is an unaccounted oracle

Two defects in `verifyPin`, both verified by reading the code:

**Order of operations.** `verifyPin` tests the lockout **before** loading the persisted attempt state:

```ts
if (this.isLockedOut()) { this.state = 'locked_out'; return false; }   // :131-135
this.state = 'verifying';
await this._loadAttemptState();                                          // :138
```
(`pin-gate.ts:131-138`)

`isLockedOut` reads only the in-memory `attemptState` (`:187-193`), which is `{count:0, lockedUntil:0}` on a fresh instance. `_loadAttemptState` then reads the persisted record (`:301-313`) and **does not re-test the lockout**. So a new `PinGate` over a vault holding a future `lockedUntil` proceeds to verify. If the PIN is correct, `resetAttempts()` (`:146-150`) clears the lockout entirely.

**Consequence.** Reloading the page yields one fresh attempt per reload, without limit, at one argon2id derivation each (`m=65536, t=3, p=4` — `pin-gate.ts:64`). For a 4-digit PIN that is a few minutes of work, not a lockout. The lockout, as written, is a speed bump.

**The oracle.** `createOperationToken` never touches `attemptState` (`:176-182`). It derives the key from whatever PIN it is given and returns a token. A caller can test a guess by minting a token over a known payload and comparing — with no attempt counted, no lockout, and no rate limit.

**Consequence.** The "PIN-protected" property C-6 depends on is, today, an unlimited-guess oracle. §7.8 specifies the fix and its tests. This is not optional polish: a PIN gate with an unaccounted token path is not a factor.

### 2.6 The PIN gate's stored verifier is the same 32 bytes as the vault's NFC wrapping key

`PinGate._deriveVerifier` is `argon2id(utf8(pin), utf8(cardUid), {t:3, m:65536, p:4, dkLen:32})` (`pin-gate.ts:238-245`), and `_deriveKey` returns it unchanged (`:250-252`, with the comment "verifier IS the key").

`deriveNfcWrappingKey(pin, uid)` is `argon2id(utf8(pin), utf8(uid), {...ARGON2_PARAMS, dkLen:32})` (`vault.ts:423-428`), and the `'nfc'` unlock path uses that value **directly as the wrapping key** (`vault.ts:586-593`).

Same function, same salt, same parameters, same length. **The PIN gate's stored "verifier" and the vault's NFC wrapping key are byte-identical for the same `(pin, uid)`.**

**What this is and is not.** It is not an immediate break: to read the stored verifier you need the vault unlocked, which needs the master key, which the wrapping key unwraps — circular. It is a **key-reuse** defect: one secret serves as a key-encryption key and as a MAC key, so a compromise of either use is a compromise of both, and no domain separation exists between them. C-6 separates the token key from the wrapping key with a one-line derivation (§7.8, PIN-5) and leaves `deriveNfcWrappingKey` untouched, so the vault format does not change.

### 2.7 `verifyOperationSignature` proves self-consistency, not authorisation

`ntag424.ts:344-362` parses the signature field as JSON and reads `curve`, `publicKey` and `signature` **out of the same blob**:

```ts
envelope = JSON.parse(operation.signature);
...
return this.verifyP256Signature(operationHash, envelope.signature, envelope.publicKey);
```

The verification key travels inside the value being verified. Anyone can generate a keypair, sign the operation hash, and embed their own public key. **This function must never be used as an authorisation check**, and C-6 does not use it. It is recorded because a future reader will otherwise mistake an existing "verify" method for a gate.

### 2.8 Two implementations decode the SUN counter with opposite byte order

`ntag424.decodeSUNMessage` reads the 3-byte counter **little-endian**:

```ts
const counter = (ctrBytes[0] ?? 0) | ((ctrBytes[1] ?? 0) << 8) | ((ctrBytes[2] ?? 0) << 16);
```
(`ntag424.ts:319-322`)

`nfcIssuer.parseScanPayload` reads the same 3 bytes **big-endian**:

```ts
const ctr = Buffer.from(plain).readUIntBE(8, 3);
```
(`satnamd/src/lib/nfcIssuer.ts:55`)

Each side is internally monotonic, so neither side's replay check breaks. But the two floors are **not comparable**, and any future unification would silently mis-order them.

**`[REQUIRES VERIFICATION]`** — which byte order the NTAG424 SDM read counter uses on the wire. I have not read NXP AN12196 in this session and will not assert it from memory. C-6 is designed not to depend on cross-side comparability: the client keeps its own floor, the server keeps its own, and §7.9 states the cross-consumer replay bound that follows.

### 2.9 `014` has three objects, not two, and `015` must copy all three

`014_sign_event_audit_append_only.sql` creates a function (`:43-50`), a row trigger for `UPDATE OR DELETE` (`:62-66`) and a **statement-level `BEFORE TRUNCATE` trigger** (`:72-75`), because row triggers do not fire on `TRUNCATE` (`014:17-19`). The prior revision's phrase "the trigger pair is copied from `014:43-75`" is ambiguous about the third object. `015` copies **all three**; a chain that can be erased with one `TRUNCATE` is not append-only.

### 2.10 The two status vocabularies differ, and the credential must not conflate them

- `nostr_identity_bindings.status` is `active | suspended | revoked` (`010:156`).
- `delegated_authority.status` is `active | revoked | expired` (`010:220`). **There is no `suspended` delegation.**

So the credential's `binding_status` and `deleg_status` are different closed sets, and `05`'s table was right about that. What `05` did not say, and what matters for K3: a *binding* can be suspended reversibly, a *delegation* cannot.

### 2.11 `delegated_authority` has no reason column, and `idx_da_active` is not unique — confirmed

`010:211-224` defines `id, delegator_pubkey, delegatee_pubkey, delegation_token, allowed_kinds, created_before, relay_url, group_id, status, expires_at, created_at, revoked_at`. No `superseded_by`, no reason vocabulary. `010:266-267` is:

```sql
CREATE INDEX IF NOT EXISTS idx_da_active ON delegated_authority (group_id, delegatee_pubkey)
  WHERE status = 'active';
```

A plain partial index. Both facts are exactly as G2b recorded them, and §4 depends on both.

### 2.12 The vault getter returns seven fields, not eight

`getNip46Pairing` returns a literal of seven members (`vault.ts:876-884`), dropping `pairingSecret`, `declaredMethods` and `signEventKinds` from an interface of ten (`types.ts:92-141`). `05`'s §2.2 said "eight fields"; that was wrong and G2b recorded it. The consequence is unchanged and is what matters: **a pairing loaded through the vault has `declaredMethods === undefined` and `signEventKinds === undefined`, so the bunker's method and per-kind checks are skipped, not failed** (`bunker.ts:182`, `:190`).

**Consequence for C-6.** Once the delegated path is the signing path, the card arm would be its *only* effective per-client bound. §7.6 step 3m therefore refuses an undeclared pairing scope on that path. That is a deliberate tightening of the new path only; the five-argument path keeps its pinned behaviour.

### 2.13 The two remaining facts I re-verified rather than carried

`VaultDirectory` lists eight members and omits `settings` (`types.ts:71-79`), so it is documentation, not enforcement — `initialize` creates nine (`vault.ts:636`). And `storeNfcKey` builds `nfc/{cardUid}.{slot}` with **no validation of `cardUid`** (`vault.ts:829-840`), while `Vault.path` does not sanitise (`vault.ts:512-514`). Any card-derived identifier that reaches a path must be validated first; §7.4 does that.

---

## 3. D-1 implemented — the fourth path

### 3.1 What the credential now carries

Two members are added to the closed set (§8.5 for the full 27):

- **`issuer_pubkey`** — 64 lowercase hex or null. The key that signed the commitment. On a credential minted by this change-group it is the NIP-98-authenticated caller of the commit request, which the server also requires to equal the delegation's `delegator_pubkey` (`register-identity.ts:990` writes `delegator_pubkey: pubkey` from the authenticated caller) or, on the binding half, the birthing guardian/steward.
- **`seam_share_commitment`** — 64 lowercase hex or null. Reserved for the FROST verifying share of a card-held key share (§7.11). **Must be null in `cred_version: 1`; non-null is `authority-credential-malformed`.**

`issuer_signature` stays, but its meaning changes: it is no longer verified against `nip26_delegator_pubkey`, and it is no longer conditional on a NIP-26 token. That coupling — `05` §4.3.3's refusal of an `issuer_signature` without a verifying `nip26_signature` — is **removed**, because it is what made the fourth path impossible. Removing it does not weaken anything: the signature is now verified against its own key over bytes the server constructed, which is a stronger check than the one it replaces.

### 3.2 The commitment — exact members and bytes

The commitment is a **separate canonical object**, not the credential. It is what the issuer signs. It exists separately because the credential contains fields the server computes *after* the signature (statuses read at mint, `issued_at`, `cred_digest`) and fields the device may never see; signing the credential would require either a second round trip after minting or a post-signature mutation, and both are worse than one extra object.

Nine members, alphabetical (the canonical order), with the founder's four named first:

| Member | Type | Null? | Source | Why it is signed |
|---|---|---|---|---|
| `binding_expires_at` | ISO or null | yes | `nostr_identity_bindings.expires_at` | **D-1's fourth fact.** The death date the issuer is authorising |
| `binding_ref` | uuid | no | `nostr_identity_bindings.id` | **D-1's third fact.** Which identity row, not merely which pubkey |
| `commit_version` | int | no | `1` | Dispatch; must equal the tag version (§8.6) |
| `deleg_allowed_kinds` | int[] or null | yes | `delegated_authority.allowed_kinds` | **Extension** (below): what the delegation permits |
| `deleg_expires_at` | ISO or null | yes | `delegated_authority.expires_at` | **Extension**: when the delegation ends |
| `deleg_ref` | uuid or null | yes | `delegated_authority.id` | **Extension**: which delegation row |
| `group_id` | uuid | no | `nostr_identity_bindings.group_id` | **D-1's first fact.** The tenant |
| `role` | `adult` or `offspring` | no | `nostr_identity_bindings.role` | **D-1's second fact** |
| `subject_pubkey` | 64-hex | no | `nostr_identity_bindings.pubkey` | The key being authorised; without it the signature authorises nobody in particular |

**The extension, declared rather than smuggled.** D-1 names four facts: group, role, binding identity, binding expiry. This design adds the three delegation facts (`deleg_ref`, `deleg_allowed_kinds`, `deleg_expires_at`) when `deleg_ref` is non-null, for one reason: `deleg_allowed_kinds` is the field that determines **what may be signed**, and a signature that does not cover it would let a credential carry any kind list under a valid issuer signature. An issuer signature that covers the binding but not the scope would be an assurance rung that certifies the wrong thing. **This is a founder-visible refinement of D-1's wording, not a silent one**, and it is flagged in §17 as a confirmation item. If the founder prefers the literal four, the rung must be renamed and described as "binding facts only", and `delegated` must then require the NIP-26 token for scope — which is where the design already is at `delegated`.

**The bytes:**

```
commitment_digest = lowercase_hex(
  SHA-256(
    domain_tag("authority-commitment", commit_version)
    || utf8( canonical_json(commitment) )
  )
)

issuer_signature = schnorr_sign(issuer_sk, commitment_digest)      // BIP-340, 64 bytes
```

`domain_tag` and `canonical_json` are defined once, in §8.2–§8.3. The digest is 32 bytes and the signature is over the **digest**, not over the raw canonical bytes — that is the BIP-340 convention already used by this repository (`nip26/verify.ts:149-158` hashes the token string and signs the hash), and it keeps the signing call identical in shape to the one the codebase already uses.

`issuer_pubkey` is **not** inside the commitment. A signature does not need to name its own verification key; the credential carries it. What this costs is stated in §3.5.

### 3.3 The two-phase write

The prior revision minted the credential inside the `bot_bind` / `bot_delegate` response. D-1 makes that impossible: the server cannot embed a signature it does not yet have. The flow becomes two phases, and the second phase is **one new action**.

**Phase 1 — prepare (existing actions, widened responses).**

`bot_bind` and `bot_delegate` do everything they do today, and then:

1. build the commitment from the rows they just wrote (the delegation `id` is already read back at `register-identity.ts:1000-1001`; the binding `id` is available from the insert);
2. compute `commitment_digest` with the leaf canonicaliser;
3. return `{ …, commitment, commitment_digest, commitment_version: 1 }` alongside the four birth-proof values (`spawn_seq`, `spawn_row_hash`, `parent_row_hash`, `genesis_row_hash` — `05` §7.1).

**No credential is returned in phase 1**, because none exists yet. The binding is nevertheless complete: the birth row is written, the binding is `active`, and the grant exists. **A subject with no credential cannot sign** (3a, §7.6), which is the correct fail-closed state.

**Phase 2 — commit (new action `bot_authorize`).**

Request: `{ action: 'bot_authorize', group_id, subject_pubkey, delegation_id?, commitment_digest, issuer_signature }`.

Server, in order, before any write:

1. **NIP-98** — the shared gate at `register-identity.ts:439-445`; `pubkey` is the authenticated caller. (S10 is satisfied because the action lives in a function that already verifies NIP-98.)
2. **Authorisation** — `requireActiveGuardianOrSteward(supabase, group_id, pubkey)` (`register-identity.ts:335-361`, used by every bot write at `:806-809`, `:967-970`). A caller who is not an active guardian or steward of that exact group gets `403` with no row content.
3. **Load the rows** — the binding by `(pubkey, group_id)`; the delegation by `id` **and** `group_id` (never by id alone: a cross-tenant id must not resolve).
4. **Recompute the commitment** from those rows with the same function phase 1 used. **The server never verifies bytes the client supplied.** The client supplies a signature and a digest; the server recomputes the digest and refuses a mismatch with `409` (`commitment-stale`). This is what makes the artefact "a signature, not a policy".
5. **Require `pubkey === issuer_pubkey`**, where `issuer_pubkey` is the recomputed commitment's issuer — i.e. the delegation's `delegator_pubkey` on the delegation half, or the authenticated birthing authority on the binding half. A caller cannot commit a credential naming somebody else as issuer.
6. **Verify the signature** over `commitment_digest` against `issuer_pubkey`. Invalid → `400` (`issuer-signature-invalid`), no write, no credential.
7. **Refuse a dead subject or a dead delegation** — the binding must be `active` and unexpired, the delegation (when present) `active` and unexpired. Minting a credential for a dead row would create a credential whose only possible verdict is a refusal; refusing here is cheaper and gives a truthful error.
8. **Mint** — assemble the 27 members (§8.5) with `issued_at` = server clock, `not_after` = the clamp of §5.3, statuses as read now, `issuer_pubkey` and `issuer_signature` as verified, every `seam_*` null. Compute `cred_digest` (§8.2). Return `{ authority_credential, authority_digest, issued_at, not_after }`.
9. **No new table, no stored nonce.** The digest is recomputed from rows, so a replayed commit produces a credential with a later `issued_at` and the same authority — which is idempotent in effect and harmless. Replay across subjects or groups is impossible because the commitment names both.

**Why a new action is acceptable under S9.** `check-invariants.mjs:253-262` counts files at the top level of `netlify/functions`; an action inside `register-identity.ts` adds none. The action allowlist at `register-identity.ts:484-487` gains one string. This is the sanctioned extension mechanism, and the code says so in its own comment at `:472`.

### 3.4 The assurance rung: `issuer-bound`

The ladder becomes **three rungs on one axis**, and the word `anchored` is deleted (§9, K2).

| Rung | What the verifier must be able to prove | What it does **not** prove |
|---|---|---|
| `self` | the record parses; the fields are internally consistent; the digest matches (integrity at rest) | nothing about who authorised anything |
| `issuer-bound` | `issuer_pubkey` is non-null and **differs from `subject_pubkey`**; `issuer_signature` verifies under it over the recomputed `commitment_digest` | what the subject may sign (kinds/time) — there is no token; that the issuer was authorised to delegate — there is no chain; that the issuer is the delegator of record — that needs the row (§3.5) |
| `delegated` | everything `issuer-bound` requires, **plus** `nip26_*` non-null, the token verifying against `subject_pubkey`, a strict conditions parse, `issuer_pubkey === nip26_delegator_pubkey`, and the cross-plane consistency of `05` §4.4.3 | that the issuer's own authority is valid — one hop is one hop; that the credential is current — that is the window |

**Why `issuer-bound` is above `self`.** At `self`, the only thing a third party learns is that the fields parse. At `issuer-bound`, a specific key has made a non-repudiable statement about *this* subject, *this* group, *this* role, *this* binding identity, *this* binding expiry, and (by the extension) *this* delegation scope. That is a real authority claim, checkable offline with no server and no relay. It is the first rung in this design that says anything about authorisation at all.

**Why it is not `delegated` in the NIP-26 sense.** `delegated` in this repository means a NIP-26 token exists, is well-formed, verifies, and attenuates (`05` §4.3.3, §4.4.2). `issuer-bound` carries no token: it cannot constrain kinds or time, it cannot be checked by a standard NIP-26 verifier, and it cannot be composed into a chain. It proves *who said what about whom*, not *what may be signed*. Calling it `delegated` would be the exact inflation this ladder exists to prevent.

**The dependency is structural, not documentary.** `delegated` is defined as "`issuer-bound` **plus** the token arms". The verifier computes `issuer-bound` first and returns `delegated` only if that succeeded, so a credential with no issuer signature can never reach `delegated`, whatever its token says. G2b's finding — a rung above `delegated` awarded without `delegated` — is not mitigated here; the rung is gone.

**The self-signature rule.** If `issuer_pubkey === subject_pubkey`, the verdict is **`self`**, not `issuer-bound`. A key signing a statement about its own authority proves integrity and nothing about authority. This is not a corner case: a root adult binding itself produces exactly this shape, and reporting `issuer-bound` for it would be the same inflation in a new place.

### 3.5 What the issuer signature does not prove — exhaustively

1. **That the issuer was authorised to issue.** A chain is needed; multi-hop is deferred (§12). A one-hop credential proves one hop.
2. **That the issuer is the delegator of record.** Offline, `issuer_pubkey` is just a key. The link `issuer_pubkey == delegated_authority.delegator_pubkey` is checked by the **server** at mint (step 5) and by a **peer with the row**. A peer without the row learns "key K asserted these facts", not "K was the delegator". This is the same shape as the `deleg_ref` ↔ `subject_pubkey` limit G2b recorded, and it is stated rather than papered over.
3. **What the subject may sign.** No token, no kinds, no time bound. `deleg_allowed_kinds` is *signed*, but it is the delegation row's list as the server read it; it is not a cryptographic constraint the issuer imposed. At `delegated` the token supplies that; at `issuer-bound` it does not exist.
4. **That the subject is present now.** No challenge-response on the vault path. C-6's card arm is the closest thing in this change-group, and it is a per-event authorisation, not a proof of presence to a third party (§7.10).
5. **That the credential is current.** The window bounds that (§5).
6. **Anything about value.** No signature here authorises a payment (`05` §6.2, unchanged).

### 3.6 Why this does not reverse the token refusal

The refusal is recorded at `register-identity.ts:918-934` and `binding-payload.ts:17-21`: a client-supplied delegation token is refused because nothing validates it and because `delegated_authority.delegation_token` is a column a future signer may read as delegation proof. **Nothing here changes that.** `delegation_token` stays `NULL` on every write path; no token is accepted, stored, parsed or trusted.

The artefact D-1 creates is different in kind: the client contributes **a signature over bytes the server constructed from rows the server wrote**, and the server verifies it before storing. It is not a policy, it cannot name its own scope, and it cannot be replayed for another subject or group. The refusal was aimed at *client-chosen content*; this is a client-affixed signature on *server-chosen content*. G2b's §7 made exactly this distinction, and this design adopts it.

---

## 4. D-2 implemented — supersession

### 4.1 The index

```sql
-- 015: replace the non-unique partial index from 010:266-267.
DROP INDEX IF EXISTS idx_da_active;

CREATE UNIQUE INDEX IF NOT EXISTS da_one_active_per_delegatee
  ON delegated_authority (group_id, delegatee_pubkey)
  WHERE status = 'active';

COMMENT ON INDEX da_one_active_per_delegatee IS
  'At most one live delegation per (group, delegatee). Converts the resolver choice
   that SEC-G2-BM-02 recorded from a write-path convention into a database fact.
   Any writer - this function, satnamd, or an operator with SQL - is subject to it.';
```

`DROP INDEX` is safe because `010` is bannered and unapplied (`010:2`); there is no environment in which the old index exists and `015` does not. If `010` were ever applied before `015`, the drop is still correct — it removes an index that permitted the ambiguity.

**The guarantee this buys.** G2b's first incompleteness: "the guarantee is a write-path convention unless the schema enforces it". It is now a fact.

### 4.2 The markers

```sql
ALTER TABLE delegated_authority
  ADD COLUMN superseded_by      uuid REFERENCES delegated_authority(id) ON DELETE SET NULL,
  ADD COLUMN superseded_at      timestamptz,
  ADD COLUMN revocation_reason  text;

ALTER TABLE delegated_authority
  ADD CONSTRAINT da_revocation_reason_vocab
  CHECK (revocation_reason IS NULL
         OR revocation_reason IN ('superseded','compromised','withdrawn'));

-- A supersession is a replacement, and only a replacement carries a successor.
ALTER TABLE delegated_authority
  ADD CONSTRAINT da_superseded_by_iff_superseded
  CHECK ((revocation_reason = 'superseded') = (superseded_by IS NOT NULL));

-- The two supersession columns move together.
ALTER TABLE delegated_authority
  ADD CONSTRAINT da_superseded_at_iff_superseded_by
  CHECK ((superseded_by IS NULL) = (superseded_at IS NULL));

ALTER TABLE delegated_authority
  ADD CONSTRAINT da_no_self_supersession
  CHECK (superseded_by IS NULL OR superseded_by <> id);

ALTER TABLE delegated_authority
  ADD CONSTRAINT da_superseded_after_creation
  CHECK (superseded_at IS NULL OR superseded_at >= created_at);

-- 010:257-259 permits a null revoked_at on a revoked row. Tighten it: the
-- revocation writer must record when.
ALTER TABLE delegated_authority
  ADD CONSTRAINT da_revoked_at_required
  CHECK (status <> 'revoked' OR revoked_at IS NOT NULL);

-- A reason without a revocation is a contradiction.
ALTER TABLE delegated_authority
  ADD CONSTRAINT da_reason_requires_revoked
  CHECK (revocation_reason IS NULL OR status = 'revoked');
```

**The distinction D-2 asks for, stated as a rule:**

- **Scheduled rotation** — the old row gets `status='revoked'`, `revoked_at=now()`, `revocation_reason='superseded'`, `superseded_by=<new id>`, `superseded_at=now()`. A later investigation reads "replaced by X at T".
- **Compromise replacement** — the old row gets `status='revoked'`, `revoked_at=now()`, `revocation_reason='compromised'`, `superseded_by=NULL`, `superseded_at=NULL`. The new delegation is a **separate insert** that replaces nothing, and the absence of a successor is the marker that this was not a rotation.
- **Withdrawal** — `revocation_reason='withdrawn'`, no successor. The operator ended the authority without replacing it.

`revocation_reason` is **required when a supersession occurs and absent when there is no prior active row**. No default: a default of `'superseded'` would let a compromise be recorded as routine, and a default of `'compromised'` would turn every rotation into an incident. The operator must choose, and the request refuses without it (§4.4).

### 4.3 Why the write must be atomic, and the function that makes it so

The partial unique index and a two-statement PostgREST write cannot both be correct:

- revoke-then-insert: if the insert fails, the old authority is already revoked and the subject has none — a fail-closed but destructive outcome;
- insert-then-revoke: the unique index refuses the insert while the old row is `active`;
- a compensating rollback: a window in which the authority is live when it should not be, plus a second failure mode.

The only correct construction is one transaction. `015` therefore adds one function, `SECURITY INVOKER` (default), `SET search_path = public` (the `014:46` pattern), returning the new delegation id:

```sql
CREATE OR REPLACE FUNCTION da_supersede_and_insert(
  p_group_id        uuid,
  p_delegator       text,
  p_delegatee       text,
  p_allowed_kinds   int[],
  p_expires_at      timestamptz,
  p_relay_url       text,
  p_reason          text          -- 'superseded' | 'compromised' | 'withdrawn'
) RETURNS uuid
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_new_id uuid := gen_random_uuid();
  v_old_id uuid;
BEGIN
  IF p_reason IS NULL OR p_reason NOT IN ('superseded','compromised','withdrawn') THEN
    RAISE EXCEPTION 'da_supersede_and_insert: reason is required'
      USING ERRCODE = 'check_violation';
  END IF;

  SELECT id INTO v_old_id
    FROM delegated_authority
   WHERE group_id = p_group_id AND delegatee_pubkey = p_delegatee AND status = 'active'
   FOR UPDATE;

  IF v_old_id IS NOT NULL THEN
    UPDATE delegated_authority
       SET status = 'revoked',
           revoked_at = now(),
           revocation_reason = p_reason,
           superseded_by = CASE WHEN p_reason = 'superseded' THEN v_new_id ELSE NULL END,
           superseded_at = CASE WHEN p_reason = 'superseded' THEN now()    ELSE NULL END
     WHERE id = v_old_id;
  ELSIF p_reason <> 'superseded' THEN
    -- A first delegation has nothing to replace; a compromise marker with no
    -- prior row is a caller error, not a silent no-op.
    RAISE EXCEPTION 'da_supersede_and_insert: % requires an existing active delegation', p_reason
      USING ERRCODE = 'check_violation';
  END IF;

  INSERT INTO delegated_authority
    (id, delegator_pubkey, delegatee_pubkey, delegation_token, allowed_kinds,
     group_id, status, expires_at, relay_url)
  VALUES
    (v_new_id, p_delegator, p_delegatee, NULL, p_allowed_kinds,
     p_group_id, 'active', p_expires_at, p_relay_url);

  RETURN v_new_id;
END;
$$;
```

Notes an implementer must not "improve":

- `FOR UPDATE` serialises two concurrent supersessions for one delegatee; without it, both read the same old row and the second `UPDATE` writes a `superseded_by` pointing at a row that is itself superseded.
- `delegation_token` is `NULL` unconditionally, matching `register-identity.ts:993`.
- The `p_reason <> 'superseded'` branch is what makes a compromise marker meaningful: it can only be written against a live authority.
- `SECURITY INVOKER` matters. A `SECURITY DEFINER` function would run as its owner and bypass RLS; the table is service-role-only (`010:385-426`) and the caller already holds that role, so invoker rights are correct and the function adds no privilege.

### 4.4 The write path

`bot_delegate` (`register-identity.ts:900-1010`) changes as follows:

1. validate as today (`:912-965`), including `allowed_kinds` non-empty and the expiry rule;
2. require `replacement_reason` when an active delegation exists for `(group_id, delegatee_pubkey)`; absent → `400` (`replacement-reason-required`); present with no prior active row and not `'superseded'` → `400`;
3. **refuse a dead delegatee before the write** — select `status, expires_at`, not only `id` (`:973-978`), and refuse `suspended`, `revoked`, expired (`05` §7.4, C5);
4. run the sweep (`05` §7.2, after all refusals);
5. call `da_supersede_and_insert(...)` — **one** statement from the function's point of view, one transaction on the server;
6. build the commitment (§3.3 phase 1) and return it.

**The mint refuses rather than chooses.** If the function is ever bypassed, or the index dropped, and the commit path finds more than one `active` row for the subject's `(group_id, delegatee_pubkey)`, `bot_authorize` refuses with `409` (`ambiguous-delegation`) and writes nothing. G2b's third incompleteness is closed by a fail-closed read, not by a "newest wins" rule.

### 4.5 What this changes that the founder should see

**This is the first routine revocation writer in the repository.** G2b §6 established that nothing in `src/` or `netlify/` writes `status='revoked'` on a binding or delegation, and `05` §2.4 re-verified it. After this change, `'revoked'` becomes a value the system produces on a path whose ordinary meaning is "replaced". Two consequences:

1. **The reason vocabulary is load-bearing, not decoration.** Without it, every routine rotation and every compromise look identical in the row, which is precisely what D-2 was raised to prevent.
2. **`deleg_status` in a credential is still just `active|revoked|expired`.** A superseded delegation reads as `revoked` to the device, which is correct for the device's decision (refuse) and insufficient for an investigation (which reads the row). The credential does not carry the reason, because a credential is minted only from an `active` row and therefore never has one. That asymmetry is deliberate.

**And the window still governs.** A device that holds a credential naming the superseded `deleg_ref` continues to accept it until `not_after`, because the credential says `deleg_status: 'active'` — the status as of issuance. Supersession does not reach a device; the window does (§5). K10's fourth test is restated in §9 to say exactly this rather than claiming an immediate offline revocation the mechanism cannot deliver.

---

## 5. D-3 implemented — the constants

### 5.1 `W = 24 h`, and the sentence that must appear wherever it is used

`W = 24 h`. Refresh at `W/2 = 12 h`. The credential's `not_after` is `issued_at + W` before clamping.

**`W` is not a money-plane control.** It bounds how long a **revoked sub-key can keep signing non-value events** on a device that has not refreshed. It does not bound, and must never be described as bounding, the value plane: the money plane fails closed with no grace and is enforced by `satnamd` against its own twenty-minute capability (`05` §6.2, unchanged; `04:102`). The failure `W` admits is bounded to kinds 1, 4, 42 and their peers.

**And it is not yet exercised.** No code writes a revocation today (§4.5 changes that only for delegations), so the window's status half has no producer until `015` is applied and `bot_delegate` runs. The window is a design property whose first measurable instance is the first supersession.

### 5.2 The three planes, and where grace does and does not apply

| | Bunker (device, signing) | `satnamd` (value) | Peer attestation (social) |
|---|---|---|---|
| What it decides | may this subject sign this event, now | may this payment be released | may I build a trust edge on this credential |
| Freshness failure | **refuse** — `not_after` past is `authority-credential-expired` | **refuse**, no grace (`04:54`) | accept inside `G` and record the staleness |
| Grace | **none** | **none** | `G = 7 d` **for renewal of an existing edge**; `G = 0` for a first edge |
| Why | a stale credential's other claims are untrustworthy | lost value is irreversible | refusing a real in-person meeting is the worse error — **but only when there is already an edge to maintain** |

**D-3's second sentence, implemented as a rule:** grace applies **only** to renewal of an existing trust edge and **never** to a first one. Operationally: the verifier may apply `G` only when it already holds a prior attestation from the same subject naming the same `binding_ref`; with no prior edge, `G = 0` and a credential past `not_after` is refused. The stale marker is recorded in both cases.

**And `G` has no consumer in this change-group.** The bunker applies no grace, the payment plane applies none, and the ceremony/attestation path that would apply it is deferred (§12). `G` is named, bounded and *unused*, and that is stated so a reader does not infer a grace window on the signing path. `05` §4.7's table is otherwise unchanged.

### 5.3 The `not_after` derivation, corrected

`05` §4.6.1 had `not_after = min(issued_at + W, issued_at + 10y)`. The ten-year term can never be the minimum, and step 6 of the verifier refused `not_after > issued_at + W` anyway — a constraint that cannot fire, which G2b recorded as SEC-G2-BM-27.

**Replaced by the clamp that matters:**

```
not_after = min(
  issued_at + W,
  binding_expires_at  (when non-null),
  deleg_expires_at    (when non-null)
)
```

`not_after` is therefore never later than either death date, so a credential can no longer describe itself as valid after the authority it carries has ended. The verifier **also** checks the inequality (`not_after <= binding_expires_at`, `not_after <= deleg_expires_at`) and refuses `authority-credential-malformed` on violation, because a mint is not the only way a record can be written. The ten-year term is deleted; the `validateDelegationExpiry` ten-year horizon (`register-identity.ts:321-324`) still bounds the *input* expiry, which is where it belongs.

**Consequence to state:** an offspring whose `expires_at` is four hours away gets a credential with four hours of validity, not twenty-four. That is correct and is the whole point of the clamp.

---

## 6. D-4 implemented — the vault `ots` fix

### 6.1 Verified, at the lines the founder cited

- `vault.ts:636` — `initialize` creates `['identities','frost','nwc','nfc','nip46','agents','cashu','sig4sats','settings']`. **No `ots`.**
- `vault.ts:1047` — `exportEncryptedBackup` iterates the identical nine-element literal. **No `ots`.**
- `vault.ts:1005` — `storeOtsReceipt` writes `this.path('ots', ...)`, after validating the event id as 64-hex at `:998-1000`.
- `vault.ts:1015` — `getOtsReceipt` reads the same path, returning `null` on `IdentityNotFound` (`:1018-1020`).
- `types.ts:582-591` — the two `VaultOps` methods are documented as storing at `vault/ots/{eventId}`.
- `types.ts:597-599` — the backup is documented as "an encrypted backup of the **entire** vault contents".

So the defect is exactly as described: receipts are written, readable, and silently excluded from backup, while the backup promises completeness.

### 6.2 The change

Both literals gain `'ots'`:

```ts
// vault.ts:636 and vault.ts:1047 — identical lists, both gain one element
const dirs = ['identities', 'frost', 'nwc', 'nfc', 'nip46', 'agents', 'cashu', 'sig4sats', 'settings', 'ots'];
```

Two words, one file, no new function, no new dependency, no migration. `initialize` will create an empty `ots/` with a `.keep` sentinel (`vault.ts:639-642`), which the export skips (`:1051`) — harmless. `exportEncryptedBackup` will re-encrypt each receipt under a fresh nonce like every other entry (`:1055-1058`).

### 6.3 Why it rides in this change-group

The credential's anchor seam (`seam_anchor`, deferred) will reference kind:1040 events "carrying whatever OTS proofs they need for their attestation chains" (`08:26`). A receipt is the local proof that an anchor exists. If a device is restored from backup, the anchor event may be re-fetchable by id, but the proof is gone — and it is gone silently, while the backup promised it would not be. Building the seam on data the vault already fails to carry would be building on a known hole.

This is a **pre-existing defect fix**, not new scope: the code is wrong today, the fix is two array elements, and it is carried here because the credential depends on the data. It is not a licence to fix every adjacent vault defect (§6.4).

### 6.4 Adjacent defects recorded and **not** fixed here

- `VaultDirectory` (`types.ts:71-79`) omits `settings` and will still omit `ots`. It is documentation, not enforcement, and `05` §4.8.2 already decided to treat it as documentation. Adding `ots` there too is optional and harmless; **the design requires the two runtime lists, not the type**, and says so.
- `storeNfcKey` does not validate `cardUid` (`vault.ts:829-840`). C-6 validates before it reaches the path (§7.4); changing `storeNfcKey` itself would touch every existing caller and is out of scope.
- `_persistAttemptState` writes a truncated JSON blob into the `k1` slot that nothing reads (`pin-gate.ts:285-292`). Dead write, no security effect; §7.8 replaces the attempt-state record's shape and removes it.

---

## 7. C-6 — the dual-use PIN gate

### 7.1 What exists, verified, and the gap the founder described

| Piece | Where | State |
|---|---|---|
| **Payment SUN verification (server)** | `satnamd/src/lib/nfcIssuer.ts` (123 lines): `IssuerKey` 16 B to card key to `K0`-`K4` via AES-CMAC (`:21-32`); `K1` decrypts PICC data (`:43-57`); `K2` verifies the SUN MAC (`:59-73`); `parseScanPayload` extracts the counter (`:55`) | **Real and fail-closed.** `verifier.ts:36-48` adds provisioned/`configured` checks and an **atomic** `advanceCounter`, mapping `stale` to `stale_replay` |
| **Payment PIN (server)** | `satnamd/src/lib/vault/pinGate.ts` (29) to `auth/pinVerifier.ts` (97) | **Real, but a different construction**: bcrypt, one global hash, 6 digits, in-memory buckets, **no payload binding** (§2.2) |
| **PIN gate + operation token (client)** | `src/lib/nfc/pin-gate.ts` (349): argon2id per card (`:238-245`), HMAC token over an arbitrary payload (`:176-182`), lockout (`:131-166`), attempt persistence (`:282-313`) | **Exists. Zero consumers** (§2.1). Lockout bypassable and token path unaccounted (§2.5) |
| **PIN hashing (client, second implementation)** | `src/lib/nfc/ntag424.ts`: `hashPIN` PBKDF2-SHA256/100k with a random salt (`:152-176`), `verifyPIN` constant-time (`:181-219`), `pinHash` field on the card config (`:37`) | **A second, incompatible PIN construction.** Different KDF, different salt, different output use. Not used by the gate |
| **SUN verification (client)** | `src/lib/nfc/ntag424.ts:231-274` | **Exists. Counter check skipped in practice** (§2.3) |
| **Signing-side NFC/PIN path** | — | **Absent.** The bunker imports only `presence.js` and `vault/types.js` (`bunker.ts:28-40`) and holds no card, no PIN and no SUN reference |

**The gap is exactly as the founder described:** the components exist on the payment path and are absent on the signing path, and nothing unifies them. What the founder's framing understates is that the payment path's PIN is not the payload-bound gate — so "one gate, two consumers" is a construction to build, not a wiring of two existing consumers (§2.1, §2.2).

### 7.2 The direction, stated precisely

**One gate, two consumers** means: **one token construction** — a domain-tagged canonical payload, HMAC-SHA256 under a key derived from the PIN, verified against a vault-held value, bound to the operation it authorises — used by two callers with different payloads:

- **payment payload**: invoice, payee, amount (`08:62`);
- **signing payload**: the event hash and the event kind (`08:62`).

**In this change-group only the signing consumer is built**, because the payment consumer does not exist and building it means changing `satnamd`'s PIN construction and adding a hash dependency there (§12). C-6 therefore delivers: the token construction, the signing consumer, the card arm, and the PIN-path integrity that makes either consumer meaningful.

### 7.3 The card authorisation payload and the token

The payload is built by the **gate**, from values it has itself derived or parsed — not from a caller-supplied digest. That is the difference between binding a token to an event and binding it to a claim about an event.

```
card_authz_payload = domain_tag("card-authz", token_version)
                  || utf8( canonical_json({
                       card_uid:       <lowercase hex, 8..16 chars, parsed from the SUN message>,
                       event_hash:     <64 lowercase hex, computed by the gate from the signing request>,
                       kind:           <integer, the signing request's kind>,
                       operation:      "sign_event",
                       subject_pubkey: <64 lowercase hex, the key that will sign>,
                       sun_counter:    <integer, parsed from the SUN message>,
                       token_version:  1
                     }) )

operation_token = lowercase_hex( HMAC-SHA256( ceremony_key, card_authz_payload ) )
```

`ceremony_key` is defined in §7.8 (PIN-5). `event_hash` is the **NIP-01 event id** the gate computes from the signing request:

```
event_hash = lowercase_hex( SHA-256( utf8( JSON.stringify([
  0, signing_subject_pubkey, created_at, kind, tags, content
]) ) ) )
```

This is the standard NIP-01 serialisation, and it is the same value the signing step will produce as the event's `id`. **The gate never accepts an `event_hash` as an input parameter.** If it did, a caller could present a token minted over event A and a claim that it is event B; with the gate computing the id from the event it is about to authorise, the token must match the event.

**Why `sun_counter` and `card_uid` are in the payload.** They bind the token to *this tap*. A token captured from one ceremony cannot be paired with a different SUN message, because the parsed counter and uid would differ and the HMAC would not verify. This is what makes the token single-use in combination with the counter floor (§7.9) without a separate nonce ledger.

**Why `subject_pubkey` is in the payload.** A device holding several sub-keys must not be able to reuse a token minted for one subject on another. The credential already binds subject to key; the token binds the ceremony to the same subject.

**Why the domain tag.** A payment token and a signing token over coincidentally identical JSON must not be interchangeable. The tag is the separator, and it is the same mechanism as §8.2 — one rule, five domains.

### 7.4 The `CardAuthorization` value and the verifier seam

```ts
/** What the UI hands to the gate after a tap. It carries the SUN message verbatim
 *  and the token; it does NOT carry a parsed uid, counter or event hash, because
 *  every one of those is derived by the verifier from the message and the request. */
export interface CardAuthorization {
  /** Exactly as the reader produced it: "?uid=<hex>&ctr=<hex>&cmac=<hex>". */
  readonly sun_message: string;
  /** 64 lowercase hex: HMAC-SHA256(ceremony_key, card_authz_payload). */
  readonly operation_token: string;
}

export type CardAuthorizationFailure =
  | 'card-sun-invalid'
  | 'card-counter-stale'
  | 'card-token-invalid'
  | 'card-verifier-unavailable';

/** Injected into the delegated path so bunker.ts stays free of key material
 *  (its module header's LINT INVARIANT, bunker.ts:17-21). */
export interface CardAuthorizationVerifier {
  verify(input: {
    readonly card_authorization: CardAuthorization;
    readonly signing_request: SigningRequest;
    readonly subject_pubkey: string;
  }): Promise<{ ok: true } | { ok: false; reason: CardAuthorizationFailure }>;
}

export interface SigningRequest {
  readonly kind: number;
  readonly created_at: number;
  readonly tags: readonly (readonly string[])[];
  readonly content: string;
}
```

The verifier's implementation (new module, §11) does, in order:

1. **Strict-parse the SUN message.** Exactly three query parameters `uid`, `ctr`, `cmac`; no duplicates, no extras; `uid` matches `^[0-9a-f]{8,16}$`, `ctr` `^[0-9a-f]{6}$`, `cmac` `^[0-9a-f]{16}$`. The existing `decodeSUNMessage` is **not** reused: it accepts `UID`/`CTR`/`CMAC` aliases, defaults a missing counter to `"000000"`, and ignores unknown parameters (`ntag424.ts:304-330`). A lenient parser in an authorisation path is malleability, and the strict parser is cheaper than reasoning about it.
2. **Load the SUN key** from `nfc/{card_uid}.k2` — the convention `proof-of-life.ts:251` already uses. Absent, `card-sun-invalid`.
3. **Verify the CMAC and advance the counter** through the mandatory store of §7.9. CMAC failure, `card-sun-invalid`; counter not advancing, `card-counter-stale`.
4. **Compute `event_hash`** from `signing_request` and `subject_pubkey` (§7.3).
5. **Rebuild the payload** and call `pinGate.verifyOperationToken(payload, token)`. False, `card-token-invalid`. No live ceremony key, or gate locked out, `card-verifier-unavailable`.
6. Return `{ ok: true }`.

**The `vault:` uid is rejected here.** A `card_uid` that is not hex — including the `vault:<npub>` synthetic uid used at registration (`AuthPage.tsx:653`) — fails step 1. The registration PIN remains valid for its own purpose and cannot be presented as a card authorisation.

### 7.5 The delegated signature

```ts
/**
 * The delegated decision point. Every argument is required; there is no
 * optional parameter and no default. A five-argument call does not compile.
 */
export async function authorizeDelegatedRequest(
  pairing: Nip46PairingState,
  authorPubkey: string,
  presenceList: string[],
  requestedMethod: string,
  signingRequest: SigningRequest,
  authority: DelegatedAuthority,
  cardVerifier: CardAuthorizationVerifier,
): Promise<{ authorized: true }>;

export interface DelegatedAuthority {
  readonly signing_subject_pubkey: string;
  readonly credential: AuthorityCredential | null;
  readonly card_authorization: CardAuthorization | null;
}
```

Two deliberate differences from `05` §5.1:

- **`requestedKinds: number[]` is gone from the delegated path.** The function takes **one** signing request. The `[0]`-only defect G2b recorded (SEC-G2-BM-32) and the empty-array hole are **unrepresentable** on this path rather than checked — the same construction C1's principle asks for, applied to the array. `authorizeRequest` keeps its five-argument shape and its pinned empty-array behaviour (`tests/lib/nip46-bunker.test.ts:264-269`).
- **The credential, the subject and the card authorisation travel in one bundle.** This keeps the arity at seven, keeps `@ts-expect-error` meaningful, and makes "you cannot call the delegated path without supplying the card arm" a property of the type: `card_authorization` is required, and `null` is a typed refusal.

### 7.6 The sequence, exactly

**Shared with `authorizeRequest`, unchanged:**

| # | Check | Reason |
|---|---|---|
| 1 | `presenceList.includes(authorPubkey)` (`bunker.ts:156-161`) | `invalid-client-pubkey` |
| 2 | pairing `expiresAt` present and (`NaN` or past) (`bunker.ts:171-179`) | `expired-pairing` |

**Delegated only, in this order:**

| # | Check | Reason on failure |
|---|---|---|
| 3a | `authority.credential === null` | `authority-credential-absent` |
| 3b | strict parse: every member present, no member outside the closed set, every grammar, version agreement (§8.6) | `authority-credential-malformed` |
| 3c | `credential.subject_pubkey !== authority.signing_subject_pubkey` | `authority-credential-subject-mismatch` |
| 3d | `not_after` absent, malformed; unparseable or empty or `now > not_after`, expired; `not_after > issued_at + W` or beyond a death date, malformed | `authority-credential-malformed` / `authority-credential-expired` |
| 3e | `credential.binding_status !== 'active'` | `binding-not-active` |
| 3f | `binding_expires_at` present and (`NaN` or past) | `expired-binding` |
| 3g | `credential.deleg_ref === null` | `delegation-absent` |
| 3h | `credential.deleg_status !== 'active'` | `delegation-not-active` |
| 3i | `deleg_expires_at` present and (`NaN` or past) | `expired-delegation` |
| 3j | `requestedMethod` is not `sign_event` and does not start `sign_event:` | `method-not-signable` |
| 3k | `signingRequest.kind` not in `credential.deleg_allowed_kinds` | `kind-not-delegated` |
| 3l | `verifyCredential(parsed, { requiredAuthorisation: 'issuer-bound' })` returns below the requirement, `authority-credential-below-required`; any malformed refusal, `authority-credential-malformed` | as stated |
| 3m | `pairing.declaredMethods === undefined` or `pairing.signEventKinds === undefined` | `pairing-scope-undeclared` |
| 3n | `requestedMethod` not in `pairing.declaredMethods` (existing logic, `bunker.ts:182-187`) | `invalid-client-pubkey` |
| 3o | `signingRequest.kind` not in `pairing.signEventKinds` (existing logic, tightened to the single kind) | `invalid-client-pubkey` |
| 3p | `authority.card_authorization === null` | `card-authorization-absent` |
| 3q | `operation_token` is not exactly 64 lowercase hex | `card-authorization-mismatch` |
| 3r | `cardVerifier.verify(...)` returns `{ ok: false, reason }` | the reason, verbatim |
| — | `return { authorized: true }` | — |

**Why this order, stated as a principle rather than a preference.** All checks are conjunctive and fail-closed, so **the order has no security effect**; it is chosen for two things only:

1. **Diagnostic truth.** A stale credential's other claims describe a moment the device can no longer place, so expiry is reported before status (3d before 3e-3i) — the operator's action is "refresh", and the refresh produces the correct status. This preserves `05` §5.2's reasoning.
2. **Not spending the user's tap on a request that is already refused.** Every cheap, deterministic refusal (3a-3o) precedes the card arm (3p-3r), because the card arm costs a physical tap and a PIN entry. Demanding a tap for a request whose kind is not delegated is a bad ceremony and a needless PIN exposure.

**Why 3l (cryptographic verification) is after 3k (array membership).** Signature verification is the only expensive step in the sequence; the kind membership test is an array scan. Both are deterministic, and doing the cheap one first avoids two Schnorr verifications for a request that cannot be authorised.

**Why 3m exists.** With the vault getter dropping `declaredMethods` and `signEventKinds` (§2.12), steps 3n and 3o would be skipped, leaving the card arm as the only per-client bound. On a credential-bearing path that is not acceptable, so an undeclared pairing scope is a refusal. This tightening applies **only** to the delegated path; `authorizeRequest` keeps its permissive behaviour and its pinned tests.

**What is not added: no approval prompt.** Every check throws before the single `return { authorized: true }` (`bunker.ts:201`), so no caller can enqueue a request behind a refusal. That is the same structural guarantee the pairing gate has (`bunker.ts:163-165`).

### 7.7 The typed reasons

**Nineteen codes**, added to **both** spellings of the union — `presence.ts:67` (the field) and `presence.ts:70` (the constructor parameter). A one-site edit compiles in one place and fails in the other; G2b verified both lines.

```
authority-credential-absent
authority-credential-malformed
authority-credential-subject-mismatch
authority-credential-expired
authority-credential-below-required
binding-not-active
expired-binding
delegation-absent
delegation-not-active
expired-delegation
method-not-signable
kind-not-delegated
pairing-scope-undeclared
card-authorization-absent
card-authorization-mismatch
card-sun-invalid
card-counter-stale
card-token-invalid
card-verifier-unavailable
```

The class stays `Nip46PresenceError`. `invalid-client-pubkey` remains the module's general authorisation code for the two existing checks (3n, 3o), exactly as today (`bunker.ts:183-198`). Renaming the class would touch five files and every test for no security benefit.

**The PIN gate's own failures are not in this union.** `pin-not-verified` and `pin-state-unreadable` are gate errors raised at the gate; the verifier maps a thrown gate error to `card-verifier-unavailable`. Two vocabularies for two layers, and the mapping is one place.

### 7.8 The PIN path's integrity — six requirements, all testable

These are specified because "PIN-protected" is only true if the PIN is actually a limited, accounted, single-purpose secret. Each is a change to `pin-gate.ts`, and each closes a defect recorded in §2.

**PIN-1 — load the attempt state before testing the lockout, and re-test after loading.** `verifyPin` must read the persisted record first; a persisted `lockedUntil` in the future refuses **without deriving a key**. A fresh gate instance over a locked vault must refuse. This closes §2.5's reload bypass.

**PIN-2 — the token path accepts no PIN.** `createOperationToken(operationPayload)` loses its `pin` parameter and requires a live `ceremony_key` established by a successful `verifyPin` in the same gate instance. A wrong PIN can therefore only be tried through `verifyPin`, which counts attempts, enforces lockout, and is the only PIN entry point. The unaccounted oracle (§2.5) disappears because the oracle no longer takes the guess.

**PIN-3 — an unreadable attempt record is a refusal, not a reset.** `_loadAttemptState`'s `catch { this.attemptState = { count: 0, lockedUntil: 0 } }` (`pin-gate.ts:309-312`) turns a missing or corrupt record into a clean slate. It must raise `pin-state-unreadable` instead. A lockout that can be cleared by deleting a file is not a lockout.

**PIN-4 — the ceremony key is transient and zeroized.** `ceremony_key` lives only in the gate instance, is established on successful `verifyPin`, and is zeroized on: lease expiry (`PIN_LEASE_MS = 5 min`, matching `lockoutDuration`), a failed `verifyPin`, lockout, `dispose()`, and after a successful token verification. No copy is written to the vault. (`zeroBytes` already exists at `vault.ts:449`; `pin-gate.ts` implements its own.)

**PIN-5 — the ceremony key is domain-separated from the vault wrapping key.**

```
ceremony_key = HMAC-SHA256( argon2id(pin, card_uid, {t:3, m:65536, p:4, dkLen:32}),
                            ascii("satnam:pin-token-key:1") )
```

The argon2id output is unchanged, so the **stored verifier format does not change** and existing PINs keep working; only the token key is separated. This closes §2.6's key reuse: `deriveNfcWrappingKey` (`vault.ts:423-428`) continues to return the raw argon2id output for vault unlocking, and the token key is a different 32 bytes derived from it.

**PIN-6 — validate the card UID before it reaches a path or a salt.** `^[0-9a-f]{8,16}$`. `Vault.path` does not sanitise (`vault.ts:512-514`) and `storeNfcKey` does not validate (`vault.ts:829-840`); the gate's `_storeVerifier` builds a path from `cardUid + '#verifier'` (`pin-gate.ts:269-275`). A card-derived identifier must be hex before either.

**The honest limit PIN-5 does not remove.** The vault stores the argon2id output, and `ceremony_key` is derivable from it. So a reader of the unlocked vault can mint a valid token without the PIN. PIN-5 separates the token key from the *wrapping* key; it does not make the token key unreadable. Closing that requires storing a **verify-only** value (`HMAC(argon2id_output, "satnam:pin-verify:1")`) and deriving `ceremony_key` from the typed PIN at the moment of use — which changes the at-rest record and therefore needs its own decision (§12, deferred, with the seam named). Until then, the accurate claim is: **the PIN is a factor against an adversary who has the device but not the unlocked vault**, which is the theft case, and not against one who has both.

### 7.9 The counter authority, and what it does and does not bound

**The store is mandatory.** `CardAuthorizationVerifier` must be constructed with a `CardCounterStore` (`ntag424.ts:120-123`) and must refuse to verify without one (`card-verifier-unavailable`). The present optional wiring (§2.3) is the defect, not the pattern.

**The store is vault-backed.** Two new `VaultOps` methods — `storeNfcCounter(cardUid, counter)` / `getNfcCounter(cardUid)` — writing `nfc/{cardUid}.counter`. `nfc` is in both hardcoded directory lists (`vault.ts:636`, `:1047`), so the counter is carried by backup and by `initialize` with no list change. A counter is not a 32-byte key, so it does not belong in the `k1`/`k2` slots (`types.ts:443`, `:453`) and the slot union is not widened.

**The write is serialised per card.** Read-verify-write is not atomic. The verifier wraps it in `navigator.locks.request('satnam:nfc-counter:' + cardUid, ...)`, a browser primitive with no dependency, so two tabs cannot both accept the same counter and race the write. The counter advances **only after CMAC success**, matching `ntag424.ts:261-265` and the server's `advanceCounter` ordering.

**Single-use falls out of the floor.** A second presentation of the same SUN message has `counter <= floor` and is refused `card-counter-stale`. No nonce ledger is needed, and none is added.

**The cost, stated.** One tap authorises one signing attempt. If signing then fails, the tap is consumed and a new tap is required. That is the fail-closed choice: advancing the floor after signing would open a replay window between verification and use.

**The cross-consumer limit.** The client floor and `satnamd`'s floor are separate stores over the same tag, and §2.8 shows they do not even agree on byte order. A captured SUN message can therefore be presented to the *other* consumer. On the signing side the token binds the event, so a replay authorises at most the same event, which is idempotent. On the payment side there is no payload binding today (§2.2), so a captured SUN plus a known PIN could authorise a different payment — a weakness of the **deferred payment consumer**, named in §12, not something C-6 fixes.

### 7.10 The honesty clause the hardware posture requires

This paragraph is the one that must appear wherever the card's assurance is described, in these words or their equivalent:

> **The NTAG424 does not store, receive or verify a PIN. It has no PIN primitive.** Its primitives are AES-128 keys, a monotonic counter and Secure Dynamic Messaging. The tag contributes **possession and originality**: a per-read SUN value whose CMAC only a holder of the SUN key can produce, over a counter that only advances. The PIN contributes **knowledge**: the operator types it, argon2id derives a 32-byte value from the PIN and the card UID, and that value seeds the HMAC key under which the operation token is computed. Neither half is usable alone — a cloned tag without the PIN yields a valid SUN and no valid token; a PIN without the tag yields no valid SUN, so there is no fresh counter for the token to be bound to. **This is a two-factor construction: something you have, and something you know.** It is not a PIN-verifying tag, and no part of this design may describe it as one.

Two qualifications belong in the same breath, because a reader who believes the tag verifies the PIN will build the wrong threat model, and a reader who believes the PIN is unreachable will build a second one:

> **First**, the vault stores the argon2id output itself — the value the token key is derived from (`pin-gate.ts:238-252`, `:259-271`) — so the vault does not hold a hash *of* the PIN; it holds the seed of the token key. An adversary who can read the unlocked vault does not need the PIN. The PIN is a factor against a device thief who cannot unlock the vault, not against one who can (§7.8, PIN-5's limit).
>
> **Second**, the attempt limiter is the only thing between a 4-digit PIN and exhaustive search. As the code stands it is bypassable by reload and the token path is unaccounted (§2.5). §7.8 requires both fixed in this change-group, because a gate whose lockout resets on reload is a ten-thousand-guess gate, not a factor.

**And the card is a carrier, not an authenticator, until originality is proven.** The two properties are separate, and `05` §6.4's table stands: N424 gives liveness *and* originality through SUN/CMAC; a general-purpose card gives liveness only unless on-card generation, non-extractability and no-issuer-copy all hold, which this design cannot verify.

### 7.11 The load-bearing limit, and the seam where a card-held share attaches

**The limit, stated without softening.** If the sub-key that signs lives in the vault and the card merely authorises its use, then **a compromised device bypasses the card entirely**: the attacker does not defeat the tap, he declines to perform it. The card becomes a ceremony — a good ceremony, and a real check against a stolen *device*, but not a factor against a compromised one. Nothing in C-6 changes that. C-6 makes the card **required on the honest path** and **checkable by the device**; it does not make the key unusable without the card.

**The construction that makes it load-bearing on N424** is a FROST share gated by the card, because the N424 cannot sign Schnorr — its contribution is *availability gating of a share*, not signature production. Card plus device reach threshold; card alone is nothing; device alone is nothing. This is **deferred and not designed here** (§12).

**The seam, named precisely.** Three things, and no more:

1. **`seam_share_commitment`** — a reserved 64-hex member of the credential **and of the issuer commitment** (§3.2). Null in `cred_version: 1`; non-null is `authority-credential-malformed`. When the FROST work lands it supplies the card's FROST **verifying share** at mint time, *before* the commitment is signed, so the issuer's signature covers the share that will be required. A device holding a share for a different card cannot present this credential.
2. **`subject_pubkey` is already the right member.** Under FROST the Nostr identity key is the group verifying key; the credential already commits to it, so no member is added and the commitment's shape does not change. **What changes is the signing path, not the envelope**: the signing-key seam (`bunker.ts:17-21`, "the signing-key seam is injected from outside") gains a second partial-signature round, one of which requires the card. `@frostr/bifrost` is already a production dependency, so this needs no new dependency.
3. **`seam_card_ref`** — already reserved; it names the card for cross-role revocation (`05` §6.5).

**What the envelope cannot do, and must not be claimed to do.** A verifier cannot tell from a FROST signature *which* shares signed; it checks the group key. So the credential's commitment to a verifying share does **not** let a peer prove the card participated. Participation is enforced by the share distribution and by the device, not by the envelope. Stating this now prevents the next round from claiming a property the construction cannot have.

**The operational consequence, for the founder to weigh.** One tap and one PIN **per event**. A bot cannot sign unattended under this design. That is what "bound to the specific event being signed" means, and it is the correct reading of the requirement — but it changes what a Bot-Mother can do: it can hold authority, and it can sign when a human taps, and it cannot sign in the night. A session or batch token would restore unattended signing and would break the per-event binding; it is therefore **not designed** and is listed in §12 as a rejected-for-now option with the reason, rather than added quietly.

---

## 8. The corrected digest composition, restated in full

An implementer must be able to build this from this section alone, without `01` or `05`.

### 8.1 The standard, named accurately

**RFC 8785 JCS, applied after a declared pre-normalisation (array ordering).** JCS does not sort arrays (RFC 8785 §3.2.3); this design's sorting of declared order-insensitive arrays is its own rule, published as part of the contract, and pinned by a sorted-from-unsorted vector. This is C12's wording, unchanged.

### 8.2 The domain tag, and the five domains

```
domain_tag(name, version) = ascii("satnam:" + name + ":" + decimal(version)) || 0x00
```

The `0x00` terminator makes the tag unambiguous even if one domain name is a prefix of another, and makes the boundary between tag and payload explicit without a length prefix.

| Domain name | Version member it must equal | Used by |
|---|---|---|
| `spawn-row` | `row_version` | `row_hash` |
| `spawn-spec` | `spec_version` | `spec_hash` |
| `authority-credential` | `cred_version` | `cred_digest` |
| `authority-commitment` | `commit_version` | `commitment_digest`, which the issuer signs |
| `card-authz` | `token_version` | the PIN-bound operation token |

**The version rule, and why it is one mechanism rather than two.** Every payload carries its own version member, and the tag's version **must equal** it. A mismatch is `authority-credential-malformed` (or the domain's equivalent). The tag is the dispatch key; the member is the assertion; the verifier checks they agree. G2b observed that `05` had a tag version and a `cred_version` with nothing saying they must agree — this is that sentence, and it is enforced rather than documented.

### 8.3 The canonicaliser

`canonical_json(payload)`:

1. Every member of the domain's closed set is present. **Absence is not null**: a missing key is a parse failure; a null value is emitted as `null`.
2. No member outside the closed set.
3. Keys emitted in ascending order by UTF-16 code unit (ASCII order for these names).
4. Values restricted to: `null`, booleans, integers in the safe range, strings matching the member's grammar, and arrays of those.
5. **No floats.** `-0` normalises to `0`. (G2's §4.1 residual: `JSON.stringify(-0)` is `"0"`, so a canonicaliser that emitted `-0` would diverge. The integer domain excludes it; the normalisation is stated so an implementation that accepts `-0` cannot produce `-0`.)
6. Arrays declared order-insensitive are sorted before emission — `deleg_allowed_kinds` ascending numerically, `relay_hints` ascending by UTF-16 code unit — and duplicates are preserved. Arrays declared order-sensitive keep their order.
7. No whitespace, no trailing newline, no BOM.
8. `JSON.stringify` of the resulting structure, with the escaping rules of RFC 8785 §3.2.2.2. Within the grammars below, no character requires escaping beyond the backslash and the double quote, neither of which the grammars admit.

**The grammars** (per member, from `05` §4.2.4, with the relay grammar corrected by K7):

| Class | Grammar |
|---|---|
| pubkeys | `^[0-9a-f]{64}$` |
| signatures | `^[0-9a-f]{128}$` |
| UUIDs | `^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$` |
| timestamps | `^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}[.][0-9]{3}Z$` |
| relay URLs (`spec.relay_hints` only) | `^wss://[\x21-\x7E]{1,2048}$` |
| mandate refs | `^[A-Za-z0-9._:-]{1,128}$` |
| card UIDs | `^[0-9a-f]{8,16}$` |
| enums | closed `IN` sets, never free text |

The timestamp grammar is written with `[0-9]` rather than `\d` so the SQL CHECK and the TypeScript regex are the same characters. The relay grammar is printable ASCII only — `[\x21-\x7E]`, not `[^\s]`, which admits C0 control characters (`\u0000`-`\u0008`, `\u000E`-`\u001F`). It is case-sensitive, matching `010:178`, not the `i`-flagged client regex at `binding-payload.ts:103`.

### 8.4 The spawn row and the spawn spec

```
row_hash = lowercase_hex(
  SHA-256(
    domain_tag("spawn-row", row_version)
    || ascii(prev_hash)                    // exactly 64 ASCII bytes, lowercase hex
    || utf8( canonical_json(row_payload) )
  )
)
```

**`prev_hash` enters here, between the tag and the payload, and nowhere else.** This is K1's correction: the prior formula published `sha256(domain_tag || utf8(canonical_json))` and never said where `prev_hash` went, so a literal implementation would have produced a chain whose rows do not commit to their predecessors while every walk test still passed.

The order is: **tag, then predecessor, then payload.** It is unambiguous because the tag ends at a `0x00` and `prev_hash` is exactly 64 bytes; the payload is last and its length is implicit. Any permutation with those two fixed-length prefixes would also be unambiguous, but this one is the published contract and must be implemented exactly.

`row_payload` — exactly eleven members, alphabetical:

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

`spec_hash` is `null` for a tombstone and 64-hex for a birth. `role` is `null` for a tombstone. `terminal_status` is `null` for a birth and `expired` or `revoked` for a tombstone — **`suspended` is no longer a tombstone value** (K3). `seq` and `prev_hash` are **not** in the payload: `seq` is position, not content, and `prev_hash` is concatenated outside it, which is what lets a writer compute a hash before it knows where the row will land.

```
spec_hash = lowercase_hex(
  SHA-256( domain_tag("spawn-spec", spec_version) || utf8( canonical_json(spec_payload) ) )
)
```

`spec_payload` — exactly ten members, alphabetical:

```json
{
  "birth_depth": 0,
  "custody_mode": "local_signer",
  "delegation_allowed_kinds": [1, 4, 42],
  "expires_at": "2027-10-21T00:00:00.000Z",
  "group_id": "11111111-2222-3333-4444-555555555555",
  "parent_binding_id": null,
  "relay_hints": [],
  "role": "adult",
  "spec_version": 1,
  "subject_pubkey": "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb"
}
```

**This is the closed ten-key set, enumerated here so K8 is closed by the governing document and not by a reference to a superseded one.** The write-path allowlist in `spawn-log.ts` must contain exactly these ten keys; the unknown-key test compares its list against this list and requires equality.

`spec` is covered **only** by `spec_hash`, not by `row_hash`. A change to the stored `spec` bytes is caught by recomputing `spec_hash`, and by nothing else. That separation is deliberate and is stated so no reader infers that `row_hash` commits to the spec's bytes.

### 8.5 The credential — twenty-seven members

Alphabetical, which is the canonical order. **Twenty-five from `05`, plus `issuer_pubkey` (D-1) and `seam_share_commitment` (the FROST seam).**

| # | Member | Type | Null? | Source | Why it is in the credential |
|---|---|---|---|---|---|
| 1 | `birth_row_hash` | 64-hex | yes | `spawn_events.row_hash` of the birth | Lets a later anchor cover the birth transitively; null when no birth event exists |
| 2 | `binding_birth_depth` | int | no | server-computed | Depth is part of what the child is |
| 3 | `binding_expires_at` | ISO or null | yes | `nostr_identity_bindings.expires_at` | The death date the device enforces exactly |
| 4 | `binding_ref` | uuid | no | `nostr_identity_bindings.id` | Names the row this credential is about |
| 5 | `binding_status` | `active`, `suspended`, `revoked` | no | `nostr_identity_bindings.status` (`010:156`) | The status the issuer saw; windowed |
| 6 | `cred_version` | int | no | `1` | Digest dispatch; must equal the tag version |
| 7 | `deleg_allowed_kinds` | int[] or null | yes | `delegated_authority.allowed_kinds` | The value-plane row's kind list, for the cross-plane check |
| 8 | `deleg_expires_at` | ISO or null | yes | `delegated_authority.expires_at` | Exact, self-checking |
| 9 | `deleg_ref` | uuid or null | yes | `delegated_authority.id` | Which delegation — answered by construction |
| 10 | `deleg_status` | `active`, `revoked`, `expired`, or null | yes | `delegated_authority.status` (`010:220`) | Windowed. **No `suspended`** — the vocabulary has none |
| 11 | `group_id` | uuid | no | `nostr_identity_bindings.group_id` | The tenant key; the credential is group-scoped |
| 12 | `issued_at` | ISO | no | server clock at mint | Start of the window; server time, not device time |
| 13 | `issuer_pubkey` | 64-hex or null | yes | NIP-98-authenticated caller at commit | **D-1.** The key that signed the commitment |
| 14 | `issuer_signature` | 128-hex or null | yes | delegator's Schnorr signature over `commitment_digest` | **D-1.** Binds the facts to the key |
| 15 | `nip26_conditions` | string or null | yes | the conditions half of `delegation_token` (NULL today) | The cryptographic plane, verbatim |
| 16 | `nip26_delegator_pubkey` | 64-hex or null | yes | delegation tag | Must equal `issuer_pubkey` at `delegated` |
| 17 | `nip26_signature` | 128-hex or null | yes | delegation tag | Portable to any NIP-26 verifier |
| 18 | `not_after` | ISO | no | the clamp of §5.3 | The heartbeat; **absence is a refusal** |
| 19 | `role` | `adult`, `offspring` | no | `nostr_identity_bindings.role` | Role is authority-relevant in the schema's own vocabulary |
| 20 | `seam_anchor` | 64-hex or null | yes | reserved: kind:1040 event id | **Must be null in v1** (§9 K2) |
| 21 | `seam_card_ref` | hex or null | yes | reserved: card reference | Cross-role revocation (`05` §6.5) |
| 22 | `seam_ceremony` | 64-hex or null | yes | reserved: challenge commitment | Ceremony seam (§12) |
| 23 | `seam_circle` | 64-hex or null | yes | reserved: Circles edge reference | Circles seam (§12) |
| 24 | `seam_share_commitment` | 64-hex or null | yes | reserved: FROST verifying share | **Must be null in v1** (§7.11) |
| 25 | `spec_hash` | 64-hex | no | `spawn_events.spec_hash` | What the child was authorised to be |
| 26 | `subject_pubkey` | 64-hex | no | `nostr_identity_bindings.pubkey` | The key this credential authorises; also the NIP-26 delegatee |
| 27 | `value_mandate_ref` | string or null | yes | reserved: `satnamd` mandate id | The value plane, **by reference only**; null here |

**Three members deliberately absent**, unchanged from `05`: `custody_mode` (a route, not authority), `parent_binding_id` (lineage is the spawn log's job), and any declared `assurance` field (assurance is derived, never declared).

```
cred_digest = lowercase_hex(
  SHA-256( domain_tag("authority-credential", cred_version)
           || utf8( canonical_json(credential) ) )
)
```

`cred_digest` covers **the credential object only**. It does not cover the record wrapper's `fetched_at` (device-written) or the digest itself. So `cred_digest` is an **integrity check, not an authenticator**, at every rung — anyone who can write the record can recompute it. That sentence replaces `05` §4.5's "unmodified since the digest was taken", which overstated what `self` proves (SEC-G2-BM-29, K7).

### 8.6 What each commitment covers, and what it does not

| Digest | Covers | Does **not** cover |
|---|---|---|
| `row_hash` | the domain tag, `prev_hash`, and the eleven row members | `seq`; `spec` bytes (only `spec_hash`); the next row's `prev_hash` |
| `spec_hash` | the domain tag and the ten spec members | anything outside `spec` |
| `commitment_digest` | the domain tag and the nine commitment members | `issuer_pubkey` (the verification key is not inside what it verifies); `issued_at`; statuses; every other credential member |
| `cred_digest` | the domain tag and the twenty-seven credential members | `fetched_at`; the digest itself |
| `card_authz_payload` | the domain tag and the seven token members | the signature that will be produced over the event; anything about the credential |

**A consequence an implementer must not "fix":** because `commitment_digest` does not cover `issued_at` or the statuses, the issuer's signature does not vouch for *when* the credential was minted or *what the statuses were*. Those are server assertions inside a window. A verifier that needs them to be issuer-signed is asking for a different artefact, and the honest answer is that this one does not provide it.

---

## 9. Closure of K1–K11, and the three High findings

### 9.0 The three High findings, before and after

**High 1 — SEC-G2-BM-20: the digest formula omitted `prev_hash`.** *Before:* `digest = sha256(domain_tag || canonical_json)`, with `prev_hash` nowhere, so a literal implementation loses the chain commitment while every test passes. *After:* §8.4 publishes `row_hash = SHA-256(domain_tag || ascii(prev_hash) || canonical_json)`, states where `prev_hash` enters and that it is not in the payload, and K1's tests prove both that it matters and that a tampered `prev_hash` fails recomputation. *Closed.*

**High 2 — SEC-G2-BM-21: `anchored` was reachable without `delegated`.** *Before:* `anchored` was defined by a structural anchor check and did not require a token or an issuer signature, so a credential with no authorisation evidence could return the highest rung. *After:* **the rung is deleted.** The ladder is `self`, then `issuer-bound`, then `delegated`; `delegated` is defined as `issuer-bound` plus the token arms; and `anchored` is not a word the verifier can return. K2 also takes the fail-closed route: a non-null `seam_anchor` is `authority-credential-malformed` until the anchor work lands. *Closed by removal, which is stronger than mitigation.*

**High 3 — SEC-G2-BM-23: `suspended` was terminal, so a reinstate wrote a permanent false death.** *Before:* `se_terminal_status_vocab` admitted `'suspended'`, the sweep treated a born `suspended` binding as dead, and `se_tombstone_once (binding_id, terminal_status)` made the row permanent. *After:* `'suspended'` leaves the vocabulary and the sweep's terminal set (K3 below), and the tombstone index becomes **one per binding**, so a later revocation cannot write a second death either. *Closed.*

### K1 — the row-hash construction is stated in full, including `prev_hash` and the domain tag

**Change.** §8.4. The formula, the byte order (tag, predecessor, payload), the ASCII encoding of `prev_hash`, the reason the 64-byte fixed length makes the concatenation unambiguous, the eleven row members, and the explicit statement that `prev_hash` is not in the payload. §8.6 states what `row_hash` does and does not cover.

**QA-runnable test.** `tests/lib/bots/spawn-log.test.ts`:

1. two rows with **identical payloads** and different `prev_hash` values produce **different** `row_hash` values;
2. a row whose `prev_hash` is altered in a test double that bypasses the constraint **fails** its own hash recomputation;
3. the formula string in the DDL comment and in the verifier source is read by QA against §8.4 and must match token for token.

*Closes SEC-G2-BM-20.*

### K2 — the `anchored` branch is fail-closed

**Change.** Two moves, both taken.

1. **The rung is deleted** (§3.4). There is no ordered scale on which an anchor sits above authorisation; the vocabulary is `self`, `issuer-bound`, `delegated` and nothing else. The two-axis split G2b recommended (authorisation, anchoring) is named in §12 as the design for the version that implements anchoring, so a future implementer does not reintroduce a single scale.
2. **Any non-null `seam_anchor` is refused** as `authority-credential-malformed` in `cred_version: 1`, and `seam_share_commitment` likewise. The verifier never calls `verifyAttestationBinding`, which proves far less than its name suggests: it checks kind 1040, a non-empty `e` tag, non-empty content, and a 64-hex digest that `otsDigestForEvent` always returns for any 64-hex id (`ots/nip03.ts:75-91`, `:22-31`). It verifies no signature, parses no proof, and reads no block height.

**QA-runnable test.** `tests/lib/authority/credential.test.ts`:

1. a credential with no signature arms and a non-null `seam_anchor` gives `authority-credential-malformed`, never any positive verdict;
2. the same with a well-formed but unrelated kind:1040 event id gives the same refusal (there is no path that accepts it);
3. a credential with `seam_share_commitment` non-null gives the same refusal;
4. a `grep` assertion that `verifyAttestationBinding` is not imported by `src/lib/authority/`.

*Closes SEC-G2-BM-21 and -22.*

### K3 — `suspended` is not terminal

**Change.** Three edits, and one that goes further than the condition asked.

1. `se_terminal_status_vocab` becomes `terminal_status IN ('expired','revoked')`. `'suspended'` is removed.
2. The sweep's terminal set becomes: `status = 'revoked'`, or `status = 'expired'`, or (`status = 'active'` and `expires_at <= now()`). A `suspended` binding is **skipped**, whether or not it was born.
3. `se_tombstone_once` changes from `UNIQUE (binding_id, terminal_status) WHERE event_type='tombstone'` to **`UNIQUE (binding_id) WHERE event_type='tombstone'`**. Reason: with the pair index, a binding that expires and is later revoked writes two deaths — the same class of harm as K3, in the case K3 does not name. One death per binding is the invariant the criterion actually states ("at most once per binding per lifecycle termination", `00:78`), and a revocation after expiry is a status change recorded in the row, not a second death. The chain records **death**, not status history.

**QA-runnable test.** `tests/lib/bots/spawn-log.test.ts`:

1. birth, then suspend, then reinstate: **zero** tombstones, and the binding still signs (the credential's `binding_status` is `active` after the reinstate);
2. birth, then revoke: exactly **one** tombstone, `terminal_status = 'revoked'`;
3. birth, then expire, then revoke: exactly **one** tombstone (`'expired'`), and the second sweep writes nothing;
4. a direct insert of a `'suspended'` tombstone is refused by `se_terminal_status_vocab`.

*Closes SEC-G2-BM-23.*

### K4 — an empty kind set is malformed, and attenuation never treats it as narrowest

**Change.** The credential verifier's strict parser refuses a `nip26_conditions` string with **no `kind=` term**, as `authority-credential-malformed`. It also refuses any term outside the three-member vocabulary (`kind=`, `created_at<`, `created_at>`), matching the authentication path's strictness (`nip98/verify.ts:246-249`) rather than the library's forward-compatible skipping (`nip26/verify.ts:100-101`). `verifyAttenuation` therefore never sees an empty child set; if it somehow does, it refuses rather than treating the empty set as attenuation. The parent's set must be non-empty too.

**Why this is the right rule and not merely a safe one.** `nip26/verify.ts:169` applies the kind check only `if (parsed.allowedKinds.length > 0)`, so an empty set permits **every** kind. `nip98/verify.ts:228` returns true for an empty conditions string. And `constructDelegationConditionsString([])` emits `''` (`nip26/construct.ts:96-116`). The empty set is therefore the *widest* value in the library and the *narrowest* value under a naive subset test. Refusing it removes the contradiction instead of choosing a side. The repository already treats an empty set as invalid in two other places (`da_allowed_kinds_not_empty`, `010:247-249`; `binding-payload.ts:131-143`), so this matches the house rule.

**QA-runnable test.** `tests/lib/authority/credential.test.ts`:

1. a token whose conditions are `created_at<1700000000` with no `kind=` term gives `authority-credential-malformed`;
2. a child whose `allowedKinds` is empty and whose parent's is not fails `verifyAttenuation`;
3. a parent with an empty set also fails;
4. an unknown condition (`amount<5000`) gives `authority-credential-malformed` — the strict rule.

*Closes SEC-G2-BM-24.*

### K5 — the verifier takes a required assurance level and refuses below it

**Change.** `verifyCredential(parsed, options)` where `options` is **required** and `requiredAuthorisation` is **required** (`'self' | 'issuer-bound' | 'delegated'`). There is no default; a call without the options object does not compile. The return is a discriminated union:

```ts
type CredentialVerification =
  | { ok: true; authorisation: AuthorisationRung; credential: AuthorityCredential }
  | { ok: false; reason: 'authority-credential-malformed'
                      | 'authority-credential-below-required'
                      | 'authority-credential-expired'; detail: string };
```

The bunker calls it with `requiredAuthorisation: 'issuer-bound'` (step 3l). `'delegated'` is not required in this change-group because no token exists; when token minting lands, the requirement rises by changing **one constant**, and the test that a `self` credential is refused already exists.

**Why `issuer-bound` and not `self`.** Step 3g refuses `deleg_ref === null`, so every credential that reaches the signature is a delegation credential, and a delegation credential with no issuer signature proves nothing about the delegation. `self` is a possible verdict for a record that lacks arms — a restored or hand-edited record — and it is refused rather than accepted.

**QA-runnable test.** `tests/lib/authority/credential.test.ts`:

1. a `self` credential with `requiredAuthorisation: 'issuer-bound'` gives `authority-credential-below-required`;
2. a `@ts-expect-error` call without the options object fails to compile;
3. an `issuer-bound` credential with `requiredAuthorisation: 'delegated'` gives the same refusal;
4. a `delegated` credential passes `requiredAuthorisation: 'delegated'`.

*Closes SEC-G2-BM-25.*

### K6 — `ots` is added to both hardcoded directory lists, and the backup round-trip covers a receipt

**Change.** §6.2. Both literals at `vault.ts:636` and `:1047` gain `'ots'`.

**QA-runnable test.** `tests/lib/authority/store-vault.test.ts` (the vault round-trip file):

1. store an OTS receipt via `storeOtsReceipt(eventId, receipt)`; export with `exportEncryptedBackup`; import into a **fresh** `Vault`; `getOtsReceipt(eventId)` returns the receipt, deep-equal;
2. a `grep` showing `'ots'` present in both lists;
3. the pre-existing test that a credential record survives the same round trip still passes — the two assertions are in the same file so the second cannot silently regress when the first is added.

*Closes SEC-G2-BM-26.*

### K7 — the five precision corrections

Each is a text change QA can read, plus one test.

1. **The dead ten-year term is removed** and the mint clamps `not_after` to `min(issued_at + W, binding_expires_at, deleg_expires_at)` (§5.3). QA reads §5.3 and the mint source; the `not_after > issued_at + W` refusal remains.
2. **The relay grammar** becomes `^wss://[\x21-\x7E]{1,2048}$` (§8.3). QA runs the canonicalisation tests: `wss://relay.example/path?x=1` accepted, `WSS://relay.example` rejected, `wss://relay.example/\u0001` rejected.
3. **`cred_digest` is labelled an integrity check, not an authenticator** (§8.5). QA reads the sentence and checks that no other sentence in the document claims otherwise.
4. **The kind check requires every element of `requestedKinds` to be in the allowlist** — on the five-argument path, this is the existing `[0]`-only behaviour specialised to a single-element array by construction; on the delegated path, the array does not exist (§7.5), so the defect is unrepresentable rather than merely fixed. QA runs the multi-kind refusal test on `authorizeRequest` (which must now refuse a two-element array containing a non-delegated kind) and the compile-time absence on the delegated path.
5. **The objective sentence carries the qualifier** — performed, not asserted: §1.5 states the objective with that clause, and §12.1's criterion-8 row repeats the clause: "on the next successful write-touch in the group, every outstanding death is recorded". The unqualified sentence at `01:25` ("every birth and every death lands in an append-only hash-chained record") is **superseded by this document** and `01` is not to be read as governing on that point.

*Closes SEC-G2-BM-27, -28, -29, -32 and -35.*

### K8 — the `spec` closed set is enumerated in the governing document

**Change.** §8.4 lists the ten members with a worked example: `birth_depth`, `custody_mode`, `delegation_allowed_kinds`, `expires_at`, `group_id`, `parent_binding_id`, `relay_hints`, `role`, `spec_version`, `subject_pubkey`.

**QA-runnable test.** The unknown-key rejection test in `tests/lib/bots/spawn-log.test.ts` exports its allowlist (or asserts it against a literal in the test) and **requires equality** with the ten keys in §8.4; a set difference in either direction fails. An added key and a missing key are both failures.

*Closes SEC-G2-BM-30.*

### K9 — the ceremony deferral note states that the challenge commitment must live in an immutable carrier

**Change.** §12's ceremony row, and the seam description in §7.11's table entry for `seam_ceremony`, both carry the sentence: **the challenge commitment must be recorded in an immutable carrier — a kind:1040 event's content, or a non-replaceable kind anchored by one — and never in a parameterised-replaceable event such as kind:30078**, because a replaceable event is retained only in its latest version and can be overwritten by its own author (`05` §2.10; `proof-of-life.ts:156`, `:159`).

**QA-runnable test.** Textual, and recorded as textual: QA reads §12 and confirms the sentence is present and that no other section describes a 30078 carrier as acceptable. The binding is a design constraint on work not yet built.

*Closes SEC-G2-BM-31.*

### K10 — D-2's answer is schema-enforced and distinguishable

**Change.** §4.1–§4.4: the unique partial index, the three markers with their CHECKs, the atomic function, the required `replacement_reason`, and the mint's fail-closed ambiguity refusal.

**QA-runnable test.** `tests/functions/register-identity-bot-actions-lineage.test.ts`:

1. two successive `bot_delegate` calls for one delegatee leave exactly **one** `active` row; the first has `status='revoked'`, non-null `revoked_at`, `revocation_reason='superseded'`, `superseded_by` = the second id, non-null `superseded_at`;
2. a direct insert of a second `active` row is refused by `da_one_active_per_delegatee` (`23505`);
3. a compromise replacement sets `revocation_reason='compromised'` with `superseded_by` **null**, and the new row is a separate insert — the two are distinguishable by the row alone;
4. an `UPDATE` setting `status='revoked'` with a null `revoked_at` is refused by `da_revoked_at_required`;
5. the mint refuses with `409 ambiguous-delegation` when a fixture returns two active rows (index dropped in the fixture), and writes nothing.

**Restated, because the condition's wording overstates the mechanism.** K10 asks that "a credential minted before the supersession is refused after a refresh". The mechanism does not deliver an immediate offline revocation: a device holding the superseded credential continues to accept it until `not_after`, because the credential records `deleg_status: 'active'` as of issuance. What is delivered, and what QA tests, is: **after the device replaces its stored credential with the one minted from the new delegation, the superseded `deleg_ref` is refused (`delegation-not-active` on a refreshed credential that still names it); before replacement, the old credential is accepted until `not_after`.** That is the window, stated honestly. The restatement follows the plan's own C10 discipline rather than letting a test assert more than the design can do.

*Closes SEC-G2-BM-34.*

### K11 — the acceptance table carries two qualifiers

**Change.** §12's table carries both, in the table itself rather than four pages later:

- **"exact" means exact with respect to a local clock this design does not defend** (`05` §4.6.4: a verifier whose clock is behind extends the effective window by the skew, and that cannot be detected locally);
- **neither predicate has a production call site**, so criteria 1–6 are proven by unit tests of a function the signing path does not yet call. `authorizeRequest` has nine calls, all in `tests/lib/nip46-bunker.test.ts:195-267` (`05` §2.12). `authorizeDelegatedRequest` will have the same status after G3 unless the diff plan adds a caller — and it does not (§11).

**QA-runnable test.** QA reads §12 and greps the tree for a caller of either function, confirming both statements are present and true. If a caller is added later, the grep result changes and the qualifier must be removed in the same change.

*Closes the two precision defects under C1.*

---

## 10. G2's C1–C12 — no regression

G2b tracked nine closed, two partial and one moot. This document must not reopen any. The table gives the state and the sentence in this document that preserves it.

| G2 condition | G2b state | What this document does | Status |
|---|---|---|---|
| **C1** — C-2's status stated correctly; permissive path not the default; type-safe | Closed | §7.5 keeps the two-function shape, no optional parameter, and a `@ts-expect-error` five-argument test; §12 carries the "device that honours its own credential store" qualifier and the no-caller qualifier. The delegated path is *more* constrained (one event, required card arm) | **Preserved** |
| **C2** — snapshot action authorised; delegation selection defined | Moot as to authorisation; open as to selection | No snapshot action is added; `register-identity.ts:484-487` gains only `bot_authorize`, which is a **write** with a guardian/steward predicate and no read surface. Selection is answered by D-2: one active row per delegatee, and a fail-closed refusal if two are found | **Moot half preserved; selection half now closed** |
| **C3** — the hash covers bytes reproducible from the row | Closed | §8.4 keeps `created_at` as `text` under `se_created_at_shape`, keeps the eleven members as stored bytes, and adds `prev_hash` outside the payload — which does not change reproducibility | **Preserved** |
| **C4** — the sweep cannot tombstone an unborn binding | Closed | `05` §7.2's exclusion is unchanged; K3 adds a second exclusion (a suspended binding is skipped) and the one-per-binding index makes a false death impossible to duplicate | **Preserved, strengthened** |
| **C5** — `bot_delegate` refuses a dead delegatee | Closed | §4.4 keeps the `status, expires_at` lookup and the refusal before the write and before the sweep | **Preserved** |
| **C6** — the string domain is per member and admits valid relay URLs | Closed | §8.3's table, with the relay grammar tightened to printable ASCII (K7). The tightening cannot reject a valid URL: RFC 3986 requires non-ASCII to be percent-encoded, and `%` is in `\x21-\x7E` | **Preserved, strengthened** |
| **C7** — `spec` is a content-free store with a write-path allowlist | **Partially closed** | K8 closes the partial: the ten keys are enumerated in §8.4, which now governs | **Now closed** |
| **C8** — the FK/trigger interaction is declared and tested | Closed | `05` §3.2.2–§3.2.3 unchanged; §2.9 adds the TRUNCATE trigger to what `015` copies, which strengthens the append-only posture | **Preserved, strengthened** |
| **C9** — the completion path binds to the request | Closed | `05` §7.3's five-field comparison is unchanged | **Preserved** |
| **C10** — the two ambiguous criteria are restated and matched by tests | **Partially closed** | K7 item 5 performs the objective-sentence correction in this document rather than asserting it; §12 restates criterion 8 and criterion 9. Both partials G2b recorded are now performed | **Now closed** |
| **C11** — the verifier asserts connectedness | Closed | `05` §10's three assertions (every `prev_hash` resolves, exactly one genesis, walk length equals row count) are unchanged. K1 adds the commitment test that makes the walk *sufficient* as well as necessary: with `prev_hash` outside the hash, the walk passed on a construction that did not commit to the predecessor | **Preserved, strengthened** |
| **C12** — the canonicalisation standard is named accurately | Closed | §8.1 names it "RFC 8785 JCS after a declared pre-normalisation (array ordering)", publishes the pre-normalisation, and pins it with a vector. §8.3 adds the `-0` normalisation and the version-agreement rule | **Preserved, strengthened** |

**One correction to `05` that must not be lost:** `05` §2.2 said the pairing getter returns "eight fields". It returns **seven** (`vault.ts:876-884`), as G2b recorded. §2.12 here states it correctly. The finding is unaffected.

---

## 11. Revised diff plan

### 11.1 Scope note

This plan assumes D-1 is answered "build the fourth path" (it is), D-2 "supersession" (it is), D-3 "as recommended" (it is) and D-4 "fix now" (it is). Every item below is inside `08`'s revised scope. Nothing here touches `satnamd`, which `08:108` defers.

### 11.2 Created

| File | Contents | Notes |
|---|---|---|
| `database/migrations/015_spawn_log_and_binding_expiry.sql` | The `015` intent of `05` §3, **plus**: the `delegated_authority` columns and CHECKs (§4.2), `da_one_active_per_delegatee` (§4.1), `da_supersede_and_insert` (§4.3), and the three append-only objects copied from `014` (function, row trigger, TRUNCATE trigger). Draft header; not runnable until `010` is lifted | Not applied. Carries the dependency set `008`->`013`, `011`->`014`, `010`->`015` in its header (`05` §3) |
| `src/lib/canonical/json.ts` | `canonicalJson(domain, payload)`, the **five** domain tags, the per-member grammars, `isIsoUtcMillis`, version agreement. The only file in the tree that may stringify a hashed payload | Replaces `05`'s three-domain module; five domains (§8.2) |
| `src/lib/bots/spawn-log.ts` | Spec and row hashing, the ten-key allowlist (throws on unknown), append protocol, retry, sweep, connectedness verifier | `05`'s file, with `spec_hash`'s domain tag and the K3 sweep rule |
| `src/lib/authority/credential.ts` | `parseCredential` (strict), `verifyCredential(parsed, options)`, `commitmentDigest`, `buildCredential`, `verifyAttenuation` | Imports types from `vault/types.ts` (type-only) and the canonicaliser. Imports **nothing** from `vault.ts` or `nip46/` |
| `src/lib/authority/store.ts` | `loadAuthorityCredential`, `saveAuthorityCredential`, `clearAuthorityCredential` over `VaultOps`, plus a `AuthorityCredentialStore` seam mirroring `Nip46PresenceStore` (`presence.ts:130-139`) | `05`'s file, unchanged in shape |
| `src/lib/nfc/card-authorization.ts` | `CardAuthorizationVerifier` implementation: strict SUN parse, SUN key load, CMAC + mandatory counter store, payload build, `verifyOperationToken` call, failure mapping | **New in C-6.** No dependency; uses `cmac.ts` via `ntag424`'s existing verifier or its own call to `verifySunCmac` |
| `src/lib/nfc/card-counter.ts` | `CardCounterStore` implementation over the two new `VaultOps` methods, with `navigator.locks` serialisation | **New in C-6** |
| `tests/lib/canonical-json.test.ts` | Key order, array pre-normalisation, null-vs-absent, domain separation, version agreement, `-0`, relay grammar | As `05` §10, extended |
| `tests/lib/bots/spawn-log.test.ts` | K1, K3, K8, C3, C4, C11, criterion 7 and 9 | As `05` §10, extended |
| `tests/lib/authority/credential.test.ts` | K1 (row), K2, K4, K5, the rung derivation, the self-signature rule, the anchor and share refusals | As `05` §10, extended |
| `tests/lib/authority/store-vault.test.ts` | K6 (OTS round trip), credential round trip through a **real** `Vault`, delete semantics | As `05` §10, extended |
| `tests/lib/nip46-bunker-authority.test.ts` | All nineteen codes once, the sequence, the card arm, the `@ts-expect-error` call | As `05` §10, extended |
| `tests/lib/nfc-card-authorization.test.ts` | **New.** C6.1–C6.10 of §12 | C-6 |
| `tests/lib/nfc-pin-gate-integrity.test.ts` | **New.** PIN-1, PIN-2, PIN-3, PIN-6 | C-6; the existing `tests/lib/nfc-pin-gate.test.ts` stays and is extended only where its API changes |
| `tests/functions/register-identity-bot-actions-lineage.test.ts` | Birth, tombstone, completion, dead delegatee, supersession, commit phase | As `05`, extended with D-2 and `bot_authorize` |

### 11.3 Modified

| File | Change |
|---|---|
| `src/lib/vault/types.ts` | `AuthorityCredential` (27 members), `AuthorityCredentialRecord`, **five** `VaultOps` methods: `storeAuthorityCredential`, `getAuthorityCredential`, `deleteAuthorityCredential`, `storeNfcCounter`, `getNfcCounter` |
| `src/lib/vault/vault.ts` | The five implementations; **`'ots'` added at `:636` and `:1047`** (D-4); subject and card UID validated before path construction |
| `src/lib/nip46/presence.ts` | Nineteen codes at `:67` **and** `:70` |
| `src/lib/nip46/bunker.ts` | `authorizeDelegatedRequest` added; `authorizeRequest` keeps its five arguments and its behaviour, and delegates the first two checks to a shared private helper. The method/kind logic moves into two named helpers (`checkPairingScopePermissive`, `checkPairingScopeStrict`) so the delegated path can be strict without a boolean parameter. **No edit inside `:163-179`** (the duplicated comment block) |
| `src/lib/nfc/pin-gate.ts` | PIN-1 (load before lockout test), PIN-2 (`createOperationToken` loses its `pin` parameter; `ceremony_key` required; new `verifyOperationToken`), PIN-3 (`pin-state-unreadable`), PIN-4 (lease + zeroize + `dispose`), PIN-5 (domain-separated `ceremony_key`), PIN-6 (uid validation). `_persistAttemptState`'s dead `k1` write removed |
| `src/hooks/useNfc.tsx` | `createOperationToken` signature follows the gate: `(uid, operationPayload)`; a `verifyPin` call must precede it. This is a caller-side break, and it has **no consumer** today (§2.1), so nothing else changes |
| `src/lib/bots/binding-payload.ts` | `BotBindInput` gains `expiresAt?`; `validateBotBind` requires it for `offspring`, with a presence check before `validateExpiry` (`:112` returns ok for `''`); `buildBotBindPayload` emits `expires_at` |
| `netlify/functions/register-identity.ts` | `bot_bind`: validate `expires_at`, insert `suspended`, append birth, flip active, insert grant, discriminate the `23505` cases, return the four proof values **and the commitment**. `bot_delegate`: select `status, expires_at`, refuse a dead delegatee, require `replacement_reason`, call `da_supersede_and_insert`, return the commitment. **New action `bot_authorize`**: NIP-98, guardian/steward, recompute commitment, compare digest, require issuer equality, verify signature, refuse dead rows, mint, return the credential. Allowlist at `:484-487` gains one string |
| `src/components/bots/BotBindingPanel.tsx` | `expiresAt` input for `offspring`, passed in `bindInput` (`:69-76`) |
| `tests/functions/register-identity-bot-actions.test.ts` | **Two changes only**: the offspring cases at `:426-437` and `:439-465` supply an expiry and expect `400` where the design says so; the action-allowlist assertion at `:781-790` gains `bot_authorize` |

### 11.4 Deliberately not modified

`008`-`011` (banners untouched, no proposal to lift); `014` (reused as a pattern); `src/lib/nip-skl/*` (idiom copied, not changed); `tests/lib/nip46-bunker.test.ts` (its unmodified pass is the regression evidence); `src/lib/nfc/proof-of-life.ts` (deferred — patching it without the ceremony protocol would create a second half-built primitive); `src/lib/ots/nip03.ts` (referenced, not changed); `src/lib/nip26/*` and `src/lib/nip98/*` (the strictness lives in the credential verifier, not in the shared libraries, because changing `verifyDelegationChain` would alter behaviour for its production caller `nip26/graph.ts:260`); `src/lib/nfc/ntag424.ts` (its `verifySUNMessage` is reused by the new verifier through a strict parse; the module is not edited, so its pinned tests stay green); `satnamd/*` (deferred, `08:108`).

### 11.5 What G3 must not do

- Must not apply `015` to any database, and must not lift any banner.
- Must not add a dependency (S8: 21 production, 22 dev; one slot of headroom exists and is not used — `package.json`, `check-invariants.mjs:237-250`).
- Must not add a Netlify function file (S9: eight exist; the new action is inside an existing file — `check-invariants.mjs:253-262`).
- Must not add an approval prompt on any refusal path.
- Must not change `authorizeRequest`'s behaviour or `tests/lib/nip46-bunker.test.ts`'s expectations.

---

## 12. Revised test plan, mapped one-to-one onto the acceptance criteria

No test result is claimed here; nothing was run in this gate.

### 12.1 The twelve work-order criteria

| # | Criterion (`00:64-86`) | How the design meets it | Test | Exactness |
|---|---|---|---|---|
| 1 | An expired `delegated_authority` row cannot sign, with a typed reason | `deleg_expires_at` compared to the local clock on every verification (3i) | `bunker-authority`: expired delegation gives `expired-delegation` | **Exact, offline** — a date is self-checking, **subject to the local-clock qualifier** |
| 2 | A revoked `delegated_authority` row cannot sign | `deleg_status` recorded at mint; refused while live (3h) | `bunker-authority`: `deleg_status='revoked'` gives `delegation-not-active` | **As of issuance, bounded by `W`** |
| 3 | An absent `delegated_authority` row cannot sign | `deleg_ref === null` gives `delegation-absent` (3g) | `bunker-authority`: binding-half credential refused | **Exact** |
| 4 | A binding past `expires_at` cannot bind or sign | Sign: 3f; bind: `400` in `bot_bind` | `bunker-authority` + `lineage`: past date refused both ways | **Exact** (sign), **exact** (bind), **clock qualifier** |
| 5 | A binding whose status is not `active` cannot sign | `binding_status` at mint; refused while live (3e) | `bunker-authority`: `suspended` and `revoked` give `binding-not-active` | **As of issuance, bounded by `W`** |
| 6 | An unparseable `expires_at` is treated as expired (SEC-008) | The rule applied to `not_after`, `binding_expires_at`, `deleg_expires_at` | `bunker-authority`: `''` and `'not-a-date'` each give the expiry code | **Exact** |
| 7 | A birth writes one row with `spec_hash` and a matching `prev_hash` | `appendSpawnEvent` at the commit point | `spawn-log`: one row, 64-hex `spec_hash`, genesis or chained `prev_hash` | Exact within the app; the DB fact is an apply-step assertion |
| 8 | **Restated:** on the next successful write-touch in the group, every outstanding death is recorded, at most once per binding | Lazy sweep after all refusals; K3's one-per-binding index | `spawn-log`: negative (no write-touch, no tombstone), positive (one death), second sweep writes nothing, reconciliation query finds it | **Conditional on a later write-touch** — the qualifier is in the criterion, not a footnote |
| 9 | **Restated:** two births cannot share a `prev_hash`; a first-attempt loser may succeed on retry with a fresh head; an exhausted loser gets a typed `409` and writes nothing | `se_chain_unique` + bounded retry | `spawn-log`: loser-succeeds, loser-exhausted `409`, fork refused | Restated per C10 |
| 10 | Existing pairing-expiry behaviour unchanged; its tests pass | `authorizeRequest` keeps its arguments and behaviour; the pairing block is not edited | `tests/lib/nip46-bunker.test.ts` passes **unmodified**, including `:239-244` (absent `expiresAt` means never) and `:264-269` (empty kinds allowed) | Exact |
| 11 | No new production dependency and no new Netlify function | None added; the new action is inside an existing function | `npm run check:invariants` (S8, S9) + the counts test at `tests/functions/register-identity-bot-actions.test.ts:797-829` | Exact |
| 12 | `npm run typecheck`, `npm test`, `npm run build` pass | There is **no** `typecheck` script; `lint` is `tsc --noEmit` (`package.json`) | QA runs `npm run lint`, `npx vitest run`, `npm run build` and says which it ran | Flagged, not substituted silently |

**The two qualifiers K11 requires, in the table rather than four pages later:**

- "**Exact**" means exact **with respect to a local clock this design does not defend** (`05` §4.6.4). A verifier whose clock is behind extends the effective window by the skew; a device with a wrong clock is not defended against, and no criterion is marked met on that basis.
- **Neither predicate has a production call site.** Criteria 1–6 are proven by unit tests of a function the signing path does not yet call (`authorizeRequest`: nine calls, all in `tests/lib/nip46-bunker.test.ts:195-267`; `authorizeDelegatedRequest`: new, and wired to nothing in this change-group — §11 adds no caller).

### 12.2 C-6's own acceptance list

C-6 is not one of the twelve; it is the new scope `08` Part 7 adds, and it gets its own list so QA can test it independently.

| # | Requirement | Test (`tests/lib/nfc-card-authorization.test.ts` unless stated) | What it proves |
|---|---|---|---|
| C6.1 | A valid credential, a valid SUN and a valid token authorise one signing request | valid fixture gives `{ authorized: true }` | The happy path exists |
| C6.2 | No card authorisation refuses | `card_authorization: null` gives `card-authorization-absent`, and no signature path is reached | The card arm is not optional |
| C6.3 | A token minted for event A cannot authorise event B | mint over A's canonical bytes, present B's `SigningRequest` | The token is event-bound, and the gate computes the hash |
| C6.4 | A token minted for kind 1 cannot authorise kind 4 | same, kind differs | Kind is bound |
| C6.5 | A token minted for subject X cannot authorise subject Y | same, subject differs | Cross-subject reuse refused |
| C6.6 | A token minted from card A's tap cannot be paired with card B's SUN | swap the `sun_message` | uid and counter are in the payload |
| C6.7 | A replayed SUN is refused | present the same `sun_message` twice through the mandatory store | The floor advances; single-use |
| C6.8 | No counter store means refusal, not a skip | construct the verifier without one | §2.3's defect cannot return |
| C6.9 | A malformed SUN message is refused by the strict parser | `UID=`, extra params, 5-char ctr, uppercase hex | Malleability refused |
| C6.10 | The `vault:` synthetic uid is refused as a card uid | `uid=vault:abc` | Registration PIN cannot be a card authorisation |
| C6.11 | PIN-1: a persisted lockout refuses on a fresh gate, without deriving | construct a second `PinGate` over the same vault with a future `lockedUntil`; assert refusal and that `argon2id` was not called | The reload bypass is closed |
| C6.12 | PIN-2: the token path takes no PIN and cannot be an oracle | a compile-time assertion that `createOperationToken` has one argument; runtime refusal with no live key (`pin-not-verified`) | The oracle is gone |
| C6.13 | PIN-3: a corrupt attempt record refuses rather than resetting | delete the attempt entry; assert `pin-state-unreadable` | A lockout cannot be cleared by deletion |
| C6.14 | PIN-5: the ceremony key differs from the wrapping key | derive both for the same `(pin, uid)`; assert inequality | Key separation |
| C6.15 | PIN-6: a non-hex card uid never reaches a path | `'../../x'`, `'abc'`, `''` each refused before `storeNfcKey` is called | Path safety |
| C6.16 | The five-argument call to the delegated function does not compile | `@ts-expect-error` in `nip46-bunker-authority.test.ts`; `npm run lint` compiles it | Type safety, C1 |
| C6.17 | The five-argument path still allows an empty kind list | `tests/lib/nip46-bunker.test.ts:264-269` unmodified | No regression |

### 12.3 What QA cannot prove, stated now

- The unique indexes, the CHECKs, the append-only triggers (all three), `RESTRICT`, the `SECURITY INVOKER` behaviour of `da_supersede_and_insert`, and `has_table_privilege('anon', ...) = false` are **database facts**. A unit test proves the application relies on them; only the apply step proves they exist. They are listed in the `015` header as an operator checklist and must not be reported as verified on the strength of `npm test`.
- No test can exercise a **real** authorization revocation end to end, because the only revocation writer is the supersession path and the device's acceptance is bounded by `W`. The test names say so.
- The card tests use fixtures. No test in this change-group touches a real tag; `08:30` records that hardware is available for testing, but that is a later, separate activity outside this gate's boundaries.
- The PIN tests mock argon2id for speed, as the existing suite does (`tests/lib/nfc-pin-gate.test.ts:18-24`). A mock proves the *order of operations* and the *accounting*, not the KDF's strength. QA must say which.
- `npm test` is `vitest` in watch mode (`package.json`); QA captures `npx vitest run` output and states the command. There is no `typecheck` script.

---

## 13. Deferrals, each with its named attachment seam

None of the following is built in this change-group. Each has a seam that exists **in the artefact this document defines**, so it attaches without a redesign of the envelope or the gate.

| Deferred item | Attaches at | The seam, precisely | What must be true to attach | Owner |
|---|---|---|---|---|
| **Card-held FROST share** (the construction that makes the card load-bearing) | `seam_share_commitment` + the signing-key seam | A credential member **and** a commitment member (both reserved, both null in v1, non-null refused). The signing path gains a partial-signature round where one share requires the card. `subject_pubkey` is already the group verifying key, so the envelope's member set does not change | A FROST ceremony that generates the group key and the card's share; `cred_version: 2` semantics for `seam_share_commitment`; `@frostr/bifrost` (already a dependency) wired to the card gate | Founder decision + its own security review |
| **Smart-card carrier** | `seam_card_ref` + the record wrapper | A card is a second **store** for the same record, not a second format (`05` §8). `seam_card_ref` names it; the verifier treats a card as a carrier until originality is proven | SUN-equivalent anti-cloning on that card family, or the honest statement that it is a lower-assurance container (`05` §6.4) | Founder |
| **Payment consumer of the token** | the token construction of §7.3 | The same `domain_tag`/`canonical_json`/HMAC rule with a payment payload (`invoice`, `payee`, `amount`) and a different domain name, e.g. `card-authz-payment` | `satnamd` adopts either `@noble/hashes` or a vetted HMAC; its PIN construction moves from bcrypt/global to per-card; its counter floor and the client's are reconciled (§2.8). **Two decisions, one dependency question** | Founder; separate change-group |
| **NIP-03 / OTS anchoring, as a second axis** | the verifier's return type | The design is a **second axis** (`anchor: 'none' | 'structural' | 'confirmed'`), not a rung: authorisation and anchoring answer different questions. v1 returns no anchor at all and refuses a non-null `seam_anchor` | A verifier that parses the proof and checks the Bitcoin header chain, or a documented external verifier. `verifyAttestationBinding` is structural only (`nip03.ts:70-91`) and must not be promoted to an anchor proof | Founder + security review |
| **In-person ceremony protocol** | `seam_ceremony` | The challenge commitment of `05` §6.3, recorded in the credential and in the attestation event's `challenge` tag. **The commitment must live in an immutable carrier** — a kind:1040 content or a non-replaceable kind anchored by one, never a parameterised-replaceable kind (`08` K9, `05` §2.10) | A ceremony state machine with two nonces and a per-peer used-commitment ledger; `MeetingProof` gains `challengeCommitment` (`circle-of-trust/types.ts:47-61`) | Founder + a ceremony design round |
| **Circles of Trust integration** | `seam_circle` + `MeetingProof` | The trust engine counts **challenge-distinct** ceremonies, not distinct block heights (`circle-of-trust/types.ts:30-34` currently counts the latter). `G` applies to renewal of an existing edge only (§5.2) | The ceremony protocol above; a peer-side store of prior edges so "renewal" is distinguishable from "first" | Founder |
| **Multi-hop delegation chain** | `nip26_delegator_pubkey` + `issuer_pubkey` | The pointer to the parent's credential; `cred_version: 2` may add a chain array. The **rule** is defined now (`05` §4.4.2) and `issuer_pubkey == nip26_delegator_pubkey` is required in v1 precisely so a v2 that relaxes it is a visible change | Chain transport; an attenuation rule over commitments, not only over tokens | Engineering, later gate |
| **Value plane / mandates** | `value_mandate_ref` | A reference only; enforcement stays in `satnamd` (`04:102`). The credential **cannot prove a cap** (`05` §4.4.3) | `satnamd` mandate tree; the daemon's own review | Founder |
| **Daemon-side enforcement (`satnamd`)** | not in this repository | The correct home for the value plane (`04:102`). Needs a Supabase client, a service-role credential, a tenant reference on `Capability`, and a fail-closed policy for database unavailability (`02` §2) | Its own change-group and security review, in a different repository | Founder |
| **Session / batch signing token** | the card authorisation payload | Would add `count` or `expires` to the payload and relax the per-event binding. **Deliberately not designed**: it would let one tap authorise events the operator never saw, which is the property C-6 exists to establish | A founder decision that accepts the weaker binding; a UI that shows every event in the batch | Founder |
| **Verify-only PIN store** (so a vault reader cannot mint tokens) | `pin-gate.ts` storage + a `pin_verifier_version` marker | Store `HMAC(argon2id_output, "satnam:pin-verify:1")` for verification and derive `ceremony_key` from the typed PIN at use time. Lazy rewrite on the next successful PIN entry | A format decision (the stored record changes); a migration path for existing PINs; acceptance that every token verification needs the PIN in memory | Founder |
| **N424 256-bit variant** | the key length is a parameter in this design | `IssuerKey` is 16 bytes today (`nfcIssuer.ts:10`); a 256-bit tag changes the KDF chain, not the credential or the gate | **`[REQUIRES VERIFICATION]`** — no shipping product is asserted (`08:94`). If one ships, the key length is a parameter, not a constant, in the card verifier | Founder, on evidence |
| **Repair of the Proof of Life primitive** | `proof-of-life.ts` | Not patched here: doing so without the ceremony protocol would create a second half-built primitive (`05` §9). Its four defects stand: no challenge field, fabricated `welcomeMessageHash`, literal `bilateral: true`, `'pubkey' as any` slot (`05` §2.9) | The ceremony design | Founder |

**Two deferrals are *rejections*, not postponements, and are recorded as such:** carrying all active delegations in a credential (the union of kinds is a privilege escalation) and "refuse when ambiguous" without supersession (it bricks the second delegation while nothing can revoke the first). D-2's adoption of supersession makes the second safe later; the first stays rejected.

---

## 14. Assumptions, conflicts, and claims requiring verification

### 14.1 Assumptions

1. **The device clock is not defended against.** Stated in §5.2 and §12.1. A wrong clock extends the effective window; nothing local can detect it.
2. **The device honours its own credential store.** The predicate is a correctness pre-check, not an enforcement boundary (`05` §5.4, `04:104`). A compromised device bypasses the credential check and, per §7.11, the card arm too.
3. **Postgres referential-action semantics** — an FK `SET NULL` fires a `BEFORE UPDATE` row trigger, and a cascade `DELETE` fires a `BEFORE DELETE` row trigger — are taken from documented behaviour, not observed. G2 and G2b both recorded this; nothing here changes it.
4. **The apply-step behaviour of `ALTER TABLE ... ADD CONSTRAINT` against a bannered table** is taken from documented behaviour, not observed.
5. **The PIN tests mock argon2id**, so they prove ordering and accounting, not KDF strength (§12.3).

### 14.2 Conflicts, surfaced rather than reconciled

1. **`05` §2.2 said the getter returns eight fields.** It returns seven. Corrected at §2.12; the finding is unaffected.
2. **`05` §5.1 called `authorizeRequest` "untouched" while §9 said it becomes a wrapper.** This document resolves it: `authorizeRequest` keeps its **signature and behaviour**, its method/kind logic is extracted into a named helper, and the file's diff is described accurately in §11.3.
3. **`05` §7.2 claimed "the objective sentence carries the qualifier" without carrying it.** K7 item 5 performs the correction in this document, which governs.
4. **`08`'s "one gate, two consumers" describes a target, not the tree.** §2.1 and §2.2 state what exists: zero token consumers, and a payment PIN that is a different construction.
5. **`08` Part 5 says a smart card is chosen "because N424 tags do not hold enough memory" (`04:26`), while `08` Part 6 says "N424 remains the primary carrier".** `08` governs and is later; the design follows Part 6 — N424 primary, smart card deferred — and does not design a card layout.
6. **D-1 names four facts; §3.2 signs seven.** Declared as an extension, flagged as an item for founder confirmation (§17). If declined, the rung is renamed and `delegated` carries scope.

### 14.3 Claims requiring verification

- **RV-1 — PostgREST's error shape for a named constraint.** The `23505` discrimination depends on the constraint name being recoverable. If it is not, the fallback is a pre-check read, racy but harmless because the constraint remains the arbiter. Carried from `05` RV-1.
- **RV-2 — the SUN counter's byte order on the wire.** The two implementations disagree (§2.8: `ntag424.ts:319-322` little-endian, `nfcIssuer.ts:55` big-endian). `[REQUIRES VERIFICATION]`; nothing in C-6 depends on cross-side comparability.
- **RV-3 — whether `@noble/curves`' `schnorr.verify` accepts a 32-byte digest as the message.** It is used that way today (`nip26/verify.ts:149-158` signs and verifies a SHA-256 hash), so the pattern is established in this codebase; the BIP-340 library treats a 32-byte message as an already-hashed message. Confirmed by the existing usage, not by reading the library source.
- **RV-4 — that no writer outside this repository touches `delegated_authority`.** G2 searched `satnamd` and found zero references (`02` §2); `05` RV-4 did not re-run it and neither did I. No decision depends on it, because the credential is minted by this function.
- **RV-5 — that `getNip46Pairing`'s field drop has no compensating caller today.** It is an observation about the getter; the delegated path now refuses an undeclared scope, so the consequence is contained even if a caller exists.
- **RV-6 — the N424 256-bit variant.** No source; not designed against (`08:94`).

---

## 15. Risks, blockers and dependencies

**Blocking, inherited.** `015` cannot be applied until `010` is lifted, and `010` is bannered (`010:2`). Nothing here proposes lifting it. The full dependency set is `008`->`013`, `011`->`014`, `010`->`015`; numeric order is **not** a valid apply order while the banners stand (`05` §3).

**Blocking for `delegated` assurance.** The NIP-26 token refusal (`register-identity.ts:918-934`, `binding-payload.ts:17-21`) is intact and nothing here reverses it. Every credential minted in this change-group is at most `issuer-bound`. That is a real rung and it is honestly labelled; it is not `delegated`.

**Blocking for the card's load-bearing property.** The FROST share (§7.11). Until it lands, the card is a ceremony against a stolen device and not a factor against a compromised one. The founder should read that sentence twice, because it is the difference between the ambition and the delivery.

**Design risk 1 — a second canonicaliser.** Mitigated by one leaf module (`canonical/json.ts`), one test file, and a grep assertion that no other module stringifies a hashed payload.

**Design risk 2 — the credential and the row drift.** Mitigated by `not_after` and by the commit phase reading rows at mint. Two drift directions are fail-closed (a lengthened expiry or a reactivated status makes the device refuse earlier than the server would allow); two are over-permissive and bounded by `W` (a shortened expiry, and a revocation the device has not seen).

**Design risk 3 — the window is treated as enforcement.** Mitigated by §5.2, §12.1's qualifiers and §7.11. The residual is a reader who skips them.

**Design risk 4 — the card arm is mistaken for a presence proof to third parties.** Mitigated by §7.10 and §7.11: the arm is a per-event authorisation to the device, not a proof a peer can check.

**Operational risk — one tap per event.** §7.11. If the founder needs unattended signing, that is a scope decision (session tokens) and it weakens the binding; it is not a tuning parameter.

**Dependency — the test double must emulate `se_chain_unique` and `da_one_active_per_delegatee`.** A fake that only records inserts proves nothing about criteria 8 and 9 or about K10.

---

## 16. What did not happen

No code was written and no file under `src/`, `netlify/`, `tests/` or `database/migrations/` was created or modified. The only writes in this session are the checkpoint and this document, both inside the planning folder. No migration was created or applied. No database, relay or `.env` file was contacted. No credential was read. No branch was created or switched. No commit was made. No subagent was dispatched. No process was spawned. No banner was lifted or proposed to be lifted. No smart-card hardware was designed. The FROST card share was not designed; only its seam was named. Commit SHAs created: **none**.

---

## 17. Required output format

**Objective.** Produce the G1c final design revision before Implementation: close G2b's K1–K11 and its three High findings, implement founder decisions D-1 to D-4, design the new C-6 dual-use PIN gate with its sequence placement and typed reasons, restate the corrected digest composition in full, and revise the diff, test and deferral plans — design only, no code and no live contact.

**Inputs used.** `08-founder-decisions-and-n424-dual-use-scope.md` (governing, read in full), `06-security-design-verdict-g2b.md` (414 lines, read in full), `05-design-revision-engineering-lead.md` (933 lines, read in full), `02-security-design-verdict.md` (413 lines, read in full), `00-work-order.md` and `04-founder-decisions-and-architecture-amendment.md` (read in full); and, read directly rather than taken from citations: `src/lib/nfc/pin-gate.ts` (349 lines) and `src/lib/nfc/ntag424.ts` (525) in full; `src/lib/nip46/bunker.ts` (306) in full; `src/lib/nip46/presence.ts` :65-77; `src/lib/vault/vault.ts` regions 410-449, 553-597, 600-680, 820-891, 990-1079; `src/lib/vault/types.ts` :71-79, :88-141, :278-307, :574-603; `src/lib/ots/nip03.ts` in full; `src/lib/nip26/verify.ts` and `nip26/construct.ts` cited regions; `src/lib/nip98/verify.ts` :224-252; `src/lib/nfc/proof-of-life.ts` :230-299 and targeted search; `src/hooks/useNfc.tsx` :155-254; `src/pages/AuthPage.tsx` :615-667; `netlify/functions/register-identity.ts` :476-505 and :912-1006; `tests/lib/nfc-pin-gate.test.ts` in full; `tests/lib/nip46-bunker.test.ts` targeted; `database/migrations/010_bot_identity_and_delegation.sql` :200-275 and line-numbered search; `014_sign_event_audit_append_only.sql` in full; `scripts/check-invariants.mjs` S8/S9; `package.json`; and, in `satnamd`, `src/lib/nfcIssuer.ts` (123), `src/lib/nfc/verifier.ts` (48), `src/lib/vault/pinGate.ts` (29), `src/lib/auth/pinVerifier.ts` (97) in full.

**What I found, drafted or changed.** Found: the operation token has **no consumer** and the payment PIN is a different construction (bcrypt, one global hash, no payload binding), so "one gate, two consumers" is a target rather than the tree; the client SUN counter check is **skipped in practice** because no counter store is ever wired; the PIN gate's only production call site uses a synthetic `vault:<npub>` uid, not a card; the lockout is **bypassable by reload** and the token path is an **unaccounted oracle**; the PIN gate's stored verifier is **byte-identical to the vault's NFC wrapping key**; `verifyOperationSignature` verifies a key that travels inside the signature; the two SUN decoders **disagree on counter byte order**; `014` has a TRUNCATE guard the prior "trigger pair" wording omitted; and the vault getter returns seven fields, not eight. Drafted: D-1's commitment object and two-phase write with one new action; the `issuer-bound` rung and the deletion of `anchored`; D-2's schema, markers and atomic function; D-3's three-plane table and the `not_after` clamp; D-4's two-word fix; C-6's payload, token, verifier seam, nineteen typed reasons, sequence placement and PIN-path integrity requirements; the corrected digest composition with `prev_hash` in it; and the K1–K11 closures with their tests. Changed: nothing outside this planning folder.

**Assumptions and conflicts.** Recorded in §14 and not silently reconciled: the D-1 commitment signs seven facts where D-1 names four (declared as an extension and flagged for confirmation); `08`'s "one gate, two consumers" is a target, not the current state; `05`'s "eight fields" is wrong; `05`'s objective-sentence claim is performed here rather than asserted; and `08` Part 5's smart-card rationale conflicts with its own Part 6, which governs.

**Claims requiring verification.** Six in §14.3: PostgREST's constraint-name shape; the SDM counter's byte order; the Schnorr-over-digest convention (established by existing usage, not by library source); whether any writer outside this repository touches `delegated_authority`; whether the pairing getter's drop has a live caller; and the N424 256-bit variant. None is load-bearing for the design as written.

**Risks, blockers and dependencies.** `015` remains blocked on `010`'s banner and nothing here proposes lifting it. `delegated` remains blocked on the token refusal, which is not reversed. The card's load-bearing property remains blocked on the FROST share, which is deferred with its seam named. The principal residual risks are that the card arm is mistaken for an enforcement boundary, and that the validity window is mistaken for enforcement; §5.2, §7.10, §7.11 and §12.1 exist to prevent both.

**Recommended next action.** Open G3 against this document for the items in §11, with two founder confirmations taken in parallel: (a) the D-1 commitment signing seven facts rather than four (§3.2), and (b) the acceptance that the card is not load-bearing until the FROST share lands (§7.11). Keep Q1–Q5 from G2 on the G4/G5 checklist. Do not apply `015`, and do not lift any banner.

**Founder approval required: Yes.** For the D-1 commitment's seven-fact scope (a refinement of D-1's four), for C-6's operational consequence (one tap and one PIN per event, so no unattended signing), for the deferred payment consumer and the dependency decision it carries, and at every later gate that touches the bannered migrations, the vault format, or any live database.

---

## 18. Lesson candidates (staged inline, not written to any ledger)

**2026-10-21 — A token constructor with no consumer is not a gate.** `createOperationToken` was payload-generic and correct, and nothing called it; the payment path used a different PIN construction entirely. When a design says "reuse the existing gate", count the consumers before believing the gate exists. Source: satnam G1c, §2.1–§2.2.

**2026-10-21 — A pessimistic default must be checked at the code path where the state is loaded, not only in memory.** `verifyPin` tested the lockout before loading the persisted counter, so a page reload bought an attempt and a correct guess cleared the lockout. Any lockout whose state is persisted must be loaded before it is enforced. Source: satnam G1c, §2.5, PIN-1.

**2026-10-21 — Two KDF outputs that are equal by construction are one secret with two jobs.** The PIN gate's "verifier" and the vault's NFC wrapping key were the same 32 bytes; both were correct in isolation and jointly a key-reuse defect. Domain-separate a MAC key from a KEK even when the input is the same. Source: satnam G1c, §2.6, PIN-5.

**2026-10-21 — A verification function that parses its key out of the value it verifies proves only self-consistency.** `verifyOperationSignature` accepted a public key embedded in the signature blob. A "verify" method is not a gate unless the verification key comes from somewhere the subject does not control. Source: satnam G1c, §2.7.

**2026-10-21 — When two implementations of one wire format disagree, neither may be assumed correct and neither floor may be compared.** The client and server decode the same SUN counter with opposite endianness. Keep the floors separate and mark the byte order `[REQUIRES VERIFICATION]` rather than picking the one that looks right. Source: satnam G1c, §2.8.

**2026-10-21 — An assurance ladder that adds a rung above the top must be checked for dependency, not for ordering.** The durable fix for `anchored`-without-`delegated` was to delete the rung, not to reorder it; and the same discipline applies to a reserved seam that would attach above it. Source: satnam G1c, §3.4, K2.

**2026-10-21 — A signature over server-constructed bytes is a different artefact from a client-supplied policy, and the distinction is what makes a fourth path possible.** The prior refusal was aimed at content; a signature over content the server derived is not the thing refused. State the artefact difference, not just the mechanism. Source: satnam G1c, §3.6.

**2026-10-21 — A partial unique index and a two-statement client write cannot both be correct.** Supersession needed a transaction; the design had to add one SQL function rather than a compensating write. When a constraint and a write pattern conflict, the constraint is the requirement and the write pattern is the variable. Source: satnam G1c, §4.3, K10.

**2026-10-21 — "PIN-protected" is a claim about attempt accounting as much as about cryptography.** A PIN gate whose lockout resets on reload and whose token path takes unlimited guesses is a ten-thousand-guess gate. Whenever a factor is named in a design, name its limiter and the code path that enforces it. Source: satnam G1c, §7.8.


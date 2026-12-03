---
type: plan
date: 2026-10-21
project: satnam-v0.2
status: complete
gate: G1e — design patch closing the six blocking conditions of G2c
role: engineering-lead
plan_id: 22-plan-bot-mother-lineage-expiry-build
amends: 09-design-final-engineering-lead.md
governed_by: 11-founder-decision-tap-tiers-and-scope-clarification.md
closes: [C-G2c-1, C-G2c-2, C-G2c-3, C-G2c-4, C-G2c-5, C-G2c-6, SEC-G2-BM-43, SEC-G2-BM-44, SEC-G2-BM-45, SEC-G2-BM-46, SEC-G2-BM-47, SEC-G2-BM-48, SEC-G2-BM-49]
tags: [bot-mother, spawn-log, lineage, expiry, delegated-authority, credential-envelope, g2c-conditions, design-patch, satnam-v0.2]
---

# Design Patch — G1e, closing G2c's six blocking conditions

**What this is.** A bounded amendment to `09-design-final-engineering-lead.md` (1,471 lines). It changes only what `12-security-gate-verdict-g2c.md` §6 requires (C-G2c-1 to C-G2c-6) and applies the seven non-blocking corrections SEC-G2-BM-43 to -49 in the same pass. It does not restate the design. Where a sentence is unchanged, it is not reproduced.

**What this is not.** No code was written. No file under `src/`, `netlify/`, `tests/` or `database/migrations/` was created or modified. No migration was created or applied. No database, relay, `.env` file or credential was contacted. No branch was created or switched. No commit was made. No banner is lifted or proposed to be lifted. Nothing G2c approved is re-opened. Commit SHAs created by this task: **none**.

**Checkpoint:** `checkpoint-engineering-lead-g1e-2026-10-21.md` in this folder, created before the first command and updated after each completed step.

---

## 1. The six conditions, closed — one table

| Condition | Finding | Closure | Where |
|---|---|---|---|
| **C-G2c-1** | SEC-G2-BM-38 | `issued_at`, `binding_status` and `deleg_status` join the issuer-signed commitment. Commitment **9 → 12 members**; the credential stays **27**. The refresh model is stated: a device cannot refresh; every refresh is a new issuer-signed commitment. | §3 |
| **C-G2c-2** | SEC-G2-BM-39 | The Tier 2 set is defined as a closed list with its gate per act. **Zero** Tier 2 acts in this change-group are event-signing acts, so the card arm has no Tier 2 caller and is **not** applied to Tier 1. §7.11's "no unattended signing" claim is replaced by the tiered statement, and the Tier 1 gap is stated as a gap. | §4 |
| **C-G2c-3** | SEC-G2-BM-40 | The issuer source is named on both halves (`delegated_authority.delegator_pubkey`, `role_grants.granted_by_pubkey`), the delegatee/subject equality is required before recomputation, the binding load is disambiguated to `subject_pubkey`, and the bot-action rate limit is applied. | §5 |
| **C-G2c-4** | SEC-G2-BM-41 | Three all-or-none cross-member invariants are enforced in the strict parser, and 3k refuses a null kind list instead of skipping it. | §6 |
| **C-G2c-5** | SEC-G2-BM-42 | The authorised object carries the request and the subject under a module-private brand; the `PinGate` that verified the PIN is handed to the verifier as a typed handle, not re-created. | §7 |
| **C-G2c-6** | SEC-G2-BM-50 | PIN-6 is scoped to a **purpose-typed uid** with two closed grammars: card `^[0-9a-f]{8,16}$`, software `^vault:npub1[bech32]{58}$`. The verdict's suggested `^vault:[0-9a-f]{64}$` is **wrong for this tree** and is corrected with evidence. | §8 |

**One correction to the instruction's arithmetic.** The brief says the signing route "costs two members". It costs **three**: `issued_at` is one member and the two status fields are two, so nine + three = twelve — which is also the verdict's own arithmetic in C-G2c-1(a). The credential gains **zero** members: all three are already members 5, 10 and 12 of the 27-member set (§8.5).

---

## 2. Claims about existing behaviour, verified in this session

Every claim this patch makes about the tree was read directly, at the line cited. None is carried from a prior document on trust.

| Claim | Evidence |
|---|---|
| The registration PIN uses a synthetic uid, not a card uid | `AuthPage.tsx:653` builds `vault:` plus `derivedNpub`; `:654` `createPinGate(getVault(), uid)`; `:655` `await gate.setupPin(pin)` |
| `derivedNpub` is a bech32 **npub**, not 64-hex | `AuthPage.tsx:615` `setDerivedNpub(derived.npub)`; `keygen.ts:133` `npub: encodeNpub(...)`; `keygen.ts:62-64` `bech32.encode('npub', bech32.toWords(pubkeyXonly))`; pinned sample `npub1az708q3…` at `keygen.ts:19` |
| The gate builds a vault path from the uid | `pin-gate.ts:269-270` `storeNfcKey(this.config.cardUid + '#verifier', ...)`; factory `:341` `createPinGate(vault, cardUid)`; constructor `:88-91` |
| The hook caches one gate per uid | `useNfc.tsx:159-166` `if (!pinGateCache.current.has(uid)) ... set(uid, createPinGate(vault, uid))` |
| One non-hex placeholder uid remains in the hook | `useNfc.tsx:180` `_getPinGate(cardUid ?? 'default')`; `useNfc` has no caller in `src/` (only its definition and doc comment) |
| Existing PIN tests use card-shaped uids | `tests/lib/nfc-pin-gate.test.ts:82` `cardUid: 'aabbccddee1122'`; `:253` `createPinGate(vault as any, 'aabb1122')` |
| `bot_bind` and `bot_delegate` apply the bot rate limit and record on success | `register-identity.ts:769` / `:881`; `:898` / `:1007`; `bot_approval_policy` at `:1022` / `:1088` |
| `bot_delegate` writes `delegator_pubkey` from the authenticated caller | `register-identity.ts:990` `delegator_pubkey: pubkey` |
| `bot_bind` writes the role grant with `granted_by_pubkey` from the caller | `register-identity.ts:869-875`, `:873` `granted_by_pubkey: pubkey` |
| `role_grants.granted_by_pubkey` exists and is grammar-checked | `010:286`; `010:290` `UNIQUE (group_id, subject_pubkey, role)`; `010:297-299` `rg_grantor_hex` |
| The action allowlist holds nine strings | `register-identity.ts:484-487` |
| The binding role vocabulary is wider than the bot's | `010:158` `role IN ('guardian','steward','adult','offspring')`; `register-identity.ts:792-796` refuses anything but `adult`/`offspring` |
| `authorizeRequest` ends in a single boolean return | `bunker.ts:201` `return { authorized: true };` |
| `05`'s test plan still carries the deleted rung and the 30-minute future rule | `05:719` "`anchored` requires a structurally valid kind:1040 reference"; "a credential whose `issued_at` is 30 minutes in the future is malformed" |
| `05` names the genesis predecessor only as "the zero sentinel" | `05:624` |

**One correction to the verdict's own pointer.** SEC-G2-BM-45 calls the fourth wrong reference "§7.11's `seam_ceremony` row". §7.11 has no table and no `seam_ceremony` row; the row is **§8.5's member table, row 22** (`seam_ceremony` … "Ceremony seam (§12)"). The substance of the finding is right; the location is §8.5.

---

## 3. C-G2c-1 — the window and statuses are issuer-signed

### 3.1 The change, in one paragraph

`issued_at`, `binding_status` and `deleg_status` are added to the server-constructed commitment. The commitment is always twelve members, with nulls where a member does not apply. The credential's 27-member set is unchanged. `not_before` is **not** added: it is not a member of the credential's closed set (§8.5) and the word does not occur in the design, `05`, `06`, `11`, `12` or `src/` except for one comment about a NIP-26 `created_at>T` condition at `src/lib/nip26/verify.ts:53`. The condition's "if present" clause therefore does not fire. `issued_at` is the start bound, and `not_after` becomes a deterministic function of signed inputs.

### 3.2 Exact revised text — §3.2

**Line 240, replace:**

> The commitment is a **separate canonical object**, not the credential. It is what the issuer signs. It exists separately because the credential contains fields the server computes *after* the signature (statuses read at mint, `issued_at`, `cred_digest`) and fields the device may never see; signing the credential would require either a second round trip after minting or a post-signature mutation, and both are worse than one extra object.

**with:**

> The commitment is a **separate canonical object**, not the credential. It is what the issuer signs. It exists separately because the credential carries its own `cred_digest` and the `issuer_signature` itself, so a signature over the credential would be circular — the digest covers the signature. The commitment is the unsigned fact set: twelve members, eleven of which are also credential members, plus `commit_version`, which the verifier derives from `cred_version` (rebuild rule below).

**Line 242, replace:**

> Nine members, alphabetical (the canonical order), with the founder's four named first:

**with:**

> **Twelve members**, alphabetical (the canonical order), with the founder's four named first. The set is **always twelve, with nulls** — never a conditional shape. On a binding-half commitment the four delegation members (`deleg_allowed_kinds`, `deleg_expires_at`, `deleg_ref`, `deleg_status`) are all null; on a delegation-half commitment they are all non-null (C-G2c-4). A third-party verifier must be able to rebuild the same twelve keys for either half:

**Replace the nine-row table (lines 244–254) with these twelve rows, in this order:**

| Member | Type | Null? | Source | Why it is signed |
|---|---|---|---|---|
| `binding_expires_at` | ISO or null | yes | `nostr_identity_bindings.expires_at` | **D-1's fourth fact.** The death date the issuer is authorising |
| `binding_ref` | uuid | no | `nostr_identity_bindings.id` | **D-1's third fact.** Which identity row, not merely which pubkey |
| `binding_status` | `active`, `suspended` or `revoked` | no | `nostr_identity_bindings.status` (`010:156`) | **C-G2c-1.** The status the issuer saw. A post-mint flip breaks the signature |
| `commit_version` | int | no | `1` | Dispatch; the verifier derives it from `cred_version` (rebuild rule) |
| `deleg_allowed_kinds` | int[] or null | yes | `delegated_authority.allowed_kinds` | **Extension:** what the delegation permits; non-empty when non-null |
| `deleg_expires_at` | ISO or null | yes | `delegated_authority.expires_at` | **Extension:** when the delegation ends |
| `deleg_ref` | uuid or null | yes | `delegated_authority.id` | **Extension:** which delegation row |
| `deleg_status` | `active`, `revoked` or `expired`, or null | yes | `delegated_authority.status` (`010:220`) | **C-G2c-1.** Same rule as `binding_status`; null on a binding-half commitment. **No `suspended`** |
| `group_id` | uuid | no | `nostr_identity_bindings.group_id` | **D-1's first fact.** The tenant |
| `issued_at` | ISO | no | server clock, fixed at phase 1 | **C-G2c-1.** The start of the window, now issuer-signed. `not_after` is recomputed from it, so a holder cannot extend the window |
| `role` | `adult` or `offspring` | no | `nostr_identity_bindings.role` | **D-1's second fact** |
| `subject_pubkey` | 64-hex | no | `nostr_identity_bindings.pubkey` | The key being authorised; without it the signature authorises nobody in particular |

**Insert immediately after the table, before "The extension, declared rather than smuggled":**

> **The rebuild rule — required so a peer can verify the signature from the credential alone.** Every commitment member except `commit_version` is a credential member. For `cred_version: 1` the verifier sets `commit_version = credential.cred_version` (both are `1`) and builds `domain_tag("authority-commitment", credential.cred_version)`; it then rebuilds the twelve-member object from the credential's own members and verifies `issuer_signature` over the digest. The v1 parser refuses any `cred_version` other than `1` as `authority-credential-malformed`, so there is exactly one mapping in v1. A future `cred_version` that changes either member set must state its own mapping; that is a `cred_version: 2` design obligation, not something an implementer may infer.

**Line 256, replace the first sentence and the "when `deleg_ref` is non-null" clause:**

> **The extension, declared rather than smuggled.** D-1 names four facts: group, role, binding identity, binding expiry. This design adds the three delegation facts (`deleg_ref`, `deleg_allowed_kinds`, `deleg_expires_at`) when `deleg_ref` is non-null, for one reason: …

**with:**

> **Two extensions, both declared.** D-1 names four facts: group, role, binding identity, binding expiry. This commitment carries those four, the three **delegation** facts (`deleg_ref`, `deleg_allowed_kinds`, `deleg_expires_at`) **on every commitment — null when there is no delegation**, and the three **window/status** facts C-G2c-1 requires (`issued_at`, `binding_status`, `deleg_status`). The reason for the delegation facts is unchanged: `deleg_allowed_kinds` is the field that determines **what may be signed**, and a signature that did not cover it would let a credential carry any kind list under a valid issuer signature. The reason for the window/status facts is that without them `W` bounds an honest device's self-restraint, not the artefact: a holder could re-stamp `issued_at`, flip a status to `active`, and `verifyCredential` would still return `issuer-bound`, because the nine original members are untouched (SEC-G2-BM-38). **This is a founder-visible refinement of D-1's wording, not a silent one**, and it is flagged in §17 as a confirmation item. If the founder declines the three window/status members, C-G2c-1's route (b) applies — the claim narrows and §3.4, §3.5 item 5, §5.1 and §8.6 must say the window and statuses are honest-device properties, not peer-verifiable. The two extensions are separable; declining one does not change the other.

**After the signature block at line 273, append:**

> Because all twelve members are derivable from the credential (the rebuild rule above), the credential is self-verifying: the verifier rebuilds the same bytes the issuer signed, and any change to a signed member — including `issued_at` or a status — fails the signature rather than failing a later comparison.

### 3.3 Exact revised text — §8.6

**Table row, replace:**

> | `commitment_digest` | the domain tag and the nine commitment members | `issuer_pubkey` (the verification key is not inside what it verifies); `issued_at`; statuses; every other credential member |

**with:**

> | `commitment_digest` | the domain tag and the **twelve** commitment members | `issuer_pubkey` (the verification key is not inside what it verifies); `not_after` (recomputed from signed inputs and checked for equality at 3d); `issuer_signature`; `cred_digest`; and every credential member outside the twelve (the five `seam_*`, the three `nip26_*`, `spec_hash`, `birth_row_hash`, `binding_birth_depth`) |

**Replace the whole "consequence an implementer must not 'fix'" paragraph (line 1044) with:**

> **What the signature now covers, and what it still does not.** Because `issued_at` and both statuses are commitment members, the issuer's signature vouches for *when* the credential was minted and *what the statuses were at that moment*. It does **not** vouch for `not_after` directly: `not_after` is recomputed from the signed `issued_at`, the signed death dates and the published `W`, and 3d requires equality, so a holder cannot extend it. It does **not** vouch for a status change after `issued_at`: a revocation or suspension after mint is invisible to the holder until the next credential, and `W` bounds that lag because the holder cannot move `issued_at` forward. A verifier that needs the authority to be live *now* is asking for a different artefact; the honest answer is that this one is a signed statement with a bounded age.

### 3.4 Exact revised claims — §3.4, §3.5 item 5, §5.1, §15

**§3.4, `issuer-bound` row — "what the verifier must be able to prove" gains:**

> … `issuer_signature` verifies under it over the recomputed `commitment_digest` of the **twelve-member commitment, including `issued_at` and both statuses as of mint**

**§3.4, `issuer-bound` and `delegated` rows — "what it does not prove" gains:**

> that the authority is still live **now** — a status change after `issued_at` is invisible until the next mint, and `W` bounds that lag

The `delegated` row's existing "that the credential is current — that is the window" is replaced by that clause; a signed window proves currency up to `not_after`, not liveness after issuance.

**§3.5 item 5, replace:**

> **That the credential is current.** The window bounds that (§5).

**with:**

> **That the credential is current *now*.** The window bounds the credential's **age**, not the authority's liveness: `issued_at` is issuer-signed and `not_after` is recomputed from it, so a holder cannot extend the window, and a credential past `not_after` is refused at 3d (§5). What the signature cannot show is a revocation or suspension after `issued_at`; `W` bounds that lag, and the next mint ends it.

**§5.1 — insert after "The credential's `not_after` is `issued_at + W` before clamping.":**

> **`W` is now a property of the artefact, not of the device.** `issued_at` is inside the issuer's signature and `not_after` is the clamp of §5.3, so a device cannot re-stamp itself into a later window; a credential past `not_after` is refused whether or not the device refreshed. That is what makes the revocation-lag bound a bound on the **credential** rather than on an honest device's self-restraint. It does **not** make `W` an enforcement boundary against a compromised device (§7.11) and it does not make `W` a value-plane control (next paragraph).

**§15, "Design risk 3" — append to the mitigation sentence:** "and by C-G2c-1's signing of `issued_at`, which makes the window a bound on the artefact; the local-clock qualifier and the compromised-device limit remain."

### 3.5 Exact revised text — §3.3, phase 1 and phase 2

**Phase 1, replace steps 1–3 with:**

> 1. fix `issued_at = renderTimestamp(server clock)` and build the commitment from the rows they just wrote plus that value — `issued_at` is fixed **here**, because the issuer signs it and phase 2 may not re-stamp it;
>
> 2. compute `commitment_digest` with the leaf canonicaliser over the twelve members;
>
> 3. return `{ …, commitment, commitment_digest, commitment_version: 1, issued_at }` alongside the four birth-proof values (`spawn_seq`, `spawn_row_hash`, `parent_row_hash`, `genesis_row_hash` — `05` §7.1).

**Phase 2 request, replace with:**

> `{ action: 'bot_authorize', mode: 'prepare' | 'commit', group_id, subject_pubkey, delegation_id?, issued_at?, commitment_digest?, issuer_signature? }`

`prepare` returns the commitment; `commit` returns the credential. `issued_at`, `commitment_digest` and `issuer_signature` are present only in `commit`. `issued_at` is carried in the commit request because it is a signed member that is not a row value. It is not trusted: the server recomputes the digest over the supplied `issued_at` and the rows, and the issuer's signature is the arbiter. A client that changes `issued_at` produces a digest the issuer did not sign.

**Phase 2, replace the numbered list (steps 1–9) with the list in §5.3 below.** C-G2c-3 rewrites it in full. The mint step within that list sets `issued_at` to the committed value, not to the clock.

### 3.6 Refresh after the window is signed — new §5.4

**Insert after §5.3, before §6:**

> ### 5.4 Refresh, now that the window is signed
>
> **A device cannot refresh its own credential.** `issued_at` is inside the issuer's signature and `not_after` is derived from it, so any device-side re-stamp changes a signed member and the signature fails. That is the point of the change: it is what makes `W` a bound on the artefact.
>
> **Refresh is a re-commit, not a re-bind.** The **issuer** calls `bot_authorize` in **prepare** mode with `group_id`, `subject_pubkey` and the existing `delegation_id`; the server runs the same NIP-98 and guardian/steward checks, loads the rows, builds the commitment with a **fresh** `issued_at`, and returns `{ commitment, commitment_digest, issued_at }`, writing nothing. The issuer signs the digest and calls `bot_authorize` again in **commit** mode with the signature, and the server mints. The cadence is `W/2 = 12 h`. The credential is returned to the issuer, exactly as at first mint; its delivery to the subject's device is the local-custody assumption recorded in §6.4, not a path this patch designs.
>
> **Why refresh does not re-run `bot_bind` or `bot_delegate`.** `bot_bind` would collide with `UNIQUE (pubkey, group_id)` (`010:166`) and rewrite the birth; `bot_delegate` would run `da_supersede_and_insert`, revoking the live delegation and inserting a new one, so `deleg_ref` would change every twelve hours and every refresh would write a supersession. The prepare mode exists so a refresh is a **read and a signature**, not an authority write: `binding_ref` and `deleg_ref` stay stable for the life of the authority, and the only thing that moves is `issued_at`.
>
> The issuer of record must be reachable for each credential it keeps alive: on a delegation half that is `delegated_authority.delegator_pubkey`; on a binding half `role_grants.granted_by_pubkey`. For a Bot-Mother with many offspring, the mother signs each child's credential at least twice a day, and the refreshes must be staggered: the existing bot-action limit is **10 per hour per identity** (`register-identity.ts:238-261`), so a burst of more than ten commits is refused (`429`). That is a scale limit the founder should see (§12).
>
> **Three alternatives, and why each is rejected for this change-group.**
>
> 1. **A pre-signed batch of windows.** The statuses are signed members, so a batch signed at `T` asserts "active at `T`" for every window it covers. A suspension at `T + 1 h` would be invisible until the batch is exhausted — the exact defect C-G2c-1 closes. A future-dated `issued_at` also fails the 30-minute rule at 3d.
>
> 2. **A device-held refresh key.** That is the hole itself: the holder would sign its own window.
>
> 3. **A server-held status-attestation key, alongside the issuer's signature.** This would let the server refresh statuses without the delegator, but it adds a new signing key, its distribution and rotation, and it makes the peer trust the server — a different artefact from "checkable offline with no server and no relay" (§3.4). It is a founder decision and a separate design, not a patch.
>
> **The cost, stated plainly.** A credential whose issuer cannot be reached for `W` stops signing at `not_after` (`authority-credential-expired`); there is no grace on the device path (§5.2). This is the price of making `W` a property of the artefact. It is also the one founder-visible consequence of C-G2c-1 route (a), and it is recorded in §12 of this patch as a confirmation item.

### 3.7 A consequential text fix — the `seam_share_commitment` sentence

This is not a new condition. It is required so the twelve-member closed set does not contradict two existing sentences.

**§7.11 item 1, replace:**

> **`seam_share_commitment`** — a reserved 64-hex member of the credential **and of the issuer commitment** (§3.2). Null in `cred_version: 1`; non-null is `authority-credential-malformed`. When the FROST work lands it supplies the card's FROST **verifying share** at mint time, *before* the commitment is signed, so the issuer's signature covers the share that will be required.

**with:**

> **`seam_share_commitment`** — a reserved 64-hex member of the **credential**. Null in `cred_version: 1`; non-null is `authority-credential-malformed`. It is **not** a commitment member in v1 (the twelve-member set in §3.2 contains no `seam_*`). When the FROST work lands it supplies the card's FROST **verifying share** at mint time, and `cred_version: 2` must add it to the commitment **before** it may be non-null — otherwise the issuer's signature would not cover the share the credential requires.

**§13, FROST row — replace "A credential member **and** a commitment member (both reserved, both null in v1, non-null refused)" with "A credential member today; a commitment member at `cred_version: 2`, added before the share may be non-null. Both are null and non-null-refused in v1."**

### 3.8 QA-runnable tests — C-G2c-1

All in `tests/lib/authority/credential.test.ts`, unless stated.

1. **Member set, both halves.** A binding-half commitment and a delegation-half commitment each canonicalise to exactly the twelve keys of §3.2, sorted; a set difference in either direction fails. The delegation half has four non-null delegation members; the binding half has four nulls.

2. **The window is signed.** Mint a credential; change `issued_at` **and** set `not_after` to the new clamp (so 3d passes), recompute the unkeyed `cred_digest`; `verifyCredential(parsed, { requiredAuthorisation: 'issuer-bound' })` returns `authority-credential-below-required` — the signature fails. A second case leaves `not_after` untouched and gets `authority-credential-malformed` at 3d, which is the derivation check firing before the signature.

3. **The statuses are signed.** Mint an `active` credential; flip `binding_status` from `suspended` to `active`, or `deleg_status` from `revoked` to `active`, and recompute `cred_digest`; the issuer signature fails. Then set `binding_status: 'revoked'` legitimately (signed) and assert 3e returns `binding-not-active`.

4. **`not_after` is the clamp, not a free member.** `not_after` one second beyond `min(issued_at + W, death dates)` gives `authority-credential-malformed`; one second earlier gives the same, because 3d requires equality. `not_after` is derived, not chosen.

5. **Future `issued_at`.** `issued_at` 30 minutes in the future gives `authority-credential-malformed` (carried from `05:719`); 29 minutes is accepted.

6. **Phase determinism.** Phase 1 and phase 2 over the same row and the same `issued_at` produce the same `commitment_digest`; a status changed between the phases produces a different digest and `bot_authorize` returns `409 commitment-stale`.

7. **No device refresh path.** A grep assertion that no module other than `bot_authorize` constructs a credential, and a test that the same signature presented with a later `issued_at` fails verification.

8. **Counts.** The credential's canonical set is still **27** keys; the commitment's is **12**. A one-key difference fails.

---

## 4. C-G2c-2 — C-6 scoped to Tier 2, and the gap stated

### 4.1 The Tier 2 set, as a closed list

The founder's categories are money movement, authority changes and spawn-log writes (`11` Part 1). In this change-group they resolve to the following acts and **no others**. "Everything else is Tier 1" applies to **signing** acts on the new delegated path; it does not reclassify pre-existing server actions outside this change-group's surface.

| Tier | Act | Where | Gate in this change-group | Event-signing? |
|---|---|---|---|---|
| **2** | `bot_bind` — creates a binding and a role grant; appends the birth | `register-identity.ts:764-894` | NIP-98 + `requireActiveGuardianOrSteward` on the exact group (`:806-809`) + bot rate limit (`:769`) + append-only spawn log. **Card not on path** | **No** |
| **2** | `bot_delegate` — inserts or supersedes a delegation; runs the tombstone sweep | `register-identity.ts:897-1018`; `da_supersede_and_insert` | NIP-98 + guardian/steward (`:967-970`) + rate limit (`:898`) + the unique active index + the atomic function. **Card not on path** | **No** |
| **2** | `bot_authorize` — mints the authority credential | new branch in `register-identity.ts` | NIP-98 + guardian/steward + rate limit (new, §5) + issuer resolution + signature verification. **Card not on path** | **No** |
| **2** | `bot_approval_policy` — writes an approval policy | `register-identity.ts:1021-1094` | NIP-98 + guardian/steward (`:1061-1064`) + rate limit (`:1022`) + `idx_apol_active_unique`. **Card not on path** | **No** |
| **2** | Money movement | none — the value plane is `satnamd`, deferred (`11` Part 5); the credential authorises no value (§3.5 item 6) | — | **No** |
| **2** | Spawn-log writes — birth, tombstone | birth: the append in `bot_bind`; tombstone: the sweep in `bot_delegate` (§4.4 step 4) | Service-role function only; the three append-only objects copied from `014`; one tombstone per binding. **Card not on path** | **No** |
| **1** | Routine signing inside a pre-authorised mandate — every other **signing** act | the bunker's signing path | **None in this change-group** (see §4.3) | Yes, by definition |

**How to read the table.** The first four rows are **acts**; the last two are **categories**, and the acts that implement them are the first four (`bot_bind` carries the birth; `bot_delegate` carries the tombstone; money has no act here). The overlap is the point: an act can carry two Tier 2 categories, and no fifth Tier 2 act exists in this change-group.

**Pre-existing authority actions outside this change-group's surface** — `group_create`, `member_consent`, `agent_deploy`, `rotate`, `update` — are **not classified here**. They are not signing acts and this patch does not re-tier them; calling them Tier 1 would be wrong, because Tier 1 is a signing category. Their gates are unchanged and out of scope.

**The operative fact.** **Zero** of the Tier 2 acts in this change-group is an event-signing act. They are all server-side writes authenticated by NIP-98 and a role. The card is a device ceremony and there is no server SUN verifier in this repository (the server-side verifier is `satnamd`, deferred). C-6 is therefore **a mechanism awaiting a Tier 2 signing act**: it has no Tier 2 caller and the card arm is exercised only by fixtures.

### 4.2 Replace §7.11's operational-consequence paragraph (line 868)

**Replace the whole paragraph beginning "The operational consequence, for the founder to weigh." with:**

> **The operational consequence, tiered by the founder's decision (`11` Part 1).** One tap and one PIN **per Tier 2 event**. That is the rule for money movement, authority changes and spawn-log writes — the acts a human must physically witness. It is **not** the rule for Tier 1: routine signing inside a pre-authorised mandate is unattended, and the mandate is enforced server-side by the daemon, which is **deferred** (`11` Part 2; §13). **In this change-group Tier 1 has no gate at all** — no card, and no mandate, because the daemon does not exist yet. A branch can therefore sign routine events with neither control until that change-group lands, and a reader must not infer a mandate check from this design. **Leaves never hold a card** (the founder's rule), so a leaf never takes the card path; a leaf's authority is the inherited mandate and its expiry, **neither of which is enforced in this change-group**. The card protects a branch's Tier 2 acts; it is not what protects a leaf and it is not what protects Tier 1. A session or batch token is not designed, because it would break the per-event binding for Tier 2.
>
> **And C-6 has no Tier 2 signing act to gate.** The Tier 2 acts that exist here are server-side writes and the card is not on their path (§7.12). `authorizeDelegatedRequest` is therefore a Tier 2 signing predicate with **no production caller** in this change-group; it must not be wired to a Tier 1 act to give it one. The existing `authorizeRequest` predicate has no production caller either (§12.1), so this is a statement about what the change-group builds, not about a live signing path.

### 4.3 New §7.12 — the Tier 2 classifier and the gate map

**Insert after §7.11, before §8:**

> ### 7.12 The Tier 2 set, and what gates it
>
> The tier boundary is defined by **act**, not by event kind, because this repository has no value plane and no authority-change event kind to test against. Inventing a kind predicate would classify acts the founder never named. The closed list is the table in §7.12.1.
>
> **7.12.1 The acts.** [The table in §4.1 above is reproduced here verbatim in the amended design.]
>
> **7.12.2 The gate rule.** The card arm (3p–3r of §7.6) applies to a **Tier 2 signing act** and to no other. A Tier 1 signing act must not be routed through `authorizeDelegatedRequest`; it has no gate in this change-group and the design says so rather than implying one. A Tier 2 **server** act is gated by its server controls (NIP-98, role, rate limit, database constraints), not by the card; the card is not claimed for it.
>
> **7.12.3 The test that keeps the boundary honest.** `authorizeDelegatedRequest` has no caller outside `tests/`, and `authorizeRequest` does not call it. A QA grep assertion pins both. If a future change-group adds a Tier 2 signing act, it adds the classifying entry and the caller in the same change, and this section is amended — not silently overridden.
>
> **7.12.4 The issuer's own ceremony is not card-gated here.** `bot_authorize` receives an `issuer_signature` and verifies it; it does not require the issuer to have tapped a card. The issuer is a human authority (a delegator or a granting guardian), and the card ceremony on the issuer's device is **not designed in this change-group**. That is a named gap in the Tier 2 story, not an implied control.

### 4.4 Two smaller edits

**§7.6, after the sequence table, insert:**

> The card steps **3p–3r are the Tier 2 arm**. This function is the Tier 2 predicate; it is not the Tier 1 signing path (§7.12.2), and no caller may route routine signing through it.

**§12.1, second qualifier — append:**

> `authorizeDelegatedRequest` is the Tier 2 predicate of §7.12 and has no Tier 2 signing act to authorise in this change-group; "wired to nothing" is now a scope fact, not only a test-coverage caveat.

### 4.5 QA-runnable tests — C-G2c-2

1. **Textual, recorded as textual.** QA reads §7.12.1 and confirms the closed list contains the founder's three categories and every Tier 2 act of this change-group, and that no act is listed twice under different tiers.

2. **No caller.** A `grep` assertion that `authorizeDelegatedRequest` is imported only by `tests/`, and that `bunker.ts`'s `authorizeRequest` contains no call to it.

3. **The old claim is gone.** A `grep` for "cannot sign unattended under this design" returns zero; the tiered paragraph is present.

4. **Tier 2 server gates hold.** For each of `bot_bind`, `bot_delegate`, `bot_authorize`, `bot_approval_policy`: a caller who is not an active guardian or steward of the group gets `403` and writes nothing. For `bot_authorize`, an eleventh call in an hour gets `429` (C-G2c-3).

5. **The card is not on the server path.** A `grep` assertion that `register-identity.ts` imports nothing from `src/lib/nfc/` and receives no SUN message in any Tier 2 branch.

---

## 5. C-G2c-3 — `bot_authorize` made executable

### 5.1 The issuer source, named on both halves

| Half | Issuer source | Evidence | Failure |
|---|---|---|---|
| Delegation (`delegation_id` present) | `delegated_authority.delegator_pubkey` | written from the NIP-98 caller at `register-identity.ts:990` | absent row gives `404 delegation-not-found`; caller not the delegator gives `403 issuer-mismatch` |
| Binding (`delegation_id` absent) | `role_grants.granted_by_pubkey` for the active grant on `(group_id, subject_pubkey)` | column `010:286`; written from the caller at `register-identity.ts:873`; active index `010:306-307` | no active grant gives `409 issuer-not-found`; more than one **distinct** grantor gives `409 issuer-ambiguous`; caller not the grantor gives `403 issuer-mismatch` |

The grant query selects `status = 'active'` and does **not** filter on `expires_at`: the grantor-of-record fact does not expire, and the subject's liveness is governed by the binding's status at step 11. `role_grants` has `UNIQUE (group_id, subject_pubkey, role)` (`010:290`), so two rows can exist only for two roles; if their `granted_by_pubkey` values agree, the issuer is unambiguous; if they differ, the request is refused rather than choosing.

**The binding-half alternative was considered and not taken.** C-G2c-3 permits refusing a binding-half commit in `cred_version: 1` and requiring `delegation_id`. That would remove the second source entirely, and it is the cleaner reading of D-1 ("the delegator signs"). It is not taken because the instruction names both halves and because `bot_bind` returns a binding-half commitment today; the alternative remains available to the security re-check and would be a smaller design if preferred. **A binding-half credential cannot sign**: 3g refuses `deleg_ref === null`, so it is an authority statement only, whatever the mint allows.

### 5.2 Disambiguations

- **The binding load's `(pubkey, group_id)` becomes `(subject_pubkey, group_id)`.** `pubkey` remains the authenticated caller throughout steps 1–3 and the issuer check; `subject_pubkey` is the key being authorised. The two are never used interchangeably again.

- **The delegation load is `(id = delegation_id, group_id)`** (unchanged), and the row must additionally satisfy `delegated_authority.delegatee_pubkey === subject_pubkey`. The commitment's `subject_pubkey` and `deleg_ref` are independent members, so without this equality an issuer can sign a credential that names delegation A while authorising key B; the verifier cannot see it offline because the delegation row is not in the credential. On mismatch: `409 delegation-subject-mismatch`, no write, no credential.

- **The rate limit is applied** as step 2, immediately after NIP-98 and before authorisation, matching `bot_bind:769` and `bot_delegate:898`: `checkBotActionRateLimit(supabase, pubkey)`; false gives `429`. On a **successful mint only**, `recordBotActionRateLimitEvent(supabase, pubkey)` before returning, matching `:881` and `:1007`. A refused commit does not consume the caller's budget.

### 5.3 The replacement step list for §3.3 phase 2

**Replace steps 1–9 of "Phase 2 — commit (new action `bot_authorize`)" with:**

> **Two modes, one action.** **Commit** runs the list below in full. **Prepare** runs steps 1–6, then fixes `issued_at = renderTimestamp(now)`, builds the commitment from the loaded rows and returns it: no step 7 (`issued_at` is generated, not supplied), no recompute, no signature, no write, no rate-limit record. Both modes share the row loads and the issuer resolution, so the commitment the issuer signs is built by the same code path in either case.

> 1. **NIP-98** — the shared gate at `register-identity.ts:439-445`; `pubkey` is the authenticated caller. Unchanged.
>
> 2. **Bot-action rate limit** — `checkBotActionRateLimit(supabase, pubkey)` (`:238-261`); false gives `429`. Applied to this branch as it is to `bot_bind` (`:769`) and `bot_delegate` (`:898`). Both modes check; only a successful **commit** records (`recordBotActionRateLimitEvent`, step 13), so prepare cannot bypass the limit and does not consume the budget.
>
> 3. **Authorisation** — `requireActiveGuardianOrSteward` (`register-identity.ts:335`, called at `:806-809`, `:967-970`, `:1061-1064`) on the exact group; a caller who is not an active guardian or steward of that group gets `403` with no row content. Unchanged.
>
> 4. **Load the subject binding** — `nostr_identity_bindings` by `(pubkey = subject_pubkey, group_id)`. The authenticated caller's pubkey is **not** used here. Absent gives `404 (binding-not-found)`.
>
> 5. **Load the delegation, when `delegation_id` is present** — `delegated_authority` by `(id = delegation_id, group_id)`, never by id alone. Absent gives `404 (delegation-not-found)`. Then require `delegatee_pubkey === subject_pubkey`; otherwise `409 (delegation-subject-mismatch)`, no write, no credential. The `group_id` equality is enforced by the query.
>
> 6. **Resolve the issuer** — delegation half: `issuer_pubkey = delegated_authority.delegator_pubkey`; binding half: `issuer_pubkey = role_grants.granted_by_pubkey` for the active grant on `(group_id, subject_pubkey)`, with `409 (issuer-not-found)` for none and `409 (issuer-ambiguous)` for more than one distinct value. **No other source is permitted.** The recomputation cannot name an issuer the rows do not carry.
>
> 7. **Validate `issued_at`** — present, matching the timestamp grammar, not more than **30 minutes** in the future (`05:719`'s carried rule), and `issued_at + W > now`; otherwise `409 (commitment-stale)` when the window has already closed, `400 (commitment-malformed)` for a grammar or future-date failure.
>
> 8. **Recompute the commitment** from the loaded rows and the supplied `issued_at`, with the same function phase 1 used, including the statuses as read now. Compare with `commitment_digest`; mismatch gives `409 (commitment-stale)`. The server never verifies bytes the client supplied.
>
> 9. **Require `pubkey === issuer_pubkey`** — the **resolved** issuer of step 6, never the caller compared with itself. Mismatch gives `403 (issuer-mismatch)`. This is the step that makes the binding half non-vacuous: a guardian who did not grant the role cannot mint a credential naming themselves as issuer.
>
> 10. **Verify the signature** over `commitment_digest` under `issuer_pubkey`. Invalid gives `400 (issuer-signature-invalid)`, no write, no credential.
>
> 11. **Refuse a dead subject or a dead delegation** — the binding must be `active` and unexpired; the delegation, when present, `active` and unexpired. Unchanged.
>
> 12. **Mint** — assemble the 27 members (§8.5) with `issued_at` = **the committed value**, `not_after` = the clamp of §5.3, statuses as read (equal to the committed values by step 8), `issuer_pubkey` and `issuer_signature` as verified, every `seam_*` null. Compute `cred_digest` (§8.2). Return `{ authority_credential, authority_digest, issued_at, not_after }`.
>
> 13. **Record the rate-limit event** — `recordBotActionRateLimitEvent(supabase, pubkey)` on success only, then return.
>
> 14. **No new table, no stored nonce.** Unchanged: a replayed commit produces a credential with the same committed `issued_at` and the same authority; a replay after `issued_at + W` is refused at step 7 as `commitment-stale`. Replay across subjects or groups is impossible because the commitment names both.

### 5.4 The new server-action reasons and the diff-plan row

`binding-not-found`, `delegation-not-found`, `delegation-subject-mismatch`, `issuer-not-found`, `issuer-ambiguous`, `issuer-mismatch` are **HTTP error strings of the `bot_authorize` branch**. None is added to the nineteen-code `Nip46PresenceError` union. `commitment-stale` and `issuer-signature-invalid` are the existing strings.

**§11.3, `register-identity.ts` row — append:** "The new action has **two modes**: `prepare` (read-only commitment build, no write) and `commit` (verify and mint). The allowlist still gains exactly one string, `bot_authorize`."

### 5.5 QA-runnable tests — C-G2c-3

All in `tests/functions/register-identity-bot-actions-lineage.test.ts`, unless stated.

1. **Delegation half, happy path and issuer.** Caller is the delegator gives a mint; caller is a different guardian or steward gives `403 issuer-mismatch` and no credential; caller is the delegator and `delegatee_pubkey === subject_pubkey` gives a mint.

2. **The delegatee/subject equality.** A delegation to key A, request `subject_pubkey = B`, caller = delegator gives `409 delegation-subject-mismatch`, no credential. This is the test that proves D-1's scope is the scope granted to *this* subject.

3. **The vacuous-step-5 attack.** Caller signs a commitment naming themselves as issuer while the delegation's `delegator_pubkey` is someone else; refused at step 9. Before the fix, setting `issuer_pubkey` to the caller made the check compare the caller to itself.

4. **Binding half.** Caller = `role_grants.granted_by_pubkey` gives a mint; a different guardian gives `403 issuer-mismatch`; no active grant gives `409 issuer-not-found`; two active grants with different grantors give `409 issuer-ambiguous`.

5. **Subject load disambiguation.** The caller has a binding; the request's `subject_pubkey` does not give `404 binding-not-found`. A caller who is an active guardian but has no `nostr_identity_bindings` row can still commit, because the load is the **subject's** binding, not the caller's — that is the disambiguation.

6. **Cross-tenant delegation.** `delegation_id` belongs to another group gives `404 delegation-not-found`, and the response body contains no row content.

7. **Rate limit.** Ten `bot_authorize` calls in an hour succeed; the eleventh gives `429`; a refused commit does not increment the counter.

8. **`issued_at`.** 30 minutes future gives `400 commitment-malformed`; 29 minutes is accepted; a phase-1 `issued_at` more than `W` old gives `409 commitment-stale`.

---

## 6. C-G2c-4 — the cross-member invariants

### 6.1 Exact rule text — insert after §8.5's member table

> **Cross-member invariants — the strict parser enforces all three before any rung is computed.** A violation is `authority-credential-malformed`; no rung is returned, and `self` is not available for a half-arm.
>
> 1. **The delegation quartet is all-or-none.** `deleg_ref` is non-null **iff** `deleg_status`, `deleg_allowed_kinds` and `deleg_expires_at` are all non-null. When non-null, `deleg_allowed_kinds` is a **non-empty** array of non-negative integers. A binding-half credential has all four null.
>
> 2. **The issuer arm is all-or-none.** `issuer_pubkey` and `issuer_signature` are both null or both non-null. A credential with one and not the other does not parse.
>
> 3. **The NIP-26 arm is all-or-none.** `nip26_conditions`, `nip26_delegator_pubkey` and `nip26_signature` are all null or all non-null. One or two of three does not parse.
>
> The parser's existing per-member rules (every member present, no member outside the closed set, every grammar) do not catch these; they are cross-member, and they are stated here so an implementation cannot rely on optional chaining to skip a check.

### 6.2 §7.6 edits

**3b, replace:**

> strict parse: every member present, no member outside the closed set, every grammar, version agreement (§8.6)

**with:**

> strict parse: every member present, no member outside the closed set, every grammar, the three cross-member invariants (§8.5), version agreement (§8.6)

**3k, replace:**

> `signingRequest.kind` not in `credential.deleg_allowed_kinds`

**with:**

> `credential.deleg_allowed_kinds === null` **or** `signingRequest.kind` not in `credential.deleg_allowed_kinds` gives `kind-not-delegated`. The null case is unreachable after 3b; it is refused here as well and is **never** skipped by optional chaining.

### 6.3 QA-runnable tests — C-G2c-4

In `tests/lib/authority/credential.test.ts` (parser) and `tests/lib/nip46-bunker-authority.test.ts` (3k).

1. `deleg_ref` non-null with `deleg_allowed_kinds` null gives malformed.

2. `deleg_ref` non-null with `deleg_expires_at` null gives malformed.

3. `deleg_ref` non-null with `deleg_status` null gives malformed.

4. `deleg_ref` null with any one of the other three non-null gives malformed (the converse).

5. `deleg_allowed_kinds: []` with `deleg_ref` non-null gives malformed.

6. `issuer_pubkey` non-null and `issuer_signature` null gives malformed; the converse gives malformed; both null parses as `self` (then refused at 3l on the signing path).

7. Exactly one or two of the `nip26_*` non-null gives malformed; all three parses.

8. 3k called directly with `deleg_allowed_kinds: null` (bypassing the parser in a unit test) gives `kind-not-delegated`, never authorised.

9. The null-kind test and the half-arm test are added to K4's existing four, in the same file, so the empty-set and null-set defects are pinned together.

---

## 7. C-G2c-5 — the verified request is carried, and the gate is handed over

### 7.1 §7.5 — the branded result

**Replace `Promise<{ authorized: true }>` with:**

```ts
declare const AUTHORIZED_SIGNING_REQUEST: unique symbol;

export interface AuthorizedSigningRequest {
  readonly authorized: true;
  readonly signing_request: SigningRequest;
  readonly subject_pubkey: string;
  readonly [AUTHORIZED_SIGNING_REQUEST]: true;
}

export async function authorizeDelegatedRequest(
  pairing: Nip46PairingState,
  authorPubkey: string,
  presenceList: string[],
  requestedMethod: string,
  signingRequest: SigningRequest,
  authority: DelegatedAuthority,
  cardVerifier: CardAuthorizationVerifier,
): Promise<AuthorizedSigningRequest>;
```

**Rule text to insert after the signature:**

> The signing step accepts **only** `AuthorizedSigningRequest` and derives the event id from `result.signing_request` and `result.subject_pubkey`; it must not read the caller's local variables. The brand symbol is module-private, so a caller cannot fabricate the object and skip the gate — the only producer is `authorizeDelegatedRequest`. This closes the gap C6.3 did not: the token was bound to the event at verification, but `{ authorized: true }` carried nothing, so a caller could verify A and sign B. Carrying the request **and the subject** binds both halves of the token payload, because the token is bound to `(event, subject)` (§7.3).

**§7.6's final row, replace `return { authorized: true }` with:**

> `return { authorized: true, signing_request, subject_pubkey: authority.signing_subject_pubkey }` — the branded object.

### 7.2 §7.4 — the `PinGate` handoff

**Insert before `CardAuthorizationVerifier`:**

```ts
/** The gate instance that verified the PIN, handed to the verifier. It is the
 *  per-uid instance from the hook's cache, not a new gate: only that instance
 *  holds the live ceremony_key (PIN-2, PIN-4). */
export interface PinGateHandle {
  readonly card_uid: string;
  readonly gate: PinGate;
}
```

**Rule text:**

> `CardAuthorizationVerifier` is **constructed with a `PinGateHandle`** — the same `PinGate` instance whose `verifyPin` established the `ceremony_key`, obtained from the hook's one-gate-per-uid cache (`useNfc.tsx:159-166`). It must not construct a gate, must not call `createPinGate`, and must not hold the PIN. The UI mints the token through the same handle; the verifier only calls `gate.verifyOperationToken(payload, token)`.
>
> The verifier refuses `card-verifier-unavailable` when: no handle was supplied; `handle.card_uid` differs from the parsed uid; or `verifyOperationToken` reports no live ceremony key (`pin-not-verified`) or a locked-out gate. A second gate instance for the same uid has no key and therefore cannot verify — which is the point: "one gate" is now a wiring fact, not an assumption.
>
> `card-authorization.ts` must not import `createPinGate`; a grep assertion pins it, in the same style as K2's non-import assertions.

### 7.3 QA-runnable tests — C-G2c-5

In `tests/lib/nip46-bunker-authority.test.ts` and `tests/lib/nfc-card-authorization.test.ts`.

1. **The result carries the act.** The return's `signing_request` is deep-equal to the input and `subject_pubkey` equals the credential's subject. The signed event id, computed from the returned object, equals the id the verifier hashed.

2. **A bare boolean does not compile.** `@ts-expect-error` on passing `{ authorized: true }` to the signing step; `npm run lint` compiles the assertion.

3. **A and B.** Verify event A, then attempt to sign event B through the result — the type forbids it; a runtime test that the signing step reads `result.signing_request` and produces A's id.

4. **No handle.** A verifier constructed without a handle gives `card-verifier-unavailable`.

5. **Wrong uid.** A handle for card X with a SUN for card Y gives `card-verifier-unavailable`.

6. **Same uid, different instance.** A fresh `PinGate` for the same uid, never having verified a PIN, gives `card-verifier-unavailable`; the original instance verifies. This is the test that proves the handoff, not merely the uid.

7. **No gate construction.** A grep assertion that `card-authorization.ts` does not import `createPinGate`.

---

## 8. C-G2c-6 — PIN-6 scoped to the card path

### 8.1 The evidence, and why the verdict's suggested grammar is wrong

`AuthPage.tsx:653-655` is verified as cited:

```ts
653: const uid = `vault:${derivedNpub}`; // software identity — card UID analogue
654: const gate = createPinGate(getVault(), uid);
655: await gate.setupPin(pin);
```

But `derivedNpub` is **not** 64-hex. `AuthPage.tsx:615` sets it from `derived.npub`; `keygen.ts:133` defines `npub: encodeNpub(...)`; `keygen.ts:62-64` is `bech32.encode('npub', bech32.toWords(pubkeyXonly))`; and `keygen.ts:19` pins a sample as `npub1az708q3kd9zy6z6f44zav5ygvdwelkzspf6mtusttx47lft2z38sghk0w7`. The uid is therefore `vault:npub1<58 bech32 chars>` — 63 characters after `vault:`, containing `1` at the HRP separator and no hex-only guarantee.

C-G2c-6's third example grammar, `^vault:[0-9a-f]{64}$`, would **reject the live registration uid exactly as PIN-6's card regex does**. Applying it would reproduce the regression the condition was written to prevent. The condition's named fix is wrong in that detail, and this patch does not apply it.

### 8.2 The rule — two closed grammars, chosen by purpose

**Replace PIN-6 in §7.8 with:**

> **PIN-6 — a uid is validated by purpose, with two closed grammars, before it reaches a salt or a path.**
>
> - **card**: `^[0-9a-f]{8,16}$` — the form the N424 reader produces and the card verifier parses from the SUN message.
>
> - **software**: `^vault:npub1[qpzry9x8gf2tvdw0s3jn54khce6mua7l]{58}$` — the form `AuthPage.tsx:653` builds from `encodeNpub`'s bech32 output. The character class is the bech32 data alphabet.
>
> There is no third form. Anything else — `'../../x'`, `'abc'`, `''`, `'default'`, `'vault:'` plus 64 hex, an upper-case npub — is refused as `pin-uid-invalid` **before** `_deriveVerifier`, `_storeVerifier`, `_loadVerifier`, `_persistAttemptState` or `_loadAttemptState` runs. The gate records which grammar matched as `uid_kind`; the card verifier requires `card`.
>
> The validation is a **path-and-salt guard**, not an identity proof: it guarantees the uid contains no path separator (slash or backslash), no dot, and no `#` of its own, which is what `_storeVerifier`'s `cardUid + '#verifier'` path (`pin-gate.ts:269-270`) and the argon2id salt need. It does not prove the npub's checksum; the registration caller supplies an `encodeNpub` value, and a malformed-but-alphabet-valid software uid only produces a PIN that never matches, which is a self-inflicted dead PIN, not a cross-identity path.

**Add to §7.7's paragraph on gate errors:** `pin-uid-invalid` joins `pin-not-verified` and `pin-state-unreadable` as a gate error; it is not added to the nineteen-code union.

**The scope boundary, stated exactly:**

| Call site | uid form | Kind | Change |
|---|---|---|---|
| `AuthPage.tsx:654` | `vault:npub1…` | software | **No change to the line.** It matches the software grammar; the registration PIN and the stored verifier keep working |
| `useNfc.tsx:163` | the caller's uid | card or software, by grammar | No change to the call; the gate validates and records the kind |
| `useNfc.tsx:180` | `cardUid ?? 'default'` | — | **Replace the fallback with a null return**: with no `cardUid` there is no card, so `_getPolService` returns `null` rather than constructing a gate for `'default'`, which matches neither grammar. `useNfc` has no caller in `src/` today, so this is a latent-path correction, not a live behaviour change |
| `tests/lib/nfc-pin-gate.test.ts:82,253` | `'aabbccddee1122'`, `'aabb1122'` | card | No change: both match the card grammar |

**What PIN-6 must not do.** It must not be applied to `config.cardUid` in a way that rejects `vault:npub1…`, and it must not exempt "any string starting with `vault:`": an arbitrary suffix would lose the traversal protection for that prefix. The software grammar is anchored and complete, which is the point.

### 8.3 QA-runnable tests — C-G2c-6

In `tests/lib/nfc-pin-gate-integrity.test.ts` and the existing `tests/lib/nfc-pin-gate.test.ts`.

1. **Registration regression.** `setupPin(pin)` and `verifyPin(pin)` with `vault:` plus the pinned npub from `keygen.ts:19` succeed, including on a fresh gate instance (the stored verifier is read back). This is the no-regression test C-G2c-6 requires.

2. **The card verifier rejects it.** C6.10's `uid=vault:…` case, extended to the real `vault:npub1…` form, is refused `card-sun-invalid` at §7.4 step 1, before any gate call.

3. **The old card regex does not see the software uid.** A test that `^[0-9a-f]{8,16}$` does not match `vault:npub1…` (the negative that makes the scoping necessary).

4. **Refusals before any write.** `'../../x'`, `'abc'`, `''`, `'default'`, `'vault:'` plus 64 hex, and an upper-case npub each yield `pin-uid-invalid`, and `storeNfcKey` is not called (a spy asserts zero calls).

5. **Existing card uids still pass.** `'aabbccddee1122'` and `'aabb1122'` construct and round-trip a PIN unchanged.

6. **No `'default'` gate.** `useNfc` with no `cardUid` returns no PoL service and constructs no gate.

---

## 9. The seven Low corrections

### SEC-G2-BM-43 — the three-valued CHECK, and the effective `ON DELETE`

**§4.2, replace the constraint:**

```sql
ALTER TABLE delegated_authority
  ADD CONSTRAINT da_superseded_by_iff_superseded
  CHECK ((revocation_reason = 'superseded') = (superseded_by IS NOT NULL));
```

**with:**

```sql
ALTER TABLE delegated_authority
  ADD CONSTRAINT da_superseded_by_iff_superseded
  CHECK ((revocation_reason IS NOT DISTINCT FROM 'superseded')
         = (superseded_by IS NOT NULL));
```

**And replace the FK column declaration:**

```sql
  ADD COLUMN superseded_by uuid REFERENCES delegated_authority(id) ON DELETE SET NULL,
```

**with:**

```sql
  ADD COLUMN superseded_by uuid REFERENCES delegated_authority(id) ON DELETE RESTRICT,
```

**Why `IS NOT DISTINCT FROM` fires in all six cases.** With `revocation_reason` NULL, the original comparison is NULL and the CHECK passes. With the rewrite: NULL/NULL gives `false = false`, TRUE, passes correctly; `'superseded'`/non-null gives `true = true`, TRUE; `'superseded'`/NULL gives `true = false`, FALSE, refused; `'compromised'`/NULL gives `false = false`, TRUE; `'compromised'`/non-null gives `false = true`, FALSE, refused; NULL/non-null gives `false = true`, FALSE, refused — the exact shape the comment forbids.

**And state the effective behaviour:** a delete of a successor row while a predecessor names it is **refused** (`23503`), not silently nulled. `ON DELETE RESTRICT` makes the declared action and the effective action agree; the operator must clear `superseded_by` and `superseded_at` together (which `da_superseded_at_iff_superseded_by` permits) or retain the row.

**QA.** Direct SQL: reason NULL with successor non-null gives `23514`; `'compromised'` with successor gives `23514`; a valid rotation is accepted; a delete of the successor gives `23503`; the same delete after clearing both columns is accepted.

### SEC-G2-BM-44 — the prohibition is wider than the intent

**§11.3, `bunker.ts` row — replace "`authorizeRequest` keeps its five arguments and its behaviour" with:**

> `authorizeRequest` keeps its five arguments and its **pinned** behaviour; **the one permitted behaviour change is the multi-kind tightening of K7 item 4** — a two-element `requestedKinds` containing a non-delegated kind is refused, where the old `[0]`-only test would have accepted it. The pinned empty-array expectation (`[1], []` authorised) is unaffected, because an empty array is vacuously every.

**§11.5, replace the last bullet with:**

> Must not change `authorizeRequest`'s **pinned** behaviour: its five arguments, its two shared checks, and the expectations in `tests/lib/nip46-bunker.test.ts` — **with one permitted change**, the multi-kind tightening named in K7 item 4. `[1], []` remains authorised; `[1, 4]` with only 1 delegated is refused.

**QA.** The pinned test file passes unmodified; a new test in `tests/lib/nip46-bunker-authority.test.ts` asserts `[1, 4]` gives `invalid-client-pubkey` when only 1 is allowed, and `[1], []` authorises.

### SEC-G2-BM-45 — the four §12 to §13 references

| Location | Current | Replacement |
|---|---|---|
| §9 K2, line 1074 | "named in §12 as the design for the version that implements anchoring" | "named in **§13's anchor row** as the design for the version that implements anchoring" |
| §9 K9 change, line 1177 | "**§12's** ceremony row" | "**§13's** ceremony row" |
| §9 K9 test, line 1179 | "QA reads **§12** and confirms the sentence" | "QA reads **§13** and confirms the sentence" |
| §8.5 row 22 | "Ceremony seam (**§12**)" | "Ceremony seam (**§13**)" |

**QA.** Textual: a `grep` for "Ceremony seam (§12)" returns zero; the four replacements are present; §13's ceremony row contains the immutable-carrier sentence.

### SEC-G2-BM-46 — the precision gaps

**(a) Always twelve, with nulls.** Closed by §3.2 of this patch: the table is unconditional; the delegation quartet is all-or-none; the binding-half digest has four nulls.

**QA.** §3.8 test 1: both halves canonicalise to exactly the twelve keys, with four null delegation members on the binding half.

**(b) The `timestamptz` to ISO-3 rule.** Insert as §8.3 rule 9:

> **9. Timestamps from a `timestamptz` column are rendered by one function, before canonicalisation.** `renderTimestamp(v)` matches the §8.3 timestamp grammar extended to admit 1–9 fractional digits and an optional UTC offset; it truncates the fraction to three digits (right-padding with `0` when absent), converts the offset to UTC, and emits exactly `YYYY-MM-DDTHH:MM:SS.sssZ`. It never calls `Date.parse` on the raw string, because the ECMAScript Date Time String Format admits exactly three fractional digits and a longer fraction is implementation-defined. Both phases call this function; a non-match is `commitment-malformed`. Vectors: `'2026-10-21T09:14:22.431123+00:00'` gives `'2026-10-21T09:14:22.431Z'`; `'2026-10-21T09:14:22+00:00'` gives `'2026-10-21T09:14:22.000Z'`.

**QA.** The two vectors, plus a phase-1/phase-2 equality test over a row whose PostgREST rendering carries microseconds.

**(c) The genesis sentinel.** Insert in §8.4, after the formula:

> For a **genesis** row, `prev_hash` is exactly **64 ASCII `0` characters** — `'0'.repeat(64)`, bytes `0x30` repeated, not 32 zero bytes and not null — and it enters the formula as `ascii(prev_hash)`. This is the value `05:624` calls "the zero sentinel", stated as bytes so no implementer has to open `05`.

**QA.** A genesis row's `prev_hash` is asserted equal to the 64-character string; a row with 63 or 65 characters, or with a NUL byte, is refused by the DDL or the test double.

**(d) The role edge.** Insert after §3.2's commitment table:

> **The role edge, stated so the refusal is not mistaken for a bug.** `commitment.role` is `adult` or `offspring`. `nostr_identity_bindings.role` admits `guardian`, `steward`, `adult` or `offspring` (`010:158`), but `bot_bind` restricts bot rows to `adult` or `offspring` (`register-identity.ts:792-796`). Only a hand-inserted row can carry a human role; the canonicaliser's enum refuses it as `commitment-malformed`, and no credential is minted. That is fail-closed.

**QA.** A hand-inserted binding with `role = 'guardian'` produces `commitment-malformed` at phase 1, and `bot_authorize` writes nothing.

### SEC-G2-BM-47 — PIN-5 closes the token key, not the verifier/KEK identity

**§7.8, replace "This closes §2.6's key reuse" with:**

> This closes the **token-key** reuse: `deriveNfcWrappingKey` (`vault.ts:423-428`) continues to return the raw argon2id output for vault unlocking, and the token key is a different 32 bytes derived from it. **The stored verifier and the vault wrapping key remain byte-identical**; that identity is not removed here and is the stage-two triage item (`11` Part 4).

**And in the honest-limit paragraph, after "a reader of the unlocked vault can mint a valid token without the PIN", insert:**

> The same reader also holds the vault's wrapping key, because the stored verifier is still that key. PIN-5 separates the **token** key; it does not separate the verifier from the KEK.

**QA.** Textual: no sentence in §7.8 claims the key reuse is closed in full; both statements are present; §2.6's claim ("separates the token key from the wrapping key") is unchanged and accurate.

### SEC-G2-BM-48 — the two documentary traps

**(a)** Add a fifth test to K2's list (§9):

> 5. a `grep` assertion that `verifyOperationSignature` is **not** imported by `src/lib/authority/` or by `src/lib/nfc/card-authorization.ts`. The function remains exported and unmarked in `ntag424.ts:344-369`; no authorisation path may use it.

**(b)** In §11.2's `tests/lib/authority/credential.test.ts` row, append:

> **The `05` §10 bullet "`anchored` requires a structurally valid kind:1040 reference" (`05:719`) is deleted, not carried.** The rung is gone and the test plan must not reintroduce it as a test name.

**QA.** The grep passes; a reader of §11.2 finds the deletion instruction; `tests/lib/authority/credential.test.ts` contains no test named for `anchored`.

### SEC-G2-BM-49 — the two carried G2b findings

**Add to §6.4 (adjacent defects recorded and not fixed here):**

> - **`deleteAuthorityCredential` has no production caller.** Deleting an nsec therefore leaves the authority credential record — and every backup copy — in place. The **operator action** is `deleteAuthorityCredential(subject_pubkey)` (the store method in `src/lib/authority/store.ts`); it is named here as the manual step and is **not** wired to `deleteNsec` in this change-group. A later gate must either call it from `deleteNsec` or record that deleting a key does not delete its authority record. (SEC-G2-BM-33, carried.)
>
> - **Credential delivery assumes local custody.** `bot_authorize` returns the credential over HTTP to its caller — the issuer — not to the subject's device. `custody_mode` admits `remote_signer` and `nip07` (`010:155`), and no delivery path to a remote-custody subject exists in this change-group. A remote-custody subject cannot receive a credential here; that is a stated scope limit, not an assumption that delivery works. (SEC-G2-BM-36, carried.)

**And add §14.1 assumption 6:**

> 6. **The credential is stored on the subject's own device** (`custody_mode: 'local_signer'`). Remote-custody delivery is not designed; see §6.4.

**QA.** Textual: both items present in §6.4 and assumption 6 in §14.1; a grep that `deleteAuthorityCredential` has no caller outside its store and tests.

---

## 10. The revised member count, and every place it appears

### 10.1 The count

| Artefact | Before | After | Delta |
|---|---|---|---|
| Issuer commitment (`commitment_digest`) | 9 | **12** | +3: `issued_at`, `binding_status`, `deleg_status` |
| Credential (`cred_digest`) | 27 | **27** | 0 — all three are existing members 5, 10 and 12 |
| `card_authz_payload` | 7 | 7 | 0 |
| `row_payload` | 11 | 11 | 0 |
| `spec_payload` | 10 | 10 | 0 |

### 10.2 Every place in `09` that names the commitment's size

| # | Location | Current text | Replacement |
|---|---|---|---|
| 1 | §3.2, line 240 | "fields the server computes *after* the signature (statuses read at mint, `issued_at`, `cred_digest`)" | "the credential carries its own `cred_digest` and `issuer_signature`; a signature over it would be circular" |
| 2 | §3.2, line 242 | "Nine members, alphabetical…" | "**Twelve members**, alphabetical…" |
| 3 | §3.2, lines 244–254 | 9-row table | 12-row table (§3.2 above) |
| 4 | §3.2, line 256 | "adds the three delegation facts … when `deleg_ref` is non-null" | "carries the three delegation facts on every commitment, null when there is no delegation; and the three window/status facts" |
| 5 | §3.4, `issuer-bound` row | "over the recomputed `commitment_digest`" | "over the recomputed `commitment_digest` of the twelve-member commitment, including `issued_at` and both statuses as of mint" |
| 6 | §3.4, `delegated` row | "that the credential is current — that is the window" | "that the authority is still live now — a post-issuance status change is invisible until the next mint; `W` bounds the lag" |
| 7 | §3.5 item 5 | "That the credential is current. The window bounds that (§5)." | The revised item in §3.4 above |
| 8 | §5.1 | (no claim that W is signed) | The inserted paragraph in §3.4 above |
| 9 | §8.6, table row | "the nine commitment members … does not cover … `issued_at`; statuses" | "the **twelve** commitment members … does not cover `issuer_pubkey`; `not_after` (recomputed); `issuer_signature`; `cred_digest`; every credential member outside the twelve" |
| 10 | §8.6, consequence paragraph | "because `commitment_digest` does not cover `issued_at` or the statuses…" | The replacement paragraph in §3.3 above |
| 11 | §14.2 item 6 | "D-1 names four facts; §3.2 signs seven." | "D-1 names four facts; §3.2's commitment has twelve members: those four, the three delegation facts, the three window/status facts, and the two structural members (`commit_version`, `subject_pubkey`)." |
| 12 | §17, "Assumptions and conflicts" (line 1440) | "the D-1 commitment signs seven facts where D-1 names four" | "the commitment has twelve members where D-1 names four facts" |
| 13 | §17, "Recommended next action" (line 1446) | "(a) the D-1 commitment signing seven facts rather than four (§3.2)" | "(a) the commitment's twelve members rather than D-1's four facts (§3.2)" |
| 14 | §17, "Founder approval required" (line 1448) | "the D-1 commitment's seven-fact scope" | "the commitment's twelve-member scope" |

**Not rewritten, and why:** `05` is superseded; `06` and `12` are records of the gates at which they were written. `12`'s C-G2c-1(a) already states nine to twelve. No historical document is edited.

---

## 11. What this patch did **not** change

For the security re-check to confirm the rest of the design is untouched.

1. **D-1's artefact and the two-phase flow.** `issuer_pubkey` is still not inside the commitment; `issuer_signature` is still a Schnorr signature over the commitment digest; the new action is still one branch inside `register-identity.ts`; the action allowlist still gains exactly one string.

2. **D-2.** The unique partial index, `superseded_by`, `superseded_at`, `revocation_reason`, `da_supersede_and_insert`, `da_no_self_supersession`, `da_superseded_after_creation`, `da_revoked_at_required`, `da_reason_requires_revoked`, the `FOR UPDATE` serialisation and the `SECURITY INVOKER` choice are unchanged. Only the two objects in SEC-G2-BM-43 change.

3. **The `delegated` refusal and the ladder.** `delegated` still requires a NIP-26 token; the token refusal is not reversed; `anchored` stays deleted; `seam_anchor` and `seam_share_commitment` still fail closed when non-null in `cred_version: 1`; the self-signature rule is unchanged.

4. **C-6's mechanism.** The card payload (§7.3), the strict SUN parser, the mandatory counter store, the `navigator.locks` serialisation, the single-use floor, the nineteen codes and the order 3a–3o are unchanged. The card arm is re-scoped (C-G2c-2), not rebuilt.

5. **The credential's 27 members.** No member is added, removed or renamed. `cred_digest` still covers 27.

6. **The digest composition.** `row_hash` (tag, `prev_hash`, payload), `spec_hash`, `cred_digest`, `card_authz_payload`, the five domains, the canonicaliser's rules 1–8 and the grammars are unchanged. Only the genesis sentinel (stated as bytes) and the timestamp rendering rule are added.

7. **K1, K3–K11 and the three High findings.** All remain closed as G2c found them; no K condition is reopened. K2 and K9 gain only corrected cross-references and one non-import assertion.

8. **PIN-1 to PIN-5.** Unchanged, except PIN-5's one over-broad sentence. PIN-6 is scoped (C-G2c-6); no other PIN requirement moves.

9. **The test plan's criteria table.** §12.1's twelve criteria, their exactness labels and the two K11 qualifiers are unchanged, except the one sentence added to the second qualifier's §7.12 cross-reference.

10. **The deferrals.** §13's rows are unchanged, except two §12 to §13 references and the FROST row's commitment-member sentence. The payment consumer, the daemon, the ceremony protocol, the multi-hop chain and the verify-only PIN store are still deferred with their seams.

11. **The risks and RVs.** §14.3's RV-1 to RV-6 and §15's risk register stand; §15's risk 3 gains one clause. No claim about PostgREST, SUN byte order, Schnorr-over-digest or apply-step behaviour is newly asserted.

12. **The boundaries.** No banner lifted; `015` not applied; no migration created; no database, relay, `.env` or credential contacted; no dependency added; no Netlify function file added; no new bunker reason code.

---

## 12. Founder-visible consequences of this patch

These are stated so they are decided, not absorbed.

1. **Refresh now requires the issuer.** Signing `issued_at` means a credential cannot be refreshed by its holder. Every refresh is a new issuer-signed commitment, at `W/2 = 12 h`; an issuer unreachable for `W` causes its subjects' credentials to expire and their signing to stop. For a Bot-Mother, the mother signs each child's credential at least twice a day. This is the operational price of C-G2c-1 route (a); the alternatives are named and rejected in §3.6 above (new design §5.4).

2. **Tier 1 has no gate in this change-group.** No card and no mandate; the daemon is deferred. Leaves never hold a card, so a leaf never takes the card path. This is the founder's own tiering (`11` Parts 1–2), recorded as a gap rather than implied as a control.

3. **No Tier 2 signing act exists here.** The Tier 2 acts are server-side writes with their own gates; the card arm has no production caller and is not claimed for them. C-6 is a mechanism awaiting a Tier 2 signing act.

4. **The issuer's own ceremony is not card-gated.** `bot_authorize` verifies a signature; it does not require the issuer to tap a card. That is a named gap in the Tier 2 story.

5. **A binding-half credential cannot sign.** 3g refuses `deleg_ref === null`, so it is an authority statement only. The alternative — refusing binding-half commits and requiring `delegation_id` — is available to the security re-check if that is preferred.

6. **The bot-action rate limit bounds refresh throughput.** `bot_authorize` uses the existing 10-per-hour-per-identity limit (`register-identity.ts:238-261`). A mother refreshing more than ten credentials in an hour is refused (`429`); refreshes must be staggered across the 12-hour window. If the founder expects larger broods, the limit or the cadence needs a decision — this patch does not widen the limit.

---

## 13. Required output format

**Objective.** Execute G1e: apply a bounded design patch to `09-design-final-engineering-lead.md` that closes the six blocking conditions of G2c (C-G2c-1 to -6) and the seven non-blocking corrections (SEC-G2-BM-43 to -49), without code, migration, database, relay, credential or commit. Design only.

**Inputs used.** `12-security-gate-verdict-g2c.md` (400 lines, read in full), `11-founder-decision-tap-tiers-and-scope-clarification.md` (68 lines, read in full), `09-design-final-engineering-lead.md` (1,471 lines, read in full); and, read directly to verify claims: `src/pages/AuthPage.tsx` regions 630–684 and the `derivedNpub` references, `src/lib/identity/keygen.ts` 1–80 and 120–159, `src/lib/nfc/pin-gate.ts` 1–123 and 255–324, `src/hooks/useNfc.tsx` 145–190, `src/lib/nip46/bunker.ts` 140–214, `netlify/functions/register-identity.ts` regions 232–271, 470–509, 756–1025, 1021–1146, `database/migrations/010_bot_identity_and_delegation.sql` 152–181 and 281–320, `tests/lib/nfc-pin-gate.test.ts` (cardUid references), and `05-design-revision-engineering-lead.md` 618–629 and 712–725.

**What I found, drafted or changed.** Found: the registration uid is `vault:` plus a bech32 npub, so the verdict's suggested `^vault:[0-9a-f]{64}$` would itself break registration; the hook holds a second non-hex placeholder (`'default'`); `role_grants` has no uniqueness across roles, so the binding-half issuer needs an ambiguity rule; and the design's commitment table did not include `seam_share_commitment` although §7.11 and §13 call it a commitment member. Drafted: the twelve-member commitment with a rebuild rule; the refresh model and its cost; the Tier 2 closed list and the tiered §7.11; the executable `bot_authorize` step list; the three cross-member invariants; the branded result and `PinGateHandle`; the two-grammar PIN-6 scope; and the seven Low corrections. Changed: nothing outside this planning folder.

**Assumptions and conflicts.** (a) The instruction's "two members" is three; the arithmetic is corrected with evidence. (b) The verdict's suggested software-uid grammar is wrong for this tree; corrected to the bech32 form with file and line evidence. (c) The verdict's pointer to "§7.11's `seam_ceremony` row" is actually §8.5's member table. (d) The binding-half issuer is resolved from `role_grants.granted_by_pubkey`; the verdict's alternative (refuse binding-half commits) is recorded as available but not taken, because the instruction names both halves. (e) `commit_version` is derived from `cred_version` in v1 so the commitment can be rebuilt; this mapping was unstated and is now explicit.

**Claims requiring verification.** None new about the tree: every cited line was read in this session. The design's existing RVs (PostgREST error shape, SUN byte order, Schnorr-over-digest, external writers, pairing-getter callers, N424 256-bit variant) are unchanged and still open. The refresh model's operational cost is a consequence, not a claim.

**Risks, blockers and dependencies.** `015` remains blocked on `010`'s banner; nothing here proposes lifting it. `delegated` remains blocked on the token refusal. The card's load-bearing property remains blocked on the FROST share. The new principal risk is operational: per-window issuer signatures at 12 h. The Tier 1 gap and the leaf consequence are stated, not fixed, because the daemon is deferred.

**Recommended next action.** Return this patch with `09` to the security re-check for C-G2c-1 to -6 and SEC-G2-BM-43 to -49. Ask the founder to confirm the refresh model (per-window issuer signatures, no device refresh) in parallel; the Tier 2 set and the Tier 1 gap are the founder's own decision and need recording, not re-deciding. Do not open G3 until the re-check confirms the six. Do not apply `015`; do not lift any banner.

**Founder approval required: Yes** — narrowly, for the refresh model that signing `issued_at` forces (C-G2c-1 route (a): a new issuer signature per window, no device refresh, a hard stop at `not_after`). The six closures themselves are the mandated route; the Tier 2 set and the Tier 1 gap are the founder's decision in `11` and are recorded here, not re-decided.

---

## 14. Lesson candidates (staged inline, not written to any ledger)

**2026-10-21 — A suggested fix can reproduce the bug it closes.** The verdict's `^vault:[0-9a-f]{64}$` assumed the registration uid was hex; the code builds it from a bech32 npub. Verify the *form* of a value before writing a grammar around it. Source: satnam G1e, C-G2c-6.

**2026-10-21 — Signing the clock changes the refresh model, not just the member count.** Once `issued_at` is inside the signature, a holder cannot re-stamp, so every refresh needs the issuer. Count the operational signatures before calling a two-member fix cheap. Source: satnam G1e, C-G2c-1.

**2026-10-21 — A gate scoped to a tier must name the acts at that tier, or it gates the wrong side.** The card was on every delegated signing event and on none of the founder's Tier 2 acts; the gap was found by asking which acts are in neither set. Source: satnam G1e, C-G2c-2.


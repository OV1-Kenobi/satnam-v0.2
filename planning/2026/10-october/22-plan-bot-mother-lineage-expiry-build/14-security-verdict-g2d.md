---
type: review
date: 2026-10-21
project: satnam-v0.2
status: complete
gate: G2d — security re-check of the G1e patch; last gate before Implementation
role: security-agent
plan_id: 22-plan-bot-mother-lineage-expiry-build
verdict: APPROVE
supersedes: none — supplements 02-security-design-verdict.md, 06-security-design-verdict-g2b.md and 12-security-gate-verdict-g2c.md
tags: [bot-mother, spawn-log, lineage, expiry, delegated-authority, credential-envelope, g2c-conditions, g2d-verification, satnam-v0.2]
---

# Security Re-check — G2d

**Verdict: APPROVE — all six G2c blocking conditions are closed, all seven Low corrections are present (with R3 correcting one remedy sentence inside SEC-G2-BM-43), nothing G2c approved has regressed, and Implementation may open. Four non-blocking precision points (R1–R4) are carried into G3; none changes a gate, a mechanism, a write path or an authorisation boundary.**

This is a design review. No code was written; no migration was created or applied; no database, relay, `.env` file or credential was contacted; no branch or commit was created; no process was spawned. Commit SHAs created by this task: **none**.

**Disclosure.** The first two shell commands in this session — before the checkpoint file existed — were a `Test-Path` on this planning directory and a `Get-ChildItem` listing of its file names and sizes. They read no file contents and touched nothing else. The deviation is recorded in the checkpoint rather than backdated.

---

## 1. What I assessed, and how

The assessed artefact is `13-design-patch-engineering-lead.md` (824 lines, read in full) against my own `12-security-gate-verdict-g2c.md` (400 lines, read in full), the design it amends, `09-design-final-engineering-lead.md` (1,471 lines, read in full), and the governing founder decisions in `11-founder-decision-tap-tiers-and-scope-clarification.md` (68 lines, read in full) plus the G2d brief.

This is a verification pass. I did not re-open the K1–K11 ladder, the three High findings, the `self`/`issuer-bound`/`delegated` construction, the D-2 schema, the C-6 token construction or the PIN-1–PIN-5 requirements except where the patch touches them. I read the four regression points named in the brief and checked the patch's new or changed claims against the source it cites.

I verified directly, in this session: `src/pages/AuthPage.tsx:615, 653-655`; `src/lib/identity/keygen.ts:19, 62-64, 133`; `database/migrations/010_bot_identity_and_delegation.sql:156, 166, 220, 244-249, 286-299, 306-307`; `netlify/functions/register-identity.ts:238-261, 330-340, 480-487, 769, 792-796, 806-809, 873, 881, 898, 967-970, 990, 1007, 1022, 1061-1064, 1088`; `src/lib/nip46/bunker.ts:195-201`; `src/lib/nfc/pin-gate.ts:88-91, 265-275, 341`; `src/hooks/useNfc.tsx:155-185`; `tests/lib/nfc-pin-gate.test.ts:82, 253`; and the prior revision's `05:616-630, 712-724` plus `05` §4.6.4 for the clock-skew rule. The load-bearing citations hold. A few line ranges drift by one or two lines (e.g. the action allowlist is 484-485 inside the 484-487 block; the role check is 791-795, not 792-796); no substance changes.

The founder's two settled items are treated as settled and are not re-opened: Option A now (twelve-hour window) with Option C later for social attestations; and the tiered model in which routine event signing of kinds 1, 4 and 42 is Tier 1, unattended within mandate and explicitly not card-gated in this change-group, while the card gates money, authority changes and spawn-log writes.

---

## 2. The six blocking conditions

| Condition | Finding | State | Evidence |
|---|---|---|---|
| **C-G2c-1** | SEC-G2-BM-38 | **CLOSED** | §3.2's twelve-member commitment (counted twelve), the rebuild rule, phase 1 fixing `issued_at`, the §5.4 refresh model, the §3.4/§3.5/§5.1/§8.6 claim corrections, tests 1–8 |
| **C-G2c-2** | SEC-G2-BM-39 | **CLOSED** | §4.1's closed Tier 2 list, the §4.2 replacement of §7.11, §7.12.1–§7.12.4, tests 1–5 |
| **C-G2c-3** | SEC-G2-BM-40 | **CLOSED** | §5.1's issuer sources, §5.2's disambiguations, the §5.3 step list, tests 1–8 |
| **C-G2c-4** | SEC-G2-BM-41 | **CLOSED** | §6.1's three all-or-none invariants, §6.2's 3b/3k edits, tests 1–9 |
| **C-G2c-5** | SEC-G2-BM-42 | **CLOSED** | §7.1's branded `AuthorizedSigningRequest`, §7.2's `PinGateHandle`, tests 1–7 |
| **C-G2c-6** | SEC-G2-BM-50 | **CLOSED** | §8.1–§8.3's two purpose-typed grammars, the scope table, tests 1–6; the patch's correction of my own grammar is right (§4 below) |

### C-G2c-1 — closed

My condition offered two routes and required a named refresh model if route (a) were chosen. The patch takes route (a), and the founder has now chosen Option A in the G2d brief, so the refresh model is settled rather than re-opened.

The commitment is stated as always twelve members with nulls, never a conditional shape. The table's twelve keys are `binding_expires_at`, `binding_ref`, `binding_status`, `commit_version`, `deleg_allowed_kinds`, `deleg_expires_at`, `deleg_ref`, `deleg_status`, `group_id`, `issued_at`, `role`, `subject_pubkey` — alphabetically ordered, twelve keys. The design's own table at §3.2 had nine rows; the credential's §8.5 table has 27 numbered rows, and the three added commitment members are rows 5 (`binding_status`), 10 (`deleg_status`) and 12 (`issued_at`). The arithmetic is correct: 9 + 3 = 12, and the credential stays 27. The patch's correction of the G1e instruction's reported "two members" to three is also correct: `issued_at` is one member and the two statuses are two.

The rebuild rule is the piece that makes the construction checkable from the credential alone: every commitment member except `commit_version` is a credential member, and for `cred_version: 1` the verifier sets `commit_version = credential.cred_version`, builds `domain_tag("authority-commitment", credential.cred_version)` and rebuilds the twelve-member object from the credential's own members. The v1 parser refuses any other `cred_version`, so there is exactly one mapping. That is sufficient for a third-party verifier and is a stronger construction than a separate "equality at verification" check, because a changed `issued_at` or status changes the bytes the signature covers rather than failing a later comparison.

Phase 1 now fixes `issued_at` at the server clock and returns it with the commitment; phase 2 carries it in the commit request and the server recomputes the digest over it and the rows. The server does not trust the supplied value — the issuer's signature is the arbiter — which is the correct trust model: a client that changes `issued_at` produces a digest the issuer did not sign.

The refresh model is stated in the new §5.4: a device cannot refresh; the issuer prepares a fresh commitment (read-only), signs it, and commits; the cadence is `W/2 = 12 h`; the cost (an unreachable issuer means a hard stop at `not_after`) is stated. The alternatives — a pre-signed batch, a device-held refresh key, a server-held status-attestation key — are named and rejected for stated reasons. This is the founder's Option A, with its cost visible.

The claim corrections are the ones the condition required: `W` is a property of the artefact, not the device; `issuer-bound` and `delegated` do not prove liveness after `issued_at`; a post-issuance status change is invisible until the next mint and `W` bounds the lag. I do not re-open the window length or the founder's choice.

One precision point remains and is **non-blocking**: §8.6 and tests 4 and 5 assert a `not_after` equality at 3d and a future-`issued_at` bound at 3d, but the patch does not supply 3d's revised text (see R1). The security property the condition required — a holder cannot extend the window — holds under 3d's existing `not_after > issued_at + W` inequality even without the equality: a shorter `not_after` only expires earlier, and a future `issued_at` is a signed fact bounded by the commit rule. R1 is a text/test consistency correction, not a reopening.

### C-G2c-2 — closed

My condition required a closed Tier 2 set, a statement of which acts are event-signing acts, a statement of the Tier 1 gap and the leaf consequence, replacement of §7.11's blanket claim, and a founder decision if the card were to over-gate all event signing.

The patch does all four. §4.1's table names the Tier 2 acts — `bot_bind`, `bot_delegate`, `bot_authorize`, `bot_approval_policy` — plus money (no act here) and spawn-log writes (birth in `bot_bind`, tombstone in `bot_delegate`), and the Tier 1 row says "None in this change-group". It states the operative fact plainly: zero Tier 2 acts in this change-group are event-signing acts; all four are server-side writes with their own gates; the card is not on their path; C-6 is a mechanism awaiting a Tier 2 signing act, with no production caller. §7.12.1–§7.12.4 add the gate rule: the card arm applies to a Tier 2 signing act and no other; a Tier 1 signing act must not be routed through `authorizeDelegatedRequest`; a Tier 2 server act is gated by its server controls, not the card; the issuer's own ceremony is not card-gated here and that is named as a gap. §4.2's replacement of §7.11 states the Tier 1 gap in terms a reader cannot soften: "**In this change-group Tier 1 has no gate at all** — no card, and no mandate, because the daemon does not exist yet." It states the leaf consequence — a leaf never holds a card, so it never takes the card path; its authority is the inherited mandate and its expiry, neither enforced here. The tests require the old claim to be gone and the Tier 2 server gates to hold.

The one residual is documentary and **non-blocking**: two stale summaries elsewhere in the design still say "one tap per event" / "no unattended signing" without the Tier 2 qualifier, at `09:1420` (§15, Operational risk) and `09:1448` (§17, Founder approval required). The patch's §10.2 and §11 do not list them. The operative gate map is correct, but the answer to "no reader could mistake Tier 1 for gated" is not fully clean while those two lines stand. See R2. This does not reopen C-G2c-2 as worded, because my condition was directed at §7.11's operational paragraph and that paragraph is replaced.

### C-G2c-3 — closed

My condition required the issuer source on both halves, the `delegatee_pubkey === subject_pubkey` equality, the `group_id` equality, the `(pubkey, group_id)` → `(subject_pubkey, group_id)` disambiguation, and the bot-action rate limit.

The patch names the sources on both halves: delegation half `delegated_authority.delegator_pubkey` (written from the NIP-98 caller at `register-identity.ts:990`, verified); binding half `role_grants.granted_by_pubkey` for the active grant on `(group_id, subject_pubkey)` (column `010:286`, written at `register-identity.ts:873`, active index `010:306-307`, all verified). It adds the failure cases: `404 delegation-not-found`, `409 issuer-not-found`, `409 issuer-ambiguous` for more than one distinct grantor, `403 issuer-mismatch`. It requires the delegation load by `(id, group_id)` and `delegatee_pubkey === subject_pubkey`, with `409 delegation-subject-mismatch` and no write. Step 4 loads the subject binding by `(subject_pubkey, group_id)`, not the caller's pubkey; step 9 requires `pubkey === issuer_pubkey` against the resolved issuer, not the caller compared with itself. The vacuous-step attack is closed by construction and pinned by test 3. The rate limit is step 2 (`checkBotActionRateLimit`, `register-identity.ts:238-261`) and step 13 records only on a successful commit, matching `bot_bind` (`:769`/`:881`) and `bot_delegate` (`:898`/`:1007`).

The binding-half alternative I offered — refuse a binding-half commit and require `delegation_id` — is recorded as available but not taken. The patch's named-source route satisfies the condition, and I accept it: a binding-half credential cannot sign (3g refuses `deleg_ref === null`), so it is an authority statement only, whatever the mint allows. I do not require the alternative.

### C-G2c-4 — closed

The patch states three all-or-none invariants in the strict parser, before any rung is computed: the delegation quartet (`deleg_ref` non-null iff `deleg_status`, `deleg_allowed_kinds`, `deleg_expires_at` all non-null, with a non-empty kind list); the issuer arm (`issuer_pubkey` and `issuer_signature` both null or both non-null); and the NIP-26 arm (all three `nip26_*` null or all non-null). It amends 3b to name them and 3k to refuse a null kind list rather than skip it. The tests cover each quartet member, the converse, the empty kind list, both issuer-arm halves, the NIP-26 arm, and 3k called directly with a null list, plus the K4 empty-set test in the same file. This is what the condition asked, and it is the right place — the parser, not the caller.

### C-G2c-5 — closed

The patch replaces `{ authorized: true }` with an `AuthorizedSigningRequest` carrying `authorized`, `signing_request`, `subject_pubkey` and a module-private unique-symbol brand, with `authorizeDelegatedRequest` as the only producer. The signing step must derive the event id from `result.signing_request` and `result.subject_pubkey`, not from caller locals. The brand is not exported, so an external module cannot fabricate the object without a cast. This closes the verify-A-sign-B gap at the type level, and the tests cover the deep-equal request, the `@ts-expect-error` bare boolean, the A/B attempt, and the event id.

The `PinGateHandle` is the second half: `{ card_uid, gate }`, the same `PinGate` instance from the hook's one-gate-per-uid cache (`useNfc.tsx:159-166`, verified), not a new gate. The verifier refuses `card-verifier-unavailable` when no handle is supplied, when `handle.card_uid` differs from the parsed uid, or when `verifyOperationToken` reports no live key or a locked-out gate. The tests include "same uid, different instance", which is the test that proves the handoff rather than the uid, and a grep assertion that `card-authorization.ts` does not import `createPinGate`. This satisfies the condition.

### C-G2c-6 — closed

The patch states two purpose-typed grammars and a `uid_kind`; the card verifier requires `card`; the software form is `^vault:npub1[qpzry9x8gf2tvdw0s3jn54khce6mua7l]{58}$`; there is no third form; refusals happen before `_deriveVerifier`, `_storeVerifier`, `_loadVerifier`, `_persistAttemptState` or `_loadAttemptState`; the `useNfc.tsx:180` `'default'` fallback is replaced by a null return; existing card UIDs still pass. The tests cover the registration regression with the pinned npub, the card verifier's rejection of the `vault:` uid, the old card regex's non-match, refusals before `storeNfcKey`, existing card UIDs, and the `'default'` path. The patch also states the honest limit: the grammar is a path-and-salt guard, not an identity proof; it does not validate the bech32 checksum, and a malformed-but-alphabet-valid software uid produces a dead PIN, not a cross-identity path.

I verified the grammar against the pinned sample: the npub is 63 characters (`npub1` + 58), the uid is 69 characters, the sample matches the software grammar and fails both `^vault:[0-9a-f]{64}$` and the card regex. The uppercase form and the 57/59-character data-part forms fail. The patch's correction is right; my G2c example was wrong. The correction is recorded in §4 below.

---

## 3. The commitment member count, verified against the design's own tables

| Artefact | Design's own count | Patch's count | Delta | Evidence |
|---|---|---|---|---|
| Issuer commitment (`commitment_digest`) | 9 rows in §3.2 | **12** | +3: `issued_at`, `binding_status`, `deleg_status` | §3.2 table, twelve keys counted |
| Credential (`cred_digest`) | 27 numbered rows in §8.5 | **27** | 0 | §8.5 rows 1–27; added members are rows 5, 10, 12 |
| `card_authz_payload` | 7 members in §7.3 | 7 | 0 | §7.3 |
| `row_payload` | 11 members in §8.4 | 11 | 0 | §8.4 |
| `spec_payload` | 10 members in §8.4 | 10 | 0 | §8.4 |

The patch's claim "eleven of which are also credential members, plus `commit_version`" is correct: the twelve minus `commit_version` are all credential members, and `commit_version` is not a credential member (the credential has `cred_version`, which the verifier maps to `commit_version`). The patch's §10.2 lists fourteen places in `09` where the commitment size appears; I checked each against the design. The fourteen cover the §3.2 narrative and table, the §3.4/§3.5/§5.1 claims, the §8.6 table row and consequence paragraph, §14.2 item 6, and the three §17 lines. No other "nine" or "seven" for the commitment survives outside the historical quotes. The arithmetic in the patch is right, and the G1e instruction's reported "two members" (as the patch describes it) was wrong: three members, because `issued_at` is one and the two status fields are two.

The patch's consequential fix to the `seam_share_commitment` sentence is also correct and bounded: §7.11 and §13 previously called it a commitment member while the nine-member table did not include it. The patch resolves the contradiction by keeping it a credential member only in v1 and requiring `cred_version: 2` to add it to the commitment before the share may be non-null. That preserves the FROST seam's security property (the issuer's signature must cover the share before it is required) and does not change v1. It is not a new condition; it is required so the twelve-member closed set does not contradict two existing sentences.

---

## 4. The PIN-6 grammar — the patch is right, and I was wrong

My G2c C-G2c-6 offered three ways to distinguish a card UID from a software UID. The third was "a grammar that admits `^vault:[0-9a-f]{64}$` for the registration path while the card verifier admits only `^[0-9a-f]{8,16}$`." The patch rejected that grammar on the ground that the registration uid is built from a bech32 npub, not 64-hex, so my grammar would reject the live registration uid and reproduce the regression the condition was written to prevent.

I checked the claim at the lines cited, and the patch is right:

- `AuthPage.tsx:615` sets `derivedNpub` from `derived.npub`.
- `AuthPage.tsx:653` builds `` const uid = `vault:${derivedNpub}` ``; `:654` calls `createPinGate(getVault(), uid)`; `:655` calls `await gate.setupPin(pin)`. Verified.
- `keygen.ts:62-64` is `export function encodeNpub(pubkeyXonly: Uint8Array): string { return bech32.encode('npub', bech32.toWords(pubkeyXonly)); }`. Verified.
- `keygen.ts:133` is `npub: encodeNpub(Uint8Array.from(pubkeyXonly))`. Verified.
- `keygen.ts:19` pins the sample `npub1az708q3kd9zy6z6f44zav5ygvdwelkzspf6mtusttx47lft2z38sghk0w7`. Verified.

The consequences are exact: a bech32 npub for a 32-byte x-only key is 63 characters (`npub1` + 52 data characters + 6 checksum characters), so the uid is `vault:` + 63 = 69 characters; the pinned sample matches `^vault:npub1[qpzry9x8gf2tvdw0s3jn54khce6mua7l]{58}$` and fails both `^vault:[0-9a-f]{64}$` and `^[0-9a-f]{8,16}$`; the uppercase form and the 57- and 59-character data-part forms fail the software grammar. My suggested grammar would therefore have rejected the live registration uid. **The patch is right; I record the correction to my own verdict.** The patch's chosen route — two purpose-typed grammars plus `uid_kind`, with the card verifier requiring `card` — is within the first option my condition offered and is the correct reading of the no-regression requirement.

The software grammar's character class is the Bech32 data alphabet (`qpzry9x8gf2tvdw0s3jn54khce6mua7l`, 32 characters), and the grammar is anchored and complete. It does not validate the bech32 checksum, which the patch states; that is acceptable for a path-and-salt guard, because a malformed-but-alphabet-valid uid only produces a PIN that never matches, not a cross-identity path. The `vault:` prefix is fixed and the suffix admits no `/`, `\`, `.`, `#` or `:`, so the path/salt guard's purpose is met. The card grammar remains `^[0-9a-f]{8,16}$`, and existing card UIDs in the tests (`'aabbccddee1122'`, `'aabb1122'`) still pass.

A second correction to my own G2c text: SEC-G2-BM-45 described the fourth wrong reference as "§7.11's `seam_ceremony` row". §7.11 has no `seam_ceremony` row; the row is §8.5's credential member table, row 22 (`seam_ceremony` … "Ceremony seam (§12)"). The patch's correction is right, and the substance of the finding — the reference should be §13 — stands.

---

## 5. The seven Low corrections

| ID | Applied? | Evidence | Residual |
|---|---|---|---|
| **SEC-G2-BM-43** | **Yes** | §9 replaces the CHECK with `(revocation_reason IS NOT DISTINCT FROM 'superseded') = (superseded_by IS NOT NULL)` and the FK with `ON DELETE RESTRICT`; the six-case truth table is correct; the effective refusal is stated | R3: the "clear both columns" remedy is insufficient while `revocation_reason='superseded'`; the named successor is effectively retained |
| **SEC-G2-BM-44** | **Yes** | §11.3 and §11.5 now say "pinned behaviour" and name the multi-kind tightening as the one permitted change; the empty-array expectation is unaffected | None |
| **SEC-G2-BM-45** | **Yes** | The four references move to §13 (K2 line 1074, K9 lines 1177/1179, §8.5 row 22); the QA grep is specified; the patch also corrects my own location error | None |
| **SEC-G2-BM-46** | **Yes** | (a) always twelve with nulls; (b) `renderTimestamp` rule 9 with two vectors; (c) genesis `prev_hash` is 64 ASCII `'0'` characters (bytes `0x30`), not 32 zero bytes and not null; (d) the role edge is stated and tested | None |
| **SEC-G2-BM-47** | **Yes** | §7.8 now says PIN-5 closes the **token-key** reuse, and the verifier/KEK identity remains and is the stage-two triage item; the honest-limit paragraph gains the verifier-is-still-the-KEK sentence; §2.6 is unchanged and accurate | None |
| **SEC-G2-BM-48** | **Yes** | K2 gains the fifth test (a grep that `verifyOperationSignature` is not imported by `src/lib/authority/` or `card-authorization.ts`); §11.2's credential-test row deletes the `05` §10 `anchored` bullet explicitly | None |
| **SEC-G2-BM-49** | **Yes** | §6.4 gains the `deleteAuthorityCredential`-no-caller item and the local-custody delivery item; §14.1 gains assumption 6; the QA grep is specified | None |

The details that matter:

- **SEC-G2-BM-43** — the `IS NOT DISTINCT FROM` rewrite fires in all six cases as the patch states: NULL/NULL passes; `'superseded'`/non-null passes; `'superseded'`/NULL fails; `'compromised'`/NULL passes; `'compromised'`/non-null fails; NULL/non-null fails. The FK change to `ON DELETE RESTRICT` makes the declared action and the effective action agree. The residual R3 is in the remedy/QA sentence, not the constraint: with `revocation_reason='superseded'`, clearing `superseded_by` and `superseded_at` alone makes the first CHECK fail (`true = false`), so the successor row cannot be deleted by that route. The practical outcome — the row is retained — is arguably the correct append-only posture, but the patch's "the same delete after clearing both columns is accepted" would not pass as written. See R3.
- **SEC-G2-BM-44** — the wording change is exactly what the Low asked: "must not change the pinned behaviour" with the multi-kind tightening named as the one permitted change. The pinned `[1], []` case remains authorised under `.every()`; `[1, 4]` with only 1 delegated is refused. The test expectation (`invalid-client-pubkey`) matches the existing general code, not the delegated path's `kind-not-delegated`. Correct.
- **SEC-G2-BM-45** — the four replacements are present, and the §8.5 row-22 fix is the right location. The QA grep for "Ceremony seam (§12)" returning zero is the right check. This also corrects my own G2c pointer.
- **SEC-G2-BM-46** — (a) the twelve-member table is unconditional and the binding-half digest has four nulls; (b) `renderTimestamp` truncates to three fractional digits, right-pads when absent, converts the offset to UTC and emits exactly `YYYY-MM-DDTHH:MM:SS.sssZ`, with the two vectors `'2026-10-21T09:14:22.431123+00:00'` → `'2026-10-21T09:14:22.431Z'` and `'2026-10-21T09:14:22+00:00'` → `'2026-10-21T09:14:22.000Z'`; the truncation is deterministic across phases, which is the point; (c) the genesis sentinel is stated as bytes, which is the correct precision; (d) the role edge is fail-closed and tested.
- **SEC-G2-BM-47** — the corrected sentences are accurate. PIN-5 separates the token key; the stored verifier remains the argon2id output and therefore the wrapping key; the stage-two triage owns the remaining identity. The design no longer over-claims.
- **SEC-G2-BM-48** — the non-import assertion is the right durable guard, and the explicit deletion of the `05` §10 `anchored` bullet removes the documentary trap. Note that the bullet's deletion is an instruction in §11.2, not an edit to `05`; `05` is superseded and the design governs, which is consistent with the patch's stated policy of not rewriting historical documents.
- **SEC-G2-BM-49** — both carried findings are now named: `deleteAuthorityCredential` has no production caller, the operator action is named and not wired, and the local-custody delivery assumption is stated in §6.4 and §14.1. The "every backup copy" phrasing is accurate: deleting the vault record does not delete prior backups.

---

## 6. Regression check

The patch claims a bounded scope. I checked the four points named in the brief and then checked for any other G2c-approved item the patch changed.

| Point | State | Evidence |
|---|---|---|
| `anchored` rung absent | **Holds** | §3.4's ladder remains `self`/`issuer-bound`/`delegated`; the patch adds no rung and no anchor member; §11.1 item 3 says `anchored` stays deleted; SEC-G2-BM-48(b) adds only a deletion instruction for the `05` test bullet. The deferred anchor axis remains a second return value, not an ordered rung. |
| `prev_hash` inside the published digest formula | **Holds** | §8.4's `row_hash = SHA-256(domain_tag("spawn-row", row_version) || ascii(prev_hash) || utf8(canonical_json(row_payload)))` is untouched; §11.1 item 6 says the row-hash composition is unchanged. The new genesis-sentinel text states the value of `prev_hash`, not a new formula. |
| `suspended` outside the terminal vocabulary | **Holds** | K3's `terminal_status IN ('expired','revoked')` and the one-per-binding tombstone index are untouched. The patch's `binding_status` member admits `active`, `suspended`, `revoked`, but that is the **credential's** binding-status member (`010:156`), not the spawn-log `terminal_status` vocabulary; the distinction is real and is the design's own (§2.10). A credential cannot be minted for a suspended binding because step 11 refuses a non-active subject. |
| `issuer-bound` requires the server-constructed commitment | **Holds** | The mint path recomputes the commitment from the loaded rows at step 8 and refuses a digest mismatch; the signature is verified over the server-recomputed digest at step 10; the prepare mode also builds from the loaded rows and returns only the commitment. No path accepts client-supplied commitment bytes. The offline limit — a peer cannot know whether the server or the issuer's device built the bytes — is unchanged and remains stated at §3.5 item 2. The patch does not claim `issuer-bound` proves server construction. |

**The bounded-scope check.** The patch changes the commitment member set, the claims that depend on it, the phase-1/phase-2 flow, the new §5.4 refresh section, the `seam_share_commitment` sentence, the Tier 2 set and §7.12, the `bot_authorize` step list, the three cross-member invariants, the branded result and `PinGateHandle`, the two PIN-6 grammars, and the seven Lows. It does not touch D-1's artefact, D-2's schema or function, the `delegated` refusal, the `anchored` deletion, C-6's token construction or its nineteen codes, the credential's 27 members, the five domains, the canonicaliser's rules 1–8, K1, K3–K11, PIN-1–PIN-5 (except PIN-5's one over-broad sentence), the test plan's twelve criteria and two qualifiers, the deferrals, the RVs or the banner/`015` posture. The diff plan adds no dependency, no Netlify function file and no new reason code; the action allowlist still gains exactly one string, `bot_authorize`.

Two changes deserve to be called out as **consequential but bounded**, not as scope creep:

1. **The `seam_share_commitment` sentence.** The twelve-member closed set would otherwise contradict §7.11 and §13, which called it a commitment member. Resolving it by keeping it credential-only in v1 and requiring `cred_version: 2` to add it before non-null preserves the FROST seam's property and does not change v1. This is a correction of an internal contradiction the twelve-member set exposes, not a new design.
2. **The prepare mode.** It is the mechanism the refresh requirement needs: re-running `bot_bind` would collide with `UNIQUE (pubkey, group_id)` (`010:166`, verified) and re-running `bot_delegate` would run `da_supersede_and_insert` and supersede the delegation every cycle. The prepare mode is a second mode of the already-required `bot_authorize` action, not a new action string; I assess it in §7.

I found no change to a G2c-approved item beyond these and the six conditions' consequential text.

---

## 7. The refresh model as patched, and the prepare mode

**Why a prepare mode exists.** The refresh requirement is forced by signing `issued_at`: a device cannot re-stamp a signed member, so every refresh is a new issuer-signed commitment. Re-running `bot_bind` is impossible without colliding with `UNIQUE (pubkey, group_id)` (`010:166`, verified); re-running `bot_delegate` would revoke and supersede the live delegation every twelve hours, changing `deleg_ref` and writing a supersession each cycle. The prepare mode makes a refresh a **read plus a signature**: the server loads the rows, builds the commitment with a fresh `issued_at`, returns it, and writes nothing; the issuer signs; the commit mode verifies and mints. That is the minimal construction, and it is the right one for this change-group.

**What prepare does.** It runs steps 1–6 of the commit list: NIP-98; the bot-action rate-limit check; `requireActiveGuardianOrSteward` on the exact group; the subject binding load by `(subject_pubkey, group_id)`; the delegation load by `(id, group_id)` plus `delegatee_pubkey === subject_pubkey`; and issuer resolution. It then fixes `issued_at = renderTimestamp(now)`, builds the commitment from the loaded rows and returns `{ commitment, commitment_digest, issued_at }`. It does not run step 7 (it generates `issued_at`), step 8 (it builds rather than recomputes), step 9 (issuer equality), step 10 (signature verification), step 11 (dead-row refusal), step 12 (mint) or step 13 (rate-limit record). It writes nothing and returns no credential.

**Does it create a new authorisation surface?** It creates a new **read** surface on the same action, and its boundary is NIP-98 plus active guardian/steward of the exact group. All loads are group-scoped; a cross-tenant `delegation_id` gives `404 delegation-not-found` with no row content; an absent subject gives `404 binding-not-found`. The commitment it returns contains the subject's binding facts (`binding_expires_at`, `binding_ref`, `binding_status`, `group_id`, `role`, `subject_pubkey`) and, on a delegation half, the delegation facts (`deleg_ref`, `deleg_allowed_kinds`, `deleg_expires_at`, `deleg_status`). Those are facts a group authority can already write through `bot_bind`/`bot_delegate`, and they are the rows my G2c assessment treated a caller inside the group as entitled to. It is not an authority write, it does not mint, and it does not record a rate-limit event.

**Is it an oracle?** Not of consequence. It takes no signature, so it cannot be used to test a signature. It generates `issued_at` itself, so it cannot be used to probe arbitrary times. It is cross-tenant-safe: the group filter is in the query and a mismatch is a 404 with no row content. The commit path checks issuer equality (step 9) **before** signature verification (step 10), so a caller who is a guardian/steward but not the issuer cannot use commit as a signature-verification oracle; they are refused at step 9 with `403 issuer-mismatch` before any Schnorr verification. The only information prepare reveals beyond a yes/no is the commitment facts, to a group authority — the entitlement I accepted at G2c.

**Does it correctly refuse to write authority?** Yes. Prepare writes nothing: no insert, no update, no `recordBotActionRateLimitEvent`, no mint. The only write/mint path is commit, which requires the issuer's signature and the server-recomputed digest. The one nuance is that prepare runs steps 1–6, so it does **not** enforce step 9's issuer equality: any active guardian/steward, not only the issuer of record, can prepare. That is broader than the prose "the issuer calls `bot_authorize` in prepare mode" and is the one place where the mode's authorisation differs from commit. It is a read, not a write, and the commit path still refuses a non-issuer. I record it as R4, not a blocking issue: the design should either add step 9 to prepare (if the intent is issuer-only) or state plainly that any active guardian/steward may prepare (if the intent is group-authority read), and it should add a test that prepare writes nothing and returns no credential.

**Two smaller precision points, same residual.** Prepare also omits step 11 (dead subject/delegation), so it can return a commitment for a dead row that commit will refuse. That is fail-closed but wastes an issuer signature; a dead-row check in prepare would improve diagnostic truth and costs one read. And the rate-limit sentence "prepare cannot bypass the limit and does not consume the budget" is precise only in the sense that a caller already at the limit is refused; prepare calls do not count, so a caller below the limit can make unlimited prepares. That is a cost/DoS consideration for an authenticated group authority, not an authorisation bypass, and it is the right trade if the alternative is consuming two of the ten hourly records per refresh. The rate-limit tests should state that the ten-call/eleventh-429 case is a **commit** case, not a prepare case.

**Freshness between prepare and commit.** Commit re-reads the rows at steps 4–5 and recomputes at step 8, so a status change between prepare and commit changes the digest and produces `409 commitment-stale`. There is no stale-status window created by the prepare mode. That is the property that matters, and it holds.

**The twelve-hour cadence and the issuer-unreachable consequence.** The cadence `W/2 = 12 h` and the hard stop at `not_after` are stated, with the operational cost visible: an issuer unreachable for `W` causes its subjects' credentials to expire and their signing to stop. This is the founder's Option A, and I do not re-open it.

---

## 8. Tier 1 — present, accurate, and the residual contradiction

The statement the founder asked me to confirm is present and accurate in the operative sections:

- §4.2's replacement says: "**In this change-group Tier 1 has no gate at all** — no card, and no mandate, because the daemon does not exist yet. A branch can therefore sign routine events with neither control until that change-group lands, and a reader must not infer a mandate check from this design." It also states that leaves never hold a card and that a leaf's authority is the inherited mandate and its expiry, neither enforced here.
- §7.12.2 says: "The card arm (3p–3r of §7.6) applies to a **Tier 2 signing act** and to no other. A Tier 1 signing act must not be routed through `authorizeDelegatedRequest`; it has no gate in this change-group and the design says so rather than implying one."
- §12's founder-visible consequence 2 repeats: "**Tier 1 has no gate in this change-group.** No card and no mandate; the daemon is deferred. Leaves never hold a card, so a leaf never takes the card path."
- The §4.1 table's Tier 1 row says "**None in this change-group**", and the four Tier 2 acts say "**Card not on path**" — the table does not claim the card for the server acts.

That is accurate, and it is the founder's own tiering. The Tier 2 set is a closed list; the patch states that zero Tier 2 acts here are event-signing acts, that the card arm has no Tier 2 caller, and that C-6 is a mechanism awaiting one. It also states the issuer's own ceremony is not card-gated and names that as a gap. A reader cannot mistake the four server-side bot acts for card-gated from the table or from §7.12; the table says the opposite.

**The residual contradiction is documentary, not mechanical.** `09:1420` (§15, "Operational risk — one tap per event") still says "If the founder needs unattended signing, that is a scope decision (session tokens) and it weakens the binding", and `09:1448` (§17, Founder approval required) still says "C-6's operational consequence (one tap and one PIN per event, so no unattended signing)". Both are the blanket claim the tiered §7.11 replaced, and the patch's §10.2/§11 did not list them. They are stale summaries of a section that now says "per Tier 2 event", and the §17 line is the founder-facing one. The operative gate map is unambiguous, and §12 of the patch repeats the correct statement, so I do not treat this as a blocking contradiction; but the honest answer to "no reader could mistake Tier 1 for gated" is that it is clean in §7.11/§7.12/§12 and not clean in §15/§17. R2 requires the two lines to be qualified or deleted in G3. That is a documentation correction, not a mechanism change.

**The pre-existing authority actions.** The patch explicitly does not classify `group_create`, `member_consent`, `agent_deploy`, `rotate` or `update` as Tier 1 or Tier 2; it says they are not signing acts, their gates are unchanged, and calling them Tier 1 would be wrong because Tier 1 is a signing category. That is a scope boundary, not a Tier 1 claim. The card is not claimed for them. A reader should not infer either a card gate or a Tier 1 classification from their absence; the patch says so in the paragraph after the table.

---

## 9. Non-blocking precision points (R1–R4)

None of these is a condition on opening Implementation. Each is a one-line or one-test correction that can be made in G3 without a design round. I record them because a verification pass that hides them would be worth less than one that names them.

**R1 — 3d's text is not updated for two rules the patch asserts.** §8.6's replacement says `not_after` is "checked for equality at 3d", and tests 4 and 5 assert that a `not_after` one second earlier than the clamp is malformed and that `issued_at` 30 minutes in the future is malformed. The design's 3d (`09:743`) says only `not_after > issued_at + W` or beyond a death date, and it has no future-`issued_at` clause; the patch does not supply a replacement for 3d. The equality is fail-closed (a shorter `not_after` only expires earlier) and the future bound is a sanity/skew rule, so neither is a security regression; but test 4/5 would fail against 3d as written. Also, `05` §4.6.4 states a **five-minute** future bound while `05:719` and the patch use **thirty** minutes; the patch should reconcile the two and put the chosen bound in 3d. This is the one residual that touches a test outcome, which is why it is first.

**R2 — two stale blanket Tier 1 statements.** `09:1420` and `09:1448` still say "one tap per event" / "no unattended signing" without the Tier 2 qualifier. Qualify them ("one tap per Tier 2 event"; "Tier 1 is ungated in this change-group, bounded by the deferred daemon") or delete them. The operative sections are correct; this is the documentation half of C-G2c-2's "no reader could mistake Tier 1 for gated" check.

**R3 — SEC-G2-BM-43's remedy sentence and QA step.** The CHECK rewrite and the `ON DELETE RESTRICT` are right. But with `revocation_reason='superseded'`, clearing `superseded_by` and `superseded_at` alone fails `da_superseded_by_iff_superseded` (`true = false`), so the patch's "the same delete after clearing both columns is accepted" is not true as written; the successor row is effectively retained unless the predecessor's reason is also rewritten (which the vocabulary does not truthfully allow) or the predecessor is deleted too. The practical outcome — retention — is consistent with an append-only posture, but the sentence and the QA step should say "the row is retained; RESTRICT makes the reference effective" rather than describe a clearing path that the CHECK refuses.

**R4 — prepare's omitted steps, read breadth and no-write test.** Prepare runs steps 1–6, so it does not enforce step 9's issuer equality: any active guardian/steward, not only the issuer, can prepare. It also omits step 11's dead-row refusal, so it can return a commitment that commit will refuse, and it does not record a rate-limit event. None of these writes or mints; the commit path is unchanged. Either add step 9 (and, for diagnostic truth, step 11) to prepare, or state in §5.4 that any active guardian/steward may prepare and that a dead-row commitment is refused only at commit. Add a prepare test that asserts no row is written, no rate-limit event is recorded and no credential is returned. Clarify that the ten-call/eleventh-429 test is a commit case.

---

## 10. What I could not verify

1. **No code was run and no database was contacted.** Every SQL fact is a reading of DDL text and documented Postgres semantics. The `IS NOT DISTINCT FROM` truth table, the `23514`/`23503` error codes and the `ON DELETE RESTRICT` behaviour are documented, not observed. The apply-step behaviour of `ALTER TABLE … ADD CONSTRAINT` against a bannered table remains unobserved.

2. **The existing design's RVs are unchanged and still open:** PostgREST's constraint-name error shape (RV-1), the SUN counter byte order (RV-2), the Schnorr-over-digest convention (RV-3), external writers to `delegated_authority` (RV-4), the pairing getter's field drop (RV-5) and the N424 256-bit variant (RV-6). None is load-bearing for the six closures.

3. **The patch's source citations were spot-checked, not all re-read line by line.** I verified the load-bearing ones in §1. The rest are consistent with the design's own §2 table and with the source regions I read at G2c. A few line ranges drift by one or two lines; no substance changes.

4. **The `05` five-minute vs thirty-minute future-`issued_at` discrepancy is a source inconsistency, not a patch error.** The patch cites `05:719` (thirty minutes); `05` §4.6.4 (five minutes) is the prior revision's verifier rule; the governing `09` has neither. R1 asks for one bound in 3d.

---

## 11. Required output format

**Objective.** Execute G2d: verify that the G1e patch closes my own six blocking conditions and seven Low corrections from G2c, that it does not regress what G2c approved, that the PIN-6 grammar correction is right, that the new read-only `bot_authorize` prepare mode is safe, and that the Tier 1 statement is present and not contradicted; then either open Implementation or name exactly what remains. Design review only.

**Inputs used.** `13-design-patch-engineering-lead.md` (824 lines, read in full), `12-security-gate-verdict-g2c.md` (400 lines, read in full), `09-design-final-engineering-lead.md` (1,471 lines, read in full), `11-founder-decision-tap-tiers-and-scope-clarification.md` (68 lines, read in full), and the G2d brief. Source read directly: `src/pages/AuthPage.tsx` 615, 653-655; `src/lib/identity/keygen.ts` 19, 62-64, 133; `database/migrations/010_bot_identity_and_delegation.sql` 156, 166, 220, 244-249, 286-299, 306-307; `netlify/functions/register-identity.ts` 238-261, 330-340, 480-487, 769, 792-796, 806-809, 873, 881, 898, 967-970, 990, 1007, 1022, 1061-1064, 1088; `src/lib/nip46/bunker.ts` 195-201; `src/lib/nfc/pin-gate.ts` 88-91, 265-275, 341; `src/hooks/useNfc.tsx` 155-185; `tests/lib/nfc-pin-gate.test.ts` 82, 253; `05-design-revision-engineering-lead.md` 616-630, 712-724 and §4.6.4.

**What I found, drafted or changed.** Found: all six G2c conditions are closed and all seven Lows present; the commitment count is 9 → 12 with the credential at 27, as the design's own tables show; the PIN-6 grammar correction is right and my G2c example grammar was wrong; the `seam_share_commitment` sentence fix is a correct resolution of an internal contradiction the twelve-member set exposed; the prepare mode is a read plus a signature, not an authority write, with a group-scoped read boundary and no signature oracle; the four regression points hold; and four non-blocking precision points (R1–R4) remain. Drafted: this verdict and the checkpoint. Changed: nothing outside this planning folder; no code, migration, database, relay, `.env` or credential contact; no commit.

**Assumptions and conflicts.** The founder's Option A and tiered-gate decisions are settled and were not re-opened. I accept the named-source binding-half route rather than requiring the binding-half alternative. The four residuals are recorded rather than promoted to conditions because none changes a gate, a mechanism, a write path or an authorisation boundary; R1 is the only one that touches a test outcome, and its correction is a one-clause text change. The `seam_share_commitment` change is treated as a bounded correction, not a scope change.

**Claims requiring verification.** The six closure claims rest on the design text and the source I read; the database facts (the new CHECK, `RESTRICT`, the unique indexes, the append-only triggers, the apply-step behaviour) remain database facts for the apply step. The existing RVs (PostgREST error shape, SUN byte order, Schnorr convention, external writers, pairing getter, N424 variant) are unchanged and open. The R1 five-vs-thirty-minute discrepancy is a source inconsistency to reconcile in 3d.

**Risks, blockers and dependencies.** `015` remains blocked on `010`'s banner; nothing here proposes lifting it. `delegated` remains blocked on the token refusal. The card's load-bearing property remains blocked on the FROST share. The new principal operational risk is per-window issuer signatures at twelve hours, with the 10-per-hour bot-action limit bounding refresh throughput; the patch states both. The Tier 1 gap and the leaf consequence are stated, not fixed, because the daemon is deferred.

**Recommended next action.** Open Implementation (G3) against `09` as amended by `13`. Carry R1–R4 into G3 as non-blocking corrections: add the `not_after` equality and the future-`issued_at` bound to 3d and reconcile five vs thirty minutes (R1); qualify the two stale Tier 1 lines (R2); correct the SEC-G2-BM-43 remedy sentence/QA (R3); and either add step 9/11 to prepare or state its read breadth, and clarify the rate-limit test mode (R4). Do not apply `015`; do not lift any banner; do not contact a database, relay, `.env` file or credential in G3's design work.

**Founder approval required: No** — for this verdict. The two founder decisions the patch depended on are recorded as settled: Option A now (the twelve-hour window and the per-window issuer signature model), and the tiered gates (Tier 1 unattended within mandate and not card-gated in this change-group). I do not re-ask either. The standing prohibitions — `015` unapplied, `010`'s banner in place, no production contact — remain and require explicit founder action to change.

---

## 12. Lesson candidates (staged inline, not written to any ledger)

**2026-10-21 — A suggested fix can reproduce the bug it closes; verify the value's form before writing a grammar.** My `^vault:[0-9a-f]{64}$` assumed the registration uid was hex; the code builds it from a bech32 npub. The patch caught it. Source: satnam G2d, C-G2c-6.

**2026-10-21 — A gate scoped to a tier must be checked against every stale summary, not only the operative section.** The tiered §7.11 is correct, and two risk-register/approval lines still say "one tap per event". A reader who skips the gate map can still mistake Tier 1 for gated. Source: satnam G2d, R2.

**2026-10-21 — A read-only mode added to an authority action is still an authorisation surface; enumerate the steps it omits.** Prepare runs 1–6 and therefore does not enforce the issuer equality at step 9. It is a group-scoped read, not a write, but the prose "the issuer calls" is narrower than the mechanism. Source: satnam G2d, R4.

**2026-10-21 — A test cannot amend the verifier; if a test asserts a rule, the step text must state it.** The patch's tests assert `not_after` equality and a future-`issued_at` bound that 3d does not contain. Source: satnam G2d, R1.

**2026-10-21 — A constraint rewrite can make the stated operator remedy impossible; check the remedy against all CHECKs.** The new `IS NOT DISTINCT FROM` CHECK refuses the "clear both columns" path while `revocation_reason='superseded'`; the successor is retained, which is defensible, but the sentence is not. Source: satnam G2d, R3.

---

*Path created by this task: `C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\10-october\22-plan-bot-mother-lineage-expiry-build\14-security-verdict-g2d.md`. Checkpoint: `checkpoint-security-g2d-2026-10-21.md` in the same folder. No other file was written; no code, migration, database, relay, `.env` file or credential was touched; no branch, commit or process was created.*

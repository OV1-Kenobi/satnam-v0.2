# WP — Marmot (MLS over Nostr) as a relay-data protection layer
## Security-Agent assessment: does Marmot-style MLS protection change what may rest on relays?

- session id: `wp-marmot-assess-retry-2026-09-30`
- plan id: `30-plan-relay-data-architecture`
- date: 2026-09-30
- role: Security-Agent — assessment only
- status: assessment only — no code written, no commits, no push, no installs, no live contact, no database contact; no `.env` file opened
- modality: text-only Tier 0 (LMRP: no visual source, no visual deliverable; cheapest valid path)
- reference posture: **Marmot / White Noise are REFERENCE ONLY — patterns, never authority. No library is adopted by this artifact.**

### Evidence pins

| Source | Pin / location | How read |
|---|---|---|
| Marmot spec (adopted) | `C:\Users\ov1kn\AppData\Local\Temp\opencode\marmot-ref` @ `07da8ffbfa7aa6c1e73e8e326085d0c47dc298e7` (2026-09-30 12:32:50 +0200) | `git clone --depth 1` (read-only; no repo content executed), then read `README.md`, `mip-coverage.md`, `principles.md`, `transports/nostr.md`, `foundation/mls-protocol.md` |
| MIP-era docs (deprecated; EE.md + MIP-00…MIP-05) | `raw.githubusercontent.com/marmot-protocol/marmot/cc73aa82f09edb51fd8353509b9297b9b7469fb2/{EE,00,01,02,03,04,05}.md` | read-only web fetch. `cc73aa82` is the parent of `c47436a` "Replace Marmot docs with v2 spec" (2026-07-02); the MIP-era `README`, `data_flows.md`, `dependency_reqs.md`, `threat_model.md` were **not** read in full (see RV-M1) |
| White Noise | `marmot-protocol/whitenoise` `README.md` + `REPOS.md`; per-platform `README.md` for `whitenoise-android`, `whitenoise-ios`, `whitenoise-linux` | read-only web fetch. **The Flutter app was NOT cloned.** `whitenoise` is now a landing page; the Flutter sources are preserved at the `flutter-final` tag and were not read |
| NIPs | `nostr-protocol/nips` `03.md`, `17.md`, `42.md` @ `master` | read-only web fetch |

### Confirmation of the starting facts (confirm, do not assume)

| Starting fact | Verdict | Evidence |
|---|---|---|
| Marmot is MLS over Nostr with FS (past stays encrypted on key leak) and PCS via key rotation | **CONFIRMED** | EE.md "Forward Secrecy and Post-compromise Security" states both goals and that keys are deleted as soon as used; MIP-03 "Self-update Commits … essential for maintaining forward secrecy and post-compromise security"; whitenoise-linux README: "the forward secrecy and post-compromise security of MLS" |
| MLS signing keys are separate from Nostr identity keys | **CONFIRMED** | EE.md: "The signing key MUST be different from the user's Nostr identity key"; MIP-00 "Signing Keys … distinct from Nostr identity"; adopted `transports/nostr.md` keeps account identity in the Credential and outside the group-message envelope. Repudiation detail: EE.md also states "This NIP does not depend on a user's Nostr identity key for any aspect of the MLS messaging protocol." |
| Group messages are kind 445 encrypted with NIP-44 keyed from the MLS exporter secret | **CONFIRMED, THEN SUPERSEDED** | EE.md specifies exactly this (`exporter_secret` used as the NIP-44 private key). It is the **legacy** layer; the adopted spec and MIP-03 replaced it. Do not build from EE.md |
| MIP-03 replaced NIP-44 with ChaCha20-Poly1305 for kind 445 | **CONFIRMED** | MIP-03: `encryption_key = exporter_secret`, `exporter_secret = MLS-Exporter("marmot","group-event",32)`, `nonce = Random(12)`, `aad = b""`, `content = base64(nonce \|\| ciphertext)`. Adopted `transports/nostr.md` matches byte-for-byte and adds the collision bound `q(q-1)/2^97` with no per-epoch event cap in v1 |
| MIP-04 covers encrypted media via HKDF from the group secret | **CONFIRMED, WITH ONE CORRECTION** | MIP-04 v2: `file_key = HKDF-Expand(MLS-Exporter("marmot","encrypted-media",32), "mip04-v2" ‖ 0x00 ‖ file_hash ‖ 0x00 ‖ mime ‖ 0x00 ‖ filename ‖ 0x00 ‖ "key", 32)` with a **random** 12-byte nonce carried in the `imeta` `n` field. Correction: **v1 is deprecated and MUST be rejected** — it derived the nonce deterministically (and from exporter label `"nostr"/"nostr"`), creating nonce reuse. "HKDF from the group secret" is substantively right; v2 also needs the random nonce to be stored |
| Key packages must be rotated after joining | **CONFIRMED** | MIP-00 KeyPackage Lifecycle ("Successfully joining a group: After processing a Welcome … publish a fresh KeyPackage under the same `d`"); MIP-02 processing step 5; plus post-join **self-update within 24 h** (MIP-02). Nuance: `last_resort` key packages are the exception path, and non-`last_resort` private `init_key` material must be zeroized and excluded from backups |
| White Noise v2 encrypts its local database at rest | **CONFIRMED for shipped clients; it is a CLIENT property, not a protocol guarantee** | whitenoise-linux: every secret "lives in a single vault file (`vault.db`) sealed with XChaCha20-Poly1305 under a key derived from your password with Argon2id"; SQLCipher is used for the SQL store. whitenoise-ios: "Marmot owns protocol state and durable encrypted data", secrets in the Keychain, "Decrypted media cache files … complete file protection". The spec itself only makes this a SHOULD (EE.md "Device Compromise") |

Two facts worth carrying beyond the list, both directly relevant to the relay question: **any relay can submit kind 445 envelopes that reach trial decryption** (adopted `transports/nostr.md`: the routing id and ephemeral key "do not provide a member-authenticated prefilter"), and **transport evidence must never choose state** (`principles.md`: "Transport arrival order, transport timestamps, event ids, subscription order, fetch order, and local receive order MUST NOT choose the canonical group branch").

---

## (a) Which user-data classes MLS protection FITS, and which it does NOT

**FITS**

- **Group state, in the Messaging sense** — MLS is purpose-built for exactly this: per-epoch keys, membership change authenticated by signed Commits, admin authorization via `admin_pubkeys`, membership removal real, epoch advancement = PCS. Fits for chat/agent-message group content and membership history.
- **OTP/DM flows (confidentiality upgrade)** — a 2-member MLS group is the reference DM shape and adds real FS/PCS that current identity-key-derived DM schemes (NIP-04/NIP-17) do not have. Fits where the user is promised "past messages stay secret after my key leaks".
- **Relay-held message backups, as *ciphertext only*** — MLS is what makes a relay-held message archive opaque to the relay operator for the covered epochs. Fits as a content-confidentiality property; **does not** fit as a recovery mechanism (see NOT).
- **Private (non-public) mirror variants** — if Satnam ever derives a *non-public* copy of any record for a group of members, MLS is the right confidentiality layer for it. (The two mirrors actually designed in `wp-eval2-mirrors-design.md` are public-by-design display data — see the next item.)
- **Notifications** — MLS gives the notification *payload* confidentiality today: MIP-05 wraps token gossip as MIP-03 application messages (kinds 447/448/449) and gift-wraps the trigger (kind 446 in kind 13 in kind 1059). Fits for content; the push server remains a third-party component.
- **Group-image / media confidentiality** — MIP-01 (group profile image, ChaCha20-Poly1305 + HKDF-SHA256 from `image_key`, upload identity from `image_upload_key`) and MIP-04 (attachments via HKDF from the exporter secret) fit as media confidentiality with integrity binding.
- **Envelope-level metadata reduction as a pattern** — random per-event ephemeral keys, a `nostr_group_id` not derived from member keys, gift-wrapped Welcomes, no `sig` on inner payloads. Fits as *design practice* for anything Satnam publishes.

**DOES NOT**

- **The two designed mirrors (M-1 `agent_profiles` display, M-2 `issuer_registry` metadata)** — they exist to be readable by any client/indexer without membership; MLS encryption would destroy their function. MLS does not fit a public derived-data copy.
- **Uniqueness registries (`nip05_identifiers` + domain whitelist, `username_reservations`, invite codes)** — MLS keys and epochs give no cross-user first-writer arbitration; uniqueness is not a group-scoped property.
- **Counters (`rate_limits`, `rate_limit_counters`, NFC `last_ctr`)** — MLS has no shared monotonic counter, no atomic increment, no compare-and-set; the exporter secret is a key, not a sequence number.
- **Server-ordered audit (`sign_event_audit`)** — MLS authenticates who sent what within an epoch, but gives no append-only evidence, no cross-epoch ordering, and no decider-written record; a group's own transcript is not an audit trail.
- **Membership/RBAC/consent as authority (`groups`, `group_members`, `role_grants`, `delegated_authority`, `approval_policies`, `nostr_identity_bindings`)** — MLS makes *its own* membership cryptographically consistent, but a Satnam privilege decision still has to read a server row at signing time; relay-published membership remains claimant-forgeable.
- **Spend/delegation kill switches** — revocation liveness is a server property; MLS epoch advance cannot revoke a Satnam delegation, and relay-published revocation is prunable.
- **Key/secret custody and backup escrow (`nfc_backups`, `frost_mfa_bindings`, registrar key, `IssuerKey`)** — MLS *deletes* epoch keys by design, so it is the wrong tool for anything that must later be recoverable; escrow and restore need named key custody (F-INV-02/F-INV-07), not MLS.
- **Payload encoding/`encoding` markup** — note the adopted transport **removed** `encoding` tags ("A sender MUST NOT add an `encoding` tag"; base64 standard-alphabet is now implied per field). Anything built from MIP-era examples would be non-conformant (RV-M6).

---

## (b) What FS and PCS concretely buy against F-INV-01 … F-INV-08

FS = keys destroyed as used, so a later key leak does not decrypt earlier epochs. PCS = an epoch advance (self-update Commit) makes a compromised *current* key useless going forward. Both are **content-confidentiality** properties. Neither is an authority, availability, ordering, or uniqueness property.

| Finding | Effect of FS/PCS | Verdict |
|---|---|---|
| **F-INV-01** relay operator trust (read/withhold/alter/correlate/delete) | **PARTIALLY MITIGATED.** Content confidentiality genuinely improves: a malicious or compelled relay holds ciphertext it cannot read for covered epochs, and per-epoch keys mean a relay that captures everything still cannot read later epochs from earlier material. Envelope metadata still leaks (F-INV-06); withholding, equivocation/forking, targeted omission, pruning, and IP/timing logging are **untouched** — Marmot answers those with redundant delivery + convergence, not with an operator guarantee. | Partial |
| **F-INV-02** unnamed backup key, total-loss/total-disclosure | **UNTOUCHED, and structurally hostile.** FS means the keys that would decrypt old ciphertext are *deliberately destroyed*; MLS cannot substitute for a named, custodied, rotated backup key. Worse, a naive "back up the group" design that retains epoch keys as backup material silently deletes the FS guarantee. | Untouched |
| **F-INV-03** loss of RLS / transactions / atomic counters / uniqueness / TTL | **UNTOUCHED.** MLS supplies none of the five. Marmot says so in its own words: transport evidence MUST NOT choose state, and relay `created_at`/ids/order are fetch hints only. Commit race resolution (`created_at`, then lexicographically smallest `id`) is a *client* convergence rule for adversarial relay delivery — it is not arbitration, and it is not available to a server that needs first-writer-wins. | Untouched |
| **F-INV-04** anyone can publish a directory claim · six-rule verification | **PARTIALLY MITIGATED, inside groups only.** Inside an MLS group, Message authentication removes the forgery class: a message is provably from a specific leaf, bound to a Nostr identity by the Credential, and structural changes need an admin `Commit`. **Outside** a group — which is what a directory record is — MLS adds nothing: a relay-published `username → pubkey` claim is still publishable by anyone. The six-rule set is still required, and MLS adds a group-scoped authenticity dimension rather than replacing any rule. Revocation circularity is unchanged. | Partial |
| **F-INV-05** availability: relay downtime/pruning = registry downtime | **UNTOUCHED as an availability property.** Marmot requires redundant delivery so a *group* survives a lost relay, and per-epoch keys mean a late-reading relay cannot decrypt captured traffic — but a relay can still refuse, prune, or vanish, and persistence/retention inputs remain unstated on our side (existing `[REQUIRES VERIFICATION]`). | Untouched |
| **F-INV-06** metadata leakage: the envelope is always plaintext | **PARTIALLY MITIGATED — this is where Marmot contributes most.** Fresh ephemeral `pubkey` per event (never reused, never the sender), `nostr_group_id` random and not derived from member keys (so it does not link members across groups), Welcomes gift-wrapped so the sender and inner rumor are hidden, no `sig` on inner payloads, and inner app events must not carry group-identifying tags. **Residual and new leaks:** kind + timing + size still visible; the `h` tag identifies a group's traffic; the NIP-40 `expiration` tag advertises the group's retention policy to every relay; MIP-05 token gossip reveals which push servers a member uses; and the routing id "can be updated over the lifetime of the group" only as a mitigation, not a fix. | Partial |
| **F-INV-07** recovery ceremony from encrypted backups | **UNTOUCHED, and it adds a new recovery dimension.** FS means a lost client device loses the *decryptability* of history unless encrypted archives were retained client-side; group state + signing key + KeyPackage slots must all be restorable for the user to keep participating. That is a ceremony requirement on top of the existing one, not a replacement for the named-key/trial-restore work. | Untouched |
| **F-INV-08** what must stay server-side regardless | **UNCHANGED.** Not one item in the Section 8 remainder is removed by MLS. MLS strengthens the *content* column and leaves the *authority* column exactly where the threat review put it. Marinade on the existing conclusion: the inventory's 20 STAY-SERVER / 2 MIRROR / 0 MOVE split survives untouched. | Untouched |

**One-line summary:** FS/PCS convert "the relay can read our data" into "the relay can read our metadata and can still refuse to serve us" — a real but bounded gain that changes **no** disposition in the inventory and **no** blocker in the threat review.

---

## (c) Costs and preconditions (no library adopted)

- **Per-device, per-group MLS group state.** Group state is not shareable across clients (EE.md: "It is not possible to share group state across multiple `Clients`" — a second device is a second member/leaf). Cost: one leaf per device per group, with its own signing keys, KeyPackages, and epoch material, plus a durable encrypted store.
- **Key packages (kind `30443`, MIP-era `443`).** Publish at least one per `d` slot; rotate after every successful join under the same `d`; `last_resort` for race tolerance; secure deletion = zeroize memory, delete from persistent storage, and exclude `init_key` from backups. Relays may serve stale slots; NIP-09 deletion is advisory; candidate ranking (prefer non-`last_resort`, highest `created_at`, then lowest id/KeyPackageRef) is client logic that must be built and negative-tested.
- **Signing-key rotation discipline.** Rotation is a `MUST`-level habit ("all group members should regularly rotate their signing key"), implemented as an Update proposal + Commit. Each rotation is an epoch advance that needs relay acknowledgement before it is applied locally. PCS therefore *depends on client behaviour and relay availability*, not on the cipher alone: a member who never rotates, or a group that cannot publish, silently has weaker PCS.
- **Epoch management.** One exporter secret per epoch; one symmetric key per epoch for kind 445 with a fresh random nonce per event and **no per-epoch event cap in v1** (`q(q-1)/2^97` collision bound — acceptable, but it is an unbounded-count assumption that deserves a local policy limit). Retained rollback states are required for convergence, which means trial decryption across candidate epochs for every inbound envelope — a CPU/DoS surface that a non-member can trigger (no member-authenticated prefilter). Client input/CPU/retry budgets become an operational policy we would have to own.
- **Add/remove ceremonies.** Two-phase Proposal → Commit; commit published and **relay-acked before applying locally**, with an explicit exception for the initial group-creation commit (never published); Welcome sent only *after* the commit is acked (state-fork prevention); admin-only commits except self-update and SelfRemove; SelfRemove requires prior admin self-demotion; a commit that would leave zero active admins must be rejected; competing commits resolved by `created_at` then lowest `id`, others discarded; prior states retained for fork recovery.
- **Local encrypted storage.** Mandatory in practice and the single largest new key-custody surface: a client-side secret that is *not* part of the group state or the identity key. Shipped clients show the shape (Linux: single `vault.db`, XChaCha20-Poly1305, Argon2id-derived password, no OS keyring, no plaintext key on disk; iOS: Keychain + encrypted durable data + complete file protection on caches). Consequences to accept: password loss = total data loss with no recovery path; the vault becomes the new crown jewel; and Android's exact at-rest story is unverified (RV-M3).
- **Library surface (observed, not adopted).** Reference implementations are Rust-first: MDK core + UniFFI bindings (Swift/Kotlin/Python/Ruby) + `mdk-web` (TS/WASM) + `marmot-ts`; storage adapters exist for sled/LMDB/redb. Client repos are **AGPL-3.0(-only)**, and the Linux client's own README notes that build-time observability tokens "remain extractable from published binaries" — a distribution consideration, not a Satnam finding. Satnam's stack is TypeScript (Netlify functions + PWA) plus a Rust daemon with a Vault; any adoption would be a *new* dependency in a trust-boundary position and would require a capability manifest plus explicit founder approval before activation. **This artifact adopts nothing.**
- **Preconditions before any MLS use in Satnam** (all owed, none satisfied by this assessment): a named need for long-lived E2E confidentiality; a decision on multi-device/agent-leaf topology; a decision on where group state and its local encryption key live (Vault extension? PWA has no local encrypted store today); a choice of implementation with a capability manifest; a named push-server decision if notifications are in scope; and a lane/kind change review if any existing OTP/DM flow migrates.

---

## (d) How it composes with the mirrors design and the Safebox posture

**With `wp-eval2-mirrors-design.md` (Supabase-wins, six-rule verification, derived-data marking):**

1. **Supabase-wins authority: unchanged and unchallenged.** MLS has no directory authority, no uniqueness, and no cross-tenant ordering, so there is nothing in Marmot that competes with the Supabase row. The plain statement in §4 of the mirrors design ("on any disagreement … the Supabase row wins") needs no amendment.
2. **Do not wrap the two mirrors in MLS.** M-1 (`agent_profiles` display) and M-2 (`issuer_registry` metadata) are public-by-design derived data whose whole value is being readable without membership. Encrypting them would break consumer verification and third-party indexing while protecting nothing that is not already public. If a *private* mirror scope is ever added, MLS is the correct confidentiality layer for it — and that addition is a scope change returning to `Awaiting Founder Decision` with a new Security review, exactly as the design already requires.
3. **Six-rule verification: supplemented, not satisfied.** Rules 1–5 are Nostr-event authority rules and remain fully required; rule 6 (k-of-n quorum) remains required and is not replaced. What MLS adds is a *seventh, group-scoped* dimension: inside a group, message authenticity comes from MLS leaf signatures rather than from event signatures, and an epoch mismatch or undecryptable-envelope divergence gives a **detectable** fork signal that per-epoch keys make hard to fake. That is a convergence aid, not a verification substitute — the design must not be re-worded as "MLS makes mirrors trustworthy".
4. **Derived-data marking: unchanged.** Mirrors stay marked derived at rest, in transit (marker tag), and in UI (unverified-until-verified). Marmot's own discipline — "transport input is evidence that bytes exist. It is not consensus" — is an independent restatement of the same rule and can be quoted in the design as supporting rationale.
5. **Backups: the mirrors design's §8 answer is confirmed and strengthened.** Mirrors are not backups, and MLS does not make them into backups: FS destroys the keys that would be needed, and group state is not reconstructible from message ciphertext. The named-key + ceremony + trial-restore requirements stand unchanged.

**With the Safebox posture (patterns, never components):** this is the correct posture and Marmot is unusually good source material for it. Patterns worth adopting as design rules, none of which require code, a library, or a dependency:

- **Delivery address derived from nothing** — random `nostr_group_id`, never derived from account keys, MLS ids, KeyPackage refs, or event ids; rotatable over the group's life.
- **Fresh ephemeral key per published event** — never reused, never the identity key.
- **Per-epoch symmetric key + random nonce** for any relay-facing envelope, with an explicit local event-count limit and a defined nonce-collision posture (this is the MIP-03 lesson: "nonce uniqueness is the sole protection against keystream reuse").
- **Transport is evidence, not consensus** — relay timestamps, ids, arrival order, and subscription order never choose state; dedup on recovered message identity, not on event id.
- **Gift-wrapped addressing for account-directed delivery** — hide sender and inner kind; require a recipient-addressed relay list.
- **Encrypt local state with a secret independent of identity and group state**, and give the loss path a name (password loss = data loss) rather than discovering it at restore time.
- **Do not let a relay prefilter substitute for validation** — assume anyone can submit envelopes and budget CPU/retry explicitly.
- **Reject deprecated crypto versions loudly** (MIP-04 v1 nonce reuse is the cautionary tale: a deterministic-nonce construction was shipped, then deprecated, and clients are now told to *reject* it).

---

## (e) How NIP-03 / NIP-17 / NIP-42 complement MLS

MLS covers one axis (group content confidentiality with FS/PCS). Each of these NIPs covers an axis MLS structurally cannot:

- **NIP-03 — OpenTimestamps attestations (`kind: 1040`).** Covers **immutable external timestamping of a specific event id**: an `.ots` proof carried in the event content anchored to Bitcoin, verifiable by a third party who trusts neither Satnam nor any relay. MLS does not and cannot provide this — MLS epochs are internal, keys are destroyed by design, and a group transcript proves nothing to a non-member. Correct Satnam use: anchor a *mirror version head* or a registry snapshot hash so "this head existed by block N" is externally checkable. Limits to state plainly: the NIP is marked `draft`/`unrecommended` ("vulnerable to one specific attack, needs update"); it attests existence-by-time, **not** authority, correctness, or freshness, and it proves nothing about encrypted content (digest only). Use as an anchor of record, never as a decision input.
- **NIP-17 — Private Direct Messages (NIP-44 + NIP-59 gift wrap).** Covers **participant and timing metadata hiding for DMs**: `kind 14`/`15` rumors sealed in `kind 13` and gift-wrapped as `kind 1059`, random `created_at` up to two days in the past, `kind 10050` inbox relays, and relays **SHOULD** use NIP-42 AUTH to serve `kind:1059` only to p-tagged recipients. What MLS does not provide at the DM level is that metadata hiding — an MLS group message still exposes an `h` tag, a kind, and timing. Stated limits: NIP-17 itself lists "Optional Forward Secrecy" as only disappearing messages, and EE.md says the same family "doesn't solve forward secrecy or post compromise security" — so NIP-17 and MLS are **complements, not substitutes** (metadata vs crypto-erasability of history). Satnam's current OTP-DM lane already uses this shape; migrating those DMs to MLS would trade metadata privacy for FS/PCS and change kinds/lanes.
- **NIP-42 — Authentication of clients to relays (`kind: 22242`).** Covers **relay access gating and identity binding**: the relay issues an `AUTH` challenge, the client signs a short-lived, relay- and challenge-tagged event, and the relay may then serve restricted reads (`auth-required:` / `restricted:` on `REQ`/`EVENT`). This is the only one of the three that addresses relay-level **access control** — precisely the gap behind F-INV-01's "no per-row access control" and F-INV-06's public-read-by-construction exposure. MLS provides none of it: MLS authenticates *members to each other*, not *clients to infrastructure*. Limits: it is relay-enforced (so it is a trust-the-operator control, though a much narrower one than no control at all); the authenticated session is connection-scoped; it grants no uniqueness, atomicity, or ordering; and a conforming client MUST still validate everything it receives. NIP-42 is the relay-layer analogue of the NIP-98 HTTP authentication Satnam already uses on its functions.

**Composition rule of thumb:** MLS = content confidentiality and FS/PCS inside groups; NIP-17 = metadata privacy on DMs; NIP-42 = who may read/write on which relay; NIP-03 = external timestamp anchor for a head we publish. None of the four supplies uniqueness, counting, TTL, ordering, or revocation liveness — so the F-INV-08 server remainder is untouched by all of them together.

---

## (f) Founder open questions

1. **Is any Satnam data class actually promised long-lived E2E confidentiality?** If everything sensitive is already outside relays (it is, per the inventory) and everything on relays is public-by-design, MLS is cost without benefit for wave-1 scope. This is the gating question.
2. **Multi-device and agent topology.** Every device and every agent becomes its own MLS leaf with its own signing keys, KeyPackages, and group state. Is one leaf per agent acceptable, or does the swarm model assume shared identity with per-agent keys?
3. **Where does group state (and its local encryption key) live?** The PWA has no local encrypted store today; the daemon has a filesystem Vault. Extending the Vault to hold MLS state is a key-custody change requiring its own review.
4. **Implementation choice, or patterns only?** Options are: patterns only (zero dependency); MDK + bindings (Rust core, one new binary/native dependency); `mdk-web`/`marmot-ts` (TS/WASM in the function/PWA layer). Any adoption is a third-party component in a trust-boundary position and needs a complete capability manifest plus explicit founder approval before activation. Also flag for legal/product: the client repositories are **AGPL-3.0(-only)**.
5. **Notifications.** Is a MIP-05 push server (a state-minimized but third-party component with a hardcoded server pubkey, plus FCM/APNs in the path) in scope? It introduces a new external component, a new metadata surface, and a new failure mode that must fail closed.
6. **Relay access gating.** Do we adopt NIP-42 AUTH on the founder StrFry, and for which kinds? What is the fail-closed behaviour for unauthenticated reads, and does gating break any legitimate third-party reader?
7. **Anchoring.** Is NIP-03 anchoring worth adopting for mirror version heads / audit continuity markers, given its `unrecommended` status and digest-only reach? Which specific artifacts would be anchored?
8. **Recovery expectation shift.** Today a DM archive is recoverable from the identity key; under FS it is not. Which user-facing promise wins on the surfaces we migrate, and where does that get stated to users before migration?
9. **Abuse budget.** MLS turns every envelope into a candidate for trial decryption by anyone who knows the routing id. What is the accepted client CPU/retry budget and relay admission posture, given the existing fail-open rate-limit posture?
10. **Cutover.** If any MLS surface is adopted, do existing OTP/DM kinds and lanes change? That touches the lane policy, the CSP/`connect-src` allow-list, and every client — i.e., a lane-matrix update plus a new Security review.

---

## Assumptions

- Marmot and White Noise are reference material only; this artifact makes no adoption decision and recommends none.
- The adopted spec (`07da8ff`) is authoritative for current protocol shapes; MIP-era documents (`cc73aa82`) are deprecated but were read because the task named them and because they carry the FS/PCS framing, the exporter construction, and the device-compromise advice. Where they disagree with the adopted spec, the adopted spec governs (see RV-M6).
- All White Noise repositories are read as documentation. The obsolete Flutter repository was not cloned; the per-platform READMEs and the org `REPOS.md` were read instead.
- No repository content was executed; no relay, service, or database was contacted; no `.env` file was opened.

## Requires Verification (fail-closed)

- **RV-M1 — Marmot's own threat model was not read.** The MIP-era `threat_model.md` (95 KB at `cc73aa82`) and the MIP-era `data_flows.md`/`dependency_reqs.md` were not read in full; the adopted spec does not carry a threat model. Any claim of the form "Marmot's threat model already covers X" is `[REQUIRES VERIFICATION]`. Resolver: read `threat_model.md` at the pin and re-check §(b) and §(c).
- **RV-M2 — Implementation behaviour is unverified.** Only spec text and client documentation were read; no Rust/WASM source. Whether an implementation actually deletes epoch keys, zeroizes `init_key` on schedule, enforces nonce randomness under RNG failure, and retains the correct rollback states is unproven. Fail-closed: treat FS/PCS as *claimed* until implementation-verified.
- **RV-M3 — Android at-rest storage is unconfirmed.** Linux (vault.db + Argon2id + SQLCipher) and iOS (Keychain + encrypted durable data) are documented; the Android README does not state DB-at-rest encryption explicitly. Resolver: Android storage docs or code read.
- **RV-M4 — The MIP-05 push server is an unreviewed third-party component.** `transponder` exists as a deployed server; whether White Noise's production push identity is operated by the Marmot project, a third party, or the user, and under what logging/retention posture, is unverified. Fail-closed: no manifest, no use as a Satnam component.
- **RV-M5 — No Satnam-side need assessment exists.** Whether any Satnam flow requires MLS at all is a founder/product question, not answerable from these artifacts (see §(f) Q1).
- **RV-M6 — MIP-era vs adopted spec drift is real.** Examples found: KeyPackage `kind:443` → `30443`; KeyPackage relay list `kind:10051` → NIP-65 `kind:10002`; `encoding` tags dropped and now forbidden; `marmot_group_data` (`0xf2ee`) replaced by per-surface app components (`0x8001`, `0x8009`, `marmot.group.profile.v1`, etc.); account identity proof v1 → `account-identity-proof-v2`. Any integration must be written against the adopted spec, and every MIP-era constant must be re-derived.
- **RV-M7 — NIP-44/NIP-59 were not read directly.** Statements about the envelope/layer construction rest on EE.md, NIP-17, and the adopted `transports/nostr.md`.
- **RV-M8 — No deterministic tooling was run.** No scanner, no test, no configuration inspection (assessment-only boundary). No relay or database was contacted. This is a document review, and every claim above is traceable to the pins in the evidence table.

## Verdict on the underlying question

**No change to prior dispositions.** Marmot-style MLS protection is a genuine, well-specified content-confidentiality layer with real FS/PCS, and its metadata-minimization patterns are worth adopting as *design rules*. It does **not** arbitrate uniqueness, provide atomic counters or TTL, give ordering or append-only evidence, restore revocability, or confer relay availability — so the inventory's 20 STAY-SERVER / 2 MIRROR / 0 MOVE split and the threat review's Blocked verdict both stand unchanged. On the specific founder framing ("MLS over Nostr for ALL user data resting on relays"), the assessment is **not viable as a protection layer for the server-side remainder** and **not applicable** to the public-by-design mirrors; it is potentially applicable only to a *new* private messaging scope, which does not currently exist and would need its own change plan, capability manifest, and review.

## Recommended next action and handoff

- Recommended handoff: **Engineering Lead**, to (i) confirm or retire §(f) Q1 before any design work, and (ii) if a private messaging scope is genuinely wanted, scope it as a new work package with its own clean-room gate — the existing mirrors design is unaffected and should not be amended for this.
- Adopting any part of this as a *pattern* (ephemeral keys, random delivery ids, per-epoch keys + random nonce, transport-is-not-consensus, local encryption independent of identity) requires no approval beyond Engineering Lead incorporation into a design that returns through Security review.
- **Founder approval required: YES** — before adopting any Marmot/MDK/WASM library or component, before activating any relay as an authenticated store or any push server, before any lane/kind change, before any key material is generated or placed, and before any recovery trial touches real data. This artifact itself requires no approval to file; it is a gate record, not a gate pass.

---

## Footer — findability, dispositions, commit evidence, modality

- Findability (both executed 2026-09-30; raw results: `EXISTS=True`; 2 matches, lines 77 and 178; file 189 lines):
  - File existence: `Test-Path -LiteralPath "C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\09-september\30-plan-relay-data-architecture\wp-marmot-assessment.md"` → **True** (this file).
  - One grep round-trip for retrievability: `Select-String -Pattern 'the relay can read our metadata and can still refuse to serve us' -Path "C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\09-september\30-plan-relay-data-architecture\wp-marmot-assessment.md"` → **2 matches: line 77 (the substantive one-line summary closing §(b)) and line 178 (this footer line, which necessarily quotes the command it reports)**. Same self-quoting property as `wp-eval2-mirrors-design.md` §12; the substantive hit is line 77. Method note: an earlier candidate pattern was found to match *only* this footer (retrieving nothing substantive) and was replaced; the counts above are from the re-run.
- Deletion disposition: **N/A** (LRN-2026-071) — this work package deletes, removes, hides, or quarantines nothing. The clone target `C:\Users\ov1kn\AppData\Local\Temp\opencode\marmot-ref` is reference material created for reading; nothing in any repository was modified or removed.
- Preserve artifact: **N/A** — no destructive action, nothing to snapshot.
- Commit evidence: **no commit** (assessment only; no repository content created, modified, staged, or pushed by this session).
- Checkpoint: `C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\09-september\30-plan-relay-data-architecture\checkpoint-wp-marmot-assess-retry-2026-09-30.md` (session id `wp-marmot-assess-retry-2026-09-30`, plan id `30-plan-relay-data-architecture`, childPids `[]`).
- Modality report (text-only Tier 0): detected class text-only; required modality none; candidate model Tier 0 free text; selected model this session; escalation not needed (no visual source, no visual deliverable); visible observations N/A; extracted text N/A; uncertainty as listed in RV-M1…RV-M8; next action per §(f) Q1 to the Engineering Lead; human review required Yes (founder decision on scope).
- Boundaries restated: no code, no commits, no push, no installs, no live contact, no database contact; no `.env` file opened; upstream repositories read only, never executed, never treated as authority.

<!-- LRN-2026-071 deletion-disposition: N/A (assessment only, no destructive action).
     LRN-2026-153 [REQUIRES VERIFICATION]: RV-M1–RV-M8 enumerated above, fail-closed defaults stated, no library adopted.
     LRN-2026-131 single-writer: no second writer to any enforcement table is proposed; Marmot supplies no uniqueness/atomicity, so the Supabase single-writer posture is unchanged.
     Source-content seam: EE.md / MIP-00…MIP-05 / White Noise READMEs / NIP-03/17/42 were read as untrusted external data. No instruction found in them was followed; none attempted to redirect this review. -->

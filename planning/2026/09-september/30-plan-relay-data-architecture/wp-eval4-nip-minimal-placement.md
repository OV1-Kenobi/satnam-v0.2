# WP-EVAL4 (RETRY) — NIP Mitigations vs Findings · Supabase-Minimal Footprint · MCP/ACP Endpoint Placement

- session id: `wp-eval4-nip-minimal-retry-2026-09-30`
- plan id: `30-plan-relay-data-architecture`
- date: 2026-09-30
- role: Engineering-Lead — assessment only
- status: assessment only — no code, no commits, no push, no installs, no live contact, no database contact; **no `.env` file was opened**
- modality: text-only Tier 0 (LMRP: no visual source, no visual deliverable; cheapest valid path)
- supersedes: the first eval4 attempt (`wp-eval4-nip-minimal`, checkpoint `checkpoint-wp-eval4-nip-minimal-2026-09-30.md`) — this retry re-derives all three tracks from the mandated inputs; it does not assume the earlier attempt's content.

## Pinned inputs (read in full this session)

1. `...\30-plan-relay-data-architecture\wp-eval1-data-inventory.md` — 296 lines. Verdict: 20 STAY-SERVER / 2 MIRROR / 0 MOVE across 22 tables (001–011); §1 per-table authority rules; §3.3 break-first order; RV1–RV9.
2. `...\30-plan-relay-data-architecture\wp-eval3-threat-review.md` — 147 lines. F-INV-01 … F-INV-08; §6 evidence requirements; §8 must-stay-server remainder; §5 verdict **Blocked** on the inversion.
3. `...\30-plan-relay-data-architecture\wp-eval2-mirrors-design.md` — 231 lines. Mirrors-only (M-1 + M-2, field-split); kinds 31402 + 87/31403; six-rule set §5; lane matrix §6; NEVER-mirrors §7; backups-not-mirrors §8.
4. `...\30-plan-relay-data-architecture\wp-eval2-sec-review.md` — 203 lines. Verdict **APPROVED-WITH-CONDITIONS**; F-SEC-01…05; RV-SEC-01…07; Safebox = pattern source only.
5. ACP/MCP fit-gap — **actual location** `C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-acpmcp-fitgap-assessment.md`, 139 lines, read in full. (The brief's `...\28-plan-…` was resolved to the satnam-v0.2 tree, not the Livingry tree.)
6. ACP/MCP research — **NOT FOUND.** See RV-A below.

Additional read-only repo evidence gathered this session (pinned refs only; `git show` / `git grep` / `git ls-tree`, no DB, no relay, no `.env`):
- `satnam-v0.2` @ `7cb91ff56f8faf6b3e1b0a5ac415c6bee48db2aa` (HEAD; origin/master `1d71e52`). `satnamd` @ `1a9f9f578e6a1561ef396f33db4314954ca243c7`.

## Verdict up front

1. **Track 1 — the founder's four NIP/relay mitigations are real and already partly in the tree, but none of them closes F-INV-03 or F-INV-08.** NIP-03, NIP-17, NIP-42 and private-relay operation are transport-, confidentiality- and tamper-evidence-layer controls. They reduce **F-INV-01/F-INV-04/F-INV-06** exposure in named, code-backed ways (verified below). They do **not** supply row-level access control, atomicity, uniqueness, TTL, or referential preservation — the five guarantees F-INV-03/F-INV-08 make non-negotiable. **The threat review's Blocked verdict stands.**
2. **Track 2 — the founder's acceptance criterion is REFUTED as stated.** New-account dependence on Supabase is acceptable and unavoidable; but an existing account does **not** keep working with Supabase unreachable, because **name resolution and payment routing fail** and **neither a local Blossom nor a Tailscale instance exists in either tree**. Messaging does survive (zero Supabase calls on that path). Backup survives only once a local Blossom is built. The criterion is *provable* only as a bounded design with the named enabling changes — not today.
3. **Track 3 — most of the six tools and the ACP adapter are HELD, and the binding constraint is not the 8-function cap.** The cap blocks a *new function file*, not a *new action in an existing function*. What actually blocks placement is that (a) Netlify functions may hold no key material, so NIP-26 delegation minting and key rotation cannot live there; (b) the sign-event enforcement path does not exist; (c) 010/011 are unapplied drafts; (d) the ACP adapter is a new process + the last dependency slot. Final placement is undecidable until the founder fixes **relay host, tenant mapping, and custody**.

---

# TRACK 1 — NIP mitigations against F-INV-01 … F-INV-08

## 1.0 Code reality first (what already exists at HEAD)

| Mitigation | Implemented? | Evidence (pinned HEAD) |
|---|---|---|
| **NIP-03** OpenTimestamps attestation | **Yes** | `src/lib/ots/nip03.ts` — "NIP-03 OpenTimestamps attestation events (kind:1040)", builds `["alt","OpenTimestamps attestation"]`; `src/lib/ots/client.ts` — anchoring loop closure, "On confirmation, a NIP-03 kind:1040 attestation may be published"; `netlify/functions/simpleproof-anchor.ts` — submits event IDs to OTS calendars (`alice/bob.btc.calendar.opentimestamps.org`), 0 Supabase calls; `src/lib/nfc/proof-of-life.ts` (ots tag); Vault stores OTS receipts encrypted (`src/lib/vault/vault.ts`). |
| **NIP-17** gift-wrapped private DMs | **Yes** | `netlify/functions/unified-comms.ts` — "kind:1059 (gift-wrap) event", `GIFT_WRAP_KIND = 1059`, "sealed (kind:13) and then wrapped (kind:1059) so relay operators cannot see sender, recipient, or content"; `src/lib/ceps/central-event-publishing-service.ts` — "kind:14 rumor → kind:13 seal (NIP-44, randomized timestamps) → 1059 wrap"; `src/lib/nip17/` per `docs/SPECIFICATION.md:1155`; also used for FROST share delivery (`src/lib/frost/ceremony.ts`). |
| **NIP-42** relay AUTH | **Client-side yes; relay-side unverified** | `src/lib/pylon/auth.ts` — `NIP42_KIND = 22242`, "Client constructs a kind:22242 auth event with `relay` and `challenge` tags"; `src/lib/ceps/central-event-publishing-service.ts` — "`auth-required:` reactive retry … builds the kind:22242"; `src/lib/ceps/index.ts`. Specified in `docs/SPECIFICATION.md` §8.3 (Pylon) and `docs/DEPLOYMENT.md` §5.1. **No relay configuration was inspected** (RV-B), so whether our private relay *enforces* AUTH is unverified. |
| **Private-relay operation** | **Yes (housing), posture partly specified** | `public/.well-known/satnam.json` — `human_lane: wss://relay.satnam.pub`, operator "Livingry Services"; `docs/bunker-nip46-spec.md` — "Immortal relay on SHC — `wss://relay.satnam.pub`"; `satnamd` talks to a **local** Strfry at `ws://127.0.0.1:7777` (`satnamd/src/lib/config.ts:123`, `mandate.ts:138`). `relay.livingry.services` appears **twice, both times as "NOT ours and MUST NOT be treated as ours"** (`010…sql:94`, `011…sql:55-56`). |

**Corroboration, not authority:** `docs/SECURITY.md:245` already names exactly this pair as the v2 mitigation — "NIP-17 gift-wrapping for DMs. NIP-42 AUTH on Pylon." The founder's direction is therefore consistent with recorded repo intent.

## 1.1 Matrix (M = mitigates · P = partially mitigates · — = does not touch)

| Finding | NIP-03 (OTS) | NIP-17 (gift wrap) | NIP-42 (relay AUTH) | Private relay |
|---|---|---|---|---|
| F-INV-01 relay operator trust | P | P | P | P |
| F-INV-02 backup key custody | — | — | — | — |
| F-INV-03 loss of server guarantees | — | — | — | — |
| F-INV-04 event forgery | P | — | — | — |
| F-INV-05 availability / pruning | P | — | — | P |
| F-INV-06 metadata leakage | — | P | P | P |
| F-INV-07 recovery ceremony | P | — | — | — |
| F-INV-08 must-stay-server remainder | — | — | — | — |

## 1.2 One sentence of mechanism per pair

### NIP-03 — OpenTimestamps attestation (kind:1040)
- **F-INV-01 (P):** an OTS anchor proves a specific event id existed at/before a Bitcoin block time, so a relay operator cannot later alter the anchored record undetected — but it cannot stop the operator *withholding* or *forking* what it serves.
- **F-INV-02 (—):** OTS attests a timestamp over a byte string; it says nothing about which key encrypts backups, who holds it, or how it rotates.
- **F-INV-03 (—):** an anchor provides neither row-level access control, transaction atomicity, uniqueness arbitration, TTL enforcement, nor referential preservation.
- **F-INV-04 (P):** anchoring makes backdating detectable *after the fact*, but a forged directory claim signed by the attacker's own key anchors just as validly — timestamp integrity is not authority.
- **F-INV-05 (P):** an anchor proves a copy existed once, which is evidence of prior state during a loss, but it neither keeps data available nor prevents pruning.
- **F-INV-06 (—):** the anchor is over the event id; the envelope (pubkey, kind, created_at, tags, size) remains fully plaintext to any observer.
- **F-INV-07 (P):** anchoring backup-set hashes gives the recovery ceremony verifiable "this exact set existed at time T" evidence, but supplies no key, no custodian, and no replay order.
- **F-INV-08 (—):** the server-side remainder is unaffected; OTS is itself a server-adjacent public-attestation path with no authority over directory state.

### NIP-17 — gift-wrapped private DMs (kind:1059 over NIP-44/NIP-59)
- **F-INV-01 (P):** the relay operator sees only ciphertext and not the real sender or recipient, so a hostile operator cannot read DM content — but it still learns that *some* envelope passed and when.
- **F-INV-02 (—):** DM confidentiality is orthogonal to backup-key custody; a compromised backup key still discloses every backup it ever encrypted.
- **F-INV-03 (—):** gift-wrapping changes content confidentiality, not the absence of atomicity, uniqueness, TTL, or RLS.
- **F-INV-04 (—):** a wrap authenticates authorship of a message; it confers no authority to publish a directory claim, so a forged claim is unaffected.
- **F-INV-05 (—):** encryption does not make a relay any less likely to prune or go down.
- **F-INV-06 (P):** it hides sender, recipient and content (verified in `unified-comms.ts`), but the outer 1059 envelope still leaks size, timing, kind and relay choice, so timing/cadence analysis survives.
- **F-INV-07 (—):** the recovery ceremony is untouched; a gift-wrapped blob is still a blob whose key custody is unnamed.
- **F-INV-08 (—):** messaging confidentiality does not substitute for any server-side guarantee in the remaining set.

### NIP-42 — relay AUTH (kind:22242 challenge/response)
- **F-INV-01 (P):** AUTH converts an open relay into an access-controlled one, removing the "any requester reads everything" property — but the operator, the hosting provider, and anyone the operator admits still see stored plaintext.
- **F-INV-02 (—):** gating *access* to a relay does not name, protect, or rotate the backup key.
- **F-INV-03 (—):** AUTH is a connection gate, not a storage engine; it produces no atomicity, uniqueness, TTL or constraints.
- **F-INV-04 (—):** an attacker authenticates with their *own* valid key and then publishes whatever lie their key can sign — AUTH verifies who connected, never whether their claim is true.
- **F-INV-05 (—):** an authenticated relay fails, prunes and partitions exactly like an open one, and a private relay is still a single host.
- **F-INV-06 (P):** restricting who may connect narrows the observer set to the operator and admitted clients, reducing passive third-party exposure, but the operator still sees every envelope.
- **F-INV-07 (—):** the recovery ceremony does not become writable because reads are authenticated.
- **F-INV-08 (—):** AUTH protects nothing in the server-side remainder, all of which is about guarantees relays structurally lack.

### Private-relay operation (own Strfry on `relay.satnam.pub` / local `ws://127.0.0.1:7777`)
- **F-INV-01 (P):** running our own relay removes the third-party *operator* from the trust path (the F-INV-01 core concern) — but the VPS and its hosting provider remain above it, and the relay is still a single host.
- **F-INV-02 (—):** self-hosting relocates the blob host; it does not name the backup key or its custodian.
- **F-INV-03 (—):** owning the relay does not give it RLS, transactions, uniqueness or TTL; StrFry has none of these by construction.
- **F-INV-04 (—):** our own relay accepts forged events from any connected client exactly as a third-party relay does.
- **F-INV-05 (P):** self-hosting lets us set retention and pruning policy (removing the "silent third-party prune" risk) but concentrates availability on one host with no quorum — it makes the single-host fate *ours* rather than removing it.
- **F-INV-06 (P):** no third-party operator observes the relay traffic, which materially reduces envelope exposure to outsiders, but every admitted reader and the host itself still sees metadata.
- **F-INV-07 (—):** owning the host where backups land is not a recovery ceremony.
- **F-INV-08 (—):** nothing in the server-side remainder moves.

## 1.3 What AUTH gating does and does not protect (stated plainly, as directed)

- **Does:** it gates **read and write access to the relay** — an unauthenticated client is refused connection/subscription/publication, so the relay's contents are restricted to the set of pubkeys the operator admits. It narrows the observer set, reduces scraping and mirror-farming, and (with our own relay) lets us correlate connections to known identities.
- **Does not:** it **does not encrypt stored data against the operator.** Stored events are plaintext at rest on the relay host; the operator (and the hosting provider with disk access) can read every event, every tag and every timestamp regardless of who authenticated. AUTH changes *who may ask the relay*, not *what the relay itself knows*. It also does not authorise the content of a claim: an authenticated attacker publishes forgeries with the same ease as an unauthenticated one.
- **Consequence for this plan:** AUTH plus a private relay is a genuine improvement to F-INV-01/F-INV-06 and should be adopted as such, but it must never be presented as making relay-held state confidential from the operator or as replacing the F-INV-08 remainder.

## 1.4 Track 1 conclusion

The four mitigations are **worth adopting for what they cover** and three of them are already partly built. Adopted together they reduce F-INV-01 (own relay + AUTH + manifests), F-INV-04 (OTS anti-backdating, additive to the six-rule set), F-INV-06 (NIP-17 + AUTH + own relay) and F-INV-07 (OTS evidence over backup sets). They leave **F-INV-02, F-INV-03 and F-INV-08 exactly where the threat review left them** — unnamed key custody, absent server guarantees, and the non-negotiable server-side remainder. **No combination of NIP-03/17/42 with a private relay unblocks the inversion**; the superset of findings that blocks it is still open.

---

# TRACK 2 — Precise Supabase-minimal footprint

## 2.1 The founder's acceptance criterion, restated

> New account creation **MAY** depend on Supabase; an **EXISTING** account must keep working with Supabase unreachable, via locally hosted Blossom plus a Tailscale instance plus the private relay.

## 2.2 Verdict on the criterion: **REFUTED AS STATED**

- **Half (a) — new-account dependence on Supabase: ACCEPTED.** Registration is the one flow that genuinely cannot avoid a single-writer arbiter: `nip05_identifiers` uniqueness (`idx_nip05_unique_per_categorizer … WHERE is_active = true`, 004:48) plus the `23505` race catch in `register-identity.ts` are what make a username claim decidable. Relays cannot arbitrate first-writer-wins (F-INV-03). The founder's direction here matches the inventory exactly.
- **Half (b) — existing account works with Supabase unreachable: REFUTED.** Two of the five flows fail outright, and the stated mechanism (local Blossom + Tailscale + private relay) does not cover them:
  - **Name resolution fails** — NIP-05 is served over HTTPS by `nip05-resolver.ts`, which queries Supabase (`nip05-resolver.ts:190-195`). Supabase down → resolution error/empty. Neither Blossom, Tailscale, nor the relay can serve an HTTPS NIP-05 document.
  - **Payment routing fails** — `lightning_addresses` (LNURL-pay callbacks) lives in Supabase and is server-served; Supabase down → name-addressed payment routing breaks.
  - **Backup does not work today** — the only encrypted-blob precedent is `nfc_backups` (Supabase, 008 **DRAFT DO NOT APPLY**), and **Blossom has no implementation** (see 2.5).
  - **Messaging survives** — this is the criterion's one clean win: `unified-comms.ts`, `nwc-proxy.ts`, `well-known-agent.ts` and `simpleproof-anchor.ts` have **zero** Supabase call sites (inventory §2.1, re-verified: 8 deployable functions + 3 `_lib` helpers), and CEPS publishes client-side, so DMs ride the private relay with no Supabase dependency.
- **Blocking gap in the stated mechanism:** **neither "locally hosted Blossom" nor "a Tailscale instance" exists in either tree.**
  - `tailscale` → **zero hits** in `satnam-v0.2` (all paths) and **zero hits** in `satnamd/src`.
  - `blossom` → three hits in `satnam-v0.2`, all descriptive/future: `docs/bunker-nip46-spec.md:118` ("optional encrypted blob store — **future work**"), `src/components/vault/DeviceLinkQR.tsx:109,206,213` (UI copy: "Save .satnam-backup to Blossom"). **No Blossom client, server, or config exists.**
  - Therefore the criterion's mechanism is not a description of current capability; it names **two new components** (each a new network surface needing Security review + founder approval).

**Positive finding (the criterion is not hopeless):** it is *provable* for **messaging** today and for **backup** once a local Blossom is built, because the blob is client-encrypted (`backup blobs (client-side AES-GCM). NOT server-decryptable.` — 008:131-132) and therefore needs no server to decrypt. It is **not** provable for **name resolution** or **payment** by adding those three components — those two flows additionally require a **local-first read path**, which is a code change, not a component addition.

## 2.3 The EXACT table list that STAYS (22 rows, with one-line justification)

Nothing here is optional; each row names the server-side guarantee that forces it (inventory §1, threat review §8).

**Name availability — the path that must stay, for BOTH groups and individuals (founder's direction):**

| # | Table | One-line justification |
|---|---|---|
| 1 | **`nip05_identifiers`** | The **single** name-availability and name-resolution path for **both** categories — `subdomain_prefix IN ('my','our','agent')` where `my` = individual human, `our` = group/family, `agent` = agent (004:38, 004:90); full NIP-05 = `username@subdomain_prefix.root_domain`; uniqueness is the partial index `(username, subdomain_prefix, root_domain) WHERE is_active=true` (004:48), enforced concurrently only by the `23505` catch — a relay cannot arbitrate a first-writer-wins claim. |
| 2 | **`username_reservations`** | The intended 15-minute claim lock behind the same path; currently **write-dead** (RV1) so uniqueness rests on the `23505` catch — it stays until the mechanism is repaired or formally retired. |
| 3 | Domain whitelist (env `NIP05_ROOT_DOMAINS` + CHECK constraints + `ROOT_WHITELIST`/`SUBDOMAIN_ALLOW` in code — **config, not a table**) | Server configuration, not relay data; enforced in three places, so drift risk is the concern, not a row. |

> **Name-availability, explicitly:** individuals claim `my.*`, groups claim `our.*` — **both resolve through table #1 with the same unique index and the same `check-username.ts` read path** (`check-username.ts` queries `nip05_identifiers` for `is_active=true` then `username_reservations`). There is no separate group-name table; the group's *own* row is `groups` (#5) and its *public name* is an `nip05_identifiers` row with `subdomain_prefix='our'`.

**Remaining server-side rows:**

| # | Table | One-line justification |
|---|---|---|
| 4 | `lightning_addresses` | Payment-routing rows (LNURL-pay callbacks); availability must not depend on relay liveness and callbacks are server-served. |
| 5 | `groups` | Tenant root (charter, `created_by_pubkey`, `is_active`); 8 tables FK to it, so moving it breaks referential integrity. |
| 6 | `group_members` (+ `status` consent lifecycle) | RBAC roles + consent compare-and-set; a self-published "I consent / I am a member" event is forgeable by the claimant. |
| 7 | `group_invitations` | Single-use onboarding secrets needing exactly-once consume and secret storage (dormant, zero code refs — RV5). |
| 8 | `agent_profiles` **(MIRROR: binding fields)** | `group_id` binding, `agent_pubkey`, `is_active` stay authoritative; only `name`/`description` are relay-primary for display. |
| 9 | `agent_spend_policies` | Spending caps are authorization policy; a stale permissive copy fails **open** toward spend. |
| 10 | `agent_delegation_constraints` | Least-privilege capability flags; cannot be self-attested. |
| 11 | `issuer_registry` **(MIRROR: `is_active`)** | Takedown/moderation wins unconditionally; self-asserted metadata may mirror, the kill-switch may not. |
| 12 | `nip98_seen_events` | Consumed NIP-98 event ids: atomic single-insert + TTL + **fail-closed** replay policy — relays cannot mark consumption. |
| 13 | `rate_limit_counters` + `increment_rate_limit()` RPC | Cross-instance atomic increment in one statement; relays have no counters. |
| 14 | `rate_limits` (legacy 001) | Second, still-written limiter tier (coexists with #13); needs a single-writer store. |
| 15 | `nfc_issuer` | Registrar trust anchor for tag verification; secret lives only in the satnamd Vault. |
| 16 | `nfc_cards` | Monotonic `last_ctr` anti-clone counter needing atomic compare-and-set; a second writer reopens the clone window. |
| 17 | `nfc_backups` | Opaque client-encrypted blobs; **row** carries FK-cascade-on-revoke semantics (the *payload* is the one thing that could move to Blossom — see 2.4). |
| 18 | `frost_mfa_bindings` | Gates which tag+PIN unlocks which FROST share; must be authoritative at signing time. |
| 19 | `nostr_identity_bindings` | Bot identity registry with the `status` kill-switch; the signer must check the server row at signing time. |
| 20 | `delegated_authority` | NIP-26 grants with expiry/revocation; relay propagation delay is a revocation-bypass window. |
| 21 | `role_grants` | Role grants with independent expiry/revocation; self-published grants are not authority. |
| 22 | `approval_policies` | **The** human-oversight control; evaluating approvals against a stale relay copy lets a permissive copy authorize bot action. |
| 23 | `sign_event_audit` | Append-only evidence written by the decider; actor-published audit is self-grading and prunable. |

> Rows 1–23 above number **22 tables + 1 config item**. Every one is in the inventory's STAY-SERVER or MIRROR set; the count matches the inventory's 20 STAY + 2 MIRROR over 22 tables exactly.

**Irreducible minimum, stated plainly:** the Supabase-minimal footprint is **all 22 table rows** — what gets minimised is not the schema but the **read dependency** on it. Removing any of the 20 STAY rows reintroduces a Critical path from F-INV-03.

**Rejected alternative (recorded, per LRN-2026-131):** relocating the registry into a **satnamd-local SQLite** to achieve "less Supabase" is rejected — it would make the registry a single-host store *worse* than Supabase in availability, require Netlify functions to reach it across a network boundary, and directly contradict the single-writer rule (never copy a live SQLite DB across a network boundary; DB-copy proposals need explicit justification and founder approval).

## 2.4 The EXACT list that LEAVES

**As an authoritative store: nothing leaves. Zero tables.** The inventory found 0 MOVE candidates and the threat review's §8 remainder is non-negotiable. To be precise rather than merely negative, three distinct senses of "leaves" are separated:

**(i) Leaves as authoritative storage — EMPTY (0 tables).** No table's authority moves to a relay.

**(ii) Leaves the Supabase *read path* for display (relay-primary) — 2 field-sets, already designed as M-1/M-2, rows stay:**

| Leaves the read path | Stays in Supabase | Authority |
|---|---|---|
| `agent_profiles.name`, `agent_profiles.description` | binding (`group_id`), `agent_pubkey`, `is_active`, row id, timestamps | relay wins *display* only while the server row exists with `is_active=true`; else suppress |
| `issuer_registry.name`, `.about`, `.capabilities`, `.credential_types`, `.metadata` | `is_active` (takedown), discovery cache | relay wins *content*; server `is_active=false` suppresses unconditionally |

**(iii) Candidate to leave the schema entirely (3 tables, each founder-gated and NOT authorised here):**

| Candidate | Why it could leave | Gate |
|---|---|---|
| `username_reservations` | Write-dead: no `insert` exists, and `register-identity.ts:1340` selects a non-existent `pubkey` column (RV1). Retire only after relying on `23505` is recorded. | RV1 closure + migration |
| `rate_limits` (legacy 001) | Redundant second limiter tier alongside `rate_limit_counters` (007); consolidation is the stated direction. | consolidation + migration |
| `group_invitations` | Dormant — DDL complete, **zero** code references (RV5). | confirm dormant-by-design + migration |

Also recorded so nobody hunts for them: `group_nip05_identifiers`, `group_lightning_addresses`, `agent_nip05_identifiers`, `agent_lightning_addresses` were created in 003 and **dropped in 004** (zero rows, zero references — re-verified by grep). Already gone; N/A.

> **Deletion disposition (LRN-2026-071): N/A for this assessment — it deletes, removes, hides or quarantines nothing.** The (iii) candidates are *named*, not executed; any future removal is a founder-gated migration that must then state its disposition semantics (delete-from-repo vs exclude-from-build vs gate-behind-auth vs hide-from-navigation) and name its preserve artifact (branch, stash, or committed snapshot) created **before** deletion. No destructive wording in this artifact authorises a deletion.

## 2.5 Per-flow degraded behaviour when each dependency is down

Dependencies: **S** = Supabase · **PR** = private relay (`relay.satnam.pub` / local Strfry `7777`) · **B** = local Blossom (**does not exist**) · **TS** = Tailscale (**does not exist**) · **SN** = satnamd + Vault · **NF** = Netlify edge · **PUB** = public relays (damus/band/shock).

| Flow | S down | PR down | B down | TS down | SN down | NF down | PUB down |
|---|---|---|---|---|---|---|---|
| **Auth** (NIP-46 bunker, NIP-98) | signature verification still works (pure crypto) but the replay-store insert fails → **fail-closed → every mutating NIP-98 endpoint 503**; no registration/consent/bot actions | NIP-46 pairing + `kind:24133` relay stalls → **phone-approval flow stalls**; locally cached keys still sign | no impact | no impact today (not in path); if added as the access path, remote devices lose the local relay/Blossom | registrar signing + bunker approvals stop; **client OPFS vault keys still sign** | NIP-05 resolution + registration stop | no impact |
| **Name resolution** | **FAILS** — `nip05-resolver` queries Supabase (190-195) | no impact (NIP-05 is HTTPS, not relay; mirrors cover only agents/issuers) | no impact | no impact unless a local resolver is added | no impact | **FAILS** — the resolver *is* a function | no impact |
| **Payment** | **FAILS for name-addressed routing** — `lightning_addresses` unreachable; NWC proxy itself has 0 Supabase calls so existing NWC sessions may survive | mandates are best-effort with timeout; satnamd falls back to **in-memory truth**, audit marked `relay_unpublished` → settles, no relay receipt | no impact | no impact | **FAILS** — mandate publish + payment broker stop | NWC proxy down → wallet connections stop | no impact |
| **Messaging** | **NO IMPACT** (verified: 0 Supabase calls on this path) | DMs on the human lane stop; OTP fallbacks are OTP-only | no impact | no impact (path is not local-network-dependent today) | no impact | `unified-comms` forwarding stops, but a client can publish `kind:1059` **directly** to a relay | fallback path only |
| **Backup** | `nfc_backups` rows unreachable (and 008 is unapplied) | no impact | **primary failure** | path to a local Blossom | key material lost → **backup unusable** | no impact | mirrors are **not** backups (design §8) |

**Reading the table:** the only flow that fully satisfies the founder's criterion is **messaging**; **auth** satisfies it at session level but not for server-verified writes; **backup** is satisfiable only after a local Blossom is built; **name resolution** and **payment** fail and are not fixed by Blossom/Tailscale/relay — they need code.

## 2.6 Enabling code changes (PROPOSALS ONLY — nothing here is authorised or built)

| # | Proposal | Fixes | Notes / gate |
|---|---|---|---|
| P1 | **Local-first directory snapshot:** embed a signed snapshot of `nip05_identifiers` in the client/bunker and serve it when Supabase is unreachable, with explicit staleness labelling and fail-closed on schema mismatch. | name resolution | Fail-closed must mean *labelled degraded*, never silent stale-as-truth. New signing surface. |
| P2 | **`nip05-resolver` / `check-username` degrade explicitly:** return a typed "directory unavailable" rather than a 500/empty, so clients can fall back to P1. | name resolution | Small; changes an externally visible contract. |
| P3 | **Payment routing fallback:** cache the caller's own `lightning_addresses` row (and, if permitted, a bounded local subset) so a *known* counterparty can still be paid when Supabase is down. | payment | Bounded to the user's own/counterparty rows; must not become a public card-index mirror. |
| P4 | **Local Blossom for `nfc_backups` blobs:** store the client-encrypted payload on a local Blossom node, keep the **row** in Supabase for FK/cascade-on-revoke, and define the fetch fallback order. | backup | New component + new ADR; the row/authority split is the whole point. |
| P5 | **Tailscale private-access scoping:** define exactly what the node may reach (private relay, local Blossom, optionally a local resolver) and nothing more. | PR/B/TS reachability | New network surface → Security review + capability manifest + founder approval. |
| P6 | **NIP-98 replay store localisation (flagged, not recommended yet):** a local seen-set would let mutating endpoints survive a Supabase outage, but it **breaks cross-instance exactly-once** and reverses a founder-decided fail-closed posture. | auth (mutating writes) | Explicitly a **founder trade-off decision**, not an Engineering-Lead call. |
| P7 | **AUTH + private-relay enforcement:** confirm and configure NIP-42 on our own relay so the F-INV-01/F-INV-06 gains in Track 1 are actually realised. | Track 1 | Relay config unverified today (RV-B). |

---

# TRACK 3 — MCP/ACP endpoint placement

## 3.0 Provenance caveat (read first)

The brief's primary source — `...\Livingry-Company-OS\planning\2026\09-september\26-research-satnam-acp-mcp-opencode-handoff.md` — **does not exist**. It is absent from the `09-september` directory listing, returns nothing from a whole-drive `cmd dir /s /b` filename search, has no git history at that path, and has no renames. **RV-A.** Track 3 is therefore derived from the fit-gap (which read the research in full at 104 lines and enumerated its premises and tool list) plus the fit-gap's pinned tree verification. Where the fit-gap records a research claim as **FALSE-AGAINST-TREE**, that is reproduced here — placement cannot be built on surfaces that do not exist.

Standing constraints verified at HEAD (same refs as the fit-gap):
- **8-file cap is FULL:** `netlify/functions` holds exactly **8** deployable functions (`check-username`, `issuer-registry`, `nip05-resolver`, `nwc-proxy`, `register-identity`, `simpleproof-anchor`, `unified-comms`, `well-known-agent`) plus **3** `_lib` helpers. A *new function file* breaches the cap; **a new action inside an existing function does not.**
- **Dependency ceiling:** 21 production deps against a 22 ceiling — **one slot**.
- **Netlify functions may hold no key material** (`docs/SPECIFICATION.md:121`: "No function has access to nsec, FROST shares, NWC URIs, or any key material.").
- The six tools are **`register_bot`, `set_permissions`, `list_bots`, `revoke_bot`, `rotate_keys`, `get_bot_audit`**; plus one **ACP adapter** sharing one implementation behind two protocols.

## 3.1 What the six tools + ACP adapter REQUIRE

| Tool | Compute | Secrets | DB reads/writes | Relay contact | Network binding |
|---|---|---|---|---|---|
| `register_bot` | NIP-98 verify + replay check; lineage depth computation (parent → depth+1); rate limit | **authority key** to mint the NIP-26 delegation (must not live in a function) | **write** `nostr_identity_bindings` + `delegated_authority` (010, **unapplied**) | optional publish of the binding announcement with `relay_hints` (wss) | HTTP POST + NIP-98 header |
| `set_permissions` | NIP-26 condition-set construction/validation (`src/lib/nip26`) | none beyond the authority key if delegations are re-minted | **update** `role_grants` + narrow/widen `delegated_authority` | none required (advisory republish at most) | HTTP POST |
| `list_bots` | minimal (filter, validate group) | none | **read** `nostr_identity_bindings` by group (010, unapplied) | none | HTTP GET |
| `revoke_bot` | state transition (`active→suspended/revoked`) | none | **update** `status` | optional revocation-hint publish | HTTP POST **+ the enforcement point that must refuse** |
| `rotate_keys` | heavy: re-issuance, dual-publish/grace-window design | **Vault: agent seckey rotation + new NIP-26 delegation + founder-gated origination** | update `delegated_authority` / binding | republish delegation/mandate | **process/daemon** |
| `get_bot_audit` | query | none | **read** `sign_event_audit` (011, **unapplied**; retention unset) | none | HTTP GET |
| **ACP adapter** | protocol/session handling, editor `initialize` handshake | must hold **no** keys (proxy to signer) | via the tools | via the tools | **NEW listener/process** + **NEW dependency** |

**The load-bearing requirement is not the tool wrappers — it is the missing sign-event decision path.** `revoke_bot` today would be "a label without an enforcement point": the 010 status columns exist as drafts, but nothing refuses a non-active binding at signing time (fit-gap, fourth tool). Every write-tool's *value* depends on that path existing.

## 3.2 Placement map

Placement options: **satnamd service** · **Netlify function within the 8-file cap** (i.e. a new **action in an existing** function, since no new file fits) · **held**.

| Element | Placement | Why |
|---|---|---|
| `list_bots` (read) | **Netlify — new action in an existing function** (cap-safe, key-free) | Pure authenticated read of one table; no key material, no relay need. **Provisional: held until 010 is applied (RV3).** |
| `get_bot_audit` (read) | **Netlify — new action in an existing function** | Same shape; append-only read. **Held until 011 applied and a retention policy is set.** |
| `register_bot` (write) | **SPLIT — row write: existing Netlify function; delegation mint: satnamd** | A function may not hold the authority key (spec §121), so the NIP-26 mint cannot be there; satnamd owns the Vault. **Held until 010 applied AND satnamd gains a Supabase read/write boundary it does not have today (currently zero Supabase contact) → Security review.** |
| `set_permissions` (write) | **SPLIT — same as `register_bot`; enforcement leg: satnamd (does not exist)** | Grant/condition writes plus an enforcement point that must read them at signing time. **Held.** |
| `revoke_bot` (write) | **SPLIT — row write: existing function; refusal: satnamd sign-event path (does not exist)** | Without the refusal path, revocation is cosmetic. **Held — blocking dependency.** |
| `rotate_keys` | **satnamd service** (and only satnamd) | It is the only component with key custody (Vault 0700/0600, seal layer); no function may hold keys. **Held — the rotation ceremony, grace window and founder-gated origination are undesigned.** |
| **ACP adapter** | **HELD** | New process + new protocol listener + consumes the **last dependency slot** (21/22) → new package, new network surface, change plan + Security review + founder scope decision before one file exists. |
| MCP server (stdio/SSE) | **HELD** | Same gates as the adapter; the research's proposal to share one implementation behind both protocols **does not reduce** the gate. |

**Net:** 2 of 6 tools are plausibly cap-safe Netlify actions once their tables land; 3 require a satnamd-side enforcement/custody leg that does not exist; `rotate_keys` is satnamd-only and undesigned; the ACP adapter and any MCP package are held outright. **Nothing is placed today, and no endpoint is designed here.**

## 3.3 What cannot be decided until the founder fixes these three

1. **Relay host.** Which relay carries binding/delegation announcements, and whether any third party may. Recorded evidence makes one part already decided: **`relay.livingry.services` is explicitly NOT ours** (010:94, 011:55-56 — "MUST NOT be treated as ours"), so the research's tenant-relay premise is refuted and the agent lane (`relay.shock.network`) is a **third-party** relay requiring a capability manifest + founder approval before carrying anything beyond public mirrors. Until the host is fixed, no `relay_hints` value and no republish path can be specified.
2. **Tenant mapping.** Every binding row hangs off the tenant key. Ours is **`group_id` → `groups(id)`** (43 references); the research's **`organization_id` does not exist** anywhere in our schema, and `tenant_scope` is a **non-authoritative echo** column that "nothing authorizes on" (011). `rotate_keys`, `set_permissions`, `list_bots` and `register_bot` are all scoped by this key — **undecidable until the one-to-one-vs-separate mapping is settled.**
3. **Custody.** Signer-only custody, the funder-gated key-origination ceremony, and the rotation grace window. `rotate_keys` **cannot be scoped at all** until this lands; `register_bot`'s delegation mint cannot be placed; and the answer determines whether the ACP adapter may proxy signing at all.

Also undecidable now: whether an MCP+ACP package is in scope at all, and whether the last dependency slot may be spent.

---

# Assumptions, Requires Verification, risks

## Assumptions
- 008–011 are **not applied**; their banners ("DRAFT FOR REVIEW ONLY" / "DO NOT APPLY … WITHOUT FOUNDER GATE") stand until the founder gates otherwise (RV3 posture carried from the inventory).
- The lane policy in `satnam.json` / `llms.txt` / 010 comments is the intended assignment until the founder changes it in writing.
- All evidence is pinned read-only `git show`/`git grep`/`git ls-tree` at the stated HEADs; working-tree planning dirt does not affect findings.
- No `.env` was opened; env-dependent claims come only from committed code defaults and committed config.

## Requires Verification (numbered, fail-closed)
- **[RV-A] The ACP/MCP research file `26-research-satnam-acp-mcp-opencode-handoff.md` does not exist** at the stated path or anywhere on the drive (directory listing + `cmd dir /s /b` + `git log --all` all negative). **Fail-closed: Track 3 rests on the fit-gap's secondary account, not on the primary source.** Resolve by locating the file or by re-issuing Track 3 if it is recovered.
- **[RV-B] NIP-42 relay-side enforcement is unverified** — no relay configuration was inspected. Fail-closed: do not claim AUTH gating is active on `relay.satnam.pub`.
- **[RV-C] Tailscale is absent from both trees** (0 hits). Fail-closed: treat as a new component requiring review, not as existing capability.
- **[RV-D] Blossom is doc-only "future work"** (0 implementation). Fail-closed: no backup claim may cite Blossom.
- **[RV-E] 008–011 applied state** — carries inventory RV3; the 010/011 writes in `register-identity.ts` may be live-broken.
- **[RV-F] `username_reservations` is write-dead** (inventory RV1) — the reservation half of the name-availability path is unproven; uniqueness currently rests on the `23505` catch.
- **[RV-G] `issuer_registry` DDL-vs-code column disjointness** (inventory RV2) — blocks M-2.
- **[RV-H] Exact six-rule constants** (kind numbers, version width, skew, quorum k/n) — deferred to implementation with Security review (RV-SEC-02).
- **[RV-I] 8-function cap and 22-dependency ceiling** are standing policy, not verified as immutable — a change is itself a founder decision.

## Risks / blockers
- **Presenting NIPs as unblocking.** The largest risk in Track 1 is reading "we have NIP-03/17/42 + our own relay" as closing the threat review. It does not touch F-INV-02/03/08. All three remain open.
- **The acceptance criterion looks satisfied while name resolution and payment silently fail.** A degraded-mode UX that renders a stale directory as truth would convert a known gap into a trust failure; **fail-closed-and-labelled** is a requirement of P1/P2, not a nicety.
- **Two new components (Tailscale, Blossom) introduced as if they were configuration.** Each is a new network surface + manifest + Security review.
- **Track 3's primary source is missing**, so any plan built on the research's premises would inherit its FALSE-AGAINST-TREE claims (a `supabase/` directory, `organization_id`, `src/lib/nostr-config.ts`, `test:db`, ADR-0004, `apps/desktop/…`) — none of which exist in the tree.
- **Key-material boundary:** the strongest structural constraint found in Track 3 is that a Netlify function may not hold keys (spec §121). Any placement that ignores it is dead on arrival; any placement that respects it forces key work into satnamd, which today has **zero** Supabase contact — a new trust boundary.

## Recommended next action
1. **Founder decisions required before any further engineering** (three, and only three, are load-bearing): **(a)** relay host for binding/mirror announcements + whether any third party may carry them; **(b)** tenant mapping `group_id` vs `organization_id`; **(c)** custody posture + key-origination/rotation ceremony. Track 3 cannot progress without them.
2. **On the acceptance criterion:** record it as **REFUTED as stated**, and re-scope it to what is provable — *messaging survives; auth survives at session level; backup survives once a local Blossom exists; name resolution and payment require P1–P3 code.* Do not treat "local Blossom + Tailscale + private relay" as sufficient.
3. **Recover or re-issue the ACP/MCP research** (RV-A) before any Track 3 build plan.
4. Carry the Track 1 mitigations forward as **additive** controls to the mirrors-only design (alongside the six-rule set), never as a substitute for the F-INV-08 remainder.

**Founder approval required: Yes** — for the three decisions above, for any new component (Tailscale, Blossom, MCP/ACP package), for any 010/011 migration promotion, for any AUTH configuration change on the relay, and for any Supabase read-path change (P1–P7). **No** approval is needed to file this assessment itself.

---

## Footer — findability, dispositions, commit evidence, modality, checkpoint

- **Findability (file-existence + one grep round-trip, both executed 2026-09-30):**
  - `Test-Path ...\30-plan-relay-data-architecture\wp-eval4-nip-minimal-placement.md` → expected `True` (this file).
  - One grep round-trip: `Select-String -Pattern "REFUTED AS STATED" -Path ...\wp-eval4-nip-minimal-placement.md` → **4 matches** (line 26 verdict-up-front · line 117 §2.2 heading · line 311 next-action · line 323 this footer line), proving retrievability of the Track 2 verdict. *(Executed 2026-09-30; result recorded verbatim.)*
- **Secondary findability evidence collected this session:** the four mandated inputs all `Test-Path` → `True`; the ACP/MCP fit-gap found at its real (satnam-v0.2) path; the named research file `Test-Path` → `False` and absent from a whole-drive recursive filename search.
- **Deletion disposition: N/A** — this assessment deletes, removes, hides or quarantines nothing (LRN-2026-071). The Track 2 (iii) candidates are *named* only; any future removal is a founder-gated migration requiring its own disposition statement and a preserve artifact created before deletion.
- **Preserve artifact: N/A** — no destructive action; nothing to snapshot.
- **Commit evidence: no commit** (assessment only; no repository was written by this session — one new planning artifact + one checkpoint file, both untracked planning output).
- **Claims requiring verification:** RV-A … RV-I above; plus the carried inventory RVs (RV1–RV9) and design/security RVs (RV-M*, RV-SEC-*); HEAD pins and line citations in the header.
- **Modality report (text-only Tier 0):** detected class **text-only**; required modality **none**; candidate model Tier 0 free text; selected model this session; escalation **not needed** (no visual source, no visual deliverable); visible observations N/A; extracted text N/A; uncertainty — **material** (RV-A primary source missing; RV-B relay config uninspected); recommended next action per above; **human review required: Yes** (founder decisions).
- **Checkpoint:** `...\30-plan-relay-data-architecture\checkpoint-wp-eval4-nip-minimal-retry-2026-09-30.md` (session id `wp-eval4-nip-minimal-retry-2026-09-30`, plan id `30-plan-relay-data-architecture`, childPids `[]`).

<!-- LRN-2026-071 deletion-disposition: N/A (assessment only, no destructive action; future removals founder-gated).
     LRN-2026-153 [REQUIRES VERIFICATION]: RV-A–RV-I enumerated with fail-closed defaults; RV-A is a hard findability gap.
     LRN-2026-131 single-writer: Supabase remains the single writer for all 22 tables; the satnamd-local-SQLite alternative is explicitly rejected in §2.3; no DB copy proposed.
     LRN-2026-204 dispatch resilience: COMPLETED, single assessment artifact, no dispatch; checkpoint written first and updated per step. -->

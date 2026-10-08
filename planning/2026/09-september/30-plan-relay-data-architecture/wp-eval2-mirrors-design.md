# WP-EVAL2 — Directory-Mirrors-Only Design (30-plan-relay-data-architecture)

- session id: `wp-eval2-design-2026-09-30`
- plan id: `30-plan-relay-data-architecture`
- date: 2026-09-30
- role: Engineering-Lead — design only
- status: design only — no code, no commits, no push, no installs, no live contact, no database contact; no `.env` file was opened
- modality: text-only Tier 0 (LMRP: no visual source, no visual deliverable; cheapest valid path)
- pinned inputs (read in full):
  - `planning/2026/09-september/30-plan-relay-data-architecture/wp-eval1-data-inventory.md` (296 lines; verdict 20 STAY-SERVER / 2 MIRROR / 0 MOVE across 22 tables; §1 per-table authority rules; §3.3 break-first order; RV1–RV9)
  - `planning/2026/09-september/30-plan-relay-data-architecture/wp-eval3-threat-review.md` (147 lines; F-INV-01 through F-INV-08; §6 evidence requirements; §8 must-stay-server remainder; §5 Blocked verdict + unblock path)
  - relay lane policy: `public/.well-known/satnam.json` (82 lines; human lane `wss://relay.satnam.pub`, agent lane `wss://relay.shock.network`, public fallbacks OTP-only `wss://relay.damus.io`, `wss://relay.nostr.band`) + `public/llms.txt` (65 lines; same lanes) + `database/migrations/010_bot_identity_and_delegation.sql` lane comment (line 447) + `netlify.toml` connect-src allow-list (line 31)
- verdict up front: **mirrors-only is the only viable inversion fragment.** Both wave-1 assessments converge: the inventory returns relay-as-source-of-truth **NOT VIABLE** (20 STAY-SERVER / 0 MOVE), and the threat review returns it **BLOCKED** (8 findings, F-INV-02/03/04/05/07/08 blocking). This design therefore demotes nothing, moves no authority, and claims no uniqueness or atomicity from relays. Supabase stays the authoritative registry and the enforcement point; relays carry signed public **derived-data copies** of exactly two display scopes, verifiable only through the six-rule set.

---

## 1. Why mirrors-only (convergence of the two assessments)

1. **Inventory (NOT VIABLE):** of 22 tables in 001–011, 20 must remain server-side (uniqueness, atomic counters, TTL, consent compare-and-set, revocation kill-switches, audit append-only). Only 2 are coherent as mirrors with named split authority (`agent_profiles` display, `issuer_registry` metadata). Zero tables can move outright. Every state change breaks first under read-only Supabase (§3.3: registrations → mutating-endpoint 503 → consent freeze → limiter blindness → issuer POST stop); reads survive. A relay-primary would therefore absorb exactly the broken half with no replacement mechanism.
2. **Threat review (BLOCKED):** F-INV-03 (loss of RLS/transactions/atomicity/uniqueness/TTL) is Critical for any auth- or money-adjacent scope; F-INV-04 (forgery) blocks trust in any relay-sourced record without the six-rule set implemented and negatively tested; F-INV-01 blocks third-party relays holding anything beyond public directory; F-INV-02 (unnamed backup key) and F-INV-07 (unwritten recovery ceremony) block any backup-on-relay claim; F-INV-05 blocks any availability claim with persistence unstated and Supabase demoted; F-INV-08 restates the non-negotiable server remainder. The stated unblock path is exactly this variant: Supabase authoritative + signed public mirrors + (at most) encrypted blobs under a named key + six-rule verification + quorum + ceremony + manifests.
3. **Design consequence:** this artifact specifies the mirrors leg only. It does not specify, approve, or unblock the backup-blob leg (narrowly answered in §8), any enforcement-table second writer, or any Supabase demotion.

---

## 2. Which records mirror (directory/display only)

### 2.1 IN — exactly two scopes, field-split

**M-1 — `agent_profiles` display fields only.**
- Mirrors: `name`, `description` (human-readable display; relay-authoritative for *rendering* only).
- Never mirrors from this table: `group_id` binding, `agent_pubkey`, `is_active`, row `id`, `created_by_pubkey`, timestamps as authority. Guardrail FKs (`agent_spend_policies`, `agent_delegation_constraints` keyed on profile id) stay server-side regardless.
- Authority rule (from inventory §1.9, hardened here): **Supabase wins for binding, pubkey, and `is_active`; relay wins for `name`/`description` presentation, and only while the Supabase row exists with `is_active=true`.** A mirror whose binding row is missing, soft-suspended, or group-mismatched is suppressed, not displayed with a warning.
- Why this one qualifies: display text is self-describing, non-privilege-bearing, and safe to fork — the worst fork is a stale bio, not a spend or access decision. No other 002 table shares this property.

**M-2 — `issuer_registry` self-asserted metadata only.**
- Mirrors: `name`, `about`, `capabilities`, `credential_types`, `metadata` (issuer self-asserted content; relay-authoritative for *content* only).
- Never mirrors from this table: `is_active` moderation flag, discovery-cache standing, row identity. Server `is_active=false` suppresses regardless of relay content.
- Authority rule (from inventory §1.12): **relay wins for self-asserted metadata fields; Supabase wins for `is_active` takedown and serves the discovery cache.** Conflict = takedown wins.
- Why this one qualifies: issuer metadata is asserted by the issuer's own key, so a signed relay announcement is an equivalent primary for content. Moderation (takedown) is not self-assertable and stays server-side.

### 2.2 PLUS / MINUS review (explicit, with reasoning)

- **Plus considered, rejected:** `nip05_identifiers` (+`lightning_addresses`, domain whitelist) — rejected. NIP-05 is DNS/HTTPS resolution, not relay query; the relay cannot serve it, and payment-routing availability must not depend on relay liveness (inventory §1.1–1.3). A relay copy would be a third, non-canonical directory with no uniqueness arbitration (F-INV-03) and no payment-path authority. Stays STAY-SERVER.
- **Plus considered, rejected:** `groups` charter text as relay-authoritative — rejected without an ADR. Moving the tenant root breaks referential integrity for 8 dependent tables and makes every authz check depend on relay availability (inventory §1.6). A future charter-text mirror (relay-authoritative text, Supabase-authoritative existence/`is_active`) requires an ADR + Security review + founder decision; not part of this design.
- **Minus considered, rejected:** removing either M-1 or M-2 — rejected. Both are the inventory's only coherent mirrors; dropping one would leave founder-visible display/discovery value unserved for no security gain (both are public-by-design content with server-side kill-switches intact). Both stay, field-split as above.
- **Net:** mirrors = M-1 + M-2, field-split, nothing else. Any future addition is a scope change returning to `Awaiting Founder Decision` with a new Security review.

---

## 3. Event shapes (kinds, tags, pubkey pinning, delegation references)

These shapes are **design prescriptions for a future implementation work package**, not live protocol. No event is published by this design.

### 3.1 Kind allow-list (closed; everything else rejected)

- **M-1 agent display:** parameterized replaceable event, proposed kind **`31402`** (`agent-display`; 30000-range so one replaceable record per `d` value; exact number confirmed at implementation; client allow-list greppable). Payload `content`: JSON `{name, description}` bounded length, sanitized charset matching registration rules. Rejected alternatives: kind 0 (collides with human user profiles and invites impersonation-by-profile-clone); kind 30078 (already the satnamd mandate kind — reuse would confuse mandate verification with display rendering).
- **M-2 issuer metadata:** proposed kind **`87`** (NIP-87-style mint/issuer announcement) where the issuer key self-asserts; if NIP-87 kind collision risk is confirmed at implementation, fall back to parameterized replaceable **`31403`** (`issuer-metadata`). Payload `content`: JSON `{name, about, capabilities, credential_types, metadata}`. The `base_url` / payment-callback routing itself is never trusted from the mirror; discovery cache (Supabase GET) is the routing input.
- **Kind rule:** consumers accept only these two kinds for mirror purposes and reject everything else, including novel kinds an attacker invents (F-INV-04 rule 1).

### 3.2 Tags (minimal; F-INV-06 envelope discipline)

Required tags on each mirror event:
- `d` — stable mirror key: M-1 = `agent:<agent_pubkey-hex>` (never the row uuid; uuids stay server-side); M-2 = `issuer:<issuer-pubkey-hex>`.
- `v` — strictly increasing version (uint64; see §5 rule 4). First published version established at mirror-bootstrap; increments on every content change.
- `binding_ref` (M-1 only) — opaque reference to the Supabase binding (hash of `group_id` + `agent_pubkey`, not the raw group uuid or member list). Lets the consumer check existence without leaking tenant structure on public relays.
- `t` — `satnam-mirror-v1` marker tag so indexers and future kinds do not misclassify.
- Optional `relay` hints: **excluded from public mirror events.** Relay hints name infrastructure (F-INV-06); consumers already know the lane relays from configuration.

Expressly forbidden on public mirror events: approver lists, grant scope, `allowed_kinds` beyond the mirror kinds themselves, delegation tokens in full, group member lists, role names attached to subjects, audit content, any secret or key material, any NIP-46 pairing secret.

### 3.3 Pubkey pinning (F-INV-04 rule 2)

- **M-1 author must be a pinned directory-authority key** (registrar key and/or Bot-Mother authority key, pinned in client configuration). Events from any other pubkey — including the agent's own key — are treated as unverified claims and never rendered as truth. Rationale: display text is registrar-attested (it was created through the authenticated `agent_deploy` path), not self-attested; the agent asserting its own name is a claim, not a directory fact.
- **M-2 author must be the issuer key itself** (self-asserted content) **plus** a registrar endorsement event (pinned authority countersigning the issuer pubkey + version head) before the discovery cache reflects it. Rationale: preserves the self-assertion property while keeping takedown and cache admission server-gated.
- Rotation only by founder-signed rotation event (old pinned key signs successor statement, or founder out-of-band pin update with version bump). Unpinned-authority records are never admitted (negative test, §5).

### 3.4 Delegation references (F-INV-04 rule 3)

- Where a delegatee signs a mirror event, the event must carry a `delegation` tag referencing (not embedding) the NIP-26 token: `{delegator, delegatee, created_before, expires_at}` fingerprint. The consumer validates fully: delegator is a pinned authority, delegatee equals the event pubkey, event kind is within `allowed_kinds`, `created_at` is within `created_before`/`expires_at` bounds, relay scope (if present) matches, signature verifies. Expiry or revocation rejects.
- Revocation is server-enforceable: the Supabase `delegated_authority.status` / `role_grants.status` / `approval_policies` rows are the decision input at signing time; the relay copy of revocation is a hint, never the decision (F-INV-04 circularity note). Mirror events signed under a revoked or expired delegation are rejected even if the event itself verifies.

---

## 4. Authority rule for every conflict (Supabase wins)

**Plain statement — Supabase wins on disagreement: on any disagreement between a mirrored relay record and the Supabase row, the Supabase row wins. Every mirrored record is marked derived-data at rest (consumer cache), in transit (event marker tag), and in UI (unverified-until-verified labeling). No relay record is ever authoritative for existence, membership, capability, spend, delegation, approval, audit, uniqueness, or liveness.**

Per-scope application:
- M-1: relay text displayed only when (a) six-rule verification passes (§5), (b) Supabase `agent_profiles` row exists with matching `agent_pubkey` + `group binding` and `is_active=true`. Any failure → suppress (fail-closed render: show nothing, not the stale copy).
- M-2: relay metadata displayed only when (a) six-rule verification passes, (b) Supabase `issuer_registry` row exists with `is_active=true`. Takedown (`is_active=false`) suppresses unconditionally, including already-cached copies (cache purge on next sync).
- All other tables: server row wins, always (inventory §3.1). There is no conflict-resolution policy beyond this because there is no second writer: the mirror publisher is a one-way projector from Supabase + pinned authority signatures, never an independent editor.

---

## 5. Six-rule verification set (consumer MUST apply before trusting any mirrored record)

Restated from F-INV-04 as implementable checks. All six are required together; any five without the sixth leaves a forgery path. Each rule names its rejection test:

1. **Kind allow-listing.** Accept only kinds `31402` (M-1) and `87`/`31403` (M-2) for mirror purposes. Reject everything else. *Negative test:* forged kind (e.g. kind 1 text note claiming `username → pubkey`) is rejected, not rendered.
2. **Pubkey pinning.** M-1: author in pinned directory-authority set. M-2: author is the issuer key plus a pinned-authority endorsement head. *Negative test:* same content signed by an unpinned key is labeled unverified-claim and never rendered as truth.
3. **Delegation checks.** Where a delegatee signs, full NIP-26 validation (delegator pinned, delegatee == event pubkey, kind in `allowed_kinds`, time bounds, scope, signature). *Negative test:* expired delegation and revoked delegation each rejected even though the event signature verifies.
4. **Counter / monotonicity.** Every record carries strictly increasing `v`; a record with `v ≤ cached_v` is rejected; gaps trigger re-sync from the authoritative Supabase read, never silent acceptance. *Negative test:* rewound counter (replay of an older bio or older issuer metadata) rejected.
5. **Timestamp bounds.** Future-dated events beyond skew tolerance (proposed: +300s, confirmed at implementation) rejected; backdated events violating monotonicity rejected (`created_at` is client-set and untrusted). *Negative test:* future-timestamped directory claim rejected.
6. **Relay quorum.** A record counts as verified only when the identical event (same `id`) is observed on k-of-n designated relays **including the founder StrFry** (proposed k=2, n≥2; confirmed at implementation with persistence inputs). Single-relay records are unverified and must be labeled as such in any UI. *Negative test:* single-relay record renders only with an explicit unverified label, never as directory truth; quorum loss fails closed (refuse to render rather than rendering a fork).

Implementation gate: the six negative tests are built with the client read path and must pass (Implementation builds, Test & QA proves, Security re-verifies) before any mirror is consumed in product. Clients that skip verification (third-party clients, search indexers) will display forgeries — accepted residual, stated to users where directory data is shown.

---

## 6. Relay placement (own StrFry first; third parties only for explicitly public mirrors)

Lane truth (from `satnam.json` + `llms.txt` + 010 comment):
- human lane: `wss://relay.satnam.pub`
- agent lane: `wss://relay.shock.network`
- public fallbacks, OTP-style direct messages only: `wss://relay.damus.io`, `wss://relay.nostr.band`
- local/test: `ws://127.0.0.1:7777` + Lunanode control relay (satnamd Strfry context; not a mirror target)

Placement rules:
1. **Own StrFry as additional copy first.** The founder's StrFry is the first (and initially only) mirror host. No third-party relay receives mirrors until its capability manifest exists (operator, jurisdiction, logging posture, retention/pruning, failure behavior) plus explicit founder approval for a mirror role (F-INV-01 §6 requirement).
2. **Third-party relays only for explicitly public mirrors.** `relay.shock.network` (agent lane) may carry M-1/M-2 only after manifest + approval; it never carries auth-adjacent, approval, audit, delegation, counter, or backup content. `relay.damus.io` / `relay.nostr.band` remain **OTP-only fallbacks** under current lane policy — they receive **no mirrors** under this design unless the founder explicitly expands the lane policy in writing (which would itself require a lane-matrix update + Security review).
3. **Kind-to-lane matrix (enforced in design, implemented in client allow-list):**
   | Relay | May carry | Must never carry |
   |---|---|---|
   | founder StrFry (+ human lane `relay.satnam.pub`) | M-1 (31402), M-2 (87/31403) | counters, reservations, seen-events, delegations, grants, policies, audit, keys, secrets, backup blobs (until §8 ceremony exists) |
   | `relay.shock.network` (agent lane, post-manifest+approval) | M-1, M-2 only | same never-set |
   | `relay.damus.io`, `relay.nostr.band` | OTP DMs only (status quo) | mirrors, backups, anything else |
   | Supabase (authoritative) | everything (§7) | — (relays never feed it; projection is one-way Supabase → relay) |
4. **Quorum + fail-closed:** reads require k-of-n including the founder StrFry (§5 rule 6); writes are quorum publishes with best-effort timeout (relay outage never blocks the authoritative write — mirrors lag, truth does not). Quorum loss → fail-closed render. Persistence inputs for the StrFry (disk, retention, pruning, backup schedule, restore time) are numbered design inputs owed before any production mirror (F-INV-05 §6 requirement); until published, mirrors are paddock-only.

---

## 7. What NEVER mirrors (Section 8 remainder, restated)

The following stay in Supabase (or its named successor server store) with service-role enforcement, and **never appear on any relay in any form** (content, envelope tag, or encrypted blob) under this design. Each names the server-side guarantee that forces it:

- `nip98_seen_events` — atomic single-insert + TTL + fail-closed replay behavior; relays cannot mark consumption (replay path).
- `rate_limit_counters` + `increment_rate_limit()` RPC, and legacy `rate_limits` — atomic shared increment; relays have no counters (abuse-brake path).
- `username_reservations` + `nip05_identifiers` uniqueness/whitelist constraints — UNIQUE + CHECK + short-TTL arbitration; relays cannot arbitrate claims (squatting/impersonation/payment-swap path).
- `lightning_addresses` routing rows — payment-routing availability must not depend on relay liveness; callback URLs are server-served.
- Domain whitelist (env + CHECK + code allow-lists) — server configuration, not relay data.
- `groups`, `group_members` (+ consent lifecycle), `group_invitations` — tenant root, RBAC/consent compare-and-set, single-use secrets; relay-published membership is forgeable by the claimant.
- `agent_spend_policies`, `agent_delegation_constraints` — spending caps and capability flags; stale permissive copies fail open toward spend.
- `nfc_issuer`, `nfc_cards` (monotonic `last_ctr`), `nfc_backups` (escrow blobs + FK cascade), `frost_mfa_bindings` — anti-clone counters need single-writer compare-and-set; blobs need FK delete semantics; bindings gate signing authority.
- `nostr_identity_bindings` (`status` kill-switch), `delegated_authority` (expiry/revocation), `role_grants`, `approval_policies` — the signer must check the server row at signing time; relay propagation delay is a revocation-bypass window; approver lists on relays disclose authority structure.
- `sign_event_audit` — append-only evidence written by the decider; actor-published audit is self-grading and prunable.
- Keys and secrets (all): registrar seckey, `IssuerKey`, sealed Vault material, NSECs, PIN-derived keys, backup keys — never on relays, never in mirror events, never in tags. (Vault 0700/0600 + seal layer is the custody story; relays are public read by construction.)

One-line test: anything needing atomicity, uniqueness, TTL enforcement, row-level access control, or referential preservation cannot live primarily on relays, because relays structurally provide none of the five (F-INV-08).

---

## 8. Backup question answered narrowly

**Question:** do the mirrors double as backup material, or do backups stay a separate ceremony-track concern?

**Answer: backups stay a separate ceremony-track concern. Mirrors are not backups.**

- Mirrors are derived, prunable, forkable, eventually consistent copies of two public display scopes. They carry no counters, no bindings, no delegations, no audit, and no key material, so a registry cannot be rebuilt from them. Treating them as restore sources reintroduces F-INV-02/05/07 through the back door.
- Registry backups (if pursued) are a different artifact class: encrypted blobs under a **named** key (algorithm, versioning, custody Vault path, invocation roles, offline key backup, rotation — F-INV-02 §6 requirement), published only to relays named in the ceremony, restored only through the written recovery ceremony (detect → locate → verify signatures → decrypt → replay in dependency order → verify rebuild → re-enable, with signed ceremony record + witness — F-INV-07 §6 requirement), proven by a paddock trial restore before any demotion is even discussed.
- Until the key section, ceremony, persistence inputs, and trial restore exist and are founder-approved, **no backup blob is published to any relay** under this design. The Supabase authoritative copy plus existing operational snapshots remain the only recovery path. The mirror projector writes no backup kinds and claims no restore capability.

---

## 9. What this design does NOT do (non-goals)

- No demotion of Supabase (authoritative registry and enforcement point before, during, and after mirrors).
- No relay-primary, no relay-authoritative existence/membership/capability/spend/delegation/approval/audit/uniqueness/liveness claim.
- No uniqueness or atomicity claim from relays (first-writer-wins races, shared increments, TTLs, and exactly-once semantics stay server-side).
- No new writer to any enforcement table; no dual-write; projection is one-way (Supabase → relay) and best-effort (relay outage never blocks authoritative writes).
- No relay-consumed truth without the six-rule set; single-relay records are unverified by definition.
- No third-party relay activation, no lane-policy expansion, no backup key generation/placement, no recovery trial on real data — each requires its own founder approval (§11).
- No PWA signing-path, indexer, or backfill build — those belong to a future implementation plan gated on this design + Security review + founder scope decision.

---

## 10. RV1–RV4 discrepancy dispositions (fix-before-mirror where they touch mirrored tables)

From inventory §4 (fail-closed defaults stand):

- **RV1 — `username_reservations` write-dead + wrong-column select (`pubkey` vs `reserved_by_pubkey`).** Disposition: **fix-or-formally-defer before mirror-scale.** M-1/M-2 do not read this table, but every M-1 binding is born through the registration race this table was meant to arbitrate. Until the 409-reserved branch is proven reachable on a scratch DB (or formally deferred with reliance on the `23505` catch recorded), mirror bootstrap inherits an unproven birth-uniqueness story. Blocks production mirrors; does not block design.
- **RV2 — `issuer_registry` DDL-vs-code column disjointness.** Disposition: **fix-before-mirror (BLOCKS M-2).** The shipped function cannot run against the pinned DDL unchanged; publishing M-2 mirrors from either side alone would mirror a schema that does not exist operationally. Required: reconciling migration (founder-gated) + `issuer-registry` GET+POST proven against a 001–011-built scratch DB. M-1 may proceed independently once its own RVs clear.
- **RV3 — code-ahead-of-schema (010 writes for bindings/delegations/grants/policies vs DO-NOT-APPLY banners).** Disposition: **confirm-before-M-1-bootstrap.** M-1's `binding_ref` references the binding decision; if the 010 tables are not operationally applied, the reference is dangling. Required: founder confirms applied-out-of-band (006/007 precedent) or bot actions are treated as non-operational until confirmed — either way the M-1 projector must resolve `binding_ref` against the live operational schema, not the assumed one. Fail-closed: no M-1 event publishes with an unverified binding reference.
- **RV4 — `nip05-resolver` header-vs-code rate-limit tier gap.** Disposition: **fix (docs or wiring) before mirror-scale.** Directory-adjacent read abuse controls should be truthful before mirrors increase directory surface. Required: confirm intended tier (shared-limiter wiring like `issuer-registry` POST, or header correction).
- RV5–RV9 (dormant tables, LNURL-pay read path, frost share store, dead PWA Supabase getters, operational DB state) are out of mirror scope and carried as `[REQUIRES VERIFICATION]` in §11, not re-litigated here.

---

## 11. Assumptions, Requires Verification, risks, handoff

### Assumptions
- 008–011 are not applied to any operational database except as confirmed under RV3 (banners stand until the founder gates otherwise).
- All evidence comes from pinned read-only `git show`/`grep` at the stated HEADs; working-tree planning dirt does not affect findings.
- No `.env` was opened; env-dependent claims come from code defaults and committed config, not live secrets.
- The lane policy in `satnam.json`/`llms.txt`/010 comment is the intended assignment until the founder changes it in writing.

### Requires Verification (design-phase, fail-closed)
- **[RV-M1]** StrFry configuration (storage caps, retention, pruning, backup schedule) exists somewhere outside the searched tree — owed as numbered inputs before paddock mirrors (F-INV-05 §10).
- **[RV-M2]** `relay.shock.network` operator agreement / retention statement / load coordination for mirror use — owed before any third-party mirror (F-INV-01 §6 manifest).
- **[RV-M3]** No current client treats relay data as truth without the six-rule set — code survey owed by the implementation work package (threat review §10).
- **[RV-M4]** Backup key scope (whether the proposal means the 008 `nfc_backups` precedent or something broader) — owed before any blob leg (threat review §10); this design assumes the broader leg is out of scope.
- **[RV-M5]** wp-eval1 inventory reconciliation — complete (this design consumed it in full); where migration-read evidence and inventory disagree, migrations govern until reconciled (no disagreement found in the mirror scope).
- **[RV-M6]** Exact kind numbers (31402 / 87-vs-31403), version width, skew tolerance (+300s proposed), quorum k/n (2-of-≥2 proposed) — confirmed at implementation with Security review; this design fixes the shapes, not the constants.

### Risks / blockers
- Revocation-delay and fork-display are inherent to mirrors; the six-rule set + Supabase-wins + fail-closed render contain but do not eliminate them. Third-party clients will display forgeries (accepted residual).
- Schema drift (RV1–RV4) is already real; any mirror built on assumed columns inherits it. The §10 gates exist for exactly this reason.
- Cost if pursued: projector service, pin-management + rotation ceremony, six-rule client read path with negative tests, quorum publish/read, backfill from Supabase, dual-surface monitoring — for a steady state where every enforcement read still hits Supabase (mirrors add a latency tax, remove no server reads).

### Recommended next action + handoff
- **Next:** return this design through **Security Agent review** (six-rule implementability, tag-minimality, lane matrix, RV-gate sufficiency), then seek **explicit founder scope decision** on mirrors-only (M-1 + M-2, field-split, Supabase-wins, StrFry-first) before any implementation plan is written.
- **Founder approval required: YES** — before any mirror projector is built, before any relay is activated as a mirror host, before any kind number is finalized, before any backup key material is generated or placed, before any Supabase table is demoted (none is, under this design), and before any recovery trial touches real data. This design itself requires no approval to file; it is the gate record, not the gate pass.
- Work state: `Awaiting Founder Decision` (scope/architecture). Routing on approval: `Ready for Implementation` → Implementation Agent (projector + client read path as one change-group per dispatch) → `Ready for Review` → Test & QA (six negative tests) → `Security Review` → Release readiness. The Orchestrator may sequence these handoffs but cannot waive the change-plan gate or this role's routing.

---

## 12. Footer — findability, dispositions, commit evidence, checkpoint

- Findability (file-existence plus one grep round-trip, both executed 2026-09-30):
  - `Test-Path planning/2026/09-september/30-plan-relay-data-architecture/wp-eval2-mirrors-design.md` → `True` (this file).
  - `Select-String -Pattern "Supabase wins on disagreement" -Path planning/2026/09-september/30-plan-relay-data-architecture/wp-eval2-mirrors-design.md` → two matches (line 86 §4 plain statement + this footer line), proving retrievability of the authority rule.
- Deletion disposition: **N/A** — this work package deletes, removes, hides, or quarantines nothing (LRN-2026-071).
- Preserve artifact: **N/A** — no destructive action; nothing to snapshot.
- Commit evidence: **no commit** (design only; working tree untouched by this session except this new planning file + its checkpoint file).
- Claims requiring verification: RV1–RV4 dispositions (§10); RV-M1–RV-M6 above; HEAD pins and line citations in the header.
- Founder approval required: **Yes** (scope/architecture decision on mirrors-only before any build); **No** approval needed for filing this design artifact itself.
- Checkpoint: `planning/2026/09-september/30-plan-relay-data-architecture/checkpoint-wp-eval2-design-2026-09-30.md` (session id `wp-eval2-design-2026-09-30`, plan id `30-plan-relay-data-architecture`, childPids `[]`).
- Modality report (text-only Tier 0): detected class text-only; required modality none; candidate model Tier 0 free text; selected model this session; escalation not needed (no visual source, no visual deliverable); visible observations N/A; extracted text N/A; uncertainty none material; next action founder decision per §11; human review required Yes (founder scope decision).

<!-- LRN-2026-071 deletion-disposition: N/A (design only, no destructive action).
     LRN-2026-153 [REQUIRES VERIFICATION]: RV-M1–RV-M6 enumerated above + RV1–RV4 dispositions in §10, fail-closed defaults stated.
     LRN-2026-131 single-writer: Supabase remains the single writer for all 20 STAY tables; mirror projector is a one-way derived-data copy, never a second writer; no DB copies proposed. -->

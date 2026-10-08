# WP-EVAL1 — Data Inventory + Supabase-Dependency Audit
## Can the Nostr relay become the source of truth with Supabase minimized to signup directories (and backup at most)?

- session id: `wp-eval1-inventory-2026-09-30`
- plan id: `30-plan-relay-data-architecture`
- status: assessment only — no code, no commits, no push, no installs, no live contact, no database contact
- modality: text-only Tier 0 (LMRP: no visual source, no visual deliverable; cheapest valid path)
- pinned sources:
  - `C:\Users\ov1kn\Documents\satnam-v0.2` @ `7cb91ff56f8faf6b3e1b0a5ac415c6bee48db2aa` (master; `git rev-parse HEAD` 2026-09-30; log: `7cb91ff feat(groups)` / `f1b0301 docs(planning)` / `cb71226 docs(planning)`). All schema/function reads via pinned read-only `git show HEAD:<path>` / `git grep HEAD`. Working tree has planning-file modifications only; code paths read from the pin, so dirt does not affect findings.
  - `C:\Users\ov1kn\satnamd` @ `1a9f9f578e6a1561ef396f33db4314954ca243c7` (main; `git rev-parse HEAD` 2026-09-30). Reads via pinned `git show` / `git grep HEAD`.
- verdict up front: **No — not with directories-only Supabase.** Of 22 tables in 001–011, **20 must remain server-side (STAY-SERVER), 2 are MIRROR candidates with Supabase-authoritative enforcement fields, 0 can MOVE-TO-RELAY outright.** The founder's keep-in-Supabase set (nip05_identifiers, lightning_addresses, domain whitelist) is confirmed necessary but **not sufficient**: the minimal viable server set additionally includes rate/replay state, the group tenant root + consent lifecycle, spend/delegation guardrails, bot bindings/grants/policies, the audit log, and NFC counters. Details and authority rules below.

---

## 1. Schema inventory (001–011 in full, read via pinned `git show`)

Applied migrations 001–007 define **13 tables + 1 RPC** (`increment_rate_limit`) + 1 utility (`cleanup_expired_reservations`, `update_updated_at_column` trigger fn). Draft migrations 008–011 define **9 more tables** and are all bannered **DRAFT — DO NOT APPLY (008/009: "DRAFT FOR REVIEW ONLY"; 010/011: "DO NOT APPLY — DO NOT PROMOTE WITHOUT FOUNDER GATE")**. Migration 003's four tables were dropped by 004 (greenfield, zero rows). Per-table entries follow.

### 1.1 `nip05_identifiers` (001, extended 002 domain col, recast 004 categorizer) — STAY-SERVER

- purpose: Unified NIP-05 directory. One row per username → hex pubkey with `subdomain_prefix` (`my`/`our`/`agent`) + `root_domain` (whitelist CHECK). Full NIP-05 = `username@subdomain_prefix.root_domain`. Public read.
- writers: `netlify/functions/register-identity.ts` — `insert` (line 1355, registration path) only. No update/delete call sites found. `is_active` flag exists but **no code flips it** (soft-delete path unwired — see RV).
- readers: `register-identity.ts` (availability check 1300, pubkey check 1319/1191/1208/1238/1171, ownership check 1265-upsert branch, update-path check 1172); `nip05-resolver.ts` GET (line 192, public resolution); `check-username.ts` (line 189, availability).
- row-lifecycle: created at registration; never updated or deleted by shipped code; uniqueness enforced by partial unique index `(username, subdomain_prefix, root_domain) WHERE is_active=true` + `23505` race handling in code.
- disposition **STAY-SERVER**: needs DB uniqueness enforcement under concurrent registration (relay events cannot arbitrate first-writer-wins); needs whitelist CHECK; NIP-05 is DNS/HTTPS resolution, not relay query — the relay cannot serve it. Founder keep-set member. Confirmed minimal.

### 1.2 `lightning_addresses` (001, extended 004 `is_imported` + categorizer) — STAY-SERVER

- purpose: username → LNURL-pay callback routing (`lnurl_callback` https, min/max msats, LUD-06 metadata). Auto-created rows (`is_imported=false`) must sit on whitelisted roots; user-pasted external addresses (`is_imported=true`, e.g. getalby.com) bypass the whitelist.
- writers: `register-identity.ts` — `insert` (1383, registration) + `upsert` (1266, lud16-update path). FK `username → nip05_identifiers(username)` cascades.
- readers: **none found** — no `select` on this table in any function (see RV6: the LNURL-pay read path, e.g. `.well-known/lnurlp`, is not among the inventoried functions).
- row-lifecycle: created with identity; upserted on lud16 change; cascade-deleted with the nip05 row; otherwise immutable.
- disposition **STAY-SERVER**: payment-routing availability must not depend on relay liveness; callback URLs are server-served. Founder keep-set member. Confirmed minimal.

### 1.3 Domain whitelist (config, not a table) — STAY-SERVER

- purpose: `root_domain` whitelist (`satnam.pub,openagents.com,sovereignhybridcompute.com`) enforced three ways: env config (`NIP05_ROOT_DOMAINS`), CHECK constraints (`nip05_root_domain_whitelist`, `la_root_whitelist`), code allow-lists (`ROOT_WHITELIST`, `SUBDOMAIN_ALLOW` in `register-identity.ts`; `MIRROR_*` replicas in satnamd `botMother.ts`).
- writers/readers: founder/env + DDL + function code. No table, no rows.
- disposition **STAY-SERVER**: the founder's "domain whitelist" keep is satisfied by env+constraint, no table needed. Note: whitelist lives in **three places** (env, DDL, two codebases) — drift risk if changed in one only.

### 1.4 `rate_limits` (001 legacy per-pubkey/per-IP windows) — STAY-SERVER

- purpose: legacy rate-limit ledger (`identifier, endpoint, window_start, request_count`, unique triple). Still actively written by `register-identity.ts` (`recordRateLimitEvent`: selects 170/200/245/273, inserts 214/287).
- readers: same function (pre-check selects before insert).
- row-lifecycle: insert-or-select per request; expiry by window pass; no delete job found for this table (unlike `rate_limit_counters`).
- disposition **STAY-SERVER**: counter state needs a single-writer atomic store; eventually-consistent relay events cannot enforce limits. Coexists with 007's `rate_limit_counters` (two mechanisms, one function — consolidation is future work, out of scope).

### 1.5 `username_reservations` (001, 15-min registration locks) — STAY-SERVER (mechanism appears broken — see RV1)

- purpose: short-lived username lock (`username` PK, `reserved_by_pubkey`, `expires_at` = +15 min) + `cleanup_expired_reservations()` utility. Intended to prevent registration races/squatting.
- writers: **no `insert` found in any function**. `register-identity.ts` only selects (1339 — and selects a non-existent `pubkey` column; schema has `reserved_by_pubkey`) and deletes (1404, post-registration cleanup of a row that could never have been created by shipped code). `check-username.ts` only selects (214).
- readers: `check-username.ts`, `register-identity.ts` (reservation check, unreachable in practice).
- row-lifecycle (intended): create lock → consume-or-expire → delete. Actual: nothing creates rows.
- disposition **STAY-SERVER**: *if* repaired, locks need atomic check-and-set + TTL, which a relay cannot provide. As-shipped the table is write-dead; uniqueness currently rests solely on the `23505` catch in `register-identity.ts`.

### 1.6 `groups` (002) — STAY-SERVER

- purpose: group charter root (`charter`, `created_by_pubkey`, `is_active`). Canonical **tenant key**: every authz table (members, invitations, agent profiles, bindings, delegations, grants, policies, audit) FKs to `groups(id) ON DELETE CASCADE`.
- writers: `register-identity.ts` — `insert` group_create (516) + personal-agent group (690).
- readers: no direct `select` on `groups` found; all authorization reads go through `group_members` (role/status checks).
- row-lifecycle: created; never updated/deactivated by shipped code (`is_active` exists, no writer).
- disposition **STAY-SERVER**: moving the tenant root to the relay breaks referential integrity for 8 dependent tables and makes every server-side authz check depend on relay availability/latency. A future MIRROR (relay-authoritative charter text, Supabase-authoritative existence/`is_active`) requires an ADR; not viable as pure MOVE.

### 1.7 `group_members` + `status` consent lifecycle (002 + 006) — STAY-SERVER

- purpose: membership with RBAC roles (`guardian/steward/adult/offspring`) and consent state (`active` = consented creator or `member_consent` caller; `invited` = batch-provisioned, must be treated as non-member for privilege decisions). Unique `(group_id, member_pubkey)`.
- writers: `register-identity.ts` — batch `insert` (551, creator `active` + members `invited`, N-4 creator-precedence dedupe), consent `update` to `active` (member_consent path), personal-group owner `insert` (700, `active`).
- readers: `register-identity.ts` — consent lookup (583 `select status`), deployer authz (666 `select role` + `status='active'`), group_create role read (341).
- row-lifecycle: provisioned `invited` → flipped `active` by the member's own NIP-98 `member_consent` call (idempotent); creator rows born `active`.
- disposition **STAY-SERVER**: privilege-bearing + self-attestation problem — relay-published "I consent / I am a member" events are forgeable by the claimant and cannot be the authority for group-scoped powers. Consent flip needs an authenticated server-side compare-and-set.

### 1.8 `group_invitations` (002) — STAY-SERVER (dormant — zero code references)

- purpose: invite codes (`invite_code` unique, role, inviter, expiry, acceptance columns). Single-use onboarding secrets.
- writers/readers: **none found** in any function (see RV5).
- row-lifecycle: DDL-complete (accepted_at/accepted_by columns), code-absent.
- disposition **STAY-SERVER**: *if* activated, invite codes need secret storage + atomic single-use consume (exactly-once), which must never be public relay data. Dormant tables cost nothing to keep server-side; moving them gains nothing.

### 1.9 `agent_profiles` (002) — MIRROR (Supabase-authoritative binding, relay-authoritative display)

- purpose: agent swarm member bound to a group (`agent_pubkey`, `name`, `description`, `created_by_pubkey`, `is_active`).
- writers: `register-identity.ts` — `insert` (711, agent_deploy path).
- readers: none found beyond the insert-returning-`id` (spend-policy linkage consumes the id in the same request).
- row-lifecycle: created with deployment; `is_active` has no writer (no suspend path in code).
- disposition **MIRROR**: the only table where a relay-primary copy is coherent — `name`/`description` can live as signed Nostr profile metadata (relay-authoritative for display). **Authority rule: Supabase wins for `group_id` binding, `agent_pubkey`, and `is_active`; relay wins for `name`/`description`.** Guardrail FKs (`agent_spend_policies`, `agent_delegation_constraints` keyed on profile id) stay server-side regardless.

### 1.10 `agent_spend_policies` (002) — STAY-SERVER

- purpose: swarm guardrails per agent (single/daily/weekly caps, approval threshold, allowed kinds/rails/mints, `delegation_expires_at` validated pre-write: future-dated, ≤10y horizon).
- writers: `register-identity.ts` — `insert` (726) with conservative defaults.
- readers: none found in functions (enforcement presumably downstream/out of inventoried surface — RV).
- row-lifecycle: created with deployment; no update path in code.
- disposition **STAY-SERVER**: spending caps are authorization policy — a relay copy would be advisory only, and divergence (stale permissive copy) fails open toward spend. Policy evaluation must read the server row.

### 1.11 `agent_delegation_constraints` (002) — STAY-SERVER

- purpose: least-privilege delegation flags per agent (invite/create/modify-policy/rotate-keys all default false, `max_delegation_depth=1`).
- writers: `register-identity.ts` — `insert` (743).
- readers: none found in functions (same enforcement-note as spend policies).
- disposition **STAY-SERVER**: same reasoning as 1.10 — capability grants cannot be self-attested on a relay.

### 1.12 `issuer_registry` (002) — MIRROR (relay-authoritative metadata, Supabase-authoritative moderation)

- purpose: trusted Cashu/LNbits issuer directory. **Schema/code drift flagged (RV2)**: DDL defines (`issuer_pubkey, name, type, base_url, added_by_pubkey`) while `issuer-registry.ts` reads/writes (`pubkey, name, about, capabilities, credential_types, metadata, is_active`) — the shipped function cannot run against the pinned DDL unchanged.
- writers: `issuer-registry.ts` — `upsert` on `pubkey` conflict (299, NIP-98-authenticated POST, fail-closed replay).
- readers: `issuer-registry.ts` — public GET by pubkey (143); `nip05-resolver.ts` header comment claims an issuer lookup but no query found.
- row-lifecycle: self-asserted upsert by the issuer key; `is_active` moderation flag exists.
- disposition **MIRROR**: issuer metadata is self-asserted by the issuer's own key, so a signed relay announcement (e.g. NIP-87-style) is an equivalent primary for *content*. **Authority rule: relay wins for `name/about/capabilities/metadata`; Supabase wins for `is_active` (takedown) and serves the discovery cache.** Conflict = server `is_active=false` suppresses regardless of relay content.

### 1.13 `nip98_seen_events` (005, H-2 replay dedupe) — STAY-SERVER

- purpose: consumed NIP-98 auth event ids (64-hex PK, ~5-min TTL via app delete; RLS enabled with **no policies** = service-role only). Shared multi-instance exactly-once store: single INSERT relies on PK conflict to detect replays.
- writers: `netlify/functions/_lib/nip98-replay.ts` — `insert` (245), TTL `delete` (276). Consumed by `register-identity.ts`, `issuer-registry.ts` (fail-closed on mutating paths), and shared-preamble functions.
- readers: same lib (`checkAndRecordAuthEvent`).
- row-lifecycle: insert-on-use → opportunistic TTL delete; outage policy is fail-closed (mutating) by founder decision.
- disposition **STAY-SERVER**: the canonical exactly-once case. A relay cannot be the dedupe store because the *attacker controls what gets published* — the defense depends on a server-side PK conflict the claimant cannot pre-empt. TTL + fail-closed semantics have no relay equivalent.

### 1.14 `rate_limit_counters` + `increment_rate_limit()` RPC (007, A-2 shared limiter) — STAY-SERVER

- purpose: cross-instance atomic counters (`identifier=client IP, endpoint, window_start, hit_count`; PK triple). The RPC does insert-or-increment in **one statement** — no read-modify-write race across lambda instances. RLS enabled, no policies; `EXECUTE` granted to `service_role` only (N-6 fix). App layer is deliberately **fail-open** on store outage (documented contrast with replay fail-closed).
- writers: `netlify/functions/_lib/rate-limit.ts` — RPC consume + TTL `delete` (213). Consumed via `enforceSharedRateLimit` (wired on `issuer-registry.ts` POST; `register-identity.ts` uses legacy `rate_limits` — two tiers coexist).
- readers: same lib (count-vs-limit comparison caller-side).
- row-lifecycle: insert-or-bump per request → window expiry delete.
- disposition **STAY-SERVER**: atomicity (`ON CONFLICT DO UPDATE … RETURNING`) is the whole point; relay events are eventually consistent with no atomic increment. Fail-open degradation (limits unenforced during outage) is already the accepted risk posture — moving to relay makes that posture permanent.

### 1.15 `nfc_issuer` (008 DRAFT) — STAY-SERVER

- purpose: registrar-pubkey mirror (id + pubkey). The secret (`IssuerKey` 16B at `nfc/issuer.key`) lives **only** in the satnamd Vault (filesystem, 0700/0600, sealed envelope) — verified in `satnamd/src/lib/vault/storage.ts` + `nfcIssuer.ts` (`generateIssuerKey`, CMAC-PRF derivations; no Supabase contact anywhere in `src/`).
- writers: none in shipped functions (no references found).
- disposition **STAY-SERVER**: trust anchor for tag verification; must be readable when the relay is down, and writes are registrar-attested. A relay copy is at best a redundant mirror with no authority.

### 1.16 `nfc_cards` (008 DRAFT) — STAY-SERVER

- purpose: per-tag mirror (`id` = PRF-derived opaque identifier, `uid`, `version` unique pair, `state`, `owner_pubkey`, `group_id`, `last_ctr`). No key material (S1).
- writers: none in shipped functions; DDL comment specifies enforcement as **atomic `UPDATE … WHERE last_ctr < … RETURNING`** in backend code (not yet present).
- disposition **STAY-SERVER**: monotonic anti-clone counters need a single-writer atomic compare-and-set. Two writers (relay + server) or relay-primary ordering reopens the clone-replay window the counter exists to close.

### 1.17 `nfc_backups` (008 DRAFT) — STAY-SERVER

- purpose: opaque client-encrypted blobs (AES-GCM, PIN-derived key; server cannot decrypt), PK = card id with cascade delete.
- writers: none in shipped functions.
- disposition **STAY-SERVER**: blobs are user-download escrow, not Nostr content; relay event size limits make them a fragile fit, and cascade-delete-on-card-revoke semantics need the FK. Revisit only if a relay blob store with delete semantics is adopted (new ADR).

### 1.18 `frost_mfa_bindings` (009 DRAFT) — STAY-SERVER

- purpose: FROSTR share ↔ NFC card linkage (`share_id` PK, `nfc_card_id` SET NULL on card delete, `threshold ≤ participants`). No key material; shares are client-wrapped.
- writers: none in shipped functions. **Dangling reference (RV7)**: `share_id` is documented as referencing "existing frost ceremony shares" but no frost tables exist in 001–011.
- disposition **STAY-SERVER**: the binding gates signing authority (which tag+PIN unlocks which share) — revocation/re-bind must be authoritative at signing time, not eventually consistent.

### 1.19 `nostr_identity_bindings` (010 DRAFT) — STAY-SERVER (+ code-ahead-of-schema flag)

- purpose: bot/agent Nostr identity registry per group (pubkey+group unique, `custody_mode` names the signing route without holding keys, `status` kill-switch, lineage `parent_binding_id`/`birth_depth`, `relay_hints` wss-only, S1 `nsec1` guards). Service-role-only RLS + REVOKE from anon/authenticated.
- writers: `register-identity.ts` `bot_bind` action — lookup (821), lineage parent lookup (974), `insert` (843). **The code at HEAD writes a table whose migration is DRAFT DO NOT APPLY** (see §4 RV3 — operational application state unverified by design of this task).
- readers: same action (lineage + duplicate handling `23505` → 409).
- row-lifecycle: birthed `active` (adult depth 0, no parent) or offspring (server-computed depth+1, same-group non-offspring parent); no suspend/revoke path in shipped code despite `status` vocabulary.
- disposition **STAY-SERVER**: the `status` kill-switch ("signer must refuse unless active") is only meaningful if the signer checks the server row at signing time. Relay-published bindings are self-asserted identity claims; the *registration decision* (who may speak as whom in which tenant) cannot be self-attested.

### 1.20 `delegated_authority` (010 DRAFT) — STAY-SERVER (+ code-ahead-of-schema flag)

- purpose: scoped signing-capability grants (delegator/delegatee pubkeys, public NIP-26 `delegation_token` — not key material, `allowed_kinds` non-empty default `{1,4,42}`, `created_before` replay bound, `relay_url` wss, `expires_at > created_at`, revocation via `status`+`revoked_at`).
- writers: `register-identity.ts` `bot_delegate` action — `insert` (988).
- readers: none found selecting (evaluation path not in inventoried surface — RV).
- disposition **STAY-SERVER**: narrow delegation with expiry/revocation must be evaluated against an authoritative row at signing time; relay propagation delay is a revocation-bypass window. `allowed_kinds` must never become a broad allowlist — server-side narrowness guard.

### 1.21 `role_grants` (010 DRAFT) — STAY-SERVER (+ code-ahead-of-schema flag)

- purpose: role grants (`guardian/steward/adult/offspring`, mirrored human/agent vocabulary; birthed bots granted `adult`, never admin-equivalent) with independent expiry/revocation; unique `(group_id, subject_pubkey, role)`. Explicitly writes **no** `group_members` row (bot authority ≠ membership).
- writers: `register-identity.ts` — `insert` (869, mirrors binding role).
- readers: none found selecting (evaluation path not inventoried — RV).
- disposition **STAY-SERVER**: same as 1.20 — grants authorize action; self-published grants are not authority.

### 1.22 `approval_policies` (010 DRAFT) — STAY-SERVER (+ code-ahead-of-schema flag)

- purpose: human-approval rules per (group, action): required role, threshold (≤ approver-list cardinality; empty list = any holder of required role), at most one *active* policy per (group, action) via partial unique index.
- writers: `register-identity.ts` — `insert` (1068; surrounding select 1067).
- readers: none found selecting (approval evaluation not in inventoried surface — RV).
- disposition **STAY-SERVER**: policy *is* the human-oversight control; evaluating approvals against a relay copy lets a stale/permissive copy authorize bot action. Server row is the decision input.

### 1.23 `sign_event_audit` (011 DRAFT) — STAY-SERVER (dormant — zero writers)

- purpose: append-only-by-intent sign-event decisions (`allowed/denied` + required `denial_reason` on deny, actor/delegatee/kind/purpose, `delegation_id` SET NULL so evidence survives delegation deletion, `tenant_scope` non-authoritative echo). `bigserial` PK for insertion order (deliberate departure from uuid convention). Service-role-only + REVOKE. DDL enforcement of append-only intentionally deferred to Security Agent.
- writers: **none found** (the sign-event decision path is not in the inventoried surface — RV5).
- readers: indexed access paths (`group_id+created_at`, `actor+created_at`) defined; no code readers found.
- disposition **STAY-SERVER**: audit of *server-side authorization decisions* must be written by the decider into tamper-evident storage. Relay-published "audit" would be actor self-reporting — no evidentiary value and no ordering guarantee.

### 1.24 Dropped in 004 (historical, zero rows): `group_nip05_identifiers`, `group_lightning_addresses`, `agent_nip05_identifiers`, `agent_lightning_addresses` — N/A (deleted by design)

- 003 created them; 004 dropped all four (`DROP TABLE IF EXISTS … CASCADE`) under greenfield/zero-rows premise, unifying into the categorizer. Footer grep confirms zero function references. No disposition needed; recorded so a future reader does not go looking for them.

---

## 2. Writer/reader surfaces (pinned HEAD)

### 2.1 `netlify/functions/` — the only Supabase writers in the architecture

| Surface | Tables written | Tables read | Supabase paths (call sites) |
|---|---|---|---|
| `register-identity.ts` (monolith: registration + group_create + member_consent + agent_deploy + bot_bind + bot_delegate + approval-policy + lud16-update) | `nip05_identifiers` (insert), `lightning_addresses` (insert+upsert), `rate_limits` (insert ×2 legs), `groups` (insert ×2 legs), `group_members` (insert ×2 legs + update), `agent_profiles`, `agent_spend_policies`, `agent_delegation_constraints`, `nostr_identity_bindings`, `role_grants`, `delegated_authority`, `approval_policies` (all insert); `username_reservations` (delete) | same minus spend/constraints/grants (≈10 read sites) | ~30 `.from()` sites across 12 tables |
| `check-username.ts` | — (read-only) | `nip05_identifiers`, `username_reservations` | 2 |
| `nip05-resolver.ts` | — (read-only; rate limit is **in-memory only** despite header comment claiming Supabase — RV4) | `nip05_identifiers` | 1 |
| `issuer-registry.ts` | `issuer_registry` (upsert) | `issuer_registry` (GET) | 2 |
| `_lib/nip98-replay.ts` | `nip98_seen_events` (insert + TTL delete) | same | 2 |
| `_lib/rate-limit.ts` | `rate_limit_counters` (RPC + TTL delete) | same | 2 |
| `nwc-proxy.ts`, `unified-comms.ts`, `well-known-agent.ts`, `simpleproof-anchor.ts` | — | — | **0** (verified: no `supabase`/`from(` matches at HEAD) |

### 2.2 `satnamd` `src/` (HEAD `1a9f9f5`, main) — zero Supabase contact; persists elsewhere

- **Supabase:** zero `supabase` imports outside two comments (`index.ts` dry-birth comment, `botMother.ts` rate-limit comment). Verified via case-insensitive `git grep HEAD -- src/`.
- **Vault (filesystem, `src/lib/vault/`)**: root 0700 / files 0600, atomic temp+rename writes, traversal/symlink rejection, monotonic counters via the seal layer (`storage.ts`). This is where `IssuerKey` (16B, `nfc/issuer.key` per 008), sealed key material, and NFC counters actually live. Registrar seckey comes from env with fail-closed boot (`registrar.ts` refuses to start without it — never generated ephemerally).
- **Relay publishes (Strfry, `src/lib/strfry.ts`)**: kind 30078 mandate events + kind 30079 session grants, signed by the registrar key, best-effort with timeout (relay outage never blocks issuance; callers fall back to in-memory truth, audit marked `relay_unpublished`). Content carries no secrets. Relays: local `ws://127.0.0.1:7777` + Lunanode control relay.
- **Birth→directory mirror (`src/lib/botMother.ts`)**: dry mode writes nothing anywhere (in-memory Map + 10/hr in-process limiter); live mode POSTs the preserved `register-identity` action over HTTP (`httpRegisterTransport`) with the freshly birthed agent key. I.e. satnamd already treats **Supabase-via-function as the directory authority** — the relay is never written for identity.
- Net persistence for the architecture question: satnamd proves the *"keys + counters in Vault, mandates on relay, directory in Supabase"* split already runs; nothing in satnamd would need to change for the relay-primary proposal except it would need a *new* relay-identity consumer that does not exist.

### 2.3 PWA `src/` — zero direct Supabase paths (prior finding re-verified with own grep)

- No `createClient` / `supabase-js` import anywhere in `src/` at HEAD. `src/config/env.ts` defines `getSupabaseUrl()`/`getSupabaseAnonKey()` but **neither getter is called anywhere** in `src/` (dead config vestige). Delegation/evaluator/registry files carry "Stripped: supabase import" comments — the decoupling was deliberate.
- All PWA persistence goes over HTTP to Netlify: `register-identity` + `check-username` (claim/auth flows), `nwc-proxy` (wallet), `simpleproof-anchor` (OTS). NIP-05 resolution is server-side (`nip05-resolver`).
- Consequence: the PWA is already relay-compatible *as a reader* (it never touches Supabase), but every PWA *write* funnels through a function that writes Supabase. Relay-primary writes would require new PWA signing paths + a server-side indexer — new code on both sides, not a config flip.

---

## 3. Disposition summary + quantification

### 3.1 Table count per disposition

| Scope | STAY-SERVER | MIRROR (named authority) | MOVE-TO-RELAY | Total |
|---|---|---|---|---|
| Applied (001–007): 13 tables + 1 RPC | 11 + RPC (`nip05, lightning, rate_limits, reservations, groups, members, invitations, spend_policies, delegation_constraints, replay, counters`) | 2 (`agent_profiles`, `issuer_registry`) | 0 | 13 |
| Draft (008–011): 9 tables | 9 (all) | 0 | 0 | 9 |
| **Combined (all-applied future)** | **20** | **2** | **0** | **22** |
| Dropped (003→004) | — (N/A, historical) | — | — | 4 |

Authority rules for the two MIRRORs: `agent_profiles` — relay wins display (`name/description`), Supabase wins binding+`is_active`; `issuer_registry` — relay wins self-asserted metadata, Supabase wins `is_active` takedown. All other conflicts (any STAY table): **server row wins, always**.

### 3.2 Read/write path count per surface (Supabase `.from()` call sites at HEAD)

`register-identity` ~30 (12 tables) · `check-username` 2R/0W · `nip05-resolver` 1R/0W · `issuer-registry` 1R/1W · `nip98-replay` 1W+1D · `rate-limit` 1RPC+1D · other 4 functions 0 · PWA 0 direct (4 HTTP write paths) · satnamd 0 (Vault FS + 2 Strfry kinds + 1 HTTP mirror). Total: **≈39 server call sites, 0 client-direct, 0 daemon-direct.**

### 3.3 Which features break first if Supabase went read-only tomorrow (ordered)

1. **All registrations stop first** — `register-identity` inserts fail: human signup, `group_create`, `agent_deploy`, `bot_bind`/`bot_delegate`, approval-policy creation, lud16 updates. (PWA claim flows, satnamd live mirror.)
2. **Mutating endpoints go 503 second** — replay-dedupe inserts fail → fail-closed `register-identity`/`issuer-registry` POST (by design, H-2 split policy).
3. **Consent flips stuck third** — `member_consent` UPDATE fails; `invited` members cannot activate (privilege freeze, fail-safe direction).
4. **Rate limiting degrades fourth** — both tiers fail open; requests admitted, abuse controls blind (accepted posture, but now permanent).
5. **Issuer publishing stops fifth** — `issuer-registry` POST upsert fails; GET discovery survives.
6. **What survives**: NIP-05 resolution, username-availability checks, issuer GET, all PWA reads, all satnamd Vault/relay behavior (signing, mandates, dry birth). Reads are the resilient half; **every state change is in the broken half** — which is exactly the set the relay cannot absorb (uniqueness, atomicity, revocation, audit).

---

## 4. Assumptions, Requires Verification, risks

### Assumptions
- 008–011 are **not applied** to any operational database (their banners say so); the 010-table writes in `register-identity.ts` would otherwise 500 at runtime. Operational truth unverified (no DB contact per task boundary).
- Working-tree planning-file dirt does not affect findings (all evidence from the `7cb91ff` pin).
- No `.env` file was opened; env-dependent claims (whitelist values, key presence) come from code defaults and `git show`, not live config.

### Requires Verification (numbered, fail-closed)
- **RV1** — `username_reservations`: no creating `insert` exists AND `register-identity.ts:1340` selects a non-existent `pubkey` column (schema: `reserved_by_pubkey`). Verifier: run the registration flow against a scratch DB and show a reservation row ever existing; expected: the 409-reserved branch is unreachable. Fail-closed: rely on `23505`, not reservations.
- **RV2** — `issuer_registry`: DDL columns (`issuer_pubkey/type/base_url/added_by_pubkey`) vs code columns (`pubkey/about/capabilities/credential_types/metadata`) are disjoint sets. Verifier: `issuer-registry` GET+POST against a 001–011-built scratch DB; expected: 500s until a reconciling migration lands.
- **RV3** — code-ahead-of-schema: `register-identity.ts` at HEAD writes four 010 tables (`nostr_identity_bindings`, `delegated_authority`, `role_grants`, `approval_policies`) whose migrations forbid promotion without a founder gate. Verifier: founder confirms whether these were applied out-of-band (006/007 precedent) or the actions are live-broken. Fail-closed: treat bot actions as non-operational until confirmed.
- **RV4** — `nip05-resolver.ts` header claims Supabase-backed IP rate limiting; implementation is an in-process Map. Verifier: confirm intended tier (shared-limiter wiring like `issuer-registry` POST, or docs fix).
- **RV5** — zero-writer tables: `group_invitations`, `sign_event_audit` (and all of 008/009) have DDL but no writers. Verifier: confirm dormant-by-design vs unwired; do not "wire" without a plan.
- **RV6** — `lightning_addresses` has no reader in the function surface. Verifier: locate the LNURL-pay read path (likely `.well-known/lnurlp`, outside inventoried functions) and confirm it reads this table.
- **RV7** — 009's `share_id` references frost ceremony tables that do not exist in 001–011. Verifier: locate the frost share store or mark the FK intent dangling.
- **RV8** — PWA `getSupabaseUrl/getSupabaseAnonKey` uncalled (dead code). Verifier: repeat the grep after any PWA change; remove or justify.
- **RV9** — operational Supabase state (which of 001–011 is actually applied, including any out-of-band 010/011) requires a future DB-contacting check outside this task's boundary.

### Risks / blockers
- **Relay-primary is a revocation-delay machine**: bindings, delegations, grants, policies, and counters all have kill-switch/expiry semantics evaluated at signing time. Any relay-propagation gap is a window where revoked authority still verifies. The server row must remain the decision input — this alone defeats the proposal for 9 tables.
- **Uniqueness cannot move**: NIP-05 names, invite codes, and replay ids need single-writer arbitration. First-writer-wins on a relay is a race with no referee.
- **Audit cannot move**: actor-published audit is self-grading. Tamper-evidence needs the decider's append-only store.
- **Code/schema drift is already real** (RV1–RV4): the inventory found two column mismatches, one phantom mechanism, and one doc-vs-code tier gap without executing anything. A relay migration built on the assumed schema would inherit all four.
- **Cost of the proposal if pursued anyway**: new PWA event-signing paths, a server-side relay indexer/validator, conflict-resolution policy per table, backfill from Supabase → relay, and dual-write or cutover risk — for a steady state where the server must still re-check its own row at every enforcement point (i.e. the Supabase reads don't disappear, they get a relay latency tax added in front).

---

## 5. Recommended next action

**Do not pursue relay-as-source-of-truth.** If the founder wants less Supabase, the bounded version is: keep all 20 STAY tables; adopt the 2 MIRRORs (`agent_profiles` display, `issuer_registry` metadata) with the stated authority rules; repair RV1–RV4 before any architecture work; and require an ADR + Security review + founder decision before any enforcement table gains a second writer. No founder approval is required for this assessment itself (read-only, no changes).

---

## Footer — findability, dispositions, commit evidence

- Findability (file-existence plus one grep round-trip, both executed 2026-09-30):
  - `Test-Path planning/2026/09-september/30-plan-relay-data-architecture/wp-eval1-data-inventory.md` → `True` (this file).
  - `git grep -c "group_nip05_identifiers" HEAD -- netlify/functions/ src/` → zero matches (confirms §1.24: 003 tables fully unreferenced after the 004 drop).
- Deletion disposition: **N/A** — this work package deletes, removes, hides, or quarantines nothing.
- Preserve artifact: **N/A** — no destructive action; nothing to snapshot.
- Commit evidence: **no commit** (assessment only; working tree untouched by this session — one new untracked planning file + one checkpoint file).
- Claims requiring verification: RV1–RV9 above; HEAD pins in the header.
- Founder approval required: **No** (assessment artifact only). Approval **would** be required for any relay-primary build, any new writer, and any 008–011 promotion (existing founder gates stand).

<!-- LRN-2026-071 deletion-disposition: N/A (assessment only, no destructive action).
     LRN-2026-153 [REQUIRES VERIFICATION]: RV1–RV9 enumerated above, fail-closed defaults stated.
     LRN-2026-131 single-writer: each STAY table's single writer named in §1–§2; no DB copies proposed. -->

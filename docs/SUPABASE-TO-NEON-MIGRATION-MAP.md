---
type: review
date: 2026-12-09
project: satnam-v0.2
status: complete
tags: [supabase, neon, postgres, migration, netlify-functions, database]
---

# Supabase → Neon Migration Map — satnam-v0.2

**Branch:** `supabase-to-neon` (from `master` @ `4639a2d`) · **Scope of inventory:** `src/`, `netlify/`, `database/` (adjacent references recorded in §6).

## 1. Objective and method

Full inventory of every Supabase usage in the codebase (client APIs, auth, storage, RPC, realtime, and Supabase-specific SQL), the runtime context of each (Netlify function server-side vs browser), and its migration status to plain Postgres on Neon. Method: `grep -ril supabase` across `src/`, `netlify/`, `database/` (and the whole tree for adjacency), then per-file read of every hit; verified against `package.json` dependencies and the SQL migration files. No code was changed before this map was written.

## 2. Executive summary

**The Supabase→Neon migration of runtime code is already complete on `master` (squashed commit `4639a2d`).** Concretely:

- `@supabase/supabase-js` is **not** in `package.json` dependencies; `@neondatabase/serverless` ^1.2.2 is. No `createClient` import exists anywhere in `src/` or `netlify/`.
- All server-side database access runs through `netlify/functions/_lib/neon-client.ts`, a PostgREST-compatible adapter over `@neondatabase/serverless` (HTTP SQL transport, connection-string from `DATABASE_URL` / `NETLIFY_DATABASE_URL` / `NEON_DATABASE_URL`, never `VITE_*`). It emulates the supabase-js fluent API (`.from().select().eq().single()`, `.insert()`, `.upsert()`, `.update()`, `.delete()`, `.rpc()`) and compiles to parameterized Postgres SQL with identifier validation.
- Supabase Auth is **not used anywhere**. Authentication is NIP-98 (Nostr HTTP auth) verified in-function by `src/lib/nip98/verify` — a plain-Postgres-compatible design with no auth-system coupling.
- Supabase Storage is **not used anywhere**. Secrets/vault material lives in OPFS/IndexedDB client-side under the master key (S1 invariant); server holds no blobs.
- Supabase Realtime is **not used anywhere**. Live transport is Nostr relays over WebSocket.
- One RPC (`da_supersede_and_insert`) is a plain PostgreSQL function defined in `database/migrations/015_bot_lineage_and_expiry.sql` and called through `NeonClient.rpc()` — a clean equivalent (SELECT from function).
- Residual "supabase" mentions are **comments, docs and legacy naming only** — no executable Supabase calls remain in `src/`, `netlify/`, or `database/` runtime paths. A small set of stale comments that still assert supabase-js usage are corrected in this PR; the rest are recorded here as legacy wording (see §5–§6).

## 3. Inventory — `netlify/` (server-side, Netlify Functions)

Every file records: Supabase-era APIs used, runtime context, and current status.

| File | Runtime | Supabase-era APIs used | Status on Neon |
|---|---|---|---|
| `netlify/functions/_lib/neon-client.ts` | server (shared lib) | supabase-js fluent query API, `rpc()` | **Replaced.** The adapter itself: `@neondatabase/serverless` `neon()` HTTP transport + query compiler; env resolution `DATABASE_URL`/`NETLIFY_DATABASE_URL`/`NEON_DATABASE_URL`; fail-closed accessors; supabase-js-style `DbResult` shapes (`PGRST116` codes) preserved so callers are unchanged. |
| `netlify/functions/_lib/nip98-replay.ts` | server (shared lib) | `.from('nip98_seen_events').insert()` (dedupe on unique violation), Postgres error-code mapping (23505/42P01) | **Replaced.** `createNeonReplayStore` over `getSharedNeonClient()`; fails closed on unconfigured DB for mutating events. |
| `netlify/functions/_lib/rate-limit.ts` | server (shared lib) | `.from('rate_limits')` select/insert/upsert, `rpc()` mapping | **Replaced.** `createNeonRateLimitStore` over `getSharedNeonClient()`; documented fail-open outage policy. |
| `netlify/functions/register-identity.ts` | server (NIP-98 auth) | `.from()` select/insert/update on `nip05_identifiers`, `lightning_addresses`, `rate_limits`, `username_reservations`, `groups`, `group_members`, `agent_profiles`, `agent_spend_policies`, `agent_delegation_constraints`, `bot_identity_bindings`-family tables, `spawn_events`, `bot_identity_bindings` drafts; `.rpc('da_supersede_and_insert')`; read-modify-write increment (no supabase-js atomic increment) | **Replaced.** All calls go through `getNeonClient()` (`NeonClient` type, local var still named `supabase` — legacy naming, see §5). RPC maps to plain Postgres `SELECT da_supersede_and_insert(...)`. |
| `netlify/functions/nip05-resolver.ts` | server (public read) | `.from('nip05_identifiers')` public read via PostgREST | **Replaced.** `getSupabase()` wrapper now returns `getNeonClient()`. Stale header comment claiming "replaced with direct @supabase/supabase-js createClient" corrected in this PR. |
| `netlify/functions/check-username.ts` | server (public read) | `.from('nip05_identifiers')`, `.from('username_reservations')` availability checks | **Replaced.** `getSupabase()` → `getNeonClient()`. |
| `netlify/functions/issuer-registry.ts` | server (NIP-98 auth) | `.from('issuer_registry')` select / upsert with `onConflict` | **Replaced.** `getSupabase()` → `getNeonClient()`. |
| `netlify/functions/simpleproof-anchor.ts` | server (NIP-98 auth) | shared replay + rate-limit stores only | **Replaced** (indirect, via `_lib` — no direct `.from()` in file body). |
| `netlify/functions/unified-comms.ts` | server (NIP-98 auth) | shared replay + rate-limit stores only | **Replaced** (indirect, via `_lib`). |
| `netlify/functions/nwc-proxy.ts` | server (NIP-98 auth) | shared replay + rate-limit stores; WebSocket relay forwarding | **Replaced** (indirect). No direct DB tables. |
| `netlify/functions/well-known-agent.ts` | server (public) | **None** — queries the coordination relay (kind:39200) only; DB reads were stripped pre-migration | **N/A — no DB usage.** Top comment "Stripped: Supabase DB reads" is historical and accurate. |

## 4. Inventory — `src/` (browser bundle)

**No file in `src/` contains an executable Supabase call, import, or credential reference.** Every hit below is a comment/docstring recording that Supabase usage was stripped during the v2 decontamination, or a security-invariant statement ("no key material in Supabase"). Per task constraints, browser `@supabase/supabase-js` usage is out of scope unless it is a pure data call — **there are none to migrate, so nothing is marked**; all are record-only.

| File | Nature of "supabase" mention | Browser data call? |
|---|---|---|
| `src/lib/ceps/central-event-publishing-service.ts` | Header comment: stripped `getSupabase()`, session/contact DB writes; S1 invariant note | No |
| `src/lib/ceps/ceps-client.ts` | Header comment: stripped `getSupabaseClient`, session DB storage | No |
| `src/lib/ceps/index.ts` | Header comment: stripped Supabase session storage | No |
| `src/lib/frost/vault-storage.ts` | Doc comment listing storage backends (OPFS/IndexedDB chosen; Supabase named as a rejected option) | No |
| `src/lib/nip-skl/registry.ts` | Header comment: stripped supabase import and `getFromSupabase()`; notes Supabase was a read-only cache in v1, v2 reads server-side | No |
| `src/lib/nip-skl/runtime-gate.ts` | Header comment: stripped `checkEnvelopeStatus()` stub | No |
| `src/lib/nip-skl/manifest.ts`, `attestation-verifier.ts`, `types.ts` | Header comments: no Supabase coupling | No |
| `src/lib/nip-ac/types.ts` | Header comment: stripped `supabaseAdmin` calls, envelope table schemas | No |
| `src/lib/nip-sa/types.ts` | Header comment: stripped inserts, `supabaseAdmin`, rate limiting | No |
| `src/lib/nfc/ntag424.ts` | Header comment: stripped `getSupabaseClient`; S1 note | No |
| `src/lib/agent/delegation/coordinator.ts` | Header comment: stripped `SupabaseAdaptiveDelegationRepository` | No |
| `src/lib/agent/delegation/evaluator.ts` | Header comment: stripped task-challenge DB writes | No |
| `src/lib/agent/session/types.ts`, `src/lib/agent/tokens/types.ts` | Header comments: pure types, no coupling | No |
| `src/components/wallet/NWCModal.tsx` | Header comment: v2 does not store NWC URI in Supabase (S3) | No |
| `src/components/wallet/NWCWalletSetupModal.tsx` | Header comment: stripped JWT `useAuth` hook and URI storage | No |
| `src/components/vault/DeviceLinkQR.tsx` | User-facing copy: raw nsec never touches Supabase/relay/clipboard | No |
| `src/pages/SettingsVault.tsx` | Comments + UI copy: settings persisted in OPFS vault, "not Supabase" | No |

## 5. Inventory — `database/migrations/*.sql`

Reviewed all 15 migrations for Supabase-specific SQL. Findings and adaptations:

1. **`auth.users` / `auth.uid()` / `auth.role()` references: none found** in any migration. No foreign keys into `auth.users`; identity is a hex-pubkey string (`CHECK ~ '^[0-9a-f]{64}$'`), portable to any Postgres.
2. **RLS policies depending on Supabase auth: none remain active.** No `CREATE POLICY` or `ENABLE ROW LEVEL SECURITY` statement exists in the current migrations. The Supabase-era `*_public_read` policies were **dropped** by `013_read_posture_service_only.sql` (founder-ratified read-posture change, 2026-10-08), which also REVOKEs ALL from the Supabase `anon`/`authenticated` roles. Migration `010`/`011`/`015` comments describe the *historic* Supabase pattern (`current_setting('request.jwt.claims')::jsonb ->> 'role' = 'service_role'`) but the shipped statements are plain privilege hardening (`REVOKE ALL ... FROM PUBLIC`) — already adapted; note only.
3. **Supabase role model (`anon`/`authenticated`/`service_role`): removed.** `007_shared_rate_limiting.sql` and `013` state the replacement explicitly: standard PostgreSQL privilege hardening on Neon — the server role from `DATABASE_URL` is the sole accessor (belt-and-braces: 013 additionally revokes `anon`/`authenticated` if the roles ever exist). Access control is enforced by Netlify functions verifying NIP-98 **before** any query.
4. **Extensions: no Supabase-specific extensions used** (no `pgcrypto`-via-dashboard, no `vault`, no `pgjwt`); hash helpers are in-function `sha256`/`digest`-equivalent implementations documented in `015`.
5. **`013` also drops the last Supabase-era grant structure** and is idempotent (`DROP POLICY IF EXISTS`), so it applies cleanly on a fresh Neon project that never had those policies.
6. **Legacy naming only:** local variables/params named `supabase` and the `getSupabase()` wrapper functions in four Netlify files, plus comment wording like "Supabase rate_limits table" and "Supabase cron" (`001`, cleanup hint). These are the *only* Supabase remnants in the server path — naming/comment-only, no behavioral difference on Neon. Renaming `getSupabase()` → `getDb()` across ~2,000 lines of call sites would balloon the diff, so it is deliberately **not** done in this PR and is listed under founder decisions below.

## 6. Adjacent references (outside the `src/`/`netlify/`/`database/` inventory scope — recorded, not actioned in this PR)

- `public/sw.js` — service worker `isUncacheable()` still matches `hostname.includes('supabase.co')`. Dead condition (no `supabase.co` request can originate now) but harmless; **corrected in this PR** as a one-line removal with a comment noting DB calls go through Netlify functions.
- `index.html:108` — stale comment "Only our own relay and Supabase — no external font CDNs" above a single relay `dns-prefetch`. **Corrected in this PR** (comment-only).
- Tests (`tests/functions/*.test.ts`) mock the Neon adapter with in-memory doubles whose *names* reference "Supabase" (`installDefaultSupabaseMock`, "Supabase double"). These are mock names over the Neon client factory — no live Supabase, no `@supabase/supabase-js` import. Left as-is (rename would churn ~10 test files for zero behavioral change); recorded under founder decisions.
- Docs (`README.md`, `docs/SECURITY.md`, `docs/DEPLOYMENT.md`, `gitbook/**`) still discuss the Supabase-era environment-variable names (`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`) and service-role key handling. `.env.example` itself is already Neon-canonical (`DATABASE_URL` with Netlify/Neon fallbacks; no Supabase variables). The stale doc variable names are misleading for deployers and are flagged under founder decisions (docs-only change, no code path reads them).

## 7. API mapping (server-side supabase-js → Neon)

| Supabase-era API | Neon replacement | Clean equivalent? |
|---|---|---|
| `createClient(url, key)` | `neon(connectionString)` from `@neondatabase/serverless`, env `DATABASE_URL` | Yes |
| `.from(t).select().eq()/.neq()/.in()/.order()/.limit()/.single()/.maybeSingle()` | `NeonQueryBuilder` compiles to parameterized `SELECT … WHERE` | Yes |
| `.from(t).insert(v)` / `.upsert(v, {onConflict})` | parameterized `INSERT` / `INSERT … ON CONFLICT (cols) DO UPDATE` | Yes |
| `.from(t).update(v).eq()` / `.delete().eq()` | parameterized `UPDATE` / `DELETE` (+ `RETURNING` when `.select()` chained) | Yes |
| `.rpc(fn, args)` | `SELECT * FROM fn(arg => $n, …)`; scalar-return unwrapped | Yes (`da_supersede_and_insert`, plain Postgres function in migration 015) |
| Supabase Auth (JWT, GoTrue) | **Not used** — NIP-98 signature verification in-function | Yes (by design; no auth-system coupling) |
| Supabase Storage | **Not used** — OPFS/IndexedDB under master key client-side (S1) | Yes |
| Supabase Realtime | **Not used** — Nostr relays over WebSocket | Yes |
| Atomic increment via RPC | read-modify-write on `rate_limits.request_count` (documented undercount risk, per-call-site comment) | Approximation — see §8 |

## 8. [REQUIRES FOUNDER DECISION]

No call without a clean equivalent exists in executable code — Supabase Auth, Storage, and Realtime are entirely absent, so **no silent substitution was made anywhere**. Items that need a founder call are hygiene/documentation decisions, not runtime migrations:

1. **Legacy server-side naming** — `getSupabase()` wrappers and `supabase`-named `NeonClient` variables in `netlify/functions/{register-identity,nip05-resolver,check-username,issuer-registry}.ts`. Options: (a) leave as-is (recommended — zero behavior impact, keeps this PR minimal and reviewable); (b) mechanical rename to `getDb()`/`db` in a follow-up commit (~2,000-line churn). Recommendation: (a) now, (b) as an optional follow-up.
2. **Docs stale env-var names** — `README.md`, `docs/SECURITY.md`, `docs/DEPLOYMENT.md`, and `gitbook/**` still name `SUPABASE_URL` / `SUPABASE_ANON_KEY` / `SUPABASE_SERVICE_ROLE_KEY`, which no code reads (`.env.example` is already Neon-canonical). Deployers could be misled into setting dead variables and, worse, thinking a service-role key is required. Recommendation: a docs-only follow-up PR rewriting the deployment/env-var sections for Neon (`DATABASE_URL`). Marked Awaiting Founder Approval because it touches public-facing deployment docs.
3. **Test mock naming** — `installDefaultSupabaseMock` etc. in `tests/functions/*.test.ts` describe Neon doubles with Supabase-era names. Recommendation: rename in the same optional follow-up as item 1; no behavior impact.
4. **`rate_limits.request_count` read-modify-write** — supabase-js had no atomic increment; the replacement accepts a possible undercount of one within the same second for per-pubkey limits (documented at the call site). Recommendation: accept (limits are approximate controls); switch to a single `INSERT … ON CONFLICT … request_count = rate_limits.request_count + 1` upsert if exact counting ever matters.

## 9. Verification

- `grep -rn "@supabase/supabase-js\|createClient\|SUPABASE_URL\|SUPABASE_ANON\|SUPABASE_SERVICE\|VITE_SUPABASE"` over `src/`, `netlify/`, `database/` returns **no executable match** (single stale comment, corrected in this PR).
- `package.json`: `@supabase/supabase-js` absent; `@neondatabase/serverless ^1.2.2` present.
- No secret, connection string, or key material appears in any diff or commit message (checked per Livingry security standard; the only credential-shaped strings in the tree remain pre-existing, clearly-labelled test placeholders).

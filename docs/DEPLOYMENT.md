# Satnam v2 — Deployment Guide

## Overview

Satnam v2 is a Nostr-native PWA deployed on Netlify. It uses:
- **Netlify** — static hosting, serverless functions (≤8), CSP headers
- **Neon PostgreSQL** — the v0.2 schema set applied from `database/migrations/` (`001`–`015`; 23 tables): the NIP-05/Lightning directories, groups and agents, bot identity/delegation/approval, NFC and FROST mirrors, rate limiting, the append-only `sign_event_audit`, and the Bot-Mother lineage/expiry chain (`spawn_events`). Accessed exclusively server-side from Netlify Functions via `@neondatabase/serverless` (`DATABASE_URL`).
- **Pylon** — OpenAgents authenticated Nostr relay (`wss://pylon.openagents.com`)
- **OPFS Vault** — client-side encrypted private key storage (no server-side key material)

---

## Prerequisites

- Node.js 20+
- A Netlify account
- A Neon PostgreSQL project (free tier sufficient for initial deployment)
- Access to `wss://pylon.openagents.com` (OpenAgents relay)

---

## 1. Local Development

```sh
# Install dependencies
npm install

# Copy environment file
cp .env.example .env.local

# Fill in required values (see Environment Variables section below)
# Then start dev server
npm run dev

# Test Netlify functions locally
npx netlify dev
```

---

## 2. Environment Variables

### Required (Netlify Dashboard → Site Settings → Environment Variables)

| Variable | Description | Example |
|---|---|---|
| `DATABASE_URL` | Neon PostgreSQL pooled connection string (server-only, never expose; `NETLIFY_DATABASE_URL` / `NEON_DATABASE_URL` also accepted as fallbacks) | `postgresql://<user>:<pass>@<endpoint>-pooler.<region>.aws.neon.tech/neondb?sslmode=require` |
| `NIP05_DOMAIN` | Domain for NIP-05 identifiers | `satnam.pub` |

### Optional / Feature Flags

| Variable | Description | Default |
|---|---|---|
| `COORDINATION_RELAY_URL` | Primary relay for agent discovery | `wss://pylon.openagents.com` |
| `VITE_PYLON_RELAY` | Pylon relay URL (client-side) | `wss://pylon.openagents.com` |
| `VITE_NIP05_DOMAIN` | NIP-05 domain (client-side) | `satnam.pub` |
| `VITE_ENABLE_NFC` | Enable NFC NTAG424 client-side verification | `false` |
| `VITE_ENABLE_CASHU` | Enable Cashu eCash features | `false` |
| `VITE_ENABLE_NIP90` | Enable NIP-90 DVM marketplace | `false` |
| `VITE_ENABLE_FROST` | Enable FROST group keys (`@frostr/bifrost`) | `false` |
| `VITE_NIP05_ROOT_DOMAINS` | Comma-separated NIP-05 root-domain whitelist (subdomain forms `my.`/`our.`/`agent.` are served on these roots). **Env-config, never a code default** — the whitelist lives in the build/Netlify environment, not in code. | `satnam.pub` (code default list) |
| `VITE_NIP05_HUMAN_BARE_ROOTS` | Comma-separated roots where the **bare form** `username@root.tld` is accepted as the explicit human classification (`subdomain_prefix: null`, distinct from `my.`/`our.`/`agent.`). Unset or empty = no bare acceptance anywhere — the listing controls it. Netlify functions read the same variable server-side (`NIP05_HUMAN_BARE_ROOTS` server alias also honored). | — (no bare acceptance) |
### Security Note

`DATABASE_URL` grants direct PostgreSQL access to your Neon database. It is only used in Netlify Functions (server-side) via `@neondatabase/serverless`. Never set it in `VITE_*` variables or expose any database credentials to the client bundle.

---

## 3. Neon PostgreSQL Setup

### 3.1 Create the Project

1. Go to [console.neon.tech](https://console.neon.tech) → New Project
2. Copy the **pooled** connection string (`-pooler` hostname, `sslmode=require`) for `DATABASE_URL` in Netlify
3. Keep the **direct** (unpooled) connection string handy for running `psql` migrations

### 3.2 Apply the Schema Migrations

The v0.2 schema is the committed migration set in `database/migrations/` — files `001_v2_schema.sql` through `015_bot_lineage_and_expiry.sql`. There is **no automatic migration application**: the only CI workflow (`.github/workflows/ci.yml`) runs the security invariants, the TypeScript typecheck, the Vitest tests, and the production build; it applies no SQL. `package.json` carries no migration or database script. The migrations are applied **manually by the project owner (founder-only)**, in the Neon SQL Editor or a `psql "$DIRECT_DATABASE_URL"` session, **one file at a time in numeric order**:

```text
001 -> 002 -> 003 -> 004 -> 005 -> 006 -> 007 -> 008 -> 009 -> 010 -> 011 -> 012 -> 013 -> 014 -> 015
```

Keep an applied-state record (file name, time applied, result) as you go. The corpus is **not idempotent**: a re-run of `001`, `002`, `008`, `010`, or `011` fails on its unguarded `ADD CONSTRAINT` / `CREATE POLICY` / `CREATE TRIGGER`, so if a file fails part-way, fix the cause and re-run **only that file**. Each file wraps its statements in its own `BEGIN; … COMMIT;`.

Migrations `008`, `009`, `010`, and `011` **no longer carry the `DRAFT FOR REVIEW ONLY — DO NOT APPLY` banner**. The founder lifted that gate by decision on **2026-10-08** (D5.2), and after the **2026-10-22** readiness review of `008` and `009` the four files carry an approval marker recording the lift, the review, and the condition below. **Condition C1 is operational and binding: `008` is never applied without `013` in the same window.** `008` creates `nfc_issuer_public_read` and `nfc_cards_public_read`; only `013` drops them, so an apply that stops between `011` and `013` leaves card inventory, owner pubkeys and group ids readable by anyone holding the anon key. `015` is outside that lift: it still carries its own banner and no founder decision has named it for apply authority.

The migrations create **23 tables** in the `public` schema:

- **Unified NIP-05 / Lightning directory** — `nip05_identifiers`, `lightning_addresses` (`001`; categorised in `002`/`004` by subdomain prefix `my`/`our`/`agent` plus a whitelisted root domain).

- **Operational** — `rate_limits` (`001`), `username_reservations` (`001`), `nip98_seen_events` (`005`, NIP-98 replay dedupe), `rate_limit_counters` (`007`, shared cross-instance rate limiter).

- **Groups and agents** — `groups`, `group_members`, `group_invitations`, `agent_profiles`, `agent_spend_policies`, `agent_delegation_constraints` (`002`; `006` adds `group_members.status`).

- **Issuer registry** — `issuer_registry` (`002`; reshaped by `012` to the columns the shipped `netlify/functions/issuer-registry.ts` reads and writes).

- **NFC / FROST mirrors** — `nfc_issuer`, `nfc_cards`, `nfc_backups` (`008`), `frost_mfa_bindings` (`009`).

- **Bot identity, delegation, and approval** — `nostr_identity_bindings`, `delegated_authority`, `role_grants`, `approval_policies` (`010`).

- **Audit** — `sign_event_audit` (`011`).

- **Bot lineage/expiry** — `spawn_events` (`015`, append-only birth/death chain; see the migration `015` note below).

Helper functions defined by the migrations: `update_updated_at_column()` and `cleanup_expired_reservations()` (`001`), `increment_rate_limit(...)` (`007`), `text_array_all_match(...)` (`010`), `sign_event_audit_append_only()` (`014`), `spawn_events_append_only()` and `da_supersede_and_insert(...)` (`015`).

**Read posture & privilege hardening (Neon PostgreSQL + migration `013`).** Unlike Supabase, Neon has no browser-facing PostgREST / `anon` / `authenticated` HTTP layer. All 15 migrations use standard PostgreSQL privilege hardening (`REVOKE ALL ON TABLE ... FROM PUBLIC;`), and `013_read_posture_service_only.sql` reinforces `REVOKE ALL ... FROM PUBLIC` across `nip05_identifiers`, `lightning_addresses`, `groups`, `group_members`, `agent_profiles`, `issuer_registry`, `nfc_issuer`, and `nfc_cards`. Every database read and write happens server-side from Netlify Functions via `DATABASE_URL`.

**Append-only audit (migration `014`).** `014_sign_event_audit_append_only.sql` installs a `BEFORE UPDATE OR DELETE` (row) trigger and a `BEFORE TRUNCATE` (statement) trigger on `sign_event_audit`; both raise `restrict_violation`. The audit trail is therefore append-only at the database level, including for the service role.

**Bot lineage/expiry (migration `015`).** `015_bot_lineage_and_expiry.sql` (plan `22-plan-bot-mother-lineage-expiry-build`, WP-A) adds the Bot-Mother lineage and expiry objects. **Status: `015` still carries its own `DRAFT FOR REVIEW ONLY — DO NOT APPLY` banner — it has never been through a PostgreSQL engine and is outside the 2026-10-08 banner lift; applying it is a separate founder-gated step whose named pre-apply condition is the parse-and-execute check on a disposable instance (including the B1 deferred-FK and B2 withdrawal-refusal live assertions) per the migration's own operator checklist.** What it adds, from the migration's own header and objects:

- `expires_at` on `nostr_identity_bindings` (offspring rows require it; CHECK against `created_at`; partial index `idx_nib_expiry`).
- `spawn_events` — one table, the append-only birth/death chain: each row's `row_hash` commits to the domain tag, the predecessor hash and the eleven-member row payload; `row_version` (smallint, NOT NULL, constrained to 1, no default) is part of the published hash; `group_id` is `ON DELETE RESTRICT` (a group that has lineage cannot be deleted); chain/birth/tombstone unique indexes (`se_chain_unique`, `se_birth_once`, `se_tombstone_once`) plus group/binding/subject sequence indexes; row-level security with the `se_service_only` policy (service-role only, matching the `013` posture); append-only enforcement via the `se_append_only` row trigger and `se_no_truncate` statement trigger (both raise `restrict_violation`, like `014`).
- D-2 supersession on `delegated_authority`: `superseded_by` self-FK (`ON DELETE RESTRICT`, `DEFERRABLE INITIALLY DEFERRED` — the deferral is what makes the update-then-insert rotation order valid), `superseded_at`, the `da_one_active_per_delegatee` partial unique index (at most one live delegation per group/delegatee), and the iff-constraints tying reason to successor presence.
- The atomic supersession writer `da_supersede_and_insert(...)` (SECURITY INVOKER, `FOR UPDATE`-serialised) and the `spawn_events_append_only()` guard function.

**Succession kinds (from the migration's own vocabulary):** a delegation ends as `superseded` (scheduled rotation — carries a successor via `superseded_by`), `compromised` (replacement, no successor), or `withdrawn` (ended, no replacement). `withdrawn` is admitted in the column vocabulary but **refused by this migration's only writer** — `da_supersede_and_insert` raises `feature_not_supported` (SQLSTATE `0A000`) and writes nothing; a revoke-only withdrawal path is deferred to a later change-group and is not part of `015`.

### 3.3 Verify Schema

```sql
-- S1 invariant check: no key material columns
SELECT table_name, column_name
FROM information_schema.columns
WHERE table_schema = 'public'
  AND column_name IN ('encrypted_nsec', 'nsec', 'user_salt', 'private_key', 'secret_key');
-- Expected: 0 rows
```

---

## 4. Netlify Deployment

### 4.1 Connect Repository

1. Go to [app.netlify.com](https://app.netlify.com) → New Site
2. Connect your Git repository
3. Build settings:
   - Build command: `npm run build`
   - Publish directory: `dist`
   - Functions directory: `netlify/functions`

### 4.2 Set Environment Variables

In Netlify Dashboard → Site Settings → Environment Variables, add all required variables from Section 2.

### 4.3 Deploy

```sh
# Via CLI
npm install -g netlify-cli
netlify login
netlify deploy --prod

# Or push to your main branch (auto-deploy if connected)
git push origin main
```

### 4.4 Configure Domain

1. Netlify Dashboard → Domain Management → Add custom domain
2. Point your DNS `A` record to Netlify's IP
3. HTTPS is automatically provisioned via Let's Encrypt

### 4.5 Verify Function Count

```sh
ls netlify/functions/ | grep -c '\.ts$'
# Must output: 8 (S9 invariant)
```

---

## 5. Pylon Relay Configuration

Pylon (`wss://pylon.openagents.com`) is the OpenAgents authenticated relay.

### 5.1 NIP-42 Authentication

The client performs NIP-42 AUTH on connection:

```typescript
// CEPS (Central Event Publishing Service) handles this automatically
// See: src/lib/ceps/ceps.ts
```

### 5.2 Relay List (NIP-65)

Publish a kind:10002 event with your relay preferences:

```json
{
  "kind": 10002,
  "tags": [
    ["r", "wss://pylon.openagents.com", "write"],
    ["r", "wss://relay.damus.io", "read"],
    ["r", "wss://nos.lol", "read"]
  ],
  "content": ""
}
```

---

## 6. PWA Installation

### 6.1 Android (Chrome)

1. Open `https://satnam.pub` in Chrome
2. Tap the browser menu → "Add to Home Screen"
3. Tap "Install"

### 6.2 iOS (Safari)

1. Open `https://satnam.pub` in Safari
2. Tap the Share button → "Add to Home Screen"
3. Tap "Add"

### 6.3 Desktop (Chrome/Edge)

1. Open `https://satnam.pub`
2. Click the install icon in the address bar
3. Click "Install"

### 6.4 PWA Features

- **Offline support**: Static assets cached via service worker
- **Background sync**: Queued Nostr events delivered when connectivity returns
- **Home screen icon**: 192px and 512px icons in `/public/icons/`
- **Standalone mode**: No browser chrome (full-screen app)

---

## 7. Security Verification

After deployment, verify all security invariants:

```sh
# Run invariant checks
npm run check:invariants

# Verify CSP header is set correctly
curl -I https://satnam.pub | grep Content-Security-Policy
# Must include: default-src 'self'; ... no 'unsafe-eval'

# Verify function count
ls netlify/functions/ | wc -l
# Must be: 8

# Verify no Sentry dependency
cat package.json | grep -c sentry
# Must be: 0

# Verify no JWT dependency
grep -r "jsonwebtoken\|jose\|JWT_SECRET" src/ netlify/
# Must return: 0 results
```

---

## 8. Monitoring

### Netlify Analytics

Enable Netlify Analytics in the dashboard for function invocation counts and error rates.

### Function Logs

```sh
netlify functions:log --name register-identity --tail
netlify functions:log --name nip05-resolver --tail
```

### Neon Console

Monitor table sizes, branching, compute autoscaling, and query performance in the Neon Console.

---

## 9. Troubleshooting

### NIP-07 Extension Not Detected

Some browser extensions inject `window.nostr` asynchronously. The auth page checks again after 500ms. If still not detected, instruct users to refresh the page after the extension loads.

### Function Timeout

Netlify functions have a 10-second default timeout. The `simpleproof-anchor` and `unified-comms` functions may approach this limit during relay operations. If timeouts occur:
1. Upgrade to Netlify Pro (60s timeout)
2. Or reduce `WS_TIMEOUT_MS` in the affected functions

### Neon Storage & Table Cleanup

The free tier has storage/compute limits. The shared rate-limiter (`rate_limit_counters`, migration `007`) and the NIP-98 replay store (`nip98_seen_events`, migration `005`) are TTL-cleaned by the application helpers in `netlify/functions/_lib/`, and `username_reservations` (`001`) has the `cleanup_expired_reservations()` function. The `rate_limits` table (`001`) has no scheduled cleanup in the migration set, so monitor table sizes in the Neon Console.

### CSP Violations

Check browser console for CSP violations. If a legitimate resource is blocked, update `netlify.toml` → `Content-Security-Policy` header. Do NOT add `'unsafe-eval'` (S12 invariant).


## Phase 0 Dry-Run — CLINK Pure (2026-09-27)

Pure CLINK dry-run. No LND/LDK invoice.

| Env | Value |
|---|---|
| `VITE_ENABLE_CLINK` | `true` |
| `VITE_ENABLE_BOT_MOTHER` | `true` |
| `VITE_ENABLE_LNBITS` | `false` (code retained) |
| `VITE_ENABLE_LNURL` | `false` (LNURL infra off, Bridgelet still serves LNURL-p dry) |
| `VITE_DRY_RUN` | `true` |
| `VITE_BRIDGE_URL` | `https://bridge.satnam.pub` |
| `VITE_BOT_MOTHER_RELAY` | `wss://relay.satnam.pub` (dry) → flip to `wss://relay.shock.network` live |
| `VITE_ENABLE_NWC_BYO` | `true` (paste any NIP-47 URI) |

Bridgelet: `ops/bridgelet/` — `docker compose up -d`, Caddy `bridge.satnam.pub { reverse_proxy localhost:3001 }`.
DNS: `CNAME bridge → VPS` or `A bridge → VPS_IP` — NOT Netlify site. Do not set SERVICE_URL.
Bot-Mother dry: `POST /bot-mother/birth?dryRun=1` on satnamd → synthetic `noffer1dry / ndebit1dry / agenticNN@shockwallet.app`.

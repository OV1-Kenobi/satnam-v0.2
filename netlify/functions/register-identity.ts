// Netlify function #4 of 8 (ceiling: S9 invariant)
// Auth: NIP-98 (MUST call verifyNip98 before any business logic — S10 invariant)

/**
 * Register Identity — Netlify Function
 * POST /.netlify/functions/register-identity
 *
 * Registers a NIP-05 identity and optional Lightning address for an
 * authenticated Nostr pubkey. The caller must provide a valid NIP-98
 * Authorization header signed by the key they are registering.
 *
 * Auth: NIP-98 required. No nsec is ever transmitted — only the pubkey
 * is extracted from the verified auth event. No key material is stored
 * server-side in the database (S1 invariant).
 *
 * Rate limiting: per-pubkey (10/hour) enforced via the rate_limits table on Neon.
 *
 * Body: { username: string, lud16?: string }
 * Returns: { success: true, nip05: "username@satnam.pub" }
 */

import type { Handler, HandlerResponse } from "@netlify/functions";
import { getNeonClient, type NeonClient } from './_lib/neon-client';
import { schnorr } from '@noble/curves/secp256k1.js';
import { hexToBytes } from '@noble/hashes/utils';
import { verifyNip98 } from '../../src/lib/nip98/verify';
import { checkAndRecordAuthEvent, createNeonReplayStore, type NeonReplayClient } from './_lib/nip98-replay';
import { enforceSharedRateLimit, createNeonRateLimitStore } from './_lib/rate-limit';
import {
  GENESIS_PREV_HASH,
  computeRowHash,
  computeSpecHash,
  exportBirthProof,
} from '../../src/lib/bots/spawn-log';
import type { BirthProof, SpawnEventRow, SpawnSpecPayload } from '../../src/lib/bots/spawn-log';
import { RELAY_URL, renderTimestamp } from '../../src/lib/canonical/json';
import {
  AUTHORITY_WINDOW_MS,
  buildCommitment,
  buildCredential,
  commitmentDigest,
} from '../../src/lib/authority/credential';
import type { AuthorityCredential } from '../../src/lib/vault/types';

// ============================================================================
// Neon PostgreSQL client (server-side DATABASE_URL, never exposed to client)
// ============================================================================

function getSupabase(): NeonClient {
  return getNeonClient();
}

// ============================================================================
// Constants
// ============================================================================

const NIP05_DOMAIN = process.env.NIP05_DOMAIN || process.env.VITE_NIP05_DOMAIN || 'satnam.pub'; // legacy, kept for ALLOWED_ORIGINS
// 004 (2026-08-25): unified categorizer — my.* = human, our.* = family/group, agent.* = agent
// Whitelist is root_domain ONLY (config-not-code via NIP05_ROOT_DOMAINS). Subdomain is code allow-list.
const DEFAULT_ROOT_DOMAIN = process.env.NIP05_ROOT_DOMAIN || process.env.NIP05_DOMAIN || process.env.VITE_NIP05_ROOT_DOMAIN || process.env.VITE_NIP05_DOMAIN || 'satnam.pub';
function getHumanBareRoots(): Set<string> {
  return new Set(
    (
      process.env.NIP05_HUMAN_BARE_ROOTS ||
      process.env.VITE_NIP05_HUMAN_BARE_ROOTS ||
      ''
    )
      .split(',')
      .map((d) => d.trim().toLowerCase())
      .filter(Boolean)
  );
}

function getRootWhitelist(): Set<string> {
  return new Set(
    (
      process.env.NIP05_ROOT_DOMAINS ||
      process.env.NIP05_DOMAINS ||
      process.env.VITE_NIP05_ROOT_DOMAINS ||
      process.env.VITE_NIP05_DOMAINS ||
      'satnam.pub,openagents.com,sovereignhybridcompute.com'
    )
      .split(',')
      .map((d) => d.trim().toLowerCase())
      .filter(Boolean)
  );
}

const SUBDOMAIN_ALLOW = new Set(['my', 'our', 'agent']);
// Root domain format is enforced by ROOT_WHITELIST membership for auto-created rows;
// imported LN addresses bypass the whitelist but must still be a valid host (checked via URL parsing).
const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000; // 1 hour
const RATE_LIMIT_MAX_PER_PUBKEY = 10; // 10 registrations/hour per pubkey
const RATE_LIMIT_WINDOW_IP_MS = 60_000; // 1 minute
const RATE_LIMIT_MAX_IP = 20;
// Aligned with database/migrations/001_v2_schema.sql:43 (alphanumeric + hyphens only, no underscores)
const USERNAME_REGEX = /^[a-z0-9][a-z0-9-]{1,62}[a-z0-9]$|^[a-z0-9]{1,64}$/;
const MAX_USERNAME_LENGTH = 64;
const MIN_USERNAME_LENGTH = 3;
const LUD16_REGEX = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

// ============================================================================
// Security headers (auth'd endpoint — no wildcard CORS)
// ============================================================================

// Layer 2 fix (2026-08-24): EXACT origin matching — startsWith() prefix matching
// admitted lookalike origins such as https://satnam.pub.evil.com
// 004 + Phase 1: allow bare root + my./our./agent. subdomains for all whitelisted/bare roots
function getAllowedOrigins(): Set<string> {
  const origins = new Set<string>([
    `https://${NIP05_DOMAIN}`,
    `https://my.${DEFAULT_ROOT_DOMAIN}`,
    `https://our.${DEFAULT_ROOT_DOMAIN}`,
    `https://agent.${DEFAULT_ROOT_DOMAIN}`,
    'http://localhost:5173',
    'http://localhost:8888',
  ]);
  for (const root of new Set([...getRootWhitelist(), ...getHumanBareRoots()])) {
    origins.add(`https://${root}`);
    origins.add(`https://my.${root}`);
    origins.add(`https://our.${root}`);
    origins.add(`https://agent.${root}`);
  }
  return origins;
}

function corsHeaders(origin?: string): Record<string, string> {
  const allowedOrigins = getAllowedOrigins();
  const resolvedOrigin: string =
    origin && allowedOrigins.has(origin)
      ? origin
      : `https://${NIP05_DOMAIN}`;
  return {
    'Access-Control-Allow-Origin': resolvedOrigin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'no-referrer',
  };
}

function errorResponse(
  statusCode: number,
  message: string,
  origin?: string
): HandlerResponse {
  return {
    statusCode,
    headers: corsHeaders(origin),
    body: JSON.stringify({ success: false, error: message }),
  };
}

// ============================================================================
// IP-level rate limiting (in-memory guard)
// ============================================================================

const ipRateLimitMap = new Map<string, { count: number; resetAt: number }>();

function checkIpRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = ipRateLimitMap.get(ip);
  if (!entry || now > entry.resetAt) {
    ipRateLimitMap.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_IP_MS });
    return true;
  }
  if (entry.count >= RATE_LIMIT_MAX_IP) return false;
  entry.count += 1;
  return true;
}

function getClientIP(headers: Record<string, string | undefined>): string {
  return (
    (headers['x-nf-client-connection-ip'] || '').trim() ||
    ((headers['x-forwarded-for'] || '').split(',')[0] ?? '').trim() ||
    (headers['x-real-ip'] ?? 'unknown')
  );
}

// ============================================================================
// Per-pubkey rate limiting (Neon rate_limits table)
// ============================================================================

async function checkPubkeyRateLimit(
  supabase: NeonClient,
  pubkey: string
): Promise<boolean> {
  const windowStart = new Date(Date.now() - RATE_LIMIT_WINDOW_MS).toISOString();

  // Layer 2 fix (2026-08-24, C5 alignment): rate_limits columns are
  // identifier / endpoint / window_start / request_count per migration 001,
  // aggregated as one row per (identifier, endpoint, hour).
  // Previous code queried nonexistent pubkey/action/created_at columns,
  // which always errored and (combined with fail-open) disabled limiting.
  const { data, error } = await supabase
    .from('rate_limits')
    .select('request_count')
    .eq('identifier', pubkey)
    .eq('endpoint', 'register-identity')
    .gte('window_start', windowStart);

  if (error) {
    // Layer 2 fix: FAIL CLOSED on DB error. The previous fail-open posture let a
    // persistent DB fault silently disable the per-pubkey limit entirely.
    console.error('[register-identity] rate limit check error (failing closed):', error.message);
    return false;
  }

  const total = (data ?? []).reduce((sum: number, row: { request_count?: number }) => sum + (row.request_count ?? 0), 0);
  return total < RATE_LIMIT_MAX_PER_PUBKEY;
}

async function recordRateLimitEvent(
  supabase: NeonClient,
  pubkey: string,
  _ip: string
): Promise<void> {
  // C5 alignment: read-modify-write increment of the hourly aggregate row.
  // (Supabase JS has no atomic increment without an RPC; a lost update here
  // only undercounts by one within the same second — acceptable for this limit.)
  const windowStart = new Date();
  windowStart.setMinutes(0, 0, 0);
  const iso = windowStart.toISOString();

  const { data: existing } = await supabase
    .from('rate_limits')
    .select('request_count')
    .eq('identifier', pubkey)
    .eq('endpoint', 'register-identity')
    .eq('window_start', iso)
    .maybeSingle();

  if (existing) {
    await supabase
      .from('rate_limits')
      .update({ request_count: ((existing as { request_count?: number }).request_count ?? 0) + 1 })
      .eq('identifier', pubkey)
      .eq('endpoint', 'register-identity')
      .eq('window_start', iso);
  } else {
    await supabase.from('rate_limits').insert({
      identifier: pubkey,
      endpoint: 'register-identity',
      window_start: iso,
      request_count: 1,
    });
  }
}

// ============================================================================
// Per-pubkey rate limiting for the additive bot authority actions
// (WP-CLAIM-FOUNDRY-BUILD, plan 29-plan-claim-foundry-ui)
// ============================================================================

// SECURITY — plan-level verdict Condition 1 / finding SEC-CF-PLAN-01.
// checkPubkeyRateLimit above reads and records endpoint='register-identity', so
// had the new authority actions simply called it (or only recordRateLimitEvent)
// they would have been limited by the IP and shared limits alone AND would have
// consumed the caller's own NIP-05 registration budget. The three bot actions
// therefore keep their OWN per-pubkey counter row, under a distinct endpoint,
// while sharing the same threshold constants: the same limit, no new tier, and
// no interference with register/update/rotate in either direction.
const BOT_ACTION_ENDPOINT = 'register-identity:bot';

async function checkBotActionRateLimit(
  supabase: NeonClient,
  pubkey: string
): Promise<boolean> {
  const windowStart = new Date(Date.now() - RATE_LIMIT_WINDOW_MS).toISOString();
  const { data, error } = await supabase
    .from('rate_limits')
    .select('request_count')
    .eq('identifier', pubkey)
    .eq('endpoint', BOT_ACTION_ENDPOINT)
    .gte('window_start', windowStart);

  if (error) {
    // Fail closed, matching the preserved per-pubkey limit's posture.
    console.error('[register-identity] bot action rate limit check error (failing closed):', error.message);
    return false;
  }

  const total = (data ?? []).reduce(
    (sum: number, row: { request_count?: number }) => sum + (row.request_count ?? 0),
    0
  );
  return total < RATE_LIMIT_MAX_PER_PUBKEY;
}

async function recordBotActionRateLimitEvent(
  supabase: NeonClient,
  pubkey: string
): Promise<void> {
  const windowStart = new Date();
  windowStart.setMinutes(0, 0, 0);
  const iso = windowStart.toISOString();

  const { data: existing } = await supabase
    .from('rate_limits')
    .select('request_count')
    .eq('identifier', pubkey)
    .eq('endpoint', BOT_ACTION_ENDPOINT)
    .eq('window_start', iso)
    .maybeSingle();

  if (existing) {
    await supabase
      .from('rate_limits')
      .update({ request_count: ((existing as { request_count?: number }).request_count ?? 0) + 1 })
      .eq('identifier', pubkey)
      .eq('endpoint', BOT_ACTION_ENDPOINT)
      .eq('window_start', iso);
  } else {
    await supabase.from('rate_limits').insert({
      identifier: pubkey,
      endpoint: BOT_ACTION_ENDPOINT,
      window_start: iso,
      request_count: 1,
    });
  }
}

// ----------------------------------------------------------------------------
// Request-shape helpers for the three additive branches
// ----------------------------------------------------------------------------

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const HEX64_REGEX = /^[0-9a-f]{64}$/;
/** A BIP-340 signature as lowercase hex — the 128-hex `signatures` grammar (§8.3). */
const HEX128_REGEX = /^[0-9a-f]{128}$/;
/**
 * The maximum number of `relay_hints` entries a birth may carry (G4 condition 2,
 * SEC-G2-BM-52). The design publishes a grammar for EACH entry but no array bound;
 * this is a write-path payload bound, not a hashed grammar, and it is named here
 * so an operator can see the number rather than infer it. Twenty is far above any
 * real `nprofile` hint set and bounds the canonical payload the row must carry.
 */
const MAX_RELAY_HINTS = 20;
const BOT_CUSTODY_MODES = new Set(['remote_signer', 'local_signer', 'nip07']);
const BOT_ROLES = new Set(['adult', 'offspring']);
const SCHEMA_ROLES = new Set(['guardian', 'steward', 'adult', 'offspring']);

/**
 * The same expiry rule and messages as the agent_deploy block
 * (register-identity.ts:494-515), applied as a helper so the new branches reuse
 * one definition rather than drifting. agent_deploy itself is deliberately NOT
 * modified (plan §10 item 29: preserved branches unaltered).
 */
function validateDelegationExpiry(rawExpiry: unknown): { error?: string; iso?: string } {
  if (rawExpiry === undefined || rawExpiry === null) return {};
  if (typeof rawExpiry !== 'string') {
    return { error: 'expires_at must be an ISO 8601 timestamp string' };
  }
  const parsedMs = Date.parse(rawExpiry);
  if (Number.isNaN(parsedMs)) return { error: 'expires_at is not a valid date' };
  const nowMs = Date.now();
  if (parsedMs <= nowMs) return { error: 'expires_at must be in the future' };
  const TEN_YEARS_MS = 10 * 365 * 24 * 60 * 60 * 1000;
  if (parsedMs - nowMs > TEN_YEARS_MS) {
    return { error: 'expires_at may not exceed 10 years from now' };
  }
  return { iso: new Date(parsedMs).toISOString() };
}

type AuthorityOutcome = { ok: true } | { ok: false; statusCode: number; message: string };

/**
 * Caller must be an ACTIVE guardian or steward of the exact group — the same
 * query shape agent_deploy uses (register-identity.ts:524-541), including the
 * `status: 'active'` filter, so an invited row cannot authorize a bot write.
 */
async function requireActiveGuardianOrSteward(
  supabase: NeonClient,
  groupId: string,
  pubkey: string
): Promise<AuthorityOutcome> {
  const { data: membership, error: memErr } = await supabase
    .from('group_members')
    .select('role')
    .eq('group_id', groupId)
    .eq('member_pubkey', pubkey)
    .in('role', ['guardian', 'steward'])
    .eq('status', 'active')
    .maybeSingle();

  if (memErr) {
    console.error('[register-identity] DB error (bot authority check):', memErr.message);
    return { ok: false, statusCode: 500, message: 'Internal server error' };
  }
  if (!membership) {
    return {
      ok: false,
      statusCode: 403,
      message: 'Only guardians/stewards may write bot authority into a group',
    };
  }
  return { ok: true };
}

// ============================================================================
// Spawn-log write path and authority-credential construction (WP-D)
//
// Design authority: `09-design-final-engineering-lead.md` §3.3 (the two-phase
// write), §8.4 (the row/spec compositions), §8.5 (the 27-member credential) and
// §5.3 (the `not_after` clamp), as amended by `13-design-patch-engineering-lead.md`
// (the twelve-member commitment, the six `bot_authorize` issuer rules, the
// read-only prepare mode) and `18-amendment-r-wpb-1-row-version.md` (row_version
// is a COLUMN and the verifier reads it from the row).
//
// WHAT LIVES WHERE, AND WHY. The digest compositions are `src/lib/bots/spawn-log`
// and are CONSUMED here, never re-derived: this file hashes nothing itself. The
// canonicaliser is `src/lib/canonical/json` (the only module allowed to stringify
// a hashed payload) and the credential envelope is `src/lib/authority/credential`.
// What remains here is the I/O the leaf modules deliberately do not perform: the
// append protocol (read head, insert, bounded retry on `se_chain_unique`), the
// tombstone sweep, and the row → credential mapping.
// ============================================================================

/** The spawn-row contract version this writer emits (`se_row_version_current`). */
const SPAWN_ROW_VERSION = 1;
/** The credential and commitment version this writer emits (v1 has one mapping). */
const CRED_VERSION = 1;
/**
 * 3d's future-`issued_at` bound (`05:719`, carried by `13` §3.5 step 7). A value
 * at or beyond it is `commitment-malformed`. A sanity/clock-skew rule, not a
 * security boundary: the local clock is not defended against.
 */
const AUTHORITY_MAX_FUTURE_ISSUED_AT_MS = 30 * 60 * 1000;
/**
 * Bounded append retries. `se_chain_unique` is the concurrency arbiter: two
 * writers that read the same head cannot both claim it, so the loser re-reads and
 * retries against a fresh head. Exhaustion is a typed 409 that wrote nothing
 * (`09` §12.1 criterion 9).
 */
const SPAWN_APPEND_ATTEMPTS = 3;

/**
 * The five fields the `23505` completion path compares before it will finish
 * another caller's draft (`05` §7.3, C9): `role`, `parent_binding_id`,
 * `birth_depth`, `custody_mode`, `expires_at`. A mismatch is a typed 409 and no
 * event, which closes the path by which steward B could activate steward A's
 * draft with parameters nobody present requested.
 */
const BINDING_DRAFT_FIELDS = [
  'role',
  'parent_binding_id',
  'birth_depth',
  'custody_mode',
  'expires_at',
] as const;

/**
 * A typed refusal raised anywhere in a bot-authority branch and mapped to one
 * HTTP response at the branch boundary. `code` is the machine-readable reason a
 * client can branch on; `message` is the sentence a person reads.
 *
 * The codes in use are the ones the design names — `binding-not-found`,
 * `delegation-not-found`, `delegation-subject-mismatch`, `issuer-not-found`,
 * `issuer-ambiguous`, `issuer-mismatch`, `commitment-stale`,
 * `issuer-signature-invalid`, `replacement-reason-required` — plus the bunker's
 * already-published status reasons (`binding-not-active`, `expired-binding`,
 * `delegation-not-active`, `expired-delegation`) and three fail-closed codes this
 * write path needs and the design does not name: `binding-not-born` (no birth
 * event, so no `spec_hash` exists and a credential cannot be built), and
 * `spawn-chain-unverifiable` / `spawn-chain-contended` from the append protocol.
 */
class AuthorityWriteRefusal extends Error {
  readonly statusCode: number;
  readonly code: string;

  constructor(statusCode: number, code: string, message: string) {
    super(`${code}: ${message}`);
    this.name = 'AuthorityWriteRefusal';
    this.statusCode = statusCode;
    this.code = code;
  }
}

/** Raise a typed refusal. Declared `never` so call sites need no `return`. */
function refuse(statusCode: number, code: string, message: string): never {
  throw new AuthorityWriteRefusal(statusCode, code, message);
}

/**
 * Map a refusal (or an unexpected failure) to one response. A refusal returns its
 * own status and message; anything else is a 500 whose detail is logged and never
 * returned, so no internal shape leaks to the caller.
 */
function refusalResponse(error: unknown, origin?: string): HandlerResponse {
  if (error instanceof AuthorityWriteRefusal) {
    console.log('[register-identity] bot authority refusal', {
      code: error.code,
      statusCode: error.statusCode,
    });
    return errorResponse(error.statusCode, error.message, origin);
  }
  console.error(
    '[register-identity] unexpected error in a bot authority branch:',
    error instanceof Error ? error.message : String(error),
  );
  return errorResponse(500, 'Internal server error', origin);
}

/**
 * The constraint name a `23505` came from, or null when it cannot be recovered.
 *
 * RV-1 (`09` §14.3) records that PostgREST's error shape for a named constraint is
 * UNVERIFIED. That is why every caller treats `null` as "unknown duplicate" and
 * refuses conservatively instead of guessing a branch, and why the retry loop
 * only retries when the name is exactly `se_chain_unique`.
 */
function constraintOf(error: unknown): string | null {
  if (typeof error === 'object' && error !== null && 'constraint' in error) {
    const c = (error as { constraint?: unknown }).constraint;
    if (typeof c === 'string' && c.length > 0) return c;
  }
  const message =
    typeof error === 'object' && error !== null && 'message' in error
      ? String((error as { message?: unknown }).message ?? '')
      : '';
  return /constraint "([^"]+)"/.exec(message)?.[1] ?? null;
}

function errorCodeOf(error: unknown): string | null {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    const code = (error as { code?: unknown }).code;
    return typeof code === 'string' ? code : null;
  }
  return null;
}

// ----------------------------------------------------------------------------
// Row shapes this write path reads
// ----------------------------------------------------------------------------

interface BindingRow {
  readonly id: string;
  readonly group_id: string;
  readonly pubkey: string;
  readonly role: 'adult' | 'offspring';
  readonly status: 'active' | 'suspended' | 'revoked';
  readonly custody_mode: 'remote_signer' | 'local_signer' | 'nip07';
  readonly parent_binding_id: string | null;
  readonly birth_depth: number;
  readonly expires_at: string | null;
  readonly relay_hints: readonly string[] | null;
}

interface DelegationRow {
  readonly id: string;
  readonly delegator_pubkey: string;
  readonly delegatee_pubkey: string;
  readonly allowed_kinds: readonly number[] | null;
  readonly expires_at: string | null;
  readonly status: 'active' | 'revoked' | 'expired';
}

interface BirthRow {
  readonly seq: number;
  readonly row_hash: string;
  readonly spec_hash: string;
}

const BINDING_COLUMNS =
  'id, group_id, pubkey, role, status, custody_mode, parent_binding_id, birth_depth, expires_at, relay_hints';

function asBindingRow(row: unknown): BindingRow {
  return row as BindingRow;
}

function asDelegationRow(row: unknown): DelegationRow {
  return row as DelegationRow;
}

// ----------------------------------------------------------------------------
// Reads
// ----------------------------------------------------------------------------

/** The subject's binding in the exact group. 404 when there is none. */
async function loadBindingRow(
  supabase: NeonClient,
  groupId: string,
  subjectPubkey: string,
): Promise<BindingRow> {
  const { data, error } = await supabase
    .from('nostr_identity_bindings')
    .select(BINDING_COLUMNS)
    .eq('group_id', groupId)
    .eq('pubkey', subjectPubkey)
    .maybeSingle();
  if (error) {
    console.error('[register-identity] DB error (subject binding lookup):', error.message);
    refuse(500, 'binding-read-failed', 'Internal server error');
  }
  if (!data) refuse(404, 'binding-not-found', 'no binding for that subject in this group');
  return asBindingRow(data);
}

/**
 * The delegation, by `(id, group_id)` — never by id alone: a cross-tenant id must
 * not resolve (`13` §5.2). 404 when absent, with no row content in the response.
 */
async function loadDelegationRow(
  supabase: NeonClient,
  delegationId: string,
  groupId: string,
): Promise<DelegationRow> {
  const { data, error } = await supabase
    .from('delegated_authority')
    .select('id, delegator_pubkey, delegatee_pubkey, allowed_kinds, expires_at, status')
    .eq('id', delegationId)
    .eq('group_id', groupId)
    .maybeSingle();
  if (error) {
    console.error('[register-identity] DB error (delegation lookup):', error.message);
    refuse(500, 'delegation-read-failed', 'Internal server error');
  }
  if (!data) refuse(404, 'delegation-not-found', 'no delegation with that id in this group');
  return asDelegationRow(data);
}

/** The binding's one birth row, or null. A credential cannot be built without it. */
async function loadBirthRow(
  supabase: NeonClient,
  groupId: string,
  bindingId: string,
): Promise<BirthRow | null> {
  const { data, error } = await supabase
    .from('spawn_events')
    .select('seq, row_hash, spec_hash')
    .eq('group_id', groupId)
    .eq('binding_id', bindingId)
    .eq('event_type', 'birth')
    .maybeSingle();
  if (error) {
    console.error('[register-identity] DB error (birth lookup):', error.message);
    refuse(500, 'spawn-read-failed', 'Internal server error');
  }
  if (!data) return null;
  const row = data as { seq?: unknown; row_hash?: unknown; spec_hash?: unknown };
  // PostgreSQL BIGSERIAL (INT8) is returned as a string by @neondatabase/serverless.
  const seq = Number(row.seq);
  if (
    typeof row.row_hash !== 'string' ||
    typeof row.spec_hash !== 'string' ||
    !Number.isSafeInteger(seq) ||
    seq < 1
  ) {
    return null;
  }
  return { seq, row_hash: row.row_hash, spec_hash: row.spec_hash };
}

/**
 * The issuer of record for a BINDING-half commitment: `role_grants.granted_by_pubkey`
 * for the active grant on `(group_id, subject_pubkey)` — the only permitted source
 * (`13` §5.1). No other source is accepted, so the recomputation cannot name an
 * issuer the rows do not carry.
 *
 * The grantor-of-record fact does not expire, so the query filters on
 * `status = 'active'` only. `role_grants` is UNIQUE on
 * `(group_id, subject_pubkey, role)`, so two rows can exist only for two roles: if
 * their grantors agree the issuer is unambiguous, and if they differ the request
 * is refused rather than choosing.
 */
async function resolveBindingIssuer(
  supabase: NeonClient,
  groupId: string,
  subjectPubkey: string,
): Promise<string> {
  const { data, error } = await supabase
    .from('role_grants')
    .select('granted_by_pubkey')
    .eq('group_id', groupId)
    .eq('subject_pubkey', subjectPubkey)
    .eq('status', 'active');
  if (error) {
    console.error('[register-identity] DB error (issuer resolution):', error.message);
    refuse(500, 'issuer-read-failed', 'Internal server error');
  }
  const rows = (data ?? []) as Array<{ granted_by_pubkey?: unknown }>;
  const grantors = new Set<string>();
  for (const row of rows) {
    const value = row.granted_by_pubkey;
    if (typeof value === 'string' && HEX64_REGEX.test(value)) grantors.add(value);
  }
  const distinct = [...grantors].sort();
  if (distinct.length === 0) {
    refuse(409, 'issuer-not-found', 'no active role grant records an issuer for this subject');
  }
  if (distinct.length > 1) {
    refuse(
      409,
      'issuer-ambiguous',
      'more than one active role grant names a different grantor; refusing to choose an issuer',
    );
  }
  return distinct[0] as string;
}

/**
 * The `status` of every `role_grants` row for this subject in this group. At most
 * two rows can exist, because `UNIQUE (group_id, subject_pubkey, role)` (`010:290`)
 * permits one per role.
 *
 * Used by the completion path to tell three states apart that the binding row
 * alone cannot: a FINISHED bind (an active grant exists), the one post-activation
 * prefix a retry may repair (no grant row at all — SEC-G2-BM-54), and a grant that
 * exists but is not active (a retry must refuse rather than report a repair it did
 * not perform).
 */
async function readRoleGrantStatuses(
  supabase: NeonClient,
  groupId: string,
  subjectPubkey: string,
): Promise<string[]> {
  const { data, error } = await supabase
    .from('role_grants')
    .select('status')
    .eq('group_id', groupId)
    .eq('subject_pubkey', subjectPubkey);
  if (error) {
    console.error('[register-identity] DB error (role grant lookup):', error.message);
    refuse(500, 'grant-read-failed', 'Internal server error');
  }
  return ((data ?? []) as Array<{ status?: unknown }>)
    .map((row) => row.status)
    .filter((value): value is string => typeof value === 'string');
}

// ----------------------------------------------------------------------------
// Spawn append protocol and proof export
//
// The hashing is `spawn-log.ts`'s; what is here is the I/O it deliberately does
// not perform (`spawn-log.ts` header: "no database client, no clock read").
// ----------------------------------------------------------------------------

interface SpawnAppendInput {
  readonly groupId: string;
  readonly eventType: 'birth' | 'tombstone';
  readonly bindingId: string;
  readonly subjectPubkey: string;
  readonly parentPubkey: string | null;
  readonly role: 'adult' | 'offspring' | null;
  readonly spec: SpawnSpecPayload | null;
  readonly terminalStatus: 'expired' | 'revoked' | null;
  readonly delegationId: string | null;
}

/** Copy a stored column row into the shape the digests consume. */
function toSpawnRow(row: Record<string, unknown>): SpawnEventRow {
  return {
    seq: Number(row['seq']),
    binding_id: (row['binding_id'] as string | null) ?? null,
    created_at: String(row['created_at']),
    delegation_id: (row['delegation_id'] as string | null) ?? null,
    event_type: row['event_type'] as 'birth' | 'tombstone',
    group_id: String(row['group_id']),
    parent_pubkey: (row['parent_pubkey'] as string | null) ?? null,
    role: (row['role'] as 'adult' | 'offspring' | null) ?? null,
    // Read FROM THE ROW (R-WPB-1): never supplied by the caller.
    row_version: Number(row['row_version']),
    spec_hash: (row['spec_hash'] as string | null) ?? null,
    subject_pubkey: String(row['subject_pubkey']),
    terminal_status: (row['terminal_status'] as 'expired' | 'revoked' | null) ?? null,
    prev_hash: String(row['prev_hash']),
    row_hash: String(row['row_hash']),
  };
}

/** The group's chain head hash, or the genesis sentinel when the chain is empty. */
async function readChainHead(
  supabase: NeonClient,
  groupId: string,
): Promise<string> {
  const { data, error } = await supabase
    .from('spawn_events')
    .select('row_hash')
    .eq('group_id', groupId)
    .order('seq', { ascending: false })
    .limit(1);
  if (error) {
    console.error('[register-identity] DB error (spawn head lookup):', error.message);
    refuse(500, 'spawn-read-failed', 'Internal server error');
  }
  const head = ((data ?? []) as Array<{ row_hash?: unknown }>)[0];
  const hash = head?.row_hash;
  if (hash === undefined) return GENESIS_PREV_HASH;
  if (typeof hash !== 'string') {
    refuse(500, 'spawn-chain-unverifiable', 'Internal server error');
  }
  return hash;
}

/**
 * Append one row to the group's chain and return it as stored.
 *
 * The ordering rule that makes the sequence safe: the birth append is the COMMIT
 * POINT. Every prefix of `bot_bind`'s sequence leaves either nothing, an inert
 * (suspended) binding, or an inert binding plus an event — and a retry with the
 * same parameters can finish it while a retry with different parameters is
 * refused (`05` §7.3).
 */
async function appendSpawnEvent(
  supabase: NeonClient,
  input: SpawnAppendInput,
): Promise<SpawnEventRow> {
  const specHash = input.spec === null ? null : computeSpecHash(input.spec);

  for (let attempt = 0; attempt < SPAWN_APPEND_ATTEMPTS; attempt += 1) {
    const prevHash = await readChainHead(supabase, input.groupId);
    // `seq` is position, not content: it is not hashed and is replaced by the
    // database's `bigserial` after the insert.
    const draft: SpawnEventRow = {
      seq: 0,
      binding_id: input.bindingId,
      // The EXACT bytes hashed, rendered by the one published renderer (§8.3
      // rule 9). `created_at` is a text column and is never re-rendered later.
      created_at: renderTimestamp(new Date().toISOString()),
      delegation_id: input.delegationId,
      event_type: input.eventType,
      group_id: input.groupId,
      parent_pubkey: input.parentPubkey,
      role: input.role,
      row_version: SPAWN_ROW_VERSION,
      spec_hash: specHash,
      subject_pubkey: input.subjectPubkey,
      terminal_status: input.terminalStatus,
      prev_hash: prevHash,
      row_hash: '',
    };
    const rowHash = computeRowHash(draft);

    const { data, error } = await supabase
      .from('spawn_events')
      .insert({
        group_id: input.groupId,
        event_type: input.eventType,
        row_version: SPAWN_ROW_VERSION,
        binding_id: input.bindingId,
        subject_pubkey: input.subjectPubkey,
        parent_pubkey: input.parentPubkey,
        delegation_id: input.delegationId,
        role: input.role,
        spec: input.spec,
        spec_hash: specHash,
        terminal_status: input.terminalStatus,
        created_at: draft.created_at,
        prev_hash: prevHash,
        row_hash: rowHash,
      })
      .select('seq')
      .single();

    if (!error) {
      const seq = Number((data as { seq?: unknown } | null)?.seq ?? 0);
      if (!Number.isSafeInteger(seq) || seq < 1) {
        console.error('[register-identity] spawn insert returned no usable seq');
        refuse(500, 'spawn-append-failed', 'Internal server error');
      }
      return { ...draft, seq, row_hash: rowHash };
    }

    const code = errorCodeOf(error);
    const constraint = constraintOf(error);

    // The chain moved under us: re-read the head and try again. Only the exact
    // arbiter name is retried; an unknown 23505 is refused conservatively (RV-1).
    if (code === '23505' && constraint === 'se_chain_unique') continue;
    if (code === '23505' && constraint === 'se_birth_once') {
      refuse(409, 'birth-already-recorded', 'a birth event already exists for this binding');
    }
    if (code === '23505' && constraint === 'se_tombstone_once') {
      refuse(409, 'tombstone-already-recorded', 'a death is already recorded for this binding');
    }
    console.error('[register-identity] DB error (spawn append):', error.message);
    refuse(500, 'spawn-append-failed', 'Internal server error');
  }

  refuse(
    409,
    'spawn-chain-contended',
    'another writer advanced the group spawn chain on every attempt; retry the request',
  );
}

/**
 * The four birth-proof values (`05` §7.1, `09` §3.3 phase 1), exported only from a
 * chain that VERIFIES: a proof computed over an unverified chain states a position
 * in a structure nobody checked, which is worse than no proof.
 */
async function readBirthProof(
  supabase: NeonClient,
  groupId: string,
  spawnSeq: number,
): Promise<BirthProof> {
  const { data, error } = await supabase
    .from('spawn_events')
    .select('*')
    .eq('group_id', groupId)
    .order('seq', { ascending: true });
  if (error) {
    console.error('[register-identity] DB error (spawn chain read):', error.message);
    refuse(500, 'spawn-read-failed', 'Internal server error');
  }
  const rows = ((data ?? []) as Array<Record<string, unknown>>).map(toSpawnRow);
  try {
    return exportBirthProof(rows, spawnSeq);
  } catch (proofError) {
    console.error(
      '[register-identity] spawn chain did not verify after an append:',
      proofError instanceof Error ? proofError.message : String(proofError),
    );
    refuse(500, 'spawn-chain-unverifiable', 'Internal server error');
  }
}

// ----------------------------------------------------------------------------
// The tombstone sweep (05 §7.2, K3, C4)
//
// C4: a binding with no `birth` event is EXCLUDED. Between the suspended insert
// and the birth append there are at least two round trips, and a concurrent sweep
// in that window would otherwise record a death for a child being born —
// permanently, because `se_tombstone_once` prevents a correction and the trigger
// prevents deletion. The exclusion is evidence-based (no birth row), not
// time-based.
//
// K3: a `suspended` binding is SKIPPED. A suspension is reversible and a
// reinstate must not leave a permanent false death.
// ----------------------------------------------------------------------------

async function sweepTombstones(
  supabase: NeonClient,
  groupId: string,
): Promise<void> {
  const { data: bindingData, error: bindingError } = await supabase
    .from('nostr_identity_bindings')
    .select('id, pubkey, status, expires_at')
    .eq('group_id', groupId);
  if (bindingError) {
    console.error('[register-identity] DB error (sweep binding read):', bindingError.message);
    refuse(500, 'sweep-read-failed', 'Internal server error');
  }

  const { data: eventData, error: eventError } = await supabase
    .from('spawn_events')
    .select('binding_id, event_type')
    .eq('group_id', groupId)
    .in('event_type', ['birth', 'tombstone']);
  if (eventError) {
    console.error('[register-identity] DB error (sweep event read):', eventError.message);
    refuse(500, 'sweep-read-failed', 'Internal server error');
  }

  const born = new Set<string>();
  const dead = new Set<string>();
  for (const row of (eventData ?? []) as Array<{ binding_id?: unknown; event_type?: unknown }>) {
    if (typeof row.binding_id !== 'string') continue;
    if (row.event_type === 'birth') born.add(row.binding_id);
    if (row.event_type === 'tombstone') dead.add(row.binding_id);
  }

  const now = Date.now();
  for (const raw of (bindingData ?? []) as Array<Record<string, unknown>>) {
    const bindingId = raw['id'];
    const status = raw['status'];
    const expiresAt = raw['expires_at'];
    const subjectPubkey = raw['pubkey'];
    if (typeof bindingId !== 'string' || typeof subjectPubkey !== 'string') continue;
    if (!born.has(bindingId) || dead.has(bindingId)) continue;

    let terminal: 'expired' | 'revoked' | null = null;
    if (status === 'revoked') {
      terminal = 'revoked';
    } else if (status === 'suspended') {
      // K3: a suspension is not a death.
      continue;
    } else if (typeof expiresAt === 'string') {
      const expiryMs = Date.parse(expiresAt);
      if (!Number.isNaN(expiryMs) && expiryMs <= now) terminal = 'expired';
    }
    if (terminal === null) continue;

    await appendSpawnEvent(supabase, {
      groupId,
      eventType: 'tombstone',
      bindingId,
      subjectPubkey,
      parentPubkey: null,
      role: null,
      spec: null,
      terminalStatus: terminal,
      delegationId: null,
    });
  }
}

// ----------------------------------------------------------------------------
// The completion path for an interrupted birth (05 §7.3, C9; 05 Q1)
//
// Two shapes are recoverable and nothing else is:
//   (a) a SUSPENDED binding with no birth event — the request died between step 1
//       and step 2;
//   (b) a SUSPENDED binding with a birth event — the request died between step 2
//       and step 3 (the "inert row plus an event" prefix).
// In both cases the retry must present the SAME five parameters. A different
// caller with different parameters is refused with a typed 409 and no event,
// which closes the path by which steward B could activate steward A's draft.
// ----------------------------------------------------------------------------

interface BindingDraftRequest {
  readonly role: 'adult' | 'offspring';
  readonly parentBindingId: string | null;
  readonly birthDepth: number;
  readonly custodyMode: 'remote_signer' | 'local_signer' | 'nip07';
  readonly expiresAt: string | null;
}

/**
 * Render an expiry for comparison, or return it unchanged when it cannot be
 * rendered. The second case is deliberate: an unrenderable stored value must
 * produce a MISMATCH (a truthful 409) rather than an exception that becomes a 500.
 */
function comparableExpiry(value: string | null): string {
  if (value === null) return '';
  try {
    return renderTimestamp(value);
  } catch {
    return value;
  }
}

async function completeBindingDraft(
  supabase: NeonClient,
  input: {
    readonly groupId: string;
    readonly subjectPubkey: string;
    readonly parentPubkey: string | null;
    readonly spec: SpawnSpecPayload;
    readonly request: BindingDraftRequest;
  },
): Promise<{ binding: BindingRow; birth: BirthRow }> {
  const { data, error } = await supabase
    .from('nostr_identity_bindings')
    .select(BINDING_COLUMNS)
    .eq('group_id', input.groupId)
    .eq('pubkey', input.subjectPubkey)
    .maybeSingle();
  if (error) {
    console.error('[register-identity] DB error (draft binding lookup):', error.message);
    refuse(500, 'binding-read-failed', 'Internal server error');
  }
  if (!data) {
    // The insert said "duplicate" and the row cannot now be read: refusing is the
    // only truthful answer, and it names the same conflict the caller saw before.
    refuse(409, 'binding-conflict', 'This pubkey is already bound in this group');
  }
  const stored = asBindingRow(data);

  // The five-field comparison of C9 (`05` §7.3). It runs for EVERY stored row,
  // including an active one: repairing a post-activation prefix below must not be
  // a way to "complete" a binding with parameters nobody requested. `birth_depth`
  // is included because it is derived from the parent row: a draft whose depth no
  // longer agrees with its parent is not the same birth.
  const storedValues: Record<string, string> = {
    role: stored.role,
    parent_binding_id: stored.parent_binding_id ?? '',
    birth_depth: String(stored.birth_depth),
    custody_mode: stored.custody_mode,
    expires_at: comparableExpiry(stored.expires_at),
  };
  const requestValues: Record<string, string> = {
    role: input.request.role,
    parent_binding_id: input.request.parentBindingId ?? '',
    birth_depth: String(input.request.birthDepth),
    custody_mode: input.request.custodyMode,
    expires_at: comparableExpiry(input.request.expiresAt),
  };
  const mismatched = BINDING_DRAFT_FIELDS.filter(
    (field) => storedValues[field] !== requestValues[field],
  );

  if (stored.status === 'active') {
    // A COMPLETED bind is still a conflict, and so is a matching retry with
    // different parameters. Two states are handled explicitly rather than left
    // for somebody to discover (SEC-G2-BM-54, Q1's remaining prefix):
    //
    //   (c) active + birth + NO active grant — the grant insert failed after the
    //       activation. This retry repairs it: the shared grant insert below is
    //       idempotent and writes the missing row, with THIS caller as grantor.
    //   (d) active + birth + an active grant — the bind is finished, and a repeat
    //       is a conflict. `05` §7.3 answers a duplicate that has a birth event
    //       with 409; a proof export that failed after such a bind is recovered by
    //       the operator procedure named in the 500 body (`spawn-proof-unavailable`)
    //       and in `20-birth-sequence-order-wpf.md`, never by re-running the bind.
    if (mismatched.length > 0) {
      refuse(409, 'binding-conflict', 'This pubkey is already bound in this group');
    }
    const existingBirth = await loadBirthRow(supabase, input.groupId, stored.id);
    if (existingBirth === null) {
      // Active without a birth is unreachable through this sequence — activation
      // follows a successful append in both paths. Fail closed rather than write a
      // grant for a row the chain does not record.
      refuse(409, 'binding-conflict', 'This pubkey is already bound in this group');
    }
    const grantStatuses = await readRoleGrantStatuses(supabase, input.groupId, input.subjectPubkey);
    if (grantStatuses.includes('active')) {
      refuse(409, 'binding-conflict', 'This pubkey is already bound in this group');
    }
    if (grantStatuses.length > 0) {
      // A grant row exists but none is active. Reactivating authority is an
      // operator action, never a side effect of retrying a bind.
      refuse(
        409,
        'grant-not-active',
        `the role grant for this subject is ${grantStatuses.join(
          ', ',
        )}, so the interrupted birth cannot be completed by a retry; an operator must reactivate the grant`,
      );
    }
    return { binding: stored, birth: existingBirth };
  }

  if (stored.status !== 'suspended') {
    refuse(
      409,
      'binding-conflict',
      `an existing ${stored.status} binding for this pubkey cannot be completed`,
    );
  }

  if (mismatched.length > 0) {
    refuse(
      409,
      'binding-draft-mismatch',
      `an incomplete binding for this pubkey already exists with different parameters (${mismatched.join(
        ', ',
      )}); refusing to complete it`,
    );
  }

  let birth = await loadBirthRow(supabase, input.groupId, stored.id);
  if (birth === null) {
    const appended = await appendSpawnEvent(supabase, {
      groupId: input.groupId,
      eventType: 'birth',
      bindingId: stored.id,
      subjectPubkey: input.subjectPubkey,
      parentPubkey: input.parentPubkey,
      role: input.request.role,
      spec: input.spec,
      terminalStatus: null,
      delegationId: null,
    });
    birth = {
      seq: appended.seq,
      row_hash: appended.row_hash,
      spec_hash: appended.spec_hash as string,
    };
  }

  const { error: activateErr } = await supabase
    .from('nostr_identity_bindings')
    .update({ status: 'active' })
    .eq('id', stored.id)
    .eq('group_id', input.groupId);
  if (activateErr) {
    console.error('[register-identity] DB error (draft binding activation):', activateErr.message);
    refuse(500, 'binding-activation-failed', 'Internal server error');
  }

  return { binding: { ...stored, status: 'active' }, birth };
}

// ----------------------------------------------------------------------------
// The credential and its commitment
// ----------------------------------------------------------------------------
/**
 * `not_after = min(issued_at + W, binding_expires_at, deleg_expires_at)` — the
 * clamp of §5.3. A null death date does not participate, and the ten-year term of
 * the superseded `05` is gone: it could never be the minimum.
 */
function notAfterFor(
  issuedAt: string,
  bindingExpiresAt: string | null,
  delegationExpiresAt: string | null,
): string {
  let clamp = Date.parse(issuedAt) + AUTHORITY_WINDOW_MS;
  if (bindingExpiresAt !== null) clamp = Math.min(clamp, Date.parse(bindingExpiresAt));
  if (delegationExpiresAt !== null) clamp = Math.min(clamp, Date.parse(delegationExpiresAt));
  return new Date(clamp).toISOString();
}

interface CredentialInput {
  readonly binding: BindingRow;
  readonly delegation: DelegationRow | null;
  readonly birth: BirthRow;
  readonly issuedAt: string;
  /** The issuer arm. Null on phase 1 / prepare: no signature exists yet. */
  readonly issuer: { readonly pubkey: string; readonly signature: string } | null;
}

/**
 * Assemble the twenty-seven members (§8.5) from the rows.
 *
 * The three all-or-none invariants (`13` §6.1) are satisfied by construction: the
 * delegation quartet is either all four row values or all four nulls, and the
 * issuer arm is set only at mint, where both halves are assigned together. Every
 * `seam_*` is null in `cred_version: 1`, and no `nip26_*` value is accepted from
 * any caller — the token refusal stays intact, so every credential this path mints
 * is at most `issuer-bound`.
 */
function buildAuthorityCredential(input: CredentialInput): AuthorityCredential {
  const bindingExpiresAt =
    input.binding.expires_at === null ? null : renderTimestamp(input.binding.expires_at);
  const delegation = input.delegation;
  const delegExpiresAt =
    delegation === null || delegation.expires_at === null
      ? null
      : renderTimestamp(delegation.expires_at);

  return {
    birth_row_hash: input.birth.row_hash,
    binding_birth_depth: input.binding.birth_depth,
    binding_expires_at: bindingExpiresAt,
    binding_ref: input.binding.id,
    binding_status: input.binding.status,
    cred_version: CRED_VERSION,
    deleg_allowed_kinds: delegation === null ? null : [...(delegation.allowed_kinds ?? [])],
    deleg_expires_at: delegExpiresAt,
    deleg_ref: delegation === null ? null : delegation.id,
    deleg_status: delegation === null ? null : delegation.status,
    group_id: input.binding.group_id,
    issued_at: input.issuedAt,
    issuer_pubkey: input.issuer === null ? null : input.issuer.pubkey,
    issuer_signature: input.issuer === null ? null : input.issuer.signature,
    // The token refusal is NOT reversed by this change-group: no write path
    // accepts, stores, parses or trusts a delegation token, so the NIP-26 arm is
    // null and `delegated` remains unreachable (`09` §3.6).
    nip26_conditions: null,
    nip26_delegator_pubkey: null,
    nip26_signature: null,
    not_after: notAfterFor(input.issuedAt, bindingExpiresAt, delegExpiresAt),
    role: input.binding.role,
    seam_anchor: null,
    seam_card_ref: null,
    seam_ceremony: null,
    seam_circle: null,
    seam_share_commitment: null,
    spec_hash: input.birth.spec_hash,
    subject_pubkey: input.binding.pubkey,
    value_mandate_ref: null,
  };
}

/** The ten-member birth spec (§8.4), closed: no key outside this literal exists. */
function buildBirthSpec(input: {
  readonly groupId: string;
  readonly subjectPubkey: string;
  readonly role: 'adult' | 'offspring';
  readonly custodyMode: 'remote_signer' | 'local_signer' | 'nip07';
  readonly birthDepth: number;
  readonly parentBindingId: string | null;
  readonly expiresAt: string | null;
  readonly relayHints: readonly string[];
}): SpawnSpecPayload {
  return {
    birth_depth: input.birthDepth,
    custody_mode: input.custodyMode,
    // No delegation exists at birth; the kind list is recorded when one is made.
    delegation_allowed_kinds: [],
    expires_at: input.expiresAt === null ? null : renderTimestamp(input.expiresAt),
    group_id: input.groupId,
    parent_binding_id: input.parentBindingId,
    relay_hints: [...input.relayHints],
    role: input.role,
    spec_version: SPAWN_ROW_VERSION,
    subject_pubkey: input.subjectPubkey,
  };
}

/** BIP-340 verification over the 32-byte commitment digest (§3.2). */
function verifyIssuerSignature(
  digestHex: string,
  signatureHex: string,
  pubkeyHex: string,
): boolean {
  try {
    return schnorr.verify(hexToBytes(signatureHex), hexToBytes(digestHex), hexToBytes(pubkeyHex));
  } catch {
    return false;
  }
}

/**
 * The phase-1 / prepare response body: the commitment, its digest, the version and
 * the `issued_at` the issuer must sign. NO credential is returned, because none
 * exists until a signature does (`09` §3.3 phase 1).
 */
function commitmentResponse(
  issuedAt: string,
  credential: AuthorityCredential,
  mode: 'commitment' | 'prepare',
): Record<string, unknown> {
  const body: Record<string, unknown> = {
    success: true,
    commitment: buildCommitment(credential),
    commitment_digest: commitmentDigest(credential),
    commitment_version: CRED_VERSION,
    issued_at: issuedAt,
  };
  if (mode === 'prepare') body['mode'] = 'prepare';
  return body;
}

// ============================================================================
// Username validation
// ============================================================================

function validateUsername(name: string): string | null {
  if (!name) return 'Username is required';
  if (name.length < MIN_USERNAME_LENGTH) {
    return `Username must be at least ${MIN_USERNAME_LENGTH} characters`;
  }
  if (name.length > MAX_USERNAME_LENGTH) {
    return `Username must be at most ${MAX_USERNAME_LENGTH} characters`;
  }
  if (!USERNAME_REGEX.test(name)) {
    return 'Username must be lowercase alphanumeric with hyphens or underscores only';
  }
  const reserved = ['admin', 'root', 'satnam', 'support', 'help', 'system', 'nostr', 'bitcoin', 'api', 'www'];
  if (reserved.includes(name.toLowerCase())) {
    return 'This username is reserved';
  }
  return null;
}

// ============================================================================
// Handler
// ============================================================================

export const handler: Handler = async (event): Promise<HandlerResponse> => {
  const requestOrigin = event.headers?.origin || event.headers?.Origin;
  const clientIP = getClientIP(event.headers as Record<string, string | undefined>);

  console.log('[register-identity] request', {
    method: event.httpMethod,
    ip: clientIP,
    timestamp: new Date().toISOString(),
  });

  // CORS preflight
  if (event.httpMethod === 'OPTIONS') {
    return {
      statusCode: 204,
      headers: corsHeaders(requestOrigin),
      body: '',
    };
  }

  if (event.httpMethod !== 'POST') {
    return errorResponse(405, 'Method not allowed', requestOrigin);
  }

  // IP rate limit (fast path before NIP-98 verification)
  if (!checkIpRateLimit(clientIP)) {
    return errorResponse(429, 'Rate limit exceeded. Try again in a minute.', requestOrigin);
  }

  // Shared cross-instance tier (A-2 / founder W2.1): fail-open on store
  // outage per _lib/rate-limit.ts policy (defense-in-depth control).
  const sharedLimit = await enforceSharedRateLimit(
    createNeonRateLimitStore(),
    clientIP,
    { endpoint: 'register-identity', limit: RATE_LIMIT_MAX_IP, windowMs: RATE_LIMIT_WINDOW_IP_MS },
  );
  if (!sharedLimit.allowed) {
    return {
      statusCode: 429,
      headers: { ...corsHeaders(requestOrigin), 'Retry-After': String(sharedLimit.retryAfterSec), 'Cache-Control': 'no-store' },
      body: JSON.stringify({ success: false, error: 'Rate limit exceeded. Try again in a minute.' }),
    };
  }

  // ── NIP-98 Authentication (MUST be called before any business logic — S10) ──
  const authHeader = event.headers?.authorization || event.headers?.Authorization;
  const requestUrl = `https://${event.headers?.host || DEFAULT_ROOT_DOMAIN}/.netlify/functions/register-identity`;
  const rawBody = event.body
    ? event.isBase64Encoded
      ? Buffer.from(event.body, 'base64').toString('utf8')
      : event.body
    : '';
  const bodyBytes = rawBody ? new TextEncoder().encode(rawBody) : undefined;

  const authOutcome = verifyNip98(authHeader, requestUrl, 'POST', bodyBytes);
  if (!authOutcome.authenticated) {
    console.log('[register-identity] auth failed:', authOutcome.reason);
    return errorResponse(401, `Unauthorized: ${authOutcome.reason}`, requestOrigin);
  }

  const pubkey = authOutcome.pubkey;

  // Supabase client needed by every action branch below.
  const supabase = getSupabase();

  // ── NIP-98 replay dedupe (H-2 fix, 2026-08-25; split policy per founder
  //    Decision 2): mutating endpoint → FAIL-CLOSED. Store outage = 503 so a
  //    captured token never gets an untracked execution here. ──
  if (authOutcome.eventId) {
    const replay = await checkAndRecordAuthEvent(
      createNeonReplayStore(supabase as unknown as NeonReplayClient),
      authOutcome.eventId,
      { outagePolicy: 'fail-closed' },
    );
    if (!replay.allowed) {
      if (replay.reason === 'store_unavailable') {
        return {
          statusCode: 503,
          headers: { ...corsHeaders(requestOrigin), 'Retry-After': '30', 'Cache-Control': 'no-store' },
          body: JSON.stringify({ success: false, error: 'Replay protection store unavailable; retry shortly' }),
        };
      }
      return errorResponse(401, 'Unauthorized: replay_detected', requestOrigin);
    }
  }

  // ── Parse + validate request body (action-routed per plan CR-A/CR-H) ──
  // Layer 2: action routing keeps the ≤8-function ceiling (S9). Supported:
  //   register (default) — new NIP-05 identity
  //   update             — change lud16 / reactivate on an owned username
  //   rotate             — CR-H: move an owned record to a successor pubkey
  let body: { action?: string; username?: string; lud16?: string };
  try {
    body = JSON.parse(rawBody || '{}');
  } catch {
    return errorResponse(400, 'Invalid JSON body', requestOrigin);
  }

  const action = (body.action || 'register').toLowerCase();
  // Layer 2 action allowlist. `bot_authorize` is the TENTH string and is the one
  // addition WP-D makes: S9 counts FILES at the top level of `netlify/functions`,
  // and an action inside this file adds none — this is the sanctioned extension
  // mechanism (`09` §3.3).
  if (!['register', 'update', 'rotate', 'group_create', 'member_consent', 'agent_deploy',
       'bot_bind', 'bot_delegate', 'bot_authorize', 'bot_approval_policy'].includes(action)) {
    return errorResponse(400, `Unsupported action: ${action}`, requestOrigin);
  }

  // ── Action routing: CR-I Layer 2 — group creation with batch provisioning ──
  if (action === 'group_create') {
    const gb = body as {
      charter?: string;
      role?: string;
      members?: Array<{ pubkey?: string; role?: string }>;
    };
    const charter = (gb.charter ?? '').trim();
    if (charter.length < 3 || charter.length > 2000) {
      return errorResponse(400, 'charter must be 3–2000 characters', requestOrigin);
    }
    const creatorRole = ['guardian', 'steward'].includes(gb.role ?? '')
      ? (gb.role as string)
      : 'guardian';

    // Validate members before any write; cap batch at 50 per call.
    const members = (gb.members ?? []).slice(0, 50);
    for (const m of members) {
      if (!m.pubkey || !/^[0-9a-f]{64}$/.test(m.pubkey)) {
        return errorResponse(400, 'each member needs a valid 64-hex pubkey', requestOrigin);
      }
      if (!['guardian', 'steward', 'adult', 'offspring'].includes(m.role ?? '')) {
        return errorResponse(400, 'member roles must be guardian/steward/adult/offspring', requestOrigin);
      }
    }

    const { data: group, error: gErr } = await supabase
      .from('groups')
      .insert({ charter, created_by_pubkey: pubkey })
      .select('id')
      .single();
    if (gErr || !group) {
      console.error('[register-identity] DB error (group insert):', gErr?.message);
      return errorResponse(500, 'Internal server error', requestOrigin);
    }
    const groupId = (group as { id: string }).id;

    // Creator joins with their chosen role (consenting by the act of
    // creation); batch-provisioned members are recorded as 'invited' —
    // M-1 / W2-2 fix: provisioned rows must never masquerade as consenting
    // members until each pubkey calls member_consent under its own key.
    const rows = [
      { group_id: groupId, member_pubkey: pubkey, role: creatorRole, status: 'active' },
      ...members.map((m) => ({
        group_id: groupId,
        member_pubkey: m.pubkey!,
        role: m.role!,
        invited_by_pubkey: pubkey,
        status: 'invited',
      })),
    ];
    // Deduplicate with EXPLICIT creator precedence (N-4 fix): the creator row
    // is seeded FIRST and first-set wins, so a provisioned duplicate of the
    // creator can never downgrade the active row. (Map.set alone is
    // last-write-wins, which previously did exactly that.)
    const unique = new Map<string, string>();
    for (const r of rows) {
      const k = `${r.member_pubkey}:${r.role}`;
      if (!unique.has(k)) unique.set(k, JSON.stringify(r));
    }
    const { error: mErr } = await supabase
      .from('group_members')
      .insert([...unique.values()].map((r) => JSON.parse(r)));
    if (mErr) {
      console.error('[register-identity] DB error (member insert):', mErr.message);
      return errorResponse(500, 'Internal server error', requestOrigin);
    }

    const invitedCount = members.filter((m) => m.pubkey !== pubkey).length;
    await recordRateLimitEvent(supabase, pubkey, clientIP);
    return {
      statusCode: 201,
      headers: { ...corsHeaders(requestOrigin), 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
      body: JSON.stringify({
        success: true,
        group_id: groupId,
        member_count: unique.size,
        invited_count: invitedCount,
      }),
    };
  }

  // ── Action routing: M-1 / W2-2 — member consent ──
  // The authenticating key IS the consenting member (NIP-98 verified above);
  // flips that member's invited row to active. Idempotent for active rows.
  if (action === 'member_consent') {
    const cb = body as { group_id?: string };
    const consentGroupId = cb.group_id;
    if (!consentGroupId || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(consentGroupId)) {
      return errorResponse(400, 'group_id must be a valid uuid', requestOrigin);
    }

    const { data: membership, error: memErr } = await supabase
      .from('group_members')
      .select('status')
      .eq('group_id', consentGroupId)
      .eq('member_pubkey', pubkey)
      .maybeSingle();

    if (memErr) {
      console.error('[register-identity] DB error (consent lookup):', memErr.message);
      return errorResponse(500, 'Internal server error', requestOrigin);
    }
    if (!membership) {
      // Fail closed without revealing group existence details.
      return errorResponse(403, 'Not provisioned for this group', requestOrigin);
    }

    if ((membership as { status?: string }).status !== 'active') {
      const { error: upErr } = await supabase
        .from('group_members')
        .update({ status: 'active' })
        .eq('group_id', consentGroupId)
        .eq('member_pubkey', pubkey);
      if (upErr) {
        console.error('[register-identity] DB error (consent update):', upErr.message);
        return errorResponse(500, 'Internal server error', requestOrigin);
      }
    }

    await recordRateLimitEvent(supabase, pubkey, clientIP);
    return {
      statusCode: 200,
      headers: { ...corsHeaders(requestOrigin), 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
      body: JSON.stringify({ success: true, group_id: consentGroupId, status: 'active' }),
    };
  }

  // ── Action routing: CR-I Layer 2 — agent deployment with guardrails ──
  if (action === 'agent_deploy') {
    const ab = body as {
      agent_pubkey?: string;
      name?: string;
      description?: string;
      spend_policy?: Record<string, unknown>;
    };
    if (!ab.agent_pubkey || !/^[0-9a-f]{64}$/.test(ab.agent_pubkey)) {
      return errorResponse(400, 'agent_pubkey must be 64 hex chars', requestOrigin);
    }
    if (!ab.name || ab.name.length > 100) {
      return errorResponse(400, 'agent name required (≤100 chars)', requestOrigin);
    }

    // M-3 / W2-4 fix (2026-08-25): validate delegation_expires_at BEFORE any
    // DB write (an invalid expiry must not leave an orphan personal group).
    // Must be a parseable ISO date, in the future, within a 10-year horizon.
    let expiresAt: string | null = null;
    {
      const rawExpiry = ab.spend_policy?.delegation_expires_at;
      if (rawExpiry !== undefined && rawExpiry !== null) {
        if (typeof rawExpiry !== 'string') {
          return errorResponse(400, 'delegation_expires_at must be an ISO 8601 timestamp string', requestOrigin);
        }
        const parsedMs = Date.parse(rawExpiry);
        if (Number.isNaN(parsedMs)) {
          return errorResponse(400, 'delegation_expires_at is not a valid date', requestOrigin);
        }
        const nowMs = Date.now();
        if (parsedMs <= nowMs) {
          return errorResponse(400, 'delegation_expires_at must be in the future', requestOrigin);
        }
        const TEN_YEARS_MS = 10 * 365 * 24 * 60 * 60 * 1000;
        if (parsedMs - nowMs > TEN_YEARS_MS) {
          return errorResponse(400, 'delegation_expires_at may not exceed 10 years from now', requestOrigin);
        }
        expiresAt = new Date(parsedMs).toISOString();
      }
    }

    // Deployer must be Guardian or Steward of an active group.
    const deployerGroup = (body as { group_id?: string }).group_id;
    let groupId = deployerGroup;
    if (groupId) {
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(groupId)) {
        return errorResponse(400, 'invalid group_id format', requestOrigin);
      }
      const { data: membership, error: memErr } = await supabase
        .from('group_members')
        .select('role')
        .eq('group_id', groupId)
        .eq('member_pubkey', pubkey)
        .in('role', ['guardian', 'steward'])
        // N-1 fix: deploy authority requires CONSENTED membership. An
        // unconsented 'invited' guardian/steward row must not grant it —
        // per migration 006's contract ("treat invited as non-member").
        .eq('status', 'active')
        .maybeSingle();
      if (memErr) {
        console.error('[register-identity] DB error (deployer role check):', memErr.message);
        return errorResponse(500, 'Internal server error', requestOrigin);
      }
      if (!membership) {
        return errorResponse(403, 'Only guardians/stewards may deploy agents into a group', requestOrigin);
      }
    } else {
      // Personal agent: create a single-member group owned by the deployer.
      // N-2 fix: the owner row is implicitly consenting (creator-consent-by-
      // creation, same principle as group_create) — write status 'active'
      // instead of inheriting the column DEFAULT 'invited'.
      const { data: personal, error: pgErr } = await supabase
        .from('groups')
        .insert({ charter: `Personal agents of ${pubkey.slice(0, 12)}…`, created_by_pubkey: pubkey })
        .select('id')
        .single();
      if (pgErr || !personal) {
        console.error('[register-identity] DB error (personal group insert):', pgErr?.message);
        return errorResponse(500, 'Internal server error', requestOrigin);
      }
      groupId = (personal as { id: string }).id;
      await supabase
        .from('group_members')
        .insert({ group_id: groupId, member_pubkey: pubkey, role: 'guardian', status: 'active' });
    }

    // Guardrails: conservative defaults; delegation expires by default.
    const policy = ab.spend_policy ?? {};
    const maxSingle = Math.max(1, Number(policy.max_single_spend_msats ?? 100_000)); // 100 sats default
    const daily = Math.max(maxSingle, Number(policy.daily_limit_msats ?? 500_000));
    const approval = Math.max(daily, Number(policy.approval_threshold_msats ?? daily));

    const { data: profile, error: apErr } = await supabase
      .from('agent_profiles')
      .insert({
        group_id: groupId,
        agent_pubkey: ab.agent_pubkey,
        name: ab.name,
        ...(ab.description ? { description: ab.description } : {}),
        created_by_pubkey: pubkey,
      })
      .select('id')
      .single();
    if (apErr || !profile) {
      console.error('[register-identity] DB error (agent insert):', apErr?.message);
      return errorResponse(500, 'Internal server error', requestOrigin);
    }
    const profileId = (profile as { id: string }).id;

    const { error: spErr } = await supabase.from('agent_spend_policies').insert({
      agent_profile_id: profileId,
      max_single_spend_msats: maxSingle,
      daily_limit_msats: daily,
      weekly_limit_msats: Math.max(daily, Number(policy.weekly_limit_msats ?? daily * 5)),
      approval_threshold_msats: approval,
      allowed_kinds: Array.isArray(policy.allowed_kinds) ? policy.allowed_kinds.map(String).map(String) : [],
      allowed_rails: Array.isArray(policy.allowed_rails) ? policy.allowed_rails.map(String) : [],
      allowed_mints: Array.isArray(policy.allowed_mints) ? policy.allowed_mints.map(String) : [],
      ...(expiresAt ? { delegation_expires_at: expiresAt } : {}),
    });
    if (spErr) {
      console.error('[register-identity] DB error (spend policy insert):', spErr.message);
      return errorResponse(500, 'Internal server error', requestOrigin);
    }

    // Delegation constraints default to least privilege.
    await supabase.from('agent_delegation_constraints').insert({
      agent_profile_id: profileId,
      can_invite_members: false,
      can_create_agents: false,
      can_modify_spend_policy: false,
      can_rotate_keys: false,
      max_delegation_depth: 1,
    });

    await recordRateLimitEvent(supabase, pubkey, clientIP);
    return {
      statusCode: 201,
      headers: { ...corsHeaders(requestOrigin), 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
      body: JSON.stringify({ success: true, agent_profile_id: profileId, group_id: groupId }),
    };
  }

  // ── Action routing: CR-Claim/Foundry — bot identity binding (010) ──
  // Additive to the six preserved actions: nothing above this line changes and
  // nothing in the shared preamble is altered. Authority is scoped by group_id
  // and requires an ACTIVE guardian/steward of that exact group.
  //
  // WP-D: the write is now the four-step birth sequence of `09` §3.3 / `05` §7.1 —
  // insert the binding SUSPENDED, append the birth event (the COMMIT POINT), flip
  // to active, insert the role grant — and the response carries the four birth
  // proof values plus the issuer commitment. Every prefix of that sequence leaves
  // either nothing, an inert row, or an inert row plus an event; the `23505`
  // completion path compares the stored draft against the request on five fields
  // and refuses a mismatch with a typed 409 (`05` §7.3, C9).
  if (action === 'bot_bind') {
    // SECURITY — plan-level verdict Condition 1 (finding SEC-CF-PLAN-01): the
    // authority-writing actions carry their OWN per-pubkey limit, so they are
    // not limited by the IP/shared tiers alone, and they do not consume the
    // caller's NIP-05 registration budget (endpoint='register-identity:bot').
    if (!(await checkBotActionRateLimit(supabase, pubkey))) {
      return errorResponse(429, 'Rate limit exceeded: max 10 bot actions per hour per identity.', requestOrigin);
    }

    const bb = body as {
      group_id?: string;
      bot_pubkey?: string;
      custody_mode?: string;
      role?: string;
      parent_binding_id?: string;
      expires_at?: unknown;
      nprofile?: string;
      relay_hints?: string[];
    };

    try {
      if (!bb.group_id || !UUID_REGEX.test(bb.group_id)) {
        return errorResponse(400, 'group_id must be a valid uuid', requestOrigin);
      }
      if (!bb.bot_pubkey || !HEX64_REGEX.test(bb.bot_pubkey)) {
        return errorResponse(400, 'bot_pubkey must be 64 hex chars', requestOrigin);
      }
      if (!bb.custody_mode || !BOT_CUSTODY_MODES.has(bb.custody_mode)) {
        return errorResponse(400, 'custody_mode must be one of remote_signer/local_signer/nip07', requestOrigin);
      }
      if (!bb.role || !BOT_ROLES.has(bb.role)) {
        // guardian/steward are HUMAN custody roles; a bot identity is never bound
        // to one in this flow.
        return errorResponse(400, 'role must be adult or offspring', requestOrigin);
      }
      // The lineage PRESENCE rules are shape checks, so they run before any read
      // and before the expiry rule — which keeps the message a caller sees the
      // same one this branch has always produced for a missing parent.
      if (bb.role === 'offspring' && (!bb.parent_binding_id || !UUID_REGEX.test(bb.parent_binding_id))) {
        return errorResponse(400, 'offspring requires a parent_binding_id uuid', requestOrigin);
      }
      if (bb.role === 'adult' && bb.parent_binding_id) {
        return errorResponse(400, 'an adult binding must not carry a parent_binding_id', requestOrigin);
      }
      if (bb.nprofile && /nsec1/i.test(bb.nprofile)) {
        return errorResponse(400, 'nprofile must not contain an nsec1 key', requestOrigin);
      }
      // G4 condition 2 (SEC-G2-BM-52). This check used the lenient client pattern
      // `/^wss:\/\/[^\s]+$/i`, which admitted two values the write path cannot
      // store: a hint with a C0 control character or over 2048 characters passed
      // here, the binding row was inserted, and `computeSpecHash` then threw inside
      // `appendSpawnEvent` — a 500 AFTER a write; and an upper-case `WSS://` hint
      // passed here but was refused by the database's case-sensitive `^wss://`
      // CHECK (`010:178`), so the insert itself failed and the caller saw a 500.
      // The validation now uses the hasher's OWN published grammar object
      // (`RELAY_URL`, `src/lib/canonical/json.ts` §8.3), before any read or write,
      // so both classes are a typed 400 that leaves no row and no birth event.
      if (bb.relay_hints !== undefined) {
        if (!Array.isArray(bb.relay_hints)) {
          return errorResponse(400, 'relay_hints must be an array of wss:// relay URLs', requestOrigin);
        }
        if (bb.relay_hints.length > MAX_RELAY_HINTS) {
          return errorResponse(
            400,
            `relay_hints must contain at most ${MAX_RELAY_HINTS} entries`,
            requestOrigin,
          );
        }
        const badHint = bb.relay_hints.some((h) => typeof h !== 'string' || !RELAY_URL.test(h));
        if (badHint) {
          return errorResponse(
            400,
            'relay_hints must all be wss:// relay URLs of printable ASCII, 1–2048 characters each, with a lowercase scheme',
            requestOrigin,
          );
        }
      }

      const bindAuthority = await requireActiveGuardianOrSteward(supabase, bb.group_id, pubkey);
      if (!bindAuthority.ok) {
        return errorResponse(bindAuthority.statusCode, bindAuthority.message, requestOrigin);
      }

      // Lineage is SERVER-COMPUTED. An adult is a root binding (depth 0, no
      // parent). An offspring needs a parent in the SAME group, and a parent that
      // is not itself an offspring. Any client-supplied depth is ignored.
      let birthDepth = 0;
      let parentBindingId: string | null = null;
      let parentPubkey: string | null = null;
      if (bb.role === 'offspring') {
        const { data: parentBinding, error: parentErr } = await supabase
          .from('nostr_identity_bindings')
          .select('id, role, birth_depth, pubkey')
          .eq('id', bb.parent_binding_id as string)
          .eq('group_id', bb.group_id)
          .maybeSingle();
        if (parentErr) {
          console.error('[register-identity] DB error (parent binding lookup):', parentErr.message);
          return errorResponse(500, 'Internal server error', requestOrigin);
        }
        if (!parentBinding) {
          return errorResponse(400, 'parent_binding_id does not exist in this group', requestOrigin);
        }
        if ((parentBinding as { role?: string }).role === 'offspring') {
          return errorResponse(400, 'an offspring binding cannot create another offspring', requestOrigin);
        }
        birthDepth = Number((parentBinding as { birth_depth?: number }).birth_depth ?? 0) + 1;
        parentBindingId = bb.parent_binding_id as string;
        // `se_birth_parent_required` and §8.4 both name the PARENT'S PUBKEY on an
        // offspring birth; the row id alone is not enough for the chain.
        parentPubkey = String((parentBinding as { pubkey?: unknown }).pubkey ?? '');
        if (!HEX64_REGEX.test(parentPubkey)) {
          console.error('[register-identity] parent binding carries no usable pubkey');
          return errorResponse(500, 'Internal server error', requestOrigin);
        }
      }

      const role = bb.role as 'adult' | 'offspring';
      const custodyMode = bb.custody_mode as 'remote_signer' | 'local_signer' | 'nip07';

      // ── C-1: the death date ──────────────────────────────────────────────
      // PRESENCE BEFORE VALIDATION. `validateDelegationExpiry` returns `{}` for
      // undefined and null, and `Date.parse('')` is NaN — so a naive call would
      // report the empty string as "not a valid date" and, worse, a shape check
      // that treated `''` as "absent" would pass it to the database and turn a 400
      // into a 500. Presence is therefore decided first, with the same order the
      // client mirror uses (`binding-payload.ts`), and only a present value is
      // validated.
      let expiresAt: string | null = null;
      const rawExpiry = bb.expires_at;
      if (rawExpiry === undefined || rawExpiry === null || rawExpiry === '') {
        if (role === 'offspring') {
          return errorResponse(400, 'expires_at is required for an offspring binding', requestOrigin);
        }
        // An adult with no expiry is PERMANENT. No implicit death date is ever
        // invented for an adult (`015` `nib_offspring_expiry_required`).
      } else {
        const parsedExpiry = validateDelegationExpiry(rawExpiry);
        if (parsedExpiry.error) {
          return errorResponse(400, parsedExpiry.error, requestOrigin);
        }
        expiresAt = parsedExpiry.iso as string;
      }

      const relayHints = bb.relay_hints ?? [];
      const birthSpec = buildBirthSpec({
        groupId: bb.group_id,
        subjectPubkey: bb.bot_pubkey,
        role,
        custodyMode,
        birthDepth,
        parentBindingId,
        expiresAt,
        relayHints,
      });

      // ── Step 1: the binding, SUSPENDED ───────────────────────────────────
      // A suspended binding is inert: it cannot be delegated to, cannot commit a
      // credential (step 11 refuses a non-active subject) and cannot sign. That
      // is what makes every prefix of this sequence safe.
      const { data: inserted, error: bindErr } = await supabase
        .from('nostr_identity_bindings')
        .insert({
          pubkey: bb.bot_pubkey,
          custody_mode: custodyMode,
          status: 'suspended',
          group_id: bb.group_id,
          role,
          parent_binding_id: parentBindingId,
          birth_depth: birthDepth,
          expires_at: expiresAt,
          ...(bb.nprofile ? { nprofile: bb.nprofile } : {}),
          ...(relayHints.length > 0 ? { relay_hints: relayHints } : {}),
        })
        .select('id')
        .single();

      let bindingId: string;
      let birth: BirthRow;

      if (bindErr || !inserted) {
        // Discriminate the 23505 cases rather than returning one undifferentiated
        // conflict: a duplicate that is a COMPLETABLE DRAFT is not the same answer
        // as a duplicate that is already an active binding, and a 23505 from any
        // other constraint is not a caller conflict at all.
        if (errorCodeOf(bindErr) !== '23505') {
          console.error('[register-identity] DB error (binding insert):', bindErr?.message);
          return errorResponse(500, 'Internal server error', requestOrigin);
        }
        const constraint = constraintOf(bindErr);
        // `010:166` declares UNIQUE (pubkey, group_id) in-table, so PostgreSQL's
        // default name for it is `nostr_identity_bindings_pubkey_group_id_key`.
        // A null name (RV-1: the PostgREST shape is unverified) is treated as this
        // duplicate and handed to the completion path, which re-reads the row and
        // refuses unless the five fields match. Any OTHER name is not the conflict
        // this path can resolve, so it is refused conservatively.
        const isSubjectDuplicate =
          constraint === null || constraint === 'nostr_identity_bindings_pubkey_group_id_key';
        if (!isSubjectDuplicate) {
          console.error('[register-identity] unexpected 23505 on binding insert:', constraint);
          return errorResponse(409, 'This pubkey is already bound in this group', requestOrigin);
        }
        const completed = await completeBindingDraft(supabase, {
          groupId: bb.group_id,
          subjectPubkey: bb.bot_pubkey,
          parentPubkey,
          spec: birthSpec,
          request: {
            role,
            parentBindingId,
            birthDepth,
            custodyMode,
            expiresAt,
          },
        });
        bindingId = completed.binding.id;
        birth = completed.birth;
      } else {
        bindingId = (inserted as { id: string }).id;

        // ── Step 2: the birth event — the COMMIT POINT ─────────────────────
        const appended = await appendSpawnEvent(supabase, {
          groupId: bb.group_id,
          eventType: 'birth',
          bindingId,
          subjectPubkey: bb.bot_pubkey,
          parentPubkey,
          role,
          spec: birthSpec,
          terminalStatus: null,
          delegationId: null,
        });
        birth = {
          row_hash: appended.row_hash,
          spec_hash: appended.spec_hash as string,
          seq: appended.seq,
        };

        // ── Step 3: promote the binding to active ──────────────────────────
        const { error: activateErr } = await supabase
          .from('nostr_identity_bindings')
          .update({ status: 'active' })
          .eq('id', bindingId)
          .eq('group_id', bb.group_id);
        if (activateErr) {
          // The birth exists and the binding stays SUSPENDED: inert, and a retry
          // with the same parameters can finish it. No compensation is possible
          // (the chain is append-only), so the truthful answer is a 500.
          console.error('[register-identity] DB error (binding activation):', activateErr.message);
          return errorResponse(500, 'Internal server error', requestOrigin);
        }
      }

      // ── Step 4: the role grant ───────────────────────────────────────────
      // Mirrors the binding role. This writes NO group_members row, so bot
      // authority never creates a membership (plan §7.5). A duplicate grant is
      // SUCCESS, not a 500: the grant is idempotent and a retry of a completed
      // birth must not fail on the row it already wrote (`05` Q1).
      const { error: grantErr } = await supabase.from('role_grants').insert({
        group_id: bb.group_id,
        subject_pubkey: bb.bot_pubkey,
        role,
        granted_by_pubkey: pubkey,
        status: 'active',
      });
      if (grantErr && errorCodeOf(grantErr) !== '23505') {
        console.error('[register-identity] DB error (role grant insert):', grantErr.message);
        return errorResponse(500, 'Internal server error', requestOrigin);
      }

      // ── The four proof values, exported only from a chain that verifies ──
      //
      // SEC-G2-BM-51 / G4 condition 1. The proof read is LAST in this sequence —
      // after the append, the activation and the grant — so a failure here leaves
      // LIVE AUTHORITY (an active binding, a birth row and a grant) with the four
      // values unexported. That state is deliberately NOT repaired by re-running
      // the bind: `05` §7.3 answers a duplicate that has a birth event with 409,
      // and turning that refusal into a success would invent authority behaviour
      // the design does not have. The recovery is therefore NAMED — in the response
      // the caller receives, in this comment, and in
      // `20-birth-sequence-order-wpf.md`: re-export the four values from the group
      // chain with `exportBirthProof`; never assemble them by hand, and treat a
      // refusal from that verifier as a chain-integrity fault rather than a retry.
      let proof: BirthProof;
      try {
        proof = await readBirthProof(supabase, bb.group_id, birth.seq);
      } catch (proofError) {
        if (!(proofError instanceof AuthorityWriteRefusal)) throw proofError;
        // Metadata only: the binding id and the seq name the state an operator
        // must act on. No hash, no row content and no key material is logged.
        console.error('[register-identity] birth recorded but birth-record export unavailable', {
          code: proofError.code,
          binding_id: bindingId,
          spawn_seq: birth.seq,
        });
        return {
          statusCode: 500,
          headers: {
            ...corsHeaders(requestOrigin),
            'Content-Type': 'application/json',
            'Cache-Control': 'no-store',
          },
          body: JSON.stringify({
            success: false,
            error:
              'spawn-proof-unavailable: the birth is recorded and the binding is active, but the group spawn chain could not be read and verified, so the four proof values (spawn_seq, spawn_row_hash, parent_row_hash, genesis_row_hash) were not exported',
            binding_id: bindingId,
            spawn_seq: birth.seq,
            recovery:
              "Re-export the four values without another write: read the group's spawn_events rows in seq order with the service-role key and verify them with exportBirthProof(rows, spawn_seq) from src/lib/bots/spawn-log.ts. Do not assemble the values by hand; if that verifier refuses, the chain has an integrity fault and must be investigated before a proof can be exported.",
          }),
        };
      }

      // ── Phase 1 of the two-phase write: the commitment, NOT the credential ─
      // `issued_at` is fixed HERE because the issuer signs it and phase 2 may not
      // re-stamp it (`13` §3.5).
      const issuedAt = renderTimestamp(new Date().toISOString());
      const liveBinding = await loadBindingRow(supabase, bb.group_id, bb.bot_pubkey);
      const credential = buildAuthorityCredential({
        binding: liveBinding,
        delegation: null,
        birth,
        issuedAt,
        issuer: null,
      });

      await recordBotActionRateLimitEvent(supabase, pubkey);
      return {
        statusCode: 201,
        headers: { ...corsHeaders(requestOrigin), 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
        body: JSON.stringify({
          success: true,
          binding_id: bindingId,
          group_id: bb.group_id,
          role,
          birth_depth: birthDepth,
          expires_at: expiresAt,
          status: 'active',
          spawn_seq: proof.spawn_seq,
          spawn_row_hash: proof.spawn_row_hash,
          parent_row_hash: proof.parent_row_hash,
          genesis_row_hash: proof.genesis_row_hash,
          ...commitmentResponse(issuedAt, credential, 'commitment'),
        }),
      };
    } catch (error) {
      return refusalResponse(error, requestOrigin);
    }
  }

  // ── Action routing: CR-Claim/Foundry — delegated authority (010) ──
  //
  // WP-D / D-2: the write is now ATOMIC — one call to `da_supersede_and_insert` —
  // because a partial unique index and a two-statement client write cannot both
  // be correct (`09` §4.3). The order is: validate → refuse a DEAD delegatee →
  // require a replacement reason when one is live → SWEEP → supersede-and-insert →
  // build the commitment. Every refusal happens before the first business write.
  if (action === 'bot_delegate') {
    if (!(await checkBotActionRateLimit(supabase, pubkey))) {
      return errorResponse(429, 'Rate limit exceeded: max 10 bot actions per hour per identity.', requestOrigin);
    }

    const db = body as {
      group_id?: string;
      delegatee_pubkey?: string;
      allowed_kinds?: unknown;
      expires_at?: unknown;
      relay_url?: unknown;
      delegation_token?: unknown;
      replacement_reason?: unknown;
    };

    try {
      if (!db.group_id || !UUID_REGEX.test(db.group_id)) {
        return errorResponse(400, 'group_id must be a valid uuid', requestOrigin);
      }
      if (!db.delegatee_pubkey || !HEX64_REGEX.test(db.delegatee_pubkey)) {
        return errorResponse(400, 'delegatee_pubkey must be 64 hex chars', requestOrigin);
      }

      // SECURITY — plan-level verdict Condition 2 (finding SEC-CF-PLAN-02): a
      // client-supplied delegation token is REFUSED and never stored. Nothing in
      // this package validates a token, and `delegated_authority.delegation_token`
      // is a column a future Hermes/satnamd signer path will read as delegation
      // proof. Fail closed: refuse, and persist NULL below in every case.
      //
      // D-1 does NOT reverse this: the artefact `bot_authorize` adds is a
      // signature over bytes the SERVER constructed from rows the server wrote,
      // not client-chosen content, and no token is accepted, stored, parsed or
      // trusted anywhere on this path (`09` §3.6).
      if (
        db.delegation_token !== undefined &&
        db.delegation_token !== null &&
        db.delegation_token !== ''
      ) {
        return errorResponse(
          400,
          'delegation_token is refused: this package does not validate delegation tokens, ' +
            'so it will not store one. Token minting and validation are a server-side path.',
          requestOrigin,
        );
      }

      // Allowed kinds: non-empty array of non-negative integers — the same rule the
      // 010 non-empty check enforces, with a message a person can act on.
      if (!Array.isArray(db.allowed_kinds) || db.allowed_kinds.length === 0) {
        return errorResponse(400, 'allowed_kinds must be a non-empty array of event kinds', requestOrigin);
      }
      for (const kind of db.allowed_kinds) {
        if (typeof kind !== 'number' || !Number.isInteger(kind) || kind < 0) {
          return errorResponse(400, 'allowed_kinds must contain non-negative integers only', requestOrigin);
        }
      }

      // expires_at is written before any other authority: the 010 column is NOT
      // NULL, so a delegation without an expiry is refused rather than silently
      // defaulted server-side (the client applies the documented one-year default).
      if (db.expires_at === undefined || db.expires_at === null) {
        return errorResponse(400, 'expires_at is required for a delegation', requestOrigin);
      }
      // Reuses the SAME rule and messages as the preserved agent_deploy block
      // (register-identity.ts:632-656) rather than a second copy that could drift.
      const delegationExpiry = validateDelegationExpiry(db.expires_at);
      if (delegationExpiry.error) {
        return errorResponse(400, delegationExpiry.error, requestOrigin);
      }
      const expiresAt = delegationExpiry.iso as string;

      if (db.relay_url !== undefined && db.relay_url !== null) {
        // G4 condition 2: the same published grammar the canonicaliser enforces,
        // applied before the RPC. The previous `/i` pattern admitted `WSS://...`,
        // which the `da_relay_url_wss` CHECK (`010:242-243`) then refused with a
        // SQLSTATE the branch could only report as a generic refusal.
        if (typeof db.relay_url !== 'string' || !RELAY_URL.test(db.relay_url)) {
          return errorResponse(
            400,
            'relay_url must be a wss:// relay URL of printable ASCII, 1–2048 characters, with a lowercase scheme',
            requestOrigin,
          );
        }
      }

      // The replacement reason, when one is supplied, must be inside the closed
      // vocabulary. There is NO default: a default of 'superseded' would record a
      // compromise as routine and a default of 'compromised' would turn every
      // rotation into an incident (`09` §4.2).
      let replacementReason: string | null = null;
      if (db.replacement_reason !== undefined && db.replacement_reason !== null) {
        if (
          typeof db.replacement_reason !== 'string' ||
          !['superseded', 'compromised', 'withdrawn'].includes(db.replacement_reason)
        ) {
          return errorResponse(
            400,
            'replacement_reason must be superseded, compromised or withdrawn',
            requestOrigin,
          );
        }
        replacementReason = db.replacement_reason;
      }

      const delegateAuthority = await requireActiveGuardianOrSteward(supabase, db.group_id, pubkey);
      if (!delegateAuthority.ok) {
        return errorResponse(delegateAuthority.statusCode, delegateAuthority.message, requestOrigin);
      }

      // A delegation is only meaningful to an identity already bound in the group.
      // WP-D selects the WHOLE binding row, not just `id`: a dead delegatee must be
      // refused before the write, and the same row is what the commitment is built
      // from (no second read, no chance of the two disagreeing).
      const { data: delegateeBindingRaw, error: delegateeErr } = await supabase
        .from('nostr_identity_bindings')
        .select(BINDING_COLUMNS)
        .eq('pubkey', db.delegatee_pubkey)
        .eq('group_id', db.group_id)
        .maybeSingle();
      if (delegateeErr) {
        console.error('[register-identity] DB error (delegatee binding lookup):', delegateeErr.message);
        return errorResponse(500, 'Internal server error', requestOrigin);
      }
      if (!delegateeBindingRaw) {
        return errorResponse(400, 'delegatee has no binding in this group', requestOrigin);
      }
      const delegateeBinding = asBindingRow(delegateeBindingRaw);

      // C5: a dead delegatee is refused BEFORE the delegation write and BEFORE the
      // sweep. A delegation is only meaningful to an identity that could use it.
      if (delegateeBinding.status === 'suspended' || delegateeBinding.status === 'revoked') {
        return errorResponse(
          409,
          `delegatee-not-active: the delegatee binding is ${delegateeBinding.status}, so a delegation to it would authorise nothing`,
          requestOrigin,
        );
      }
      if (
        delegateeBinding.expires_at !== null &&
        !Number.isNaN(Date.parse(delegateeBinding.expires_at)) &&
        Date.parse(delegateeBinding.expires_at) <= Date.now()
      ) {
        return errorResponse(
          409,
          `delegatee-expired: the delegatee binding expired at ${delegateeBinding.expires_at}`,
          requestOrigin,
        );
      }

      // A credential cannot be built without the subject's birth: `spec_hash` is a
      // required credential member and its only source is the birth row. Refusing
      // here (a read) is cheaper and truthful versus writing a delegation that
      // could never be signed for.
      const delegateeBirth = await loadBirthRow(supabase, db.group_id, delegateeBinding.id);
      if (delegateeBirth === null) {
        return errorResponse(
          409,
          'binding-not-born: the delegatee has no birth event, so there is no spec_hash to bind into a credential',
          requestOrigin,
        );
      }

      // Does an ACTIVE delegation already exist for (group_id, delegatee)? Its
      // presence is what makes `replacement_reason` required, and its absence is
      // what makes a non-'superseded' reason a caller error.
      const { data: activeDelegations, error: activeErr } = await supabase
        .from('delegated_authority')
        .select('id')
        .eq('group_id', db.group_id)
        .eq('delegatee_pubkey', db.delegatee_pubkey)
        .eq('status', 'active');
      if (activeErr) {
        console.error('[register-identity] DB error (active delegation lookup):', activeErr.message);
        return errorResponse(500, 'Internal server error', requestOrigin);
      }
      const hasActive = Array.isArray(activeDelegations) && activeDelegations.length > 0;

      if (hasActive && replacementReason === null) {
        return errorResponse(
          400,
          'replacement-reason-required: an active delegation already exists for this delegatee; say whether this is a superseded rotation or a compromise replacement',
          requestOrigin,
        );
      }
      if (!hasActive && replacementReason !== null && replacementReason !== 'superseded') {
        return errorResponse(
          400,
          `replacement-reason-invalid: '${replacementReason}' requires an existing active delegation`,
          requestOrigin,
        );
      }

      // ── The tombstone sweep (05 §7.2, C4) ────────────────────────────────
      // AFTER every refusal and BEFORE the delegation write: a request that will
      // be refused writes nothing, and every outstanding death in the group is
      // recorded on this write-touch at most once per binding.
      await sweepTombstones(supabase, db.group_id);

      // ── The atomic supersede-and-insert (D-2) ────────────────────────────
      // One statement from this function's point of view, one transaction on the
      // server. A first delegation has nothing to replace, so 'superseded' is the
      // only legal reason when no active row exists — the function enforces that,
      // and this call must not invent a different one.
      const effectiveReason = replacementReason ?? 'superseded';
      const rpcResult = (await supabase.rpc('da_supersede_and_insert', {
        p_group_id: db.group_id,
        p_delegator: pubkey,
        p_delegatee: db.delegatee_pubkey,
        p_allowed_kinds: db.allowed_kinds,
        p_expires_at: expiresAt,
        p_relay_url: typeof db.relay_url === 'string' ? db.relay_url : null,
        p_reason: effectiveReason,
      })) as { data?: unknown; error?: { code?: string; message?: string } | null };

      if (rpcResult.error) {
        const rpcCode = errorCodeOf(rpcResult.error);
        const rpcMessage = String(rpcResult.error.message ?? '');
        // SQLSTATE 0A000 / feature_not_supported: `'withdrawn'` is refused by its
        // own typed guard (B2), before any read or write, because this function
        // always inserts a successor and a withdrawal has none. The value stays in
        // column's vocabulary for a deferred revoke-only path; it must not be read
        // as support here.
        if (rpcCode === '0A000' || /withdrawal is not supported/i.test(rpcMessage)) {
          return errorResponse(
            400,
            'withdrawal-not-supported: da_supersede_and_insert refuses \'withdrawn\' with ' +
              'feature_not_supported (SQLSTATE 0A000) and writes nothing; a revoke-only ' +
              'withdrawal path is deferred to a later change-group',
            requestOrigin,
          );
        }
        if (rpcCode === '23505') {
          // The unique active index is the arbiter. The mint refuses rather than
          // choosing a winner (`09` §4.4).
          return errorResponse(
            409,
            'ambiguous-delegation: more than one active delegation exists for this delegatee, so the supersession could not be resolved',
            requestOrigin,
          );
        }
        if (rpcCode === '23514' || /reason is required|requires an existing active delegation/i.test(rpcMessage)) {
          return errorResponse(400, `delegation-refused: ${rpcMessage}`, requestOrigin);
        }
        console.error('[register-identity] DB error (da_supersede_and_insert):', rpcMessage);
        return errorResponse(500, 'Internal server error', requestOrigin);
      }

      // PostgREST's scalar shape for a `RETURNS uuid` function is not asserted
      // from documentation here: a bare string, a one-element array and an
      // object keyed by the function name are all accepted, and anything else is
      // refused rather than guessed.
      const rpcData = rpcResult.data;
      let newDelegationId: string | null = null;
      if (typeof rpcData === 'string' && UUID_REGEX.test(rpcData)) {
        newDelegationId = rpcData;
      } else if (Array.isArray(rpcData) && typeof rpcData[0] === 'string' && UUID_REGEX.test(rpcData[0])) {
        newDelegationId = rpcData[0];
      } else if (
        typeof rpcData === 'object' &&
        rpcData !== null &&
        typeof (rpcData as { da_supersede_and_insert?: unknown }).da_supersede_and_insert === 'string'
      ) {
        const value = (rpcData as { da_supersede_and_insert: string }).da_supersede_and_insert;
        if (UUID_REGEX.test(value)) newDelegationId = value;
      }
      if (newDelegationId === null) {
        console.error('[register-identity] da_supersede_and_insert returned no usable id');
        return errorResponse(500, 'Internal server error', requestOrigin);
      }

      // ── Phase 1: the commitment (§3.3) ───────────────────────────────────
      const delegationRow = await loadDelegationRow(supabase, newDelegationId, db.group_id);
      const issuedAt = renderTimestamp(new Date().toISOString());
      const credential = buildAuthorityCredential({
        binding: delegateeBinding,
        delegation: delegationRow,
        birth: delegateeBirth,
        issuedAt,
        issuer: null,
      });

      await recordBotActionRateLimitEvent(supabase, pubkey);
      return {
        statusCode: 201,
        headers: { ...corsHeaders(requestOrigin), 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
        body: JSON.stringify({
          success: true,
          delegation_id: newDelegationId,
          group_id: db.group_id,
          expires_at: expiresAt,
          replacement_reason: effectiveReason,
          ...commitmentResponse(issuedAt, credential, 'commitment'),
        }),
      };
    } catch (error) {
      return refusalResponse(error, requestOrigin);
    }
  }

  // ── Action routing: CR-Claim/Foundry — authority commit (D-1, WP-D) ──
  //
  // One action, two modes (`13` §5.3):
  //
  //   prepare — runs steps 1–6, fixes `issued_at` from the server clock, builds the
  //             commitment from the loaded rows and returns it. It writes NO
  //             AUTHORITY STATE: no authority-table insert, no authority-table
  //             update, no bot-action rate-limit record and no credential. That is
  //             the precise claim (G4 condition 3, SEC-G2-BM-53). It is NOT the
  //             claim that prepare causes no database write at all: the two
  //             per-request PREAMBLE writes every authenticated request to this
  //             function performs still happen before this branch is reached — the
  //             shared IP-tier counter (`enforceSharedRateLimit`, above) and the
  //             NIP-98 replay row (`nip98_seen_events`, above). Both are
  //             pre-existing controls that apply to every action, both are outside
  //             authority state and outside the bot-action budget, and no prepare
  //             parameter can influence either. The property this mode exists for
  //             is that a refresh is a READ plus a signature rather than an
  //             authority write (re-running `bot_bind` would collide with
  //             UNIQUE (pubkey, group_id); re-running `bot_delegate` would
  //             supersede the live delegation every twelve hours).
  //   commit  — runs steps 1–14: recomputes the commitment, refuses a digest
  //             mismatch, requires the resolved issuer, verifies the signature
  //             over the RECOMPUTED digest, refuses dead rows, mints.
  //
  // THE SERVER NEVER VERIFIES BYTES THE CLIENT SUPPLIED. The client sends a
  // signature and a digest; the server rebuilds the commitment from rows it wrote
  // and compares. That is what makes the artefact "a signature, not a policy" and
  // why the token refusal is not reversed by it (`09` §3.6).
  if (action === 'bot_authorize') {
    // Step 2 of the list, and deliberately before authorisation: both modes check
    // the limit, so prepare cannot be used to bypass it; only a successful COMMIT
    // records an event (step 13), so prepare does not consume the caller's budget.
    if (!(await checkBotActionRateLimit(supabase, pubkey))) {
      return errorResponse(429, 'Rate limit exceeded: max 10 bot actions per hour per identity.', requestOrigin);
    }

    const ab = body as {
      mode?: unknown;
      group_id?: unknown;
      subject_pubkey?: unknown;
      delegation_id?: unknown;
      issued_at?: unknown;
      commitment_digest?: unknown;
      issuer_signature?: unknown;
    };

    try {
      if (typeof ab.group_id !== 'string' || !UUID_REGEX.test(ab.group_id)) {
        return errorResponse(400, 'group_id must be a valid uuid', requestOrigin);
      }
      if (typeof ab.subject_pubkey !== 'string' || !HEX64_REGEX.test(ab.subject_pubkey)) {
        return errorResponse(400, 'subject_pubkey must be 64 hex chars', requestOrigin);
      }
      if (ab.mode !== 'prepare' && ab.mode !== 'commit') {
        return errorResponse(400, "mode must be 'prepare' or 'commit'", requestOrigin);
      }
      const mode = ab.mode;

      let delegationId: string | null = null;
      if (ab.delegation_id !== undefined && ab.delegation_id !== null) {
        if (typeof ab.delegation_id !== 'string' || !UUID_REGEX.test(ab.delegation_id)) {
          return errorResponse(400, 'delegation_id must be a valid uuid', requestOrigin);
        }
        delegationId = ab.delegation_id;
      }

      // A prepare that carries a digest or a signature would invite a caller to
      // believe one was verified. Refusing the extra members is fail-closed.
      if (mode === 'prepare') {
        if (
          ab.issued_at !== undefined ||
          ab.commitment_digest !== undefined ||
          ab.issuer_signature !== undefined
        ) {
          return errorResponse(
            400,
            'prepare takes no issued_at, commitment_digest or issuer_signature: it generates the window start itself and returns the commitment to be signed; call mode=commit to mint',
            requestOrigin,
          );
        }
      } else {
        if (typeof ab.issued_at !== 'string' || ab.issued_at === '') {
          return errorResponse(400, 'issued_at is required for a commit', requestOrigin);
        }
        if (typeof ab.commitment_digest !== 'string' || !HEX64_REGEX.test(ab.commitment_digest)) {
          return errorResponse(400, 'commitment_digest must be 64 lowercase hex characters', requestOrigin);
        }
        if (typeof ab.issuer_signature !== 'string' || !HEX128_REGEX.test(ab.issuer_signature)) {
          return errorResponse(400, 'issuer_signature must be 128 lowercase hex characters', requestOrigin);
        }
      }

      // ── Step 3: an ACTIVE guardian or steward of the exact group ─────────
      // A caller who is neither gets 403 with no row content.
      const authorizeAuthority = await requireActiveGuardianOrSteward(supabase, ab.group_id, pubkey);
      if (!authorizeAuthority.ok) {
        return errorResponse(authorizeAuthority.statusCode, authorizeAuthority.message, requestOrigin);
      }

      // ── Step 4: the SUBJECT's binding ────────────────────────────────────
      // Loaded by `(subject_pubkey, group_id)`. `pubkey` above is the caller and is
      // never used here: the two are not interchangeable (`13` §5.2).
      const binding = await loadBindingRow(supabase, ab.group_id, ab.subject_pubkey);

      // ── Step 5: the delegation, by (id, group_id) ────────────────────────
      const delegation =
        delegationId === null ? null : await loadDelegationRow(supabase, delegationId, ab.group_id);
      if (delegation !== null && delegation.delegatee_pubkey !== ab.subject_pubkey) {
        // Without this equality an issuer could sign a credential naming
        // delegation A while authorising key B, and the verifier cannot see the
        // delegation row offline (`13` §5.2).
        return errorResponse(
          409,
          'delegation-subject-mismatch: the delegation is to a different key than subject_pubkey',
          requestOrigin,
        );
      }

      // The mint REFUSES rather than choosing if the unique active index has been
      // bypassed or dropped and more than one live delegation exists.
      const { data: activeRows, error: activeErr } = await supabase
        .from('delegated_authority')
        .select('id')
        .eq('group_id', ab.group_id)
        .eq('delegatee_pubkey', ab.subject_pubkey)
        .eq('status', 'active');
      if (activeErr) {
        console.error('[register-identity] DB error (active delegation count):', activeErr.message);
        return errorResponse(500, 'Internal server error', requestOrigin);
      }
      if (Array.isArray(activeRows) && activeRows.length > 1) {
        return errorResponse(
          409,
          'ambiguous-delegation: more than one active delegation exists for this subject, so no credential can be minted without choosing',
          requestOrigin,
        );
      }

      // ── Step 6: the ISSUER, from the rows only ───────────────────────────
      // Delegation half: `delegated_authority.delegator_pubkey`.
      // Binding half: `role_grants.granted_by_pubkey` for the active grant.
      // No other source is permitted, so the recomputation cannot name an issuer
      // the rows do not carry.
      const issuerPubkey =
        delegation !== null
          ? delegation.delegator_pubkey
          : await resolveBindingIssuer(supabase, ab.group_id, ab.subject_pubkey);

      // The birth row supplies `spec_hash`, a required credential member.
      const birth = await loadBirthRow(supabase, ab.group_id, binding.id);
      if (birth === null) {
        return errorResponse(
          409,
          'binding-not-born: the subject has no birth event, so there is no spec_hash to bind into a credential',
          requestOrigin,
        );
      }

      if (mode === 'prepare') {
        // Steps 1–6 are done. `issued_at` is generated HERE and the commitment is
        // built from the same rows and the same code path commit uses, so the
        // bytes the issuer signs are the bytes commit will recompute.
        //
        // What prepare does NOT do, stated rather than implied (G2d R4): it does
        // not enforce step 9's issuer equality, so ANY active guardian/steward of
        // the group may prepare (it is a group-scoped READ of facts such a caller
        // can already write through bot_bind/bot_delegate); and it does not run
        // step 11's dead-row refusal, so it can return a commitment for a dead row
        // that COMMIT will refuse. Neither writes any AUTHORITY state, and the
        // commit path is unchanged, so the fail-closed direction is preserved.
        // The preamble writes named in this branch's header comment still occur —
        // they are not authority state and prepare cannot influence them.
        const prepareIssuedAt = renderTimestamp(new Date().toISOString());
        const prepareCredential = buildAuthorityCredential({
          binding,
          delegation,
          birth,
          issuedAt: prepareIssuedAt,
          issuer: null,
        });
        return {
          statusCode: 200,
          headers: { ...corsHeaders(requestOrigin), 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
          body: JSON.stringify(commitmentResponse(prepareIssuedAt, prepareCredential, 'prepare')),
        };
      }

      // ── Step 7: validate the committed window ────────────────────────────
      let issuedAt: string;
      try {
        issuedAt = renderTimestamp(ab.issued_at as string);
      } catch {
        return errorResponse(
          400,
          'commitment-malformed: issued_at must be an ISO-8601 timestamp',
          requestOrigin,
        );
      }
      const issuedAtMs = Date.parse(issuedAt);
      const nowMs = Date.now();
      if (issuedAtMs - nowMs >= AUTHORITY_MAX_FUTURE_ISSUED_AT_MS) {
        return errorResponse(
          400,
          'commitment-malformed: issued_at is 30 minutes or more in the future',
          requestOrigin,
        );
      }
      if (issuedAtMs + AUTHORITY_WINDOW_MS <= nowMs) {
        return errorResponse(
          409,
          'commitment-stale: the commitment window has already closed; prepare a fresh commitment',
          requestOrigin,
        );
      }

      // ── Step 8: recompute and compare (the server recomputes) ────────────
      const recomputedCredential = buildAuthorityCredential({
        binding,
        delegation,
        birth,
        issuedAt,
        issuer: null,
      });
      const recomputedDigest = commitmentDigest(recomputedCredential);
      if (recomputedDigest !== ab.commitment_digest) {
        return errorResponse(
          409,
          'commitment-stale: commitment_digest does not match the commitment recomputed from the rows; a status or expiry changed since prepare',
          requestOrigin,
        );
      }

      // ── Step 9: the CALLER must be the RESOLVED issuer ───────────────────
      // Never the caller compared with itself: this is the step that makes the
      // binding half non-vacuous.
      if (pubkey !== issuerPubkey) {
        return errorResponse(
          403,
          'issuer-mismatch: the authenticated caller is not the issuer of record for this subject',
          requestOrigin,
        );
      }

      // ── Step 10: the signature, over the RECOMPUTED digest ───────────────
      if (!verifyIssuerSignature(recomputedDigest, ab.issuer_signature as string, issuerPubkey)) {
        return errorResponse(
          400,
          'issuer-signature-invalid: the signature does not verify over the recomputed commitment digest under the issuer of record',
          requestOrigin,
        );
      }

      // ── Step 11: no credential for a dead subject or a dead delegation ────
      if (binding.status !== 'active') {
        return errorResponse(
          409,
          `binding-not-active: the subject binding is ${binding.status}`,
          requestOrigin,
        );
      }
      if (binding.expires_at !== null && Date.parse(binding.expires_at) <= nowMs) {
        return errorResponse(409, 'expired-binding: the subject binding has expired', requestOrigin);
      }
      if (delegation !== null) {
        if (delegation.status !== 'active') {
          return errorResponse(
            409,
            `delegation-not-active: the delegation is ${delegation.status}`,
            requestOrigin,
          );
        }
        if (delegation.expires_at !== null && Date.parse(delegation.expires_at) <= nowMs) {
          return errorResponse(409, 'expired-delegation: the delegation has expired', requestOrigin);
        }
      }

      // ── Step 12: mint ────────────────────────────────────────────────────
      let minted: { credential: AuthorityCredential; cred_digest: string };
      try {
        minted = buildCredential(
          buildAuthorityCredential({
            binding,
            delegation,
            birth,
            issuedAt,
            issuer: { pubkey: issuerPubkey, signature: ab.issuer_signature as string },
          }),
        );
      } catch (mintError) {
        // A row that cannot produce a well-formed credential is a refusal, never a
        // half-built credential: e.g. a hand-inserted binding with a human role.
        return errorResponse(
          400,
          `commitment-malformed: ${
            mintError instanceof Error ? mintError.message : 'the credential could not be assembled'
          }`,
          requestOrigin,
        );
      }

      // ── Step 13: record the rate-limit event, success only ────────────────
      await recordBotActionRateLimitEvent(supabase, pubkey);

      return {
        statusCode: 200,
        headers: { ...corsHeaders(requestOrigin), 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
        body: JSON.stringify({
          success: true,
          mode: 'commit',
          authority_credential: minted.credential,
          authority_digest: minted.cred_digest,
          issued_at: issuedAt,
          not_after: minted.credential.not_after,
        }),
      };
    } catch (error) {
      return refusalResponse(error, requestOrigin);
    }
  }

  // ── Action routing: CR-Claim/Foundry — approval policy (010) ──
  if (action === 'bot_approval_policy') {
    if (!(await checkBotActionRateLimit(supabase, pubkey))) {
      return errorResponse(429, 'Rate limit exceeded: max 10 bot actions per hour per identity.', requestOrigin);
    }

    const pb = body as {
      group_id?: string;
      action_kind?: unknown;
      required_role?: unknown;
      threshold?: unknown;
      approver_pubkeys?: unknown;
    };

    if (!pb.group_id || !UUID_REGEX.test(pb.group_id)) {
      return errorResponse(400, 'group_id must be a valid uuid', requestOrigin);
    }
    const actionKind = typeof pb.action_kind === 'string' ? pb.action_kind.trim() : '';
    if (actionKind.length === 0) {
      return errorResponse(400, 'action_kind is required', requestOrigin);
    }
    if (typeof pb.required_role !== 'string' || !SCHEMA_ROLES.has(pb.required_role)) {
      return errorResponse(400, 'required_role must be guardian/steward/adult/offspring', requestOrigin);
    }
    if (typeof pb.threshold !== 'number' || !Number.isInteger(pb.threshold) || pb.threshold < 1) {
      return errorResponse(400, 'threshold must be an integer of at least 1', requestOrigin);
    }

    const approvers = pb.approver_pubkeys === undefined ? [] : pb.approver_pubkeys;
    if (!Array.isArray(approvers)) {
      return errorResponse(400, 'approver_pubkeys must be an array of 64-hex pubkeys', requestOrigin);
    }
    for (const approver of approvers) {
      if (typeof approver !== 'string' || !HEX64_REGEX.test(approver)) {
        return errorResponse(400, 'approver_pubkeys must all be 64 hex chars', requestOrigin);
      }
    }
    if (approvers.length > 0 && pb.threshold > approvers.length) {
      return errorResponse(400, 'threshold may not exceed the number of approvers', requestOrigin);
    }

    const policyAuthority = await requireActiveGuardianOrSteward(supabase, pb.group_id, pubkey);
    if (!policyAuthority.ok) {
      return errorResponse(policyAuthority.statusCode, policyAuthority.message, requestOrigin);
    }

    const { data: policy, error: policyErr } = await supabase
      .from('approval_policies')
      .insert({
        group_id: pb.group_id,
        action_kind: actionKind,
        required_role: pb.required_role,
        threshold: pb.threshold,
        approver_pubkeys: approvers,
        status: 'active',
      })
      .select('id')
      .single();
    if (policyErr || !policy) {
      // 010 permits exactly one ACTIVE policy per (group_id, action_kind) via
      // idx_apol_active_unique, so a duplicate is a caller-visible conflict.
      if (policyErr?.code === '23505') {
        return errorResponse(409, 'An active policy already exists for that action kind', requestOrigin);
      }
      console.error('[register-identity] DB error (approval policy insert):', policyErr?.message);
      return errorResponse(500, 'Internal server error', requestOrigin);
    }

    await recordBotActionRateLimitEvent(supabase, pubkey);
    return {
      statusCode: 201,
      headers: { ...corsHeaders(requestOrigin), 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
      body: JSON.stringify({ success: true, policy_id: (policy as { id: string }).id }),
    };
  }

  // NOTE (plan §7.4, §11 step B1.5): no branch in this function writes or reads
  // the 011 append-only sign-event audit table. That table's writer is the
  // satnamd sign-event decision path (service_role, server-side), and it is
  // revoked from anon and authenticated.

  const username = (body.username || '').trim().toLowerCase();
  const lud16 = body.lud16?.trim();
  // 004 unified categorizer: domain = subdomain_prefix.root_domain
  // Accept either body.domain as full categorized domain (my.satnam.pub) or
  // separate body.subdomain_prefix + body.root_domain for explicit class.
  // W2-3 companion fix: parenthesize the domain fallback. The previous
  // expression `domain || sub && root ? A : B` parsed as `(domain || (sub && root)) ? A : B`,
  // so an explicit `domain` field selected the WRONG branch and produced
  // "undefined.undefined" — the documented `domain` input was silently
  // broken for every caller using it.
  const rawDomain = (
    (body as { domain?: string }).domain ||
    ((body as { subdomain_prefix?: string; root_domain?: string }).subdomain_prefix &&
      (body as { root_domain?: string }).root_domain
      ? `${(body as { subdomain_prefix?: string }).subdomain_prefix}.${(body as { root_domain?: string }).root_domain}`
      : `my.${DEFAULT_ROOT_DOMAIN}`)
  ).trim().toLowerCase();

  const rootWhitelist = getRootWhitelist();
  const humanBareRoots = getHumanBareRoots();

  const domainParts = rawDomain.split('.');
  if (domainParts.length < 2) {
    return errorResponse(400, `Invalid categorized domain: ${rawDomain} (expected subdomain.root or a listed bare root)`, requestOrigin);
  }
  const root_domain = domainParts.slice(-2).join('.');
  const subdomain_prefix: string | null =
    domainParts.length === 2 ? null : domainParts.slice(0, -2).join('.');
  const requestedDomain = rawDomain; // for messages/back-compat

  if (subdomain_prefix === null) {
    if (!humanBareRoots.has(root_domain)) {
      return errorResponse(403, `Domain not whitelisted: ${requestedDomain} (bare roots require listing in VITE_NIP05_HUMAN_BARE_ROOTS)`, requestOrigin);
    }
  } else if (!SUBDOMAIN_ALLOW.has(subdomain_prefix) || !rootWhitelist.has(root_domain)) {
    return errorResponse(403, `Domain not whitelisted: ${requestedDomain} (subdomain must be my/our/agent, root must be whitelisted)`, requestOrigin);
  }

  const usernameError = validateUsername(username);
  if (usernameError) {
    return errorResponse(400, usernameError, requestOrigin);
  }

  if (lud16 && !LUD16_REGEX.test(lud16)) {
    return errorResponse(400, 'Invalid Lightning address format (expected user@domain.tld)', requestOrigin);
  }

  // ── Per-pubkey rate limit (Neon) ──
  const withinLimit = await checkPubkeyRateLimit(supabase, pubkey);
  if (!withinLimit) {
    return errorResponse(429, 'Rate limit exceeded: max 10 registrations per hour per identity.', requestOrigin);
  }

  // ── Action routing: rotate path (CR-H — old key hands the record over) ──
  if (action === 'rotate') {
    const rotateBody = body as { username?: string; domain?: string; subdomain_prefix?: string; root_domain?: string; successor_pubkey?: string };
    const username = (rotateBody.username || '').trim().toLowerCase();
    const successor = (rotateBody.successor_pubkey || '').trim().toLowerCase();
    const rawRotateDomain = (rotateBody.domain || (rotateBody.subdomain_prefix && rotateBody.root_domain ? `${rotateBody.subdomain_prefix}.${rotateBody.root_domain}` : '') || `my.${DEFAULT_ROOT_DOMAIN}`).trim().toLowerCase();
    const rParts = rawRotateDomain.split('.');
    if (rParts.length < 2) return errorResponse(400, `Invalid categorized domain: ${rawRotateDomain}`, requestOrigin);
    const r_root = rParts.slice(-2).join('.');
    const r_sub: string | null = rParts.length === 2 ? null : rParts.slice(0, -2).join('.');

    if (!username || !/^[0-9a-f]{64}$/.test(successor)) {
      return errorResponse(400, 'rotate requires username and 64-hex successor_pubkey', requestOrigin);
    }
    if (r_sub === null) {
      if (!humanBareRoots.has(r_root)) {
        return errorResponse(403, `Domain not whitelisted: ${rawRotateDomain}`, requestOrigin);
      }
    } else if (!SUBDOMAIN_ALLOW.has(r_sub) || !rootWhitelist.has(r_root)) {
      return errorResponse(403, `Domain not whitelisted: ${rawRotateDomain}`, requestOrigin);
    }
    // Self-rotation is a no-op and almost certainly a client bug.
    if (successor === pubkey) {
      return errorResponse(400, 'successor_pubkey must differ from the authenticating key', requestOrigin);
    }

    // Only the CURRENT owner may rotate. The record's pubkey must equal the
    // NIP-98-authenticated (old) key.
    let ownedQuery = supabase
      .from('nip05_identifiers')
      .select('id, pubkey')
      .eq('username', username);
    ownedQuery =
      r_sub === null
        ? ownedQuery.is('subdomain_prefix', null)
        : ownedQuery.eq('subdomain_prefix', r_sub);
    const { data: owned, error: ownedErr } = await ownedQuery
      .eq('root_domain', r_root)
      .eq('pubkey', pubkey)
      .eq('is_active', true)
      .maybeSingle();

    if (ownedErr) {
      console.error('[register-identity] DB error (rotate ownership check):', ownedErr.message);
      return errorResponse(500, 'Internal server error', requestOrigin);
    }
    if (!owned) {
      // Fail closed: do not reveal whether the username exists for someone else.
      return errorResponse(403, 'Rotation not authorized for this identity', requestOrigin);
    }

    // Successor pubkey must not already hold an active record on this categorized domain.
    let succQuery = supabase
      .from('nip05_identifiers')
      .select('username');
    succQuery =
      r_sub === null
        ? succQuery.is('subdomain_prefix', null)
        : succQuery.eq('subdomain_prefix', r_sub);
    const { data: successorTaken, error: takenErr } = await succQuery
      .eq('root_domain', r_root)
      .eq('pubkey', successor)
      .eq('is_active', true)
      .maybeSingle();
    if (takenErr) {
      console.error('[register-identity] DB error (successor check):', takenErr.message);
      return errorResponse(500, 'Internal server error', requestOrigin);
    }
    if (successorTaken) {
      return errorResponse(409, 'Successor pubkey already holds an active identity', requestOrigin);
    }

    // Pointer move: same row, same address string, new pubkey.
    const { error: rotErr } = await supabase
      .from('nip05_identifiers')
      .update({ pubkey: successor })
      .eq('id', (owned as { id: string }).id);
    if (rotErr) {
      console.error('[register-identity] DB error (rotate update):', rotErr.message);
      return errorResponse(500, 'Internal server error', requestOrigin);
    }

    const rotateDomain = r_sub ? `${r_sub}.${r_root}` : r_root;
    await recordRateLimitEvent(supabase, pubkey, clientIP);
    console.log('[register-identity] rotated', { username, domain: rotateDomain });
    return {
      statusCode: 200,
      headers: {
        ...corsHeaders(requestOrigin),
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
      },
      body: JSON.stringify({ success: true, nip05: `${username}@${rotateDomain}`, rotated_to: successor }),
    };
  }

  // ── Action routing: update path (owner-only mutation, no new identity) ──
  if (action === 'update') {
    // M-2 / W2-3 fix (2026-08-25): scope the ownership check to the exact
    // categorized domain (subdomain_prefix + root_domain).
    let updateOwnedQuery = supabase
      .from('nip05_identifiers')
      .select('username')
      .eq('username', username);
    updateOwnedQuery =
      subdomain_prefix === null
        ? updateOwnedQuery.is('subdomain_prefix', null)
        : updateOwnedQuery.eq('subdomain_prefix', subdomain_prefix);
    const { data: owned, error: ownedErr } = await updateOwnedQuery
      .eq('root_domain', root_domain)
      .eq('pubkey', pubkey)
      .eq('is_active', true)
      .maybeSingle();

    if (ownedErr) {
      console.error('[register-identity] DB error (ownership check):', ownedErr.message);
      return errorResponse(500, 'Internal server error', requestOrigin);
    }
    if (!owned) {
      return errorResponse(403, 'Username is not registered to this pubkey on this domain', requestOrigin);
    }

    const fullUpdateDomain = subdomain_prefix ? `${subdomain_prefix}.${root_domain}` : root_domain;

    if (lud16) {
      if (!LUD16_REGEX.test(lud16)) {
        return errorResponse(400, 'Invalid Lightning address format (expected user@domain.tld)', requestOrigin);
      }
      const lud16DomainRaw2 = (lud16.split('@')[1] ?? `my.${DEFAULT_ROOT_DOMAIN}`).toLowerCase();
      const ludParts2 = lud16DomainRaw2.split('.');
      const ludRoot2 = ludParts2.slice(-2).join('.');
      const ludSub2 = ludParts2.slice(0, -2).join('.') || null;
      const isImported2 = lud16DomainRaw2 !== fullUpdateDomain && lud16DomainRaw2 !== requestedDomain;
      const { error: updErr } = await supabase
        .from('lightning_addresses')
        .upsert(
          {
            username,
            subdomain_prefix: isImported2 ? ludSub2 : subdomain_prefix,
            root_domain: isImported2 ? ludRoot2 : root_domain,
            lnurl_callback: `https://${lud16DomainRaw2}/.well-known/lnurlp/${username}`,
            is_imported: isImported2,
            min_sendable_msats: 1000,
            max_sendable_msats: 100000000000,
            metadata_json: JSON.stringify([['text/identifier', `${lud16}`]]),
          },
          { onConflict: 'username' },
        );
      if (updErr) {
        console.error('[register-identity] DB error (update lightning):', updErr.message);
        return errorResponse(500, 'Internal server error', requestOrigin);
      }
    }

    await recordRateLimitEvent(supabase, pubkey, clientIP);
    const updateNip05 = `${username}@${fullUpdateDomain}`;
    return {
      statusCode: 200,
      headers: {
        ...corsHeaders(requestOrigin),
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
      },
      body: JSON.stringify({ success: true, nip05: updateNip05, ...(lud16 ? { lud16 } : {}) }),
    };
  }

  // ── Check username availability (active identifiers, whitelist-scoped, 004) ──
  let availQuery = supabase
    .from('nip05_identifiers')
    .select('username')
    .eq('username', username);
  availQuery =
    subdomain_prefix === null
      ? availQuery.is('subdomain_prefix', null)
      : availQuery.eq('subdomain_prefix', subdomain_prefix);
  const { data: existingIdent, error: identCheckErr } = await availQuery
    .eq('root_domain', root_domain)
    .eq('is_active', true)
    .maybeSingle();

  if (identCheckErr) {
    console.error('[register-identity] DB error (availability check):', identCheckErr.message);
    return errorResponse(500, 'Internal server error', requestOrigin);
  }

  if (existingIdent) {
    return errorResponse(409, 'Username already registered', requestOrigin);
  }

  // ── Check if pubkey already has an active identity — 004 unified
  const { data: existingPubkey, error: pubkeyCheckErr } = await supabase
    .from('nip05_identifiers')
    .select('username, subdomain_prefix, root_domain')
    .eq('pubkey', pubkey)
    .eq('is_active', true)
    .maybeSingle();

  if (pubkeyCheckErr) {
    console.error('[register-identity] DB error (pubkey check):', pubkeyCheckErr.message);
    return errorResponse(500, 'Internal server error', requestOrigin);
  }

  if (existingPubkey) {
    // 004: show categorized NIP-05 if we can, else fallback to the requested domain
    const ep = existingPubkey as unknown as { username: string; subdomain_prefix?: string; root_domain?: string };
    const existingDomain = ep.subdomain_prefix && ep.root_domain ? `${ep.subdomain_prefix}.${ep.root_domain}` : requestedDomain;
    return errorResponse(409, `Pubkey already registered as ${ep.username}@${existingDomain}`, requestOrigin);
  }

  // ── Check username_reservations (active reservation for another pubkey) ──
  const { data: reservation, error: resCheckErr } = await supabase
    .from('username_reservations')
    .select('reserved_by_pubkey, expires_at')
    .eq('username', username)
    .gt('expires_at', new Date().toISOString())
    .maybeSingle();

  if (resCheckErr) {
    console.error('[register-identity] DB error (reservation check):', resCheckErr.message);
    return errorResponse(500, 'Internal server error', requestOrigin);
  }

  if (reservation && reservation.reserved_by_pubkey !== pubkey) {
    return errorResponse(409, 'Username temporarily reserved by another user', requestOrigin);
  }

  // ── Insert into nip05_identifiers — 004 unified: subdomain_prefix + root_domain ──
  const { error: insertErr } = await supabase.from('nip05_identifiers').insert({
    username,
    pubkey,
    subdomain_prefix,
    root_domain,
    is_active: true,
    created_at: new Date().toISOString(),
  });

  if (insertErr) {
    // Handle unique constraint violation (race condition)
    if (insertErr.code === '23505') {
      return errorResponse(409, 'Username already registered (race condition)', requestOrigin);
    }
    console.error('[register-identity] DB error (insert nip05):', insertErr.message);
    return errorResponse(500, 'Internal server error', requestOrigin);
  }

  // ── Insert Lightning address if provided — 004: subdomain_prefix + root_domain + is_imported ──
  if (lud16) {
    const lud16DomainRaw = (lud16.split('@')[1] ?? `my.${DEFAULT_ROOT_DOMAIN}`).toLowerCase();
    const ludParts = lud16DomainRaw.split('.');
    const ludRoot = ludParts.slice(-2).join('.');
    const ludSubRaw = ludParts.slice(0, -2).join('.') || 'my';
    const isImported = lud16DomainRaw !== requestedDomain;
    // For imported external LN (e.g. getalby.com), keep its own subdomain/root even if not in allow-list — is_imported bypasses CHECK
    const lnSub = isImported ? ludSubRaw : subdomain_prefix;
    const lnRoot = isImported ? ludRoot : root_domain;
    const { error: lnErr } = await supabase.from('lightning_addresses').insert({
      username,
      subdomain_prefix: lnSub,
      root_domain: lnRoot,
      lnurl_callback: `https://${lud16DomainRaw}/.well-known/lnurlp/${username}`,
      is_imported: isImported,
      min_sendable_msats: 1000,
      max_sendable_msats: 100000000000,
      metadata_json: JSON.stringify([
        ['text/identifier', `${lud16}`],
      ]),
    });

    if (lnErr) {
      // Non-fatal: NIP-05 registered; Lightning address failed
      console.error('[register-identity] DB error (insert lightning):', lnErr.message);
    }
  }

  // ── Clean up any expired reservation for this username ──
  await supabase
    .from('username_reservations')
    .delete()
    .eq('username', username);

  // ── Record rate limit event ──
  await recordRateLimitEvent(supabase, pubkey, clientIP);

  const nip05 = `${username}@${requestedDomain}`;

  console.log('[register-identity] registered', { username, nip05 });

  return {
    statusCode: 201,
    headers: {
      ...corsHeaders(requestOrigin),
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
    body: JSON.stringify({
      success: true,
      nip05,
      ...(lud16 ? { lud16 } : {}),
    }),
  };
};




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
 * in Supabase (S1 invariant).
 *
 * Rate limiting: per-pubkey (10/hour) enforced via Supabase rate_limits table.
 *
 * Body: { username: string, lud16?: string }
 * Returns: { success: true, nip05: "username@satnam.pub" }
 */

import type { Handler, HandlerResponse } from "@netlify/functions";
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { verifyNip98 } from '../../src/lib/nip98/verify';
import { checkAndRecordAuthEvent, createSupabaseReplayStore, type SupabaseReplayClient } from './_lib/nip98-replay';
import { enforceSharedRateLimit, createSupabaseRateLimitStore } from './_lib/rate-limit';

// ============================================================================
// Supabase client
// ============================================================================

function getSupabase() {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '';
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  if (!key) {
    // SECURITY: Write operations require the service_role key.
    // Falling back to anon key would silently fail due to RLS, making
    // registrations appear to succeed while actually being rejected.
    throw new Error('SUPABASE_SERVICE_ROLE_KEY is not configured. Write operations require the service role key.');
  }
  return createClient(url, key);
}

// ============================================================================
// Constants
// ============================================================================

const NIP05_DOMAIN = process.env.NIP05_DOMAIN || process.env.VITE_NIP05_DOMAIN || 'satnam.pub'; // legacy, kept for ALLOWED_ORIGINS
// 004 (2026-08-25): unified categorizer — my.* = human, our.* = family/group, agent.* = agent
// Whitelist is root_domain ONLY (config-not-code via NIP05_ROOT_DOMAINS). Subdomain is code allow-list.
const DEFAULT_ROOT_DOMAIN = process.env.NIP05_ROOT_DOMAIN || process.env.NIP05_DOMAIN || process.env.VITE_NIP05_ROOT_DOMAIN || process.env.VITE_NIP05_DOMAIN || 'satnam.pub';
const ROOT_WHITELIST = new Set(
  (
    process.env.NIP05_ROOT_DOMAINS ||
    process.env.NIP05_DOMAINS ||
    process.env.VITE_NIP05_ROOT_DOMAINS ||
    process.env.VITE_NIP05_DOMAINS ||
    'satnam.pub,openagents.com,sovereignhybridcompute.com'
  )
    .split(',')
    .map((d) => d.trim().toLowerCase())
);
const SUBDOMAIN_ALLOW = new Set(['my', 'our', 'agent']);
// Root domain format is enforced by ROOT_WHITELIST membership for auto-created rows;
// imported LN addresses bypass the whitelist but must still be a valid host (checked via URL parsing).
const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000; // 1 hour
const RATE_LIMIT_MAX_PER_PUBKEY = 10; // 10 registrations/hour per pubkey
const RATE_LIMIT_WINDOW_IP_MS = 60_000; // 1 minute
const RATE_LIMIT_MAX_IP = 20;
const USERNAME_REGEX = /^[a-z0-9][a-z0-9_-]{1,62}[a-z0-9]$|^[a-z0-9]{1,64}$/;
const MAX_USERNAME_LENGTH = 64;
const MIN_USERNAME_LENGTH = 3;
const LUD16_REGEX = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

// ============================================================================
// Security headers (auth'd endpoint — no wildcard CORS)
// ============================================================================

// Layer 2 fix (2026-08-24): EXACT origin matching — startsWith() prefix matching
// admitted lookalike origins such as https://satnam.pub.evil.com
// 004: allow my./our./agent. subdomains for all whitelisted roots
const ALLOWED_ORIGINS = new Set([
  `https://${NIP05_DOMAIN}`,
  `https://my.${DEFAULT_ROOT_DOMAIN}`,
  `https://our.${DEFAULT_ROOT_DOMAIN}`,
  `https://agent.${DEFAULT_ROOT_DOMAIN}`,
  'https://satnam.pub',
  'https://my.satnam.pub',
  'https://our.satnam.pub',
  'https://agent.satnam.pub',
  'https://my.openagents.com',
  'https://our.openagents.com',
  'https://agent.openagents.com',
  'https://my.sovereignhybridcompute.com',
  'https://our.sovereignhybridcompute.com',
  'https://agent.sovereignhybridcompute.com',
  'http://localhost:5173',
  'http://localhost:8888',
]);

function corsHeaders(origin?: string): Record<string, string> {
  const resolvedOrigin: string =
    origin && ALLOWED_ORIGINS.has(origin)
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
    ((headers['x-forwarded-for'] || '').split(',')[0] ?? '').trim() ||
    (headers['x-real-ip'] ?? 'unknown')
  );
}

// ============================================================================
// Per-pubkey rate limiting (Supabase rate_limits table)
// ============================================================================

async function checkPubkeyRateLimit(
  supabase: SupabaseClient<any>,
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

  const total = (data ?? []).reduce((sum, row) => sum + ((row as { request_count?: number }).request_count ?? 0), 0);
  return total < RATE_LIMIT_MAX_PER_PUBKEY;
}

async function recordRateLimitEvent(
  supabase: SupabaseClient<any>,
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
  supabase: SupabaseClient<any>,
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
    (sum, row) => sum + ((row as { request_count?: number }).request_count ?? 0),
    0
  );
  return total < RATE_LIMIT_MAX_PER_PUBKEY;
}

async function recordBotActionRateLimitEvent(
  supabase: SupabaseClient<any>,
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
  supabase: SupabaseClient<any>,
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
    createSupabaseRateLimitStore(),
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
  const bodyBytes = event.body
    ? new TextEncoder().encode(event.isBase64Encoded ? atob(event.body) : event.body)
    : undefined;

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
      createSupabaseReplayStore(supabase as unknown as SupabaseReplayClient),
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
    body = JSON.parse(event.body || '{}');
  } catch {
    return errorResponse(400, 'Invalid JSON body', requestOrigin);
  }

  const action = (body.action || 'register').toLowerCase();
  if (!['register', 'update', 'rotate', 'group_create', 'member_consent', 'agent_deploy',
       'bot_bind', 'bot_delegate', 'bot_approval_policy'].includes(action)) {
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
      nprofile?: string;
      relay_hints?: string[];
    };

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
    if (bb.nprofile && /nsec1/i.test(bb.nprofile)) {
      return errorResponse(400, 'nprofile must not contain an nsec1 key', requestOrigin);
    }
    if (bb.relay_hints !== undefined) {
      if (!Array.isArray(bb.relay_hints) || !bb.relay_hints.every((h) => typeof h === 'string' && /^wss:\/\/[^\s]+$/i.test(h))) {
        return errorResponse(400, 'relay_hints must all be wss:// urls', requestOrigin);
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
    if (bb.role === 'offspring') {
      if (!bb.parent_binding_id || !UUID_REGEX.test(bb.parent_binding_id)) {
        return errorResponse(400, 'offspring requires a parent_binding_id uuid', requestOrigin);
      }
      const { data: parentBinding, error: parentErr } = await supabase
        .from('nostr_identity_bindings')
        .select('id, role, birth_depth')
        .eq('id', bb.parent_binding_id)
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
      parentBindingId = bb.parent_binding_id;
    } else if (bb.parent_binding_id) {
      return errorResponse(400, 'an adult binding must not carry a parent_binding_id', requestOrigin);
    }

    const { data: binding, error: bindErr } = await supabase
      .from('nostr_identity_bindings')
      .insert({
        pubkey: bb.bot_pubkey,
        custody_mode: bb.custody_mode,
        status: 'active',
        group_id: bb.group_id,
        role: bb.role,
        parent_binding_id: parentBindingId,
        birth_depth: birthDepth,
        ...(bb.nprofile ? { nprofile: bb.nprofile } : {}),
        ...(bb.relay_hints && bb.relay_hints.length > 0 ? { relay_hints: bb.relay_hints } : {}),
      })
      .select('id')
      .single();

    if (bindErr || !binding) {
      if (bindErr?.code === '23505') {
        return errorResponse(409, 'This pubkey is already bound in this group', requestOrigin);
      }
      console.error('[register-identity] DB error (binding insert):', bindErr?.message);
      return errorResponse(500, 'Internal server error', requestOrigin);
    }
    const bindingId = (binding as { id: string }).id;

    // The role grant mirrors the binding role. This writes NO group_members row,
    // so bot authority never creates a membership (plan §7.5).
    const { error: grantErr } = await supabase.from('role_grants').insert({
      group_id: bb.group_id,
      subject_pubkey: bb.bot_pubkey,
      role: bb.role,
      granted_by_pubkey: pubkey,
      status: 'active',
    });
    if (grantErr) {
      console.error('[register-identity] DB error (role grant insert):', grantErr.message);
      return errorResponse(500, 'Internal server error', requestOrigin);
    }

    await recordBotActionRateLimitEvent(supabase, pubkey);
    return {
      statusCode: 201,
      headers: { ...corsHeaders(requestOrigin), 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
      body: JSON.stringify({
        success: true,
        binding_id: bindingId,
        group_id: bb.group_id,
        role: bb.role,
        birth_depth: birthDepth,
        status: 'active',
      }),
    };
  }

  // ── Action routing: CR-Claim/Foundry — delegated authority (010) ──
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
    };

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
      if (typeof db.relay_url !== 'string' || !/^wss:\/\/[^\s]+$/i.test(db.relay_url)) {
        return errorResponse(400, 'relay_url must be a wss:// url', requestOrigin);
      }
    }

    const delegateAuthority = await requireActiveGuardianOrSteward(supabase, db.group_id, pubkey);
    if (!delegateAuthority.ok) {
      return errorResponse(delegateAuthority.statusCode, delegateAuthority.message, requestOrigin);
    }

    // A delegation is only meaningful to an identity already bound in the group.
    const { data: delegateeBinding, error: delegateeErr } = await supabase
      .from('nostr_identity_bindings')
      .select('id')
      .eq('pubkey', db.delegatee_pubkey)
      .eq('group_id', db.group_id)
      .maybeSingle();
    if (delegateeErr) {
      console.error('[register-identity] DB error (delegatee binding lookup):', delegateeErr.message);
      return errorResponse(500, 'Internal server error', requestOrigin);
    }
    if (!delegateeBinding) {
      return errorResponse(400, 'delegatee has no binding in this group', requestOrigin);
    }

    const { data: delegation, error: delegationErr } = await supabase
      .from('delegated_authority')
      .insert({
        delegator_pubkey: pubkey,
        delegatee_pubkey: db.delegatee_pubkey,
        // Condition 2: always NULL. Never a client-supplied string.
        delegation_token: null,
        allowed_kinds: db.allowed_kinds,
        group_id: db.group_id,
        status: 'active',
        expires_at: expiresAt,
        ...(typeof db.relay_url === 'string' ? { relay_url: db.relay_url } : {}),
      })
      .select('id')
      .single();
    if (delegationErr || !delegation) {
      console.error('[register-identity] DB error (delegation insert):', delegationErr?.message);
      return errorResponse(500, 'Internal server error', requestOrigin);
    }

    await recordBotActionRateLimitEvent(supabase, pubkey);
    return {
      statusCode: 201,
      headers: { ...corsHeaders(requestOrigin), 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
      body: JSON.stringify({
        success: true,
        delegation_id: (delegation as { id: string }).id,
        group_id: db.group_id,
        expires_at: expiresAt,
      }),
    };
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

  const domainParts = rawDomain.split('.');
  if (domainParts.length < 3) {
    return errorResponse(400, `Invalid categorized domain: ${rawDomain} (expected subdomain.root, e.g. my.satnam.pub)`, requestOrigin);
  }
  const root_domain = domainParts.slice(-2).join('.');
  const subdomain_prefix = domainParts.slice(0, -2).join('.');
  const requestedDomain = rawDomain; // for messages/back-compat

  if (!SUBDOMAIN_ALLOW.has(subdomain_prefix) || !ROOT_WHITELIST.has(root_domain)) {
    return errorResponse(403, `Domain not whitelisted: ${requestedDomain} (subdomain must be my/our/agent, root must be whitelisted)`, requestOrigin);
  }

  const usernameError = validateUsername(username);
  if (usernameError) {
    return errorResponse(400, usernameError, requestOrigin);
  }

  if (lud16 && !LUD16_REGEX.test(lud16)) {
    return errorResponse(400, 'Invalid Lightning address format (expected user@domain.tld)', requestOrigin);
  }

  // ── Per-pubkey rate limit (Supabase) ──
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
    if (rParts.length < 3) return errorResponse(400, `Invalid categorized domain: ${rawRotateDomain}`, requestOrigin);
    const r_root = rParts.slice(-2).join('.');
    const r_sub = rParts.slice(0, -2).join('.');

    if (!username || !/^[0-9a-f]{64}$/.test(successor)) {
      return errorResponse(400, 'rotate requires username and 64-hex successor_pubkey', requestOrigin);
    }
    if (!SUBDOMAIN_ALLOW.has(r_sub) || !ROOT_WHITELIST.has(r_root)) {
      return errorResponse(403, `Domain not whitelisted: ${rawRotateDomain}`, requestOrigin);
    }
    // Self-rotation is a no-op and almost certainly a client bug.
    if (successor === pubkey) {
      return errorResponse(400, 'successor_pubkey must differ from the authenticating key', requestOrigin);
    }

    // Only the CURRENT owner may rotate. The record's pubkey must equal the
    // NIP-98-authenticated (old) key.
    const { data: owned, error: ownedErr } = await supabase
      .from('nip05_identifiers')
      .select('id, pubkey')
      .eq('username', username)
      .eq('subdomain_prefix', r_sub)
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
    const { data: successorTaken, error: takenErr } = await supabase
      .from('nip05_identifiers')
      .select('username')
      .eq('subdomain_prefix', r_sub)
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

    await recordRateLimitEvent(supabase, pubkey, clientIP);
    console.log('[register-identity] rotated', { username, domain: `${r_sub}.${r_root}` });
    return {
      statusCode: 200,
      headers: {
        ...corsHeaders(requestOrigin),
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
      },
      body: JSON.stringify({ success: true, nip05: `${username}@${r_sub}.${r_root}`, rotated_to: successor }),
    };
  }

  // ── Action routing: update path (owner-only mutation, no new identity) ──
  if (action === 'update') {
    // M-2 / W2-3 fix (2026-08-25): scope the ownership check to the exact
    // categorized domain (subdomain_prefix + root_domain). The unique index
    // permits the same username across categorizers (my/our/agent × roots);
    // the previous username+pubkey-only check could match a row on a DIFFERENT
    // domain than requested — cross-domain mutation, or a maybeSingle()
    // multiple-rows error when the pubkey owns the name on 2+ domains.
    const { data: owned, error: ownedErr } = await supabase
      .from('nip05_identifiers')
      .select('username')
      .eq('username', username)
      .eq('subdomain_prefix', subdomain_prefix)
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

    if (lud16) {
      if (!LUD16_REGEX.test(lud16)) {
        return errorResponse(400, 'Invalid Lightning address format (expected user@domain.tld)', requestOrigin);
      }
      const lud16DomainRaw2 = (lud16.split('@')[1] ?? `my.${DEFAULT_ROOT_DOMAIN}`).toLowerCase();
      const ludParts2 = lud16DomainRaw2.split('.');
      const ludRoot2 = ludParts2.slice(-2).join('.');
      const ludSub2 = ludParts2.slice(0, -2).join('.') || 'my';
      const isImported2 = lud16DomainRaw2 !== `${subdomain_prefix}.${root_domain}` && lud16DomainRaw2 !== requestedDomain;
      const { error: updErr } = await supabase
        .from('lightning_addresses')
        .upsert({
          username,
          subdomain_prefix: isImported2 ? ludSub2 : subdomain_prefix,
          root_domain: isImported2 ? ludRoot2 : root_domain,
          lnurl_callback: `https://${lud16DomainRaw2}/.well-known/lnurlp/${username}`,
          is_imported: isImported2,
          min_sendable_msats: 1000,
          max_sendable_msats: 100000000000,
          metadata_json: JSON.stringify([['text/identifier', `${lud16}`]]),
        });
      if (updErr) {
        console.error('[register-identity] DB error (update lightning):', updErr.message);
        return errorResponse(500, 'Internal server error', requestOrigin);
      }
    }

    await recordRateLimitEvent(supabase, pubkey, clientIP);
    // For update path, return the existing NIP-05 (username's current categorized domain)
    // If we have subdomain context from the request, use it; otherwise lookup would be needed.
    // Pragmatic: use the requested domain for human updates (my.*) as that's the human directory.
    const updateNip05 = `${username}@${subdomain_prefix}.${root_domain}`;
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
  const { data: existingIdent, error: identCheckErr } = await supabase
    .from('nip05_identifiers')
    .select('username')
    .eq('username', username)
    .eq('subdomain_prefix', subdomain_prefix)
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




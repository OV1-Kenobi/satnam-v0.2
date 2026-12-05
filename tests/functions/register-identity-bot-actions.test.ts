/**
 * @file register-identity-bot-actions.test.ts
 * @description C12 — the three additive bot authority actions on the PRESERVED
 * `register-identity` function (`bot_bind`, `bot_delegate`,
 * `bot_approval_policy`), plus the security conditions that govern them.
 *
 * Conditions folded in here:
 *
 *  - Condition 1 (rate-limit posture, finding SEC-CF-PLAN-01): the three actions
 *    carry their OWN per-pubkey counter under endpoint
 *    `register-identity:bot` and do NOT consume the caller's NIP-05 registration
 *    counter (`register-identity`). Asserted by observing which endpoint the
 *    limit query actually filters on, by forcing the 429 at the bot threshold,
 *    and by asserting the row a successful action records.
 *
 *  - Condition 2 (delegation_token, finding SEC-CF-PLAN-02): a client-supplied
 *    token is REFUSED with 400 and no row is written; when no token is supplied
 *    the inserted row carries `delegation_token: null` in every case.
 *
 *  - Condition 10 (migration-application CODE gate): the named gate is the
 *    application-level constant and it is still closed
 *    (`BOT_ACTIONS_MIGRATION_APPLICATION_CONFIRMED = false`), so no test here
 *    pretends those tables are live in code. The migration FILES are a separate
 *    authority: the founder lifted the 008-011 file gate on 2026-10-08, and after
 *    the 2026-10-22 readiness review of 008/009 those files carry an APPROVAL
 *    MARKER instead of the DRAFT / DO NOT APPLY banner. Lifting a file banner
 *    does not flip this constant, and nothing in this slice changes it.
 *
 *  - Condition 11 (dependency count): `dependencies` is 21 (the plan said 22 —
 *    that was wrong; `devDependencies` is the 22), against the S8 ceiling of 22,
 *    and `netlify/functions` still holds exactly 8 `.ts` files (S9).
 *
 * The Supabase and NIP-98 doubles mirror the shapes already established in
 * `tests/functions/netlify-functions.test.ts`, including the table-aware insert
 * double and the FILTER-AWARE `group_members` select that makes the
 * `status: 'active'` filter provably effective rather than merely present
 * (an invited row under a status='active' filter yields null, as PostgREST would).
 */

import { describe, it, expect, vi, afterEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import type { HandlerEvent } from '@netlify/functions';

vi.mock('../../netlify/functions/_lib/neon-client', () => {
  const getNeonClient = vi.fn();
  return {
    getNeonClient,
    getSharedNeonClient: () => getNeonClient(),
  };
});

vi.mock('../../src/lib/nip98/verify', () => ({
  verifyNip98: vi.fn(),
}));

import { verifyNip98 } from '../../src/lib/nip98/verify';
import { BOT_ACTIONS_MIGRATION_APPLICATION_CONFIRMED } from '../../src/lib/claim/claim-path';
import { GENESIS_PREV_HASH, computeRowHash, computeSpecHash } from '../../src/lib/bots/spawn-log';
import type { SpawnEventRow, SpawnSpecPayload } from '../../src/lib/bots/spawn-log';

process.env.DATABASE_URL = 'postgresql://test:test@ep-test-pooler.us-east-1.aws.neon.tech/neondb?sslmode=require';

const ROOT = process.cwd();
const GROUP = '11111111-2222-3333-4444-555555555555';
const PARENT_BINDING = 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';
const CALLER = 'a'.repeat(64);
const BOT = 'b'.repeat(64);
const DELEGATEE = 'c'.repeat(64);
const RATE_LIMIT_MAX_PER_PUBKEY = 10;

afterEach(() => {
  vi.clearAllMocks();
});

// ---------------------------------------------------------------------------
// Event + auth helpers
// ---------------------------------------------------------------------------

type HandlerResponse = { statusCode?: number; headers?: Record<string, string>; body?: string } | undefined;
type Handler = (event: HandlerEvent, ctx: unknown) => Promise<HandlerResponse>;

function makeEvent(body: Record<string, unknown>): HandlerEvent {
  return {
    httpMethod: 'POST',
    path: '/.netlify/functions/register-identity',
    queryStringParameters: null,
    headers: { host: 'satnam.pub', origin: 'https://satnam.pub', authorization: 'Nostr test' },
    body: JSON.stringify(body),
    isBase64Encoded: false,
    rawUrl: 'https://satnam.pub/.netlify/functions/register-identity',
    rawQuery: '',
    multiValueQueryStringParameters: null,
    multiValueHeaders: {},
  };
}

function authOk(pubkey: string = CALLER): void {
  vi.mocked(verifyNip98).mockReturnValue({ authenticated: true, pubkey, eventId: 'e'.repeat(64) });
}

function authFail(): void {
  vi.mocked(verifyNip98).mockReturnValue({ authenticated: false, reason: 'missing_header' });
}

async function loadHandler(): Promise<Handler> {
  vi.resetModules();
  const mod = await import('../../netlify/functions/register-identity');
  return mod.handler as unknown as Handler;
}

// ---------------------------------------------------------------------------
// Table-aware Supabase double
// ---------------------------------------------------------------------------

interface MockState {
  touched: string[];
  inserts: Record<string, Array<Record<string, unknown>>>;
  updates: Array<{ table: string; payload: unknown }>;
  /** Every .eq/.in filter applied, per table, across the whole request. */
  filters: Record<string, Array<[string, unknown]>>;
  /** Rows the handler's SELECTs can see, per table (PostgREST emulation). */
  rows: Record<string, Array<Record<string, unknown>>>;
  /** Every rpc call, with its argument object. */
  rpcCalls: Array<{ fn: string; args: Record<string, unknown> }>;
}

interface MockOptions {
  /** The caller's stored membership row, or null for "no row". */
  membership?: { role: string; status: string } | null;
  /** Rows the bot per-pubkey limit query will see. */
  botRateLimitCount?: number | null;
  parentBinding?: { id: string; role: string; birth_depth: number } | null;
  delegateeBinding?: { id: string } | null;
  bindingInsert?: { id?: string; error?: { code?: string; message?: string } | null };
  policyInsert?: { id?: string; error?: { code?: string; message?: string } | null };
  /** A forced failure on the spawn_events insert (WP-D chain tests). */
  spawnInsert?: { code?: string; message?: string } | null;
  /** The rpc outcome for `da_supersede_and_insert`. */
  rpc?: { data?: unknown; error?: { code?: string; message?: string } | null };
  /** A stored binding row that supersedes the option-derived defaults. */
  bindingRows?: Array<Record<string, unknown>>;
}

const SPAWN_CREATED_AT = '2026-10-21T09:14:22.431Z';
/**
 * A UUID-shaped binding id. The canonicaliser refuses a non-UUID `binding_id`
 * (`09` §8.3), and WP-D hashes nothing itself, so the double must hand the handler
 * a value `spawn-log.ts` can hash.
 */
const BINDING_UUID = 'b1b1b1b1-b1b1-4b1b-8b1b-b1b1b1b1b1b1';

/** Keep a supplied id when it is a UUID; otherwise use the double's own. */
function asUuid(value: string | undefined, fallback: string): string {
  return value !== undefined && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(value)
    ? value
    : fallback;
}

/** A full binding row, because WP-D's reads select every column they use. */
function bindingRow(over: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: BINDING_UUID,
    group_id: GROUP,
    pubkey: DELEGATEE,
    role: 'adult',
    status: 'active',
    custody_mode: 'local_signer',
    parent_binding_id: null,
    birth_depth: 0,
    expires_at: null,
    relay_hints: null,
    ...over,
  };
}

/**
 * A birth row for `pubkey`, hashed with the REAL composition so the connectedness
 * verifier accepts it. WP-D hashes nothing itself, and neither does this double:
 * the row it seeds is one `spawn-log.ts` would have produced.
 */
function birthRowFor(input: {
  seq: number;
  bindingId: string;
  pubkey: string;
  groupId?: string;
  prevHash?: string;
  createdAt?: string;
}): Record<string, unknown> {
  const spec: SpawnSpecPayload = {
    birth_depth: 0,
    custody_mode: 'local_signer',
    delegation_allowed_kinds: [],
    expires_at: null,
    group_id: input.groupId ?? GROUP,
    parent_binding_id: null,
    relay_hints: [],
    role: 'adult',
    spec_version: 1,
    subject_pubkey: input.pubkey,
  };
  const specHash = computeSpecHash(spec);
  const draft: SpawnEventRow = {
    seq: input.seq,
    binding_id: input.bindingId,
    created_at: input.createdAt ?? SPAWN_CREATED_AT,
    delegation_id: null,
    event_type: 'birth',
    group_id: input.groupId ?? GROUP,
    parent_pubkey: null,
    role: 'adult',
    row_version: 1,
    spec_hash: specHash,
    subject_pubkey: input.pubkey,
    terminal_status: null,
    prev_hash: input.prevHash ?? GENESIS_PREV_HASH,
    row_hash: '',
  };
  return { ...draft, spec, row_hash: computeRowHash(draft) };
}

async function installMock(opts: MockOptions = {}): Promise<MockState> {
  const { getNeonClient: createClient } = await import('../../netlify/functions/_lib/neon-client');
  const state: MockState = {
    touched: [],
    inserts: {},
    updates: [],
    filters: {},
    rows: {},
    rpcCalls: [],
  };

  // ── seeded rows ───────────────────────────────────────────────────────────
  // The delegatee's binding and its birth, when the option names one. A binding
  // without a birth cannot be delegated to under WP-D (no spec_hash), so every
  // success case needs both.
  const delegateeRow =
    opts.delegateeBinding === undefined || opts.delegateeBinding === null
      ? null
      : bindingRow({ id: asUuid(opts.delegateeBinding.id, BINDING_UUID), pubkey: DELEGATEE });
  if (delegateeRow) {
    state.rows['nostr_identity_bindings'] = [delegateeRow];
    state.rows['spawn_events'] = [
      birthRowFor({
        seq: 1,
        bindingId: String(delegateeRow['id']),
        pubkey: DELEGATEE,
      }),
    ];
  }
  if (opts.bindingRows) {
    state.rows['nostr_identity_bindings'] = [...opts.bindingRows];
  }

  /** Apply the recorded eq filters to a table's stored rows. */
  function applyFilters(
    table: string,
    filters: Array<[string, unknown]>,
  ): Array<Record<string, unknown>> {
    const rows = state.rows[table] ?? [];
    return rows.filter((row) => filters.every(([col, val]) => row[col] === val));
  }

  /** Per-insert outcome, keyed by table, computed lazily so seq is the real one. */
  function insertOutcome(
    table: string,
    stored: Record<string, unknown> | null,
  ): { data: Record<string, unknown> | null; error: { code?: string; message?: string } | null } {
    if (table === 'nostr_identity_bindings') {
      const configured = opts.bindingInsert;
      if (configured?.error) return { data: null, error: configured.error };
      return { data: { id: asUuid(configured?.id, BINDING_UUID) }, error: null };
    }
    if (table === 'approval_policies') {
      const configured = opts.policyInsert;
      if (configured?.error) return { data: null, error: configured.error };
      return { data: { id: configured?.id ?? 'policy-id-1' }, error: null };
    }
    if (table === 'spawn_events') {
      if (opts.spawnInsert) return { data: null, error: opts.spawnInsert };
      return { data: { seq: stored?.['seq'] }, error: null };
    }
    return { data: { id: 'row-id-1' }, error: null };
  }

  function selectRows(table: string, filters: Array<[string, unknown]>): unknown {
    if (table === 'rate_limits') {
      // Only the BOT endpoint yields rows here, so a bot action is limited by
      // its own counter and never by the NIP-05 counter.
      const isBotEndpoint = filters.some(([c, v]) => c === 'endpoint' && v === 'register-identity:bot');
      if (!isBotEndpoint) return [];
      const count = opts.botRateLimitCount ?? 0;
      return count > 0 ? [{ request_count: count }] : [];
    }
    // Generic PostgREST emulation: the stored rows that satisfy every filter.
    return applyFilters(table, filters);
  }

  function maybeSingleRow(table: string, filters: Array<[string, unknown]>): unknown {
    if (table === 'group_members') {
      // Faithful PostgREST emulation: the filters must have been APPLIED and the
      // stored row must SATISFY them, so an invited row cannot authorize.
      const filtersOk =
        filters.some(([c]) => c === 'group_id') &&
        filters.some(([c]) => c === 'member_pubkey') &&
        filters.some(([c]) => c === 'role') &&
        filters.some(([c, v]) => c === 'status' && v === 'active');
      const row = opts.membership ?? null;
      const rowSatisfies =
        !!row &&
        row.status === 'active' &&
        ['guardian', 'steward'].includes(row.role);
      return filtersOk && rowSatisfies ? row : null;
    }
    if (table === 'nostr_identity_bindings') {
      // The lineage parent lookup is by id and is configured directly; every
      // other lookup reads the stored rows (the delegatee read, and the
      // completion path's draft read).
      if (filters.some(([c]) => c === 'id')) {
        if (opts.parentBinding !== undefined) {
          return opts.parentBinding === null
            ? null
            : {
                ...opts.parentBinding,
                group_id: GROUP,
                pubkey: 'd'.repeat(64),
                status: 'active',
                custody_mode: 'local_signer',
                parent_binding_id: null,
                expires_at: null,
                relay_hints: null,
              };
        }
      }
      return applyFilters(table, filters)[0] ?? null;
    }
    return applyFilters(table, filters)[0] ?? null;
  }

  vi.mocked(createClient).mockReturnValue(({
    rpc: (fn: string, args: Record<string, unknown>) => {
      state.rpcCalls.push({ fn, args });
      if (fn === 'da_supersede_and_insert' && !opts.rpc?.error) {
        // The real function inserts the successor; the double records the row so
        // the read-back that builds the commitment sees what the function wrote.
        // The id is UUID-shaped because `09` §4.1's column is a uuid.
        const newId =
          typeof opts.rpc?.data === 'string'
            ? opts.rpc.data
            : `00000000-0000-4000-8000-${String(state.rpcCalls.length).padStart(12, '0')}`;
        (state.rows['delegated_authority'] ||= []).push({
          id: newId,
          group_id: args['p_group_id'],
          delegator_pubkey: args['p_delegator'],
          delegatee_pubkey: args['p_delegatee'],
          allowed_kinds: args['p_allowed_kinds'],
          expires_at: args['p_expires_at'],
          status: 'active',
        });
        return Promise.resolve({ data: opts.rpc?.data ?? newId, error: null });
      }
      if (fn === 'da_supersede_and_insert') {
        return Promise.resolve({ data: null, error: opts.rpc?.error ?? null });
      }
      return Promise.resolve({ data: null, error: null });
    },
    from: (table: string) => {
      state.touched.push(table);
      const filters: Array<[string, unknown]> = [];
      const all = (state.filters[table] ||= []);
      const note = (col: string, val: unknown): void => {
        filters.push([col, val]);
        all.push([col, val]);
      };

      const selectChain: Record<string, unknown> = {};
      selectChain['eq'] = (c: string, v: unknown) => {
        note(c, v);
        return selectChain;
      };
      selectChain['in'] = (c: string, v: unknown) => {
        note(c, v);
        return selectChain;
      };
      selectChain['gte'] = async () => ({ data: selectRows(table, filters), error: null });
      selectChain['gt'] = () => selectChain;
      selectChain['lt'] = () => selectChain;
      selectChain['not'] = () => selectChain;
      selectChain['order'] = () => selectChain;
      selectChain['range'] = () => selectChain;
      selectChain['limit'] = () => selectChain;
      // Awaited directly, as the proof read and the active-delegation count are.
      selectChain['then'] = (resolve: (value: { data: unknown; error: unknown }) => unknown) =>
        resolve({ data: selectRows(table, filters), error: null });
      selectChain['maybeSingle'] = async () => ({ data: maybeSingleRow(table, filters), error: null });
      selectChain['single'] = async () => ({ data: maybeSingleRow(table, filters), error: null });

      let lastStored: Record<string, unknown> | null = null;
      let lastUpdate: unknown = null;

      const insertChain = {
        select: () => ({
          single: async () => insertOutcome(table, lastStored),
          maybeSingle: async () => insertOutcome(table, lastStored),
        }),
        // Some callers await the insert directly (role_grants, rate_limits).
        then: (resolve: (value: { error: unknown }) => unknown) =>
          resolve({ error: insertOutcome(table, lastStored).error }),
      };

      const updateChain: Record<string, unknown> = {};
      const updateFilters: Array<[string, unknown]> = [];
      updateChain['eq'] = (col: string, val: unknown) => {
        updateFilters.push([col, val]);
        return updateChain;
      };
      updateChain['then'] = (resolve: (value: { error: unknown }) => unknown) => {
        // Apply the update to the stored rows too: WP-D reads the binding back
        // after promoting it, so a double that only recorded the call would report
        // the pre-activation status in the commitment.
        const patch = lastUpdate as Record<string, unknown>;
        for (const row of state.rows[table] ?? []) {
          if (updateFilters.every(([col, val]) => row[col] === val)) Object.assign(row, patch);
        }
        return resolve({ error: null });
      };

      return {
        select: () => selectChain,
        insert: (rows: unknown) => {
          const list = (Array.isArray(rows) ? rows : [rows]) as Array<Record<string, unknown>>;
          (state.inserts[table] ||= []).push(...list);
          // A forced failure must NOT become a visible row: a double that stored
          // the row anyway would make the completion path find the draft its own
          // failed insert had just created.
          const failed =
            (table === 'nostr_identity_bindings' && opts.bindingInsert?.error) ||
            (table === 'approval_policies' && opts.policyInsert?.error) ||
            (table === 'spawn_events' && opts.spawnInsert);
          if (failed) return insertChain;
          for (const row of list) {
            const stored: Record<string, unknown> = { ...row };
            const bucket = (state.rows[table] ||= []);
            // Emulate the column default the database supplies.
            if (stored['id'] === undefined) {
              if (table === 'nostr_identity_bindings') {
                stored['id'] = asUuid(opts.bindingInsert?.id, BINDING_UUID);
              } else if (table === 'approval_policies') {
                stored['id'] = opts.policyInsert?.id ?? 'policy-id-1';
              }
            }
            if (table === 'spawn_events') stored['seq'] = bucket.length + 1;
            bucket.push(stored);
            lastStored = stored;
          }
          return insertChain;
        },
        update: (payload: unknown) => {
          state.updates.push({ table, payload });
          lastUpdate = payload;
          return updateChain;
        },
        upsert: async () => ({ error: null }),
        delete: () => ({ eq: async () => ({ error: null }), lt: async () => ({ error: null }) }),
      };
    },
  } as unknown) as ReturnType<typeof createClient>);

  return state;
}

// ---------------------------------------------------------------------------
// Bodies
// ---------------------------------------------------------------------------

const futureIso = (days = 365): string => new Date(Date.now() + days * 86_400_000).toISOString();

const bindBody = (over: Record<string, unknown> = {}): Record<string, unknown> => ({
  action: 'bot_bind',
  group_id: GROUP,
  bot_pubkey: BOT,
  custody_mode: 'local_signer',
  role: 'adult',
  ...over,
});

const delegateBody = (over: Record<string, unknown> = {}): Record<string, unknown> => ({
  action: 'bot_delegate',
  group_id: GROUP,
  delegatee_pubkey: DELEGATEE,
  allowed_kinds: [1, 4, 42],
  expires_at: futureIso(),
  ...over,
});

const policyBody = (over: Record<string, unknown> = {}): Record<string, unknown> => ({
  action: 'bot_approval_policy',
  group_id: GROUP,
  action_kind: 'spend_above_threshold',
  required_role: 'guardian',
  threshold: 2,
  approver_pubkeys: ['1'.repeat(64), '2'.repeat(64)],
  ...over,
});

const actions: Array<[string, Record<string, unknown>]> = [
  ['bot_bind', bindBody()],
  ['bot_delegate', delegateBody()],
  ['bot_approval_policy', policyBody()],
];

const ACTIVE_GUARDIAN = { role: 'guardian', status: 'active' } as const;

// ---------------------------------------------------------------------------
// C12 — NIP-98 before any business logic
// ---------------------------------------------------------------------------

describe('C12 — the three actions refuse unauthenticated callers before any business logic', () => {
  for (const [action, body] of actions) {
    it(`${action}: returns 401 and touches no table but rate_limit_counters`, async () => {
      const handler = await loadHandler();
      const state = await installMock();
      authFail();

      const result = await handler(makeEvent(body), {} as never);

      expect(result?.statusCode).toBe(401);
      expect(JSON.parse(result?.body || '{}').error).toMatch(/Unauthorized/i);
      // Mirrors the existing S10-style assertion: the flood-defence counter is
      // the only table an unauthenticated caller may reach.
      const businessTables = state.touched.filter((t) => t !== 'rate_limit_counters');
      expect(businessTables).toEqual([]);
      expect(state.touched).not.toContain('nostr_identity_bindings');
      expect(state.touched).not.toContain('role_grants');
      expect(state.touched).not.toContain('delegated_authority');
      expect(state.touched).not.toContain('approval_policies');
    });
  }
});

// ---------------------------------------------------------------------------
// C12 — authority: an active guardian or steward of that exact group only
// ---------------------------------------------------------------------------

describe('C12 — authority is an active guardian/steward of the exact group', () => {
  for (const [action, body] of actions) {
    it(`${action}: an INVITED guardian is refused with 403 and writes nothing`, async () => {
      const handler = await loadHandler();
      const state = await installMock({ membership: { role: 'guardian', status: 'invited' } });
      authOk();

      const result = await handler(makeEvent(body), {} as never);

      expect(result?.statusCode).toBe(403);
      expect(JSON.parse(result?.body || '{}').error).toMatch(/guardians\/stewards/i);
      // Only infrastructure tables (the replay ledger, the flood counter) may be
      // touched: no authority row is written by a refused caller.
      expect(businessTablesWritten(state)).toEqual([]);
    });
  }

  for (const [action, body] of actions) {
    it(`${action}: a caller with no membership row is refused with 403`, async () => {
      const handler = await loadHandler();
      await installMock({ membership: null });
      authOk();

      const result = await handler(makeEvent(body), {} as never);
      expect(result?.statusCode).toBe(403);
    });
  }

  it('the membership query really applies the status=active filter (the double honours filters)', async () => {
    const handler = await loadHandler();
    const state = await installMock({ membership: { role: 'steward', status: 'active' } });
    authOk();

    const result = await handler(makeEvent(bindBody()), {} as never);
    expect(result?.statusCode).toBe(201);
    const applied = state.filters['group_members'] ?? [];
    expect(applied.some(([c, v]) => c === 'status' && v === 'active')).toBe(true);
    expect(applied.some(([c, v]) => c === 'group_id' && v === GROUP)).toBe(true);
    expect(applied.some(([c]) => c === 'member_pubkey')).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// C12 — bot_bind validation and lineage
// ---------------------------------------------------------------------------

describe('C12 — bot_bind: roles, lineage and server-computed depth', () => {
  it('refuses role guardian and role steward — those are human custody roles', async () => {
    const handler = await loadHandler();
    await installMock({ membership: ACTIVE_GUARDIAN });
    authOk();

    for (const role of ['guardian', 'steward']) {
      const result = await handler(makeEvent(bindBody({ role })), {} as never);
      expect(result?.statusCode).toBe(400);
      expect(JSON.parse(result?.body || '{}').error).toMatch(/role must be adult or offspring/);
    }
  });

  it('refuses a bot pubkey that is not 64-hex, and an unsupported custody mode', async () => {
    const handler = await loadHandler();
    await installMock({ membership: ACTIVE_GUARDIAN });
    authOk();

    const badPubkey = await handler(makeEvent(bindBody({ bot_pubkey: 'nope' })), {} as never);
    expect(badPubkey?.statusCode).toBe(400);
    expect(JSON.parse(badPubkey?.body || '{}').error).toMatch(/64 hex/);

    const badCustody = await handler(makeEvent(bindBody({ custody_mode: 'hardware' })), {} as never);
    expect(badCustody?.statusCode).toBe(400);
    expect(JSON.parse(badCustody?.body || '{}').error).toMatch(/custody_mode/);
  });

  it('an adult bind is depth 0 with no parent, and a client-supplied birth_depth is IGNORED', async () => {
    const handler = await loadHandler();
    const state = await installMock({ membership: ACTIVE_GUARDIAN });
    authOk();

    const result = await handler(makeEvent(bindBody({ birth_depth: 99 })), {} as never);

    expect(result?.statusCode).toBe(201);
    const body = JSON.parse(result?.body || '{}');
    expect(body.birth_depth).toBe(0);
    expect(body.status).toBe('active');
    expect(body.role).toBe('adult');

    const row = state.inserts['nostr_identity_bindings']?.[0];
    expect(row?.['birth_depth']).toBe(0);
    expect(row?.['parent_binding_id']).toBeNull();
    // The client value never reaches the insert at all.
    expect(Object.values(row ?? {})).not.toContain(99);
  });

  it('an adult bind carrying a parent_binding_id is refused', async () => {
    const handler = await loadHandler();
    await installMock({ membership: ACTIVE_GUARDIAN });
    authOk();

    const result = await handler(makeEvent(bindBody({ parent_binding_id: PARENT_BINDING })), {} as never);
    expect(result?.statusCode).toBe(400);
    expect(JSON.parse(result?.body || '{}').error).toMatch(/adult binding must not carry a parent/);
  });

  it('an offspring whose parent does not exist in the group is refused', async () => {
    const handler = await loadHandler();
    await installMock({ membership: ACTIVE_GUARDIAN, parentBinding: null });
    authOk();

    const result = await handler(
      makeEvent(bindBody({ role: 'offspring', parent_binding_id: PARENT_BINDING })),
      {} as never,
    );
    expect(result?.statusCode).toBe(400);
    expect(JSON.parse(result?.body || '{}').error).toMatch(/does not exist in this group/);
  });

  it('an offspring parent is refused (an offspring does not birth), and a valid parent yields depth 1', async () => {
    const handler = await loadHandler();

    await installMock({
      membership: ACTIVE_GUARDIAN,
      parentBinding: { id: PARENT_BINDING, role: 'offspring', birth_depth: 1 },
    });
    authOk();
    const refused = await handler(
      makeEvent(bindBody({ role: 'offspring', parent_binding_id: PARENT_BINDING })),
      {} as never,
    );
    expect(refused?.statusCode).toBe(400);
    expect(JSON.parse(refused?.body || '{}').error).toMatch(/cannot create another offspring/);

    const state = await installMock({
      membership: ACTIVE_GUARDIAN,
      parentBinding: { id: PARENT_BINDING, role: 'adult', birth_depth: 0 },
    });
    // INTENTIONAL EXPECTATION CHANGE (WP-D, C-1): an offspring binding now REQUIRES
    // `expires_at` (`015` nib_offspring_expiry_required; `binding-payload.ts`
    // mirrors the same rule client-side). The pre-WP-D version of this case
    // supplied no expiry and expected 201; without one the server now returns 400,
    // because an offspring without a death date cannot be stored at all.
    const ok = await handler(
      makeEvent(
        bindBody({
          role: 'offspring',
          parent_binding_id: PARENT_BINDING,
          birth_depth: 42,
          expires_at: futureIso(),
        }),
      ),
      {} as never,
    );
    expect(ok?.statusCode).toBe(201);
    expect(JSON.parse(ok?.body || '{}').birth_depth).toBe(1);
    expect(state.inserts['nostr_identity_bindings']?.[0]?.['birth_depth']).toBe(1);
  });

  it('refuses an offspring with no parent_binding_id, and an nsec1 paste in nprofile', async () => {
    const handler = await loadHandler();
    await installMock({ membership: ACTIVE_GUARDIAN });
    authOk();

    const noParent = await handler(makeEvent(bindBody({ role: 'offspring' })), {} as never);
    expect(noParent?.statusCode).toBe(400);
    expect(JSON.parse(noParent?.body || '{}').error).toMatch(/parent_binding_id uuid/);

    const nsecPaste = await handler(
      makeEvent(bindBody({ nprofile: 'nprofile1nsec1qqqqqqqq' })),
      {} as never,
    );
    expect(nsecPaste?.statusCode).toBe(400);
    expect(JSON.parse(nsecPaste?.body || '{}').error).toMatch(/nsec1/);
  });

  it('refuses a non-wss relay hint', async () => {
    const handler = await loadHandler();
    await installMock({ membership: ACTIVE_GUARDIAN });
    authOk();

    const result = await handler(makeEvent(bindBody({ relay_hints: ['ws://relay.example'] })), {} as never);
    expect(result?.statusCode).toBe(400);
    expect(JSON.parse(result?.body || '{}').error).toMatch(/wss/);
  });

  it('a duplicate (pubkey, group_id) binding maps to 409, not 500', async () => {
    const handler = await loadHandler();
    const state = await installMock({
      membership: ACTIVE_GUARDIAN,
      bindingInsert: { error: { code: '23505', message: 'duplicate key value' } },
    });
    authOk();

    const result = await handler(makeEvent(bindBody()), {} as never);
    expect(result?.statusCode).toBe(409);
    expect(JSON.parse(result?.body || '{}').error).toMatch(/already bound in this group/);
    // A refused bind grants nothing: the role grant only follows a successful bind.
    expect(state.inserts['role_grants']).toBeUndefined();
    expect(state.inserts['delegated_authority']).toBeUndefined();
    expect(state.inserts['approval_policies']).toBeUndefined();
  });

  it('a successful bind writes the binding SUSPENDED, then activates it, and adds a role grant with NO group_members row', async () => {
    const handler = await loadHandler();
    const state = await installMock({ membership: ACTIVE_GUARDIAN });
    authOk();

    const result = await handler(makeEvent(bindBody()), {} as never);
    expect(result?.statusCode).toBe(201);

    // INTENTIONAL EXPECTATION CHANGE (WP-D, `09` §3.3 / `05` §7.1): the binding is
    // INSERTED as `suspended` and promoted afterwards. The suspended row is inert,
    // so every prefix of the four-step birth sequence is safe; the pre-WP-D version
    // of this assertion expected the insert to carry 'active', which was the state
    // the spawn event could not yet commit to.
    const binding = state.inserts['nostr_identity_bindings']?.[0];
    expect(binding?.['pubkey']).toBe(BOT);
    expect(binding?.['group_id']).toBe(GROUP);
    expect(binding?.['status']).toBe('suspended');
    // …and the activation is the recorded update.
    expect(state.updates.some((u) => u.table === 'nostr_identity_bindings')).toBe(true);
    // The response still reports the completed state.
    expect(JSON.parse(result?.body || '{}').status).toBe('active');

    // The birth event was appended: `spec_hash` present, genesis predecessor.
    const birth = state.inserts['spawn_events']?.[0];
    expect(birth?.['event_type']).toBe('birth');
    expect(birth?.['row_version']).toBe(1);
    expect(birth?.['prev_hash']).toBe(GENESIS_PREV_HASH);
    expect(String(birth?.['row_hash'])).toMatch(/^[0-9a-f]{64}$/);
    expect(String(birth?.['spec_hash'])).toMatch(/^[0-9a-f]{64}$/);

    const grant = state.inserts['role_grants']?.[0];
    expect(grant?.['subject_pubkey']).toBe(BOT);
    expect(grant?.['role']).toBe('adult');
    expect(grant?.['granted_by_pubkey']).toBe(CALLER);

    // Plan §7.5: bot authority never creates a membership.
    expect(state.inserts['group_members']).toBeUndefined();
  });
});

/**
 * Tables the handler writes for INFRASTRUCTURE rather than authority: the
 * NIP-98 replay ledger and the rate-limit counters. Everything else is a
 * business write and is what the authority assertions care about.
 */
function businessTablesWritten(state: MockState): string[] {
  return Object.keys(state.inserts).filter(
    (t) => t !== 'rate_limits' && t !== 'nip98_seen_events',
  );
}

// ---------------------------------------------------------------------------
// Condition 2 — the client-supplied delegation token is refused
// ---------------------------------------------------------------------------

describe('Condition 2 — delegation_token is refused, never stored', () => {
  it('refuses a request carrying a delegation_token, with the documented message', async () => {
    const handler = await loadHandler();
    const state = await installMock({ membership: ACTIVE_GUARDIAN, delegateeBinding: { id: 'deleg-bind-1' } });
    authOk();

    const result = await handler(
      makeEvent(delegateBody({ delegation_token: 'nostr-delegation-token-supplied-by-client' })),
      {} as never,
    );

    expect(result?.statusCode).toBe(400);
    expect(JSON.parse(result?.body || '{}').error).toMatch(/delegation_token is refused/);
    expect(state.inserts['delegated_authority']).toBeUndefined();
  });

  it('a valid delegation goes through da_supersede_and_insert and carries no token anywhere', async () => {
    const handler = await loadHandler();
    const state = await installMock({ membership: ACTIVE_GUARDIAN, delegateeBinding: { id: 'deleg-bind-1' } });
    authOk();

    const result = await handler(makeEvent(delegateBody()), {} as never);

    expect(result?.statusCode).toBe(201);

    // INTENTIONAL EXPECTATION CHANGE (WP-D, D-2): the delegation is no longer a
    // direct INSERT. `09` §4.3 requires ONE transaction, because a partial unique
    // index and a two-statement client write cannot both be correct, so the write
    // is a single `da_supersede_and_insert` call. The security invariant this test
    // exists for is unchanged and is asserted three ways below: no client token is
    // accepted, none is passed to the function, and the function itself writes
    // `delegation_token = NULL` (pinned in tests/database/migration-015.test.ts).
    expect(state.inserts['delegated_authority']).toBeUndefined();
    const rpc = state.rpcCalls.find((call) => call.fn === 'da_supersede_and_insert');
    expect(rpc).toBeDefined();
    expect(rpc?.args['p_delegator']).toBe(CALLER);
    expect(rpc?.args['p_delegatee']).toBe(DELEGATEE);
    expect(rpc?.args['p_reason']).toBe('superseded');
    // No non-null token anywhere in the request the server forwarded.
    expect(JSON.stringify(state.rpcCalls)).not.toContain('delegation-token');

    const body = JSON.parse(result?.body || '{}');
    expect(body.delegation_id).toBeDefined();
    // Phase 1 returns the commitment, never a credential.
    expect(body.commitment).toBeDefined();
    expect(body.commitment_digest).toMatch(/^[0-9a-f]{64}$/);
    expect(body.commitment_version).toBe(1);
    expect(body.authority_credential).toBeUndefined();
  });

  it('the SQL function that now performs the write has no token parameter at all', () => {
    // The durable half of Condition 2: the only writer on the delegation path
    // cannot store a token, because `delegation_token` is written as the literal
    // NULL in the function's INSERT (asserted in the migration test).
    const sql = fs.readFileSync(
      path.join(ROOT, 'database/migrations/015_bot_lineage_and_expiry.sql'),
      'utf8',
    );
    const fn = sql.slice(sql.indexOf('CREATE OR REPLACE FUNCTION da_supersede_and_insert'));
    expect(fn).toContain('delegation_token, allowed_kinds');
    expect(fn).toContain('NULL, p_allowed_kinds');
    expect(fn).not.toMatch(/p_delegation_token/);
  });

  it('refuses an empty allowed-kinds set, a past expiry, an over-ten-year expiry and a non-wss relay', async () => {
    const handler = await loadHandler();
    await installMock({ membership: ACTIVE_GUARDIAN, delegateeBinding: { id: 'deleg-bind-1' } });
    authOk();

    const cases: Array<[Record<string, unknown>, RegExp]> = [
      [{ allowed_kinds: [] }, /non-empty array/],
      [{ expires_at: new Date(Date.now() - 86_400_000).toISOString() }, /future/i],
      [{ expires_at: new Date(Date.now() + 11 * 365 * 86_400_000).toISOString() }, /10 years/i],
      [{ relay_url: 'ws://relay.example' }, /wss/],
    ];
    for (const [over, pattern] of cases) {
      const result = await handler(makeEvent(delegateBody(over)), {} as never);
      expect(result?.statusCode, `over=${JSON.stringify(over)}`).toBe(400);
      expect(JSON.parse(result?.body || '{}').error).toMatch(pattern);
    }
  });

  it('requires an expiry rather than inventing one server-side', async () => {
    const handler = await loadHandler();
    await installMock({ membership: ACTIVE_GUARDIAN, delegateeBinding: { id: 'deleg-bind-1' } });
    authOk();

    const result = await handler(makeEvent(delegateBody({ expires_at: undefined })), {} as never);
    expect(result?.statusCode).toBe(400);
    expect(JSON.parse(result?.body || '{}').error).toMatch(/expires_at is required/);
  });

  it('refuses a delegatee with no binding in the group', async () => {
    const handler = await loadHandler();
    await installMock({ membership: ACTIVE_GUARDIAN, delegateeBinding: null });
    authOk();

    const result = await handler(makeEvent(delegateBody()), {} as never);
    expect(result?.statusCode).toBe(400);
    expect(JSON.parse(result?.body || '{}').error).toMatch(/no binding in this group/);
  });
});

// ---------------------------------------------------------------------------
// C12 — bot_approval_policy
// ---------------------------------------------------------------------------

describe('C12 — bot_approval_policy validation and the one-active-policy conflict', () => {
  it('refuses a blank action kind, an unknown role, a zero threshold and a threshold above the approver list', async () => {
    const handler = await loadHandler();
    await installMock({ membership: ACTIVE_GUARDIAN });
    authOk();

    const cases: Array<[Record<string, unknown>, RegExp]> = [
      [{ action_kind: '   ' }, /action_kind is required/],
      [{ required_role: 'admin' }, /required_role must be/],
      [{ threshold: 0 }, /threshold must be an integer of at least 1/],
      [{ threshold: 3 }, /threshold may not exceed the number of approvers/],
      [{ approver_pubkeys: ['not-hex'] }, /approx|64 hex/i],
    ];
    for (const [over, pattern] of cases) {
      const result = await handler(makeEvent(policyBody(over)), {} as never);
      expect(result?.statusCode, `over=${JSON.stringify(over)}`).toBe(400);
      expect(JSON.parse(result?.body || '{}').error).toMatch(pattern);
    }
  });

  it('accepts an empty approver list with threshold 1 (the api-key-only policy)', async () => {
    const handler = await loadHandler();
    const state = await installMock({ membership: ACTIVE_GUARDIAN });
    authOk();

    const result = await handler(
      makeEvent(policyBody({ threshold: 1, approver_pubkeys: [] })),
      {} as never,
    );
    expect(result?.statusCode).toBe(201);
    expect(state.inserts['approval_policies']?.[0]?.['threshold']).toBe(1);
    expect(state.inserts['approval_policies']?.[0]?.['status']).toBe('active');
  });

  it('a duplicate active policy for the same action kind maps to 409', async () => {
    const handler = await loadHandler();
    await installMock({
      membership: ACTIVE_GUARDIAN,
      policyInsert: { error: { code: '23505', message: 'duplicate key value violates unique constraint "idx_apol_active_unique"' } },
    });
    authOk();

    const result = await handler(makeEvent(policyBody()), {} as never);
    expect(result?.statusCode).toBe(409);
    expect(JSON.parse(result?.body || '{}').error).toMatch(/active policy already exists/);
  });
});

// ---------------------------------------------------------------------------
// Condition 1 — the rate-limit posture of the new authority actions
// ---------------------------------------------------------------------------

describe('Condition 1 — the bot actions keep their own per-pubkey counter', () => {
  for (const [action, body] of actions) {
    it(`${action}: is limited under endpoint register-identity:bot and never the NIP-05 counter`, async () => {
      const handler = await loadHandler();
      const state = await installMock({ membership: ACTIVE_GUARDIAN, botRateLimitCount: RATE_LIMIT_MAX_PER_PUBKEY });
      authOk();

      const result = await handler(makeEvent(body), {} as never);

      expect(result?.statusCode).toBe(429);
      expect(JSON.parse(result?.body || '{}').error).toMatch(/Rate limit exceeded/);

      const rateFilters = state.filters['rate_limits'] ?? [];
      const endpoints = rateFilters.filter(([c]) => c === 'endpoint').map(([, v]) => v);
      expect(endpoints).toContain('register-identity:bot');
      // The NIP-05 registration budget is NOT consulted or consumed.
      expect(endpoints).not.toContain('register-identity');
    });
  }

  it('a successful bot action records its own counter row under the bot endpoint', async () => {
    const handler = await loadHandler();
    const state = await installMock({ membership: ACTIVE_GUARDIAN });
    authOk();

    const result = await handler(makeEvent(bindBody()), {} as never);
    expect(result?.statusCode).toBe(201);

    const rateRows = state.inserts['rate_limits'] ?? [];
    const botRows = rateRows.filter((row) => row['endpoint'] === 'register-identity:bot');
    expect(botRows.length).toBeGreaterThan(0);
    expect(botRows[0]?.['identifier']).toBe(CALLER);
    // No NIP-05 counter row is written by a bot action.
    expect(rateRows.filter((row) => row['endpoint'] === 'register-identity')).toEqual([]);
  });

  it('the bot limit fails closed when the counter store errors', async () => {
    const handler = await loadHandler();
    const { getNeonClient: createClient } = await import('../../netlify/functions/_lib/neon-client');
    vi.mocked(createClient).mockReturnValue(({
      rpc: () => ({ single: async () => ({ data: null, error: null }) }),
      from: (table: string) => ({
        select: () => {
          const chain: Record<string, unknown> = {};
          chain['eq'] = () => chain;
          chain['in'] = () => chain;
          chain['gte'] = async () =>
            table === 'rate_limits' ? { data: null, error: { message: 'connection failure' } } : { data: [], error: null };
          chain['maybeSingle'] = async () => ({ data: null, error: null });
          chain['single'] = async () => ({ data: null, error: null });
          return chain;
        },
        insert: () => ({ select: () => ({ single: async () => ({ data: { id: 'x' }, error: null }) }), then: (r: (v: unknown) => unknown) => r({ error: null }) }),
        update: () => ({ eq: () => ({ eq: () => ({ eq: () => ({ error: null }) }) }) }),
        upsert: async () => ({ error: null }),
        delete: () => ({ eq: async () => ({ error: null }), lt: async () => ({ error: null }) }),
      }),
    } as unknown) as ReturnType<typeof createClient>);
    authOk();

    const result = await handler(makeEvent(bindBody()), {} as never);
    expect(result?.statusCode).toBe(429);
  });
});

// ---------------------------------------------------------------------------
// C12 / Condition 10 — no audit write, and the migration gate is closed
// ---------------------------------------------------------------------------

describe('C12 — no UI-driven action writes the sign-event audit table', () => {
  for (const [action, body] of actions) {
    it(`${action}: never touches sign_event_audit`, async () => {
      const handler = await loadHandler();
      const state = await installMock({
        membership: ACTIVE_GUARDIAN,
        delegateeBinding: { id: 'deleg-bind-1' },
      });
      authOk();

      await handler(makeEvent(body), {} as never);

      expect(state.touched).not.toContain('sign_event_audit');
      expect(state.inserts['sign_event_audit']).toBeUndefined();
    });
  }

  it('the function source declares the audit table out of this package, and names it only in that note', () => {
    const source = fs.readFileSync(path.join(ROOT, 'netlify/functions/register-identity.ts'), 'utf8');
    // The only mention is the explicit non-change note; no table access at all.
    expect(source).toMatch(/no branch in this function writes or reads/);
    expect(source).not.toMatch(/from\(\s*['"]sign_event_audit/);
  });
});

describe('Condition 10 — the migration-application CODE gate is closed and named', () => {
  it('BOT_ACTIONS_MIGRATION_APPLICATION_CONFIRMED is the constant false, with no setter and no env read', () => {
    expect(BOT_ACTIONS_MIGRATION_APPLICATION_CONFIRMED).toBe(false);

    const source = fs.readFileSync(path.join(ROOT, 'src/lib/claim/claim-path.ts'), 'utf8');
    expect(source).toMatch(/export const BOT_ACTIONS_MIGRATION_APPLICATION_CONFIRMED = false;/);
    expect(source).not.toMatch(/export let BOT_ACTIONS_MIGRATION_APPLICATION_CONFIRMED/);
    expect(source).not.toMatch(/BOT_ACTIONS_MIGRATION_APPLICATION_CONFIRMED\s*=\s*.*process\.env/);
  });

  it('migrations 010 and 011 carry the 2026-10-08 approval marker, not the withdrawn banner', () => {
    for (const file of [
      'database/migrations/010_bot_identity_and_delegation.sql',
      'database/migrations/011_bot_audit_log.sql',
    ]) {
      const sql = fs.readFileSync(path.join(ROOT, file), 'utf8');
      expect(sql, `${file} must carry the approval marker`).toMatch(
        /APPROVAL MARKER — founder gate LIFTED 2026-10-08/,
      );
      expect(sql, `${file} must not still carry the do-not-apply banner`).not.toMatch(/DO NOT APPLY/);
    }
  });
});

// ---------------------------------------------------------------------------
// Condition 11 — the counts (the plan's dependency figure was wrong)
// ---------------------------------------------------------------------------

describe('Condition 11 / C13 — the repository counts', () => {
  it("package.json has 21 production dependencies (the plan's '22' was wrong; devDependencies is 22)", () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')) as {
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };
    const prod = Object.keys(pkg.dependencies ?? {}).length;
    const dev = Object.keys(pkg.devDependencies ?? {}).length;

    expect(prod).toBe(21);
    // devDependencies is 23 after adding explicit @types/ws when @supabase/supabase-js was replaced by @neondatabase/serverless.
    expect(dev).toBe(23);
    // The distinction is the point: the ceiling (22) applies to production deps,
    // so one slot exists — this package still adds none (§4 exclusion).
    expect(prod).toBeLessThan(22);
  });

  it('netlify/functions still contains exactly the eight named functions (S9)', () => {
    const dir = path.join(ROOT, 'netlify/functions');
    const files = fs.readdirSync(dir).filter((f) => f.endsWith('.ts')).sort();
    expect(files).toEqual(
      [
        'check-username.ts',
        'issuer-registry.ts',
        'nip05-resolver.ts',
        'nwc-proxy.ts',
        'register-identity.ts',
        'simpleproof-anchor.ts',
        'unified-comms.ts',
        'well-known-agent.ts',
      ].sort(),
    );
    expect(files.length).toBe(8);
  });
});

// ---------------------------------------------------------------------------
// Regression guard — the six preserved actions still route
// ---------------------------------------------------------------------------

describe('the six preserved actions are untouched by the additive change', () => {
  it('the allowlist accepts all nine actions and still refuses an unknown one', async () => {
    const handler = await loadHandler();
    await installMock({ membership: ACTIVE_GUARDIAN });
    authOk();

    const unknown = await handler(makeEvent({ action: 'not_an_action' }), {} as never);
    expect(unknown?.statusCode).toBe(400);
    expect(JSON.parse(unknown?.body || '{}').error).toMatch(/Unsupported action/);

    // A preserved action still routes past the allowlist (its own validation may
    // still refuse the body, but it must not be an 'Unsupported action').
    const register = await handler(makeEvent({ action: 'register', username: 'alice' }), {} as never);
    expect(JSON.parse(register?.body || '{}').error ?? '').not.toMatch(/Unsupported action/);
  });

  it('the allowlist string names all ten actions exactly once', () => {
    const source = fs.readFileSync(path.join(ROOT, 'netlify/functions/register-identity.ts'), 'utf8');
    const allowlistBlock = source.match(/'register',\s*'update'[\s\S]*?includes\(action\)/) ?? [];
    expect(allowlistBlock.length).toBe(1);
    for (const action of [
      'register',
      'update',
      'rotate',
      'group_create',
      'member_consent',
      'agent_deploy',
      'bot_bind',
      'bot_delegate',
      // WP-D adds exactly one string: the new action is inside this file, so S9's
      // file count is unchanged (`09` §3.3).
      'bot_authorize',
      'bot_approval_policy',
    ]) {
      expect(allowlistBlock[0]).toContain(`'${action}'`);
    }
  });
});

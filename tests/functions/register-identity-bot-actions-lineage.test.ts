/**
 * @file register-identity-bot-actions-lineage.test.ts
 * @description WP-D — the birth sequence, the D-2 supersession path and the
 * `bot_authorize` commit action, against the REAL digest and credential modules.
 *
 * WHAT THIS FILE PROVES, and against what. Nothing here re-implements a digest:
 * `bot_bind` calls `computeRowHash`/`computeSpecHash`/`exportBirthProof` from
 * `src/lib/bots/spawn-log.ts`, and `bot_authorize` calls `buildCommitment`,
 * `commitmentDigest` and `buildCredential` from `src/lib/authority/credential.ts`.
 * The Supabase double is the only fake, and it stores the rows the handler writes
 * so a read-back sees what was written — which is what makes the spawn-chain
 * verifier (a real verifier) meaningful here.
 *
 * WHAT IT DOES NOT PROVE: that the SQL constraints exist, that `015` applies, or
 * anything about a live database. Those are the operator checklist's apply-step
 * assertions (`015` header, step 1-10) and are never claimed by a green suite.
 *
 * Signatures are real BIP-340 signatures over the commitment digest the server
 * returned from `prepare`, produced with a test keypair. That is the one place a
 * secret exists in this file, and it is a generated test key that never leaves it.
 */

import { describe, it, expect, vi, afterEach } from 'vitest';
import { schnorr } from '@noble/curves/secp256k1.js';
import { bytesToHex, hexToBytes, utf8ToBytes } from '@noble/hashes/utils';
import type { HandlerEvent } from '@netlify/functions';

import { AUTHORITY_COMMITMENT_KEYS } from '../../src/lib/canonical/json';
import { GENESIS_PREV_HASH, computeRowHash, computeSpecHash } from '../../src/lib/bots/spawn-log';
import type { SpawnEventRow, SpawnSpecPayload } from '../../src/lib/bots/spawn-log';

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

process.env.DATABASE_URL = 'postgresql://test:test@ep-test-pooler.us-east-1.aws.neon.tech/neondb?sslmode=require';

const GROUP = '11111111-2222-3333-4444-555555555555';
const OTHER_GROUP = '99999999-8888-7777-6666-555555555555';

/** A bot subject with its own binding. */
const SUBJECT = 'b'.repeat(64);
/** The issuer of record: a guardian who granted the role / made the delegation. */
const ISSUER_SK = hexToBytes('11'.repeat(32));
const ISSUER = bytesToHex(schnorr.getPublicKey(ISSUER_SK));
/** A second active guardian who is NOT the issuer of record. */
const OTHER_GUARDIAN = 'e'.repeat(64);
/** A third identity, used as a delegatee that is not the commit subject. */
const OTHER_SUBJECT = 'f'.repeat(64);

const SUBJECT_BINDING = 'b0000000-0000-4000-8000-000000000001';
const DELEGATION_ID = 'd0000000-0000-4000-8000-000000000002';
const SPAWN_CREATED_AT = '2026-10-21T09:14:22.431Z';
const ACTIVE_GUARDIAN = { role: 'guardian', status: 'active' } as const;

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

function authAs(pubkey: string): void {
  vi.mocked(verifyNip98).mockReturnValue({ authenticated: true, pubkey, eventId: 'e'.repeat(64) });
}

async function loadHandler(): Promise<Handler> {
  vi.resetModules();
  const mod = await import('../../netlify/functions/register-identity');
  return mod.handler as unknown as Handler;
}

const futureIso = (days = 365): string => new Date(Date.now() + days * 86_400_000).toISOString();

// ---------------------------------------------------------------------------
// Supabase double
// ---------------------------------------------------------------------------

interface MockState {
  inserts: Record<string, Array<Record<string, unknown>>>;
  updates: Array<{ table: string; payload: unknown }>;
  rows: Record<string, Array<Record<string, unknown>>>;
  rpcCalls: Array<{ fn: string; args: Record<string, unknown> }>;
}

interface MockOptions {
  membership?: { role: string; status: string } | null;
  rows?: Record<string, Array<Record<string, unknown>>>;
  bindingInsertError?: { code?: string; message?: string } | null;
  rpc?: { data?: unknown; error?: { code?: string; message?: string } | null };
}

/** A binding row with every column WP-D selects. */
function bindingRow(over: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: SUBJECT_BINDING,
    group_id: GROUP,
    pubkey: SUBJECT,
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
 * A birth row produced by the REAL composition, so the connectedness verifier
 * accepts the chain this double hands back. A fake hash would (correctly) make
 * every proof export a 500, which would be a defect in the double rather than in
 * the handler.
 */
function birthRow(input: {
  seq: number;
  bindingId: string;
  pubkey: string;
  role?: 'adult' | 'offspring';
  parentPubkey?: string | null;
  specHashOverride?: string;
}): Record<string, unknown> {
  const role = input.role ?? 'adult';
  const spec: SpawnSpecPayload = {
    birth_depth: role === 'offspring' ? 1 : 0,
    custody_mode: 'local_signer',
    delegation_allowed_kinds: [],
    expires_at: null,
    group_id: GROUP,
    parent_binding_id: role === 'offspring' ? 'a0000000-0000-4000-8000-000000000000' : null,
    relay_hints: [],
    role,
    spec_version: 1,
    subject_pubkey: input.pubkey,
  };
  const specHash = input.specHashOverride ?? computeSpecHash(spec);
  const draft: SpawnEventRow = {
    seq: input.seq,
    binding_id: input.bindingId,
    created_at: SPAWN_CREATED_AT,
    delegation_id: null,
    event_type: 'birth',
    group_id: GROUP,
    parent_pubkey: input.parentPubkey ?? null,
    role,
    row_version: 1,
    spec_hash: specHash,
    subject_pubkey: input.pubkey,
    terminal_status: null,
    prev_hash: GENESIS_PREV_HASH,
    row_hash: '',
  };
  return { ...draft, spec, row_hash: computeRowHash(draft) };
}

/** A live delegation to `delegatee`, whose delegator is `delegator`. */
function delegationRow(over: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: DELEGATION_ID,
    group_id: GROUP,
    delegator_pubkey: ISSUER,
    delegatee_pubkey: SUBJECT,
    allowed_kinds: [1, 4, 42],
    expires_at: futureIso(),
    status: 'active',
    ...over,
  };
}

async function installMock(opts: MockOptions = {}): Promise<MockState> {
  const { getNeonClient: createClient } = await import('../../netlify/functions/_lib/neon-client');
  const state: MockState = { inserts: {}, updates: [], rows: {}, rpcCalls: [] };
  for (const [table, rows] of Object.entries(opts.rows ?? {})) {
    state.rows[table] = rows.map((row) => ({ ...row }));
  }

  function applyFilters(
    table: string,
    filters: Array<[string, unknown]>,
  ): Array<Record<string, unknown>> {
    return (state.rows[table] ?? []).filter((row) =>
      filters.every(([col, val]) => row[col] === val),
    );
  }

  function outcome(
    table: string,
    stored: Record<string, unknown> | null,
  ): { data: unknown; error: { code?: string; message?: string } | null } {
    if (table === 'nostr_identity_bindings') {
      if (opts.bindingInsertError) return { data: null, error: opts.bindingInsertError };
      return { data: { id: SUBJECT_BINDING }, error: null };
    }
    if (table === 'spawn_events') return { data: { seq: stored?.['seq'] }, error: null };
    return { data: { id: 'row-id-1' }, error: null };
  }

  vi.mocked(createClient).mockReturnValue(({
    rpc: (fn: string, args: Record<string, unknown>) => {
      state.rpcCalls.push({ fn, args });
      // Only the supersession function is modelled here. The shared rate-limit
      // counter is a different rpc and is left absent, which is its documented
      // fail-open path.
      if (fn !== 'da_supersede_and_insert') return Promise.resolve({ data: null, error: null });
      if (opts.rpc?.error) return Promise.resolve({ data: null, error: opts.rpc.error });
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
    },
    from: (table: string) => {
      const filters: Array<[string, unknown]> = [];
      let lastStored: Record<string, unknown> | null = null;
      let lastUpdate: unknown = null;

      const selectChain: Record<string, unknown> = {};
      const note = (col: string, val: unknown): void => {
        filters.push([col, val]);
      };
      selectChain['eq'] = (c: string, v: unknown) => {
        note(c, v);
        return selectChain;
      };
      selectChain['in'] = (c: string, v: unknown) => {
        note(c, v);
        return selectChain;
      };
      selectChain['gte'] = async () => ({ data: applyFilters(table, filters), error: null });
      for (const passthrough of ['gt', 'lt', 'not', 'order', 'range', 'limit']) {
        selectChain[passthrough] = () => selectChain;
      }
      selectChain['then'] = (resolve: (value: { data: unknown; error: unknown }) => unknown) =>
        resolve({ data: applyFilters(table, filters), error: null });
      selectChain['maybeSingle'] = async () => ({
        data: maybeSingle(table, filters),
        error: null,
      });
      selectChain['single'] = async () => ({ data: maybeSingle(table, filters), error: null });

      function maybeSingle(
        target: string,
        applied: Array<[string, unknown]>,
      ): Record<string, unknown> | null {
        if (target === 'group_members') {
          const filtersOk =
            applied.some(([c]) => c === 'group_id') &&
            applied.some(([c]) => c === 'member_pubkey') &&
            applied.some(([c]) => c === 'role') &&
            applied.some(([c, v]) => c === 'status' && v === 'active');
          const row = opts.membership ?? null;
          const satisfies = !!row && row.status === 'active' && ['guardian', 'steward'].includes(row.role);
          return filtersOk && satisfies ? { ...row } : null;
        }
        return applyFilters(target, applied)[0] ?? null;
      }

      const insertChain = {
        select: () => ({
          single: async () => outcome(table, lastStored),
          maybeSingle: async () => outcome(table, lastStored),
        }),
        then: (resolve: (value: { error: unknown }) => unknown) =>
          resolve({ error: outcome(table, lastStored).error }),
      };

      const updateChain: Record<string, unknown> = {};
      const updateFilters: Array<[string, unknown]> = [];
      updateChain['eq'] = (col: string, val: unknown) => {
        updateFilters.push([col, val]);
        return updateChain;
      };
      updateChain['then'] = (resolve: (value: { error: unknown }) => unknown) => {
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
          const failed = table === 'nostr_identity_bindings' && opts.bindingInsertError;
          if (failed) return insertChain;
          for (const row of list) {
            const stored: Record<string, unknown> = { ...row };
            const bucket = (state.rows[table] ||= []);
            if (stored['id'] === undefined && table === 'nostr_identity_bindings') {
              stored['id'] = SUBJECT_BINDING;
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

const bindBody = (over: Record<string, unknown> = {}): Record<string, unknown> => ({
  action: 'bot_bind',
  group_id: GROUP,
  bot_pubkey: SUBJECT,
  custody_mode: 'local_signer',
  role: 'adult',
  ...over,
});

const parentBindingRow = (over: Record<string, unknown> = {}): Record<string, unknown> =>
  bindingRow({
    id: 'a0000000-0000-4000-8000-000000000000',
    pubkey: 'a'.repeat(64),
    role: 'adult',
    birth_depth: 0,
    ...over,
  });

const delegateBody = (over: Record<string, unknown> = {}): Record<string, unknown> => ({
  action: 'bot_delegate',
  group_id: GROUP,
  delegatee_pubkey: SUBJECT,
  allowed_kinds: [1, 4, 42],
  expires_at: futureIso(),
  ...over,
});

const authorizeBody = (over: Record<string, unknown> = {}): Record<string, unknown> => ({
  action: 'bot_authorize',
  mode: 'prepare',
  group_id: GROUP,
  subject_pubkey: SUBJECT,
  delegation_id: DELEGATION_ID,
  ...over,
});

function signatureOver(digestHex: string): string {
  return bytesToHex(schnorr.sign(hexToBytes(digestHex), ISSUER_SK));
}

/** A verified 64-hex digest that is NOT the one the server would compute. */
function tamperedDigest(digestHex: string): string {
  const head = digestHex.slice(0, 1) === '0' ? '1' : '0';
  return head + digestHex.slice(1);
}

function supersedeCalls(state: MockState): Array<{ fn: string; args: Record<string, unknown> }> {
  return state.rpcCalls.filter((call) => call.fn === 'da_supersede_and_insert');
}

function businessWrites(state: MockState): string[] {
  return Object.keys(state.inserts).filter(
    (table) => table !== 'rate_limits' && table !== 'nip98_seen_events',
  );
}

// ---------------------------------------------------------------------------
// C-1 — the death date: presence, not merely parseability
// ---------------------------------------------------------------------------

describe('C-1 — an offspring birth carries an expiry, and a missing or empty one is a 400', () => {
  it('an offspring birth with NO expiry returns 400, not 201', async () => {
    const handler = await loadHandler();
    const state = await installMock({
      membership: ACTIVE_GUARDIAN,
      rows: { nostr_identity_bindings: [parentBindingRow()] },
    });
    authAs(ISSUER);

    const result = await handler(
      makeEvent(bindBody({ role: 'offspring', parent_binding_id: parentBindingRow().id })),
      {} as never,
    );

    expect(result?.statusCode).toBe(400);
    expect(JSON.parse(result?.body || '{}').error).toMatch(/expires_at is required for an offspring binding/);
    // A refused birth writes nothing: no binding and no spawn event.
    expect(businessWrites(state)).toEqual([]);
  });

  it('an offspring birth with an EMPTY-STRING expiry returns 400, not 500', async () => {
    const handler = await loadHandler();
    const state = await installMock({
      membership: ACTIVE_GUARDIAN,
      rows: { nostr_identity_bindings: [parentBindingRow()] },
    });
    authAs(ISSUER);

    // This is the case a naive presence check misses: `validateDelegationExpiry`
    // returns `{}` for undefined/null and `Date.parse('')` is NaN, so a check that
    // only asked "is the value valid" would pass while a check that asked "is it
    // present" must refuse. The refusal must be a 400, never a 500 from the
    // database.
    const result = await handler(
      makeEvent(
        bindBody({
          role: 'offspring',
          parent_binding_id: parentBindingRow().id,
          expires_at: '',
        }),
      ),
      {} as never,
    );

    expect(result?.statusCode).toBe(400);
    expect(result?.statusCode).not.toBe(500);
    expect(JSON.parse(result?.body || '{}').error).toMatch(/expires_at/);
    expect(businessWrites(state)).toEqual([]);
  });

  it('an adult birth succeeds with NO expiry and is PERMANENT', async () => {
    const handler = await loadHandler();
    const state = await installMock({ membership: ACTIVE_GUARDIAN });
    authAs(ISSUER);

    const result = await handler(makeEvent(bindBody()), {} as never);
    expect(result?.statusCode).toBe(201);

    const body = JSON.parse(result?.body || '{}');
    expect(body.expires_at).toBeNull();

    // The binding row carries a null expiry, and so does the birth spec: an adult
    // is never given an implicit death date.
    const binding = state.inserts['nostr_identity_bindings']?.[0];
    expect(binding?.['expires_at']).toBeNull();
    const birth = state.inserts['spawn_events']?.[0];
    const spec = birth?.['spec'] as SpawnSpecPayload;
    expect(spec.expires_at).toBeNull();
    expect(spec.role).toBe('adult');

    // The commitment's `binding_expires_at` agrees: permanent means null, and the
    // window is still bounded by W (not_after), which the credential carries.
    expect(body.commitment['binding_expires_at']).toBeNull();
    expect(body.issued_at).toMatch(/^[0-9]{4}-[0-9]{2}-[0-9]{2}T/);
  });
});

// ---------------------------------------------------------------------------
// G4 condition 2 — relay_hints validated with the PUBLISHED grammar, pre-insert
// ---------------------------------------------------------------------------

describe('relay_hints are validated with the published grammar BEFORE the insert (G4 condition 2, SEC-G2-BM-52)', () => {
  // The grammar is `^wss://[\x21-\x7E]{1,2048}$`, case-sensitive (`09` §8.3), and
  // the same object the canonicaliser enforces (`RELAY_URL`). Every case below
  // passed the old lenient `/^wss:\/\/[^\s]+$/i` check, which is exactly why the
  // refusal has to happen here: after the binding insert, the canonicaliser's
  // throw became a 500 with an inert suspended row already written.
  const badHints: Array<[string, string[], RegExp]> = [
    ['an upper-case scheme', ['WSS://relay.example'], /lowercase scheme/],
    ['a C0 control character', ['wss://relay.example/\u0001'], /printable ASCII/],
    ['an over-length hint', [`wss://relay.example/${'a'.repeat(2049)}`], /printable ASCII/],
    ['a space', ['wss://relay.example/a b'], /printable ASCII/],
    ['a non-wss scheme', ['ws://relay.example'], /lowercase scheme/],
  ];

  for (const [label, hints, pattern] of badHints) {
    it(`refuses ${label} with 400 and leaves no binding row and no birth event`, async () => {
      const handler = await loadHandler();
      const state = await installMock({ membership: ACTIVE_GUARDIAN });
      authAs(ISSUER);

      const result = await handler(makeEvent(bindBody({ relay_hints: hints })), {} as never);

      expect(result?.statusCode).toBe(400);
      expect(result?.statusCode).not.toBe(500);
      expect(JSON.parse(result?.body || '{}').error).toMatch(pattern);
      // The whole point of the condition: the refusal is BEFORE the first write.
      expect(state.inserts['nostr_identity_bindings']).toBeUndefined();
      expect(state.inserts['spawn_events']).toBeUndefined();
      expect(businessWrites(state)).toEqual([]);
    });
  }

  it('refuses an over-count array before the insert', async () => {
    const handler = await loadHandler();
    const state = await installMock({ membership: ACTIVE_GUARDIAN });
    authAs(ISSUER);

    const overCount = Array.from({ length: 21 }, (_, i) => `wss://relay-${i}.example`);
    const result = await handler(makeEvent(bindBody({ relay_hints: overCount })), {} as never);

    expect(result?.statusCode).toBe(400);
    expect(JSON.parse(result?.body || '{}').error).toMatch(/at most 20 entries/);
    expect(businessWrites(state)).toEqual([]);
  });

  it('accepts a well-formed hint, and the value reaches both the binding row and the birth spec', async () => {
    const handler = await loadHandler();
    const state = await installMock({ membership: ACTIVE_GUARDIAN });
    authAs(ISSUER);

    const hint = 'wss://relay.example/path?x=1';
    const result = await handler(makeEvent(bindBody({ relay_hints: [hint] })), {} as never);

    expect(result?.statusCode).toBe(201);
    expect(JSON.parse(result?.body || '{}').spawn_row_hash).toMatch(/^[0-9a-f]{64}$/);

    const binding = state.inserts['nostr_identity_bindings']?.[0];
    expect(binding?.['relay_hints']).toEqual([hint]);
    // The spec that was HASHED carries the same value: success here is proof the
    // canonicaliser accepted what the write path accepted.
    const birth = state.inserts['spawn_events']?.[0];
    expect((birth?.['spec'] as SpawnSpecPayload).relay_hints).toEqual([hint]);
  });
});

// ---------------------------------------------------------------------------
// The birth response: four proof values + the commitment
// ---------------------------------------------------------------------------

describe('the birth response carries the four proof values and the commitment (never a credential)', () => {
  it('exports spawn_seq, spawn_row_hash, parent_row_hash and genesis_row_hash', async () => {
    const handler = await loadHandler();
    await installMock({ membership: ACTIVE_GUARDIAN });
    authAs(ISSUER);

    const result = await handler(makeEvent(bindBody()), {} as never);
    expect(result?.statusCode).toBe(201);
    const body = JSON.parse(result?.body || '{}');

    expect(body.spawn_seq).toBe(1);
    expect(body.spawn_row_hash).toMatch(/^[0-9a-f]{64}$/);
    // A genesis birth commits to the sentinel and IS the group's genesis.
    expect(body.parent_row_hash).toBe(GENESIS_PREV_HASH);
    expect(body.genesis_row_hash).toBe(body.spawn_row_hash);

    // Phase 1: the commitment exists, the credential does not (`09` §3.3).
    expect(body.commitment).toBeDefined();
    expect(body.commitment_digest).toMatch(/^[0-9a-f]{64}$/);
    expect(body.commitment_version).toBe(1);
    expect(body.authority_credential).toBeUndefined();
  });

  it('the commitment is exactly the twelve published members, with nulls rather than omissions', async () => {
    const handler = await loadHandler();
    await installMock({ membership: ACTIVE_GUARDIAN });
    authAs(ISSUER);

    const result = await handler(makeEvent(bindBody()), {} as never);
    const body = JSON.parse(result?.body || '{}');
    expect(Object.keys(body.commitment).sort()).toEqual([...AUTHORITY_COMMITMENT_KEYS].sort());
    expect(AUTHORITY_COMMITMENT_KEYS.length).toBe(12);
    // Binding half: the four delegation members are present and null.
    expect(body.commitment['deleg_ref']).toBeNull();
    expect(body.commitment['deleg_status']).toBeNull();
    expect(body.commitment['deleg_allowed_kinds']).toBeNull();
    expect(body.commitment['deleg_expires_at']).toBeNull();
    // `commit_version` is the credential version, derived (the rebuild rule).
    expect(body.commitment['commit_version']).toBe(1);
    expect(body.commitment['binding_status']).toBe('active');
    expect(body.commitment['role']).toBe('adult');
  });

  it('a second birth in the group chains to the first', async () => {
    const handler = await loadHandler();
    const state = await installMock({ membership: ACTIVE_GUARDIAN });
    authAs(ISSUER);

    const first = await handler(makeEvent(bindBody()), {} as never);
    const firstBody = JSON.parse(first?.body || '{}');

    // The double keeps the rows, so the second append reads the first as its head.
    state.rows['nostr_identity_bindings'] = [];
    const second = await handler(makeEvent(bindBody({ bot_pubkey: OTHER_SUBJECT })), {} as never);
    expect(second?.statusCode).toBe(201);
    const secondBody = JSON.parse(second?.body || '{}');

    expect(secondBody.parent_row_hash).toBe(firstBody.spawn_row_hash);
    expect(secondBody.genesis_row_hash).toBe(firstBody.genesis_row_hash);
    expect(secondBody.spawn_seq).toBe(2);
  });
});

// ---------------------------------------------------------------------------
// The four-step sequence's partial-failure states
// ---------------------------------------------------------------------------

describe('the four-step birth sequence is safe at every prefix (C9, Q1)', () => {
  it('a binding with no birth event cannot be completed by a different steward with different parameters (typed 409)', async () => {
    const handler = await loadHandler();
    // The previous attempt wrote the binding and died before the birth: the
    // "inert row" prefix.
    const state = await installMock({
      membership: { role: 'steward', status: 'active' },
      rows: { nostr_identity_bindings: [bindingRow({ status: 'suspended', custody_mode: 'local_signer' })] },
      bindingInsertError: { code: '23505', message: 'duplicate key value violates unique constraint "nostr_identity_bindings_pubkey_group_id_key"' },
    });
    // Steward B, with a DIFFERENT custody mode from the stored draft.
    authAs(OTHER_GUARDIAN);

    const result = await handler(makeEvent(bindBody({ custody_mode: 'nip07' })), {} as never);

    expect(result?.statusCode).toBe(409);
    const error = JSON.parse(result?.body || '{}').error as string;
    expect(error).toMatch(/different parameters/);
    expect(error).toMatch(/custody_mode/);
    // No event and no grant: a mismatch writes nothing.
    expect(state.inserts['spawn_events']).toBeUndefined();
    expect(state.inserts['role_grants']).toBeUndefined();
  });

  it('a matching retry completes an inert draft, and the completion is the only way it becomes active', async () => {
    const handler = await loadHandler();
    const state = await installMock({
      membership: ACTIVE_GUARDIAN,
      rows: { nostr_identity_bindings: [bindingRow({ status: 'suspended' })] },
      bindingInsertError: { code: '23505', message: 'duplicate key value violates unique constraint "nostr_identity_bindings_pubkey_group_id_key"' },
    });
    authAs(ISSUER);

    // Same five parameters as the stored draft: role adult, no parent, depth 0,
    // custody local_signer, no expiry.
    const result = await handler(makeEvent(bindBody()), {} as never);

    expect(result?.statusCode).toBe(201);
    const body = JSON.parse(result?.body || '{}');
    expect(body.status).toBe('active');
    expect(body.spawn_seq).toBe(1);
    // The birth was appended by the completion, not by a second insert.
    expect(state.inserts['spawn_events']).toHaveLength(1);
    expect(state.updates.some((u) => u.table === 'nostr_identity_bindings')).toBe(true);
  });

  it('a birth recorded with the binding not yet active is INERT: it cannot commit a credential', async () => {
    const handler = await loadHandler();
    await installMock({
      membership: ACTIVE_GUARDIAN,
      rows: {
        nostr_identity_bindings: [bindingRow({ status: 'suspended' })],
        // A birth exists and the binding is still suspended: the "inert row plus
        // an event" prefix.
        spawn_events: [birthRow({ seq: 1, bindingId: SUBJECT_BINDING, pubkey: SUBJECT })],
        delegated_authority: [delegationRow()],
        role_grants: [
          { group_id: GROUP, subject_pubkey: SUBJECT, role: 'adult', granted_by_pubkey: ISSUER, status: 'active' },
        ],
      },
    });
    authAs(ISSUER);

    // Prepare succeeds (it is a read and does not test liveness), and the commit
    // then refuses: the inert binding authorises nothing.
    const prepared = await handler(makeEvent(authorizeBody()), {} as never);
    expect(prepared?.statusCode).toBe(200);
    const digest = JSON.parse(prepared?.body || '{}').commitment_digest as string;
    const issuedAt = JSON.parse(prepared?.body || '{}').issued_at as string;

    const committed = await handler(
      makeEvent(
        authorizeBody({
          mode: 'commit',
          issued_at: issuedAt,
          commitment_digest: digest,
          issuer_signature: signatureOver(digest),
        }),
      ),
      {} as never,
    );

    expect(committed?.statusCode).toBe(409);
    expect(JSON.parse(committed?.body || '{}').error).toMatch(/binding-not-active/);
    expect(JSON.parse(committed?.body || '{}').authority_credential).toBeUndefined();
  });

  it('an ACTIVE binding whose GRANT is missing is completed by a matching retry (SEC-G2-BM-54)', async () => {
    const handler = await loadHandler();
    // The state: the append and the activation succeeded, then the grant insert
    // failed. A retry must be able to finish it — otherwise the authority is live
    // but can never be minted on the binding half (`issuer-not-found`).
    const state = await installMock({
      membership: ACTIVE_GUARDIAN,
      rows: {
        nostr_identity_bindings: [bindingRow({ status: 'active' })],
        spawn_events: [birthRow({ seq: 1, bindingId: SUBJECT_BINDING, pubkey: SUBJECT })],
        // deliberately NO role_grants row
      },
      bindingInsertError: {
        code: '23505',
        message:
          'duplicate key value violates unique constraint "nostr_identity_bindings_pubkey_group_id_key"',
      },
    });
    authAs(ISSUER);

    const result = await handler(makeEvent(bindBody()), {} as never);

    expect(result?.statusCode).toBe(201);
    const body = JSON.parse(result?.body || '{}');
    expect(body.status).toBe('active');
    // The proof is exported again, because the bind now completes.
    expect(body.spawn_seq).toBe(1);
    expect(body.spawn_row_hash).toMatch(/^[0-9a-f]{64}$/);

    // Exactly one write: the missing grant, with THIS caller as grantor.
    const grants = state.inserts['role_grants'] ?? [];
    expect(grants).toHaveLength(1);
    expect(grants[0]).toMatchObject({
      group_id: GROUP,
      subject_pubkey: SUBJECT,
      role: 'adult',
      granted_by_pubkey: ISSUER,
      status: 'active',
    });
    // No second birth and no second activation: the retry repairs, never repeats.
    expect(state.inserts['spawn_events']).toBeUndefined();
    expect(state.updates).toEqual([]);
  });

  it('a COMPLETED bind still refuses a repeat with 409 and writes nothing', async () => {
    const handler = await loadHandler();
    const state = await installMock({
      membership: ACTIVE_GUARDIAN,
      rows: {
        nostr_identity_bindings: [bindingRow({ status: 'active' })],
        spawn_events: [birthRow({ seq: 1, bindingId: SUBJECT_BINDING, pubkey: SUBJECT })],
        role_grants: [
          {
            group_id: GROUP,
            subject_pubkey: SUBJECT,
            role: 'adult',
            granted_by_pubkey: ISSUER,
            status: 'active',
          },
        ],
      },
      bindingInsertError: {
        code: '23505',
        message:
          'duplicate key value violates unique constraint "nostr_identity_bindings_pubkey_group_id_key"',
      },
    });
    authAs(ISSUER);

    const result = await handler(makeEvent(bindBody()), {} as never);

    // The recovery is narrow by design: active + birth + grant is FINISHED (`05`
    // §7.3 answers a duplicate that has a birth event with 409), so a repeat is a
    // conflict rather than an idempotent success.
    expect(result?.statusCode).toBe(409);
    expect(JSON.parse(result?.body || '{}').error).toMatch(/already bound in this group/);
    expect(state.inserts['spawn_events']).toBeUndefined();
    expect(state.inserts['role_grants']).toBeUndefined();
    expect(state.updates).toEqual([]);
  });

  it('a PROOF failure after activation leaves live authority and returns the NAMED recovery (SEC-G2-BM-51)', async () => {
    const handler = await loadHandler();
    // A chain that cannot verify: the seeded row's `row_hash` does not match its
    // own committed bytes, so `exportBirthProof` refuses — exactly the failure the
    // finding describes, injected at the read rather than at a database error.
    const brokenRow = {
      ...birthRow({
        seq: 1,
        bindingId: 'a0000000-0000-4000-8000-000000000099',
        pubkey: OTHER_SUBJECT,
      }),
      row_hash: 'f'.repeat(64),
    };
    const state = await installMock({
      membership: ACTIVE_GUARDIAN,
      rows: { spawn_events: [brokenRow] },
    });
    authAs(ISSUER);

    const result = await handler(makeEvent(bindBody()), {} as never);

    expect(result?.statusCode).toBe(500);
    const body = JSON.parse(result?.body || '{}');
    expect(body.error).toMatch(/spawn-proof-unavailable/);
    expect(body.binding_id).toBe(SUBJECT_BINDING);
    expect(body.spawn_seq).toBe(2);

    // THE STATE THE FINDING DESCRIBES, asserted rather than described: the birth
    // was appended, the binding was activated and the grant was written, so the
    // authority is LIVE while the four values were not exported.
    expect(state.inserts['spawn_events']).toHaveLength(1);
    expect(state.updates.some((u) => u.table === 'nostr_identity_bindings')).toBe(true);
    expect(state.rows['nostr_identity_bindings']?.[0]?.['status']).toBe('active');
    expect(state.inserts['role_grants']).toHaveLength(1);

    // The recovery is NAMED in the response, so the caller is never left with a
    // bare 500: it names the verifier to use, forbids hand-assembly, and says what
    // a refusal from that verifier means.
    expect(body.recovery).toMatch(/exportBirthProof\(rows, spawn_seq\)/);
    expect(body.recovery).toMatch(/Do not assemble the values by hand/);
    expect(body.recovery).toMatch(/integrity fault/);
    // No hash and no row content leaks through the refusal.
    expect(JSON.stringify(body)).not.toMatch(/[0-9a-f]{64}/);
  });
});

// ---------------------------------------------------------------------------
// bot_delegate — the dead delegatee and the withdrawal refusal
// ---------------------------------------------------------------------------

describe('bot_delegate refuses a dead delegatee before any write (C5)', () => {
  const cases: Array<[string, Record<string, unknown>, RegExp]> = [
    ['suspended', { status: 'suspended' }, /delegatee-not-active/],
    ['revoked', { status: 'revoked' }, /delegatee-not-active/],
    ['expired', { status: 'active', expires_at: new Date(Date.now() - 86_400_000).toISOString() }, /delegatee-expired/],
  ];

  for (const [label, over, pattern] of cases) {
    it(`a ${label} delegatee is refused with 409 and no delegated_authority write`, async () => {
      const handler = await loadHandler();
      const state = await installMock({
        membership: ACTIVE_GUARDIAN,
        rows: {
          nostr_identity_bindings: [bindingRow(over)],
          spawn_events: [birthRow({ seq: 1, bindingId: SUBJECT_BINDING, pubkey: SUBJECT })],
        },
      });
      authAs(ISSUER);

      const result = await handler(makeEvent(delegateBody()), {} as never);

      expect(result?.statusCode).toBe(409);
      expect(JSON.parse(result?.body || '{}').error).toMatch(pattern);
      // Nothing was written and the supersession never ran.
      expect(state.inserts['delegated_authority']).toBeUndefined();
      expect(supersedeCalls(state)).toEqual([]);
    });
  }

  it("refuses 'withdrawn' with the function's typed error (feature_not_supported / 0A000) and writes nothing", async () => {
    const handler = await loadHandler();
    const state = await installMock({
      membership: ACTIVE_GUARDIAN,
      rows: {
        nostr_identity_bindings: [bindingRow()],
        spawn_events: [birthRow({ seq: 1, bindingId: SUBJECT_BINDING, pubkey: SUBJECT })],
        delegated_authority: [delegationRow()],
      },
      rpc: {
        error: {
          code: '0A000',
          message: 'da_supersede_and_insert: withdrawal is not supported by this function',
        },
      },
    });
    authAs(ISSUER);

    const result = await handler(
      makeEvent(delegateBody({ replacement_reason: 'withdrawn' })),
      {} as never,
    );

    expect(result?.statusCode).toBe(400);
    const error = JSON.parse(result?.body || '{}').error as string;
    expect(error).toMatch(/withdrawal-not-supported/);
    expect(error).toMatch(/feature_not_supported/);
    expect(error).toMatch(/0A000/);
    // The refusal is the function's, and it wrote nothing.
    expect(state.inserts['delegated_authority']).toBeUndefined();
  });

  it('refuses an upper-case wss scheme in relay_url — the published grammar is case-sensitive', async () => {
    const handler = await loadHandler();
    const state = await installMock({
      membership: ACTIVE_GUARDIAN,
      rows: {
        nostr_identity_bindings: [bindingRow()],
        spawn_events: [birthRow({ seq: 1, bindingId: SUBJECT_BINDING, pubkey: SUBJECT })],
      },
    });
    authAs(ISSUER);

    // The old `/i` check admitted this and the database's `da_relay_url_wss`
    // CHECK (`010:242-243`) then refused it. The write path now refuses it first.
    const result = await handler(
      makeEvent(delegateBody({ relay_url: 'WSS://relay.example' })),
      {} as never,
    );

    expect(result?.statusCode).toBe(400);
    expect(JSON.parse(result?.body || '{}').error).toMatch(/lowercase scheme/);
    expect(supersedeCalls(state)).toEqual([]);
  });

  it('requires replacement_reason when an active delegation exists', async () => {
    const handler = await loadHandler();
    await installMock({
      membership: ACTIVE_GUARDIAN,
      rows: {
        nostr_identity_bindings: [bindingRow()],
        spawn_events: [birthRow({ seq: 1, bindingId: SUBJECT_BINDING, pubkey: SUBJECT })],
        delegated_authority: [delegationRow()],
      },
    });
    authAs(ISSUER);

    const result = await handler(makeEvent(delegateBody()), {} as never);
    expect(result?.statusCode).toBe(400);
    expect(JSON.parse(result?.body || '{}').error).toMatch(/replacement-reason-required/);
  });

  it('the delegation_token refusal is INTACT: a supplied token is refused and nothing is called', async () => {
    const handler = await loadHandler();
    const state = await installMock({
      membership: ACTIVE_GUARDIAN,
      rows: {
        nostr_identity_bindings: [bindingRow()],
        spawn_events: [birthRow({ seq: 1, bindingId: SUBJECT_BINDING, pubkey: SUBJECT })],
      },
    });
    authAs(ISSUER);

    const result = await handler(
      makeEvent(delegateBody({ delegation_token: 'a-token-a-future-signer-might-read' })),
      {} as never,
    );

    expect(result?.statusCode).toBe(400);
    expect(JSON.parse(result?.body || '{}').error).toMatch(/delegation_token is refused/);
    expect(supersedeCalls(state)).toEqual([]);
    expect(state.inserts['delegated_authority']).toBeUndefined();
  });
});

// ---------------------------------------------------------------------------
// bot_authorize — prepare is a read
// ---------------------------------------------------------------------------

describe('bot_authorize prepare writes no AUTHORITY state (the per-request preamble writes still occur)', () => {
  it('returns the commitment and the digest: no authority write, no bot-action budget record, no credential', async () => {
    const handler = await loadHandler();
    const state = await installMock({
      membership: ACTIVE_GUARDIAN,
      rows: {
        nostr_identity_bindings: [bindingRow()],
        spawn_events: [birthRow({ seq: 1, bindingId: SUBJECT_BINDING, pubkey: SUBJECT })],
        delegated_authority: [delegationRow()],
      },
    });
    authAs(ISSUER);

    const result = await handler(makeEvent(authorizeBody()), {} as never);

    expect(result?.statusCode).toBe(200);
    const body = JSON.parse(result?.body || '{}');
    expect(body.mode).toBe('prepare');
    expect(body.commitment_digest).toMatch(/^[0-9a-f]{64}$/);
    expect(body.issued_at).toMatch(/^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}[.][0-9]{3}Z$/);
    // The delegation half carries all four delegation members.
    expect(body.commitment['deleg_ref']).toBe(DELEGATION_ID);
    expect(body.commitment['deleg_allowed_kinds']).toEqual([1, 4, 42]);

    // THE PRECISE CLAIM (G4 condition 3, SEC-G2-BM-53): prepare writes no AUTHORITY
    // state, records no bot-action budget and mints no credential. It is NOT true
    // that prepare causes no database write at all — every authenticated request to
    // this function first consumes the shared IP-tier counter and inserts its NIP-98
    // replay row. Both halves are asserted here so the test states the exact
    // property rather than the broad one the old title carried.
    expect(body.authority_credential).toBeUndefined();
    expect(businessWrites(state)).toEqual([]);
    expect(state.updates).toEqual([]);

    // (i) No bot-action budget row. The pre-check ran (otherwise prepare would
    // escape the limit) and consumed nothing.
    const botBudgetRows = (state.inserts['rate_limits'] ?? []).filter(
      (row) => row['endpoint'] === 'register-identity:bot',
    );
    expect(botBudgetRows).toEqual([]);

    // (ii) The two preamble writes of an authenticated request DO occur. The shared
    // IP counter is one `increment_rate_limit` RPC — an INSERT ... ON CONFLICT DO
    // UPDATE in production (migration 007) — so the call is the evidence a unit test
    // can take; the NIP-98 replay row is a real insert the double records.
    expect(state.rpcCalls.some((call) => call.fn === 'increment_rate_limit')).toBe(true);
    expect(state.inserts['nip98_seen_events']).toHaveLength(1);
  });

  it('refuses a caller who is not an active guardian or steward, with no row content', async () => {
    const handler = await loadHandler();
    const state = await installMock({
      membership: { role: 'guardian', status: 'invited' },
      rows: {
        nostr_identity_bindings: [bindingRow()],
        spawn_events: [birthRow({ seq: 1, bindingId: SUBJECT_BINDING, pubkey: SUBJECT })],
        delegated_authority: [delegationRow()],
      },
    });
    authAs(OTHER_GUARDIAN);

    const result = await handler(makeEvent(authorizeBody()), {} as never);

    expect(result?.statusCode).toBe(403);
    expect(JSON.parse(result?.body || '{}').error).toMatch(/guardians\/stewards/i);
    // No commitment and no digest leaked to a caller who may not read the group.
    expect(JSON.parse(result?.body || '{}').commitment).toBeUndefined();
    expect(JSON.parse(result?.body || '{}').commitment_digest).toBeUndefined();
    expect(businessWrites(state)).toEqual([]);
  });

  it('refuses a prepare that carries a digest or a signature (it takes neither)', async () => {
    const handler = await loadHandler();
    await installMock({
      membership: ACTIVE_GUARDIAN,
      rows: {
        nostr_identity_bindings: [bindingRow()],
        spawn_events: [birthRow({ seq: 1, bindingId: SUBJECT_BINDING, pubkey: SUBJECT })],
        delegated_authority: [delegationRow()],
      },
    });
    authAs(ISSUER);

    const result = await handler(
      makeEvent(authorizeBody({ commitment_digest: 'c'.repeat(64), issuer_signature: 'd'.repeat(128) })),
      {} as never,
    );
    expect(result?.statusCode).toBe(400);
    expect(JSON.parse(result?.body || '{}').error).toMatch(/prepare takes no/);
  });

  it('applies the bot-action rate limit in BOTH modes, before any work (429)', async () => {
    const handler = await loadHandler();
    const state = await installMock({
      membership: ACTIVE_GUARDIAN,
      // The caller already used the ten-per-hour budget under the bot endpoint.
      rows: {
        rate_limits: [
          { identifier: ISSUER, endpoint: 'register-identity:bot', request_count: 10 },
        ],
        nostr_identity_bindings: [bindingRow()],
        spawn_events: [birthRow({ seq: 1, bindingId: SUBJECT_BINDING, pubkey: SUBJECT })],
        delegated_authority: [delegationRow()],
      },
    });
    authAs(ISSUER);

    for (const mode of ['prepare', 'commit']) {
      const result = await handler(
        makeEvent(
          authorizeBody({
            mode,
            ...(mode === 'commit'
              ? {
                  issued_at: new Date().toISOString(),
                  commitment_digest: 'c'.repeat(64),
                  issuer_signature: 'd'.repeat(128),
                }
              : {}),
          }),
        ),
        {} as never,
      );
      expect(result?.statusCode, `mode=${mode}`).toBe(429);
      expect(JSON.parse(result?.body || '{}').error).toMatch(/Rate limit exceeded/);
    }
    // A refused call writes nothing: no commitment work, no credential.
    expect(businessWrites(state)).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
// bot_authorize — commit
// ---------------------------------------------------------------------------

describe('bot_authorize commit mints only on a fresh, issuer-signed, live commitment', () => {
  async function prepareThen(handler: Handler): Promise<{ digest: string; issuedAt: string }> {
    const prepared = await handler(makeEvent(authorizeBody()), {} as never);
    expect(prepared?.statusCode).toBe(200);
    const body = JSON.parse(prepared?.body || '{}');
    return { digest: body.commitment_digest as string, issuedAt: body.issued_at as string };
  }

  function commitBody(digest: string, issuedAt: string, over: Record<string, unknown> = {}): Record<string, unknown> {
    return authorizeBody({
      mode: 'commit',
      issued_at: issuedAt,
      commitment_digest: digest,
      issuer_signature: signatureOver(digest),
      ...over,
    });
  }

  it('mints a credential whose signature verifies over the recomputed commitment', async () => {
    const handler = await loadHandler();
    const state = await installMock({
      membership: ACTIVE_GUARDIAN,
      rows: {
        nostr_identity_bindings: [bindingRow()],
        spawn_events: [birthRow({ seq: 1, bindingId: SUBJECT_BINDING, pubkey: SUBJECT })],
        delegated_authority: [delegationRow()],
      },
    });
    authAs(ISSUER);

    const { digest, issuedAt } = await prepareThen(handler);
    const result = await handler(makeEvent(commitBody(digest, issuedAt)), {} as never);

    expect(result?.statusCode).toBe(200);
    const body = JSON.parse(result?.body || '{}');
    expect(body.mode).toBe('commit');
    expect(body.authority_digest).toMatch(/^[0-9a-f]{64}$/);
    expect(body.authority_credential['issuer_pubkey']).toBe(ISSUER);
    expect(body.authority_credential['issuer_signature']).toHaveLength(128);
    expect(body.authority_credential['subject_pubkey']).toBe(SUBJECT);
    expect(body.authority_credential['binding_ref']).toBe(SUBJECT_BINDING);
    expect(body.authority_credential['deleg_ref']).toBe(DELEGATION_ID);
    // The token refusal is intact: every credential minted here is at most
    // `issuer-bound`, never `delegated`.
    expect(body.authority_credential['nip26_conditions']).toBeNull();
    expect(body.authority_credential['nip26_signature']).toBeNull();
    // `not_after` is the clamp, and it is returned for the issuer.
    expect(body.not_after).toMatch(/^[0-9]{4}-[0-9]{2}-[0-9]{2}T/);

    // Only the rate-limit record is written: no credential is stored server-side.
    expect(businessWrites(state)).toEqual([]);
    const rateRows = (state.inserts['rate_limits'] ?? []).filter(
      (row) => row['endpoint'] === 'register-identity:bot',
    );
    expect(rateRows).toHaveLength(1);
  });

  it('refuses a DIGEST MISMATCH with 409 commitment-stale and no credential', async () => {
    const handler = await loadHandler();
    await installMock({
      membership: ACTIVE_GUARDIAN,
      rows: {
        nostr_identity_bindings: [bindingRow()],
        spawn_events: [birthRow({ seq: 1, bindingId: SUBJECT_BINDING, pubkey: SUBJECT })],
        delegated_authority: [delegationRow()],
      },
    });
    authAs(ISSUER);

    const { digest, issuedAt } = await prepareThen(handler);
    const result = await handler(
      makeEvent({
        ...commitBody(digest, issuedAt),
        // A digest the server did not compute, signed by the right key: the
        // server recomputes from the rows and refuses before it verifies.
        commitment_digest: tamperedDigest(digest),
        issuer_signature: signatureOver(tamperedDigest(digest)),
      }),
      {} as never,
    );

    expect(result?.statusCode).toBe(409);
    expect(JSON.parse(result?.body || '{}').error).toMatch(/commitment-stale/);
    expect(JSON.parse(result?.body || '{}').authority_credential).toBeUndefined();
  });

  it('refuses a NON-ISSUER (an active guardian who is not the issuer of record) with 403', async () => {
    const handler = await loadHandler();
    await installMock({
      membership: ACTIVE_GUARDIAN,
      rows: {
        nostr_identity_bindings: [bindingRow()],
        spawn_events: [birthRow({ seq: 1, bindingId: SUBJECT_BINDING, pubkey: SUBJECT })],
        delegated_authority: [delegationRow()],
      },
    });
    // Prepare as the issuer, then commit as somebody else: step 9 compares the
    // caller with the RESOLVED issuer, not with itself.
    authAs(ISSUER);
    const { digest, issuedAt } = await prepareThen(handler);
    authAs(OTHER_GUARDIAN);

    const result = await handler(makeEvent(commitBody(digest, issuedAt)), {} as never);

    expect(result?.statusCode).toBe(403);
    expect(JSON.parse(result?.body || '{}').error).toMatch(/issuer-mismatch/);
    expect(JSON.parse(result?.body || '{}').authority_credential).toBeUndefined();
  });

  it('refuses a DEAD ROW with 409 binding-not-active, even though prepare returned a commitment for it', async () => {
    const handler = await loadHandler();
    await installMock({
      membership: ACTIVE_GUARDIAN,
      rows: {
        nostr_identity_bindings: [bindingRow({ status: 'revoked' })],
        spawn_events: [birthRow({ seq: 1, bindingId: SUBJECT_BINDING, pubkey: SUBJECT })],
        delegated_authority: [delegationRow()],
      },
    });
    authAs(ISSUER);

    const { digest, issuedAt } = await prepareThen(handler);
    const result = await handler(makeEvent(commitBody(digest, issuedAt)), {} as never);

    expect(result?.statusCode).toBe(409);
    expect(JSON.parse(result?.body || '{}').error).toMatch(/binding-not-active/);
    expect(JSON.parse(result?.body || '{}').authority_credential).toBeUndefined();
  });

  it('refuses a delegation whose delegatee is not the subject (409 delegation-subject-mismatch)', async () => {
    const handler = await loadHandler();
    await installMock({
      membership: ACTIVE_GUARDIAN,
      rows: {
        nostr_identity_bindings: [bindingRow()],
        spawn_events: [birthRow({ seq: 1, bindingId: SUBJECT_BINDING, pubkey: SUBJECT })],
        // The delegation is to somebody else: without this check an issuer could
        // sign a credential naming delegation A while authorising key B.
        delegated_authority: [delegationRow({ delegatee_pubkey: OTHER_SUBJECT })],
      },
    });
    authAs(ISSUER);

    const result = await handler(makeEvent(authorizeBody()), {} as never);
    expect(result?.statusCode).toBe(409);
    expect(JSON.parse(result?.body || '{}').error).toMatch(/delegation-subject-mismatch/);
  });

  it('refuses a delegation id from another group as not found, with no row content', async () => {
    const handler = await loadHandler();
    await installMock({
      membership: ACTIVE_GUARDIAN,
      rows: {
        nostr_identity_bindings: [bindingRow()],
        spawn_events: [birthRow({ seq: 1, bindingId: SUBJECT_BINDING, pubkey: SUBJECT })],
        delegated_authority: [delegationRow({ group_id: OTHER_GROUP })],
      },
    });
    authAs(ISSUER);

    const result = await handler(makeEvent(authorizeBody()), {} as never);
    expect(result?.statusCode).toBe(404);
    const body = JSON.parse(result?.body || '{}');
    expect(body.error).toMatch(/delegation-not-found/);
    // No row content in the refusal.
    expect(JSON.stringify(body)).not.toContain(OTHER_GROUP);
  });

  it('a binding-half commit uses role_grants.granted_by_pubkey as the issuer of record', async () => {
    const handler = await loadHandler();
    await installMock({
      membership: ACTIVE_GUARDIAN,
      rows: {
        nostr_identity_bindings: [bindingRow()],
        spawn_events: [birthRow({ seq: 1, bindingId: SUBJECT_BINDING, pubkey: SUBJECT })],
        role_grants: [
          { group_id: GROUP, subject_pubkey: SUBJECT, role: 'adult', granted_by_pubkey: ISSUER, status: 'active' },
        ],
      },
    });
    authAs(ISSUER);

    const prepared = await handler(
      makeEvent(authorizeBody({ delegation_id: undefined })),
      {} as never,
    );
    expect(prepared?.statusCode).toBe(200);
    const body = JSON.parse(prepared?.body || '{}');
    expect(body.commitment['deleg_ref']).toBeNull();

    const result = await handler(
      makeEvent({
        action: 'bot_authorize',
        mode: 'commit',
        group_id: GROUP,
        subject_pubkey: SUBJECT,
        issued_at: body.issued_at,
        commitment_digest: body.commitment_digest,
        issuer_signature: signatureOver(body.commitment_digest),
      }),
      {} as never,
    );
    expect(result?.statusCode).toBe(200);
    expect(JSON.parse(result?.body || '{}').authority_credential['issuer_pubkey']).toBe(ISSUER);
  });

  it('refuses an issuer signature that does not verify (400 issuer-signature-invalid)', async () => {
    const handler = await loadHandler();
    await installMock({
      membership: ACTIVE_GUARDIAN,
      rows: {
        nostr_identity_bindings: [bindingRow()],
        spawn_events: [birthRow({ seq: 1, bindingId: SUBJECT_BINDING, pubkey: SUBJECT })],
        delegated_authority: [delegationRow()],
      },
    });
    authAs(ISSUER);

    const { digest, issuedAt } = await prepareThen(handler);
    // A well-formed signature by the WRONG key over the right digest.
    const wrongSignature = bytesToHex(
      schnorr.sign(hexToBytes(digest), hexToBytes('22'.repeat(32))),
    );
    const result = await handler(
      makeEvent(commitBody(digest, issuedAt, { issuer_signature: wrongSignature })),
      {} as never,
    );

    expect(result?.statusCode).toBe(400);
    expect(JSON.parse(result?.body || '{}').error).toMatch(/issuer-signature-invalid/);
  });
});

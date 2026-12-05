import { describe, it, expect, afterEach } from 'vitest';
import {
  createNeonClientFromExecutor,
  getDatabaseUrl,
  getNeonClient,
  getSharedNeonClient,
  __resetSharedNeonClientForTests,
} from '../../netlify/functions/_lib/neon-client';

describe('_lib/neon-client — parameterized SQL builder & Neon adapter', () => {
  afterEach(() => {
    __resetSharedNeonClientForTests();
  });

  it('compiles SELECT with eq, is(null), order, limit, and binds all values as $n', async () => {
    const calls: Array<{ sql: string; params: unknown[] }> = [];
    const client = createNeonClientFromExecutor(async (sql, params = []) => {
      calls.push({ sql, params });
      return [{ username: 'alice', pubkey: 'a'.repeat(64) }];
    });

    const { data, error } = await client
      .from('nip05_identifiers')
      .select('username, pubkey')
      .eq('username', 'alice')
      .is('subdomain_prefix', null)
      .eq('root_domain', 'dynastic.me')
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    expect(error).toBeNull();
    expect(data).toEqual({ username: 'alice', pubkey: 'a'.repeat(64) });
    expect(calls).toHaveLength(1);
    expect(calls[0]!.sql).toBe(
      'SELECT username, pubkey FROM nip05_identifiers WHERE username = $1 AND subdomain_prefix IS NULL AND root_domain = $2 AND is_active = $3 ORDER BY created_at DESC LIMIT 1',
    );
    expect(calls[0]!.params).toEqual(['alice', 'dynastic.me', true]);
  });

  it('compiles UPSERT with ON CONFLICT (...) DO UPDATE SET and RETURNING', async () => {
    const calls: Array<{ sql: string; params: unknown[] }> = [];
    const client = createNeonClientFromExecutor(async (sql, params = []) => {
      calls.push({ sql, params });
      return [{ pubkey: 'b'.repeat(64) }];
    });

    const { data, error } = await client
      .from('issuer_registry')
      .upsert({ pubkey: 'b'.repeat(64), name: 'Mint', is_active: true }, { onConflict: 'pubkey' })
      .select('pubkey')
      .single();

    expect(error).toBeNull();
    expect(data).toEqual({ pubkey: 'b'.repeat(64) });
    expect(calls[0]!.sql).toBe(
      'INSERT INTO issuer_registry (pubkey, name, is_active) VALUES ($1, $2, $3) ON CONFLICT (pubkey) DO UPDATE SET name = EXCLUDED.name, is_active = EXCLUDED.is_active RETURNING pubkey',
    );
    expect(calls[0]!.params).toEqual(['b'.repeat(64), 'Mint', true]);
  });

  it('compiles IN() safely and treats empty IN() as FALSE', async () => {
    const calls: Array<{ sql: string; params: unknown[] }> = [];
    const client = createNeonClientFromExecutor(async (sql, params = []) => {
      calls.push({ sql, params });
      return [];
    });

    await client.from('role_grants').select('id').in('role', ['guardian', 'steward']);
    await client.from('role_grants').select('id').in('role', []);

    expect(calls[0]!.sql).toBe('SELECT id FROM role_grants WHERE role IN ($1, $2)');
    expect(calls[0]!.params).toEqual(['guardian', 'steward']);
    expect(calls[1]!.sql).toBe('SELECT id FROM role_grants WHERE FALSE');
    expect(calls[1]!.params).toEqual([]);
  });

  it('unwraps scalar-returning RPCs (increment_rate_limit, da_supersede_and_insert) and preserves table rows', async () => {
    const calls: Array<{ sql: string; params: unknown[] }> = [];
    const client = createNeonClientFromExecutor(async (sql, params = []) => {
      calls.push({ sql, params });
      if (sql.includes('increment_rate_limit')) {
        return [{ increment_rate_limit: 4 }];
      }
      return [{ id: '1', status: 'active' }];
    });

    const r1 = await client.rpc('increment_rate_limit', {
      p_identifier: '127.0.0.1',
      p_endpoint: 'register',
      p_window_start: '2026-12-05T00:00:00.000Z',
      p_limit: 10,
    });
    expect(r1).toEqual({ data: 4, error: null });
    expect(calls[0]!.sql).toBe(
      'SELECT * FROM increment_rate_limit(p_identifier => $1, p_endpoint => $2, p_window_start => $3, p_limit => $4)',
    );
    expect(calls[0]!.params).toEqual(['127.0.0.1', 'register', '2026-12-05T00:00:00.000Z', 10]);

    const r2 = await client.rpc('list_active_rows', {});
    expect(r2).toEqual({ data: [{ id: '1', status: 'active' }], error: null });
  });

  it('normalizes Postgres/Neon errors with code and constraint', async () => {
    const pgErr = Object.assign(new Error('duplicate key value violates unique constraint "se_chain_unique"'), {
      code: '23505',
      constraint: 'se_chain_unique',
      detail: 'Key (group_id, prev_hash) already exists.',
    });
    const client = createNeonClientFromExecutor(async () => {
      throw pgErr;
    });

    const res = await client.from('spawn_events').insert({ seq: 1 });
    expect(res.data).toBeNull();
    expect(res.error).toEqual({
      message: 'duplicate key value violates unique constraint "se_chain_unique"',
      code: '23505',
      constraint: 'se_chain_unique',
      details: 'Key (group_id, prev_hash) already exists.',
    });
  });

  it('rejects invalid SQL identifiers (fail-closed against SQL injection)', () => {
    const client = createNeonClientFromExecutor(async () => []);
    expect(() => client.from('users; DROP TABLE users;--')).toThrow(/Invalid SQL table/);
    expect(() => client.from('users').select('id, 1=1;--')).toThrow(/Invalid SQL column/);
    expect(() => client.from('users').eq('id OR 1=1', 'x')).toThrow(/Invalid SQL column/);
  });

  it('normalizes Date instances returned by live Postgres drivers to ISO 8601 strings (NM-1)', async () => {
    const expires = new Date('2026-12-31T23:59:59.000Z');
    const client = createNeonClientFromExecutor(async () => [
      { id: 'b-1', expires_at: expires, status: 'active' },
    ]);

    const { data, error } = await client
      .from('nostr_identity_bindings')
      .select('id, expires_at, status')
      .eq('id', 'b-1')
      .single();

    expect(error).toBeNull();
    expect(data).toEqual({
      id: 'b-1',
      expires_at: '2026-12-31T23:59:59.000Z',
      status: 'active',
    });
    expect(typeof (data as { expires_at: unknown }).expires_at).toBe('string');
  });

  it('fails closed when upsert() is called without onConflict columns (NM-3)', async () => {
    const client = createNeonClientFromExecutor(async () => []);
    const res = await client.from('issuer_registry').upsert({ pubkey: 'a'.repeat(64) });
    expect(res.data).toBeNull();
    expect(res.error?.message).toMatch(/without onConflict columns/);
  });

  it('fails closed in getNeonClient() and returns null in getSharedNeonClient() when env is unset', () => {
    const saved = {
      DATABASE_URL: process.env.DATABASE_URL,
      NETLIFY_DATABASE_URL: process.env.NETLIFY_DATABASE_URL,
      NEON_DATABASE_URL: process.env.NEON_DATABASE_URL,
    };
    delete process.env.DATABASE_URL;
    delete process.env.NETLIFY_DATABASE_URL;
    delete process.env.NEON_DATABASE_URL;
    try {
      expect(getDatabaseUrl()).toBe('');
      expect(() => getNeonClient()).toThrow(/DATABASE_URL is required/);
      expect(getSharedNeonClient()).toBeNull();
    } finally {
      if (saved.DATABASE_URL) process.env.DATABASE_URL = saved.DATABASE_URL;
      if (saved.NETLIFY_DATABASE_URL) process.env.NETLIFY_DATABASE_URL = saved.NETLIFY_DATABASE_URL;
      if (saved.NEON_DATABASE_URL) process.env.NEON_DATABASE_URL = saved.NEON_DATABASE_URL;
    }
  });
});

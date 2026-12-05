import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { handler, parseNip05 } from '../../netlify/functions/nip05-resolver';
import { isAllowedRelayUrl } from '../../netlify/functions/nwc-proxy';
import { verifyNip98 } from '../../src/lib/nip98/verify';
import {
  createNeonClientFromExecutor,
  __setNeonClientFactoryForTests,
  __resetSharedNeonClientForTests,
} from '../../netlify/functions/_lib/neon-client';
import type { HandlerEvent, HandlerContext } from '@netlify/functions';

const DUMMY_CONTEXT = {} as HandlerContext;

function makeGetEvent(
  query: Record<string, string>,
  headers: Record<string, string> = {},
): HandlerEvent {
  return {
    httpMethod: 'GET',
    path: '/.well-known/nostr.json',
    headers: {
      'x-nf-client-connection-ip': '203.0.113.42',
      ...headers,
    },
    multiValueHeaders: {},
    queryStringParameters: query,
    multiValueQueryStringParameters: null,
    body: null,
    isBase64Encoded: false,
    rawUrl: 'https://dynastic.me/.well-known/nostr.json',
    rawQuery: '',
  };
}

describe('nip05-resolver — parseNip05 & ?name= handler coverage (Finding B, N-5)', () => {
  const savedEnv = {
    NIP05_ROOT_DOMAINS: process.env.NIP05_ROOT_DOMAINS,
    NIP05_HUMAN_BARE_ROOTS: process.env.NIP05_HUMAN_BARE_ROOTS,
    DATABASE_URL: process.env.DATABASE_URL,
  };

  beforeEach(() => {
    process.env.NIP05_ROOT_DOMAINS = 'satnam.pub,openagents.com,sovereignhybridcompute.com,dynastic.me';
    process.env.NIP05_HUMAN_BARE_ROOTS = 'dynastic.me';
    process.env.DATABASE_URL = 'postgresql://user:pass@ep-test-pooler.us-east-2.aws.neon.tech/neondb?sslmode=require';
  });

  afterEach(() => {
    __resetSharedNeonClientForTests();
    if (savedEnv.NIP05_ROOT_DOMAINS === undefined) delete process.env.NIP05_ROOT_DOMAINS;
    else process.env.NIP05_ROOT_DOMAINS = savedEnv.NIP05_ROOT_DOMAINS;
    if (savedEnv.NIP05_HUMAN_BARE_ROOTS === undefined) delete process.env.NIP05_HUMAN_BARE_ROOTS;
    else process.env.NIP05_HUMAN_BARE_ROOTS = savedEnv.NIP05_HUMAN_BARE_ROOTS;
    if (savedEnv.DATABASE_URL === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = savedEnv.DATABASE_URL;
  });

  it('parses bare-root humans only for listed roots and preserves my/our/agent subdomains', () => {
    expect(parseNip05('ov1@dynastic.me')).toEqual({
      username: 'ov1',
      subdomain_prefix: null,
      root_domain: 'dynastic.me',
    });
    expect(parseNip05('cma@agent.dynastic.me')).toEqual({
      username: 'cma',
      subdomain_prefix: 'agent',
      root_domain: 'dynastic.me',
    });
    expect(parseNip05('alice@my.satnam.pub')).toEqual({
      username: 'alice',
      subdomain_prefix: 'my',
      root_domain: 'satnam.pub',
    });
    expect(() => parseNip05('alice@satnam.pub')).toThrow(/VITE_NIP05_HUMAN_BARE_ROOTS/);
  });

  it('resolves standard /.well-known/nostr.json?name=ov1 using Host header for bare roots', async () => {
    const calls: Array<{ sql: string; params: unknown[] }> = [];
    const pubkey = 'a'.repeat(64);
    __setNeonClientFactoryForTests(() =>
      createNeonClientFromExecutor(async (sql, params = []) => {
        calls.push({ sql, params });
        return [{ username: 'ov1', pubkey }];
      }),
    );

    const res = await handler(
      makeGetEvent({ name: 'ov1' }, { host: 'dynastic.me:443' }),
      DUMMY_CONTEXT,
    );

    expect(res?.statusCode).toBe(200);
    expect(JSON.parse(res?.body || '{}')).toEqual({ names: { ov1: pubkey } });
    expect(calls[0]?.sql).toContain('subdomain_prefix IS NULL');
    expect(calls[0]?.params).toEqual(['ov1', 'dynastic.me', true]);
  });

  it('resolves ?name=alice on subdomain Host: my.satnam.pub', async () => {
    const pubkey = 'b'.repeat(64);
    __setNeonClientFactoryForTests(() =>
      createNeonClientFromExecutor(async () => [{ username: 'alice', pubkey }]),
    );

    const res = await handler(
      makeGetEvent({ name: 'alice' }, { host: 'my.satnam.pub' }),
      DUMMY_CONTEXT,
    );

    expect(res?.statusCode).toBe(200);
    expect(JSON.parse(res?.body || '{}')).toEqual({ names: { alice: pubkey } });
  });
});

describe('nwc-proxy — isAllowedRelayUrl SSRF defense (N-1)', () => {
  it('allows exact whitelisted wss:// relay origins and rejects lookalike/userinfo bypasses', () => {
    expect(isAllowedRelayUrl('wss://nos.lol')).toBe(true);
    expect(isAllowedRelayUrl('wss://pylon.openagents.com/v1')).toBe(true);
    expect(isAllowedRelayUrl('wss://nos.lol.attacker.com')).toBe(false);
    expect(isAllowedRelayUrl('wss://nos.lol@attacker.com')).toBe(false);
    expect(isAllowedRelayUrl('wss://user:pass@nos.lol')).toBe(false);
    expect(isAllowedRelayUrl('http://nos.lol')).toBe(false);
    expect(isAllowedRelayUrl('wss://169.254.169.254')).toBe(false);
  });
});

describe('verifyNip98 — malformed JSON shape hardening (N-8)', () => {
  it('fails closed with decode_failed instead of throwing TypeError on null or missing tags', () => {
    const nullToken = `Nostr ${Buffer.from('null').toString('base64')}`;
    const primToken = `Nostr ${Buffer.from('"hello"').toString('base64')}`;
    const noTagsToken = `Nostr ${Buffer.from(JSON.stringify({ kind: 27235, created_at: Math.floor(Date.now() / 1000) })).toString('base64')}`;

    expect(verifyNip98(nullToken, 'https://satnam.pub/api', 'POST')).toEqual({
      authenticated: false,
      reason: 'decode_failed',
    });
    expect(verifyNip98(primToken, 'https://satnam.pub/api', 'POST')).toEqual({
      authenticated: false,
      reason: 'decode_failed',
    });
    expect(verifyNip98(noTagsToken, 'https://satnam.pub/api', 'POST')).toEqual({
      authenticated: false,
      reason: 'decode_failed',
    });
  });
});

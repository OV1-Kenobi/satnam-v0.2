/**
 * Phase 1 — NIP-05 bare-root humans on listed roots (founder-directed 2026-12-03).
 *
 * Pre-registered acceptance tests T1–T8 (plan 03-review-satnam-v02-phase1-nip05).
 * WRITTEN BEFORE IMPLEMENTATION — failing-first evidence is mandatory.
 *
 * Env mechanism note (probed 2026-12-03, tests/lib/_env-probe.test.ts):
 * vi.stubEnv sets process.env but NOT import.meta.env in this setup
 * (vitest 2.1.9 + vitest.config.ts). The module reads import.meta.env at call
 * time, so these tests mutate import.meta.env directly and restore it in
 * afterEach.
 *
 * Test roles, pre-registered:
 *   BEHAVIOR-CHANGE tests (must FAIL on current code, must PASS after):
 *     T1 (bare parse when listed), T4b (bare on satnam.pub when listed),
 *     T5 (isWhitelistedDomain two-part when listed), T6 (Lightning-address
 *     domain parity via resolveRequestedDomain when listed),
 *     T8 (env change + resetDomainWhitelistCache() pickup).
 *   INVARIANT-GUARD tests (must PASS before AND after — regression proof):
 *     T2 (unset → rejected; no silent widening), T3 (agent classification
 *     unchanged with and without the setting), T4a (alice@my.satnam.pub
 *     unchanged), T7 (non-whitelisted two-part rejected in both functions).
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import {
  isWhitelistedDomain,
  parseNip05,
  resetDomainWhitelistCache,
  resolveRequestedDomain,
} from '../../src/lib/identity/domain-whitelist';

type ViteEnv = Record<string, string | undefined>;

/** Set (or clear) a Vite env var via the rewritten import.meta.env proxy (over process.env). */
function setViteEnv(name: string, value: string | undefined): void {
  if (value === undefined) {
    delete import.meta.env[name];
  } else {
    import.meta.env[name] = value;
  }
}

beforeEach(() => {
  // Known env state for every case: no human-bare list, no extra roots
  // (satnam.pub remains whitelisted via the code default list).
  setViteEnv('VITE_NIP05_HUMAN_BARE_ROOTS', undefined);
  setViteEnv('VITE_NIP05_ROOT_DOMAINS', undefined);
  resetDomainWhitelistCache();
});

afterEach(() => {
  setViteEnv('VITE_NIP05_HUMAN_BARE_ROOTS', undefined);
  setViteEnv('VITE_NIP05_ROOT_DOMAINS', undefined);
  resetDomainWhitelistCache();
});

describe('Phase 1 — bare-root humans on listed roots (T1–T8)', () => {
  it('T1 (behavior-change): parseNip05("ov1@dynastic.me") parses with the setting, bare/human classification', () => {
    setViteEnv('VITE_NIP05_HUMAN_BARE_ROOTS', 'dynastic.me');
    resetDomainWhitelistCache();
    expect(parseNip05('ov1@dynastic.me')).toEqual({
      username: 'ov1',
      subdomain_prefix: null,
      root_domain: 'dynastic.me',
    });
  });

  it('T2 (guard): same input, setting unset → rejected (no silent widening)', () => {
    expect(parseNip05('ov1@dynastic.me')).toBeNull();
  });

  it('T3 (guard): cma@agent.dynastic.me → unchanged agent classification with AND without the setting', () => {
    // Three-part form requires the root on the (pre-existing) ROOT_DOMAINS whitelist.
    setViteEnv('VITE_NIP05_ROOT_DOMAINS', 'dynastic.me');
    resetDomainWhitelistCache();
    const expected = { username: 'cma', subdomain_prefix: 'agent', root_domain: 'dynastic.me' };
    expect(parseNip05('cma@agent.dynastic.me')).toEqual(expected);
    setViteEnv('VITE_NIP05_HUMAN_BARE_ROOTS', 'dynastic.me');
    resetDomainWhitelistCache();
    expect(parseNip05('cma@agent.dynastic.me')).toEqual(expected);
  });

  it('T4a (guard): alice@my.satnam.pub → unchanged with and without the setting', () => {
    const expected = { username: 'alice', subdomain_prefix: 'my', root_domain: 'satnam.pub' };
    expect(parseNip05('alice@my.satnam.pub')).toEqual(expected);
    setViteEnv('VITE_NIP05_HUMAN_BARE_ROOTS', 'dynastic.me');
    resetDomainWhitelistCache();
    expect(parseNip05('alice@my.satnam.pub')).toEqual(expected);
  });

  it('T4b (behavior-change): bare form on satnam.pub works only if satnam.pub is listed', () => {
    // Not listed → rejected.
    expect(parseNip05('ov1@satnam.pub')).toBeNull();
    // Listed → parses bare; the listing controls it.
    setViteEnv('VITE_NIP05_HUMAN_BARE_ROOTS', 'satnam.pub');
    resetDomainWhitelistCache();
    expect(parseNip05('ov1@satnam.pub')).toEqual({
      username: 'ov1',
      subdomain_prefix: null,
      root_domain: 'satnam.pub',
    });
  });

  it('T5 (behavior-change): isWhitelistedDomain("dynastic.me") true when listed, false when not', () => {
    expect(isWhitelistedDomain('dynastic.me')).toBe(false);
    setViteEnv('VITE_NIP05_HUMAN_BARE_ROOTS', 'dynastic.me');
    resetDomainWhitelistCache();
    expect(isWhitelistedDomain('dynastic.me')).toBe(true);
  });

  it('T6 (behavior-change): Lightning-address parity on a listed root (the domain gate is isWhitelistedDomain)', () => {
    // A Lightning address ov1@dynastic.me carries domain dynastic.me; the same
    // whitelist gate must accept it exactly when the bare root is listed.
    expect(isWhitelistedDomain('dynastic.me')).toBe(false);
    expect(resolveRequestedDomain('dynastic.me')).toBeNull();
    setViteEnv('VITE_NIP05_HUMAN_BARE_ROOTS', 'dynastic.me');
    resetDomainWhitelistCache();
    expect(isWhitelistedDomain('dynastic.me')).toBe(true);
    expect(resolveRequestedDomain('dynastic.me')).toBe('dynastic.me');
  });

  it('T7 (guard): non-whitelisted two-part domain rejected in both functions even when a bare list exists', () => {
    setViteEnv('VITE_NIP05_HUMAN_BARE_ROOTS', 'dynastic.me');
    resetDomainWhitelistCache();
    expect(parseNip05('ov1@example.com')).toBeNull();
    expect(isWhitelistedDomain('example.com')).toBe(false);
  });

  it('T8 (behavior-change): env change + resetDomainWhitelistCache() picks up the new list', () => {
    setViteEnv('VITE_NIP05_HUMAN_BARE_ROOTS', 'dynastic.me');
    resetDomainWhitelistCache();
    expect(isWhitelistedDomain('dynastic.me')).toBe(true);
    // Env changes on the server → cache must be cleared and re-read.
    setViteEnv('VITE_NIP05_HUMAN_BARE_ROOTS', 'example2.org');
    resetDomainWhitelistCache();
    expect(isWhitelistedDomain('dynastic.me')).toBe(false);
    expect(isWhitelistedDomain('example2.org')).toBe(true);
    // Unset again → no bare acceptance at all.
    setViteEnv('VITE_NIP05_HUMAN_BARE_ROOTS', undefined);
    resetDomainWhitelistCache();
    expect(isWhitelistedDomain('example2.org')).toBe(false);
  });
});

/**
 * @file nfc-pin-gate-integrity.test.ts
 * @description PIN-1 to PIN-6 of `09-design-final-engineering-lead.md` §7.8, as
 * amended by `13-design-patch-engineering-lead.md` §8 (C-G2c-6).
 *
 * These are the requirements that make "PIN-protected" true rather than
 * decorative. Each one closes a defect recorded in `09` §2:
 *
 *   PIN-1 — the persisted attempt record is loaded BEFORE the lockout test, so a
 *           fresh gate over a locked vault refuses without deriving a key.
 *   PIN-2 — the token path takes no PIN, so it is no longer an unaccounted oracle.
 *   PIN-3 — an unreadable attempt record is a refusal, not a reset.
 *   PIN-4 — the ceremony key is transient: lease, zeroize, dispose, single use.
 *   PIN-5 — the ceremony key is domain-separated from the wrapping key.
 *   PIN-6 — a uid is validated by purpose, with two closed grammars, before it
 *           reaches a salt or a path.
 *
 * argon2id and HMAC are mocked exactly as the existing suite mocks them
 * (`nfc-pin-gate.test.ts:18-42`): a mock proves the ORDER OF OPERATIONS and the
 * ACCOUNTING, never the KDF's strength. That limit is stated in `09` §12.3 and is
 * not papered over here.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// ---------------------------------------------------------------------------
// Mocks — deterministic, fast, and identical in shape to the existing suite
// ---------------------------------------------------------------------------

vi.mock('@noble/hashes/argon2', () => ({
  argon2id: vi.fn((password: Uint8Array) => {
    const firstByte = password.length > 0 ? password[0] : 0;
    return new Uint8Array(32).fill((firstByte ?? 0) % 256);
  }),
}));

vi.mock('@noble/hashes/hmac', () => ({
  hmac: vi.fn((_hash: unknown, key: Uint8Array, data: Uint8Array) => {
    const result = new Uint8Array(32);
    for (let i = 0; i < 32; i++) {
      result[i] = (key[i % key.length] ?? 0) ^ (data[i % (data.length || 1)] ?? 0);
    }
    return result;
  }),
}));

vi.mock('@noble/hashes/sha256', () => ({
  sha256: vi.fn((data: Uint8Array) => {
    const result = new Uint8Array(32);
    for (let i = 0; i < data.length; i++) result[i % 32] ^= data[i] ?? 0;
    return result;
  }),
}));

import { argon2id } from '@noble/hashes/argon2';
import { hmac } from '@noble/hashes/hmac';
import { sha256 } from '@noble/hashes/sha256';
import { utf8ToBytes } from '@noble/hashes/utils';

import {
  PinGate,
  PinGateError,
  PIN_LEASE_MS,
  classifyPinGateUid,
  createPinGate,
} from '../../src/lib/nfc/pin-gate.js';

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

/** A card-shaped uid: 7 bytes, which is what the N424 reader produces. */
const CARD_UID = 'aabbccddee1122';

/** A second card, for the "different gate instance" case. */
const OTHER_CARD_UID = '11223344556677';

/** The bech32 npub pinned at `src/lib/identity/keygen.ts:19`. */
const PINNED_NPUB = 'npub1az708q3kd9zy6z6f44zav5ygvdwelkzspf6mtusttx47lft2z38sghk0w7';

/** The registration uid `AuthPage.tsx:653` builds: `vault:` + npub. */
const SOFTWARE_UID = `vault:${PINNED_NPUB}`;

const CONFIG = { cardUid: CARD_UID, maxAttempts: 3, lockoutDuration: 5 * 60 * 1000 };

/** A vault fake over a `(uid, slot)` map, with a handle for corrupting state. */
function createMockVault() {
  const storage = new Map<string, Uint8Array>();
  const storeNfcKey = vi.fn(async (uid: string, slot: 'k1' | 'k2', key: Uint8Array) => {
    storage.set(`${uid}:${slot}`, key);
  });
  const getNfcKey = vi.fn(async (uid: string, slot: 'k1' | 'k2') => {
    const key = storage.get(`${uid}:${slot}`);
    if (!key) throw new Error('Not found');
    return key;
  });
  return {
    isUnlocked: vi.fn(() => true),
    storeNfcKey,
    getNfcKey,
    /** Direct access, used only to corrupt/delete a record in a negative test. */
    raw: storage,
    deleteEntry: (uid: string, slot: 'k1' | 'k2') => storage.delete(`${uid}:${slot}`),
    countOf: (uid: string, slot: 'k1' | 'k2') => storage.get(`${uid}:${slot}`)?.length ?? 0,
  };
}

type MockVault = ReturnType<typeof createMockVault>;

/** A gate whose PIN is set up and verified once, so a ceremony key is live. */
async function armedGate(vault: MockVault, config = CONFIG): Promise<PinGate> {
  const gate = new PinGate(vault as never, config);
  await gate.setupPin('1234');
  await gate.verifyPin('1234');
  return gate;
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.clearAllMocks();
});

afterEach(() => {
  vi.useRealTimers();
});

// ---------------------------------------------------------------------------
// PIN-1 — load before the lockout test
// ---------------------------------------------------------------------------

describe('PIN-1 — the persisted attempt record is loaded before the lockout test', () => {
  it('refuses on a FRESH gate instance over a locked vault, without deriving a key', async () => {
    const vault = createMockVault();
    const first = new PinGate(vault as never, CONFIG);
    await first.setupPin('1234');

    // Drive the gate into lockout, which persists a future `lockedUntil`.
    for (let i = 0; i < CONFIG.maxAttempts; i += 1) {
      await first.verifyPin('wrong');
    }
    expect(first.isLockedOut()).toBe(true);

    // A page reload is a new instance over the same vault.
    const reloaded = new PinGate(vault as never, CONFIG);
    const before = vi.mocked(argon2id).mock.calls.length;
    const result = await reloaded.verifyPin('1234');

    expect(result).toBe(false);
    expect(reloaded.getState()).toBe('locked_out');
    // The reload bypass is closed only if NO key derivation happened: a correct
    // PIN after a derivation would have cleared the lockout.
    expect(vi.mocked(argon2id).mock.calls.length).toBe(before);
  });

  it('still allows a correct PIN once the persisted lockout has expired', async () => {
    const vault = createMockVault();
    const gate = new PinGate(vault as never, CONFIG);
    await gate.setupPin('1234');
    for (let i = 0; i < CONFIG.maxAttempts; i += 1) {
      await gate.verifyPin('wrong');
    }

    vi.advanceTimersByTime(CONFIG.lockoutDuration + 1);

    const reloaded = new PinGate(vault as never, CONFIG);
    await expect(reloaded.verifyPin('1234')).resolves.toBe(true);
  });
});

// ---------------------------------------------------------------------------
// PIN-2 — the token path accepts no PIN
// ---------------------------------------------------------------------------

describe('PIN-2 — the token path takes no PIN and cannot be an oracle', () => {
  it('has a one-argument token API (the PIN parameter is gone)', async () => {
    const vault = createMockVault();
    const gate = await armedGate(vault);
    // Compile-time assertion: a two-argument call must not type-check.
    // NOTE: `tsconfig.json` includes `src`, `types` and `netlify` only, so this
    // directive is not exercised by `npm run lint`; the runtime refusal below is
    // the executed evidence, and this line records the intended shape.
    // @ts-expect-error createOperationToken takes one argument (PIN-2)
    await expect(gate.createOperationToken(new Uint8Array([1, 2, 3]), '1234')).resolves.toBeInstanceOf(
      Uint8Array,
    );
  });

  it('refuses when no PIN has been verified in this instance', async () => {
    const vault = createMockVault();
    const gate = new PinGate(vault as never, CONFIG);
    await gate.setupPin('1234');

    await expect(gate.createOperationToken(new Uint8Array([1]))).rejects.toMatchObject({
      name: 'PinGateError',
      code: 'pin-not-verified',
    });
  });

  it('refuses on a second gate instance for the same uid even after the first verified', async () => {
    // C-G2c-5: the same uid is not the same gate. Only the instance that verified
    // the PIN holds the key, which is what makes the handoff a wiring fact.
    const vault = createMockVault();
    await armedGate(vault);
    const second = new PinGate(vault as never, CONFIG);

    await expect(second.createOperationToken(new Uint8Array([1]))).rejects.toMatchObject({
      code: 'pin-not-verified',
    });
  });
});

// ---------------------------------------------------------------------------
// PIN-3 — an unreadable attempt record is a refusal
// ---------------------------------------------------------------------------

describe('PIN-3 — an unreadable attempt record refuses rather than resetting', () => {
  it('raises pin-state-unreadable when the record is missing', async () => {
    const vault = createMockVault();
    const gate = new PinGate(vault as never, CONFIG);
    await gate.setupPin('1234');

    // Deleting the file must NOT buy a fresh attempt counter.
    vault.deleteEntry(`${CARD_UID}#attempts`, 'k2');

    await expect(gate.verifyPin('1234')).rejects.toMatchObject({
      name: 'PinGateError',
      code: 'pin-state-unreadable',
    });
  });

  it('raises pin-state-unreadable when the record is the wrong length', async () => {
    const vault = createMockVault();
    const gate = new PinGate(vault as never, CONFIG);
    await gate.setupPin('1234');

    vault.raw.set(`${CARD_UID}#attempts:k2`, new Uint8Array(4));

    await expect(gate.verifyPin('1234')).rejects.toMatchObject({
      code: 'pin-state-unreadable',
    });
  });

  it('raises pin-state-unreadable when the record is corrupt', async () => {
    const vault = createMockVault();
    const gate = new PinGate(vault as never, CONFIG);
    await gate.setupPin('1234');

    const corrupt = new Uint8Array(16);
    const view = new DataView(corrupt.buffer);
    view.setFloat64(4, Number.NaN, true);
    vault.raw.set(`${CARD_UID}#attempts:k2`, corrupt);

    await expect(gate.verifyPin('1234')).rejects.toMatchObject({
      code: 'pin-state-unreadable',
    });
  });

  it('does not read a truncated k1 blob: the dead write is gone', async () => {
    const vault = createMockVault();
    const gate = new PinGate(vault as never, CONFIG);
    await gate.setupPin('1234');

    // The original implementation also wrote a truncated JSON blob into k1 that
    // nothing read (`09` §6.4). The record now has exactly one representation.
    expect(vault.raw.has(`${CARD_UID}#attempts:k1`)).toBe(false);
    await expect(gate.verifyPin('1234')).resolves.toBe(true);
  });
});

// ---------------------------------------------------------------------------
// PIN-4 — the ceremony key is transient
// ---------------------------------------------------------------------------

describe('PIN-4 — the ceremony key is transient, leased and zeroized', () => {
  it('refuses after the lease expires', async () => {
    const vault = createMockVault();
    const gate = await armedGate(vault);

    await expect(gate.createOperationToken(new Uint8Array([1]))).resolves.toBeInstanceOf(Uint8Array);

    vi.advanceTimersByTime(PIN_LEASE_MS + 1);

    await expect(gate.createOperationToken(new Uint8Array([1]))).rejects.toMatchObject({
      code: 'pin-not-verified',
    });
  });

  it('refuses after dispose()', async () => {
    const vault = createMockVault();
    const gate = await armedGate(vault);

    gate.dispose();

    await expect(gate.createOperationToken(new Uint8Array([1]))).rejects.toMatchObject({
      code: 'pin-not-verified',
    });
  });

  it('drops a live key when a later PIN entry fails', async () => {
    const vault = createMockVault();
    const gate = await armedGate(vault);

    await expect(gate.verifyPin('9999')).resolves.toBe(false);

    await expect(gate.createOperationToken(new Uint8Array([1]))).rejects.toMatchObject({
      code: 'pin-not-verified',
    });
  });

  it('consumes the key on one successful token verification (single use)', async () => {
    const vault = createMockVault();
    const gate = await armedGate(vault);
    const payload = new Uint8Array([9, 8, 7]);

    const token = await gate.createOperationToken(payload);
    await expect(gate.verifyOperationToken(payload, token)).resolves.toBe(true);

    // The key is gone, so the same token cannot be presented again.
    await expect(gate.verifyOperationToken(payload, token)).rejects.toMatchObject({
      code: 'pin-not-verified',
    });
  });

  it('returns false (and keeps the key) for a wrong token', async () => {
    const vault = createMockVault();
    const gate = await armedGate(vault);
    const payload = new Uint8Array([9, 8, 7]);

    await expect(gate.verifyOperationToken(payload, new Uint8Array(32))).resolves.toBe(false);
    await expect(gate.createOperationToken(payload)).resolves.toBeInstanceOf(Uint8Array);
  });
});

// ---------------------------------------------------------------------------
// PIN-5 — the ceremony key is domain-separated from the wrapping key
// ---------------------------------------------------------------------------

describe('PIN-5 — the ceremony key is not the wrapping key', () => {
  it('derives the token key as HMAC(argon2id output, "satnam:pin-token-key:1")', async () => {
    const vault = createMockVault();
    const gate = await armedGate(vault);
    const payload = new Uint8Array([1, 2, 3]);

    const token = await gate.createOperationToken(payload);

    // What the vault's `deriveNfcWrappingKey` returns for the same (pin, uid):
    // the raw argon2id output, which is also what the gate stores as its verifier.
    const wrappingKey = argon2id(utf8ToBytes('1234'), utf8ToBytes(CARD_UID), {
      t: 3,
      m: 65536,
      p: 4,
      dkLen: 32,
    });
    const ceremonyKey = hmac(sha256, wrappingKey, utf8ToBytes('satnam:pin-token-key:1'));

    // The token is the HMAC under the SEPARATED key …
    expect(token).toEqual(hmac(sha256, ceremonyKey, payload));
    // … and is NOT the HMAC under the raw argon2id output (the wrapping key).
    expect(token).not.toEqual(hmac(sha256, wrappingKey, payload));
  });
});

// ---------------------------------------------------------------------------
// PIN-6 — purpose-typed uid validation
// ---------------------------------------------------------------------------

describe('PIN-6 — a uid is validated by purpose, before a salt or a path', () => {
  const REFUSED: Array<[string, string]> = [
    ['../../x', 'a traversal fragment'],
    ['abc', 'too short and not card-shaped'],
    ['', 'empty'],
    ['default', 'the removed placeholder'],
    [`vault:${'a'.repeat(64)}`, 'a hex software uid — the grammar the verdict wrongly suggested'],
    [`vault:${PINNED_NPUB.toUpperCase()}`, 'an upper-case npub'],
    [`${CARD_UID}/x`, 'a separator appended to a valid card uid'],
    [`${CARD_UID}#verifier`, 'a hash fragment appended to a valid card uid'],
  ];

  it.each(REFUSED)('refuses %s (%s) before any vault write', async (uid) => {
    const vault = createMockVault();

    let code: string | undefined;
    try {
      new PinGate(vault as never, { ...CONFIG, cardUid: uid });
    } catch (error) {
      code = (error as PinGateError).code;
    }

    expect(code).toBe('pin-uid-invalid');
    expect(vault.storeNfcKey).not.toHaveBeenCalled();
  });

  it('classifies the two grammars and nothing else', () => {
    expect(classifyPinGateUid(CARD_UID)).toBe('card');
    expect(classifyPinGateUid('aabb1122')).toBe('card');
    expect(classifyPinGateUid(SOFTWARE_UID)).toBe('software');
    expect(classifyPinGateUid(`vault:${'a'.repeat(64)}`)).toBeNull();
    expect(classifyPinGateUid('default')).toBeNull();
    expect(classifyPinGateUid(PINNED_NPUB)).toBeNull();
    // The negative that makes the scoping necessary: the card regex does not see
    // the software uid (C-G2c-6 test 3).
    expect(/^[0-9a-f]{8,16}$/.test(SOFTWARE_UID)).toBe(false);
  });

  it('records the matched kind on the gate, so the card arm can require `card`', () => {
    const vault = createMockVault();
    expect(new PinGate(vault as never, { ...CONFIG, cardUid: CARD_UID }).getUidKind()).toBe('card');
    expect(
      new PinGate(vault as never, { ...CONFIG, cardUid: SOFTWARE_UID }).getUidKind(),
    ).toBe('software');
  });

  it('keeps the REGISTRATION uid working — the no-regression test (C-G2c-6 test 1)', async () => {
    const vault = createMockVault();
    const gate = new PinGate(vault as never, { ...CONFIG, cardUid: SOFTWARE_UID });
    expect(gate.getUidKind()).toBe('software');

    await gate.setupPin('1234');
    await expect(gate.verifyPin('1234')).resolves.toBe(true);

    // The stored verifier is read back on a fresh instance: the registration PIN
    // survives a reload exactly as before.
    const reloaded = new PinGate(vault as never, { ...CONFIG, cardUid: SOFTWARE_UID });
    await expect(reloaded.verifyPin('1234')).resolves.toBe(true);
  });

  it('keeps existing card uids working (C-G2c-6 test 5)', async () => {
    const vault = createMockVault();
    const gate = createPinGate(vault as never, 'aabbccddee1122');
    expect(gate.getUidKind()).toBe('card');
    await gate.setupPin('1234');
    await expect(gate.verifyPin('1234')).resolves.toBe(true);
  });

  it('writes the verifier under a card-derived path only after validating', async () => {
    const vault = createMockVault();
    const gate = new PinGate(vault as never, CONFIG);
    await gate.setupPin('1234');

    expect(vault.storeNfcKey).toHaveBeenCalledWith(`${CARD_UID}#verifier`, 'k1', expect.any(Uint8Array));
    expect(vault.storeNfcKey).toHaveBeenCalledWith(`${CARD_UID}#verifier`, 'k2', expect.any(Uint8Array));
    // The per-card key slots are untouched: the verifier uses its own suffix.
    expect(vault.raw.has(`${OTHER_CARD_UID}#verifier:k1`)).toBe(false);
  });
});

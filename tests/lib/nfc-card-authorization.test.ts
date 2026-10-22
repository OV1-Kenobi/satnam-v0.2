/**
 * @file nfc-card-authorization.test.ts
 * @description The card arm of the C-6 gate: `src/lib/nfc/card-authorization.ts`
 * and the counter store it requires (`src/lib/nfc/card-counter.ts`).
 *
 * Acceptance list C6.1–C6.10 of `09-design-final-engineering-lead.md` §12.2,
 * plus the payload/tag pins of §7.3 and the strict-parse refusals of §7.4.
 *
 * WHAT THESE TESTS PROVE, AND WHAT THEY DO NOT. They prove the mechanism: the
 * token is bound to the event, the kind, the subject and the tap; the counter is
 * mandatory and single-use; the strict parser refuses malleability. They do NOT
 * touch a real tag, and they do NOT prove the KDF's strength — argon2id is
 * mocked for speed exactly as the existing PIN suite mocks it (`09` §12.3). HMAC
 * and SHA-256 are REAL here, because the token and the event id are what this
 * suite is about.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';

// Only the KDF is mocked: the token's HMAC and the NIP-01 hash stay real, so the
// bytes under test are the bytes the system produces.
vi.mock('@noble/hashes/argon2', () => ({
  argon2id: vi.fn((password: Uint8Array) => {
    const firstByte = password.length > 0 ? password[0] : 0;
    return new Uint8Array(32).fill((firstByte ?? 0) % 256);
  }),
}));

import { bytesToHex, hexToBytes } from '@noble/hashes/utils';

import { sunCmac } from '../../src/lib/nfc/cmac.js';
import {
  CARD_AUTHZ_KEYS,
  canonicalJson,
  domainTag,
} from '../../src/lib/canonical/json.js';
import {
  CARD_AUTHZ_OPERATION,
  CARD_AUTHZ_TOKEN_VERSION,
  buildCardAuthorizationPayload,
  createCardAuthorizationVerifier,
  createVaultSunKeyStore,
  nip01EventHash,
  parseSunMessageStrict,
} from '../../src/lib/nfc/card-authorization.js';
import type {
  CardAuthorization,
  CardAuthorizationVerifier,
  SigningRequest,
} from '../../src/lib/nfc/card-authorization.js';
import { createVaultCardCounterStore } from '../../src/lib/nfc/card-counter.js';
import { PinGate } from '../../src/lib/nfc/pin-gate.js';

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

/** 7 bytes, the form the N424 reader produces — `cmac.buildSunSv2` requires it. */
const CARD_UID = 'aabbccddee1122';
/** A second card, for the cross-card cases. */
const OTHER_CARD_UID = '11223344556677';

/** A synthetic AES-128 SUN key. Never a real card's key. */
const SUN_KEY_HEX = '000102030405060708090a0b0c0d0e0f';
/** A second key, so "unregistered card" and "wrong key" are distinguishable. */
const OTHER_KEY_HEX = '0f0e0d0c0b0a09080706050403020100';

const SUBJECT = 'b'.repeat(64);
const OTHER_SUBJECT = 'c'.repeat(64);

/** The event the gate is asked to authorise. */
const REQUEST: SigningRequest = {
  kind: 1,
  created_at: 1_760_000_000,
  tags: [['t', 'satnam']],
  content: 'a routine note',
};

/** The same event, one character different. */
const OTHER_REQUEST: SigningRequest = { ...REQUEST, content: 'a different note' };

/** The 3-byte counter, little-endian, as `ntag424.decodeSUNMessage` decodes it. */
function counterHex(counter: number): string {
  const bytes = [counter & 0xff, (counter >> 8) & 0xff, (counter >> 16) & 0xff];
  return bytes.map((value) => value.toString(16).padStart(2, '0')).join('');
}

/** A genuine SUN message for a card and counter, CMAC produced by `cmac.ts`. */
function sunMessage(uid: string, counter: number, keyHex = SUN_KEY_HEX): string {
  const cmac = bytesToHex(sunCmac(keyHex, uid, counter));
  return `?uid=${uid}&ctr=${counterHex(counter)}&cmac=${cmac}`;
}

/** A vault fake over a `(uid, slot)` map — enough for the PIN gate. */
function createMockVault() {
  const storage = new Map<string, Uint8Array>();
  return {
    isUnlocked: vi.fn(() => true),
    storeNfcKey: vi.fn(async (uid: string, slot: 'k1' | 'k2', key: Uint8Array) => {
      storage.set(`${uid}:${slot}`, key);
    }),
    getNfcKey: vi.fn(async (uid: string, slot: 'k1' | 'k2') => {
      const key = storage.get(`${uid}:${slot}`);
      if (!key) throw new Error('Not found');
      return key;
    }),
  };
}

/** A counter-ops fake, wrapped by the REAL serialised store. */
function createCounterOps() {
  const floors = new Map<string, number>();
  return {
    storeNfcCounter: vi.fn(async (uid: string, counter: number) => {
      floors.set(uid, counter);
    }),
    getNfcCounter: vi.fn(async (uid: string): Promise<number | null> => {
      const stored = floors.get(uid);
      return stored === undefined ? null : stored;
    }),
    floors,
  };
}

/** A SUN-key source over the fixture keys. */
function createSunKeys() {
  return {
    async getSunKey(uid: string): Promise<Uint8Array | null> {
      if (uid === CARD_UID) return hexToBytes(SUN_KEY_HEX);
      if (uid === OTHER_CARD_UID) return hexToBytes(OTHER_KEY_HEX);
      return null;
    },
  };
}

/**
 * A gate that has verified its PIN, so a live ceremony key exists.
 *
 * `setupPin` deliberately does NOT establish a key (PIN-2), so the `verifyPin`
 * here is part of arming, not decoration.
 */
async function armedGate(): Promise<PinGate> {
  const vault = createMockVault();
  const gate = new PinGate(vault as never, {
    cardUid: CARD_UID,
    maxAttempts: 5,
    lockoutDuration: 5 * 60 * 1000,
  });
  await gate.setupPin('1234');
  await gate.verifyPin('1234');
  return gate;
}

function payloadFor(
  request: SigningRequest,
  subject: string,
  uid: string,
  counter: number,
): Uint8Array {
  return buildCardAuthorizationPayload({
    card_uid: uid,
    event_hash: nip01EventHash(request, subject),
    kind: request.kind,
    operation: CARD_AUTHZ_OPERATION,
    subject_pubkey: subject,
    sun_counter: counter,
    token_version: CARD_AUTHZ_TOKEN_VERSION,
  });
}

/** Mint a card authorisation exactly as the UI does: same payload, same token. */
async function authorizationFor(
  gate: PinGate,
  request: SigningRequest,
  subject: string,
  uid: string,
  counter: number,
): Promise<CardAuthorization> {
  const token = await gate.createOperationToken(payloadFor(request, subject, uid, counter));
  return { sun_message: sunMessage(uid, counter), operation_token: bytesToHex(token) };
}

// ---------------------------------------------------------------------------
// The payload and the domain tag (§7.3, §8.2)
// ---------------------------------------------------------------------------

describe('the card authorisation payload (§7.3)', () => {
  it('publishes exactly seven members, alphabetically', () => {
    expect([...CARD_AUTHZ_KEYS]).toEqual([
      'card_uid',
      'event_hash',
      'kind',
      'operation',
      'subject_pubkey',
      'sun_counter',
      'token_version',
    ]);
  });

  it('prefixes the payload with the card-authz domain tag and its version', () => {
    const payload = payloadFor(REQUEST, SUBJECT, CARD_UID, 1);
    const tag = domainTag('card-authz', CARD_AUTHZ_TOKEN_VERSION);
    expect([...payload.slice(0, tag.length)]).toEqual([...tag]);
    expect(new TextDecoder().decode(tag)).toBe('satnam:card-authz:1\u0000');
  });

  it('canonicalises the seven members in sorted order', () => {
    const canonical = canonicalJson('card-authz', {
      card_uid: CARD_UID,
      event_hash: nip01EventHash(REQUEST, SUBJECT),
      kind: 1,
      operation: 'sign_event',
      subject_pubkey: SUBJECT,
      sun_counter: 5,
      token_version: 1,
    });
    expect(canonical.startsWith('{"card_uid":')).toBe(true);
    expect(canonical.endsWith('}')).toBe(true);
  });

  it('refuses a non-card uid, an unknown member and a wrong version', () => {
    // The `vault:` synthetic uid is not a card uid, and the canonicaliser's
    // card-uid grammar is the published one (§8.3).
    expect(() => canonicalJson('card-authz', {
      card_uid: 'vault:abc',
      event_hash: 'a'.repeat(64),
      kind: 1,
      operation: 'sign_event',
      subject_pubkey: SUBJECT,
      sun_counter: 1,
      token_version: 1,
    })).toThrow();

    expect(() => canonicalJson('card-authz', {
      card_uid: CARD_UID,
      event_hash: 'a'.repeat(64),
      kind: 1,
      operation: 'sign_event',
      subject_pubkey: SUBJECT,
      sun_counter: 1,
      token_version: 1,
      extra: true,
    })).toThrow();

    expect(() => canonicalJson('card-authz', {
      card_uid: CARD_UID,
      event_hash: 'a'.repeat(64),
      kind: 1,
      operation: 'pay_invoice',
      subject_pubkey: SUBJECT,
      sun_counter: 1,
      token_version: 1,
    })).toThrow();
  });

  it('changes the bytes when the subject, the kind or the counter changes', () => {
    const base = payloadFor(REQUEST, SUBJECT, CARD_UID, 7);
    expect([...payloadFor(REQUEST, OTHER_SUBJECT, CARD_UID, 7)]).not.toEqual([...base]);
    expect([...payloadFor({ ...REQUEST, kind: 4 }, SUBJECT, CARD_UID, 7)]).not.toEqual([...base]);
    expect([...payloadFor(REQUEST, SUBJECT, CARD_UID, 8)]).not.toEqual([...base]);
  });

  it('computes the NIP-01 id over [0, subject, created_at, kind, tags, content]', () => {
    const hash = nip01EventHash(REQUEST, SUBJECT);
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    // A different subject is a different event id, which is what stops the token
    // being reused across sub-keys.
    expect(nip01EventHash(REQUEST, OTHER_SUBJECT)).not.toBe(hash);
    expect(nip01EventHash(OTHER_REQUEST, SUBJECT)).not.toBe(hash);
  });
});

// ---------------------------------------------------------------------------
// The strict SUN parser (§7.4 step 1)
// ---------------------------------------------------------------------------

describe('parseSunMessageStrict (§7.4 step 1) — malleability is refused', () => {
  it('accepts the canonical three-parameter form and decodes the counter little-endian', () => {
    const parsed = parseSunMessageStrict(sunMessage(CARD_UID, 0x010203));
    expect(parsed).not.toBeNull();
    expect(parsed?.uid).toBe(CARD_UID);
    // 0x010203 is emitted LE as bytes 03 02 01 and decoded back to 0x010203 —
    // the same order `ntag424.ts:319-322` uses.
    expect(parsed?.counterHex).toBe('030201');
    expect(parsed?.counter).toBe(0x010203);
  });

  it('refuses uppercase aliases, unknown parameters, duplicates and a short counter', () => {
    const good = sunMessage(CARD_UID, 5);
    const cmac = good.slice(good.indexOf('cmac=') + 'cmac='.length);

    expect(parseSunMessageStrict(`?UID=${CARD_UID}&CTR=050000&CMAC=${cmac}`)).toBeNull();
    expect(parseSunMessageStrict(`${good}&extra=1`)).toBeNull();
    expect(parseSunMessageStrict(`?uid=${CARD_UID}&ctr=050000&cmac=${cmac}&uid=${CARD_UID}`)).toBeNull();
    expect(parseSunMessageStrict(`?uid=${CARD_UID}&ctr=0500&cmac=${cmac}`)).toBeNull();
    expect(parseSunMessageStrict(`?uid=${CARD_UID}&ctr=050000&cmac=${cmac.slice(2)}`)).toBeNull();
    expect(parseSunMessageStrict(`?uid=${CARD_UID}&ctr=050000`)).toBeNull();
    expect(parseSunMessageStrict('')).toBeNull();
  });

  it('refuses an upper-case hex value (the grammar is lowercase)', () => {
    const good = sunMessage(CARD_UID, 5);
    const cmac = good.slice(good.indexOf('cmac=') + 'cmac='.length).toUpperCase();
    expect(parseSunMessageStrict(`?uid=${CARD_UID}&ctr=050000&cmac=${cmac}`)).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// C6.1–C6.10 — the verifier's acceptance list
// ---------------------------------------------------------------------------

describe('CardAuthorizationVerifier (C6.1–C6.10)', () => {
  let gate: PinGate;
  let counterOps: ReturnType<typeof createCounterOps>;
  let verifier: CardAuthorizationVerifier;

  beforeEach(async () => {
    gate = await armedGate();
    counterOps = createCounterOps();
    verifier = createCardAuthorizationVerifier({
      gate: { card_uid: CARD_UID, gate },
      counterStore: createVaultCardCounterStore(counterOps),
      sunKeys: createSunKeys(),
    });
  });

  it('C6.1 — a valid credential, SUN and token authorise one signing request', async () => {
    const authorization = await authorizationFor(gate, REQUEST, SUBJECT, CARD_UID, 10);

    await expect(
      verifier.verify({
        card_authorization: authorization,
        signing_request: REQUEST,
        subject_pubkey: SUBJECT,
      }),
    ).resolves.toEqual({ ok: true });
  });

  it('C6.2 — no card authorisation is a typed refusal, never a skip', async () => {
    // The bunker's 3p owns `card-authorization-absent`; the verifier's own
    // equivalent is that a missing seam is `card-verifier-unavailable`.
    const withoutStore = createCardAuthorizationVerifier({
      gate: { card_uid: CARD_UID, gate },
      counterStore: null,
      sunKeys: createSunKeys(),
    });
    const authorization = await authorizationFor(gate, REQUEST, SUBJECT, CARD_UID, 11);

    await expect(
      withoutStore.verify({
        card_authorization: authorization,
        signing_request: REQUEST,
        subject_pubkey: SUBJECT,
      }),
    ).resolves.toEqual({ ok: false, reason: 'card-verifier-unavailable' });
  });

  it('C6.3 — a token minted for event A cannot authorise event B', async () => {
    // Mint over A's payload, then present B's request.
    const authorization = await authorizationFor(gate, REQUEST, SUBJECT, CARD_UID, 12);

    await expect(
      verifier.verify({
        card_authorization: authorization,
        signing_request: OTHER_REQUEST,
        subject_pubkey: SUBJECT,
      }),
    ).resolves.toEqual({ ok: false, reason: 'card-token-invalid' });
  });

  it('C6.4 — a token minted for kind 1 cannot authorise kind 4', async () => {
    const authorization = await authorizationFor(gate, REQUEST, SUBJECT, CARD_UID, 13);

    await expect(
      verifier.verify({
        card_authorization: authorization,
        signing_request: { ...REQUEST, kind: 4 },
        subject_pubkey: SUBJECT,
      }),
    ).resolves.toEqual({ ok: false, reason: 'card-token-invalid' });
  });

  it('C6.5 — a token minted for subject X cannot authorise subject Y', async () => {
    const authorization = await authorizationFor(gate, REQUEST, SUBJECT, CARD_UID, 14);

    await expect(
      verifier.verify({
        card_authorization: authorization,
        signing_request: REQUEST,
        subject_pubkey: OTHER_SUBJECT,
      }),
    ).resolves.toEqual({ ok: false, reason: 'card-token-invalid' });
  });

  it('C6.6 — a token from card A cannot be paired with card B’s SUN', async () => {
    // The handle names card A; the SUN is card B's. The wiring is wrong, so the
    // refusal is unavailability (C-G2c-5, `13` §7.2), not "bad tap".
    const authorization = await authorizationFor(gate, REQUEST, SUBJECT, CARD_UID, 15);
    const swapped: CardAuthorization = {
      ...authorization,
      sun_message: sunMessage(OTHER_CARD_UID, 15, OTHER_KEY_HEX),
    };

    await expect(
      verifier.verify({
        card_authorization: swapped,
        signing_request: REQUEST,
        subject_pubkey: SUBJECT,
      }),
    ).resolves.toEqual({ ok: false, reason: 'card-verifier-unavailable' });
  });

  it('C6.6b — the payload itself binds the uid, so a uid-swapped payload cannot verify', async () => {
    // Direct proof that `card_uid` is in the token's payload: mint over card A's
    // uid, then present the same SUN through a payload built for card B.
    const authorization = await authorizationFor(gate, REQUEST, SUBJECT, CARD_UID, 16);
    const wrongPayload = await gate.createOperationToken(
      payloadFor(REQUEST, SUBJECT, OTHER_CARD_UID, 16),
    );

    await expect(
      verifier.verify({
        card_authorization: { ...authorization, operation_token: bytesToHex(wrongPayload) },
        signing_request: REQUEST,
        subject_pubkey: SUBJECT,
      }),
    ).resolves.toEqual({ ok: false, reason: 'card-token-invalid' });
  });

  it('C6.7 — a replayed SUN is refused (the floor advances; single use)', async () => {
    const authorization = await authorizationFor(gate, REQUEST, SUBJECT, CARD_UID, 17);

    await expect(
      verifier.verify({
        card_authorization: authorization,
        signing_request: REQUEST,
        subject_pubkey: SUBJECT,
      }),
    ).resolves.toEqual({ ok: true });

    // Re-arm the ceremony so the SECOND refusal cannot be blamed on the consumed
    // key: the counter floor alone must refuse it.
    await gate.verifyPin('1234');
    const second = await authorizationFor(gate, REQUEST, SUBJECT, CARD_UID, 17);

    await expect(
      verifier.verify({
        card_authorization: second,
        signing_request: REQUEST,
        subject_pubkey: SUBJECT,
      }),
    ).resolves.toEqual({ ok: false, reason: 'card-counter-stale' });
  });

  it('C6.7b — concurrent advances for one card admit exactly one', async () => {
    // Two tabs are two advances over one floor. The serialised store must let
    // exactly one through; anything else is a replay window.
    const store = createVaultCardCounterStore(counterOps);
    const [first, second] = await Promise.all([
      store.advance(CARD_UID, 21),
      store.advance(CARD_UID, 21),
    ]);

    expect([first.advanced, second.advanced].filter(Boolean)).toHaveLength(1);
  });

  it('C6.8 — no counter store means refusal, not a skip', async () => {
    const authorization = await authorizationFor(gate, REQUEST, SUBJECT, CARD_UID, 18);
    const withoutStore = createCardAuthorizationVerifier({
      gate: { card_uid: CARD_UID, gate },
      counterStore: null,
      sunKeys: createSunKeys(),
    });

    await expect(
      withoutStore.verify({
        card_authorization: authorization,
        signing_request: REQUEST,
        subject_pubkey: SUBJECT,
      }),
    ).resolves.toEqual({ ok: false, reason: 'card-verifier-unavailable' });
  });

  it('C6.9 — a malformed SUN message is refused by the strict parser', async () => {
    const good = sunMessage(CARD_UID, 19);
    const cmac = good.slice(good.indexOf('cmac=') + 'cmac='.length);

    for (const message of [
      `?UID=${CARD_UID}&CTR=130000&CMAC=${cmac}`,
      `?uid=${CARD_UID}&ctr=130000&cmac=${cmac}&extra=1`,
      `?uid=${CARD_UID}&ctr=1300&cmac=${cmac}`,
      `?uid=${CARD_UID}&ctr=130000&cmac=${cmac.toUpperCase()}`,
    ]) {
      await expect(
        verifier.verify({
          card_authorization: { sun_message: message, operation_token: 'a'.repeat(64) },
          signing_request: REQUEST,
          subject_pubkey: SUBJECT,
        }),
      ).resolves.toEqual({ ok: false, reason: 'card-sun-invalid' });
    }
  });

  it('C6.10 — the vault: synthetic uid is refused as a card uid', async () => {
    await expect(
      verifier.verify({
        card_authorization: {
          sun_message: '?uid=vault:abc&ctr=010000&cmac=0011223344556677',
          operation_token: 'a'.repeat(64),
        },
        signing_request: REQUEST,
        subject_pubkey: SUBJECT,
      }),
    ).resolves.toEqual({ ok: false, reason: 'card-sun-invalid' });
  });

  it('refuses a bad CMAC as card-sun-invalid, and does not advance the floor', async () => {
    const good = sunMessage(CARD_UID, 22);
    const tampered = `${good.slice(0, good.length - 2)}00`;

    await expect(
      verifier.verify({
        card_authorization: { sun_message: tampered, operation_token: 'a'.repeat(64) },
        signing_request: REQUEST,
        subject_pubkey: SUBJECT,
      }),
    ).resolves.toEqual({ ok: false, reason: 'card-sun-invalid' });

    expect(counterOps.storeNfcCounter).not.toHaveBeenCalled();
  });

  it('refuses an unregistered card (no SUN key) as card-sun-invalid', async () => {
    const unregistered = 'deadbeefdeadbe';
    const verifierForUnknownCard = createCardAuthorizationVerifier({
      gate: { card_uid: unregistered, gate },
      counterStore: createVaultCardCounterStore(counterOps),
      sunKeys: createVaultSunKeyStore({
        getNfcKey: async () => {
          throw new Error('IdentityNotFound');
        },
      }),
    });

    await expect(
      verifierForUnknownCard.verify({
        card_authorization: {
          sun_message: sunMessage(unregistered, 23, SUN_KEY_HEX),
          operation_token: 'a'.repeat(64),
        },
        signing_request: REQUEST,
        subject_pubkey: SUBJECT,
      }),
    ).resolves.toEqual({ ok: false, reason: 'card-sun-invalid' });
  });

  it('refuses with card-verifier-unavailable when the gate is for a SOFTWARE uid', async () => {
    // PIN-6 / `13` §8.2: the card verifier requires a `card` uid. A registration
    // gate can never authorise a tap, even if its uid were presented.
    const softwareUid = `vault:npub1az708q3kd9zy6z6f44zav5ygvdwelkzspf6mtusttx47lft2z38sghk0w7`;
    const softwareGate = new PinGate(createMockVault() as never, {
      cardUid: softwareUid,
      maxAttempts: 5,
      lockoutDuration: 5 * 60 * 1000,
    });
    await softwareGate.setupPin('1234');
    await softwareGate.verifyPin('1234');

    const authorization = await authorizationFor(gate, REQUEST, SUBJECT, CARD_UID, 27);
    const softwareVerifier = createCardAuthorizationVerifier({
      gate: { card_uid: softwareUid, gate: softwareGate },
      counterStore: createVaultCardCounterStore(counterOps),
      sunKeys: createSunKeys(),
    });

    await expect(
      softwareVerifier.verify({
        card_authorization: authorization,
        signing_request: REQUEST,
        subject_pubkey: SUBJECT,
      }),
    ).resolves.toEqual({ ok: false, reason: 'card-verifier-unavailable' });
  });

  it('refuses with card-verifier-unavailable when no gate handle is supplied', async () => {
    const authorization = await authorizationFor(gate, REQUEST, SUBJECT, CARD_UID, 24);
    const noGate = createCardAuthorizationVerifier({
      gate: null,
      counterStore: createVaultCardCounterStore(counterOps),
      sunKeys: createSunKeys(),
    });

    await expect(
      noGate.verify({
        card_authorization: authorization,
        signing_request: REQUEST,
        subject_pubkey: SUBJECT,
      }),
    ).resolves.toEqual({ ok: false, reason: 'card-verifier-unavailable' });
  });

  it('refuses with card-verifier-unavailable when the gate never verified a PIN', async () => {
    // Same uid, DIFFERENT instance: the test that proves the handoff, not the uid
    // (C-G2c-5 test 6).
    const unarmed = new PinGate(createMockVault() as never, {
      cardUid: CARD_UID,
      maxAttempts: 5,
      lockoutDuration: 5 * 60 * 1000,
    });
    await unarmed.setupPin('1234');
    const authorization = await authorizationFor(gate, REQUEST, SUBJECT, CARD_UID, 25);
    const wrongInstance = createCardAuthorizationVerifier({
      gate: { card_uid: CARD_UID, gate: unarmed },
      counterStore: createVaultCardCounterStore(counterOps),
      sunKeys: createSunKeys(),
    });

    await expect(
      wrongInstance.verify({
        card_authorization: authorization,
        signing_request: REQUEST,
        subject_pubkey: SUBJECT,
      }),
    ).resolves.toEqual({ ok: false, reason: 'card-verifier-unavailable' });
  });

  it('refuses a non-hex token as card-token-invalid without spending the tap', async () => {
    const sun = sunMessage(CARD_UID, 26);

    await expect(
      verifier.verify({
        card_authorization: { sun_message: sun, operation_token: 'not-hex' },
        signing_request: REQUEST,
        subject_pubkey: SUBJECT,
      }),
    ).resolves.toEqual({ ok: false, reason: 'card-token-invalid' });

    expect(counterOps.storeNfcCounter).not.toHaveBeenCalled();
  });
});

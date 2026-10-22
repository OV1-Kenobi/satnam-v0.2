/**
 * @file nip46-bunker-authority.test.ts
 * @description The delegated (Tier 2) authorization path of
 * `src/lib/nip46/bunker.ts`: `authorizeDelegatedRequest`, its nineteen typed
 * reasons, the card arm, and the closed list that keeps the card off Tier 1.
 *
 * Acceptance evidence for `09-design-final-engineering-lead.md` §7.5–§7.12 as
 * amended by `13-design-patch-engineering-lead.md` §4 and §6–§7, governed by
 * `11-founder-decision-tap-tiers-and-scope-clarification.md`:
 *
 *   - each of the nineteen typed reasons is produced by its OWN trigger, and the
 *     set of produced codes has nineteen distinct members (no two collide);
 *   - the card arm fires for a Tier 2 signing act and NEVER for Tier 1 routine
 *     event signing — the closed list is proved structurally, not asserted;
 *   - a tap and a PIN are required per Tier 2 act, and the same act is refused
 *     without a token, with a stale SUN, with a non-advancing counter, and with a
 *     token bound to a different event;
 *   - an unparseable `not_after` and an absent `not_after` are both refused.
 *
 * The five-argument path's own regression evidence is
 * `tests/lib/nip46-bunker.test.ts`, which this suite does NOT modify: it must pass
 * unmodified.
 *
 * KNOWN LIMITATION, RECORDED NOT FIXED. `authorizeDelegatedRequest` has **no
 * production call site** in this change-group (`09` §12.1's second qualifier,
 * `13` §7.12.3). Its acceptance criteria are proven by unit tests of a function
 * the signing path does not yet call. No caller is invented here; the last
 * describe block proves the absence rather than papering over it.
 */

import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

import { describe, it, expect, vi } from 'vitest';

// Only the KDF is mocked (speed); HMAC and SHA-256 stay real so the card token
// and the event id are the bytes the system produces.
vi.mock('@noble/hashes/argon2', () => ({
  argon2id: vi.fn((password: Uint8Array) => {
    const firstByte = password.length > 0 ? password[0] : 0;
    return new Uint8Array(32).fill((firstByte ?? 0) % 256);
  }),
}));

import { schnorr } from '@noble/curves/secp256k1.js';
import { bytesToHex, hexToBytes } from '@noble/hashes/utils';
import { generateSecretKey, getPublicKey } from 'nostr-tools';

import {
  authorizeDelegatedRequest,
  authorizeRequest,
} from '../../src/lib/nip46/bunker.js';
import { Nip46PresenceError } from '../../src/lib/nip46/presence.js';
import {
  AUTHORITY_WINDOW_MS,
  commitmentDigest,
} from '../../src/lib/authority/credential.js';
import { sunCmac } from '../../src/lib/nfc/cmac.js';
import {
  CARD_AUTHZ_OPERATION,
  CARD_AUTHZ_TOKEN_VERSION,
  buildCardAuthorizationPayload,
  createCardAuthorizationVerifier,
  nip01EventHash,
} from '../../src/lib/nfc/card-authorization.js';
import type {
  CardAuthorizationVerifier,
  SigningRequest,
} from '../../src/lib/nfc/card-authorization.js';
import { createVaultCardCounterStore } from '../../src/lib/nfc/card-counter.js';
import { PinGate } from '../../src/lib/nfc/pin-gate.js';
import type { AuthorityCredential, Nip46PairingState } from '../../src/lib/vault/types.js';

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const CLIENT = 'a'.repeat(64);
const OTHER_SUBJECT = 'c'.repeat(64);
const GROUP_ID = '11111111-2222-3333-4444-555555555555';
const BINDING_REF = 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';
const DELEG_REF = 'cccccccc-dddd-eeee-ffff-000000000000';
const SPEC_HASH = '9f'.repeat(32);
const BIRTH_ROW_HASH = 'aa'.repeat(32);

const CARD_UID = 'aabbccddee1122';
const SUN_KEY_HEX = '000102030405060708090a0b0c0d0e0f';

/** Dates are built relative to now so the suite does not rot. */
const NOW = Date.now();
const ISSUED_AT = new Date(NOW - 60_000).toISOString();
const NOT_AFTER = new Date(Date.parse(ISSUED_AT) + AUTHORITY_WINDOW_MS).toISOString();
const BINDING_EXPIRES = new Date(NOW + 365 * 24 * 3600 * 1000).toISOString();
const DELEG_EXPIRES = new Date(NOW + 2 * 365 * 24 * 3600 * 1000).toISOString();

const SIGNING_REQUEST: SigningRequest = {
  kind: 1,
  created_at: 1_760_000_000,
  tags: [],
  content: 'routine',
};

/** The credential's members before any issuer arm is affixed. */
function baseMembers(overrides: Partial<AuthorityCredential> = {}): AuthorityCredential {
  return {
    birth_row_hash: BIRTH_ROW_HASH,
    binding_birth_depth: 1,
    binding_expires_at: BINDING_EXPIRES,
    binding_ref: BINDING_REF,
    binding_status: 'active',
    cred_version: 1,
    deleg_allowed_kinds: [1, 4, 42],
    deleg_expires_at: DELEG_EXPIRES,
    deleg_ref: DELEG_REF,
    deleg_status: 'active',
    group_id: GROUP_ID,
    issued_at: ISSUED_AT,
    issuer_pubkey: null,
    issuer_signature: null,
    nip26_conditions: null,
    nip26_delegator_pubkey: null,
    nip26_signature: null,
    not_after: NOT_AFTER,
    role: 'offspring',
    seam_anchor: null,
    seam_card_ref: null,
    seam_ceremony: null,
    seam_circle: null,
    seam_share_commitment: null,
    spec_hash: SPEC_HASH,
    subject_pubkey: 'b'.repeat(64),
    value_mandate_ref: null,
    ...overrides,
  };
}

/**
 * A credential with a valid issuer arm, so `verifyCredential` proves
 * `issuer-bound`. The arm is not a commitment member, so the signature is made
 * over the digest of the unsigned draft and attached afterwards — the rebuild
 * rule in practice.
 */
function issuerBoundCredential(overrides: Partial<AuthorityCredential> = {}): AuthorityCredential {
  const secretKey = generateSecretKey();
  const pubkey = getPublicKey(secretKey);
  const draft = baseMembers(overrides);
  const unsigned: AuthorityCredential = {
    ...draft,
    issuer_pubkey: null,
    issuer_signature: null,
  };
  const signature = bytesToHex(schnorr.sign(hexToBytes(commitmentDigest(unsigned)), secretKey));
  return { ...draft, issuer_pubkey: pubkey, issuer_signature: signature };
}

/** A credential with no arms at all: the `self` rung, refused at 3l. */
function selfCredential(): AuthorityCredential {
  return baseMembers();
}

function pairing(overrides: Partial<Nip46PairingState> = {}): Nip46PairingState {
  return {
    ephemeralPubkey: 'e'.repeat(64),
    ephemeralSecretKey: new Uint8Array(32),
    remotePubkey: CLIENT,
    establishedAt: '2026-09-04T00:00:00.000Z',
    relays: ['wss://relay.example.com'],
    declaredMethods: ['sign_event:1'],
    signEventKinds: [1],
    ...overrides,
  };
}

/** A card arm that always succeeds, for the triggers that must never reach it. */
const okCardVerifier: CardAuthorizationVerifier = {
  async verify() {
    return { ok: true };
  },
};

/** A well-shaped token, so 3q passes and the trigger under test is isolated. */
const WELL_SHAPED_TOKEN = 'a'.repeat(64);

interface DelegatedInputs {
  readonly pairing?: Nip46PairingState;
  readonly authorPubkey?: string;
  readonly presenceList?: string[];
  readonly requestedMethod?: string;
  readonly signingRequest?: SigningRequest;
  readonly credential?: AuthorityCredential | null;
  readonly signingSubject?: string;
  readonly cardAuthorization?: { sun_message: string; operation_token: string } | null;
  readonly cardVerifier?: CardAuthorizationVerifier;
}

/** Run the delegated path with one input changed, everything else valid. */
async function runDelegated(overrides: DelegatedInputs = {}): Promise<unknown> {
  return authorizeDelegatedRequest(
    overrides.pairing ?? pairing(),
    overrides.authorPubkey ?? CLIENT,
    overrides.presenceList ?? [CLIENT],
    overrides.requestedMethod ?? 'sign_event:1',
    overrides.signingRequest ?? SIGNING_REQUEST,
    {
      signing_subject_pubkey: overrides.signingSubject ?? 'b'.repeat(64),
      credential: overrides.credential === undefined ? issuerBoundCredential() : overrides.credential,
      card_authorization:
        overrides.cardAuthorization === undefined
          ? { sun_message: '?uid=aabbccddee1122&ctr=010000&cmac=0011223344556677', operation_token: WELL_SHAPED_TOKEN }
          : overrides.cardAuthorization,
    },
    overrides.cardVerifier ?? okCardVerifier,
  );
}

// ---------------------------------------------------------------------------
// Card fixtures — a live ceremony and the real verifier
// ---------------------------------------------------------------------------

function counterHex(counter: number): string {
  const bytes = [counter & 0xff, (counter >> 8) & 0xff, (counter >> 16) & 0xff];
  return bytes.map((value) => value.toString(16).padStart(2, '0')).join('');
}

function sunMessage(uid: string, counter: number, keyHex = SUN_KEY_HEX): string {
  return `?uid=${uid}&ctr=${counterHex(counter)}&cmac=${bytesToHex(sunCmac(keyHex, uid, counter))}`;
}

function createMockVault() {
  const storage = new Map<string, Uint8Array>();
  return {
    isUnlocked: () => true,
    storeNfcKey: async (uid: string, slot: 'k1' | 'k2', key: Uint8Array) => {
      storage.set(`${uid}:${slot}`, key);
    },
    getNfcKey: async (uid: string, slot: 'k1' | 'k2') => {
      const key = storage.get(`${uid}:${slot}`);
      if (!key) throw new Error('Not found');
      return key;
    },
  };
}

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

/**
 * A gate with a live ceremony key, plus the real card verifier over a fresh
 * counter store. Every card scenario gets its own, because a successful token
 * verification consumes the key (PIN-4).
 */
async function cardFixture(): Promise<{
  gate: PinGate;
  verifier: CardAuthorizationVerifier;
  counterOps: ReturnType<typeof createCounterOps>;
}> {
  const gate = new PinGate(createMockVault() as never, {
    cardUid: CARD_UID,
    maxAttempts: 5,
    lockoutDuration: 5 * 60 * 1000,
  });
  await gate.setupPin('1234');
  await gate.verifyPin('1234');

  const counterOps = createCounterOps();
  const verifier = createCardAuthorizationVerifier({
    gate: { card_uid: CARD_UID, gate },
    counterStore: createVaultCardCounterStore(counterOps),
    sunKeys: {
      async getSunKey(uid: string) {
        return uid === CARD_UID ? hexToBytes(SUN_KEY_HEX) : null;
      },
    },
  });

  return { gate, verifier, counterOps };
}

/** Mint the card authorisation the UI would hand to the gate. */
async function authorizationFor(
  gate: PinGate,
  request: SigningRequest,
  subject: string,
  counter: number,
): Promise<{ sun_message: string; operation_token: string }> {
  const payload = buildCardAuthorizationPayload({
    card_uid: CARD_UID,
    event_hash: nip01EventHash(request, subject),
    kind: request.kind,
    operation: CARD_AUTHZ_OPERATION,
    subject_pubkey: subject,
    sun_counter: counter,
    token_version: CARD_AUTHZ_TOKEN_VERSION,
  });
  const token = await gate.createOperationToken(payload);
  return { sun_message: sunMessage(CARD_UID, counter), operation_token: bytesToHex(token) };
}

// ---------------------------------------------------------------------------
// The nineteen typed reasons — one trigger each
// ---------------------------------------------------------------------------

interface Scenario {
  readonly label: string;
  readonly expected: string;
  readonly run: () => Promise<unknown>;
}

const SCENARIOS: readonly Scenario[] = [
  {
    label: '3a no credential held',
    expected: 'authority-credential-absent',
    run: () => runDelegated({ credential: null }),
  },
  {
    label: '3b credential outside its closed set',
    expected: 'authority-credential-malformed',
    run: () =>
      runDelegated({
        credential: { ...baseMembers(), assurance: 'delegated' } as unknown as AuthorityCredential,
      }),
  },
  {
    label: '3c credential for another subject',
    expected: 'authority-credential-subject-mismatch',
    run: () => runDelegated({ signingSubject: OTHER_SUBJECT }),
  },
  {
    label: '3d window has passed',
    expected: 'authority-credential-expired',
    run: () => {
      const issuedAt = new Date(NOW - 25 * 3600 * 1000).toISOString();
      const notAfter = new Date(Date.parse(issuedAt) + AUTHORITY_WINDOW_MS).toISOString();
      return runDelegated({
        credential: issuerBoundCredential({ issued_at: issuedAt, not_after: notAfter }),
      });
    },
  },
  {
    label: '3l no issuer arm (the self rung)',
    expected: 'authority-credential-below-required',
    run: () => runDelegated({ credential: selfCredential() }),
  },
  {
    label: '3e binding suspended',
    expected: 'binding-not-active',
    run: () => runDelegated({ credential: issuerBoundCredential({ binding_status: 'suspended' }) }),
  },
  {
    label: '3f binding death date has passed',
    expected: 'expired-binding',
    run: () => {
      const issuedAt = new Date(NOW - 2 * 3600 * 1000).toISOString();
      const bindingExpiry = new Date(NOW - 3600 * 1000).toISOString();
      return runDelegated({
        credential: issuerBoundCredential({
          issued_at: issuedAt,
          binding_expires_at: bindingExpiry,
          // The clamp: not_after is never later than a death date (§5.3).
          not_after: bindingExpiry,
        }),
      });
    },
  },
  {
    label: '3g binding-half credential (no delegation)',
    expected: 'delegation-absent',
    run: () => {
      const issuedAt = new Date(NOW - 60_000).toISOString();
      const notAfter = new Date(Date.parse(issuedAt) + AUTHORITY_WINDOW_MS).toISOString();
      return runDelegated({
        credential: issuerBoundCredential({
          deleg_allowed_kinds: null,
          deleg_expires_at: null,
          deleg_ref: null,
          deleg_status: null,
          issued_at: issuedAt,
          not_after: notAfter,
        }),
      });
    },
  },
  {
    label: '3h delegation revoked',
    expected: 'delegation-not-active',
    run: () => runDelegated({ credential: issuerBoundCredential({ deleg_status: 'revoked' }) }),
  },
  {
    label: '3i delegation death date has passed',
    expected: 'expired-delegation',
    run: () => {
      const issuedAt = new Date(NOW - 2 * 3600 * 1000).toISOString();
      const delegExpiry = new Date(NOW - 3600 * 1000).toISOString();
      return runDelegated({
        credential: issuerBoundCredential({
          issued_at: issuedAt,
          deleg_expires_at: delegExpiry,
          not_after: delegExpiry,
        }),
      });
    },
  },
  {
    label: '3j a non-signing method',
    expected: 'method-not-signable',
    run: () => runDelegated({ requestedMethod: 'get_public_key' }),
  },
  {
    label: '3k kind not delegated',
    expected: 'kind-not-delegated',
    run: () => runDelegated({ signingRequest: { ...SIGNING_REQUEST, kind: 7 } }),
  },
  {
    label: '3m pairing declares no scope',
    expected: 'pairing-scope-undeclared',
    run: () =>
      runDelegated({
        pairing: pairing({ declaredMethods: undefined, signEventKinds: undefined }),
      }),
  },
  {
    label: '3p no card authorisation presented',
    expected: 'card-authorization-absent',
    run: () => runDelegated({ cardAuthorization: null }),
  },
  {
    label: '3q the operation token is not 64 hex',
    expected: 'card-authorization-mismatch',
    run: () =>
      runDelegated({
        cardAuthorization: {
          sun_message: '?uid=aabbccddee1122&ctr=010000&cmac=0011223344556677',
          operation_token: 'not-a-token',
        },
      }),
  },
  {
    label: '3r the CMAC does not verify',
    expected: 'card-sun-invalid',
    run: async () => {
      const { verifier } = await cardFixture();
      const badSun = `${sunMessage(CARD_UID, 2).slice(0, -2)}00`;
      return runDelegated({
        cardVerifier: verifier,
        cardAuthorization: { sun_message: badSun, operation_token: WELL_SHAPED_TOKEN },
      });
    },
  },
  {
    label: '3r the counter does not advance',
    expected: 'card-counter-stale',
    run: async () => {
      const { gate, verifier } = await cardFixture();
      const authorization = await authorizationFor(gate, SIGNING_REQUEST, 'b'.repeat(64), 3);
      // Spend the tap once …
      await runDelegated({ cardVerifier: verifier, cardAuthorization: authorization });
      // … then present it again with a freshly armed ceremony, so the refusal
      // cannot be blamed on the consumed key.
      await gate.verifyPin('1234');
      const replay = await authorizationFor(gate, SIGNING_REQUEST, 'b'.repeat(64), 3);
      return runDelegated({ cardVerifier: verifier, cardAuthorization: replay });
    },
  },
  {
    label: '3r the token is bound to a different event',
    expected: 'card-token-invalid',
    run: async () => {
      const { gate, verifier } = await cardFixture();
      const authorization = await authorizationFor(gate, SIGNING_REQUEST, 'b'.repeat(64), 4);
      return runDelegated({
        cardVerifier: verifier,
        cardAuthorization: authorization,
        signingRequest: { ...SIGNING_REQUEST, content: 'a different routine' },
      });
    },
  },
  {
    label: '3r no gate handle / no verified ceremony',
    expected: 'card-verifier-unavailable',
    run: async () => {
      // A gate over the same uid that never verified a PIN has no ceremony key.
      const unarmed = new PinGate(createMockVault() as never, {
        cardUid: CARD_UID,
        maxAttempts: 5,
        lockoutDuration: 5 * 60 * 1000,
      });
      await unarmed.setupPin('1234');
      const verifier = createCardAuthorizationVerifier({
        gate: { card_uid: CARD_UID, gate: unarmed },
        counterStore: createVaultCardCounterStore(createCounterOps()),
        sunKeys: { async getSunKey() { return hexToBytes(SUN_KEY_HEX); } },
      });
      return runDelegated({
        cardVerifier: verifier,
        cardAuthorization: {
          sun_message: sunMessage(CARD_UID, 5),
          operation_token: WELL_SHAPED_TOKEN,
        },
      });
    },
  },
];

/** The nineteen codes, exactly as `09` §7.7 publishes them. */
const NINETEEN = [
  'authority-credential-absent',
  'authority-credential-malformed',
  'authority-credential-subject-mismatch',
  'authority-credential-expired',
  'authority-credential-below-required',
  'binding-not-active',
  'expired-binding',
  'delegation-absent',
  'delegation-not-active',
  'expired-delegation',
  'method-not-signable',
  'kind-not-delegated',
  'pairing-scope-undeclared',
  'card-authorization-absent',
  'card-authorization-mismatch',
  'card-sun-invalid',
  'card-counter-stale',
  'card-token-invalid',
  'card-verifier-unavailable',
] as const;

describe('the nineteen typed reasons (§7.7)', () => {
  it.each(SCENARIOS)('$label → $expected', async (scenario) => {
    await expect(scenario.run()).rejects.toMatchObject({
      name: 'Nip46PresenceError',
      code: scenario.expected,
    });
  });

  it('produces nineteen DISTINCT codes — no two triggers collide', async () => {
    expect(SCENARIOS).toHaveLength(19);

    const produced: string[] = [];
    for (const scenario of SCENARIOS) {
      let code: string | undefined;
      try {
        await scenario.run();
      } catch (error) {
        code = error instanceof Nip46PresenceError ? error.code : `unexpected:${String(error)}`;
      }
      expect(code, `${scenario.label} must refuse with a typed reason`).toBeDefined();
      produced.push(code as string);
    }

    expect(new Set(produced).size).toBe(19);
    expect([...produced].sort()).toEqual([...NINETEEN].sort());
  });

  it('keeps the class as Nip46PresenceError and adds no code outside the union', async () => {
    let thrown: unknown;
    try {
      await runDelegated({ credential: null });
    } catch (error) {
      thrown = error;
    }
    expect(thrown).toBeInstanceOf(Nip46PresenceError);
    expect((NINETEEN as readonly string[]).includes((thrown as Nip46PresenceError).code)).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// The happy path, the branded result and the five-argument refusal
// ---------------------------------------------------------------------------

describe('the delegated decision and its branded result (C-G2c-5)', () => {
  it('authorises one request and returns the request and the subject', async () => {
    const subject = 'b'.repeat(64);
    const { gate, verifier } = await cardFixture();
    const authorization = await authorizationFor(gate, SIGNING_REQUEST, subject, 30);

    const result = await runDelegated({ cardVerifier: verifier, cardAuthorization: authorization });

    expect(result).toMatchObject({ authorized: true, subject_pubkey: subject });
    expect((result as { signing_request: SigningRequest }).signing_request).toEqual(SIGNING_REQUEST);
    // The event id the signing step derives from the RESULT is the id the gate
    // hashed, which is what closes "verify A, sign B".
    expect(nip01EventHash((result as { signing_request: SigningRequest }).signing_request, subject))
      .toBe(nip01EventHash(SIGNING_REQUEST, subject));
  });

  it('does not compile with five arguments — and refuses at runtime if called anyway', async () => {
    // Compile-time assertion. NOTE: `tsconfig.json` includes `src`, `types` and
    // `netlify` only, so this directive is NOT exercised by `npm run lint`; the
    // runtime refusal below is the executed evidence.
    // @ts-expect-error authorizeDelegatedRequest takes seven arguments (C1)
    const fiveArgumentCall = authorizeDelegatedRequest(
      pairing(),
      CLIENT,
      [CLIENT],
      'sign_event:1',
      SIGNING_REQUEST,
    );

    // With no authority bundle the path cannot authorise: it throws rather than
    // returning a permissive result.
    await expect(fiveArgumentCall).rejects.toThrow(TypeError);
  });

  it('carries the typed reason when the card verifier refuses', async () => {
    const refusing: CardAuthorizationVerifier = {
      async verify() {
        return { ok: false, reason: 'card-token-invalid' };
      },
    };

    await expect(runDelegated({ cardVerifier: refusing })).rejects.toMatchObject({
      code: 'card-token-invalid',
    });
  });
});

// ---------------------------------------------------------------------------
// SEC-008 on the credential's dates — unparseable and absent are both refusals
// ---------------------------------------------------------------------------

describe('SEC-008 on the credential window — deliberately inverted from the pairing', () => {
  it('refuses a not_after that cannot be parsed (the strict parser is the enforcement point)', async () => {
    // `not_after` is a required member with an ISO grammar, so an unparseable
    // string is caught by 3b before 3d's SEC-008 branch. The refusal is what
    // matters; 3d keeps the expired mapping as defence in depth.
    await expect(
      runDelegated({ credential: issuerBoundCredential({ not_after: 'not-a-date' }) }),
    ).rejects.toMatchObject({ code: 'authority-credential-malformed' });
  });

  it('refuses an EMPTY not_after', async () => {
    await expect(
      runDelegated({ credential: issuerBoundCredential({ not_after: '' }) }),
    ).rejects.toMatchObject({ code: 'authority-credential-malformed' });
  });

  it('refuses an ABSENT not_after — absence is never "never expires" here', async () => {
    // The inverse of the pairing's rule (`bunker.test.ts:239-244`, absent means
    // never): a credential with no heartbeat is a refusal.
    const withoutNotAfter = issuerBoundCredential();
    delete (withoutNotAfter as unknown as Record<string, unknown>)['not_after'];

    await expect(runDelegated({ credential: withoutNotAfter })).rejects.toMatchObject({
      code: 'authority-credential-malformed',
    });
  });

  it('still allows an absent pairing expiresAt on the SHARED checks (pinned behaviour)', async () => {
    await expect(
      authorizeRequest(pairing({ expiresAt: undefined }), CLIENT, [CLIENT], 'sign_event:1', [1]),
    ).resolves.toEqual({ authorized: true });
  });
});

// ---------------------------------------------------------------------------
// The Tier 2 closed list — the security gate's specific gap
// ---------------------------------------------------------------------------

describe('the Tier 2 closed list (C-G2c-2): the card arm gates no Tier 1 act', () => {
  it('keeps the two predicates at five and seven arguments', () => {
    // The card arm cannot be reached from the five-argument path: there is no
    // sixth argument to carry it, and no verifier to call.
    expect(authorizeRequest.length).toBe(5);
    expect(authorizeDelegatedRequest.length).toBe(7);
  });

  it('lets routine Tier 1 event signing authorise with NO card arm anywhere', async () => {
    // A kind:1 note inside the pairing's declared scope. This is the act the
    // previous design wrongly gated; here it has no card, no PIN and no token.
    await expect(
      authorizeRequest(pairing(), CLIENT, [CLIENT], 'sign_event:1', [1]),
    ).resolves.toEqual({ authorized: true });

    // And the same request through the Tier 2 predicate is refused without the
    // card arm — which is the asymmetry the closed list requires.
    await expect(runDelegated({ cardAuthorization: null })).rejects.toMatchObject({
      code: 'card-authorization-absent',
    });
  });

  it('tightens the permissive kind test to EVERY requested kind (K7 item 4)', async () => {
    // SEC-G2-BM-44: the one permitted behaviour change on the five-argument path.
    await expect(
      authorizeRequest(pairing(), CLIENT, [CLIENT], 'sign_event:1', [1, 4]),
    ).rejects.toMatchObject({ code: 'invalid-client-pubkey' });

    await expect(
      authorizeRequest(pairing(), CLIENT, [CLIENT], 'sign_event:1', [1]),
    ).resolves.toEqual({ authorized: true });

    // The pinned empty-array expectation is unaffected: an empty array is
    // vacuously every kind.
    await expect(
      authorizeRequest(pairing(), CLIENT, [CLIENT], 'sign_event:1', []),
    ).resolves.toEqual({ authorized: true });
  });

  it('has authorizeRequest call nothing on the delegated path', () => {
    const source = readFileSync('src/lib/nip46/bunker.ts', 'utf8');
    const start = source.indexOf('export async function authorizeRequest');
    const end = source.indexOf('export async function authorizeDelegatedRequest');
    expect(start).toBeGreaterThan(-1);
    expect(end).toBeGreaterThan(start);

    // Everything between the two declarations is authorizeRequest plus its
    // helpers. It must contain no call to the delegated predicate.
    const region = source.slice(start, end);
    expect(region).not.toContain('authorizeDelegatedRequest(');
  });

  it('keeps the card off every Tier 2 SERVER act: register-identity imports no NFC module', () => {
    // `09` §4.5 test 5: `bot_bind`, `bot_delegate`, `bot_authorize` and
    // `bot_approval_policy` are server-side writes gated by NIP-98, role, rate
    // limit and database constraints. The card is not on their path, and no Tier 2
    // branch receives a SUN message or an operation token.
    const source = readFileSync('netlify/functions/register-identity.ts', 'utf8');
    expect(source).not.toMatch(/from\s+['"][^'"]*lib\/nfc/);
    expect(source).not.toMatch(/sun_message|operation_token|card_authorization|card-authz/);
  });

  it('has no production caller of authorizeDelegatedRequest (§7.12.3)', () => {
    // The known limitation, proved rather than asserted: the only non-test file
    // that mentions the predicate is the module that defines it.
    const files: string[] = [];
    for (const root of ['src', 'netlify']) {
      for (const entry of readdirSync(root, { recursive: true }) as unknown as string[]) {
        if (entry.endsWith('.ts') || entry.endsWith('.tsx')) {
          files.push(join(root, entry).replace(/\\/g, '/'));
        }
      }
    }

    const mentioning = files.filter((file) =>
      readFileSync(file, 'utf8').includes('authorizeDelegatedRequest'),
    );

    expect(mentioning).toEqual(['src/lib/nip46/bunker.ts']);
  });
});

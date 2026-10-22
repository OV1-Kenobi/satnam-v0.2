/**
 * @file credential.test.ts
 * @description Unit tests for `src/lib/authority/credential.ts`.
 *
 * Design references: `09-design-final-engineering-lead.md` §3.4 (the derived
 * ladder), §5.3 (the `not_after` clamp), §8.5 (the twenty-seven-member closed
 * set) and §8.6; `13-design-patch-engineering-lead.md` §3 (C-G2c-1), §6
 * (C-G2c-4) and §9 (K2, K4). The governing rule under test throughout: assurance
 * is DERIVED by the verifier and never declared by the document.
 *
 * Groups:
 *   1. the closed set: twenty-seven credential members, twelve commitment members
 *   2. the round trip and digest stability
 *   3. the derived assurance ladder, in order
 *   4. the window and the derived `not_after`
 *   5. closed-set enforcement: unknown, missing, out-of-grammar
 *   6. the versioned refusals (v1 seams, unknown version) and strict conditions
 *   7. attenuation
 */

import { describe, it, expect } from 'vitest';
import { schnorr } from '@noble/curves/secp256k1.js';
import { sha256 } from '@noble/hashes/sha256';
import { bytesToHex, hexToBytes, utf8ToBytes } from '@noble/hashes/utils';
import { generateSecretKey, getPublicKey } from 'nostr-tools';

import {
  AUTHORITY_MAX_FUTURE_ISSUED_AT_MS,
  AUTHORITY_WINDOW_MS,
  AUTHORISATION_RUNGS,
  AuthorityCredentialError,
  buildCommitment,
  buildCredential,
  buildCredentialRecord,
  commitmentDigest,
  credentialDigest,
  parseCredential,
  parseStrictConditions,
  verifyAttenuation,
  verifyCredential,
} from '../../../src/lib/authority/credential.js';
import {
  AUTHORITY_COMMITMENT_KEYS,
  AUTHORITY_CREDENTIAL_KEYS,
  canonicalJson,
  domainTag,
} from '../../../src/lib/canonical/json.js';
import type { AuthorityCredential } from '../../../src/lib/vault/types.js';

import {
  FIXTURE_DELEG_EXPIRES,
  FIXTURE_FETCHED_AT,
  FIXTURE_NOT_AFTER,
  FIXTURE_NOW,
  baseCredential,
} from './credential-fixtures.js';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function concat(...parts: readonly Uint8Array[]): Uint8Array {
  const total = parts.reduce((sum, part) => sum + part.length, 0);
  const joined = new Uint8Array(total);
  let offset = 0;
  for (const part of parts) {
    joined.set(part, offset);
    offset += part.length;
  }
  return joined;
}

function signCommitment(credential: AuthorityCredential, secretKey: Uint8Array): string {
  const digest = commitmentDigest(credential);
  return bytesToHex(schnorr.sign(hexToBytes(digest), secretKey));
}

/** A credential whose issuer arm is present and valid, so it is `issuer-bound`. */
function issuerBound(overrides: Partial<AuthorityCredential> = {}): {
  credential: AuthorityCredential;
  secretKey: Uint8Array;
  pubkey: string;
} {
  const secretKey = generateSecretKey();
  const pubkey = getPublicKey(secretKey);
  const base = baseCredential(overrides);
  // The issuer arm is not a commitment member, so the digest is computable
  // before the signature exists. That is the rebuild rule in practice.
  const signature = signCommitment(base, secretKey);
  return {
    credential: { ...base, issuer_pubkey: pubkey, issuer_signature: signature },
    secretKey,
    pubkey,
  };
}

/** A fully armed credential: issuer arm plus a valid NIP-26 token arm. */
function delegated(overrides: Partial<AuthorityCredential> = {}): {
  credential: AuthorityCredential;
  secretKey: Uint8Array;
  pubkey: string;
} {
  const { credential, secretKey, pubkey } = issuerBound(overrides);
  const notAfterSeconds = Math.floor(Date.parse(FIXTURE_DELEG_EXPIRES) / 1000);
  const conditions = `kind=1&kind=4&kind=42&created_at<${notAfterSeconds}`;
  const token = `nostr:delegation:${credential.subject_pubkey}:${conditions}`;
  const tokenSignature = bytesToHex(schnorr.sign(sha256(utf8ToBytes(token)), secretKey));
  return {
    credential: {
      ...credential,
      nip26_conditions: conditions,
      nip26_delegator_pubkey: pubkey,
      nip26_signature: tokenSignature,
    },
    secretKey,
    pubkey,
  };
}

function expectMalformed(fn: () => unknown, pattern: RegExp): void {
  let thrown: unknown;
  try {
    fn();
  } catch (error) {
    thrown = error;
  }
  expect(thrown).toBeInstanceOf(AuthorityCredentialError);
  expect((thrown as AuthorityCredentialError).detail).toMatch(pattern);
}

// ---------------------------------------------------------------------------
// 1. The closed sets
// ---------------------------------------------------------------------------

describe('the closed member sets (§8.5, §3.2)', () => {
  it('publishes exactly twenty-seven credential members, alphabetically', () => {
    expect([...AUTHORITY_CREDENTIAL_KEYS]).toEqual([
      'binding_birth_depth',
      'binding_expires_at',
      'binding_ref',
      'binding_status',
      'birth_row_hash',
      'cred_version',
      'deleg_allowed_kinds',
      'deleg_expires_at',
      'deleg_ref',
      'deleg_status',
      'group_id',
      'issued_at',
      'issuer_pubkey',
      'issuer_signature',
      'nip26_conditions',
      'nip26_delegator_pubkey',
      'nip26_signature',
      'not_after',
      'role',
      'seam_anchor',
      'seam_card_ref',
      'seam_ceremony',
      'seam_circle',
      'seam_share_commitment',
      'spec_hash',
      'subject_pubkey',
      'value_mandate_ref',
    ]);
    expect(AUTHORITY_CREDENTIAL_KEYS).toHaveLength(27);
  });

  it('publishes exactly twelve commitment members, alphabetically', () => {
    expect([...AUTHORITY_COMMITMENT_KEYS]).toEqual([
      'binding_expires_at',
      'binding_ref',
      'binding_status',
      'commit_version',
      'deleg_allowed_kinds',
      'deleg_expires_at',
      'deleg_ref',
      'deleg_status',
      'group_id',
      'issued_at',
      'role',
      'subject_pubkey',
    ]);
    expect(AUTHORITY_COMMITMENT_KEYS).toHaveLength(12);
  });

  it('emits the credential with exactly the published keys, no extras', () => {
    const built = buildCredential(baseCredential());
    expect(Object.keys(built.credential).sort()).toEqual([...AUTHORITY_CREDENTIAL_KEYS]);
    const canonical = canonicalJson('authority-credential', built.credential);
    const emitted = [...canonical.matchAll(/"([a-z0-9_]+)":/g)].map((match) => match[1]);
    expect(emitted).toEqual([...AUTHORITY_CREDENTIAL_KEYS]);
  });

  it('rebuilds a commitment of exactly the twelve published keys', () => {
    const built = buildCredential(baseCredential());
    const commitment = buildCommitment(built.credential);
    expect(Object.keys(commitment).sort()).toEqual([...AUTHORITY_COMMITMENT_KEYS]);
    // Eleven members are credential members; commit_version is derived.
    expect(commitment.commit_version).toBe(built.credential.cred_version);
  });
});

// ---------------------------------------------------------------------------
// 2. The round trip and digest stability
// ---------------------------------------------------------------------------

describe('round trip: build -> canonicalise -> digest -> parse -> verify', () => {
  it('is stable across repeated builds and across the record wrapper', () => {
    const built = buildCredential(baseCredential());

    // Stable across a rebuild from the built (frozen) credential.
    const rebuilt = buildCredential(built.credential);
    expect(rebuilt.cred_digest).toBe(built.cred_digest);
    expect(credentialDigest(built.credential)).toBe(built.cred_digest);
    expect(built.cred_digest).toMatch(/^[0-9a-f]{64}$/);

    // The digest is the published composition, recomputed independently here.
    const canonical = canonicalJson('authority-credential', built.credential);
    const independent = bytesToHex(
      sha256(concat(domainTag('authority-credential', 1), utf8ToBytes(canonical))),
    );
    expect(built.cred_digest).toBe(independent);

    // Bare credential: no record-level fields.
    const parsedBare = parseCredential(built.credential);
    expect(parsedBare.cred_digest).toBeNull();
    expect(parsedBare.fetched_at).toBeNull();

    // Record wrapper: the digest and fetch time travel with it.
    const record = buildCredentialRecord(built.credential, FIXTURE_FETCHED_AT);
    const parsedRecord = parseCredential(record);
    expect(parsedRecord.cred_digest).toBe(built.cred_digest);
    expect(parsedRecord.fetched_at).toBe(FIXTURE_FETCHED_AT);

    const verdict = verifyCredential(parsedRecord, { requiredAuthorisation: 'self', now: FIXTURE_NOW });
    expect(verdict.ok).toBe(true);
    if (verdict.ok) {
      expect(verdict.authorisation).toBe('self');
      expect(verdict.credential.subject_pubkey).toBe(baseCredential().subject_pubkey);
      expect(verdict.credential.deleg_allowed_kinds).toEqual([1, 4, 42]);
    }
  });

  it('refuses a record whose cred_digest does not match its credential', () => {
    const built = buildCredential(baseCredential());
    const record = buildCredentialRecord(built.credential, FIXTURE_FETCHED_AT);
    const verdict = verifyCredential(
      { ...record, cred_digest: 'f'.repeat(64) },
      { requiredAuthorisation: 'self', now: FIXTURE_NOW },
    );
    expect(verdict.ok).toBe(false);
    if (!verdict.ok) {
      expect(verdict.reason).toBe('authority-credential-malformed');
      expect(verdict.detail).toMatch(/cred_digest/);
    }
  });

  it('normalises the order-insensitive kind list before hashing', () => {
    const sorted = buildCredential(baseCredential({ deleg_allowed_kinds: [1, 4, 42] }));
    const unsorted = buildCredential(baseCredential({ deleg_allowed_kinds: [42, 1, 4] }));
    expect(unsorted.cred_digest).toBe(sorted.cred_digest);
  });
});

// ---------------------------------------------------------------------------
// 3. The derived assurance ladder
// ---------------------------------------------------------------------------

describe('the assurance ladder is derived, in order (§3.4, K5)', () => {
  it('derives `self` for a credential with no issuer signature — the lowest rung', () => {
    const parsed = parseCredential(buildCredential(baseCredential()).credential);
    const verdict = verifyCredential(parsed, { requiredAuthorisation: 'self', now: FIXTURE_NOW });
    expect(verdict.ok).toBe(true);
    if (verdict.ok) expect(verdict.authorisation).toBe('self');
  });

  it('refuses a `self` credential when `issuer-bound` is required (below-required)', () => {
    const parsed = parseCredential(buildCredential(baseCredential()).credential);
    const verdict = verifyCredential(parsed, {
      requiredAuthorisation: 'issuer-bound',
      now: FIXTURE_NOW,
    });
    expect(verdict.ok).toBe(false);
    if (!verdict.ok) {
      expect(verdict.reason).toBe('authority-credential-below-required');
      expect(verdict.detail).toMatch(/proven authorisation is self/);
    }
  });

  it('derives `issuer-bound` only when the signature verifies over the rebuilt commitment', () => {
    const { credential } = issuerBound();
    const verdict = verifyCredential(parseCredential(credential), {
      requiredAuthorisation: 'issuer-bound',
      now: FIXTURE_NOW,
    });
    expect(verdict.ok).toBe(true);
    if (verdict.ok) expect(verdict.authorisation).toBe('issuer-bound');
  });

  it('cannot award `delegated` without `issuer-bound`: a broken token arm stays at `issuer-bound`', () => {
    const { credential, pubkey } = delegated();
    const broken: AuthorityCredential = {
      ...credential,
      // A syntactically valid signature over nothing in particular: the right
      // length and alphabet, so the parser accepts it, but it does not verify.
      nip26_signature: 'e'.repeat(128),
      nip26_delegator_pubkey: pubkey,
    };
    const parsed = parseCredential(broken);
    const asDelegated = verifyCredential(parsed, {
      requiredAuthorisation: 'delegated',
      now: FIXTURE_NOW,
    });
    expect(asDelegated.ok).toBe(false);
    if (!asDelegated.ok) expect(asDelegated.reason).toBe('authority-credential-below-required');

    const asIssuerBound = verifyCredential(parsed, {
      requiredAuthorisation: 'issuer-bound',
      now: FIXTURE_NOW,
    });
    expect(asIssuerBound.ok).toBe(true);
    if (asIssuerBound.ok) expect(asIssuerBound.authorisation).toBe('issuer-bound');
  });

  it('refuses an `issuer-bound` credential when `delegated` is required', () => {
    const { credential } = issuerBound();
    const verdict = verifyCredential(parseCredential(credential), {
      requiredAuthorisation: 'delegated',
      now: FIXTURE_NOW,
    });
    expect(verdict.ok).toBe(false);
    if (!verdict.ok) expect(verdict.reason).toBe('authority-credential-below-required');
  });

  it('derives `delegated` when both arms verify and the planes agree', () => {
    const { credential } = delegated();
    const verdict = verifyCredential(parseCredential(credential), {
      requiredAuthorisation: 'delegated',
      now: FIXTURE_NOW,
    });
    expect(verdict.ok).toBe(true);
    if (verdict.ok) expect(verdict.authorisation).toBe('delegated');
  });

  it('reports `self`, not `issuer-bound`, when the issuer is the subject (self-signature rule)', () => {
    const secretKey = generateSecretKey();
    const pubkey = getPublicKey(secretKey);
    const base = baseCredential({ subject_pubkey: pubkey });
    const signature = signCommitment(base, secretKey);
    const signed: AuthorityCredential = {
      ...base,
      issuer_pubkey: pubkey,
      issuer_signature: signature,
    };
    const verdict = verifyCredential(parseCredential(signed), {
      requiredAuthorisation: 'self',
      now: FIXTURE_NOW,
    });
    expect(verdict.ok).toBe(true);
    if (verdict.ok) expect(verdict.authorisation).toBe('self');
  });

  it('does not accept a signature made by a different key', () => {
    const { credential } = issuerBound();
    const other = generateSecretKey();
    const forged: AuthorityCredential = {
      ...credential,
      issuer_pubkey: getPublicKey(other),
    };
    const verdict = verifyCredential(parseCredential(forged), {
      requiredAuthorisation: 'issuer-bound',
      now: FIXTURE_NOW,
    });
    expect(verdict.ok).toBe(false);
    if (!verdict.ok) expect(verdict.reason).toBe('authority-credential-below-required');
  });

  it('exposes only the three rungs — `anchored` is not a word the verifier returns', () => {
    expect([...AUTHORISATION_RUNGS]).toEqual(['self', 'issuer-bound', 'delegated']);
    expect(AUTHORISATION_RUNGS).not.toContain('anchored');
  });

  it('ignores a document that declares its own assurance: the member does not exist', () => {
    const declared = { ...baseCredential(), assurance: 'delegated' };
    expectMalformed(
      () => parseCredential(declared),
      /assurance: member is outside the authority-credential closed set/,
    );
  });
});

// ---------------------------------------------------------------------------
// 4. The window and the derived not_after (§5.3, 3d, R1)
// ---------------------------------------------------------------------------

describe('the window and the derived not_after', () => {
  it('requires not_after to EQUAL the clamp', () => {
    const later = new Date(Date.parse(FIXTURE_NOT_AFTER) + 1000).toISOString();
    const earlier = new Date(Date.parse(FIXTURE_NOT_AFTER) - 1000).toISOString();
    for (const notAfter of [later, earlier]) {
      const verdict = verifyCredential(
        parseCredential(baseCredential({ not_after: notAfter })),
        { requiredAuthorisation: 'self', now: FIXTURE_NOW },
      );
      expect(verdict.ok).toBe(false);
      if (!verdict.ok) {
        expect(verdict.reason).toBe('authority-credential-malformed');
        expect(verdict.detail).toMatch(/not_after: is not the clamp/);
      }
    }
  });

  it('clamps to the earlier death date rather than to issued_at + W', () => {
    const bindingExpires = new Date(FIXTURE_NOW + 4 * 60 * 60 * 1000).toISOString();
    const credential = baseCredential({
      binding_expires_at: bindingExpires,
      not_after: bindingExpires,
    });
    const verdict = verifyCredential(parseCredential(credential), {
      requiredAuthorisation: 'self',
      now: FIXTURE_NOW,
    });
    expect(verdict.ok).toBe(true);
  });

  it('refuses an issued_at thirty minutes in the future (the R1 bound, pinned by `13` §3.8 test 5)', () => {
    const futureIssuedAt = new Date(FIXTURE_NOW + AUTHORITY_MAX_FUTURE_ISSUED_AT_MS).toISOString();
    const credential = baseCredential({
      issued_at: futureIssuedAt,
      not_after: new Date(Date.parse(futureIssuedAt) + AUTHORITY_WINDOW_MS).toISOString(),
    });
    const verdict = verifyCredential(parseCredential(credential), {
      requiredAuthorisation: 'self',
      now: FIXTURE_NOW,
    });
    expect(verdict.ok).toBe(false);
    if (!verdict.ok) {
      expect(verdict.reason).toBe('authority-credential-malformed');
      expect(verdict.detail).toMatch(/issued_at: is 30 minutes or more in the future/);
    }
  });

  it('accepts an issued_at 29 minutes in the future', () => {
    const futureIssuedAt = new Date(FIXTURE_NOW + 29 * 60 * 1000).toISOString();
    const credential = baseCredential({
      issued_at: futureIssuedAt,
      not_after: new Date(Date.parse(futureIssuedAt) + AUTHORITY_WINDOW_MS).toISOString(),
    });
    const verdict = verifyCredential(parseCredential(credential), {
      requiredAuthorisation: 'self',
      now: FIXTURE_NOW,
    });
    expect(verdict.ok).toBe(true);
  });

  it('reports an expired credential before computing any rung', () => {
    const afterExpiry = Date.parse(FIXTURE_NOT_AFTER) + 1;
    const verdict = verifyCredential(parseCredential(baseCredential()), {
      requiredAuthorisation: 'self',
      now: afterExpiry,
    });
    expect(verdict.ok).toBe(false);
    if (!verdict.ok) {
      expect(verdict.reason).toBe('authority-credential-expired');
      expect(verdict.detail).toMatch(/not_after/);
    }
  });

  it('refuses a call with no options object rather than assuming a level', () => {
    const parsed = parseCredential(baseCredential());
    const verdict = verifyCredential(parsed, undefined as never);
    expect(verdict.ok).toBe(false);
    if (!verdict.ok) {
      expect(verdict.reason).toBe('authority-credential-malformed');
      expect(verdict.detail).toMatch(/requiredAuthorisation/);
    }
  });
});

// ---------------------------------------------------------------------------
// 5. Closed-set enforcement
// ---------------------------------------------------------------------------

describe('closed-set enforcement (§8.3 rules 1 and 2, C-G2c-4)', () => {
  it('refuses an unknown member', () => {
    expectMalformed(
      () => parseCredential({ ...baseCredential(), surprise: 1 }),
      /surprise: member is outside the authority-credential closed set/,
    );
  });

  it('refuses a missing member', () => {
    const missing: Record<string, unknown> = { ...baseCredential() };
    delete missing['not_after'];
    expectMalformed(() => parseCredential(missing), /not_after: member is absent/);
  });

  it('refuses a member outside its grammar', () => {
    expectMalformed(
      () => parseCredential(baseCredential({ subject_pubkey: 'b'.repeat(63) })),
      /subject_pubkey: must be 64 lowercase hex/,
    );
    expectMalformed(
      () => parseCredential(baseCredential({ group_id: 'not-a-uuid' })),
      /group_id: must be a lowercase UUID/,
    );
    expectMalformed(
      () => parseCredential(baseCredential({ binding_status: 'active ' as never })),
      /binding_status: must be one of/,
    );
    expectMalformed(
      () => parseCredential(baseCredential({ deleg_status: 'suspended' as never })),
      /deleg_status: must be one of active \| revoked \| expired/,
    );
    expectMalformed(
      () => parseCredential(baseCredential({ issued_at: '2026-10-21T09:14:22Z' })),
      /issued_at: must be an ISO-8601 UTC timestamp with milliseconds/,
    );
    expectMalformed(
      () => parseCredential(baseCredential({ seam_card_ref: '../../etc' })),
      /seam_card_ref: must be a card UID/,
    );
    expectMalformed(
      () => parseCredential(baseCredential({ value_mandate_ref: 'has space' })),
      /value_mandate_ref: must be a mandate reference/,
    );
  });

  it('refuses an issuer signature of the wrong length', () => {
    expectMalformed(
      () =>
        parseCredential(
          baseCredential({
            issuer_pubkey: 'd'.repeat(64),
            issuer_signature: 'e'.repeat(127),
          }),
        ),
      /issuer_signature: must be 128 lowercase hex/,
    );
  });

  it('enforces the delegation quartet: all four or none', () => {
    expectMalformed(
      () => parseCredential(baseCredential({ deleg_ref: null })),
      /deleg_status: a null deleg_ref requires deleg_status to be null/,
    );
    expectMalformed(
      () => parseCredential(baseCredential({ deleg_status: null })),
      /deleg_status: a non-null deleg_ref requires deleg_status/,
    );
    expectMalformed(
      () => parseCredential(baseCredential({ deleg_allowed_kinds: null })),
      /deleg_allowed_kinds: a non-null deleg_ref requires deleg_allowed_kinds/,
    );
    expectMalformed(
      () => parseCredential(baseCredential({ deleg_expires_at: null })),
      /deleg_expires_at: a non-null deleg_ref requires deleg_expires_at/,
    );
    expectMalformed(
      () => parseCredential(baseCredential({ deleg_allowed_kinds: [] })),
      /must not be empty/,
    );
  });

  it('enforces the issuer arm and the NIP-26 arm: all or none', () => {
    expectMalformed(
      () => parseCredential(baseCredential({ issuer_pubkey: 'd'.repeat(64) })),
      /issuer arm is all-or-none/,
    );
    expectMalformed(
      () => parseCredential(baseCredential({ issuer_signature: 'e'.repeat(128) })),
      /issuer arm is all-or-none/,
    );
    expectMalformed(
      () =>
        parseCredential(
          baseCredential({
            nip26_conditions: 'kind=1',
            nip26_delegator_pubkey: 'd'.repeat(64),
          }),
        ),
      /NIP-26 arm is all-or-none/,
    );
  });

  it('accepts a binding-half credential: four nulls, no issuer arm', () => {
    const bindingHalf = baseCredential({
      deleg_allowed_kinds: null,
      deleg_expires_at: null,
      deleg_ref: null,
      deleg_status: null,
    });
    const built = buildCredential(bindingHalf);
    const verdict = verifyCredential(parseCredential(built.credential), {
      requiredAuthorisation: 'self',
      now: FIXTURE_NOW,
    });
    expect(verdict.ok).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// 6. Versioned refusals and the strict conditions parser (K2, K4)
// ---------------------------------------------------------------------------

describe('versioned refusals and strict conditions', () => {
  it('refuses seam_anchor in v1 (K2)', () => {
    expectMalformed(
      () => parseCredential(baseCredential({ seam_anchor: 'a'.repeat(64) })),
      /seam_anchor: must be null in cred_version 1/,
    );
  });

  it('refuses seam_share_commitment in v1 (§7.11)', () => {
    expectMalformed(
      () => parseCredential(baseCredential({ seam_share_commitment: 'a'.repeat(64) })),
      /seam_share_commitment: must be null in cred_version 1/,
    );
  });

  it('refuses an unknown cred_version rather than parsing best-effort', () => {
    expectMalformed(
      () => parseCredential(baseCredential({ cred_version: 2 })),
      /cred_version: v1 accepts cred_version 1 only/,
    );
  });

  it('refuses a conditions string with no kind term (K4)', () => {
    expectMalformed(
      () => parseStrictConditions('created_at<1700000000'),
      /contains no kind= term/,
    );
  });

  it('refuses a condition outside the three-member vocabulary (K4)', () => {
    expectMalformed(
      () => parseStrictConditions('kind=1&amount<5000'),
      /term outside the three-member vocabulary/,
    );
  });

  it('parses the three admissible terms', () => {
    expect(parseStrictConditions('kind=1&kind=4&created_at<1800000000&created_at>1700000000')).toEqual({
      allowedKinds: [1, 4],
      notAfter: 1800000000,
      notBefore: 1700000000,
    });
  });

  it('applies the strict rule at parse time, before any rung is computed', () => {
    const { credential } = issuerBound();
    const withUnknownTerm: AuthorityCredential = {
      ...credential,
      nip26_conditions: 'kind=1&amount<5000',
      nip26_delegator_pubkey: credential.issuer_pubkey as string,
      nip26_signature: 'e'.repeat(128),
    };
    expectMalformed(
      () => parseCredential(withUnknownTerm),
      /term outside the three-member vocabulary/,
    );
  });
});

// ---------------------------------------------------------------------------
// 7. Attenuation (§4.4.2, K4)
// ---------------------------------------------------------------------------

describe('verifyAttenuation', () => {
  const parentKey = generateSecretKey();
  const parentPubkey = getPublicKey(parentKey);
  const childKey = generateSecretKey();
  const childPubkey = getPublicKey(childKey);

  function parentCredential(overrides: Partial<AuthorityCredential> = {}): AuthorityCredential {
    return baseCredential({
      subject_pubkey: parentPubkey,
      deleg_allowed_kinds: [1, 4, 42],
      ...overrides,
    });
  }

  function childCredential(overrides: Partial<AuthorityCredential> = {}): AuthorityCredential {
    const base = baseCredential({
      subject_pubkey: childPubkey,
      deleg_allowed_kinds: [1, 4],
      issuer_pubkey: parentPubkey,
      ...overrides,
    });
    // A null issuer arm stays null: signing it would violate the all-or-none
    // invariant the tests below rely on.
    if (base.issuer_pubkey === null) return base;
    return { ...base, issuer_signature: signCommitment(base, parentKey) };
  }

  it('accepts a child whose scope is contained by its parent', () => {
    expect(verifyAttenuation(parentCredential(), childCredential())).toEqual({ ok: true });
  });

  it('refuses a child that delegates a kind the parent does not', () => {
    const result = verifyAttenuation(
      parentCredential(),
      childCredential({ deleg_allowed_kinds: [1, 4, 9999] }),
    );
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason).toBe('authority-credential-malformed');
      expect(result.detail).toMatch(/child delegates kind 9999/);
    }
  });

  it('refuses a child that expires after its parent', () => {
    const result = verifyAttenuation(
      parentCredential({ deleg_expires_at: '2027-01-01T00:00:00.000Z' }),
      childCredential({ deleg_expires_at: '2027-06-01T00:00:00.000Z' }),
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.detail).toMatch(/expires after its parent/);
  });

  it('a permanent child is unrepresentable: the quartet refuses a null deleg_expires_at', () => {
    // The widening-by-being-permanent case cannot be constructed at all, which is
    // the fail-closed outcome: the quartet requires a delegation-half credential
    // to carry all four members, so there is no "permanent child" to compare.
    expectMalformed(
      () =>
        parseCredential(
          baseCredential({
            subject_pubkey: childPubkey,
            deleg_allowed_kinds: [1, 4],
            deleg_expires_at: null,
            issuer_pubkey: parentPubkey,
            issuer_signature: 'e'.repeat(128),
          }),
        ),
      /a non-null deleg_ref requires deleg_expires_at/,
    );
  });

  it('refuses a child that carries no issuer', () => {
    const result = verifyAttenuation(
      parentCredential(),
      childCredential({ issuer_pubkey: null, issuer_signature: null }),
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.detail).toMatch(/carries no issuer/);
  });

  it('refuses a child issued by a key that is not the parent subject', () => {
    const foreign = baseCredential({
      subject_pubkey: childPubkey,
      deleg_allowed_kinds: [1, 4],
      issuer_pubkey: childPubkey,
    });
    const result = verifyAttenuation(parentCredential(), {
      ...foreign,
      issuer_signature: signCommitment(foreign, childKey),
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.detail).toMatch(/not issued by the parent subject/);
  });

  it('refuses a binding-half parent: it has no delegation scope to attenuate from', () => {
    const result = verifyAttenuation(
      parentCredential({
        deleg_allowed_kinds: null,
        deleg_expires_at: null,
        deleg_ref: null,
        deleg_status: null,
      }),
      childCredential(),
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.detail).toMatch(/parent: carries no delegation scope/);
  });

  it('refuses a binding-half child: it cannot be shown to be contained', () => {
    const result = verifyAttenuation(
      parentCredential(),
      childCredential({
        deleg_allowed_kinds: null,
        deleg_expires_at: null,
        deleg_ref: null,
        deleg_status: null,
      }),
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.detail).toMatch(/child: carries no delegation scope/);
  });

  it('refuses an empty kind list before attenuation is reached (K4)', () => {
    // The canonicaliser refuses a delegation-half credential with an empty kind
    // list, so the empty set never reaches the subset test.
    const result = verifyAttenuation(
      parentCredential({ deleg_allowed_kinds: [] }),
      childCredential(),
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.detail).toMatch(/must not be empty/);
  });
});

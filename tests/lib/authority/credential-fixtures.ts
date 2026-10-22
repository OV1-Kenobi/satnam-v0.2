/**
 * @file credential-fixtures.ts
 * @description Shared fixtures for the authority-credential tests.
 *
 * Not a test file: it is imported by `credential.test.ts` and
 * `store-vault.test.ts` so the twenty-seven-member shape has ONE definition in
 * the suite. Every value is synthetic; no key material is committed (secret
 * keys are generated at runtime by the tests that need them).
 */

import { AUTHORITY_WINDOW_MS } from '../../../src/lib/authority/credential.js';
import type { AuthorityCredential } from '../../../src/lib/vault/types.js';

/** 2026-10-21T09:14:22.431Z — the instant the fixtures are minted at. */
export const FIXTURE_NOW = Date.parse('2026-10-21T09:14:22.431Z');

/** The fixture credential's `issued_at`. */
export const FIXTURE_ISSUED_AT = '2026-10-21T09:14:22.431Z';

/** `issued_at + W`, which the clamp yields because both death dates are later. */
export const FIXTURE_NOT_AFTER = new Date(FIXTURE_NOW + AUTHORITY_WINDOW_MS).toISOString();

/** A binding death date later than the window. */
export const FIXTURE_BINDING_EXPIRES = '2027-10-21T00:00:00.000Z';

/** A delegation death date later than the window. */
export const FIXTURE_DELEG_EXPIRES = '2028-01-01T00:00:00.000Z';

/** A device fetch time for the record wrapper (not hashed). */
export const FIXTURE_FETCHED_AT = '2026-10-21T09:15:00.000Z';

export const FIXTURE_GROUP_ID = '11111111-2222-3333-4444-555555555555';
export const FIXTURE_BINDING_REF = 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';
export const FIXTURE_DELEG_REF = 'cccccccc-dddd-eeee-ffff-000000000000';
export const FIXTURE_SPEC_HASH = '9f'.repeat(32);
export const FIXTURE_BIRTH_ROW_HASH = 'aa'.repeat(32);

/** The subject the fixture credential authorises. */
export const FIXTURE_SUBJECT = 'b'.repeat(64);

/** A second, distinct subject (for attenuation and mismatch tests). */
export const FIXTURE_OTHER_SUBJECT = 'c'.repeat(64);

/**
 * The base fixture: a delegation-half credential with no issuer arm and no
 * NIP-26 arm, so it is the lowest rung by construction.
 */
export function baseCredential(
  overrides: Partial<AuthorityCredential> = {},
): AuthorityCredential {
  return {
    birth_row_hash: FIXTURE_BIRTH_ROW_HASH,
    binding_birth_depth: 1,
    binding_expires_at: FIXTURE_BINDING_EXPIRES,
    binding_ref: FIXTURE_BINDING_REF,
    binding_status: 'active',
    cred_version: 1,
    deleg_allowed_kinds: [1, 4, 42],
    deleg_expires_at: FIXTURE_DELEG_EXPIRES,
    deleg_ref: FIXTURE_DELEG_REF,
    deleg_status: 'active',
    group_id: FIXTURE_GROUP_ID,
    issued_at: FIXTURE_ISSUED_AT,
    issuer_pubkey: null,
    issuer_signature: null,
    nip26_conditions: null,
    nip26_delegator_pubkey: null,
    nip26_signature: null,
    not_after: FIXTURE_NOT_AFTER,
    role: 'offspring',
    seam_anchor: null,
    seam_card_ref: null,
    seam_ceremony: null,
    seam_circle: null,
    seam_share_commitment: null,
    spec_hash: FIXTURE_SPEC_HASH,
    subject_pubkey: FIXTURE_SUBJECT,
    value_mandate_ref: null,
    ...overrides,
  };
}

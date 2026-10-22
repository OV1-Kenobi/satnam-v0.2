/**
 * @module authority/store
 * @description Persistence for the authority credential record, over the vault.
 *
 * The record lives at `vault/identities/{subject_pubkey}.authority` and is
 * encrypted under the master key by the vault itself, so nothing here handles
 * key material: this module validates, serialises and delegates.
 *
 * The seam mirrors `Nip46PresenceStore` (`nip46/presence.ts:129-139`): a narrow,
 * injected persistence boundary with explicit methods, so a caller can bind the
 * real vault or a test double without this module importing the vault
 * implementation. Unlike the presence store's single encrypted entry, the
 * authority record is keyed by subject, so the three methods carry the subject.
 *
 * `VaultOps` satisfies {@link AuthorityCredentialStore} structurally and
 * directly — the method names are the vault's own — which is why
 * {@link authorityCredentialStore} is a pass-through rather than an adapter.
 * That is deliberate: one shape, no second definition of what "stored" means.
 */

import type { AuthorityCredentialRecord, VaultOps } from '../vault/types.js';

import { credentialDigest, parseCredential } from './credential.js';
import type { ParsedCredential } from './credential.js';

// ---------------------------------------------------------------------------
// 1. The seam
// ---------------------------------------------------------------------------

/**
 * The three persistence operations this module needs.
 *
 * Any `VaultOps` implementation satisfies this interface. A test injects an
 * in-memory object with the same three methods; no vault, browser or OPFS is
 * required to exercise the store logic.
 */
export interface AuthorityCredentialStore {
  /** Read the record for a subject, or null when none is stored. */
  getAuthorityCredential(subjectPubkey: string): Promise<AuthorityCredentialRecord | null>;
  /** Write the record for a subject. */
  storeAuthorityCredential(subjectPubkey: string, record: AuthorityCredentialRecord): Promise<void>;
  /** Remove the record for a subject; must not throw when none exists. */
  deleteAuthorityCredential(subjectPubkey: string): Promise<void>;
}

/**
 * Bind a `VaultOps` implementation to the narrow seam.
 *
 * The vault already has the right method names and signatures, so this returns
 * it unchanged; the function exists so the dependency is named at the call site
 * and so a change to the vault's signatures is a compile error here rather than
 * a silent widening elsewhere.
 */
export function authorityCredentialStore(vault: VaultOps): AuthorityCredentialStore {
  return {
    getAuthorityCredential: (subjectPubkey) =>
      vault.getAuthorityCredential(subjectPubkey),
    storeAuthorityCredential: (subjectPubkey, record) =>
      vault.storeAuthorityCredential(subjectPubkey, record),
    deleteAuthorityCredential: (subjectPubkey) =>
      vault.deleteAuthorityCredential(subjectPubkey),
  };
}

// ---------------------------------------------------------------------------
// 2. Validation
// ---------------------------------------------------------------------------

/**
 * `^[0-9a-f]{64}$`. Validated here as well as in the vault: the vault is the
 * component that builds a path, but a caller that reaches the vault through any
 * other route must not be able to hand it an unvalidated identifier either.
 */
const SUBJECT_PUBKEY_SHAPE = /^[0-9a-f]{64}$/;

function requireSubjectPubkey(value: string): string {
  if (typeof value !== 'string' || !SUBJECT_PUBKEY_SHAPE.test(value)) {
    // The value is never echoed: a rejected identifier is the kind of string
    // that must not be copied into a log or an error report.
    throw new Error('invalid subject pubkey: expected 64 lowercase hex characters');
  }
  return value;
}

/**
 * Narrow a parse result to the record wrapper whose `cred_digest` has been
 * recomputed. The parser guarantees both fields when it was handed a wrapper;
 * this check exists so the guarantee is enforced rather than asserted.
 */
function requireRecordWrapper(parsed: ParsedCredential): {
  cred_digest: string;
  fetched_at: string;
} {
  if (parsed.cred_digest === null || parsed.fetched_at === null) {
    throw new Error('authority credential record is malformed: $: expected a record wrapper');
  }
  return { cred_digest: parsed.cred_digest, fetched_at: parsed.fetched_at };
}

// ---------------------------------------------------------------------------
// 3. Operations
// ---------------------------------------------------------------------------

/**
 * Load and strictly parse the credential record for a subject.
 *
 * Returns null when no record is stored — the caller distinguishes "no
 * credential" (which the bunker reports as `authority-credential-absent`) from a
 * corrupt record, which throws. A record that decrypts but does not parse is a
 * refusal, never an absence (`09` §8.5, K2's fail-closed posture).
 *
 * @throws {Error} when the subject is not 64 lowercase hex
 * @throws {AuthorityCredentialError} when a stored record is malformed
 */
export async function loadAuthorityCredential(
  store: AuthorityCredentialStore,
  subjectPubkey: string,
): Promise<AuthorityCredentialRecord | null> {
  const subject = requireSubjectPubkey(subjectPubkey);
  const stored = await store.getAuthorityCredential(subject);
  if (stored === null) {
    return null;
  }
  // Parse the wrapper, then verify that the digest it carries is the digest of
  // the credential it carries. A record whose two halves disagree is malformed:
  // its `cred_digest` would otherwise be a claim about bytes nobody checked.
  const parsed = parseCredential(stored);
  const recomputed = credentialDigest(parsed.credential);
  const wrapper = requireRecordWrapper(parsed);
  if (wrapper.cred_digest !== recomputed) {
    throw new Error(
      'authority credential record is malformed: cred_digest: does not match the credential it is stored with',
    );
  }
  return {
    credential: parsed.credential,
    cred_digest: recomputed,
    fetched_at: wrapper.fetched_at,
  };
}

/**
 * Validate and store a credential record for a subject.
 *
 * The record is re-parsed before it is written and its `cred_digest` is
 * recomputed, so a malformed or self-inconsistent record cannot enter the
 * vault — the store is the last place a bad record can be stopped without
 * leaving a corrupt entry behind for a later read to trip over.
 *
 * @returns The record as stored (a frozen snapshot, not the caller's object)
 * @throws {Error} when the subject is not 64 lowercase hex
 * @throws {AuthorityCredentialError} when the record is malformed
 */
export async function saveAuthorityCredential(
  store: AuthorityCredentialStore,
  subjectPubkey: string,
  record: AuthorityCredentialRecord,
): Promise<AuthorityCredentialRecord> {
  const subject = requireSubjectPubkey(subjectPubkey);
  const parsed = parseCredential(record);
  const recomputed = credentialDigest(parsed.credential);
  const wrapper = requireRecordWrapper(parsed);
  if (wrapper.cred_digest !== recomputed) {
    throw new Error(
      'authority credential record is malformed: cred_digest: does not match the credential it is stored with',
    );
  }
  const snapshot: AuthorityCredentialRecord = {
    credential: parsed.credential,
    cred_digest: recomputed,
    fetched_at: wrapper.fetched_at,
  };
  await store.storeAuthorityCredential(subject, snapshot);
  return snapshot;
}

/**
 * Remove the credential record for a subject. Idempotent: clearing an absent
 * record is a no-op, matching the vault's delete semantics.
 *
 * This is the operator action named in `09` §6.4: deleting an nsec does **not**
 * delete its authority record, and this change-group does not wire the two
 * together (SEC-G2-BM-33, carried).
 *
 * @throws {Error} when the subject is not 64 lowercase hex
 */
export async function clearAuthorityCredential(
  store: AuthorityCredentialStore,
  subjectPubkey: string,
): Promise<void> {
  const subject = requireSubjectPubkey(subjectPubkey);
  await store.deleteAuthorityCredential(subject);
}

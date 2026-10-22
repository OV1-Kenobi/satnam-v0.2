/**
 * @module authority/credential
 * @description The authority credential envelope: strict parsing, digest
 * composition, the derived assurance ladder, the issuer commitment, and
 * attenuation.
 *
 * Implements `09-design-final-engineering-lead.md` §3 (D-1), §5 (the window),
 * §8.5 (the twenty-seven-member credential) and §8.6 (what each digest covers),
 * as amended by `13-design-patch-engineering-lead.md`:
 *
 *   - C-G2c-1 — `issued_at`, `binding_status` and `deleg_status` join the
 *     issuer-signed commitment, which is **always twelve members with nulls**.
 *     The commitment is rebuildable from the credential alone, so a third party
 *     verifies the signature without a server (§3.2, the rebuild rule).
 *   - C-G2c-4 — the parser enforces three all-or-none cross-member invariants
 *     before any rung is computed.
 *   - K2 — `anchored` does not exist, and a non-null `seam_anchor` (or
 *     `seam_share_commitment`) is `authority-credential-malformed` in v1.
 *   - K4 — the conditions parser is strict: at least one `kind=` term, and no
 *     term outside `kind=`, `created_at<`, `created_at>`.
 *   - K5 — `verifyCredential(parsed, options)` requires its options object and
 *     `requiredAuthorisation`; there is no default and a below-requirement
 *     credential is refused.
 *
 * THE ONE RULE THIS MODULE EXISTS TO ENFORCE.
 * Every assurance statement is derived by the verifier from evidence it can
 * check, and never declared by the artefact being checked (§3.4). The credential
 * has no `assurance` member, and a document that adds one is refused as an
 * unknown member rather than believed. The rungs are computed in order: `self`,
 * then `issuer-bound`, then `delegated` — and `delegated` is reachable only
 * after `issuer-bound` succeeded, so a rung cannot be awarded out of order.
 * The signature this module verifies is over bytes it rebuilt itself; it never
 * verifies bytes a caller supplied.
 *
 * DEPENDENCIES, DELIBERATELY NARROW. Types come from `vault/types` (type-only)
 * and the canonicaliser does the stringifying. This module imports NOTHING from
 * `vault/vault` (no storage) and NOTHING from `nip46/` (no presence, no bunker).
 * It reads no clock except through `options.now`, performs no I/O, and holds no
 * state.
 */

import { schnorr } from '@noble/curves/secp256k1.js';
import { sha256 } from '@noble/hashes/sha256';
import { bytesToHex, hexToBytes, utf8ToBytes } from '@noble/hashes/utils';

import {
  AUTHORITY_COMMITMENT_KEYS,
  AUTHORITY_CREDENTIAL_KEYS,
  CanonicalisationError,
  canonicalPayload,
  domainTag,
  isIsoUtcMillis,
} from '../canonical/json.js';
import type { AuthorityCommitmentPayload } from '../canonical/json.js';
import { verifyDelegation } from '../nip26/verify.js';
import type { AuthorityCredential, AuthorityCredentialRecord } from '../vault/types.js';

// ---------------------------------------------------------------------------
// 1. Policy constants (D-3, §5)
// ---------------------------------------------------------------------------

/**
 * `W = 24 h`. The credential's `not_after` is `issued_at + W` before clamping.
 *
 * **`W` is not a money-plane control.** It bounds how long a revoked sub-key can
 * keep signing non-value events on a device that has not refreshed; it does not
 * bound the value plane, which fails closed in `satnamd` (§5.1).
 *
 * **And it is a property of the artefact, not of the device.** `issued_at` is
 * inside the issuer's signature and `not_after` is derived from it, so a holder
 * cannot re-stamp itself into a later window (`13` C-G2c-1).
 */
export const AUTHORITY_WINDOW_MS = 24 * 60 * 60 * 1000;

/**
 * Refresh cadence: `W/2 = 12 h` (§5.1, §5.4). Not read by this module; exported
 * so the one constant set lives in one place. Refresh is an issuer re-commit,
 * never a device-side re-stamp.
 */
export const AUTHORITY_REFRESH_INTERVAL_MS = AUTHORITY_WINDOW_MS / 2;

/**
 * The future-dated `issued_at` bound of 3d: thirty minutes (`05:719`, carried by
 * `13` §3.3 step 7 and pinned by §3.8 test 5: "`issued_at` 30 minutes in the
 * future gives `authority-credential-malformed`; 29 minutes is accepted"). A
 * value at or beyond this bound is malformed. This is a sanity and clock-skew
 * rule, not a security boundary: the local clock is not defended against
 * (§12.1).
 */
export const AUTHORITY_MAX_FUTURE_ISSUED_AT_MS = 30 * 60 * 1000;

/**
 * The assurance rungs, in order, on one axis (`09` §3.4). `anchored` is not a
 * word this module can return: the rung was deleted (K2) and anchoring is a
 * second axis, not a rung (§13).
 */
export const AUTHORISATION_RUNGS = ['self', 'issuer-bound', 'delegated'] as const;

/** One rung of the derived ladder. Never a value read from the document. */
export type AuthorisationRung = (typeof AUTHORISATION_RUNGS)[number];

/** The typed refusal reasons of K5. `authority-credential-absent` is the caller's. */
export type CredentialVerificationReason =
  | 'authority-credential-malformed'
  | 'authority-credential-below-required'
  | 'authority-credential-expired';

// ---------------------------------------------------------------------------
// 2. Errors
// ---------------------------------------------------------------------------

/**
 * A credential that cannot be parsed, canonicalised or verified as well-formed.
 *
 * `code` is fixed: every failure of this class is
 * `authority-credential-malformed`, which is the same string the bunker's
 * nineteen-code union uses (`09` §7.7). `detail` names the member and the rule.
 */
export class AuthorityCredentialError extends Error {
  readonly code = 'authority-credential-malformed' as const;
  readonly detail: string;

  constructor(detail: string) {
    super(`authority credential is malformed: ${detail}`);
    this.name = 'AuthorityCredentialError';
    this.detail = detail;
  }
}

function malformed(path: string, detail: string): AuthorityCredentialError {
  return new AuthorityCredentialError(`${path}: ${detail}`);
}

function describeError(error: unknown): string {
  if (error instanceof AuthorityCredentialError) return error.detail;
  if (error instanceof CanonicalisationError) return `${error.path}: ${error.detail}`;
  if (error instanceof Error) return error.message;
  return String(error);
}

/**
 * Run a step that may raise a {@link CanonicalisationError} and surface it as the
 * one typed refusal this module publishes: every failure of parsing,
 * canonicalising or verifying a credential is `authority-credential-malformed`,
 * so a caller maps one code rather than two vocabularies (`09` §7.7).
 */
function wrapCanonical<T>(fn: () => T): T {
  try {
    return fn();
  } catch (error) {
    if (error instanceof AuthorityCredentialError) throw error;
    throw new AuthorityCredentialError(describeError(error));
  }
}

// ---------------------------------------------------------------------------
// 3. Shapes
// ---------------------------------------------------------------------------

/**
 * What `parseCredential` returns.
 *
 * `cred_digest` and `fetched_at` are the record-level fields: `cred_digest` is
 * null when a bare credential (no wrapper) was parsed, which is the shape a
 * freshly minted credential has before it is stored.
 */
export interface ParsedCredential {
  /** The credential, snapshotted and frozen at parse time. */
  readonly credential: AuthorityCredential;
  /** The digest the record carried, or null for a bare credential. */
  readonly cred_digest: string | null;
  /** The device fetch time the record carried, or null for a bare credential. */
  readonly fetched_at: string | null;
}

/** A credential plus the digest of its own canonical bytes. */
export interface BuiltCredential {
  readonly credential: AuthorityCredential;
  /** `cred_digest` over the credential object; recorded in the store wrapper. */
  readonly cred_digest: string;
}

/** A successful verification: the rung actually proven and the verified content. */
export interface CredentialVerificationSuccess {
  readonly ok: true;
  /** The rung the verifier could PROVE — never a claim the document made. */
  readonly authorisation: AuthorisationRung;
  readonly credential: AuthorityCredential;
}

/** A refused verification, carrying the typed reason and a one-clause `detail`. */
export interface CredentialVerificationFailure {
  readonly ok: false;
  readonly reason: CredentialVerificationReason;
  readonly detail: string;
}

/** The discriminated union of K5. */
export type CredentialVerification =
  | CredentialVerificationSuccess
  | CredentialVerificationFailure;

/**
 * `verifyCredential` options. The object and `requiredAuthorisation` are both
 * required — a call without them does not compile (K5).
 */
export interface VerifyCredentialOptions {
  /** The minimum rung the caller needs; a lower proven rung is refused. */
  readonly requiredAuthorisation: AuthorisationRung;
  /**
   * The verifier's local clock, in milliseconds since the epoch. Omitted means
   * `Date.now()`. The local clock is not defended against (§5.2, §12.1); this
   * seam exists so a test can place the verifier at a known instant.
   */
  readonly now?: number;
}

/** The parsed terms of a NIP-26 conditions string (`05` §4.4.1). */
export interface ParsedConditions {
  readonly allowedKinds: readonly number[];
  readonly notAfter: number | null;
  readonly notBefore: number | null;
}

/** Attenuation verdict (§4.4.2). A widening child is malformed, never "wider but valid". */
export type AttenuationResult =
  | { readonly ok: true }
  | { readonly ok: false; readonly reason: 'authority-credential-malformed'; readonly detail: string };

// ---------------------------------------------------------------------------
// 4. Snapshotting and the closed set
// ---------------------------------------------------------------------------

/**
 * Enforce `09` §8.3 rules 1 and 2 for a domain's closed set: every member
 * present (absence is not null), and no member outside the set.
 */
function assertClosedSet(
  record: Readonly<Record<string, unknown>>,
  keys: readonly string[],
  domain: string,
): void {
  for (const key of keys) {
    if (!Object.prototype.hasOwnProperty.call(record, key)) {
      throw new CanonicalisationError(key, 'member is absent; absence is not null');
    }
  }
  const allowed = new Set(keys);
  for (const key of Object.keys(record)) {
    if (!allowed.has(key)) {
      throw new CanonicalisationError(key, `member is outside the ${domain} closed set`);
    }
  }
}

/**
 * Copy exactly the twenty-seven published members out of a value that has
 * already passed {@link assertClosedSet}.
 *
 * Written member by member rather than by spreading: a spread would carry an
 * unknown member into the canonical bytes (the canonicaliser would refuse it,
 * but the refusal would name the copy rather than the caller's object), and it
 * would let a getter be read twice.
 */
function snapshotCredential(record: Readonly<Record<string, unknown>>): AuthorityCredential {
  const kinds = record['deleg_allowed_kinds'];
  return Object.freeze({
    birth_row_hash: record['birth_row_hash'] as string | null,
    binding_birth_depth: record['binding_birth_depth'] as number,
    binding_expires_at: record['binding_expires_at'] as string | null,
    binding_ref: record['binding_ref'] as string,
    binding_status: record['binding_status'] as AuthorityCredential['binding_status'],
    cred_version: record['cred_version'] as number,
    deleg_allowed_kinds: Array.isArray(kinds)
      ? Object.freeze([...(kinds as readonly number[])])
      : null,
    deleg_expires_at: record['deleg_expires_at'] as string | null,
    deleg_ref: record['deleg_ref'] as string | null,
    deleg_status: record['deleg_status'] as AuthorityCredential['deleg_status'],
    group_id: record['group_id'] as string,
    issued_at: record['issued_at'] as string,
    issuer_pubkey: record['issuer_pubkey'] as string | null,
    issuer_signature: record['issuer_signature'] as string | null,
    nip26_conditions: record['nip26_conditions'] as string | null,
    nip26_delegator_pubkey: record['nip26_delegator_pubkey'] as string | null,
    nip26_signature: record['nip26_signature'] as string | null,
    not_after: record['not_after'] as string,
    role: record['role'] as AuthorityCredential['role'],
    seam_anchor: record['seam_anchor'] as string | null,
    seam_card_ref: record['seam_card_ref'] as string | null,
    seam_ceremony: record['seam_ceremony'] as string | null,
    seam_circle: record['seam_circle'] as string | null,
    seam_share_commitment: record['seam_share_commitment'] as string | null,
    spec_hash: record['spec_hash'] as string,
    subject_pubkey: record['subject_pubkey'] as string,
    value_mandate_ref: record['value_mandate_ref'] as string | null,
  });
}

/**
 * Turn an arbitrary value into a validated, frozen credential.
 *
 * Order: object shape → closed set → canonical validation (grammars and the
 * three cross-member invariants) → v1 semantics. Every step refuses rather than
 * repairs.
 */
function readCredential(value: unknown): AuthorityCredential {
  return wrapCanonical(() => {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
      throw malformed('$', 'credential must be a JSON object');
    }
    const record = value as Readonly<Record<string, unknown>>;
    assertClosedSet(record, AUTHORITY_CREDENTIAL_KEYS, 'authority-credential');
    const credential = snapshotCredential(record);
    // Re-validate the snapshot rather than the caller's object: the snapshot is
    // what every later digest and every returned value is derived from.
    canonicalPayload('authority-credential', credential);
    assertVersionedSemantics(credential);
    return credential;
  });
}

// ---------------------------------------------------------------------------
// 5. The strict conditions parser (K4, `05` §4.4.1–§4.4.2)
// ---------------------------------------------------------------------------

const DIGITS = /^[0-9]+$/;

/**
 * Parse a NIP-26 conditions string STRICTLY.
 *
 * The library's own parser (`nip26/verify.ts:100-101`) silently ignores unknown
 * conditions for forward compatibility, and `nip98/verify.ts:246-249` treats
 * them as unsatisfied — so an `amount<5000` term would be invisible on one path
 * and fatal on the other. In an authority carrier the only safe direction is
 * refusal (K4):
 *
 *   - at least one `kind=` term must be present — the empty kind set is the
 *     WIDEST value in the library (`verify.ts:169` skips the check when the
 *     list is empty), not the narrowest;
 *   - every term must be `kind=`, `created_at<` or `created_at>`;
 *   - every value must be a non-negative decimal integer in the safe range.
 *
 * @throws {AuthorityCredentialError} `authority-credential-malformed`
 */
export function parseStrictConditions(conditions: string): ParsedConditions {
  if (typeof conditions !== 'string') {
    throw malformed('nip26_conditions', 'must be a string');
  }
  const allowedKinds: number[] = [];
  let notAfter: number | null = null;
  let notBefore: number | null = null;

  for (const term of conditions.split('&')) {
    if (term === '') {
      throw malformed('nip26_conditions', 'contains an empty term');
    }
    if (term.startsWith('kind=')) {
      allowedKinds.push(readConditionInteger(term.slice('kind='.length)));
      continue;
    }
    if (term.startsWith('created_at<')) {
      notAfter = readConditionInteger(term.slice('created_at<'.length));
      continue;
    }
    if (term.startsWith('created_at>')) {
      notBefore = readConditionInteger(term.slice('created_at>'.length));
      continue;
    }
    // The term itself is never echoed: it is caller-supplied text.
    throw malformed(
      'nip26_conditions',
      'contains a term outside the three-member vocabulary (kind=, created_at<, created_at>)',
    );
  }

  if (allowedKinds.length === 0) {
    throw malformed(
      'nip26_conditions',
      'contains no kind= term; the empty kind set is the widest value in the library, so it is refused rather than treated as narrowest (K4)',
    );
  }
  return { allowedKinds, notAfter, notBefore };
}

function readConditionInteger(raw: string): number {
  if (!DIGITS.test(raw)) {
    throw malformed('nip26_conditions', 'contains a condition value that is not a decimal integer');
  }
  const value = Number(raw);
  if (!Number.isSafeInteger(value)) {
    throw malformed('nip26_conditions', 'contains a condition value outside the safe integer range');
  }
  return value;
}

// ---------------------------------------------------------------------------
// 6. Versioned semantics (v1)
// ---------------------------------------------------------------------------

/**
 * The `cred_version: 1` rules that are neither shape rules nor window rules.
 *
 * An unknown version is a refusal, never a best-effort parse (`05` §4.2.5), so
 * v1 has exactly one mapping and the rebuild rule has exactly one form.
 */
function assertVersionedSemantics(credential: AuthorityCredential): void {
  if (credential.cred_version !== 1) {
    throw malformed(
      'cred_version',
      `v1 accepts cred_version 1 only; received ${String(credential.cred_version)} (an unknown version is a refusal)`,
    );
  }
  if (credential.seam_anchor !== null) {
    throw malformed(
      'seam_anchor',
      'must be null in cred_version 1: no anchor is verifiable by this verifier, and a non-null value is refused rather than ignored (K2)',
    );
  }
  if (credential.seam_share_commitment !== null) {
    throw malformed(
      'seam_share_commitment',
      'must be null in cred_version 1: the FROST seam is reserved and is not a commitment member in v1 (§7.11)',
    );
  }
  if (credential.nip26_conditions !== null) {
    // K4 lives here, at parse time, so a malformed conditions string can never
    // reach the rung computation and be skipped.
    parseStrictConditions(credential.nip26_conditions);
  }
}

// ---------------------------------------------------------------------------
// 7. Digests (§8.4, §8.5, §3.2)
// ---------------------------------------------------------------------------

function hashParts(...parts: readonly Uint8Array[]): string {
  let total = 0;
  for (const part of parts) total += part.length;
  const joined = new Uint8Array(total);
  let offset = 0;
  for (const part of parts) {
    joined.set(part, offset);
    offset += part.length;
  }
  // `bytesToHex` emits lowercase, which is the `lowercase_hex` of §8.5.
  return bytesToHex(sha256(joined));
}

/**
 * `cred_digest = lowercase_hex(SHA-256(domain_tag("authority-credential", cred_version) || utf8(canonical_json(credential))))`
 * (§8.5).
 *
 * It covers the credential object only — not the record wrapper's `fetched_at`
 * and not itself — so it is an **integrity check, not an authenticator** at
 * every rung: anyone who can write the record can recompute it. The
 * authenticator, when one exists, is the issuer signature over the commitment
 * (§3.4, §8.5).
 *
 * @throws {AuthorityCredentialError} when the credential is outside its closed set
 */
export function credentialDigest(credential: AuthorityCredential): string {
  const canonical = wrapCanonical(() => canonicalPayload('authority-credential', credential));
  return hashParts(
    domainTag('authority-credential', canonical.version),
    utf8ToBytes(canonical.canonical),
  );
}

/**
 * The rebuild rule (`13` §3.2): construct the twelve-member commitment from the
 * credential's own members, with `commit_version = cred_version`.
 *
 * This is what makes the credential self-verifying: any change to a signed
 * member — including `issued_at` or a status — changes the bytes the signature
 * covers, rather than failing a later comparison.
 *
 * @throws {AuthorityCredentialError} when the credential is outside its closed set
 */
export function buildCommitment(credential: AuthorityCredential): AuthorityCommitmentPayload {
  const commitment: AuthorityCommitmentPayload = {
    binding_expires_at: credential.binding_expires_at,
    binding_ref: credential.binding_ref,
    binding_status: credential.binding_status,
    commit_version: credential.cred_version,
    deleg_allowed_kinds:
      credential.deleg_allowed_kinds === null ? null : [...credential.deleg_allowed_kinds],
    deleg_expires_at: credential.deleg_expires_at,
    deleg_ref: credential.deleg_ref,
    deleg_status: credential.deleg_status,
    group_id: credential.group_id,
    issued_at: credential.issued_at,
    role: credential.role,
    subject_pubkey: credential.subject_pubkey,
  };
  // Member-set drift between this function and the published twelve would make
  // every issued signature unverifiable, so the equality is asserted rather than
  // assumed. The literal above is already type-checked against the interface;
  // this guards the interface against a future edit that adds a member to only
  // one of the two places.
  const built = Object.keys(commitment);
  if (built.length !== AUTHORITY_COMMITMENT_KEYS.length) {
    throw malformed('$', 'the rebuilt commitment does not have twelve members');
  }
  for (const key of AUTHORITY_COMMITMENT_KEYS) {
    if (!Object.prototype.hasOwnProperty.call(commitment, key)) {
      throw malformed(key, 'the rebuilt commitment is missing a published member');
    }
  }
  return commitment;
}

/**
 * `commitment_digest = lowercase_hex(SHA-256(domain_tag("authority-commitment", commit_version) || utf8(canonical_json(commitment))))`
 * (§3.2).
 *
 * The digest covers the twelve commitment members and **does not** cover
 * `issuer_pubkey` (a signature does not name its own verification key),
 * `not_after` (recomputed from signed inputs and checked for equality),
 * `issuer_signature`, `cred_digest`, or any credential member outside the
 * twelve (§8.6 as patched).
 */
export function commitmentDigest(credential: AuthorityCredential): string {
  const commitment = buildCommitment(credential);
  const canonical = wrapCanonical(() => canonicalPayload('authority-commitment', commitment));
  return hashParts(
    domainTag('authority-commitment', canonical.version),
    utf8ToBytes(canonical.canonical),
  );
}

// ---------------------------------------------------------------------------
// 8. Strict parse and build
// ---------------------------------------------------------------------------

const HEX64 = /^[0-9a-f]{64}$/;

/**
 * Strictly parse a credential, or a stored {@link AuthorityCredentialRecord}.
 *
 * Accepted inputs:
 *
 *   - a bare credential: exactly the twenty-seven members of §8.5;
 *   - a record wrapper: exactly `{ credential, cred_digest, fetched_at }`, which
 *     is what the vault stores.
 *
 * A bare credential never carries a `credential` member, so the two shapes are
 * unambiguous. Anything else — a missing member, an extra member (including a
 * declared `assurance`), a value outside its grammar, a broken cross-member
 * invariant, a version other than 1 — is `authority-credential-malformed`.
 *
 * @throws {AuthorityCredentialError} `authority-credential-malformed`
 */
export function parseCredential(value: unknown): ParsedCredential {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw malformed('$', 'credential must be a JSON object');
  }
  const record = value as Readonly<Record<string, unknown>>;

  if (!Object.prototype.hasOwnProperty.call(record, 'credential')) {
    return { credential: readCredential(record), cred_digest: null, fetched_at: null };
  }

  // The record wrapper. Closed in both directions, like the credential itself.
  assertClosedSet(record, ['credential', 'cred_digest', 'fetched_at'], 'authority-credential record');
  const digest = record['cred_digest'];
  if (typeof digest !== 'string' || !HEX64.test(digest)) {
    throw malformed('cred_digest', 'must be 64 lowercase hex characters');
  }
  const fetchedAt = record['fetched_at'];
  if (typeof fetchedAt !== 'string' || !isIsoUtcMillis(fetchedAt)) {
    throw malformed('fetched_at', 'must be an ISO-8601 UTC timestamp with milliseconds');
  }
  return {
    credential: readCredential(record['credential']),
    cred_digest: digest,
    fetched_at: fetchedAt,
  };
}

/**
 * Build a credential from its members: validate, freeze, and compute
 * `cred_digest`.
 *
 * `buildCredential` refuses exactly what `parseCredential` refuses; it exists so
 * a mint or a test cannot assemble a shape the verifier would reject later.
 *
 * @throws {AuthorityCredentialError} `authority-credential-malformed`
 */
export function buildCredential(members: AuthorityCredential): BuiltCredential {
  const credential = readCredential(members);
  return { credential, cred_digest: credentialDigest(credential) };
}

/**
 * Build a stored record from a credential, stamping `fetched_at`.
 *
 * The stamp is the device's clock, in the record wrapper only: it is NOT a
 * credential member and is NOT covered by `cred_digest` (§8.5).
 */
export function buildCredentialRecord(
  credential: AuthorityCredential,
  fetchedAt: string,
): AuthorityCredentialRecord {
  if (!isIsoUtcMillis(fetchedAt)) {
    throw malformed('fetched_at', 'must be an ISO-8601 UTC timestamp with milliseconds');
  }
  return {
    credential: readCredential(credential),
    cred_digest: credentialDigest(credential),
    fetched_at: fetchedAt,
  };
}

// ---------------------------------------------------------------------------
// 9. The window (§5.3, 3d)
// ---------------------------------------------------------------------------

/**
 * `not_after = min(issued_at + W, binding_expires_at, deleg_expires_at)` — the
 * clamp of §5.3, where a null death date does not participate.
 *
 * The ten-year term of the superseded `05` §4.6.1 is deleted: it could never be
 * the minimum and was a constraint that could not fire.
 */
function clampNotAfter(
  issuedAtMs: number,
  bindingExpiresAt: string | null,
  delegExpiresAt: string | null,
): number {
  let clamp = issuedAtMs + AUTHORITY_WINDOW_MS;
  if (bindingExpiresAt !== null) clamp = Math.min(clamp, Date.parse(bindingExpiresAt));
  if (delegExpiresAt !== null) clamp = Math.min(clamp, Date.parse(delegExpiresAt));
  return clamp;
}

// ---------------------------------------------------------------------------
// 10. Signature verification
// ---------------------------------------------------------------------------

/**
 * BIP-340 Schnorr verification over a 32-byte digest.
 *
 * The message is the digest, not the raw canonical bytes — the convention this
 * repository already uses for NIP-26 (`nip26/verify.ts:149-158` hashes the token
 * and signs the hash), and the library treats a 32-byte message as already
 * hashed (RV-3).
 */
function verifySchnorr(digestHex: string, signatureHex: string, pubkeyHex: string): boolean {
  try {
    return schnorr.verify(hexToBytes(signatureHex), hexToBytes(digestHex), hexToBytes(pubkeyHex));
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------------------
// 11. The ladder (§3.4)
// ---------------------------------------------------------------------------

/**
 * Evaluate the NIP-26 arms of the `delegated` rung.
 *
 * Called ONLY after `issuer-bound` has already succeeded, which is the
 * structural guarantee that a rung cannot be awarded out of order.
 *
 * Note what a false return means: the credential is a legitimate `issuer-bound`
 * credential whose token arm did not verify. It is NOT malformed — `09` §3.1
 * removed the superseded coupling that refused an issuer signature without a
 * verifying NIP-26 signature.
 */
function delegatedArmsHold(credential: AuthorityCredential): boolean {
  const conditions = credential.nip26_conditions;
  const delegator = credential.nip26_delegator_pubkey;
  const signature = credential.nip26_signature;
  if (conditions === null || delegator === null || signature === null) return false;

  // The issuer and the token's delegator must be the same key at `delegated`.
  if (credential.issuer_pubkey === null || credential.issuer_pubkey !== delegator) return false;

  // Rebuild `nostr:delegation:<subject_pubkey>:<conditions>` and verify it
  // against the delegator. The delegatee is the credential's subject, so a token
  // minted for another key cannot be presented here.
  if (!verifyDelegation(credential.subject_pubkey, delegator, conditions, signature)) return false;

  // Cross-plane consistency (`05` §4.4.3): the effective authority is the
  // narrower of the two planes, so a value-plane kind or expiry that exceeds the
  // token's scope is a disagreement, and a disagreement is malformed.
  const parsed = parseStrictConditions(conditions);
  const kinds = credential.deleg_allowed_kinds;
  if (kinds === null || kinds.length === 0) return false;
  const allowed = new Set(parsed.allowedKinds);
  for (const kind of kinds) {
    if (!allowed.has(kind)) return false;
  }
  if (credential.deleg_expires_at !== null && parsed.notAfter !== null) {
    if (Date.parse(credential.deleg_expires_at) > parsed.notAfter * 1000) return false;
  }
  return true;
}

// ---------------------------------------------------------------------------
// 12. verifyCredential (K5)
// ---------------------------------------------------------------------------

/**
 * Verify a parsed credential and report the assurance rung it can PROVE.
 *
 * Order (each step refuses, never repairs):
 *
 *   1. re-validate the credential against the closed set and the grammars — a
 *      hand-built object cannot skip the parser;
 *   2. v1 semantics (version, seam refusals, strict conditions);
 *   3. recompute `cred_digest`; if the record carried one, compare;
 *   4. the window: `not_after` must EQUAL the clamp of §5.3 (it is derived, not
 *      chosen), `issued_at` must not be more than 30 minutes in the future, and
 *      `now` past `not_after` is `authority-credential-expired` (3d);
 *   5. the ladder: `self` → `issuer-bound` → `delegated`, in that order;
 *   6. refuse a rung below `options.requiredAuthorisation`.
 *
 * "Expired" is reported before the rung is computed because a stale credential's
 * other claims describe a moment the device can no longer place (`09` §7.6).
 *
 * @param parsed - The output of {@link parseCredential}
 * @param options - Required; `requiredAuthorisation` is required
 */
export function verifyCredential(
  parsed: ParsedCredential,
  options: VerifyCredentialOptions,
): CredentialVerification {
  const required = options?.requiredAuthorisation;
  if (
    options === null ||
    options === undefined ||
    typeof required !== 'string' ||
    !(AUTHORISATION_RUNGS as readonly string[]).includes(required)
  ) {
    // A missing requirement is not a credential defect, but it is also never an
    // authorisation: refuse rather than assume a level.
    return {
      ok: false,
      reason: 'authority-credential-malformed',
      detail: '$: verifyCredential requires options.requiredAuthorisation to be one of self, issuer-bound, delegated',
    };
  }

  let credential: AuthorityCredential;
  try {
    credential = readCredential(parsed.credential);
  } catch (error) {
    return { ok: false, reason: 'authority-credential-malformed', detail: describeError(error) };
  }

  try {
    const digest = credentialDigest(credential);
    if (parsed.cred_digest !== null && parsed.cred_digest !== digest) {
      return {
        ok: false,
        reason: 'authority-credential-malformed',
        detail: 'cred_digest: does not match the recomputed digest of the credential bytes',
      };
    }

    const issuedAtMs = Date.parse(credential.issued_at);
    const notAfterMs = Date.parse(credential.not_after);
    const clamp = clampNotAfter(
      issuedAtMs,
      credential.binding_expires_at,
      credential.deleg_expires_at,
    );
    if (notAfterMs !== clamp) {
      return {
        ok: false,
        reason: 'authority-credential-malformed',
        detail:
          'not_after: is not the clamp min(issued_at + W, binding_expires_at, deleg_expires_at); ' +
          'not_after is derived, not chosen (§5.3, 3d)',
      };
    }

    const now = typeof options.now === 'number' && Number.isFinite(options.now) ? options.now : Date.now();
    if (issuedAtMs - now >= AUTHORITY_MAX_FUTURE_ISSUED_AT_MS) {
      return {
        ok: false,
        reason: 'authority-credential-malformed',
        detail: 'issued_at: is 30 minutes or more in the future',
      };
    }
    if (now > notAfterMs) {
      return {
        ok: false,
        reason: 'authority-credential-expired',
        detail: `not_after: ${credential.not_after} is in the past`,
      };
    }

    // --- the ladder, in order ---------------------------------------------
    let authorisation: AuthorisationRung = 'self';
    if (
      credential.issuer_pubkey !== null &&
      credential.issuer_signature !== null &&
      credential.issuer_pubkey !== credential.subject_pubkey &&
      verifySchnorr(
        commitmentDigest(credential),
        credential.issuer_signature,
        credential.issuer_pubkey,
      )
    ) {
      // A key signing a statement about its own authority proves integrity and
      // nothing about authority, so a self-signature never leaves `self`.
      authorisation = 'issuer-bound';
      if (delegatedArmsHold(credential)) {
        authorisation = 'delegated';
      }
    }

    if (
      (AUTHORISATION_RUNGS as readonly string[]).indexOf(authorisation) <
      (AUTHORISATION_RUNGS as readonly string[]).indexOf(required)
    ) {
      return {
        ok: false,
        reason: 'authority-credential-below-required',
        detail: `proven authorisation is ${authorisation}; required ${required}`,
      };
    }

    return { ok: true, authorisation, credential };
  } catch (error) {
    return { ok: false, reason: 'authority-credential-malformed', detail: describeError(error) };
  }
}

// ---------------------------------------------------------------------------
// 13. Attenuation (§4.4.2, K4)
// ---------------------------------------------------------------------------

/**
 * Verify that `child`'s scope is contained by `parent`'s.
 *
 * The rule, from `05` §4.4.2, applied to the credential's own scope members:
 *
 *   - `set(child.deleg_allowed_kinds) ⊆ set(parent.deleg_allowed_kinds)`, and
 *     both sets are non-empty (K4: the empty set is the widest value in the
 *     library, so it is never "narrowest");
 *   - when the parent's `deleg_expires_at` is non-null the child must carry one
 *     and it must be no later;
 *   - the child's issuer must be the parent's subject — without that link the
 *     parent has not authorised the child at all;
 *   - when the parent carries NIP-26 conditions, the child must carry them too
 *     and must be inside them (`allowedKinds`, `created_at<`, `created_at>`).
 *
 * The existing `verifyDelegationChain` checks signatures and contiguity and
 * never compares scopes (`nip26/verify.ts:214-247`), so a chain built with it can
 * widen. This function is where the containment rule lives; the library is not
 * changed, because its one production caller (`nip26/graph.ts:260`) has pinned
 * behaviour.
 *
 * @returns `{ ok: true }`, or a malformed refusal naming the widened member
 */
export function verifyAttenuation(
  parent: AuthorityCredential,
  child: AuthorityCredential,
): AttenuationResult {
  let parentCredential: AuthorityCredential;
  let childCredential: AuthorityCredential;
  try {
    parentCredential = readCredential(parent);
    childCredential = readCredential(child);
  } catch (error) {
    return {
      ok: false,
      reason: 'authority-credential-malformed',
      detail: describeError(error),
    };
  }

  const parentKinds = parentCredential.deleg_allowed_kinds;
  const childKinds = childCredential.deleg_allowed_kinds;
  if (parentCredential.deleg_ref === null || parentKinds === null || parentKinds.length === 0) {
    return {
      ok: false,
      reason: 'authority-credential-malformed',
      detail: 'parent: carries no delegation scope, so there is nothing to attenuate from',
    };
  }
  if (childCredential.deleg_ref === null || childKinds === null || childKinds.length === 0) {
    return {
      ok: false,
      reason: 'authority-credential-malformed',
      detail: 'child: carries no delegation scope, so it cannot be shown to be contained by the parent',
    };
  }

  // --- kinds: subset, never a widening -------------------------------------
  const parentKindSet = new Set(parentKinds);
  for (const kind of childKinds) {
    if (!parentKindSet.has(kind)) {
      return {
        ok: false,
        reason: 'authority-credential-malformed',
        detail: `deleg_allowed_kinds: the child delegates kind ${kind}, which the parent does not`,
      };
    }
  }

  // --- expiry: the child must not outlive the parent ------------------------
  //
  // The quartet (C-G2c-4) already makes `deleg_expires_at: null` unrepresentable
  // on a delegation-half credential, so the null branch below is defence in
  // depth rather than the primary rule: it refuses rather than skipping, so a
  // future relaxation of the quartet cannot silently open a widening path.
  const childExpiry = childCredential.deleg_expires_at;
  if (parentCredential.deleg_expires_at !== null) {
    if (childExpiry === null) {
      return {
        ok: false,
        reason: 'authority-credential-malformed',
        detail: 'deleg_expires_at: the child is permanent while the parent expires, so the child widens',
      };
    }
    if (Date.parse(childExpiry) > Date.parse(parentCredential.deleg_expires_at)) {
      return {
        ok: false,
        reason: 'authority-credential-malformed',
        detail: 'deleg_expires_at: the child expires after its parent',
      };
    }
  }

  // --- parentage: the child's issuer is the parent's subject ----------------
  if (childCredential.issuer_pubkey === null) {
    return {
      ok: false,
      reason: 'authority-credential-malformed',
      detail: 'issuer_pubkey: the child carries no issuer, so its parentage cannot be established',
    };
  }
  if (childCredential.issuer_pubkey !== parentCredential.subject_pubkey) {
    return {
      ok: false,
      reason: 'authority-credential-malformed',
      detail: 'issuer_pubkey: the child was not issued by the parent subject',
    };
  }

  // --- the cryptographic plane, when the parent carries one -----------------
  if (parentCredential.nip26_conditions !== null) {
    const parentConditions = parseStrictConditions(parentCredential.nip26_conditions);
    if (childCredential.nip26_conditions === null) {
      return {
        ok: false,
        reason: 'authority-credential-malformed',
        detail: 'nip26_conditions: the parent is token-bounded and the child is not, so the child widens',
      };
    }
    const childConditions = parseStrictConditions(childCredential.nip26_conditions);

    const parentCryptoKinds = new Set(parentConditions.allowedKinds);
    for (const kind of childConditions.allowedKinds) {
      if (!parentCryptoKinds.has(kind)) {
        return {
          ok: false,
          reason: 'authority-credential-malformed',
          detail: `nip26_conditions: the child permits kind ${kind}, which the parent's token does not`,
        };
      }
    }
    if (parentConditions.notAfter !== null) {
      if (childConditions.notAfter === null || childConditions.notAfter > parentConditions.notAfter) {
        return {
          ok: false,
          reason: 'authority-credential-malformed',
          detail: 'nip26_conditions: the child is not bounded earlier than its parent (created_at<)',
        };
      }
    }
    if (parentConditions.notBefore !== null) {
      if (childConditions.notBefore === null || childConditions.notBefore < parentConditions.notBefore) {
        return {
          ok: false,
          reason: 'authority-credential-malformed',
          detail: 'nip26_conditions: the child starts before its parent (created_at>)',
        };
      }
    }
  }

  return { ok: true };
}

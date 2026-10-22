/**
 * @module canonical/json
 * @description The single canonicaliser for every payload this repository hashes.
 *
 * Implements the contract published in `09-design-final-engineering-lead.md`
 * §8.1–§8.4 and amended by `13-design-patch-engineering-lead.md` §3 and §9
 * (SEC-G2-BM-46(b)) and `16-amendment-d2-deferrability-and-withdrawal.md`
 * (nothing here). The governing statement is §8.1:
 *
 *   RFC 8785 JCS, applied after a declared pre-normalisation (array ordering).
 *   JCS does not sort arrays (RFC 8785 §3.2.3); this design's sorting of
 *   declared order-insensitive arrays is its own rule, published as part of
 *   the contract, and pinned by a sorted-from-unsorted vector.
 *
 * Design §11.2 names this file as "the only file in the tree that may stringify
 * a hashed payload". It is a leaf: it imports no other module of this repository
 * and holds no state. Nothing here reads the clock, the network or the disk.
 *
 * WHAT THIS FILE DOES NOT DO. It does not compute a digest. The digest
 * compositions (§8.4 `row_hash`, `spec_hash`) live in `../bots/spawn-log`, which
 * is the only caller that concatenates a domain tag with canonical bytes. That
 * split is deliberate: there is exactly one place that produces canonical bytes
 * and exactly one place that orders the tag, the predecessor and the payload.
 *
 * THE VALUE DOMAIN IS CLOSED. Rule 1: every member of the domain's closed set is
 * present; absence is not null. Rule 2: no member outside the closed set. Rule 4:
 * values are restricted to null, booleans, integers in the safe range, strings
 * matching the member's grammar, and arrays of those. Anything else raises
 * {@link CanonicalisationError} — it is never coerced, trimmed, rounded or
 * defaulted.
 */

import { utf8ToBytes } from '@noble/hashes/utils';

// ---------------------------------------------------------------------------
// 1. Errors
// ---------------------------------------------------------------------------

/**
 * Raised when a payload falls outside a domain's closed value domain.
 *
 * A caller maps this to its own typed refusal (the credential verifier maps it
 * to `authority-credential-malformed`; §8.2's version rule says a tag/member
 * disagreement is "the domain's equivalent"). This module deliberately does not
 * invent a cross-domain code vocabulary: `path` and `detail` are the payload.
 */
export class CanonicalisationError extends Error {
  /** JSON-ish path of the offending member, e.g. `relay_hints[2]` or `$`. */
  readonly path: string;
  /** What is wrong with it, in one clause. */
  readonly detail: string;

  constructor(path: string, detail: string) {
    super(`canonical/json: ${path}: ${detail}`);
    this.name = 'CanonicalisationError';
    this.path = path;
    this.detail = detail;
  }
}

// ---------------------------------------------------------------------------
// 2. The five domains (design §8.2)
// ---------------------------------------------------------------------------

/**
 * The five domain names of §8.2, each paired with the payload member whose
 * value must equal the tag's version.
 *
 * `authority-credential`, `authority-commitment` and `card-authz` are declared
 * here because §8.2 publishes them as part of one contract and §11.2 places the
 * five tags in this file. Their payload member sets are built by their own work
 * packages: the credential work package implements `authority-credential`
 * (§8.5, twenty-seven members) and `authority-commitment` (§3.2 as patched,
 * twelve members); the card authorisation work package implements `card-authz`
 * (§7.3, seven members). {@link canonicalJson} accepts only the implemented
 * domains by type.
 */
export const DOMAIN_NAMES = Object.freeze([
  'spawn-row',
  'spawn-spec',
  'authority-credential',
  'authority-commitment',
  'card-authz',
] as const);

export type DomainName = (typeof DOMAIN_NAMES)[number];

/** The domains whose closed member sets are implemented in this slice. */
export type SpawnDomain = Extract<DomainName, 'spawn-row' | 'spawn-spec'>;

/**
 * The two authority domains, whose payload member sets the credential work
 * package builds (§11.2 places all five tags here; §8.5 and §3.2 publish the
 * member sets).
 */
export type AuthorityDomain = Extract<DomainName, 'authority-credential' | 'authority-commitment'>;

/**
 * The card authorisation domain, whose seven-member payload §7.3 publishes and
 * the card authorisation gate builds. It lives here, and not in
 * `nfc/card-authorization`, because §11.2 makes this file "the only file in the
 * tree that may stringify a hashed payload" — a second canonicaliser is design
 * risk 1 (§15) and is not introduced.
 */
export type CardAuthzDomain = Extract<DomainName, 'card-authz'>;

/** Every domain that has an implemented payload schema. */
export type HashedDomain = SpawnDomain | AuthorityDomain | CardAuthzDomain;

/**
 * `domain_tag(name, version) = ascii("satnam:" + name + ":" + decimal(version)) || 0x00`
 * (design §8.2).
 *
 * The `0x00` terminator makes the tag unambiguous even if one domain name is a
 * prefix of another, and makes the boundary between tag and payload explicit
 * without a length prefix. It is why no caller has to know any part's length.
 *
 * `decimal(version)` is why the version must be a non-negative safe integer: it
 * is rendered by `String(version)`, which is exact for every safe integer and
 * admits no sign, exponent or fraction.
 *
 * @param name - One of the five published domain names
 * @param version - The payload's own version member value
 * @returns The tag as bytes, including the trailing NUL
 */
export function domainTag(name: DomainName, version: number): Uint8Array {
  if (!(DOMAIN_NAMES as readonly string[]).includes(name)) {
    throw new CanonicalisationError('$', `unknown domain tag name: ${String(name)}`);
  }
  const decimal = requireVersion(version, 'domain_tag.version');
  return utf8ToBytes(`satnam:${name}:${decimal}\u0000`);
}

// ---------------------------------------------------------------------------
// 3. The per-member grammars (design §8.3, as corrected by K7 and the patch)
// ---------------------------------------------------------------------------

/**
 * The grammars of §8.3, transcribed character for character. The design writes
 * the timestamp grammar with `[0-9]` rather than `\d` — and `[.]` rather than
 * `\.` — so that the SQL CHECK in migration `015` and this TypeScript are the
 * same characters. That is repeated here rather than "improved".
 */
const UUID_SHAPE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const HEX64_SHAPE = /^[0-9a-f]{64}$/;
const ISO_UTC_MILLIS = /^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}[.][0-9]{3}Z$/;

/**
 * `spec.relay_hints` only. Printable ASCII, case-sensitive `wss://`, 1–2048
 * characters after the scheme (K7). `[\x21-\x7E]` excludes C0 controls, space
 * and DEL — the prior `[^\s]` admitted `\u0000`–`\u0008` and `\u000E`–`\u001F`.
 *
 * **EXPORTED deliberately, and used by the write path (G4 condition 2,
 * SEC-G2-BM-52).** The server previously admitted a hint with a lenient
 * `/^wss:\/\/[^\s]+$/i` pattern, so a value that passed the write could fail this
 * grammar inside `computeSpecHash` — after the binding row existed. A validator
 * that re-declares the grammar can drift from the hasher; importing this exact
 * object cannot. It has no `g`/`y` flag, so `.test()` carries no state.
 *
 * Note for a reader comparing this with `../bots/binding-payload`: that module is
 * the CLIENT mirror and still validates operator *input* with a lenient
 * case-insensitive pattern; the SERVER now refuses anything this grammar refuses,
 * before the first write.
 */
export const RELAY_URL = /^wss:\/\/[\x21-\x7E]{1,2048}$/;

/**
 * `^[0-9a-f]{128}$` — the `signatures` grammar of §8.3: a 64-byte BIP-340
 * Schnorr signature as lowercase hex. Used by `issuer_signature` and
 * `nip26_signature` (§8.5 rows 14 and 17).
 */
const HEX128_SHAPE = /^[0-9a-f]{128}$/;

/**
 * `^[A-Za-z0-9._:-]{1,128}$` — the `mandate refs` grammar of §8.3, for
 * `value_mandate_ref` only: "a reference, never a value" (§8.5 row 27).
 */
const MANDATE_REF_SHAPE = /^[A-Za-z0-9._:-]{1,128}$/;

/**
 * `^[0-9a-f]{8,16}$` — the `card UIDs` grammar of §8.3, used by
 * `seam_card_ref` (§8.5 row 21, "hex or null"). It is the only card-identifier
 * grammar the design publishes, and a card reference is a card identity.
 */
const CARD_UID_SHAPE = /^[0-9a-f]{8,16}$/;

/**
 * A conservative character gate for `nip26_conditions` (§8.5 row 15, "string or
 * null"). It admits exactly the characters a NIP-26 conditions string can be
 * built from — the three-term vocabulary of §4.4.2 plus the `&` separator — and
 * nothing else. The SEMANTIC rule (at least one `kind=` term, no term outside
 * the three-member vocabulary) is enforced strictly by the credential parser
 * (K4, `09` §9), because it is a credential rule rather than a shape rule.
 */
const CONDITIONS_SHAPE = /^[A-Za-z0-9_=&.<>:-]{1,2048}$/;

/**
 * Rule 9 of §8.3, added by `13-design-patch-engineering-lead.md` §9
 * (SEC-G2-BM-46(b)): the timestamptz-to-ISO-3 rendering grammar.
 *
 * It admits 1–9 fractional digits and an optional UTC offset, so a value read
 * from a `timestamptz` column can be rendered deterministically. It is NOT the
 * grammar for a hashed payload member — `spawn_events.created_at` is `text`
 * holding the exact hashed bytes and must never be re-rendered (`015:248-255`).
 */
const RENDERABLE_TIMESTAMP =
  /^([0-9]{4})-([0-9]{2})-([0-9]{2})T([0-9]{2}):([0-9]{2}):([0-9]{2})(?:[.]([0-9]{1,9}))?(Z|[+-][0-9]{2}:[0-9]{2})$/;

/**
 * True when the value is already an ISO-8601 UTC timestamp with exactly three
 * fractional digits and a `Z` terminator — the §8.3 timestamp grammar.
 */
export function isIsoUtcMillis(value: unknown): value is string {
  return typeof value === 'string' && ISO_UTC_MILLIS.test(value);
}

// ---------------------------------------------------------------------------
// 4. Timestamp rendering (design §8.3 rule 9)
// ---------------------------------------------------------------------------

/**
 * Render a timestamp-bearing value to exactly `YYYY-MM-DDTHH:MM:SS.sssZ`.
 *
 * The rule, verbatim from the patch: it "matches the §8.3 timestamp grammar
 * extended to admit 1–9 fractional digits and an optional UTC offset; it
 * truncates the fraction to three digits (right-padding with `0` when absent),
 * converts the offset to UTC, and emits exactly `YYYY-MM-DDTHH:MM:SS.sssZ`. It
 * never calls `Date.parse` on the raw string, because the ECMAScript Date Time
 * String Format admits exactly three fractional digits and a longer fraction is
 * implementation-defined."
 *
 * Vectors (§9 SEC-G2-BM-46(b), both pinned by test):
 *   '2026-10-21T09:14:22.431123+00:00' -> '2026-10-21T09:14:22.431Z'
 *   '2026-10-21T09:14:22+00:00'        -> '2026-10-21T09:14:22.000Z'
 *
 * Two fail-closed additions, both of which refuse rather than normalise: a
 * calendar field combination that does not exist (`2026-02-30`) is refused
 * instead of being rolled forward by `Date`, and a UTC instant that would fall
 * outside years 0000–9999 is refused instead of being emitted as a string the
 * grammar cannot represent.
 *
 * @param value - A value matching the extended rendering grammar
 * @returns The canonical ISO-3 rendering
 * @throws {CanonicalisationError} when the value does not match, or names no
 *         real instant
 */
export function renderTimestamp(value: string): string {
  if (typeof value !== 'string') {
    throw new CanonicalisationError('$', 'renderTimestamp requires a string');
  }
  const match = RENDERABLE_TIMESTAMP.exec(value);
  if (match === null) {
    throw new CanonicalisationError('$', `not a renderable timestamp: ${value}`);
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  const second = Number(match[6]);
  const fraction = (match[7] ?? '').slice(0, 3).padEnd(3, '0');
  const zone = match[8] ?? '';

  let offsetMinutes = 0;
  if (zone !== 'Z') {
    const sign = zone.charAt(0) === '-' ? -1 : 1;
    const offsetHours = Number(zone.slice(1, 3));
    const offsetMins = Number(zone.slice(4, 6));
    if (offsetHours > 23 || offsetMins > 59) {
      throw new CanonicalisationError('$', `not a UTC offset: ${zone}`);
    }
    offsetMinutes = sign * (offsetHours * 60 + offsetMins);
  }

  // Build the wall-clock instant in UTC. `setUTCFullYear` is used rather than
  // `Date.UTC` so year 0000–0099 is not remapped to 1900–1999. The fraction has
  // already been truncated to three digits and right-padded, so it is the
  // millisecond field exactly as the rule requires.
  const wall = new Date(0);
  wall.setUTCFullYear(year, month - 1, day);
  wall.setUTCHours(hour, minute, second, Number(fraction));

  // Reject an impossible calendar date instead of letting Date normalise it
  // (2026-02-30 would otherwise become 2026-03-02 and be hashed as a different
  // day than the caller supplied).
  if (
    wall.getUTCFullYear() !== year ||
    wall.getUTCMonth() !== month - 1 ||
    wall.getUTCDate() !== day ||
    wall.getUTCHours() !== hour ||
    wall.getUTCMinutes() !== minute ||
    wall.getUTCSeconds() !== second
  ) {
    throw new CanonicalisationError('$', `not a real calendar date/time: ${value}`);
  }

  const utc = new Date(wall.getTime() - offsetMinutes * 60_000);
  const utcYear = utc.getUTCFullYear();
  if (utcYear < 0 || utcYear > 9999) {
    throw new CanonicalisationError('$', `timestamp outside years 0000-9999: ${value}`);
  }
  return (
    `${pad(utcYear, 4)}-${pad(utc.getUTCMonth() + 1, 2)}-${pad(utc.getUTCDate(), 2)}` +
    `T${pad(utc.getUTCHours(), 2)}:${pad(utc.getUTCMinutes(), 2)}:${pad(utc.getUTCSeconds(), 2)}` +
    `.${pad(utc.getUTCMilliseconds(), 3)}Z`
  );
}

function pad(value: number, width: number): string {
  return String(value).padStart(width, '0');
}

// ---------------------------------------------------------------------------
// 5. The spawn row payload — eleven members (design §8.4)
// ---------------------------------------------------------------------------

/**
 * `row_payload`, exactly eleven members, alphabetical.
 *
 * `seq` and `prev_hash` are NOT members: `seq` is position, not content, and
 * `prev_hash` is concatenated outside the payload — which is what lets a writer
 * compute a hash before it knows where the row will land (§8.4).
 *
 * `spec` is covered only by `spec_hash`, never by `row_hash` (§8.6).
 */
export interface SpawnRowPayload {
  /**
   * `nostr_identity_bindings.id` the event is about, or null.
   *
   * Null is admitted because the adopted eleven-member enumeration says so —
   * "`binding_id` and `delegation_id` are lowercase UUIDs or `null`" — and
   * because the column is nullable (`015:235`). The `ON DELETE SET NULL` action
   * that could produce a null is refused by `se_append_only`, but a canonicaliser
   * that rejected a shape the schema permits would make a legal row
   * unverifiable, which is the fail-open direction in reverse.
   */
  readonly binding_id: string | null;
  /** The EXACT bytes that are hashed: ISO-8601 UTC with milliseconds, `text`. */
  readonly created_at: string;
  /** `delegated_authority.id` in force at the event, when one was recorded. */
  readonly delegation_id: string | null;
  /** `birth` | `tombstone` (migration `015:234`). */
  readonly event_type: 'birth' | 'tombstone';
  /** The tenant key and chain scope (`015:233`). */
  readonly group_id: string;
  /** The parent's pubkey. Required on an offspring birth (`015:301-303`). */
  readonly parent_pubkey: string | null;
  /** `adult` | `offspring` for a birth; null for a tombstone (`015:239`). */
  readonly role: 'adult' | 'offspring' | null;
  /** The tag version it must agree with (§8.2). */
  readonly row_version: number;
  /** 64-hex for a birth, null for a tombstone (§8.4, `015:280-281`). */
  readonly spec_hash: string | null;
  /** The key the event is about (`015:236`). */
  readonly subject_pubkey: string;
  /** `expired` | `revoked` for a tombstone; null for a birth (K3, `015:314-317`). */
  readonly terminal_status: 'expired' | 'revoked' | null;
}

// ---------------------------------------------------------------------------
// 6. The spawn spec payload — ten members (design §8.4, K8)
// ---------------------------------------------------------------------------

/**
 * `spec_payload`, exactly ten members, alphabetical — the closed set K8 requires
 * the governing document to enumerate, and the write-path allowlist that must
 * equal it in both directions.
 *
 * `expires_at` admits null because the migration's column does and its comment
 * states the meaning: "NULL means permanent and must be copied into the
 * credential as null" (`015:187`, `015:207-211`). An offspring binding requires a
 * value (`nib_offspring_expiry_required`, `015:192-194`), so an offspring spec
 * with a null expiry is refused by the *writer*, not by this canonicaliser — the
 * canonicaliser hashes the spec, it does not decide a birth.
 */
export interface SpawnSpecPayload {
  /** Depth in the spawn tree; the root is 0 (§8.4 example). */
  readonly birth_depth: number;
  /** The three modes of `nostr_identity_bindings.custody_mode` (`010:155`). */
  readonly custody_mode: 'remote_signer' | 'local_signer' | 'nip07';
  /** Order-insensitive: sorted ascending numerically, duplicates preserved (§8.3 rule 6). */
  readonly delegation_allowed_kinds: readonly number[];
  /** ISO-8601 UTC with milliseconds, or null for a permanent binding. */
  readonly expires_at: string | null;
  /** The tenant key. */
  readonly group_id: string;
  /** The parent binding row, when there is one. */
  readonly parent_binding_id: string | null;
  /** Order-insensitive: sorted ascending by UTF-16 code unit, duplicates preserved. */
  readonly relay_hints: readonly string[];
  /** `adult` | `offspring` only — the spawn log refuses a human role (`015:239`). */
  readonly role: 'adult' | 'offspring';
  /** The tag version it must agree with (§8.2). */
  readonly spec_version: number;
  /** The key being born. */
  readonly subject_pubkey: string;
}

// ---------------------------------------------------------------------------
// 6b. The authority credential payload — twenty-seven members (design §8.5)
// ---------------------------------------------------------------------------

/**
 * `credential`, exactly the twenty-seven members of §8.5, alphabetical.
 *
 * The set is closed in both directions: a missing member is a parse failure and
 * an extra member is a parse failure (§8.3 rules 1 and 2). Three members are
 * deliberately ABSENT and must not be added: `custody_mode` (a route, not
 * authority), `parent_binding_id` (lineage is the spawn log's job) and any
 * declared `assurance` field — assurance is derived by the verifier from what it
 * can prove and is never declared by the document (§3.4, §8.5).
 *
 * `row_version` is likewise NOT a member: it belongs to `row_payload` (§8.4) and
 * to the `spawn_events` row, and adding it here would change `cred_digest` and
 * the published member count. The credential's own version member is
 * `cred_version`, which is required with no default.
 */
export interface AuthorityCredentialPayload {
  /** `spawn_events.row_hash` of the birth, or null when no birth event exists. */
  readonly birth_row_hash: string | null;
  /** Depth in the spawn tree; part of what the child is. */
  readonly binding_birth_depth: number;
  /** `nostr_identity_bindings.expires_at`, or null for a permanent identity. */
  readonly binding_expires_at: string | null;
  /** `nostr_identity_bindings.id` — the row this credential is about. */
  readonly binding_ref: string;
  /** The status the issuer saw, from the binding's own vocabulary (`010:156`). */
  readonly binding_status: 'active' | 'suspended' | 'revoked';
  /** Digest dispatch; must equal the `authority-credential` tag version (§8.2). */
  readonly cred_version: number;
  /**
   * `delegated_authority.allowed_kinds`, or null on a binding-half credential.
   * All-or-none with the other three delegation members (§6.1 of `13`); when
   * non-null it is a non-empty array.
   */
  readonly deleg_allowed_kinds: readonly number[] | null;
  /** `delegated_authority.expires_at`, or null when the delegation is permanent. */
  readonly deleg_expires_at: string | null;
  /** `delegated_authority.id`, or null on a binding-half credential. */
  readonly deleg_ref: string | null;
  /**
   * `delegated_authority.status`, or null on a binding-half credential.
   * **No `suspended`**: the delegation vocabulary has none (`010:220`).
   */
  readonly deleg_status: 'active' | 'revoked' | 'expired' | null;
  /** The tenant key; the credential is group-scoped. */
  readonly group_id: string;
  /** Start of the window; server time at mint, issuer-signed (`13` C-G2c-1). */
  readonly issued_at: string;
  /** The key that signed the commitment (D-1), or null when unsigned. */
  readonly issuer_pubkey: string | null;
  /** The issuer's Schnorr signature over `commitment_digest`, or null. */
  readonly issuer_signature: string | null;
  /** The conditions half of a NIP-26 token, verbatim; null on every write path today. */
  readonly nip26_conditions: string | null;
  /** Must equal `issuer_pubkey` at `delegated`. */
  readonly nip26_delegator_pubkey: string | null;
  /** The NIP-26 signature; portable to any NIP-26 verifier. */
  readonly nip26_signature: string | null;
  /** The heartbeat: the clamp of §5.3. Absence is a refusal; null is not permitted. */
  readonly not_after: string;
  /** Role is authority-relevant in the schema's own vocabulary. */
  readonly role: 'adult' | 'offspring';
  /** Reserved: kind:1040 event id. **Must be null in `cred_version: 1`** (K2). */
  readonly seam_anchor: string | null;
  /** Reserved: card reference for cross-role revocation. */
  readonly seam_card_ref: string | null;
  /** Reserved: challenge commitment (`13` K9 — immutable carrier only). */
  readonly seam_ceremony: string | null;
  /** Reserved: Circles of Trust edge reference. */
  readonly seam_circle: string | null;
  /** Reserved: FROST verifying share. **Must be null in `cred_version: 1`** (§7.11). */
  readonly seam_share_commitment: string | null;
  /** `spawn_events.spec_hash` — what the child was authorised to be. */
  readonly spec_hash: string;
  /** The key this credential authorises; also the NIP-26 delegatee. */
  readonly subject_pubkey: string;
  /** Reserved: `satnamd` mandate id — the value plane by reference only. */
  readonly value_mandate_ref: string | null;
}

// ---------------------------------------------------------------------------
// 6c. The issuer commitment — twelve members (design §3.2 as patched by `13`)
// ---------------------------------------------------------------------------

/**
 * The server-constructed object the issuer signs. **Always twelve members, with
 * nulls** — never a conditional shape (`13` §3.2).
 *
 * Eleven of the twelve are also credential members; the twelfth,
 * `commit_version`, the verifier derives from `cred_version` (both are `1` in
 * v1). That derivation is the rebuild rule: a third party reconstructs the
 * commitment from the credential alone and verifies the signature over the
 * digest of these twelve members.
 *
 * `issuer_pubkey` and `issuer_signature` are deliberately absent: a signature
 * does not name its own verification key, and the signature cannot cover itself.
 */
export interface AuthorityCommitmentPayload {
  /** D-1's fourth fact: the death date the issuer is authorising. */
  readonly binding_expires_at: string | null;
  /** D-1's third fact: which identity row, not merely which pubkey. */
  readonly binding_ref: string;
  /** C-G2c-1: the status the issuer saw. A post-mint flip breaks the signature. */
  readonly binding_status: 'active' | 'suspended' | 'revoked';
  /** Dispatch; the verifier derives it from `cred_version` (rebuild rule). */
  readonly commit_version: number;
  /** The delegation's kind list; non-empty when non-null. */
  readonly deleg_allowed_kinds: readonly number[] | null;
  /** When the delegation ends. */
  readonly deleg_expires_at: string | null;
  /** Which delegation row. */
  readonly deleg_ref: string | null;
  /** The delegation's status; null on a binding-half commitment. No `suspended`. */
  readonly deleg_status: 'active' | 'revoked' | 'expired' | null;
  /** D-1's first fact: the tenant. */
  readonly group_id: string;
  /** C-G2c-1: the start of the window, now issuer-signed. */
  readonly issued_at: string;
  /** D-1's second fact. */
  readonly role: 'adult' | 'offspring';
  /** The key being authorised; without it the signature authorises nobody. */
  readonly subject_pubkey: string;
}

// ---------------------------------------------------------------------------
// 6d. The card authorisation payload — seven members (design §7.3)
// ---------------------------------------------------------------------------

/**
 * `card_authz_payload`, exactly the seven members of §7.3, alphabetical.
 *
 * The payload is built by the **gate**, from values it has itself derived or
 * parsed — never from a caller-supplied digest. That is the difference between
 * binding a token to an event and binding it to a claim about an event:
 *
 *   - `card_uid` and `sun_counter` bind the token to *this tap*, so a token
 *     captured from one ceremony cannot be paired with a different SUN message;
 *   - `event_hash` is the NIP-01 id the gate computes from the signing request,
 *     so the token cannot be replayed onto another event;
 *   - `subject_pubkey` stops a device holding several sub-keys from reusing a
 *     token minted for one subject on another;
 *   - `operation` and `token_version` are the dispatch and version members.
 *
 * The domain tag (`card-authz`) is the separator that stops a payment token and
 * a signing token over coincidentally identical JSON from being interchangeable.
 */
export interface CardAuthzPayload {
  /** Lowercase hex, 8..16 characters, parsed from the SUN message (never `vault:`). */
  readonly card_uid: string;
  /** The NIP-01 event id the gate computed from the signing request. */
  readonly event_hash: string;
  /** The signing request's kind. */
  readonly kind: number;
  /** The only operation this domain carries in v1. */
  readonly operation: 'sign_event';
  /** The key that will sign. */
  readonly subject_pubkey: string;
  /** The SDM read counter, parsed from the SUN message. */
  readonly sun_counter: number;
  /** Must equal the `card-authz` tag version (§8.2). */
  readonly token_version: number;
}

// ---------------------------------------------------------------------------
// 7. The closed member sets
// ---------------------------------------------------------------------------

type MemberRule =
  | { readonly kind: 'uuid'; readonly nullable: boolean }
  | { readonly kind: 'hex64'; readonly nullable: boolean }
  | { readonly kind: 'hex128'; readonly nullable: boolean }
  | { readonly kind: 'iso-timestamp'; readonly nullable: boolean }
  | { readonly kind: 'int'; readonly nullable: boolean }
  | { readonly kind: 'enum'; readonly nullable: boolean; readonly values: readonly string[] }
  | { readonly kind: 'int-array'; readonly nullable: boolean }
  | { readonly kind: 'relay-array'; readonly nullable: boolean }
  | { readonly kind: 'mandate-ref'; readonly nullable: boolean }
  | { readonly kind: 'card-uid'; readonly nullable: boolean }
  | { readonly kind: 'conditions'; readonly nullable: boolean };

const SPAWN_ROLES = ['adult', 'offspring'] as const;
const EVENT_TYPES = ['birth', 'tombstone'] as const;
const TERMINAL_STATUSES = ['expired', 'revoked'] as const;

/**
 * One rule per member. Typing this as `Record<keyof SpawnRowPayload, MemberRule>`
 * makes a missing or an extra member a compile error, so the closed set cannot
 * drift from the interface it is derived from.
 */
const ROW_RULES: Record<keyof SpawnRowPayload, MemberRule> = {
  binding_id: { kind: 'uuid', nullable: true },
  created_at: { kind: 'iso-timestamp', nullable: false },
  delegation_id: { kind: 'uuid', nullable: true },
  event_type: { kind: 'enum', nullable: false, values: EVENT_TYPES },
  group_id: { kind: 'uuid', nullable: false },
  parent_pubkey: { kind: 'hex64', nullable: true },
  role: { kind: 'enum', nullable: true, values: SPAWN_ROLES },
  row_version: { kind: 'int', nullable: false },
  spec_hash: { kind: 'hex64', nullable: true },
  subject_pubkey: { kind: 'hex64', nullable: false },
  terminal_status: { kind: 'enum', nullable: true, values: TERMINAL_STATUSES },
};

const SPEC_RULES: Record<keyof SpawnSpecPayload, MemberRule> = {
  birth_depth: { kind: 'int', nullable: false },
  custody_mode: { kind: 'enum', nullable: false, values: ['remote_signer', 'local_signer', 'nip07'] },
  delegation_allowed_kinds: { kind: 'int-array', nullable: false },
  expires_at: { kind: 'iso-timestamp', nullable: true },
  group_id: { kind: 'uuid', nullable: false },
  parent_binding_id: { kind: 'uuid', nullable: true },
  relay_hints: { kind: 'relay-array', nullable: false },
  role: { kind: 'enum', nullable: false, values: SPAWN_ROLES },
  spec_version: { kind: 'int', nullable: false },
  subject_pubkey: { kind: 'hex64', nullable: false },
};

/**
 * The binding's status vocabulary (`010:156`) and the delegation's (`010:220`).
 * They are different closed sets on purpose: a binding can be suspended
 * reversibly, a delegation cannot (`09` §2.10).
 */
const BINDING_STATUSES = ['active', 'suspended', 'revoked'] as const;
const DELEGATION_STATUSES = ['active', 'revoked', 'expired'] as const;

const AUTHORITY_CREDENTIAL_RULES: Record<keyof AuthorityCredentialPayload, MemberRule> = {
  birth_row_hash: { kind: 'hex64', nullable: true },
  binding_birth_depth: { kind: 'int', nullable: false },
  binding_expires_at: { kind: 'iso-timestamp', nullable: true },
  binding_ref: { kind: 'uuid', nullable: false },
  binding_status: { kind: 'enum', nullable: false, values: BINDING_STATUSES },
  cred_version: { kind: 'int', nullable: false },
  deleg_allowed_kinds: { kind: 'int-array', nullable: true },
  deleg_expires_at: { kind: 'iso-timestamp', nullable: true },
  deleg_ref: { kind: 'uuid', nullable: true },
  deleg_status: { kind: 'enum', nullable: true, values: DELEGATION_STATUSES },
  group_id: { kind: 'uuid', nullable: false },
  issued_at: { kind: 'iso-timestamp', nullable: false },
  issuer_pubkey: { kind: 'hex64', nullable: true },
  issuer_signature: { kind: 'hex128', nullable: true },
  nip26_conditions: { kind: 'conditions', nullable: true },
  nip26_delegator_pubkey: { kind: 'hex64', nullable: true },
  nip26_signature: { kind: 'hex128', nullable: true },
  not_after: { kind: 'iso-timestamp', nullable: false },
  role: { kind: 'enum', nullable: false, values: SPAWN_ROLES },
  seam_anchor: { kind: 'hex64', nullable: true },
  seam_card_ref: { kind: 'card-uid', nullable: true },
  seam_ceremony: { kind: 'hex64', nullable: true },
  seam_circle: { kind: 'hex64', nullable: true },
  seam_share_commitment: { kind: 'hex64', nullable: true },
  spec_hash: { kind: 'hex64', nullable: false },
  subject_pubkey: { kind: 'hex64', nullable: false },
  value_mandate_ref: { kind: 'mandate-ref', nullable: true },
};

const AUTHORITY_COMMITMENT_RULES: Record<keyof AuthorityCommitmentPayload, MemberRule> = {
  binding_expires_at: { kind: 'iso-timestamp', nullable: true },
  binding_ref: { kind: 'uuid', nullable: false },
  binding_status: { kind: 'enum', nullable: false, values: BINDING_STATUSES },
  commit_version: { kind: 'int', nullable: false },
  deleg_allowed_kinds: { kind: 'int-array', nullable: true },
  deleg_expires_at: { kind: 'iso-timestamp', nullable: true },
  deleg_ref: { kind: 'uuid', nullable: true },
  deleg_status: { kind: 'enum', nullable: true, values: DELEGATION_STATUSES },
  group_id: { kind: 'uuid', nullable: false },
  issued_at: { kind: 'iso-timestamp', nullable: false },
  role: { kind: 'enum', nullable: false, values: SPAWN_ROLES },
  subject_pubkey: { kind: 'hex64', nullable: false },
};

/**
 * The seven rules of the card authorisation payload (§7.3). No member is
 * nullable: a value is either present and inside its grammar, or the token
 * cannot be built and the gate refuses.
 */
const CARD_AUTHZ_RULES: Record<keyof CardAuthzPayload, MemberRule> = {
  card_uid: { kind: 'card-uid', nullable: false },
  event_hash: { kind: 'hex64', nullable: false },
  kind: { kind: 'int', nullable: false },
  operation: { kind: 'enum', nullable: false, values: ['sign_event'] },
  subject_pubkey: { kind: 'hex64', nullable: false },
  sun_counter: { kind: 'int', nullable: false },
  token_version: { kind: 'int', nullable: false },
};

/**
 * Ascending by UTF-16 code unit (§8.3 rule 3). Declared rather than relying on
 * `Array.prototype.sort`'s default, so the ordering rule is visible in the code
 * that depends on it.
 */
function compareCodeUnits(a: string, b: string): number {
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}

/**
 * The closed member sets, in canonical emission order. Exported so a verifier can
 * assert set equality against §8.4 in both directions — the K8 test's requirement
 * — rather than trusting this module's own ordering.
 *
 * Frozen: these arrays are the closed set the digest depends on, so a caller that
 * pushed onto one at runtime would silently widen the contract. `se_*` in the
 * database is a CHECK, not a convention; this is the same posture in code.
 */
export const SPAWN_ROW_KEYS: readonly string[] = Object.freeze(
  Object.keys(ROW_RULES).sort(compareCodeUnits),
);

/** The ten spec keys, in canonical emission order (K8). */
export const SPAWN_SPEC_KEYS: readonly string[] = Object.freeze(
  Object.keys(SPEC_RULES).sort(compareCodeUnits),
);

/**
 * The twenty-seven credential keys, in canonical emission order (§8.5).
 *
 * Exported so a verifier can assert set equality against the design in both
 * directions, and so a builder can snapshot exactly the closed set rather than
 * copying whatever the caller handed it.
 */
export const AUTHORITY_CREDENTIAL_KEYS: readonly string[] = Object.freeze(
  Object.keys(AUTHORITY_CREDENTIAL_RULES).sort(compareCodeUnits),
);

/** The twelve commitment keys, in canonical emission order (§3.2 as patched). */
export const AUTHORITY_COMMITMENT_KEYS: readonly string[] = Object.freeze(
  Object.keys(AUTHORITY_COMMITMENT_RULES).sort(compareCodeUnits),
);

/** The seven card authorisation keys, in canonical emission order (§7.3). */
export const CARD_AUTHZ_KEYS: readonly string[] = Object.freeze(
  Object.keys(CARD_AUTHZ_RULES).sort(compareCodeUnits),
);

// ---------------------------------------------------------------------------
// 8. Cross-member rules
// ---------------------------------------------------------------------------

/**
 * The row-shape rules that a per-member grammar cannot express.
 *
 * Source: §8.4's prose ("`spec_hash` is `null` for a tombstone and 64-hex for a
 * birth; `role` is `null` for a tombstone; `terminal_status` is `null` for a
 * birth") together with the three CHECKs the migration enforces — `se_birth_shape`
 * (`015:294-298`), `se_birth_parent_required` (`015:301-303`) and
 * `se_tombstone_shape` (`015:306-310`). Enforcing them here means this module can
 * never hash a row the database would have refused, which is the fail-closed
 * direction; it cannot reject a row the database holds.
 */
function assertRowShape(payload: Readonly<Record<string, unknown>>): void {
  if (payload['event_type'] === 'birth') {
    if (payload['spec_hash'] === null) {
      throw new CanonicalisationError('spec_hash', 'a birth requires a spec_hash');
    }
    if (payload['role'] === null) {
      throw new CanonicalisationError('role', 'a birth requires a role');
    }
    if (payload['terminal_status'] !== null) {
      throw new CanonicalisationError(
        'terminal_status',
        'a birth must not carry a terminal_status; a death is a separate tombstone row',
      );
    }
    if (payload['role'] === 'offspring' && payload['parent_pubkey'] === null) {
      throw new CanonicalisationError(
        'parent_pubkey',
        'an offspring birth requires a parent_pubkey (015 se_birth_parent_required)',
      );
    }
    return;
  }
  if (payload['spec_hash'] !== null) {
    throw new CanonicalisationError('spec_hash', 'a tombstone must not carry a spec_hash');
  }
  if (payload['role'] !== null) {
    throw new CanonicalisationError('role', 'a tombstone must not carry a role');
  }
  if (payload['terminal_status'] === null) {
    throw new CanonicalisationError('terminal_status', 'a tombstone requires a terminal_status');
  }
}

// ---------------------------------------------------------------------------
// 9. Domain dispatch
// ---------------------------------------------------------------------------

interface DomainSchema {
  readonly rules: Readonly<Record<string, MemberRule>>;
  readonly keys: readonly string[];
  readonly versionMember: string;
  readonly crossMember?: (payload: Readonly<Record<string, unknown>>) => void;
}

/**
 * The delegation quartet is all-or-none (`13` §6.1, C-G2c-4).
 *
 * `deleg_ref` non-null iff `deleg_status`, `deleg_allowed_kinds` and
 * `deleg_expires_at` are all non-null; and when non-null the kind list is
 * non-empty. The converse is enforced too: a binding-half credential carries
 * four nulls, never a partial arm. This is a cross-member rule, so no
 * per-member grammar can express it, and an implementation must not be able to
 * skip it by optional chaining.
 */
function assertDelegationQuartet(payload: Readonly<Record<string, unknown>>): void {
  const ref = payload['deleg_ref'];
  if (ref === null) {
    if (payload['deleg_status'] !== null) {
      throw new CanonicalisationError(
        'deleg_status',
        'a null deleg_ref requires deleg_status to be null (the quartet is all-or-none)',
      );
    }
    if (payload['deleg_allowed_kinds'] !== null) {
      throw new CanonicalisationError(
        'deleg_allowed_kinds',
        'a null deleg_ref requires deleg_allowed_kinds to be null (the quartet is all-or-none)',
      );
    }
    if (payload['deleg_expires_at'] !== null) {
      throw new CanonicalisationError(
        'deleg_expires_at',
        'a null deleg_ref requires deleg_expires_at to be null (the quartet is all-or-none)',
      );
    }
    return;
  }
  if (payload['deleg_status'] === null) {
    throw new CanonicalisationError(
      'deleg_status',
      'a non-null deleg_ref requires deleg_status (the quartet is all-or-none)',
    );
  }
  if (payload['deleg_expires_at'] === null) {
    throw new CanonicalisationError(
      'deleg_expires_at',
      'a non-null deleg_ref requires deleg_expires_at (the quartet is all-or-none)',
    );
  }
  const kinds = payload['deleg_allowed_kinds'];
  if (kinds === null) {
    throw new CanonicalisationError(
      'deleg_allowed_kinds',
      'a non-null deleg_ref requires deleg_allowed_kinds (the quartet is all-or-none)',
    );
  }
  if (Array.isArray(kinds) && kinds.length === 0) {
    throw new CanonicalisationError(
      'deleg_allowed_kinds',
      'a delegation-half kind list must not be empty: the empty set is the WIDEST value in the library, not the narrowest (K4)',
    );
  }
}

/**
 * The three all-or-none invariants the credential parser must enforce before any
 * rung is computed (`13` §6.1, C-G2c-4). Each violation is a malformed
 * credential; `self` is not available for a half-arm.
 */
function assertCredentialShape(payload: Readonly<Record<string, unknown>>): void {
  assertDelegationQuartet(payload);

  const issuerPubkey = payload['issuer_pubkey'];
  const issuerSignature = payload['issuer_signature'];
  if ((issuerPubkey === null) !== (issuerSignature === null)) {
    throw new CanonicalisationError(
      'issuer_signature',
      'the issuer arm is all-or-none: issuer_pubkey and issuer_signature are both null or both non-null',
    );
  }

  const nip26Members = [
    payload['nip26_conditions'],
    payload['nip26_delegator_pubkey'],
    payload['nip26_signature'],
  ];
  const nonNull = nip26Members.filter((member) => member !== null).length;
  if (nonNull !== 0 && nonNull !== nip26Members.length) {
    throw new CanonicalisationError(
      'nip26_signature',
      'the NIP-26 arm is all-or-none: nip26_conditions, nip26_delegator_pubkey and nip26_signature are all null or all non-null',
    );
  }
}

/**
 * Typed as a total map over every implemented domain, so adding a domain to
 * `HashedDomain` without a schema is a compile error. Widened immediately to a
 * string-keyed table so the runtime guard against an unknown domain (a JavaScript
 * caller can pass anything) is a real branch rather than dead code.
 */
const SCHEMAS: Readonly<Record<HashedDomain, DomainSchema>> = {
  'spawn-row': {
    rules: ROW_RULES,
    keys: SPAWN_ROW_KEYS,
    versionMember: 'row_version',
    crossMember: assertRowShape,
  },
  'spawn-spec': {
    rules: SPEC_RULES,
    keys: SPAWN_SPEC_KEYS,
    versionMember: 'spec_version',
  },
  'authority-credential': {
    rules: AUTHORITY_CREDENTIAL_RULES,
    keys: AUTHORITY_CREDENTIAL_KEYS,
    versionMember: 'cred_version',
    crossMember: assertCredentialShape,
  },
  'authority-commitment': {
    rules: AUTHORITY_COMMITMENT_RULES,
    keys: AUTHORITY_COMMITMENT_KEYS,
    versionMember: 'commit_version',
    crossMember: assertDelegationQuartet,
  },
  'card-authz': {
    rules: CARD_AUTHZ_RULES,
    keys: CARD_AUTHZ_KEYS,
    versionMember: 'token_version',
  },
};

const SCHEMA_TABLE: Readonly<Record<string, DomainSchema>> = SCHEMAS;

// ---------------------------------------------------------------------------
// 10. Primitive validation
// ---------------------------------------------------------------------------

function quote(value: string): string {
  const serialised = JSON.stringify(value);
  if (serialised === undefined) {
    throw new CanonicalisationError('$', 'internal: string serialisation failed');
  }
  return serialised;
}

/**
 * A non-negative safe integer.
 *
 * Non-negative because the only integer members in these two domains are a depth,
 * two version numbers and a kind list, and because `decimal(version)` in §8.2
 * cannot render a sign without making the tag ambiguous.
 *
 * `-0` is a safe integer and normalises to `0` (§8.3 rule 5, G2's §4.1 residual:
 * a canonicaliser that emitted `-0` would diverge). `Object.is` is the only test
 * that distinguishes it from `0`; `JSON.stringify(-0)` already yields `"0"`, and
 * the explicit normalisation makes the rule independent of that.
 */
function requireInteger(value: unknown, path: string): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value)) {
    throw new CanonicalisationError(path, 'must be a safe integer');
  }
  if (value < 0) {
    throw new CanonicalisationError(path, 'must not be negative');
  }
  return Object.is(value, -0) ? 0 : value;
}

/** A non-negative safe integer, rendered as its exact decimal (§8.2 `decimal`). */
function requireVersion(value: unknown, path: string): string {
  return String(requireInteger(value, path));
}

function requireString(value: unknown, path: string): string {
  if (typeof value !== 'string') {
    throw new CanonicalisationError(path, 'must be a string');
  }
  return value;
}

function requirePattern(value: unknown, pattern: RegExp, path: string, description: string): string {
  const text = requireString(value, path);
  if (!pattern.test(text)) {
    throw new CanonicalisationError(path, `must be ${description}`);
  }
  return text;
}

function requireEnum(value: unknown, values: readonly string[], path: string): string {
  const text = requireString(value, path);
  if (!values.includes(text)) {
    throw new CanonicalisationError(path, `must be one of ${values.join(' | ')}`);
  }
  return text;
}

function requireArray(value: unknown, path: string): readonly unknown[] {
  if (!Array.isArray(value)) {
    throw new CanonicalisationError(path, 'must be an array');
  }
  return value;
}

// ---------------------------------------------------------------------------
// 11. Member serialisation
// ---------------------------------------------------------------------------

function serialiseMember(rule: MemberRule, value: unknown, path: string): string {
  if (value === undefined) {
    throw new CanonicalisationError(
      path,
      'undefined is not a value in this domain; absence is a parse failure and null is written as null',
    );
  }
  if (value === null) {
    if (!rule.nullable) {
      throw new CanonicalisationError(path, 'null is outside this member\'s domain');
    }
    return 'null';
  }
  switch (rule.kind) {
    case 'uuid':
      return quote(requirePattern(value, UUID_SHAPE, path, 'a lowercase UUID'));
    case 'hex64':
      return quote(requirePattern(value, HEX64_SHAPE, path, '64 lowercase hex characters'));
    case 'hex128':
      return quote(
        requirePattern(value, HEX128_SHAPE, path, '128 lowercase hex characters (a 64-byte signature)'),
      );
    case 'iso-timestamp':
      return quote(
        requirePattern(value, ISO_UTC_MILLIS, path, 'an ISO-8601 UTC timestamp with milliseconds'),
      );
    case 'int':
      return String(requireInteger(value, path));
    case 'enum':
      return quote(requireEnum(value, rule.values, path));
    case 'int-array': {
      // Rule 6: sorted ascending numerically before emission; duplicates preserved.
      const entries = requireArray(value, path);
      const integers = entries.map((entry, index) => requireInteger(entry, `${path}[${index}]`));
      integers.sort((a, b) => a - b);
      return `[${integers.map((entry) => String(entry)).join(',')}]`;
    }
    case 'relay-array': {
      // Rule 6: sorted ascending by UTF-16 code unit before emission; duplicates preserved.
      const entries = requireArray(value, path);
      const relays = entries.map((entry, index) =>
        requirePattern(entry, RELAY_URL, `${path}[${index}]`, 'a wss:// relay URL of printable ASCII'),
      );
      relays.sort(compareCodeUnits);
      return `[${relays.map(quote).join(',')}]`;
    }
    case 'mandate-ref':
      return quote(requirePattern(value, MANDATE_REF_SHAPE, path, 'a mandate reference'));
    case 'card-uid':
      return quote(requirePattern(value, CARD_UID_SHAPE, path, 'a card UID (8-16 lowercase hex)'));
    case 'conditions':
      return quote(
        requirePattern(
          value,
          CONDITIONS_SHAPE,
          path,
          'a NIP-26 conditions string of kind=/created_at</created_at> terms',
        ),
      );
  }
}

// ---------------------------------------------------------------------------
// 12. The canonicaliser
// ---------------------------------------------------------------------------

/** Canonical bytes plus the version the domain tag must carry (§8.2). */
export interface CanonicalDomainPayload {
  /** `canonical_json(payload)` — no whitespace, no trailing newline, no BOM. */
  readonly canonical: string;
  /**
   * The value of the domain's version member. A caller builds the tag from this
   * value, so the §8.2 rule "the tag's version must equal the payload's version
   * member" holds by construction rather than by a comparison that could be
   * skipped.
   */
  readonly version: number;
}

/**
 * Validate `payload` against `domain`'s closed set and return its canonical bytes
 * and version.
 *
 * @throws {CanonicalisationError} on a missing member, an unknown member, a
 *         value outside the member's grammar, or a broken cross-member rule
 */
export function canonicalPayload(domain: HashedDomain, payload: unknown): CanonicalDomainPayload {
  const schema = SCHEMA_TABLE[domain];
  if (schema === undefined) {
    throw new CanonicalisationError('$', `unknown canonicalisation domain: ${String(domain)}`);
  }
  if (typeof payload !== 'object' || payload === null || Array.isArray(payload)) {
    throw new CanonicalisationError('$', 'payload must be a JSON object');
  }
  const record = payload as Readonly<Record<string, unknown>>;

  // Rule 1: every member of the closed set is present. Absence is not null.
  // Each value is read exactly once, into `values`; serialisation and the version
  // read below both use that snapshot. A second read of the caller's object could
  // differ from the first if it carried a getter, which would let the bytes and
  // the tag version describe different values.
  const values: Record<string, unknown> = {};
  for (const key of schema.keys) {
    if (!Object.prototype.hasOwnProperty.call(record, key)) {
      throw new CanonicalisationError(key, 'member is absent; absence is not null');
    }
    values[key] = record[key];
  }
  // Rule 2: no member outside the closed set.
  for (const key of Object.keys(record)) {
    if (!Object.prototype.hasOwnProperty.call(schema.rules, key)) {
      throw new CanonicalisationError(key, 'member is outside this domain\'s closed set');
    }
  }

  // Rule 3: keys in ascending order by UTF-16 code unit, which is the order of
  // `schema.keys` (a sorted `Object.keys` of the rule table).
  const members = schema.keys.map((key) => {
    const rule = schema.rules[key]!;
    return `"${key}":${serialiseMember(rule, values[key], key)}`;
  });

  schema.crossMember?.(values);

  const versionValue = values[schema.versionMember];
  if (typeof versionValue !== 'number') {
    // Unreachable after member serialisation; kept so the narrowing below is
    // explicit rather than asserted.
    throw new CanonicalisationError(schema.versionMember, 'must be a safe integer');
  }
  const version = Object.is(versionValue, -0) ? 0 : versionValue;

  // Rule 7: no whitespace, no trailing newline, no BOM. Rule 8: strings are
  // emitted by `JSON.stringify`, which is RFC 8785 §3.2.2.2 for every character
  // the published grammars admit. (§8.3 rule 8 says no grammar admits `"` or `\`;
  // `spec.relay_hints`' `[\x21-\x7E]` class does admit both, so escaping is
  // implemented here rather than assumed unnecessary. It is injective either
  // way, which is what the digest depends on.)
  return { canonical: `{${members.join(',')}}`, version };
}

/**
 * `canonical_json(payload)` for a domain, as a string.
 *
 * The named export §11.2 specifies. A caller that also needs the tag version
 * (every digest composition does) should call {@link canonicalPayload} so it
 * reads the validated value rather than re-deriving it.
 */
export function canonicalJson(domain: HashedDomain, payload: unknown): string {
  return canonicalPayload(domain, payload).canonical;
}

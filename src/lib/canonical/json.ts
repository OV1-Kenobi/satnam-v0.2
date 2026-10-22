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
 * packages (the credential verifier and the card authorisation gate); only the
 * two spawn domains are implemented in this slice, and {@link canonicalJson}
 * accepts only those two by type.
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
 * Note for a reader comparing this with `../bots/binding-payload`: that module
 * validates operator *input* with a lenient case-insensitive pattern before the
 * server normalises it. This grammar hashes *stored* values and is the
 * published one; it is not narrowed or widened to match the other.
 */
const RELAY_URL = /^wss:\/\/[\x21-\x7E]{1,2048}$/;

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
// 7. The closed member sets
// ---------------------------------------------------------------------------

type MemberRule =
  | { readonly kind: 'uuid'; readonly nullable: boolean }
  | { readonly kind: 'hex64'; readonly nullable: boolean }
  | { readonly kind: 'iso-timestamp'; readonly nullable: boolean }
  | { readonly kind: 'int'; readonly nullable: boolean }
  | { readonly kind: 'enum'; readonly nullable: boolean; readonly values: readonly string[] }
  | { readonly kind: 'int-array'; readonly nullable: boolean }
  | { readonly kind: 'relay-array'; readonly nullable: boolean };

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
 * Typed as a total map over the two spawn domains, so adding a domain to
 * `SpawnDomain` without a schema is a compile error. Widened immediately to a
 * string-keyed table so the runtime guard against an unknown domain (a JavaScript
 * caller can pass anything) is a real branch rather than dead code.
 */
const SCHEMAS: Readonly<Record<SpawnDomain, DomainSchema>> = {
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
export function canonicalPayload(domain: SpawnDomain, payload: unknown): CanonicalDomainPayload {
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
export function canonicalJson(domain: SpawnDomain, payload: unknown): string {
  return canonicalPayload(domain, payload).canonical;
}

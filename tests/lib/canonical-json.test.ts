/**
 * @file canonical-json.test.ts
 * @description Unit tests for `src/lib/canonical/json.ts` — the single
 * canonicaliser for every payload this repository hashes.
 *
 * Design references: `09-design-final-engineering-lead.md` §8.1–§8.4 (JCS after a
 * declared array pre-normalisation; the five domain tags; the per-member
 * grammars; the closed sets), `13-design-patch-engineering-lead.md` §9
 * (SEC-G2-BM-46(a)+(b)+(c): always-twelve keys, the `renderTimestamp` rule and
 * its two vectors, the genesis sentinel stated as bytes), and K8 (the spec's
 * closed ten-key set must be asserted in both directions).
 *
 * The tests are grouped by the rule they pin:
 *   1. domain tags and domain separation (§8.2)
 *   2. canonical emission: key order, exact bytes, no whitespace (§8.3 3, 7, 8)
 *   3. the closed sets: absence, null, unknown keys (§8.3 1, 2)
 *   4. array pre-normalisation (§8.3 6, §8.1)
 *   5. grammars: relay URLs (K7), UUIDs, hex, enums (§8.3)
 *   6. integers and `-0` (§8.3 4, 5)
 *   7. row-shape cross-member rules (§8.4 + `015` CHECKs)
 *   8. `renderTimestamp` (patch rule 9)
 */

import { describe, it, expect } from 'vitest';
import { sha256 } from '@noble/hashes/sha256';
import { bytesToHex, utf8ToBytes } from '@noble/hashes/utils';

import {
  DOMAIN_NAMES,
  SPAWN_ROW_KEYS,
  SPAWN_SPEC_KEYS,
  CanonicalisationError,
  canonicalJson,
  canonicalPayload,
  domainTag,
  isIsoUtcMillis,
  renderTimestamp,
} from '../../src/lib/canonical/json.js';

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const GROUP_ID = '11111111-2222-3333-4444-555555555555';
const BINDING_ID = 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';
const DELEGATION_ID = 'cccccccc-dddd-eeee-ffff-000000000000';
const SUBJECT_PUBKEY = 'b'.repeat(64);
const PARENT_PUBKEY = 'd'.repeat(64);
const SPEC_HASH = '9f'.repeat(32);

function spec(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    birth_depth: 0,
    custody_mode: 'local_signer',
    delegation_allowed_kinds: [1, 4, 42],
    expires_at: '2027-10-21T00:00:00.000Z',
    group_id: GROUP_ID,
    parent_binding_id: null,
    relay_hints: [],
    role: 'adult',
    spec_version: 1,
    subject_pubkey: SUBJECT_PUBKEY,
    ...overrides,
  };
}

function row(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    binding_id: BINDING_ID,
    created_at: '2026-10-21T09:14:22.431Z',
    delegation_id: null,
    event_type: 'birth',
    group_id: GROUP_ID,
    parent_pubkey: null,
    role: 'adult',
    row_version: 1,
    spec_hash: SPEC_HASH,
    subject_pubkey: SUBJECT_PUBKEY,
    terminal_status: null,
    ...overrides,
  };
}

const decode = (bytes: Uint8Array): string => new TextDecoder().decode(bytes);

// ---------------------------------------------------------------------------
// 1. Domain tags and domain separation (§8.2)
// ---------------------------------------------------------------------------

describe('domainTag (§8.2)', () => {
  it('is ascii("satnam:" + name + ":" + decimal(version)) followed by 0x00', () => {
    const tag = domainTag('spawn-row', 1);
    expect(decode(tag)).toBe('satnam:spawn-row:1\u0000');
    expect(tag.length).toBe('satnam:spawn-row:1'.length + 1);
    expect(tag[tag.length - 1]).toBe(0x00);

    expect(decode(domainTag('spawn-spec', 1))).toBe('satnam:spawn-spec:1\u0000');
  });

  it('renders the version as a decimal integer with no padding or separator', () => {
    expect(decode(domainTag('spawn-row', 7))).toBe('satnam:spawn-row:7\u0000');
    expect(decode(domainTag('spawn-row', 10))).toBe('satnam:spawn-row:10\u0000');
    // -0 is a safe integer and decimal(-0) is "0" (§8.3 rule 5).
    expect(decode(domainTag('spawn-row', -0))).toBe('satnam:spawn-row:0\u0000');
  });

  it('refuses a version that decimal() cannot render unambiguously', () => {
    expect(() => domainTag('spawn-row', -1)).toThrow(CanonicalisationError);
    expect(() => domainTag('spawn-row', 1.5)).toThrow(CanonicalisationError);
    expect(() => domainTag('spawn-row', Number.NaN)).toThrow(CanonicalisationError);
    expect(() => domainTag('spawn-row', Number.MAX_SAFE_INTEGER + 1)).toThrow(
      CanonicalisationError,
    );
  });

  it('publishes five distinct domain names, and the NUL terminator keeps prefixes apart', () => {
    expect(DOMAIN_NAMES.length).toBe(5);
    const tags = DOMAIN_NAMES.map((name) => decode(domainTag(name, 1)));
    expect(new Set(tags).size).toBe(5);
    // "spawn-row" is not a prefix of "spawn-spec", but the terminator is what
    // makes prefix-collision impossible in general; assert the boundary byte.
    for (const tag of tags) expect(tag.endsWith('\u0000')).toBe(true);
  });

  it('separates the row digest from the spec digest for identical canonical bytes', () => {
    // The point of §8.2: a tag is the dispatch key, so the same payload under two
    // domains cannot yield the same digest. Computed here with the published tag
    // bytes so the assertion does not depend on this module's own digests.
    const bytes = utf8ToBytes('{"x":1}');
    const rowDigest = bytesToHex(sha256(new Uint8Array([...domainTag('spawn-row', 1), ...bytes])));
    const specDigest = bytesToHex(sha256(new Uint8Array([...domainTag('spawn-spec', 1), ...bytes])));
    expect(rowDigest).not.toBe(specDigest);
  });

  it('refuses an unknown domain name at runtime', () => {
    expect(() => domainTag('spawn-nope' as never, 1)).toThrow(CanonicalisationError);
  });
});

// ---------------------------------------------------------------------------
// 2. Canonical emission (§8.3 rules 3, 7, 8)
// ---------------------------------------------------------------------------

describe('canonicalJson emission (§8.3)', () => {
  it('emits the §8.4 spec example byte for byte', () => {
    expect(canonicalJson('spawn-spec', spec())).toBe(
      '{"birth_depth":0,"custody_mode":"local_signer",' +
        '"delegation_allowed_kinds":[1,4,42],' +
        '"expires_at":"2027-10-21T00:00:00.000Z",' +
        `"group_id":"${GROUP_ID}",` +
        '"parent_binding_id":null,' +
        '"relay_hints":[],' +
        '"role":"adult",' +
        '"spec_version":1,' +
        `"subject_pubkey":"${SUBJECT_PUBKEY}"}`,
    );
  });

  it('emits the §8.4 row example byte for byte', () => {
    expect(canonicalJson('spawn-row', row())).toBe(
      `{"binding_id":"${BINDING_ID}",` +
        '"created_at":"2026-10-21T09:14:22.431Z",' +
        '"delegation_id":null,' +
        '"event_type":"birth",' +
        `"group_id":"${GROUP_ID}",` +
        '"parent_pubkey":null,' +
        '"role":"adult",' +
        '"row_version":1,' +
        `"spec_hash":"${SPEC_HASH}",` +
        `"subject_pubkey":"${SUBJECT_PUBKEY}",` +
        '"terminal_status":null}',
    );
  });

  it('orders keys ascending by UTF-16 code unit and emits no whitespace', () => {
    const canonical = canonicalJson('spawn-row', row());
    const keys = [...canonical.matchAll(/"([a-z_]+)":/g)].map((match) => match[1]);
    expect(keys).toEqual([...keys].sort());
    expect(keys).toEqual([...SPAWN_ROW_KEYS]);
    expect(canonical).not.toMatch(/\s/);
    expect(canonical.startsWith('{')).toBe(true);
    expect(canonical.endsWith('}')).toBe(true);
  });

  it('exposes the closed key sets in canonical order (K8 both directions)', () => {
    expect([...SPAWN_SPEC_KEYS]).toEqual([
      'birth_depth',
      'custody_mode',
      'delegation_allowed_kinds',
      'expires_at',
      'group_id',
      'parent_binding_id',
      'relay_hints',
      'role',
      'spec_version',
      'subject_pubkey',
    ]);
    expect([...SPAWN_ROW_KEYS]).toEqual([
      'binding_id',
      'created_at',
      'delegation_id',
      'event_type',
      'group_id',
      'parent_pubkey',
      'role',
      'row_version',
      'spec_hash',
      'subject_pubkey',
      'terminal_status',
    ]);
  });

  it('returns the validated version member so the tag cannot disagree with it', () => {
    expect(canonicalPayload('spawn-spec', spec()).version).toBe(1);
    expect(canonicalPayload('spawn-spec', spec({ spec_version: 2 })).version).toBe(2);
    expect(canonicalPayload('spawn-row', row({ row_version: 3 })).version).toBe(3);
  });
});

// ---------------------------------------------------------------------------
// 3. The closed sets (§8.3 rules 1, 2)
// ---------------------------------------------------------------------------

describe('closed sets (§8.3 rules 1 and 2)', () => {
  it('emits null as null and refuses absence', () => {
    expect(canonicalJson('spawn-spec', spec({ expires_at: null }))).toContain('"expires_at":null');

    const missing = spec();
    delete missing['expires_at'];
    expect(() => canonicalJson('spawn-spec', missing)).toThrow(/expires_at: member is absent/);
  });

  it('refuses an explicit undefined rather than dropping it', () => {
    expect(() => canonicalJson('spawn-spec', spec({ expires_at: undefined }))).toThrow(
      /expires_at: undefined is not a value/,
    );
  });

  it('refuses an unknown key in the spec (K8)', () => {
    expect(() => canonicalJson('spawn-spec', spec({ surprise: 1 }))).toThrow(
      /surprise: member is outside this domain's closed set/,
    );
  });

  it('refuses an unknown key in the row', () => {
    expect(() => canonicalJson('spawn-row', row({ seq: 7 }))).toThrow(
      /seq: member is outside this domain's closed set/,
    );
    expect(() => canonicalJson('spawn-row', row({ prev_hash: '0'.repeat(64) }))).toThrow(
      /prev_hash: member is outside this domain's closed set/,
    );
  });

  it('refuses a non-object payload and an unknown domain', () => {
    expect(() => canonicalJson('spawn-spec', null)).toThrow(/payload must be a JSON object/);
    expect(() => canonicalJson('spawn-spec', [])).toThrow(/payload must be a JSON object/);
    expect(() => canonicalJson('spawn-spec', 'x')).toThrow(/payload must be a JSON object/);
    // The exemplar is a name outside the published five. It was
    // 'authority-credential' while only the two spawn domains had schemas; that
    // domain now has one (WP-E), so the assertion keeps its meaning by naming a
    // name that is genuinely unlisted rather than weakening the check. It is
    // deliberately NOT 'card-authz': that domain is merely unimplemented, and a
    // test pinned to it would become a trap for the work package that adds it.
    expect(() => canonicalJson('spawn-unlisted' as never, spec())).toThrow(
      /unknown canonicalisation domain/,
    );
  });
});

// ---------------------------------------------------------------------------
// 4. Array pre-normalisation (§8.3 rule 6, §8.1)
// ---------------------------------------------------------------------------

describe('array pre-normalisation (§8.3 rule 6)', () => {
  it('produces the digest of the sorted form for an unsorted input', () => {
    const unsorted = canonicalJson('spawn-spec', spec({ delegation_allowed_kinds: [42, 1, 4] }));
    const sorted = canonicalJson('spawn-spec', spec({ delegation_allowed_kinds: [1, 4, 42] }));
    expect(unsorted).toBe(sorted);
  });

  it('sorts relay hints ascending by UTF-16 code unit', () => {
    const unsorted = canonicalJson(
      'spawn-spec',
      spec({ relay_hints: ['wss://relay-b.example', 'wss://relay-a.example'] }),
    );
    const sorted = canonicalJson(
      'spawn-spec',
      spec({ relay_hints: ['wss://relay-a.example', 'wss://relay-b.example'] }),
    );
    expect(unsorted).toBe(sorted);
    expect(unsorted).toContain(
      '"relay_hints":["wss://relay-a.example","wss://relay-b.example"]',
    );
  });

  it('preserves duplicates rather than deduplicating', () => {
    const withDuplicates = canonicalJson(
      'spawn-spec',
      spec({ delegation_allowed_kinds: [4, 1, 1] }),
    );
    const withoutDuplicates = canonicalJson(
      'spawn-spec',
      spec({ delegation_allowed_kinds: [1, 4] }),
    );
    expect(withDuplicates).toContain('"delegation_allowed_kinds":[1,1,4]');
    expect(withDuplicates).not.toBe(withoutDuplicates);
  });

  it('accepts an empty kind list (no delegation existed at birth)', () => {
    expect(canonicalJson('spawn-spec', spec({ delegation_allowed_kinds: [] }))).toContain(
      '"delegation_allowed_kinds":[]',
    );
  });
});

// ---------------------------------------------------------------------------
// 5. Grammars (§8.3; relay corrected by K7)
// ---------------------------------------------------------------------------

describe('the relay-URL grammar (§8.3; K7)', () => {
  it('accepts wss://relay.example/path?x=1', () => {
    const canonical = canonicalJson(
      'spawn-spec',
      spec({ relay_hints: ['wss://relay.example/path?x=1'] }),
    );
    expect(canonical).toContain('"relay_hints":["wss://relay.example/path?x=1"]');
  });

  it('accepts the full printable-ASCII range after the scheme', () => {
    for (const url of [
      'wss://relay.example/',
      'wss://relay.example/#anchor',
      'wss://relay.example/~user/%20space',
      'wss://127.0.0.1:7777/',
    ]) {
      expect(() => canonicalJson('spawn-spec', spec({ relay_hints: [url] }))).not.toThrow();
    }
  });

  it('rejects an upper-case scheme (the grammar is case-sensitive)', () => {
    expect(() => canonicalJson('spawn-spec', spec({ relay_hints: ['WSS://relay.example'] }))).toThrow(
      /relay_hints\[0\]: must be a wss:\/\/ relay URL/,
    );
  });

  it('rejects a C0 control character that the old [^\\s] class admitted', () => {
    expect(() =>
      canonicalJson('spawn-spec', spec({ relay_hints: ['wss://relay.example/\u0001'] })),
    ).toThrow(/relay_hints\[0\]/);
    expect(() =>
      canonicalJson('spawn-spec', spec({ relay_hints: ['wss://relay.example/\u0000'] })),
    ).toThrow(/relay_hints\[0\]/);
    expect(() =>
      canonicalJson('spawn-spec', spec({ relay_hints: ['wss://relay.example/\u007F'] })),
    ).toThrow(/relay_hints\[0\]/);
  });

  it('rejects a space and a non-wss scheme', () => {
    expect(() =>
      canonicalJson('spawn-spec', spec({ relay_hints: ['wss://relay.example/a b'] })),
    ).toThrow(/relay_hints\[0\]/);
    expect(() =>
      canonicalJson('spawn-spec', spec({ relay_hints: ['ws://relay.example'] })),
    ).toThrow(/relay_hints\[0\]/);
    expect(() =>
      canonicalJson('spawn-spec', spec({ relay_hints: ['https://relay.example'] })),
    ).toThrow(/relay_hints\[0\]/);
  });

  it('escapes " and \\ so two different relay strings cannot share canonical bytes', () => {
    // §8.3 rule 8 states that no grammar admits `"` or `\`; the relay class
    // [\x21-\x7E] admits both. Escaping is therefore implemented, not assumed
    // away, and it must be injective or the digest would collide.
    const oneBackslash = canonicalJson(
      'spawn-spec',
      spec({ relay_hints: ['wss://relay.example/a\\b'] }),
    );
    const twoBackslashes = canonicalJson(
      'spawn-spec',
      spec({ relay_hints: ['wss://relay.example/a\\\\b'] }),
    );
    expect(oneBackslash).toContain('"wss://relay.example/a\\\\b"');
    expect(oneBackslash).not.toBe(twoBackslashes);

    const quote = canonicalJson(
      'spawn-spec',
      spec({ relay_hints: ['wss://relay.example/a"b'] }),
    );
    expect(quote).toContain('\\"');
    expect(quote).not.toBe(oneBackslash);
  });
});

describe('the remaining grammars (§8.3)', () => {
  it('rejects a UUID with an upper-case character (the grammar has no i flag)', () => {
    expect(() =>
      canonicalJson('spawn-row', row({ binding_id: 'AAAAAAAA-BBBB-CCCC-DDDD-EEEEEEEEEEEE' })),
    ).toThrow(/binding_id: must be a lowercase UUID/);
  });

  it('rejects a UUID of the wrong shape', () => {
    expect(() => canonicalJson('spawn-row', row({ group_id: 'not-a-uuid' }))).toThrow(/group_id/);
  });

  it('rejects a 63-character pubkey and a non-hex character', () => {
    expect(() =>
      canonicalJson('spawn-row', row({ subject_pubkey: 'b'.repeat(63) })),
    ).toThrow(/subject_pubkey/);
    expect(() =>
      canonicalJson('spawn-row', row({ parent_pubkey: 'g'.repeat(64) })),
    ).toThrow(/parent_pubkey/);
  });

  it('rejects a timestamp that is not ISO-8601 UTC with exactly three fractional digits', () => {
    for (const createdAt of [
      '2026-10-21T09:14:22Z',
      '2026-10-21T09:14:22.43Z',
      '2026-10-21T09:14:22.4311Z',
      '2026-10-21T09:14:22.431+00:00',
      '2026-10-21 09:14:22.431Z',
    ]) {
      expect(() => canonicalJson('spawn-row', row({ created_at: createdAt }))).toThrow(
        /created_at/,
      );
    }
  });

  it('recognises the strict timestamp grammar with isIsoUtcMillis', () => {
    expect(isIsoUtcMillis('2026-10-21T09:14:22.431Z')).toBe(true);
    expect(isIsoUtcMillis('2026-10-21T09:14:22.43Z')).toBe(false);
    expect(isIsoUtcMillis('2026-10-21T09:14:22Z')).toBe(false);
    expect(isIsoUtcMillis(1234)).toBe(false);
  });

  it('refuses an enum value outside the closed set', () => {
    expect(() => canonicalJson('spawn-row', row({ event_type: 'rebirth' }))).toThrow(/event_type/);
    expect(() => canonicalJson('spawn-row', row({ role: 'guardian' }))).toThrow(/role/);
    // K3: 'suspended' is not a terminal status.
    expect(() =>
      canonicalJson(
        'spawn-row',
        row({ event_type: 'tombstone', role: null, spec_hash: null, terminal_status: 'suspended' }),
      ),
    ).toThrow(/terminal_status/);
    expect(() => canonicalJson('spawn-spec', spec({ custody_mode: 'hardware' }))).toThrow(
      /custody_mode/,
    );
  });
});

// ---------------------------------------------------------------------------
// 6. Integers and -0 (§8.3 rules 4 and 5)
// ---------------------------------------------------------------------------

describe('integers and -0 (§8.3 rules 4 and 5)', () => {
  it('normalises -0 to 0 rather than diverging', () => {
    expect(canonicalJson('spawn-spec', spec({ birth_depth: -0 }))).toBe(
      canonicalJson('spawn-spec', spec({ birth_depth: 0 })),
    );
    expect(canonicalJson('spawn-spec', spec({ birth_depth: -0 }))).toContain('"birth_depth":0');
    expect(canonicalJson('spawn-spec', spec({ birth_depth: -0 }))).not.toContain('-0');
  });

  it('normalises -0 inside an integer array', () => {
    expect(
      canonicalJson('spawn-spec', spec({ delegation_allowed_kinds: [-0, 4, 1] })),
    ).toContain('"delegation_allowed_kinds":[0,1,4]');
  });

  it('refuses a float, a numeric string and a negative integer', () => {
    expect(() => canonicalJson('spawn-spec', spec({ birth_depth: 1.5 }))).toThrow(
      /birth_depth: must be a safe integer/,
    );
    expect(() => canonicalJson('spawn-spec', spec({ birth_depth: '1' }))).toThrow(
      /birth_depth: must be a safe integer/,
    );
    expect(() => canonicalJson('spawn-spec', spec({ birth_depth: -1 }))).toThrow(
      /birth_depth: must not be negative/,
    );
    expect(() =>
      canonicalJson('spawn-spec', spec({ delegation_allowed_kinds: [1, -4] })),
    ).toThrow(/delegation_allowed_kinds\[1\]: must not be negative/);
  });
});

// ---------------------------------------------------------------------------
// 7. Row-shape cross-member rules (§8.4 + the 015 CHECKs)
// ---------------------------------------------------------------------------

describe('row-shape cross-member rules (§8.4; 015 se_birth_shape / se_tombstone_shape)', () => {
  it('refuses a birth with no spec_hash', () => {
    expect(() => canonicalJson('spawn-row', row({ spec_hash: null }))).toThrow(
      /spec_hash: a birth requires a spec_hash/,
    );
  });

  it('refuses a birth with no role', () => {
    expect(() => canonicalJson('spawn-row', row({ role: null }))).toThrow(
      /role: a birth requires a role/,
    );
  });

  it('refuses a birth carrying a terminal_status', () => {
    expect(() => canonicalJson('spawn-row', row({ terminal_status: 'expired' }))).toThrow(
      /terminal_status: a birth must not carry a terminal_status/,
    );
  });

  it('refuses an offspring birth with no parent_pubkey (015 se_birth_parent_required)', () => {
    expect(() => canonicalJson('spawn-row', row({ role: 'offspring' }))).toThrow(
      /parent_pubkey: an offspring birth requires a parent_pubkey/,
    );
    expect(() =>
      canonicalJson(
        'spawn-row',
        row({ role: 'offspring', parent_pubkey: PARENT_PUBKEY }),
      ),
    ).not.toThrow();
  });

  it('refuses a tombstone carrying a spec_hash, a role, or no terminal_status', () => {
    const tombstone = {
      event_type: 'tombstone',
      role: null,
      spec_hash: null,
      terminal_status: 'expired',
    } as const;

    expect(() => canonicalJson('spawn-row', row({ ...tombstone }))).not.toThrow();
    expect(() => canonicalJson('spawn-row', row({ ...tombstone, spec_hash: SPEC_HASH }))).toThrow(
      /a tombstone must not carry a spec_hash/,
    );
    expect(() => canonicalJson('spawn-row', row({ ...tombstone, role: 'adult' }))).toThrow(
      /a tombstone must not carry a role/,
    );
    expect(() =>
      canonicalJson('spawn-row', row({ ...tombstone, terminal_status: null })),
    ).toThrow(/a tombstone requires a terminal_status/);
  });

  it('admits a null binding_id, which the column and the adopted enumeration permit', () => {
    expect(canonicalJson('spawn-row', row({ binding_id: null }))).toContain('"binding_id":null');
  });
});

// ---------------------------------------------------------------------------
// 8. renderTimestamp (patch §9 SEC-G2-BM-46(b), design §8.3 rule 9)
// ---------------------------------------------------------------------------

describe('renderTimestamp (§8.3 rule 9)', () => {
  it('pins the two published vectors', () => {
    expect(renderTimestamp('2026-10-21T09:14:22.431123+00:00')).toBe(
      '2026-10-21T09:14:22.431Z',
    );
    expect(renderTimestamp('2026-10-21T09:14:22+00:00')).toBe('2026-10-21T09:14:22.000Z');
  });

  it('truncates rather than rounds the fraction, and right-pads a short one', () => {
    expect(renderTimestamp('2026-10-21T09:14:22.431999Z')).toBe('2026-10-21T09:14:22.431Z');
    expect(renderTimestamp('2026-10-21T09:14:22.4Z')).toBe('2026-10-21T09:14:22.400Z');
    expect(renderTimestamp('2026-10-21T09:14:22.000000001Z')).toBe(
      '2026-10-21T09:14:22.000Z',
    );
  });

  it('converts an offset to UTC', () => {
    expect(renderTimestamp('2026-10-21T11:14:22.431+02:00')).toBe('2026-10-21T09:14:22.431Z');
    expect(renderTimestamp('2026-10-21T04:14:22.431-05:00')).toBe('2026-10-21T09:14:22.431Z');
    // Crossing a day boundary must move the date, not just the clock.
    expect(renderTimestamp('2026-10-21T00:30:00.000+01:00')).toBe('2026-10-20T23:30:00.000Z');
  });

  it('is idempotent on its own output', () => {
    const once = renderTimestamp('2026-10-21T09:14:22.431123+00:00');
    expect(renderTimestamp(once)).toBe(once);
  });

  it('refuses a value outside the rendering grammar', () => {
    for (const value of [
      '2026-10-21',
      '2026-10-21T09:14:22.431',
      '2026-10-21T09:14:22.4311234567Z',
      '2026-10-21 09:14:22.431Z',
      'not-a-timestamp',
      '',
    ]) {
      expect(() => renderTimestamp(value)).toThrow(CanonicalisationError);
    }
  });

  it('refuses a date that does not exist rather than rolling it forward', () => {
    expect(() => renderTimestamp('2026-02-30T00:00:00.000Z')).toThrow(
      /not a real calendar date\/time/,
    );
    expect(() => renderTimestamp('2026-13-01T00:00:00.000Z')).toThrow(CanonicalisationError);
    expect(() => renderTimestamp('2026-10-21T24:00:00.000Z')).toThrow(CanonicalisationError);
  });

  it('refuses an offset that is not an HH:MM time field', () => {
    expect(() => renderTimestamp('2026-10-21T09:14:22.431+24:00')).toThrow(/not a UTC offset/);
    expect(() => renderTimestamp('2026-10-21T09:14:22.431+02:60')).toThrow(/not a UTC offset/);
  });

  it('refuses an instant that would fall outside years 0000-9999 once shifted', () => {
    expect(() => renderTimestamp('0000-01-01T00:00:00.000+14:00')).toThrow(
      /outside years 0000-9999/,
    );
  });
});

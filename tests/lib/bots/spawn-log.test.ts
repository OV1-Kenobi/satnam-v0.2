/**
 * @file spawn-log.test.ts
 * @description Unit tests for `src/lib/bots/spawn-log.ts` — the digest
 * compositions, the connectedness verifier and the birth-proof export.
 *
 * Design references: `09-design-final-engineering-lead.md` §8.4 (the two
 * formulas and the eleven/two x ten member sets), §8.6 (what each digest covers),
 * §10 C11 (the three connectedness assertions) and K1 (the two tests that make
 * the chain commitment provable rather than declared), as amended by
 * `13-design-patch-engineering-lead.md` §9 (SEC-G2-BM-46(c): the genesis
 * sentinel stated as bytes).
 *
 * The tests are grouped by the property they pin:
 *   1. the published member sets and the sentinel
 *   2. `spec_hash` and its round trip through the stored `spec`
 *   3. `row_hash`: the exact composition, `prev_hash` inside it, and the
 *      round trip through the storage representation (the `created_at` test)
 *   4. the verifier: connectedness, forks, genesis, tampering
 *   5. the birth proof
 */

import { describe, it, expect } from 'vitest';
import { sha256 } from '@noble/hashes/sha256';
import { bytesToHex, utf8ToBytes } from '@noble/hashes/utils';

import {
  GENESIS_PREV_HASH,
  ROW_MEMBERS,
  SPEC_ALLOWLIST,
  SpawnChainError,
  computeRowHash,
  computeSpecHash,
  exportBirthProof,
  groupSpawnRows,
  rowPayloadOf,
  verifySpawnChain,
} from '../../../src/lib/bots/spawn-log.js';
import type { SpawnEventRow, SpawnRowPayload, SpawnSpecPayload } from '../../../src/lib/bots/spawn-log.js';
import { canonicalJson, domainTag } from '../../../src/lib/canonical/json.js';

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const GROUP_ID = '11111111-2222-3333-4444-555555555555';
const OTHER_GROUP_ID = '99999999-8888-7777-6666-555555555555';
const BINDING_ID = '00000000-0000-4000-8000-000000000001';
const SPEC_HASH = '9f'.repeat(32);

/** A valid UUID-shaped binding id per row, so `se_birth_once` stays meaningful. */
function bindingId(index: number): string {
  return `00000000-0000-4000-8000-${String(index).padStart(12, '0')}`;
}

/** A valid 64-lowercase-hex pubkey per row. */
function pubkey(index: number): string {
  return index.toString(16).padStart(64, '0');
}

function specPayload(overrides: Partial<SpawnSpecPayload> = {}): SpawnSpecPayload {
  return {
    birth_depth: 0,
    custody_mode: 'local_signer',
    delegation_allowed_kinds: [1, 4, 42],
    expires_at: '2027-10-21T00:00:00.000Z',
    group_id: GROUP_ID,
    parent_binding_id: null,
    relay_hints: ['wss://relay.example/path?x=1'],
    role: 'adult',
    spec_version: 1,
    subject_pubkey: pubkey(1),
    ...overrides,
  };
}

function rowPayload(overrides: Partial<SpawnRowPayload> = {}): SpawnRowPayload {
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
    subject_pubkey: pubkey(1),
    terminal_status: null,
    ...overrides,
  };
}

/**
 * Build an internally consistent row: the digest is computed from the payload and
 * the predecessor, exactly as a writer would. `row_hash` is not read by
 * `computeRowHash`, so the empty placeholder is safe.
 */
function makeRow(
  seq: number,
  prevHash: string,
  overrides: Partial<SpawnRowPayload> = {},
): SpawnEventRow {
  const payload = rowPayload(overrides);
  const draft: SpawnEventRow = {
    ...payload,
    seq,
    prev_hash: prevHash,
    row_hash: '',
  };
  return { ...draft, row_hash: computeRowHash(draft) };
}

/**
 * Build a linear chain of `count` births. Each birth uses its own binding and
 * subject so the rows are distinct without needing payload overrides.
 */
function chainOf(count: number): SpawnEventRow[] {
  const rows: SpawnEventRow[] = [];
  let prev = GENESIS_PREV_HASH;
  for (let index = 1; index <= count; index += 1) {
    const row = makeRow(index, prev, {
      binding_id: bindingId(index),
      subject_pubkey: pubkey(index),
      parent_pubkey: index === 1 ? null : pubkey(index - 1),
      role: index === 1 ? 'adult' : 'offspring',
    });
    rows.push(row);
    prev = row.row_hash;
  }
  return rows;
}

// ---------------------------------------------------------------------------
// 1. Published member sets and the genesis sentinel
// ---------------------------------------------------------------------------

describe('published constants (§8.4; patch SEC-G2-BM-46(c))', () => {
  it('states the genesis sentinel as 64 ASCII "0" characters', () => {
    expect(GENESIS_PREV_HASH).toBe('0'.repeat(64));
    expect(GENESIS_PREV_HASH.length).toBe(64);
    expect(/^[0-9a-f]{64}$/.test(GENESIS_PREV_HASH)).toBe(true);
    // Not 32 zero bytes and not the empty string.
    expect(GENESIS_PREV_HASH).not.toBe('\u0000'.repeat(32));
    expect(GENESIS_PREV_HASH).not.toBe('');
  });

  it('exports the ten-key spec allowlist exactly (K8, both directions)', () => {
    const design = [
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
    ];
    expect([...SPEC_ALLOWLIST].sort()).toEqual([...design].sort());
    expect(SPEC_ALLOWLIST.length).toBe(10);
    // A set difference in either direction is a failure.
    expect([...SPEC_ALLOWLIST].filter((key) => !design.includes(key))).toEqual([]);
    expect(design.filter((key) => !SPEC_ALLOWLIST.includes(key))).toEqual([]);
  });

  it('exports the eleven row members exactly (K8, both directions)', () => {
    const design = [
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
    ];
    expect([...ROW_MEMBERS].sort()).toEqual([...design].sort());
    expect(ROW_MEMBERS.length).toBe(11);
    expect([...ROW_MEMBERS].filter((key) => !design.includes(key))).toEqual([]);
    expect(design.filter((key) => !ROW_MEMBERS.includes(key))).toEqual([]);
  });

  it('refuses to hash a predecessor that is not the published shape', () => {
    for (const bad of ['', '0'.repeat(63), '0'.repeat(65), 'A'.repeat(64), '\u0000'.repeat(32)]) {
      const draft = { ...rowPayload(), seq: 1, prev_hash: bad, row_hash: '' };
      expect(() => computeRowHash(draft as SpawnEventRow)).toThrow(/prev_hash must be exactly 64/);
    }
  });
});

// ---------------------------------------------------------------------------
// 2. spec_hash (§8.4) and its round trip
// ---------------------------------------------------------------------------

describe('spec_hash (§8.4)', () => {
  it('is SHA-256 over the domain tag and the canonical spec, and nothing else', () => {
    const spec = specPayload();
    const expected = bytesToHex(
      sha256(
        new Uint8Array([
          ...domainTag('spawn-spec', spec.spec_version),
          ...utf8ToBytes(canonicalJson('spawn-spec', spec)),
        ]),
      ),
    );
    expect(computeSpecHash(spec)).toBe(expected);
    expect(computeSpecHash(spec)).toMatch(/^[0-9a-f]{64}$/);
  });

  it('re-derives the same digest from the stored spec after a jsonb round trip', () => {
    const spec = specPayload({
      delegation_allowed_kinds: [42, 1, 4],
      relay_hints: ['wss://relay-b.example', 'wss://relay-a.example/path?x=1'],
    });
    const first = computeSpecHash(spec);

    // jsonb does not preserve key order. Simulate that by rebuilding the object
    // with the members in a different order and by a JSON text round trip.
    const reordered: SpawnSpecPayload = {
      subject_pubkey: spec.subject_pubkey,
      spec_version: spec.spec_version,
      role: spec.role,
      relay_hints: [...spec.relay_hints].reverse(),
      parent_binding_id: spec.parent_binding_id,
      group_id: spec.group_id,
      expires_at: spec.expires_at,
      delegation_allowed_kinds: [...spec.delegation_allowed_kinds].reverse(),
      custody_mode: spec.custody_mode,
      birth_depth: spec.birth_depth,
    };
    const text = JSON.stringify(spec);
    const parsed = JSON.parse(text) as SpawnSpecPayload;

    expect(computeSpecHash(reordered)).toBe(first);
    expect(computeSpecHash(parsed)).toBe(first);
  });

  it('changes when any spec member changes', () => {
    const base = computeSpecHash(specPayload());
    const mutations: Partial<SpawnSpecPayload>[] = [
      { birth_depth: 1 },
      { custody_mode: 'nip07' },
      { delegation_allowed_kinds: [1, 4] },
      { expires_at: null },
      { parent_binding_id: '00000000-0000-4000-8000-000000000009' },
      { relay_hints: ['wss://relay.example/other'] },
      { role: 'offspring' },
      { spec_version: 2 },
      { subject_pubkey: pubkey(2) },
    ];
    for (const mutation of mutations) {
      expect(computeSpecHash(specPayload(mutation))).not.toBe(base);
    }
  });

  it('is covered only by spec_hash — row_hash is unaffected by the spec bytes', () => {
    // §8.6: row_hash does not cover the spec, only spec_hash. Two rows whose
    // spec_hash agrees hash identically whatever the spec bytes are.
    const row = makeRow(1, GENESIS_PREV_HASH);
    const sameRow = makeRow(1, GENESIS_PREV_HASH);
    expect(computeRowHash(row)).toBe(computeRowHash(sameRow));
    expect(computeRowHash(row)).not.toBe(computeSpecHash(specPayload()));
  });
});

// ---------------------------------------------------------------------------
// 3. row_hash: composition, prev_hash, and the storage round trip
// ---------------------------------------------------------------------------

describe('row_hash composition (§8.4; K1)', () => {
  it('is SHA-256 over tag, then predecessor, then canonical payload', () => {
    const row = makeRow(1, GENESIS_PREV_HASH);
    const expected = bytesToHex(
      sha256(
        new Uint8Array([
          ...domainTag('spawn-row', row.row_version),
          ...utf8ToBytes(row.prev_hash),
          ...utf8ToBytes(canonicalJson('spawn-row', rowPayloadOf(row))),
        ]),
      ),
    );
    expect(computeRowHash(row)).toBe(expected);
  });

  it('commits to the predecessor: identical payloads, different prev_hash, different digest', () => {
    // K1 test 1. This is the assertion a tag-less or prev_hash-less composition
    // cannot pass, and it is the one the security gate named.
    const a = makeRow(1, GENESIS_PREV_HASH);
    const b = makeRow(1, 'a'.repeat(64));
    expect(rowPayloadOf(a)).toEqual(rowPayloadOf(b));
    expect(computeRowHash(a)).not.toBe(computeRowHash(b));
  });

  it('is not SHA-256(tag || payload): prev_hash is inside the composition', () => {
    // K1 test 1, stated as the negative. If this equality ever held, the chain
    // would have stopped committing to its predecessor while every single-row
    // test still passed — the SEC-G2-BM-20 failure mode.
    const row = makeRow(1, GENESIS_PREV_HASH);
    const withoutPredecessor = bytesToHex(
      sha256(
        new Uint8Array([
          ...domainTag('spawn-row', row.row_version),
          ...utf8ToBytes(canonicalJson('spawn-row', rowPayloadOf(row))),
        ]),
      ),
    );
    expect(computeRowHash(row)).not.toBe(withoutPredecessor);
  });

  it('does not hash seq, prev_hash or row_hash as payload members', () => {
    const row = makeRow(1, GENESIS_PREV_HASH);
    const payload = rowPayloadOf(row);
    expect(Object.keys(payload).sort()).toEqual([...ROW_MEMBERS].sort());
    expect(payload).not.toHaveProperty('seq');
    expect(payload).not.toHaveProperty('prev_hash');
    expect(payload).not.toHaveProperty('row_hash');
  });
});

// ---------------------------------------------------------------------------
// 3b. The storage round trip — the `created_at` test
// ---------------------------------------------------------------------------

/**
 * The fifteen `spawn_events` columns of migration `015`, in the order the table
 * declares them. `spec` is present but is not a hashed payload member: it is
 * covered only by `spec_hash` (§8.6).
 *
 * `row_version` IS a column (amendment R-WPB-1, founder-directed 2026-10-21), so
 * a read-back takes it from the stored row and not from a caller argument. That
 * is the whole point of the amendment: a value the hash commits to must have a
 * source in the storage representation.
 */
interface StoredSpawnRow {
  seq: number;
  group_id: string;
  event_type: string;
  row_version: number;
  binding_id: string | null;
  subject_pubkey: string;
  parent_pubkey: string | null;
  delegation_id: string | null;
  role: string | null;
  spec: string | null;
  spec_hash: string | null;
  terminal_status: string | null;
  created_at: string;
  prev_hash: string;
  row_hash: string;
}

function renderStoredRow(row: SpawnEventRow, spec: SpawnSpecPayload | null): StoredSpawnRow {
  return {
    seq: row.seq,
    group_id: row.group_id,
    event_type: row.event_type,
    // smallint NOT NULL, no default (015:231-249): the row states its version.
    row_version: row.row_version,
    binding_id: row.binding_id,
    subject_pubkey: row.subject_pubkey,
    parent_pubkey: row.parent_pubkey,
    delegation_id: row.delegation_id,
    role: row.role,
    // jsonb round trip: text in, text out.
    spec: spec === null ? null : JSON.stringify(spec),
    spec_hash: row.spec_hash,
    terminal_status: row.terminal_status,
    // text column: the exact hashed bytes, copied and never rendered (§8.4, 015:248-255).
    created_at: row.created_at,
    prev_hash: row.prev_hash,
    row_hash: row.row_hash,
  };
}

function readStoredRow(stored: StoredSpawnRow): SpawnEventRow {
  return {
    seq: stored.seq,
    binding_id: stored.binding_id,
    created_at: stored.created_at,
    delegation_id: stored.delegation_id,
    event_type: stored.event_type as SpawnRowPayload['event_type'],
    group_id: stored.group_id,
    parent_pubkey: stored.parent_pubkey,
    role: stored.role as SpawnRowPayload['role'],
    // R-WPB-1: read from the row. No parameter, no default, no fallback.
    row_version: stored.row_version,
    spec_hash: stored.spec_hash,
    subject_pubkey: stored.subject_pubkey,
    terminal_status: stored.terminal_status as SpawnRowPayload['terminal_status'],
    prev_hash: stored.prev_hash,
    row_hash: stored.row_hash,
  };
}

describe('row round trip through the storage representation (G2 C3, R-WPB-1)', () => {
  it('re-derives row_hash from the rendered column values, byte for byte', () => {
    const spec = specPayload();
    const row = makeRow(1, GENESIS_PREV_HASH, { spec_hash: computeSpecHash(spec) });

    const stored = renderStoredRow(row, spec);
    expect(Object.keys(stored)).toHaveLength(15);

    const readBack = readStoredRow(stored);
    expect(computeRowHash(readBack)).toBe(row.row_hash);
    expect(rowPayloadOf(readBack)).toEqual(rowPayloadOf(row));
  });

  it('carries created_at as the exact hashed bytes and refuses a re-rendered form', () => {
    // This is the test that would have caught the `created_at` rendering defect:
    // if the column were a timestamptz, the read-back would be
    // '2026-10-21T09:14:22.431+00:00' (or a longer fraction), and the digest
    // could only survive if the canonicaliser parsed and re-rendered it. It does
    // not: the payload member's grammar is the stored form, so the wrong bytes
    // are refused rather than silently normalised into a matching digest.
    const row = makeRow(1, GENESIS_PREV_HASH);
    const stored = renderStoredRow(row, specPayload());
    expect(stored.created_at).toBe('2026-10-21T09:14:22.431Z');
    expect(canonicalJson('spawn-row', rowPayloadOf(row))).toContain(
      '"created_at":"2026-10-21T09:14:22.431Z"',
    );

    for (const reRendered of [
      '2026-10-21T09:14:22.431+00:00',
      '2026-10-21T09:14:22.431000Z',
      '2026-10-21T09:14:22.4310Z',
    ]) {
      expect(() =>
        computeRowHash(readStoredRow({ ...stored, created_at: reRendered })),
      ).toThrow(/created_at/);
    }
  });

  it('changes row_hash when the timestamp bytes change legitimately', () => {
    const row = makeRow(1, GENESIS_PREV_HASH);
    const moved = makeRow(1, GENESIS_PREV_HASH, { created_at: '2026-10-21T09:14:22.432Z' });
    expect(computeRowHash(moved)).not.toBe(computeRowHash(row));
  });

  it('reads row_version from the stored row rather than being told it (R-WPB-1)', () => {
    const row = makeRow(1, GENESIS_PREV_HASH);
    const stored = renderStoredRow(row, specPayload());
    // The column exists, carries the version the row was hashed under, and is
    // what the read-back uses — no argument, no default.
    expect(Object.prototype.hasOwnProperty.call(stored, 'row_version')).toBe(true);
    expect(stored.row_version).toBe(1);
    expect(readStoredRow(stored).row_version).toBe(1);
  });

  it('a stored row whose version is not the one its hash commits to FAILS, rather than verifying under the current rule', () => {
    // Amendment 18: "a test must prove a row with a version other than the stored
    // one fails rather than verifying under the current rule".
    const row = makeRow(1, GENESIS_PREV_HASH);
    const stored = renderStoredRow(row, specPayload());
    const tampered = readStoredRow({ ...stored, row_version: 2 });

    // The version is a hashed member AND the domain-tag version, so changing the
    // column changes both bytes the digest covers and the rule it is hashed
    // under; the stored digest therefore cannot match.
    expect(computeRowHash(tampered)).not.toBe(row.row_hash);
    // And it is not "a different valid row": the digest genuinely differs from a
    // row that was hashed under version 2 in the first place.
    const versionTwo = computeRowHash({ ...row, row_version: 2 });
    expect(computeRowHash(tampered)).toBe(versionTwo);
    expect(versionTwo).not.toBe(row.row_hash);

    const verification = verifySpawnChain([{ ...tampered }]);
    expect(verification.ok).toBe(false);
    if (verification.ok) return;
    expect(verification.reason).toBe('row-hash-mismatch');
  });
});

// ---------------------------------------------------------------------------
// 4. The connectedness verifier (§10 C11; K1)
// ---------------------------------------------------------------------------

describe('verifySpawnChain (§10 C11)', () => {
  it('verifies a linear chain and reports the genesis and head', () => {
    const rows = chainOf(3);
    const result = verifySpawnChain(rows);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.group_id).toBe(GROUP_ID);
    expect(result.count).toBe(3);
    expect(result.genesis_row_hash).toBe(rows[0]!.row_hash);
    expect(result.head_seq).toBe(3);
    expect(result.head_row_hash).toBe(rows[2]!.row_hash);
  });

  it('verifies a single-row (genesis-only) chain', () => {
    const result = verifySpawnChain(chainOf(1));
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.count).toBe(1);
  });

  it('refuses an empty chain rather than calling it verified', () => {
    const result = verifySpawnChain([]);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.reason).toBe('empty-chain');
    expect(result.group_id).toBeNull();
  });

  it('refuses rows from more than one group', () => {
    const rows = [...chainOf(2), makeRow(1, GENESIS_PREV_HASH, { group_id: OTHER_GROUP_ID })];
    const result = verifySpawnChain(rows);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.reason).toBe('multiple-groups');
    expect(result.detail).toContain(GROUP_ID);
    expect(result.detail).toContain(OTHER_GROUP_ID);
  });

  it('splits a multi-group export per group', () => {
    const rows = [...chainOf(2), makeRow(1, GENESIS_PREV_HASH, { group_id: OTHER_GROUP_ID })];
    const groups = groupSpawnRows(rows);
    expect(groups.size).toBe(2);
    expect(verifySpawnChain(groups.get(GROUP_ID) ?? []).ok).toBe(true);
    expect(verifySpawnChain(groups.get(OTHER_GROUP_ID) ?? []).ok).toBe(true);
  });

  // --- the fork -----------------------------------------------------------

  it('fails an unresolvable prev_hash and names the offending sequence', () => {
    const genesis = makeRow(1, GENESIS_PREV_HASH, { binding_id: bindingId(1) });
    // Internally consistent (its own digest recomputes) but pointing at a
    // predecessor that does not exist — the hand-constructed break.
    const orphan = makeRow(2, 'a'.repeat(64), {
      binding_id: bindingId(2),
      subject_pubkey: pubkey(2),
    });
    const result = verifySpawnChain([genesis, orphan]);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.reason).toBe('unresolved-prev-hash');
    expect(result.seqs).toEqual([2]);
    expect(result.detail).toContain('seq 2');
    expect(result.detail).toContain('a'.repeat(64));
  });

  it('fails a fork where two rows claim the same predecessor, naming both sequences', () => {
    const genesis = makeRow(1, GENESIS_PREV_HASH, { binding_id: bindingId(1) });
    const left = makeRow(2, genesis.row_hash, {
      binding_id: bindingId(2),
      subject_pubkey: pubkey(2),
    });
    const right = makeRow(3, genesis.row_hash, {
      binding_id: bindingId(3),
      subject_pubkey: pubkey(3),
    });
    const result = verifySpawnChain([genesis, left, right]);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.reason).toBe('duplicate-prev-hash');
    expect(result.seqs).toEqual([2, 3]);
    expect(result.detail).toContain('fork');
    expect(result.detail).toContain('seq 2 and 3');
  });

  // --- genesis ------------------------------------------------------------

  it('fails two genesis rows in one group', () => {
    const first = makeRow(1, GENESIS_PREV_HASH, { binding_id: bindingId(1) });
    const second = makeRow(2, GENESIS_PREV_HASH, {
      binding_id: bindingId(2),
      subject_pubkey: pubkey(2),
    });
    const result = verifySpawnChain([first, second]);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.reason).toBe('multiple-genesis');
    expect(result.seqs).toEqual([1, 2]);
    expect(result.detail).toContain('2 genesis rows');
  });

  it('fails a missing genesis', () => {
    const first = makeRow(1, 'b'.repeat(64), { binding_id: bindingId(1) });
    const second = makeRow(2, first.row_hash, {
      binding_id: bindingId(2),
      subject_pubkey: pubkey(2),
    });
    const result = verifySpawnChain([first, second]);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.reason).toBe('missing-genesis');
    expect(result.seqs).toEqual([]);
  });

  // --- tampering ----------------------------------------------------------

  it('fails when a stored row_hash no longer recomputes (K1 test 2)', () => {
    const rows = chainOf(3);
    const tampered = [...rows];
    const target = rows[1]!;
    tampered[1] = {
      ...target,
      row_hash: `${target.row_hash.slice(0, 63)}${target.row_hash.endsWith('0') ? '1' : '0'}`,
    };
    const result = verifySpawnChain(tampered);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.reason).toBe('row-hash-mismatch');
    expect(result.seqs).toEqual([2]);
    expect(result.detail).toContain('seq 2');
  });

  it('fails when a payload member is altered without rehashing', () => {
    const rows = chainOf(2);
    const tampered = [...rows];
    tampered[1] = { ...rows[1]!, subject_pubkey: pubkey(99) };
    const result = verifySpawnChain(tampered);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.reason).toBe('row-hash-mismatch');
    expect(result.seqs).toEqual([2]);
  });

  it('fails a duplicate sequence', () => {
    const rows = chainOf(2);
    const duplicated = [rows[0]!, { ...rows[1]!, seq: 1 }];
    const result = verifySpawnChain(duplicated);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.reason).toBe('duplicate-seq');
    expect(result.seqs).toEqual([1]);
  });

  // --- the walk -----------------------------------------------------------

  it('fails a walk that does not reach the sentinel in count(*) steps', () => {
    // A chain whose seq ordering disagrees with its chain order: the genesis has
    // the maximum seq, so the walk from the maximum seq stops after one step
    // while the group holds three rows.
    //
    // There is no separate "cycle" test because a predecessor cycle among rows
    // whose stored digests recompute would require two SHA-256 outputs to be
    // equal, which no fixture can construct; the bounded walk reports that case
    // through this same assertion if it ever occurs.
    const root = makeRow(5, GENESIS_PREV_HASH, { binding_id: bindingId(1) });
    const child = makeRow(3, root.row_hash, {
      binding_id: bindingId(2),
      subject_pubkey: pubkey(2),
    });
    const grandchild = makeRow(1, child.row_hash, {
      binding_id: bindingId(3),
      subject_pubkey: pubkey(3),
    });
    const result = verifySpawnChain([grandchild, child, root]);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.reason).toBe('walk-length-mismatch');
    expect(result.seqs).toEqual([1, 3]);
    expect(result.detail).toContain('1 step');
    expect(result.detail).toContain('3 rows');
  });

  it('verifies the same chain regardless of input order', () => {
    const rows = chainOf(4);
    const shuffled = [rows[2]!, rows[0]!, rows[3]!, rows[1]!];
    expect(verifySpawnChain(shuffled)).toEqual(verifySpawnChain(rows));
  });
});

// ---------------------------------------------------------------------------
// 5. The birth proof (§3.3 phase 1; four values)
// ---------------------------------------------------------------------------

describe('exportBirthProof (§3.3 phase 1)', () => {
  it('exports the four values for a genesis birth, with the sentinel as the parent', () => {
    const rows = chainOf(2);
    const proof = exportBirthProof(rows, 1);
    expect(proof).toEqual({
      spawn_seq: 1,
      spawn_row_hash: rows[0]!.row_hash,
      parent_row_hash: GENESIS_PREV_HASH,
      genesis_row_hash: rows[0]!.row_hash,
    });
    expect(Object.keys(proof).sort()).toEqual([
      'genesis_row_hash',
      'parent_row_hash',
      'spawn_row_hash',
      'spawn_seq',
    ]);
  });

  it('exports the predecessor and the group root for a later birth', () => {
    const rows = chainOf(3);
    const proof = exportBirthProof(rows, 3);
    expect(proof.spawn_seq).toBe(3);
    expect(proof.spawn_row_hash).toBe(rows[2]!.row_hash);
    expect(proof.parent_row_hash).toBe(rows[1]!.row_hash);
    expect(proof.genesis_row_hash).toBe(rows[0]!.row_hash);
  });

  it('refuses to export from a chain that does not verify', () => {
    const rows = chainOf(2);
    const broken = [rows[0]!, { ...rows[1]!, prev_hash: 'a'.repeat(64) }];
    expect(() => exportBirthProof(broken, 2)).toThrow(SpawnChainError);
    try {
      exportBirthProof(broken, 2);
    } catch (error) {
      expect(error).toBeInstanceOf(SpawnChainError);
      const chainError = error as SpawnChainError;
      expect(chainError.verification).not.toBeNull();
      expect(chainError.verification?.reason).toBe('row-hash-mismatch');
    }
  });

  it('refuses a tombstone target', () => {
    const rows = chainOf(1);
    const tombstone = makeRow(2, rows[0]!.row_hash, {
      binding_id: bindingId(1),
      subject_pubkey: pubkey(1),
      event_type: 'tombstone',
      role: null,
      spec_hash: null,
      terminal_status: 'expired',
    });
    const withTombstone = [...rows, tombstone];
    expect(verifySpawnChain(withTombstone).ok).toBe(true);
    expect(() => exportBirthProof(withTombstone, 2)).toThrow(/is a tombstone/);
  });

  it('refuses a sequence that is not in the chain', () => {
    expect(() => exportBirthProof(chainOf(2), 9)).toThrow(/no row at seq 9/);
  });
});

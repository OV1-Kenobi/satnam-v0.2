/**
 * @module bots/spawn-log
 * @description Hashing, chain verification and birth-proof export for the
 * append-only Bot-Mother lineage log.
 *
 * Implements the digest compositions of `09-design-final-engineering-lead.md`
 * §8.4 as amended by `13-design-patch-engineering-lead.md` §9, over the column
 * set that migration `015_bot_lineage_and_expiry.sql` defines. That migration is
 * the ground truth for the field names and types used here.
 * `16-amendment-d2-deferrability-and-withdrawal.md` governs the D-2 supersession
 * objects only and changes nothing in this module.
 *
 *   row_hash = lowercase_hex( SHA-256(
 *                domain_tag("spawn-row", row_version)   -- ascii, 0x00-terminated
 *             || ascii(prev_hash)                       -- exactly 64 ASCII bytes
 *             || utf8( canonical_json(row_payload) ) ) )
 *
 *   spec_hash = lowercase_hex( SHA-256(
 *                domain_tag("spawn-spec", spec_version)
 *             || utf8( canonical_json(spec_payload) ) ) )
 *
 * THE ORDER IS THE CONTRACT. Tag, then predecessor, then payload. `prev_hash` is
 * NOT a payload member (design §8.4): it is concatenated between the tag and the
 * payload, which is what lets a writer compute a hash before it knows where the
 * row will land. A row whose digest omitted `prev_hash` would still pass every
 * single-row test while the chain stopped committing to its predecessor — the
 * High finding SEC-G2-BM-20 that K1 exists to close. Two tests pin it: identical
 * payloads with different predecessors must produce different digests, and the
 * row digest must differ from `SHA-256(tag || payload)`.
 *
 * WHAT THIS SLICE IMPLEMENTS, AND WHAT IT DOES NOT.
 *   Implemented: the canonicaliser's two spawn domains, `spec_hash`, `row_hash`,
 *   the connectedness verifier, and the four-value birth proof.
 *   NOT implemented here, deliberately, because it belongs to a later work
 *   package of the same change-group: the append protocol and its retry loop
 *   (WP-C/WP-D), the tombstone sweep (`bot_delegate`, WP-D), the bunker's
 *   delegated-authority predicate (WP-C), and the `bot_authorize` credential
 *   mint (WP-D). This module performs no I/O and holds no state, so it cannot be
 *   mistaken for a writer.
 *
 * No database client, no clock read, no network, no key material.
 */

import { sha256 } from '@noble/hashes/sha256';
import { bytesToHex, utf8ToBytes } from '@noble/hashes/utils';

import {
  canonicalPayload,
  domainTag,
  SPAWN_ROW_KEYS,
  SPAWN_SPEC_KEYS,
} from '../canonical/json';
import type { SpawnRowPayload, SpawnSpecPayload } from '../canonical/json';

export type { SpawnRowPayload, SpawnSpecPayload } from '../canonical/json';
export { CanonicalisationError } from '../canonical/json';

// ---------------------------------------------------------------------------
// 1. Published constants
// ---------------------------------------------------------------------------

/**
 * The genesis predecessor sentinel: exactly 64 ASCII `'0'` characters (bytes
 * `0x30` repeated) — not 32 zero bytes, not null, not a hash of the empty
 * string. Stated as bytes by `13` §9 (SEC-G2-BM-46(c)) so no implementer has to
 * open the superseded `05`; enforced in the database by `se_prev_hash_shape`
 * (`015:271-273`) and made at-most-once by `se_chain_unique` (`015:333-334`).
 */
export const GENESIS_PREV_HASH = '0'.repeat(64);

/**
 * The ten-key spec allowlist of §8.4 (K8). The write path must refuse a key
 * outside it, and the K8 test compares this list with the design's ten keys in
 * both directions — an added key and a missing key are both failures.
 */
export const SPEC_ALLOWLIST: readonly string[] = SPAWN_SPEC_KEYS;

/** The eleven row members of §8.4, in canonical emission order. */
export const ROW_MEMBERS: readonly string[] = SPAWN_ROW_KEYS;

/**
 * `^[0-9a-f]{64}$` — the grammar `se_prev_hash_shape` and `se_row_hash_shape`
 * enforce in the database (`015:271-277`) and the same shape §8.3 gives a
 * pubkey. `prev_hash` is concatenated as ASCII; because the grammar is pure
 * ASCII, its UTF-8 encoding is byte-identical to its ASCII encoding, which is
 * why §8.4 can say `ascii(prev_hash)` and this module can use `utf8ToBytes`.
 */
const LOWER_HEX_64 = /^[0-9a-f]{64}$/;

// ---------------------------------------------------------------------------
// 2. The stored row
// ---------------------------------------------------------------------------

/**
 * One `spawn_events` row: the eleven hashed members plus the three columns that
 * are position or chain state and are NOT hashed.
 *
 * `seq` is ordering, not content (§8.4); `prev_hash` is concatenated outside the
 * payload; `row_hash` is the digest. The database has fifteen columns in total:
 * the eleven hashed members (which include `row_version`, a column since
 * amendment R-WPB-1), the three position/chain columns above, and `spec` — which
 * is covered only by `spec_hash` (§8.6), which is why a row can be verified
 * without loading the spec.
 *
 * `row_version` is READ FROM THE ROW, never supplied: {@link rowPayloadOf} copies
 * it out of the stored row exactly as it copies every other hashed member, so a
 * read-back verifier that is handed a stored row rebuilds the digest without
 * being told a version out of band (R-WPB-1). The database pins the value to the
 * one version this composition implements (`se_row_version_current`); a row whose
 * value differs from the one its hash was computed under fails recomputation.
 */
export interface SpawnEventRow extends SpawnRowPayload {
  /** `bigserial` position; the chain is ordered by `seq`, never by `created_at`. */
  readonly seq: number;
  /** The predecessor's `row_hash`, or {@link GENESIS_PREV_HASH}. */
  readonly prev_hash: string;
  /** The stored digest of tag, predecessor and payload. */
  readonly row_hash: string;
}

/**
 * Copy exactly the eleven hashed members out of a stored row.
 *
 * Written member by member rather than by spreading the row: a spread would carry
 * `seq`, `prev_hash` and `row_hash` into the payload and silently change the
 * digest, which is precisely the class of defect this module exists to prevent.
 */
export function rowPayloadOf(row: SpawnEventRow): SpawnRowPayload {
  return {
    binding_id: row.binding_id,
    created_at: row.created_at,
    delegation_id: row.delegation_id,
    event_type: row.event_type,
    group_id: row.group_id,
    parent_pubkey: row.parent_pubkey,
    role: row.role,
    row_version: row.row_version,
    spec_hash: row.spec_hash,
    subject_pubkey: row.subject_pubkey,
    terminal_status: row.terminal_status,
  };
}

// ---------------------------------------------------------------------------
// 3. Digest composition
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
  // `bytesToHex` emits lowercase, which is the `lowercase_hex` of §8.4 and the
  // shape `se_row_hash_shape` / `se_spec_hash_shape` enforce.
  return bytesToHex(sha256(joined));
}

function requirePrevHash(value: unknown): string {
  if (typeof value !== 'string' || !LOWER_HEX_64.test(value)) {
    throw new Error(
      'spawn-log: prev_hash must be exactly 64 lowercase hex characters ' +
        '(64 ASCII bytes in the digest composition); a genesis row uses ' +
        `GENESIS_PREV_HASH, not null and not 32 zero bytes`,
    );
  }
  return value;
}

/**
 * `spec_hash` over the canonical birth specification (§8.4).
 *
 * The spec is covered ONLY by this digest, never by `row_hash` (§8.6): a change
 * to the stored spec bytes is caught by recomputing `spec_hash` and by nothing
 * else.
 *
 * @throws {CanonicalisationError} when the spec is outside the closed ten-key set
 */
export function computeSpecHash(spec: SpawnSpecPayload): string {
  // Validation happens here, so a caller cannot reach the tag with an
  // unvalidated version member.
  const canonical = canonicalPayload('spawn-spec', spec);
  return hashParts(domainTag('spawn-spec', canonical.version), utf8ToBytes(canonical.canonical));
}

/**
 * `row_hash` over the full published composition (§8.4):
 * `SHA-256(tag || ascii(prev_hash) || utf8(canonical_json(row_payload)))`.
 *
 * @throws {CanonicalisationError} when the payload is outside the closed set or
 *         breaks a row-shape rule
 * @throws {Error} when `prev_hash` is not the published 64-lowercase-hex shape
 */
export function computeRowHash(row: SpawnEventRow): string {
  const prevHash = requirePrevHash(row.prev_hash);
  const canonical = canonicalPayload('spawn-row', rowPayloadOf(row));
  return hashParts(
    domainTag('spawn-row', canonical.version),
    utf8ToBytes(prevHash),
    utf8ToBytes(canonical.canonical),
  );
}

// ---------------------------------------------------------------------------
// 4. The connectedness verifier (design §10 C11, K1)
// ---------------------------------------------------------------------------

export type SpawnChainFailureReason =
  | 'empty-chain'
  | 'multiple-groups'
  | 'malformed-row'
  | 'duplicate-seq'
  | 'duplicate-row-hash'
  | 'row-hash-mismatch'
  | 'missing-genesis'
  | 'multiple-genesis'
  | 'duplicate-prev-hash'
  | 'unresolved-prev-hash'
  | 'walk-length-mismatch';

/** A refused chain. `seqs` names every offending sequence, ascending. */
export interface SpawnChainFailure {
  readonly ok: false;
  /** The group under test, or null when the input never named a single group. */
  readonly group_id: string | null;
  readonly reason: SpawnChainFailureReason;
  readonly seqs: readonly number[];
  readonly detail: string;
}

/** A chain that satisfies all three connectedness assertions. */
export interface SpawnChainSuccess {
  readonly ok: true;
  readonly group_id: string;
  /** `count(*)` for the group. */
  readonly count: number;
  readonly genesis_row_hash: string;
  readonly head_seq: number;
  readonly head_row_hash: string;
}

export type SpawnChainVerification = SpawnChainSuccess | SpawnChainFailure;

/**
 * Raised when a proof is requested from a chain that cannot support it. Carries
 * the verification failure when one caused it, so a caller can return a typed
 * refusal rather than a bare message.
 */
export class SpawnChainError extends Error {
  readonly verification: SpawnChainFailure | null;

  constructor(message: string, verification: SpawnChainFailure | null = null) {
    super(message);
    this.name = 'SpawnChainError';
    this.verification = verification;
  }
}

function compareCodeUnits(a: string, b: string): number {
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}

function describeError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function fail(
  groupId: string | null,
  reason: SpawnChainFailureReason,
  seqs: readonly number[],
  detail: string,
): SpawnChainFailure {
  return { ok: false, group_id: groupId, reason, seqs: [...seqs].sort((a, b) => a - b), detail };
}

/**
 * Split a multi-group export into per-group row sets.
 *
 * {@link verifySpawnChain} verifies exactly one group, because a group is a
 * chain scope (`spawn_events.group_id` is the tenant key and the chain scope,
 * `015:233`) and a verdict that silently covered several groups would name the
 * wrong one on failure.
 */
export function groupSpawnRows(
  rows: readonly SpawnEventRow[],
): Map<string, SpawnEventRow[]> {
  const groups = new Map<string, SpawnEventRow[]>();
  for (const row of rows) {
    const existing = groups.get(row.group_id);
    if (existing === undefined) {
      groups.set(row.group_id, [row]);
    } else {
      existing.push(row);
    }
  }
  return groups;
}

/**
 * Verify one group's chain against the three assertions of §10 (C11), unchanged
 * by the patch and strengthened by K1:
 *
 *   1. every non-genesis `prev_hash` resolves to a `row_hash` in the same group;
 *   2. exactly one genesis row exists per group; and
 *   3. walking back from the maximum sequence reaches the sentinel in exactly
 *      `count(*)` steps.
 *
 * Plus the two checks that make the walk sufficient rather than merely
 * necessary: each row's stored `row_hash` is recomputed from its own payload and
 * predecessor, and no two rows claim the same `row_hash`.
 *
 * A fork fails, and the offending sequence is named in `seqs` and in `detail`.
 *
 * @param rows - The rows of exactly one group
 */
export function verifySpawnChain(rows: readonly SpawnEventRow[]): SpawnChainVerification {
  if (rows.length === 0) {
    return fail(null, 'empty-chain', [], 'no rows were supplied; an empty chain is not a verified chain');
  }

  const groupIds = [...new Set(rows.map((row) => row.group_id))].sort(compareCodeUnits);
  if (groupIds.length !== 1) {
    return fail(
      null,
      'multiple-groups',
      [],
      `expected the rows of one group, received ${groupIds.length} distinct group_id values ` +
        `(${groupIds.join(', ')}); verify each group separately`,
    );
  }
  const groupId = groupIds[0] as string;

  // --- sequence hygiene -----------------------------------------------------
  const seqSeen = new Map<number, number>();
  const duplicateSeqs: number[] = [];
  for (const row of rows) {
    if (typeof row.seq !== 'number' || !Number.isSafeInteger(row.seq) || row.seq < 1) {
      return fail(
        groupId,
        'malformed-row',
        [],
        `a row in group ${groupId} has seq ${String(row.seq)}; seq is a bigserial position and must be a positive safe integer`,
      );
    }
    const seen = (seqSeen.get(row.seq) ?? 0) + 1;
    seqSeen.set(row.seq, seen);
    if (seen === 2) duplicateSeqs.push(row.seq);
  }
  if (duplicateSeqs.length > 0) {
    return fail(
      groupId,
      'duplicate-seq',
      duplicateSeqs,
      `group ${groupId} holds more than one row at seq ${duplicateSeqs.join(', ')}; seq is the chain position and must be unique`,
    );
  }

  const sorted = [...rows].sort((a, b) => a.seq - b.seq);

  // --- every stored digest must recompute from its own bytes ----------------
  for (const row of sorted) {
    let recomputed: string;
    try {
      recomputed = computeRowHash(row);
    } catch (error) {
      return fail(
        groupId,
        'malformed-row',
        [row.seq],
        `seq ${row.seq} in group ${groupId} is not a valid spawn row: ${describeError(error)}`,
      );
    }
    if (recomputed !== row.row_hash) {
      return fail(
        groupId,
        'row-hash-mismatch',
        [row.seq],
        `seq ${row.seq} in group ${groupId} stores row_hash ${row.row_hash} but its payload and ` +
          `prev_hash recompute to ${recomputed}; the row was altered or the bytes were re-rendered`,
      );
    }
  }

  // --- assertion 2: exactly one genesis ------------------------------------
  const genesis = sorted.filter((row) => row.prev_hash === GENESIS_PREV_HASH);
  if (genesis.length === 0) {
    return fail(
      groupId,
      'missing-genesis',
      [],
      `no row in group ${groupId} carries the genesis sentinel (64 ASCII "0"); the chain has no root`,
    );
  }
  if (genesis.length > 1) {
    return fail(
      groupId,
      'multiple-genesis',
      genesis.map((row) => row.seq),
      `group ${groupId} holds ${genesis.length} genesis rows at seq ${genesis
        .map((row) => row.seq)
        .join(', ')}; exactly one root is permitted and se_chain_unique makes a second impossible`,
    );
  }

  // --- a row_hash must identify exactly one row ---------------------------
  const byRowHash = new Map<string, SpawnEventRow>();
  const hashOwners = new Map<string, number[]>();
  for (const row of sorted) {
    if (!byRowHash.has(row.row_hash)) byRowHash.set(row.row_hash, row);
    const owners = hashOwners.get(row.row_hash);
    if (owners === undefined) {
      hashOwners.set(row.row_hash, [row.seq]);
    } else {
      owners.push(row.seq);
    }
  }
  const duplicatedHashes = [...hashOwners.entries()].filter(([, seqs]) => seqs.length > 1);
  if (duplicatedHashes.length > 0) {
    return fail(
      groupId,
      'duplicate-row-hash',
      duplicatedHashes.flatMap(([, seqs]) => seqs),
      `group ${groupId} holds rows that claim the same row_hash: ${duplicatedHashes
        .map(([hash, seqs]) => `${hash} at seq ${seqs.join(', ')}`)
        .join('; ')}`,
    );
  }

  // --- fork: two rows claiming the same predecessor ------------------------
  const children = new Map<string, number[]>();
  for (const row of sorted) {
    if (row.prev_hash === GENESIS_PREV_HASH) continue;
    const existing = children.get(row.prev_hash);
    if (existing === undefined) {
      children.set(row.prev_hash, [row.seq]);
    } else {
      existing.push(row.seq);
    }
  }
  const forked = [...children.entries()].filter(([, seqs]) => seqs.length > 1);
  if (forked.length > 0) {
    return fail(
      groupId,
      'duplicate-prev-hash',
      forked.flatMap(([, seqs]) => seqs),
      `fork: the chain in group ${groupId} branches — ${forked
        .map(([hash, seqs]) => `prev_hash ${hash} is claimed by seq ${seqs.join(' and ')}`)
        .join('; ')}. se_chain_unique permits at most one row per (group_id, prev_hash)`,
    );
  }

  // --- assertion 1: every non-genesis predecessor resolves in this group ---
  for (const row of sorted) {
    if (row.prev_hash === GENESIS_PREV_HASH) continue;
    if (!byRowHash.has(row.prev_hash)) {
      return fail(
        groupId,
        'unresolved-prev-hash',
        [row.seq],
        `seq ${row.seq} in group ${groupId} names prev_hash ${row.prev_hash}, which is the ` +
          'row_hash of no row in this group; the chain is broken at that sequence',
      );
    }
  }

  // --- assertion 3: the walk reaches the sentinel in exactly count(*) steps -
  //
  // The loop is bounded by the row count, so it terminates whatever the data
  // holds: a predecessor chain that revisits a row can only exist if two stored
  // digests are equal, which is refused above, but the bound means a defect in
  // that reasoning cannot hang a verifier. A revisit, an exhausted bound and a
  // short walk all fail the same published assertion — the walk did not reach the
  // sentinel in exactly count(*) steps — so they share one reason rather than
  // inventing a fourth assertion.
  const head = sorted[sorted.length - 1] as SpawnEventRow;
  const visited = new Set<number>();
  let cursor: SpawnEventRow = head;
  let reachedSentinel = false;
  for (let guard = 0; guard <= sorted.length; guard += 1) {
    if (visited.has(cursor.seq)) {
      const unvisited = sorted.filter((row) => !visited.has(row.seq)).map((row) => row.seq);
      return fail(
        groupId,
        'walk-length-mismatch',
        [cursor.seq, ...unvisited],
        `walking back from the maximum seq ${head.seq} in group ${groupId} revisits seq ` +
          `${cursor.seq}, so the walk never reaches the sentinel; the chain does not satisfy ` +
          'the exactly-count(*)-steps assertion',
      );
    }
    visited.add(cursor.seq);
    if (cursor.prev_hash === GENESIS_PREV_HASH) {
      reachedSentinel = true;
      break;
    }
    const parent = byRowHash.get(cursor.prev_hash);
    if (parent === undefined) {
      // Already refused above; kept so the walk cannot loop on an absent parent.
      return fail(
        groupId,
        'unresolved-prev-hash',
        [cursor.seq],
        `seq ${cursor.seq} in group ${groupId} names prev_hash ${cursor.prev_hash}, which resolves to no row`,
      );
    }
    cursor = parent;
  }

  if (!reachedSentinel) {
    return fail(
      groupId,
      'walk-length-mismatch',
      [],
      `the walk from seq ${head.seq} in group ${groupId} did not reach the sentinel within ` +
        `${sorted.length + 1} predecessor steps`,
    );
  }

  if (visited.size !== sorted.length) {
    const unvisited = sorted.filter((row) => !visited.has(row.seq)).map((row) => row.seq);
    return fail(
      groupId,
      'walk-length-mismatch',
      unvisited,
      `the walk from seq ${head.seq} reached the sentinel in ${visited.size} ` +
        `${visited.size === 1 ? 'step' : 'steps'} but group ${groupId} holds ${sorted.length} ` +
        `rows; seq ${unvisited.join(', ')} ` +
        `${unvisited.length === 1 ? 'is' : 'are'} not an ancestor of the head`,
    );
  }

  return {
    ok: true,
    group_id: groupId,
    count: sorted.length,
    genesis_row_hash: genesis[0]!.row_hash,
    head_seq: head.seq,
    head_row_hash: head.row_hash,
  };
}

// ---------------------------------------------------------------------------
// 5. Birth-proof export (design §3.3 phase 1; `05` §7.1)
// ---------------------------------------------------------------------------

/**
 * The four values a birth response carries, in the shape the design gives them
 * (`09` §3.3 phase 1: `spawn_seq`, `spawn_row_hash`, `parent_row_hash`,
 * `genesis_row_hash`).
 *
 * A third party holding these four values can, given the group's rows, check
 * that the birth is in the chain and that the chain is connected. They prove
 * membership and position; they do not prove that no other row exists (that is
 * what the verifier over the full group proves) — this is an export, not a proof
 * of absence.
 */
export interface BirthProof {
  /** The birth row's `seq`. */
  readonly spawn_seq: number;
  /** The birth row's `row_hash`. */
  readonly spawn_row_hash: string;
  /**
   * The `prev_hash` the birth commits to — the predecessor's `row_hash`, or
   * {@link GENESIS_PREV_HASH} for a genesis birth, which is the only predecessor
   * value a genesis row has.
   */
  readonly parent_row_hash: string;
  /** The group root's `row_hash`. */
  readonly genesis_row_hash: string;
}

/**
 * Export the four birth-proof values for one row of a verified chain.
 *
 * Verifies the whole group first and refuses to export from a chain that does
 * not verify: a proof computed over an unverified chain states a position in a
 * structure nobody checked, which is worse than no proof.
 *
 * @param rows - The rows of exactly one group
 * @param spawnSeq - The `seq` of the birth row
 * @throws {SpawnChainError} when the chain fails verification, the sequence is
 *         absent, or the sequence names a tombstone
 */
export function exportBirthProof(
  rows: readonly SpawnEventRow[],
  spawnSeq: number,
): BirthProof {
  const verification = verifySpawnChain(rows);
  if (!verification.ok) {
    throw new SpawnChainError(
      `spawn-log: cannot export a birth proof from a chain that does not verify: ${verification.detail}`,
      verification,
    );
  }
  const target = rows.find((row) => row.seq === spawnSeq);
  if (target === undefined) {
    throw new SpawnChainError(
      `spawn-log: no row at seq ${spawnSeq} in the verified chain for group ${verification.group_id}`,
    );
  }
  if (target.event_type !== 'birth') {
    throw new SpawnChainError(
      `spawn-log: seq ${spawnSeq} is a ${target.event_type}; a birth proof is defined only for a birth row`,
    );
  }
  return {
    spawn_seq: target.seq,
    spawn_row_hash: target.row_hash,
    parent_row_hash: target.prev_hash,
    genesis_row_hash: verification.genesis_row_hash,
  };
}

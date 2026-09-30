/**
 * NIP-26 delegation round-trip — real cryptography, no mocks.
 *
 * Plan 28-plan-n424-mfa-lnbits-removal, TASK-4 (Item 4, KEEP with
 * verification): the pre-existing suite (tests/lib/delegation-graph.test.ts)
 * mocks `verifyDelegation`/`verifyDelegationChainAt`, so no real
 * construct → verify → chain coverage existed. This file proves, with the
 * installed `nostr-tools@2.23.3` generic primitives plus `@noble/curves`
 * (schnorr) and `@noble/hashes` (sha256) that `src/lib/nip26` actually uses:
 *
 * - construct → verify: a Guardian-issued delegation verifies;
 * - chain: Guardian → Steward → Adult verifies contiguous end to end;
 * - negatives: tampered signature, broken contiguity, expired conditions,
 *   and a disallowed event kind all fail.
 *
 * TEST-ONLY key material below is synthetic (fixed test vectors, never
 * production secrets, never committed credentials).
 */

import { describe, it, expect } from 'vitest';
import { getPublicKey } from 'nostr-tools';
import { hexToBytes } from '@noble/hashes/utils';

import { constructDelegationEvent, constructDelegationConditionsString } from '../../src/lib/nip26/construct.js';
import { verifyDelegation, verifyDelegationChain, verifyDelegationChainAt } from '../../src/lib/nip26/verify.js';
import { RoleType } from '../../src/lib/nip26/types.js';
import type { DelegationEvent } from '../../src/lib/nip26/types.js';

// ── TEST-ONLY synthetic secrets (32-byte hex, clearly not production keys) ──

const GUARDIAN_SECRET = '10'.repeat(32);
const STEWARD_SECRET = '20'.repeat(32);

const GUARDIAN_PUBKEY = getPublicKey(hexToBytes(GUARDIAN_SECRET));
const STEWARD_PUBKEY = getPublicKey(hexToBytes(STEWARD_SECRET));
const ADULT_PUBKEY = getPublicKey(hexToBytes('30'.repeat(32)));

function futureConditions(): string {
  return constructDelegationConditionsString([1], Math.floor(Date.now() / 1000) + 3600);
}

function buildChain(): { leaf: DelegationEvent; root: DelegationEvent } {
  const conditions = futureConditions();
  // chain[0] = leaf (Steward delegates Adult); chain[1] = root (Guardian delegates Steward)
  const root = constructDelegationEvent(GUARDIAN_SECRET, STEWARD_PUBKEY, conditions, RoleType.Steward);
  const leaf = constructDelegationEvent(STEWARD_SECRET, ADULT_PUBKEY, conditions, RoleType.Adult);
  return { leaf, root };
}

describe('NIP-26 construct → verify → chain round-trip (real crypto)', () => {
  it('a Guardian-issued delegation verifies with its own fields', () => {
    const conditions = futureConditions();
    const delegation = constructDelegationEvent(
      GUARDIAN_SECRET,
      STEWARD_PUBKEY,
      conditions,
      RoleType.Steward,
    );

    expect(delegation.delegatorPubkey).toBe(GUARDIAN_PUBKEY);
    expect(delegation.delegateePubkey).toBe(STEWARD_PUBKEY);
    expect(
      verifyDelegation(
        delegation.delegateePubkey,
        delegation.delegatorPubkey,
        delegation.conditions,
        delegation.signature,
      ),
    ).toBe(true);
  });

  it('enforces kind and created_at conditions on verify', () => {
    const now = Math.floor(Date.now() / 1000);
    const delegation = constructDelegationEvent(
      GUARDIAN_SECRET,
      STEWARD_PUBKEY,
      futureConditions(),
      RoleType.Steward,
    );

    expect(
      verifyDelegation(
        delegation.delegateePubkey,
        delegation.delegatorPubkey,
        delegation.conditions,
        delegation.signature,
        1,
        now,
      ),
    ).toBe(true);
    // kind=2 was never authorized (conditions allow kind=1 only)
    expect(
      verifyDelegation(
        delegation.delegateePubkey,
        delegation.delegatorPubkey,
        delegation.conditions,
        delegation.signature,
        2,
        now,
      ),
    ).toBe(false);
  });

  it('a Guardian → Steward → Adult chain verifies contiguously', () => {
    const { leaf, root } = buildChain();
    expect(verifyDelegationChain([leaf, root])).toBe(true);
    expect(verifyDelegationChainAt([leaf, root], Math.floor(Date.now() / 1000))).toBe(true);
  });

  it('rejects a tampered signature', () => {
    const { leaf, root } = buildChain();
    const last = leaf.signature.slice(-1);
    const tampered: DelegationEvent = {
      ...leaf,
      signature: leaf.signature.slice(0, -1) + (last === '0' ? '1' : '0'),
    };
    expect(verifyDelegationChain([tampered, root])).toBe(false);
  });

  it('rejects a broken chain (contiguity mismatch)', () => {
    const { leaf } = buildChain();
    const unrelated = constructDelegationEvent(
      GUARDIAN_SECRET,
      ADULT_PUBKEY,
      futureConditions(),
      RoleType.Adult,
    );
    // leaf delegates Adult via STEWARD, but the next link delegates via GUARDIAN
    // to a different delegatee path — contiguity check must fail.
    expect(leaf.delegatorPubkey).toBe(STEWARD_PUBKEY);
    expect(unrelated.delegateePubkey).toBe(ADULT_PUBKEY);
    expect(verifyDelegationChain([leaf, unrelated])).toBe(false);
  });

  it('rejects expired conditions', () => {
    const expired = constructDelegationConditionsString([1], Math.floor(Date.now() / 1000) - 60);
    const delegation = constructDelegationEvent(
      GUARDIAN_SECRET,
      STEWARD_PUBKEY,
      expired,
      RoleType.Steward,
    );
    // Signature itself is still well-formed for the token …
    expect(
      verifyDelegation(
        delegation.delegateePubkey,
        delegation.delegatorPubkey,
        delegation.conditions,
        delegation.signature,
      ),
    ).toBe(true);
    // … but the chain is invalid at the current timestamp.
    expect(verifyDelegationChain([delegation])).toBe(false);
  });
});

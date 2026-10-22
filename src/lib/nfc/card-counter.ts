/**
 * @module nfc/card-counter
 * @description The mandatory per-card SUN counter store for the signing path.
 *
 * Why this module exists (`09` §2.3, §7.9). `ntag424.ts:231-274` already refuses
 * a non-advancing counter — but only when a floor is available, and nothing in
 * the tree ever wired one: `setCounterStore` (`ntag424.ts:133-135`) has no
 * caller, and the only production `verifySUNMessage` call passes no
 * `lastKnownCounter`. So `known === undefined` on every client verification and
 * the replay branch never fired. The counter store was optional, and its absence
 * was silent.
 *
 * This module supplies the store and makes its absence impossible to ignore:
 * the card authorisation verifier is constructed with one and refuses
 * `card-verifier-unavailable` without it (`card-authorization.ts`).
 *
 * THE WRITE IS SERIALISED PER CARD. Read-verify-write is not atomic, so two tabs
 * presenting the same SUN message could both read the same floor, both accept,
 * and both write. The critical section runs under
 * `navigator.locks.request('satnam:nfc-counter:' + cardUid, …)` — a browser
 * primitive with no dependency. Where the Web Locks API is not present (a test
 * runner, or a worker-less environment), a per-card promise chain serialises the
 * same section within the process; that is stated here rather than presented as
 * equivalent to a cross-process lock.
 *
 * THE COUNTER ADVANCES ONLY AFTER CMAC SUCCESS. The verifier calls
 * {@link SerializedCardCounterStore.advance} after the CMAC has verified,
 * matching `ntag424.ts:261-265` and the server's `advanceCounter` ordering. A
 * tampered tap therefore can never raise the floor.
 *
 * STORAGE. The floor lives at `nfc/{cardUid}.counter` through the two `VaultOps`
 * methods WP-E added (`storeNfcCounter` / `getNfcCounter`, `types.ts:768-793`).
 * `nfc` is already in both hardcoded vault directory lists, so the floor is
 * created by `initialize` and carried by an encrypted backup with no list
 * change. A counter is not a 32-byte key, so it does not occupy the `k1`/`k2`
 * slots and the key-slot union is not widened.
 *
 * @see 09-design-final-engineering-lead.md §7.9 — the counter authority
 * @see 13-design-patch-engineering-lead.md §11 item 4 — C-6's mechanism unchanged
 */

import type { CardCounterStore } from './ntag424.js';

// ---------------------------------------------------------------------------
// Shapes
// ---------------------------------------------------------------------------

/**
 * The two vault operations this module needs.
 *
 * `VaultOps` satisfies this structurally and directly — the method names are the
 * vault's own — so {@link createVaultCardCounterStore} is a pass-through rather
 * than an adapter. The interface exists so a test can bind a fake without
 * importing the vault implementation, and so a change to the vault's signatures
 * is a compile error here rather than a silent widening elsewhere.
 */
export interface CardCounterOps {
  /** Persist the highest accepted counter for a card (`nfc/{cardUid}.counter`). */
  storeNfcCounter(cardUid: string, counter: number): Promise<void>;
  /** Read the stored floor, or null when none has been stored yet. */
  getNfcCounter(cardUid: string): Promise<number | null>;
}

/**
 * The verdict of an advance attempt.
 *
 * `stale` means the presented counter is not greater than the stored floor — a
 * replay, or a second presentation of the same tap. It is a distinct outcome
 * from "the CMAC failed", which is why the verifier can report
 * `card-counter-stale` separately from `card-sun-invalid` (`09` §7.6 3r).
 */
export type CounterAdvanceResult =
  | { readonly advanced: true; readonly floor: number }
  | { readonly advanced: false; readonly reason: 'stale'; readonly floor: number };

/**
 * The store the card authorisation verifier consumes: the structural
 * `CardCounterStore` of `ntag424.ts:120-123` plus the serialised advance.
 *
 * `get` and `set` exist so any existing consumer of `ntag424.ts`'s seam can use
 * this object unchanged. The verifier uses `advance`, because only `advance`
 * performs the read-check-write inside one critical section.
 */
export interface SerializedCardCounterStore extends CardCounterStore {
  /**
   * Raise the floor to `counter` if and only if it is strictly greater than the
   * stored value, atomically with respect to other callers for the same card.
   */
  advance(cardUid: string, counter: number): Promise<CounterAdvanceResult>;
  /** The stored floor, or undefined when the card has never been seen. */
  get(cardUid: string): Promise<number | undefined>;
  /** Unconditional write. Prefer {@link SerializedCardCounterStore.advance}. */
  set(cardUid: string, counter: number): Promise<void>;
}

/** The lock name for a card. Namespaced so it cannot collide with a host lock. */
export const CARD_COUNTER_LOCK_PREFIX = 'satnam:nfc-counter:';

/** `^[0-9a-f]{8,16}$` — the card-uid grammar of §8.3. Validated before a path. */
const CARD_UID_SHAPE = /^[0-9a-f]{8,16}$/;

// ---------------------------------------------------------------------------
// Serialisation
// ---------------------------------------------------------------------------

/**
 * Per-card promise chains, used only when the Web Locks API is unavailable.
 *
 * This is an in-process serialiser, not a cross-process one: two browser tabs
 * are two processes and need `navigator.locks`. The fallback exists so the
 * module is usable and testable outside a browser; it is never silent — the
 * caller can see which mechanism ran by reading {@link usesWebLocks}.
 */
const inProcessChains = new Map<string, Promise<unknown>>();

/** True when this environment exposes the Web Locks API. */
export function usesWebLocks(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    typeof (navigator as Navigator & { locks?: LockManager }).locks?.request === 'function'
  );
}

/**
 * Run `fn` inside the per-card critical section.
 *
 * `navigator.locks.request` is used when present. Otherwise the same section is
 * queued behind the previous one for this card in this process — which is the
 * strongest guarantee available without a browser primitive, and is stated as
 * such rather than presented as a lock.
 */
async function withCardLock<T>(cardUid: string, fn: () => Promise<T>): Promise<T> {
  const name = CARD_COUNTER_LOCK_PREFIX + cardUid;

  const locks = typeof navigator !== 'undefined'
    ? (navigator as Navigator & { locks?: LockManager }).locks
    : undefined;
  if (locks !== undefined && typeof locks.request === 'function') {
    return locks.request(name, fn) as Promise<T>;
  }

  const previous = inProcessChains.get(name) ?? Promise.resolve();
  // Run regardless of whether the previous section resolved or rejected: one
  // failed advance must not wedge the queue for that card.
  const next = previous.then(fn, fn);
  // The chain stores a settled-on-failure promise so an unhandled rejection is
  // not produced by the queue itself; `next` still carries the real outcome.
  const tail = next.then(
    () => undefined,
    () => undefined,
  );
  inProcessChains.set(name, tail);
  try {
    return await next;
  } finally {
    if (inProcessChains.get(name) === tail) {
      inProcessChains.delete(name);
    }
  }
}

function requireCardUid(cardUid: string): string {
  if (typeof cardUid !== 'string' || !CARD_UID_SHAPE.test(cardUid)) {
    // The value is never echoed: a rejected identifier must not be copied into
    // a log or an error report.
    throw new Error('invalid card uid: expected 8-16 lowercase hex characters');
  }
  return cardUid;
}

function requireCounter(counter: number): number {
  if (typeof counter !== 'number' || !Number.isSafeInteger(counter) || counter < 0) {
    throw new Error('invalid counter: expected a non-negative safe integer');
  }
  return counter;
}

// ---------------------------------------------------------------------------
// The store
// ---------------------------------------------------------------------------

/**
 * Bind a vault (or any {@link CardCounterOps}) to the serialised store.
 *
 * The returned object is the `CardCounterStore` the card authorisation verifier
 * requires. Its `advance` is the method the verifier calls: the CMAC has already
 * verified by then, so a `stale` verdict can only mean the floor is not
 * advancing, and it is reported as `card-counter-stale` rather than folded into
 * a CMAC failure.
 *
 * @param ops - The two vault methods; `VaultOps` satisfies this structurally
 */
export function createVaultCardCounterStore(
  ops: CardCounterOps,
): SerializedCardCounterStore {
  return {
    async get(cardUid: string): Promise<number | undefined> {
      const uid = requireCardUid(cardUid);
      const stored = await ops.getNfcCounter(uid);
      // `getNfcCounter` returns null for "never stored"; the `ntag424` seam
      // spells absence as `undefined`, so this is the one translation.
      return stored === null ? undefined : stored;
    },

    async set(cardUid: string, counter: number): Promise<void> {
      const uid = requireCardUid(cardUid);
      const value = requireCounter(counter);
      await withCardLock(uid, () => ops.storeNfcCounter(uid, value));
    },

    async advance(cardUid: string, counter: number): Promise<CounterAdvanceResult> {
      const uid = requireCardUid(cardUid);
      const value = requireCounter(counter);

      return withCardLock(uid, async () => {
        const stored = await ops.getNfcCounter(uid);
        const floor = stored === null ? -1 : stored;
        if (value <= floor) {
          // `floor` is only reported when a floor exists; a first presentation
          // of counter 0 advances from -1 and must not report a stale verdict.
          return { advanced: false, reason: 'stale', floor } as const;
        }
        await ops.storeNfcCounter(uid, value);
        return { advanced: true, floor: value } as const;
      });
    },
  };
}

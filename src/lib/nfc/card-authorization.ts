/**
 * @module nfc/card-authorization
 * @description The card arm of the Tier 2 signing predicate: strict SUN parse,
 * SUN-key load, CMAC, mandatory counter advance, and the PIN-bound token check
 * over a payload the GATE builds from the event it is about to authorise.
 *
 * Implements `09-design-final-engineering-lead.md` §7.3 (the payload and the
 * token), §7.4 (the value and the verifier seam), §7.9 (the counter authority)
 * and §7.10 (the honesty clause), as amended by
 * `13-design-patch-engineering-lead.md` §7 (C-G2c-5: the branded result and the
 * `PinGateHandle` handoff) and governed by
 * `11-founder-decision-tap-tiers-and-scope-clarification.md` (`13` §4: the card
 * arm is the **Tier 2** arm and gates no Tier 1 act).
 *
 * WHY THE GATE BUILDS THE PAYLOAD. If the gate accepted an `event_hash` as an
 * input parameter, a caller could present a token minted over event A and a
 * claim that it is event B. Every value in the payload is therefore derived by
 * this module: the uid and counter from the SUN message it parsed, the event
 * hash from the signing request it was handed, the subject from the caller's
 * resolved subject. Nothing here trusts a supplied digest.
 *
 * WHY THE COUNTER STORE IS MANDATORY. `09` §2.3: `ntag424.setCounterStore` has
 * no caller anywhere in the tree and the only production `verifySUNMessage` call
 * passes no `lastKnownCounter`, so `known === undefined` on every verification
 * and the replay branch never fired. A verifier constructed without a store
 * refuses `card-verifier-unavailable` — the absence is a refusal, never a skip.
 *
 * WHY THE GATE IS HANDED OVER, NOT RE-CREATED (C-G2c-5). Only the `PinGate`
 * instance whose `verifyPin` established the `ceremony_key` can verify a token
 * (PIN-2, PIN-4). This module therefore never constructs a gate, never calls
 * `createPinGate`, and never holds the PIN: it receives a {@link PinGateHandle}.
 * A second gate for the same uid has no key and refuses — which is the point:
 * "one gate" is a wiring fact, not an assumption.
 *
 * WHAT THIS DOES NOT PROVE (`09` §7.10, §7.11). The NTAG424 does not store,
 * receive or verify a PIN. It contributes possession and originality — a per-read
 * SUN value whose CMAC only a holder of the SUN key can produce, over a counter
 * that only advances. The PIN contributes knowledge. Neither half is usable
 * alone. And the card is a per-event authorisation **to this device**, not a
 * proof of presence a peer can check, and not a factor against a compromised
 * device: an attacker who controls the device declines to perform the tap.
 *
 * `verifyOperationSignature` IS NOT USED HERE, DELIBERATELY. `ntag424.ts:344-362`
 * reads `publicKey` out of the same signature blob it verifies, so it proves
 * self-consistency and never authorisation (`09` §2.7). No authorisation path
 * may call it.
 *
 * @see 09-design-final-engineering-lead.md §7.3–§7.10
 * @see 13-design-patch-engineering-lead.md §7 — C-G2c-5
 */

import { sha256 } from '@noble/hashes/sha256';
import { bytesToHex, hexToBytes, utf8ToBytes } from '@noble/hashes/utils';

import { canonicalJson, domainTag } from '../canonical/json.js';
import type { CardAuthzPayload } from '../canonical/json.js';

import type { CounterAdvanceResult } from './card-counter.js';
import type { PinGate } from './pin-gate.js';
import { ntag424Manager } from './ntag424.js';
import type { CardCounterStore } from './ntag424.js';

// ---------------------------------------------------------------------------
// 1. The values the gate consumes and returns
// ---------------------------------------------------------------------------

/** The only payload version this gate builds. Must equal the `card-authz` tag version. */
export const CARD_AUTHZ_TOKEN_VERSION = 1;

/** The only operation the `card-authz` domain carries in v1. */
export const CARD_AUTHZ_OPERATION = 'sign_event' as const;

/**
 * The NIP-01 event the gate is about to authorise.
 *
 * This is the minimal set of values whose NIP-01 serialisation IS the event id.
 * The gate never accepts a pre-computed id: it computes {@link nip01EventHash}
 * from this object and, on the success path, the branded result
 * (`AuthorizedSigningRequest`, `13` §7.1) carries the same object forward so the
 * signing step signs the event the card authorised.
 */
export interface SigningRequest {
  readonly kind: number;
  readonly created_at: number;
  readonly tags: readonly (readonly string[])[];
  readonly content: string;
}

/**
 * What the UI hands to the gate after a tap. It carries the SUN message verbatim
 * and the token; it does NOT carry a parsed uid, counter or event hash, because
 * every one of those is derived by the verifier from the message and the request.
 */
export interface CardAuthorization {
  /** Exactly as the reader produced it: `?uid=<hex>&ctr=<hex>&cmac=<hex>`. */
  readonly sun_message: string;
  /** 64 lowercase hex: `HMAC-SHA256(ceremony_key, card_authz_payload)`. */
  readonly operation_token: string;
}

/**
 * The four ways the card arm can refuse.
 *
 * Two vocabularies for two layers (`09` §7.7): these are the verifier's, and the
 * bunker maps them verbatim into its nineteen-code union at 3r. The gate's own
 * errors (`pin-not-verified`, `pin-state-unreadable`, `pin-uid-invalid`) are
 * mapped to `card-verifier-unavailable` here, in one place.
 */
export type CardAuthorizationFailure =
  | 'card-sun-invalid'
  | 'card-counter-stale'
  | 'card-token-invalid'
  | 'card-verifier-unavailable';

/** The discriminated verdict. */
export type CardAuthorizationVerdict =
  | { readonly ok: true }
  | { readonly ok: false; readonly reason: CardAuthorizationFailure };

/**
 * The gate instance that verified the PIN, handed to the verifier (C-G2c-5,
 * `13` §7.2). It is the per-uid instance from the hook's one-gate-per-uid cache
 * (`useNfc.tsx:159-166`), not a new gate: only that instance holds the live
 * `ceremony_key` (PIN-2, PIN-4).
 */
export interface PinGateHandle {
  readonly card_uid: string;
  readonly gate: PinGate;
}

/** The SUN key for a card (`nfc/{cardUid}.k2`), or null when the card is not registered. */
export interface CardSunKeyStore {
  getSunKey(cardUid: string): Promise<Uint8Array | null>;
}

/**
 * The counter store the verifier requires (PIN/§7.9): the `ntag424` seam plus the
 * serialised `advance`, which is the only operation that performs the
 * read-check-write inside one critical section.
 */
export interface CardCounterAdvanceStore extends CardCounterStore {
  advance(cardUid: string, counter: number): Promise<CounterAdvanceResult>;
}

/** The CMAC check, injected so the seam is explicit and the module stays testable. */
export type SunMessageVerifier = (
  sunMessage: string,
  sunKeyHex: string,
) => Promise<{ valid: boolean; error?: string }>;

/** What the card arm is asked to authorise. */
export interface CardAuthorizationInput {
  readonly card_authorization: CardAuthorization;
  readonly signing_request: SigningRequest;
  readonly subject_pubkey: string;
}

/**
 * Injected into the delegated path so `bunker.ts` stays free of key material
 * (its module header's LINT INVARIANT, `bunker.ts:17-21`).
 */
export interface CardAuthorizationVerifier {
  verify(input: CardAuthorizationInput): Promise<CardAuthorizationVerdict>;
}

/** Construction options. Every key-material seam is explicit and nullable-once. */
export interface CardAuthorizationVerifierOptions {
  /** The gate whose `verifyPin` established the ceremony key; null when absent. */
  readonly gate: PinGateHandle | null;
  /** The mandatory counter store; null is a typed refusal, never a skip. */
  readonly counterStore: CardCounterAdvanceStore | null;
  /** The SUN-key source; null is a typed refusal. */
  readonly sunKeys: CardSunKeyStore | null;
  /** The CMAC seam. Defaults to `ntag424`'s `verifySUNMessage`. */
  readonly verifySun?: SunMessageVerifier;
}

// ---------------------------------------------------------------------------
// 2. The strict SUN parser (§7.4 step 1)
// ---------------------------------------------------------------------------

/** The three-and-only parameters, in the exact lowercase spellings the reader emits. */
const SUN_PARAMETERS = ['uid', 'ctr', 'cmac'] as const;

/** `^[0-9a-f]{8,16}$` — §8.3's card-uid grammar. */
const CARD_UID_SHAPE = /^[0-9a-f]{8,16}$/;
/** `^[0-9a-f]{6}$` — three counter bytes, lowercase hex. */
const COUNTER_SHAPE = /^[0-9a-f]{6}$/;
/**
 * `^[0-9a-f]{32}$` — a sixteen-byte AES-128-CMAC, lowercase hex.
 *
 * `09` §7.4 step 1 writes this grammar as `^[0-9a-f]{16}$`, which is half the
 * tag `cmac.ts` produces and compares: `verifyCmac` refuses a length mismatch
 * (`cmac.ts:91`) and `sunCmac` emits RFC 4493's 16-byte tag. Taking the published
 * characters literally would make EVERY genuine SUN message fail closed, so C6.1's
 * happy path would be unrepresentable. The implementation therefore admits the
 * only length the existing verifier can accept — 32 hex characters — and this
 * deviation is recorded rather than silently "fixed" in the design text. It
 * refuses everything the stricter reading refuses, and additionally refuses
 * nothing a real tag can produce.
 */
const CMAC_SHAPE = /^[0-9a-f]{32}$/;
/** `^[0-9a-f]{64}$` — 32 bytes of HMAC-SHA256, lowercase hex. */
const TOKEN_SHAPE = /^[0-9a-f]{64}$/;
/** `^[0-9a-f]{64}$` — a hex pubkey. */
const PUBKEY_SHAPE = /^[0-9a-f]{64}$/;

/** A strictly parsed SUN message. */
export interface ParsedSunMessage {
  readonly uid: string;
  readonly counterHex: string;
  readonly cmacHex: string;
  /** The counter as an integer, decoded little-endian exactly as `ntag424` does. */
  readonly counter: number;
}

/**
 * Parse a SUN message STRICTLY, or return null.
 *
 * The existing `ntag424.decodeSUNMessage` (`:304-330`) is **not** reused: it
 * accepts `UID`/`CTR`/`CMAC` aliases, defaults a missing counter to `"000000"`,
 * and ignores unknown parameters. A lenient parser in an authorisation path is
 * malleability, and a strict parser is cheaper than reasoning about it.
 *
 * Refused here, all as `card-sun-invalid`: fewer or more than three parameters;
 * an empty, duplicated or unknown parameter name; an uppercase spelling; an empty
 * value; a uid that is not 8..16 lowercase hex (this is what rejects the
 * `vault:<npub>` synthetic uid); a counter that is not exactly six lowercase hex
 * digits (so no defaulting); a CMAC that is not exactly thirty-two (see
 * {@link CMAC_SHAPE} for why the design's sixteen cannot verify).
 *
 * The counter is decoded **little-endian**, matching `ntag424.ts:319-322`. The
 * byte order on the wire is `[REQUIRES VERIFICATION]` (RV-2) because
 * `satnamd`'s `parseScanPayload` reads the same three bytes big-endian; nothing
 * here depends on the two floors being comparable, and this module never reads a
 * `satnamd` counter.
 */
export function parseSunMessageStrict(sunMessage: string): ParsedSunMessage | null {
  if (typeof sunMessage !== 'string') return null;

  const raw = sunMessage.startsWith('?') ? sunMessage.slice(1) : sunMessage;
  if (raw.length === 0) return null;

  const parts = raw.split('&');
  if (parts.length !== SUN_PARAMETERS.length) return null;

  const values = new Map<string, string>();
  for (const part of parts) {
    const separator = part.indexOf('=');
    // `separator === 0` is an empty name; there is no value that can contain `=`
    // in this grammar, so the first separator is the only one.
    if (separator <= 0) return null;
    const name = part.slice(0, separator);
    const value = part.slice(separator + 1);
    if (values.has(name)) return null; // no duplicates
    if (!(SUN_PARAMETERS as readonly string[]).includes(name)) return null; // no extras, no aliases
    values.set(name, value);
  }

  const uid = values.get('uid');
  const ctrHex = values.get('ctr');
  const cmacHex = values.get('cmac');
  if (uid === undefined || ctrHex === undefined || cmacHex === undefined) return null;
  if (!CARD_UID_SHAPE.test(uid)) return null;
  if (!COUNTER_SHAPE.test(ctrHex)) return null;
  if (!CMAC_SHAPE.test(cmacHex)) return null;

  const ctrBytes = hexToBytes(ctrHex);
  const counter =
    (ctrBytes[0] ?? 0) | ((ctrBytes[1] ?? 0) << 8) | ((ctrBytes[2] ?? 0) << 16);

  return { uid, counterHex: ctrHex, cmacHex, counter };
}

// ---------------------------------------------------------------------------
// 3. The event id and the payload (§7.3)
// ---------------------------------------------------------------------------

/** True when the value can be serialised as a NIP-01 event at all. */
function isSigningRequest(value: unknown): value is SigningRequest {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Partial<SigningRequest>;
  if (typeof candidate.kind !== 'number' || !Number.isSafeInteger(candidate.kind) || candidate.kind < 0) {
    return false;
  }
  if (
    typeof candidate.created_at !== 'number' ||
    !Number.isSafeInteger(candidate.created_at) ||
    candidate.created_at < 0
  ) {
    return false;
  }
  if (typeof candidate.content !== 'string') return false;
  if (!Array.isArray(candidate.tags)) return false;
  return candidate.tags.every(
    (tag) => Array.isArray(tag) && tag.every((entry) => typeof entry === 'string'),
  );
}

/**
 * The NIP-01 event id of the request, under a given signing subject.
 *
 * ```
 * event_hash = lowercase_hex(SHA-256(utf8(JSON.stringify([
 *   0, subject_pubkey, created_at, kind, tags, content
 * ]))))
 * ```
 *
 * This is the standard NIP-01 serialisation and the same value the signing step
 * produces as the event's `id`, which is what makes the token event-bound.
 */
export function nip01EventHash(request: SigningRequest, subjectPubkey: string): string {
  const encoded = JSON.stringify([
    0,
    subjectPubkey,
    request.created_at,
    request.kind,
    request.tags,
    request.content,
  ]);
  return bytesToHex(sha256(utf8ToBytes(encoded)));
}

function concat(...parts: readonly Uint8Array[]): Uint8Array {
  let total = 0;
  for (const part of parts) total += part.length;
  const joined = new Uint8Array(total);
  let offset = 0;
  for (const part of parts) {
    joined.set(part, offset);
    offset += part.length;
  }
  return joined;
}

/**
 * `card_authz_payload = domain_tag("card-authz", token_version) || utf8(canonical_json({...}))`
 * (§7.3).
 *
 * The UI mints the token through this same function, so the bytes the gate
 * verifies are the bytes the UI signed. Going through the leaf canonicaliser
 * (§11.2) is what keeps the tag/payload version rule and the closed member set
 * enforced in one place.
 */
export function buildCardAuthorizationPayload(payload: CardAuthzPayload): Uint8Array {
  const canonical = canonicalJson('card-authz', payload);
  return concat(domainTag('card-authz', payload.token_version), utf8ToBytes(canonical));
}

// ---------------------------------------------------------------------------
// 4. The SUN-key source
// ---------------------------------------------------------------------------

/**
 * Bind a vault to the SUN-key seam.
 *
 * The key is read from `nfc/{cardUid}.k2` — the convention `proof-of-life.ts:251`
 * already uses — and an absent key is `null`, which the verifier maps to
 * `card-sun-invalid`.
 */
export function createVaultSunKeyStore(ops: {
  getNfcKey(cardUid: string, keySlot: 'k1' | 'k2'): Promise<Uint8Array>;
}): CardSunKeyStore {
  return {
    async getSunKey(cardUid: string): Promise<Uint8Array | null> {
      try {
        return await ops.getNfcKey(cardUid, 'k2');
      } catch {
        // An unregistered card has no SUN key. Absence is a refusal, and the
        // vault's error text is never surfaced (it names a slot, not a secret).
        return null;
      }
    },
  };
}

// ---------------------------------------------------------------------------
// 5. The verifier
// ---------------------------------------------------------------------------

function refuse(reason: CardAuthorizationFailure): CardAuthorizationVerdict {
  return { ok: false, reason };
}

/** The CMAC check the verifier uses unless one is injected. */
const defaultVerifySun: SunMessageVerifier = (sunMessage, sunKeyHex) =>
  ntag424Manager.verifySUNMessage(sunMessage, sunKeyHex);

/**
 * Build the card authorisation verifier.
 *
 * The order is `09` §7.4's, and every step fails closed:
 *
 *   0. construction seams present — no handle, no counter store or no SUN-key
 *      source is `card-verifier-unavailable`, never a skip;
 *   1. strict-parse the SUN message — `card-sun-invalid`;
 *   2. the handle must name the parsed card — `card-verifier-unavailable`
 *      (C-G2c-5: a handle for card X cannot verify card Y);
 *   3. load the SUN key from `nfc/{uid}.k2` — absent is `card-sun-invalid`;
 *   4. verify the CMAC through `ntag424`'s `verifySUNMessage`, fed the
 *      strict-parsed values re-emitted canonically so its lenient decoder never
 *      sees anything the strict parser refused — `card-sun-invalid`;
 *   5. advance the counter through the mandatory store, after CMAC success —
 *      `card-counter-stale`;
 *   6. compute the event hash from the request, rebuild the payload, and verify
 *      the token through the handed gate — `card-token-invalid`, or
 *      `card-verifier-unavailable` when the gate has no live key.
 *
 * The token's hex shape is checked before the tap is spent: a malformed token is
 * `card-token-invalid` without consuming a counter advance. The bunker's own 3q
 * check (`card-authorization-mismatch`) runs earlier still, so the delegated path
 * never reaches this branch with a non-hex token.
 */
export function createCardAuthorizationVerifier(
  options: CardAuthorizationVerifierOptions,
): CardAuthorizationVerifier {
  const verifySun = options.verifySun ?? defaultVerifySun;

  return {
    async verify(input: CardAuthorizationInput): Promise<CardAuthorizationVerdict> {
      const gate = options.gate;
      const counterStore = options.counterStore;
      const sunKeys = options.sunKeys;
      if (gate === null || counterStore === null || sunKeys === null) {
        return refuse('card-verifier-unavailable');
      }

      const parsed = parseSunMessageStrict(input.card_authorization.sun_message);
      if (parsed === null) return refuse('card-sun-invalid');

      // PIN-6 / `13` §8.2: the card verifier requires a CARD uid. A gate for the
      // software registration uid can never authorise a tap, whatever the parsed
      // uid says — so this is checked before the uid comparison rather than
      // relying on the two grammars being disjoint.
      if (gate.gate.getUidKind() !== 'card') return refuse('card-verifier-unavailable');

      // C-G2c-5: the handle must be the gate for THIS card. A mismatch is a
      // wiring failure, not a bad tap, so it is reported as unavailability.
      if (parsed.uid !== gate.card_uid) return refuse('card-verifier-unavailable');

      if (!TOKEN_SHAPE.test(input.card_authorization.operation_token)) {
        return refuse('card-token-invalid');
      }

      let sunKey: Uint8Array | null;
      try {
        sunKey = await sunKeys.getSunKey(parsed.uid);
      } catch {
        return refuse('card-sun-invalid');
      }
      if (sunKey === null) return refuse('card-sun-invalid');

      // Re-emit the strict-parsed values: the canonical spelling is what the
      // lenient decoder inside verifySUNMessage receives, so its aliasing and
      // defaulting branches have nothing to act on.
      const canonicalSunMessage = `?uid=${parsed.uid}&ctr=${parsed.counterHex}&cmac=${parsed.cmacHex}`;
      let sunResult: { valid: boolean };
      try {
        sunResult = await verifySun(canonicalSunMessage, bytesToHex(sunKey));
      } catch {
        return refuse('card-sun-invalid');
      }
      if (!sunResult.valid) return refuse('card-sun-invalid');

      // Advance only after CMAC success (§7.9), matching `ntag424.ts:261-265`
      // and the server's `advanceCounter` ordering, so a tampered tap can never
      // raise the floor.
      let advance: CounterAdvanceResult;
      try {
        advance = await counterStore.advance(parsed.uid, parsed.counter);
      } catch {
        // A store that cannot read its floor must refuse, never skip: an
        // unreadable floor is a replay window, so it fails closed as stale.
        return refuse('card-counter-stale');
      }
      if (!advance.advanced) return refuse('card-counter-stale');

      if (!isSigningRequest(input.signing_request) || !PUBKEY_SHAPE.test(input.subject_pubkey)) {
        return refuse('card-token-invalid');
      }

      const eventHash = nip01EventHash(input.signing_request, input.subject_pubkey);
      const payload = buildCardAuthorizationPayload({
        card_uid: parsed.uid,
        event_hash: eventHash,
        kind: input.signing_request.kind,
        operation: CARD_AUTHZ_OPERATION,
        subject_pubkey: input.subject_pubkey,
        sun_counter: parsed.counter,
        token_version: CARD_AUTHZ_TOKEN_VERSION,
      });

      try {
        const matches = await gate.gate.verifyOperationToken(
          payload,
          hexToBytes(input.card_authorization.operation_token),
        );
        return matches ? { ok: true } : refuse('card-token-invalid');
      } catch {
        // Every gate error — `pin-not-verified` (no live ceremony key, lease
        // expired, or a different gate instance) and `pin-state-unreadable`
        // alike — is "this verifier cannot verify", not "this token is wrong".
        // The gate's three-code vocabulary is mapped to one here, in one place
        // (`09` §7.7).
        return refuse('card-verifier-unavailable');
      }
    },
  };
}

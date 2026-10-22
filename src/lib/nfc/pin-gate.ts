/**
 * @module nfc/pin-gate
 * @description PIN gate state machine for NFC-triggered identity operations.
 *
 * Every NFC-triggered operation that modifies identity state requires PIN
 * confirmation before execution.
 *
 * PIN verification flow (from spec §5.3):
 * 1. User taps card → CMAC verified client-side.
 * 2. UI presents PIN entry dialog.
 * 3. User enters PIN (4–8 digits).
 * 4. Client derives verifier: argon2id(pin, card_uid_as_salt, { m: 65536, t: 3, p: 4 }) → 32 bytes.
 * 5. Client compares verifier against stored verifier in OPFS Vault at nfc/{card_uid}.pin_verifier.
 * 6. If PIN is correct: establish a transient ceremony key, under which a
 *    PIN-bound operation token is computed over a domain-tagged payload.
 *
 * Uses @noble/hashes/argon2 (pure-JS, audited) for PIN key derivation.
 * The argon2id implementation supports all parameters including parallelism.
 *
 * ---------------------------------------------------------------------------
 * PIN-PATH INTEGRITY (design `09` §7.8 as amended by `13` §8, PIN-1 to PIN-6)
 * ---------------------------------------------------------------------------
 * "PIN-protected" is only true if the PIN is a limited, accounted,
 * single-purpose secret. Four defects in the original gate made it not one,
 * and each of the six requirements below closes one:
 *
 * - PIN-1 — the persisted attempt record is loaded BEFORE the lockout test, so
 *   a fresh gate instance over a locked vault refuses without deriving a key.
 *   The original order tested only in-memory state first and therefore let a
 *   page reload buy one attempt, and a correct guess cleared the lockout.
 * - PIN-2 — {@link PinGate.createOperationToken} takes no PIN. The token path
 *   can only use a live ceremony key established by a successful
 *   {@link PinGate.verifyPin}, so it is no longer an unaccounted guessing
 *   oracle: every wrong PIN must go through the attempt counter.
 * - PIN-3 — an unreadable attempt record raises
 *   {@link PinGateError} `pin-state-unreadable` instead of resetting to a clean
 *   slate. A lockout that a deleted file clears is not a lockout.
 * - PIN-4 — the ceremony key is transient: it lives only in this instance, and
 *   is zeroized on lease expiry ({@link PIN_LEASE_MS}), a failed `verifyPin`,
 *   lockout, {@link PinGate.dispose}, and after one successful token
 *   verification. No copy is written to the vault.
 * - PIN-5 — the ceremony key is domain-separated from the vault's NFC wrapping
 *   key: `HMAC-SHA256(argon2id(pin, uid, …), ascii("satnam:pin-token-key:1"))`.
 *   The stored verifier format is unchanged, so existing PINs keep working.
 * - PIN-6 — a uid is validated by PURPOSE, with two closed grammars, before it
 *   reaches a salt or a path: card `^[0-9a-f]{8,16}$`, software
 *   `^vault:npub1[bech32]{58}$`. `Vault.path` does not sanitise and
 *   `storeNfcKey` does not validate, so the gate is the last place this can be
 *   stopped.
 *
 * **The honest limit PIN-5 does not remove.** The vault stores the argon2id
 * output, and the ceremony key is derivable from it, so a reader of the
 * UNLOCKED vault can mint a valid token without the PIN. PIN-5 separates the
 * token key from the *wrapping* key; it does not make the token key
 * unreadable, and the stored verifier is still byte-identical to the vault's
 * wrapping key (the stage-two triage item in `11` Part 4). The accurate claim
 * is therefore: the PIN is a factor against an adversary who has the device but
 * not the unlocked vault — the theft case — and not against one who has both.
 *
 * @see SPECIFICATION.md §5.3 — PIN Gate
 * @see 09-design-final-engineering-lead.md §7.8 — the six PIN requirements
 */

import { argon2id } from '@noble/hashes/argon2';
import { hmac } from '@noble/hashes/hmac';
import { sha256 } from '@noble/hashes/sha256';
import { utf8ToBytes } from '@noble/hashes/utils';

import type { VaultOps } from '../vault/types.js';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/**
 * Which closed uid grammar a gate's identifier matched (PIN-6, `13` §8.2).
 *
 * The kind is recorded so a caller can require `card` — the card authorisation
 * verifier refuses a `software` uid, because the registration PIN is not a card
 * authorisation.
 */
export type PinGateUidKind = 'card' | 'software';

/** The gate's own typed failures. None of these is in the bunker's 19-code union. */
export type PinGateErrorCode =
  /** No live ceremony key: `verifyPin` has not succeeded, the lease expired, or the gate was disposed. */
  | 'pin-not-verified'
  /** The persisted attempt record is missing or corrupt — a refusal, never a reset (PIN-3). */
  | 'pin-state-unreadable'
  /** The uid matches neither closed grammar, so it must not reach a salt or a path (PIN-6). */
  | 'pin-uid-invalid';

/**
 * A typed gate failure.
 *
 * Two vocabularies for two layers (`09` §7.7): the gate raises these, and the
 * card authorisation verifier maps any gate error to `card-verifier-unavailable`
 * in one place. Messages name the rule and never echo the PIN, the uid or key
 * material.
 */
export class PinGateError extends Error {
  readonly code: PinGateErrorCode;

  constructor(code: PinGateErrorCode, message: string) {
    super(message);
    this.name = 'PinGateError';
    this.code = code;
  }
}

export interface PinGateConfig {
  /** Card UID — used as argon2id salt for PIN derivation. */
  cardUid: string;
  /** Maximum PIN attempts before lockout. Default: 5 */
  maxAttempts: number;
  /** Lockout duration in milliseconds. Default: 300_000 (5 min) */
  lockoutDuration: number;
}

export type PinGateState =
  | 'idle'
  | 'awaiting_pin'
  | 'verifying'
  | 'verified'
  | 'locked_out'
  | 'failed';

/** PIN-gated operations per spec §5.3 */
export type PinGatedOperation =
  | 'contact_add'
  | 'contact_remove'
  | 'proof_of_life'
  | 'payment_above_threshold'
  | 'group_membership_change'
  | 'agent_delegation_change'
  /** NIP-17 DM to a PoL-verified contact requires NFC card tap + PIN */
  | 'message_send'
  /** Zap payment to a PoL-verified contact requires NFC card tap + PIN */
  | 'zap_send';

/** argon2id parameters per spec §5.3 */
const ARGON2_PARAMS = { m: 65536, t: 3, p: 4 } as const;

/** Derived key length (bytes) */
const KEY_LEN = 32;

/**
 * Ceremony-key lease (PIN-4). Matches the default `lockoutDuration` (5 min): a
 * key that outlived the lockout window would let a walk-away device sign after
 * the gate had already decided the ceremony was over.
 */
export const PIN_LEASE_MS = 5 * 60 * 1000;

/**
 * Domain separation for the ceremony key (PIN-5):
 * `ceremony_key = HMAC-SHA256(argon2id(pin, card_uid, …), ascii(this))`.
 *
 * The argon2id output itself is unchanged, so the stored verifier format does
 * not change and existing PINs keep working. `vault.ts`'s
 * `deriveNfcWrappingKey` continues to return the raw argon2id output for vault
 * unlocking; the token key is a different 32 bytes derived from it.
 */
const CEREMONY_KEY_LABEL = 'satnam:pin-token-key:1';

/**
 * The **card** uid grammar (PIN-6): the form the N424 reader produces and the
 * card authorisation verifier parses from the SUN message.
 */
const CARD_UID_SHAPE = /^[0-9a-f]{8,16}$/;

/**
 * The **software** uid grammar (PIN-6, corrected by `13` §8.1–§8.2): the form
 * `AuthPage.tsx:653` builds from `encodeNpub`'s bech32 output — `vault:` plus
 * `npub1` plus 58 bech32 data characters.
 *
 * The verdict's suggested `^vault:[0-9a-f]{64}$` would have rejected the live
 * registration uid, because the suffix is a bech32 npub, not hex. The
 * character class is the Bech32 data alphabet. There is no third form, and
 * "anything starting with `vault:`" is deliberately NOT exempted: an arbitrary
 * suffix would lose the traversal protection for that prefix.
 */
const SOFTWARE_UID_SHAPE = /^vault:npub1[qpzry9x8gf2tvdw0s3jn54khce6mua7l]{58}$/;

// ---------------------------------------------------------------------------
// Attempt state persistence helpers
// ---------------------------------------------------------------------------

interface AttemptState {
  count: number;
  lockedUntil: number; // unix ms, 0 = not locked
}

/** The 16-byte `k2` record: count (u32 LE) then lockedUntil (f64 LE). */
const ATTEMPT_RECORD_BYTES = 16;

/**
 * Classify a uid against the two closed grammars (PIN-6).
 *
 * @returns `'card'`, `'software'`, or null when it matches neither — in which
 *          case the caller refuses before any derive, store, load or path build.
 */
export function classifyPinGateUid(uid: string): PinGateUidKind | null {
  if (typeof uid !== 'string') return null;
  if (CARD_UID_SHAPE.test(uid)) return 'card';
  if (SOFTWARE_UID_SHAPE.test(uid)) return 'software';
  return null;
}

// ---------------------------------------------------------------------------
// PinGate Class
// ---------------------------------------------------------------------------

export class PinGate {
  private state: PinGateState = 'idle';
  private attemptState: AttemptState = { count: 0, lockedUntil: 0 };

  /** The transient token key (PIN-4). Never written to the vault. */
  private ceremonyKey: Uint8Array | null = null;
  /** When the live ceremony key stops being usable (unix ms). */
  private ceremonyKeyExpiresAt = 0;
  /** Set by {@link dispose}; a disposed gate can never verify a token again. */
  private disposed = false;

  /** Which grammar the uid matched (PIN-6); resolved once, in the constructor. */
  private readonly uidKind: PinGateUidKind;

  constructor(
    private readonly vault: VaultOps,
    private readonly config: PinGateConfig,
  ) {
    this.uidKind = requirePinGateUid(config.cardUid);
  }

  // -------------------------------------------------------------------------
  // Public API
  // -------------------------------------------------------------------------

  /** Which closed uid grammar this gate's identifier matched (PIN-6). */
  getUidKind(): PinGateUidKind {
    return this.uidKind;
  }

  /**
   * Set up a new PIN for a card.
   *
   * Derives verifier: argon2id(pin, card_uid_as_salt, {m:65536,t:3,p:4}) → 32 bytes.
   * Stores verifier in OPFS Vault at nfc/{card_uid}.pin_verifier.
   *
   * Setup does NOT establish a ceremony key: setting a PIN is not a
   * verification, and PIN-2 requires a successful `verifyPin` before any token
   * can be minted.
   *
   * @param pin - PIN string (4–8 digits)
   */
  async setupPin(pin: string): Promise<void> {
    if (!this.vault.isUnlocked()) {
      throw new Error('Vault must be unlocked to set up PIN');
    }
    this.assertUid();

    const verifier = await this._deriveVerifier(pin);
    await this._storeVerifier(verifier);
    this.attemptState = { count: 0, lockedUntil: 0 };
    await this._persistAttemptState();
    this._zeroizeCeremonyKey();
    this.state = 'idle';
  }

  /**
   * Verify a PIN entry.
   *
   * PIN-1: the persisted attempt record is loaded **first**, and the lockout is
   * tested against the loaded value. A fresh `PinGate` over a vault that holds a
   * future `lockedUntil` therefore refuses **without deriving a key** — the
   * reload bypass is closed.
   *
   * PIN-3: a missing or corrupt record raises `pin-state-unreadable` rather than
   * resetting to `{count: 0, lockedUntil: 0}`.
   *
   * On success a transient ceremony key is established (PIN-4, PIN-5). On
   * failure, on lockout, and on any internal error the key is zeroized.
   *
   * @param pin - PIN string to verify
   * @returns true if PIN is correct, false otherwise
   * @throws {Error} when the vault is locked
   * @throws {PinGateError} `pin-uid-invalid` or `pin-state-unreadable`
   */
  async verifyPin(pin: string): Promise<boolean> {
    if (!this.vault.isUnlocked()) {
      throw new Error('Vault must be unlocked to verify PIN');
    }
    this.assertUid();
    if (this.disposed) {
      this.state = 'failed';
      throw new PinGateError('pin-not-verified', 'PIN gate has been disposed');
    }

    // PIN-1 + PIN-3: load the persisted record BEFORE testing the lockout, and
    // refuse (never reset) when it cannot be read.
    await this._loadAttemptState();

    if (this.isLockedOut()) {
      this._zeroizeCeremonyKey();
      this.state = 'locked_out';
      return false;
    }

    this.state = 'verifying';

    try {
      const storedVerifier = await this._loadVerifier();
      const inputVerifier = await this._deriveVerifier(pin);

      const match = timingSafeEqual(inputVerifier, storedVerifier);

      if (match) {
        this.resetAttempts();
        await this._persistAttemptState();
        await this._establishCeremonyKey(inputVerifier);
        this.state = 'verified';
        return true;
      }

      // PIN-4: a failed entry invalidates any key an earlier success left live.
      this._zeroizeCeremonyKey();
      this.attemptState.count += 1;
      if (this.attemptState.count >= this.config.maxAttempts) {
        this.attemptState.lockedUntil = Date.now() + this.config.lockoutDuration;
        this.state = 'locked_out';
      } else {
        this.state = 'failed';
      }
      await this._persistAttemptState();
      return false;
    } catch (error) {
      if (error instanceof PinGateError) throw error;
      this._zeroizeCeremonyKey();
      this.state = 'failed';
      return false;
    }
  }

  /**
   * Create a PIN-bound operation token over a payload the caller has built.
   *
   * PIN-2: this method takes **no PIN**. The key is the live ceremony key
   * established by a successful {@link verifyPin} in this same instance, so a
   * caller can no longer test a guess here — every wrong PIN must be presented
   * to `verifyPin`, which counts attempts and enforces the lockout.
   *
   * `operation_token = HMAC-SHA256(ceremony_key, operation_payload)`.
   *
   * @param operationPayload - The domain-tagged canonical payload (§7.3)
   * @returns 32-byte HMAC-SHA256 token
   * @throws {PinGateError} `pin-not-verified` when no live ceremony key exists
   */
  async createOperationToken(operationPayload: Uint8Array): Promise<Uint8Array> {
    const key = this.requireLiveCeremonyKey();
    return hmac(sha256, key, operationPayload);
  }

  /**
   * Verify a PIN-bound operation token (PIN-2's second half).
   *
   * Comparison is constant-time. A successful verification **consumes** the
   * ceremony key (PIN-4): one PIN entry authorises one token, which is what makes
   * the ceremony single-use without a replay ledger.
   *
   * @param operationPayload - The payload rebuilt by the verifier, never caller-supplied bytes
   * @param token - The 32-byte token to check
   * @returns true when the token is the HMAC of the payload under the live key
   * @throws {PinGateError} `pin-not-verified` when no live ceremony key exists
   */
  async verifyOperationToken(
    operationPayload: Uint8Array,
    token: Uint8Array,
  ): Promise<boolean> {
    const key = this.requireLiveCeremonyKey();
    const expected = hmac(sha256, key, operationPayload);
    const match = timingSafeEqual(expected, token);
    if (match) {
      this._zeroizeCeremonyKey();
    }
    return match;
  }

  /**
   * Drop the ceremony key and refuse all later token operations (PIN-4).
   *
   * Call this when the UI closes the ceremony surface. It is idempotent and
   * never throws.
   */
  dispose(): void {
    this._zeroizeCeremonyKey();
    this.disposed = true;
    this.state = 'idle';
  }

  /**
   * Returns true if the gate is currently locked out.
   *
   * Reads the in-memory record, which `verifyPin` refreshes from the vault
   * before this test (PIN-1). A caller that wants the persisted verdict must go
   * through `verifyPin`, which loads first.
   */
  isLockedOut(): boolean {
    if (this.attemptState.lockedUntil === 0) return false;
    if (Date.now() < this.attemptState.lockedUntil) return true;
    // Lockout expired — reset
    this.attemptState = { count: 0, lockedUntil: 0 };
    return false;
  }

  /**
   * Remaining lockout time in milliseconds (0 if not locked out).
   */
  getRemainingLockout(): number {
    if (!this.isLockedOut()) return 0;
    return Math.max(0, this.attemptState.lockedUntil - Date.now());
  }

  /**
   * Current state machine state.
   */
  getState(): PinGateState {
    if (this.isLockedOut()) return 'locked_out';
    return this.state;
  }

  /**
   * Number of remaining attempts before lockout.
   */
  getRemainingAttempts(): number {
    return Math.max(0, this.config.maxAttempts - this.attemptState.count);
  }

  /**
   * Returns true if a PIN verifier has been set up for this card.
   */
  async hasPinSetup(): Promise<boolean> {
    this.assertUid();
    try {
      await this._loadVerifier();
      return true;
    } catch {
      return false;
    }
  }

  // -------------------------------------------------------------------------
  // Private helpers
  // -------------------------------------------------------------------------

  /** PIN-6: refuse a uid that matches neither closed grammar. Cheap; idempotent. */
  private assertUid(): void {
    if (classifyPinGateUid(this.config.cardUid) === null) {
      // The value is never echoed: a rejected identifier must not be copied
      // into a log or an error report.
      throw new PinGateError(
        'pin-uid-invalid',
        'card uid matches neither the card nor the software grammar',
      );
    }
  }

  /**
   * Derive the 32-byte PIN verifier via argon2id.
   * Salt = UTF-8 bytes of cardUid (hex string or `vault:npub1…`, validated).
   */
  private async _deriveVerifier(pin: string): Promise<Uint8Array> {
    return argon2id(utf8ToBytes(pin), utf8ToBytes(this.config.cardUid), {
      t: ARGON2_PARAMS.t,
      m: ARGON2_PARAMS.m,
      p: ARGON2_PARAMS.p,
      dkLen: KEY_LEN,
    });
  }

  /**
   * PIN-5: derive the ceremony key from the argon2id output.
   *
   * `HMAC-SHA256(verifier, ascii("satnam:pin-token-key:1"))` — a different 32
   * bytes from the KEK the vault uses for NFC unlocking, so one secret no longer
   * serves as both a MAC key and a key-encryption key.
   */
  private deriveCeremonyKey(verifier: Uint8Array): Uint8Array {
    return hmac(sha256, verifier, utf8ToBytes(CEREMONY_KEY_LABEL));
  }

  /** Materialise a ceremony key with a fresh lease (PIN-4). */
  private async _establishCeremonyKey(verifier: Uint8Array): Promise<void> {
    this._zeroizeCeremonyKey();
    const key = this.deriveCeremonyKey(verifier);
    this.ceremonyKey = key;
    this.ceremonyKeyExpiresAt = Date.now() + PIN_LEASE_MS;
  }

  /**
   * The live ceremony key, or a typed refusal.
   *
   * Zeroizes on lease expiry so an expired key is not merely ignored — the
   * bytes are gone.
   */
  private requireLiveCeremonyKey(): Uint8Array {
    if (this.disposed) {
      throw new PinGateError('pin-not-verified', 'PIN gate has been disposed');
    }
    if (this.ceremonyKey === null) {
      throw new PinGateError(
        'pin-not-verified',
        'no live ceremony key: verifyPin must succeed in this gate instance first',
      );
    }
    if (Date.now() >= this.ceremonyKeyExpiresAt) {
      this._zeroizeCeremonyKey();
      throw new PinGateError(
        'pin-not-verified',
        'the ceremony key lease has expired; the PIN must be entered again',
      );
    }
    return this.ceremonyKey;
  }

  /** PIN-4: zero the key bytes and clear the lease. Never leaves a copy behind. */
  private _zeroizeCeremonyKey(): void {
    if (this.ceremonyKey !== null) {
      this.ceremonyKey.fill(0);
      this.ceremonyKey = null;
    }
    this.ceremonyKeyExpiresAt = 0;
  }

  /**
   * Store verifier in OPFS Vault at a custom path via a small workaround.
   * The VaultOps interface doesn't have a raw put method — we use storeNfcKey
   * variant. Since pin_verifier is 32 bytes we store it as a synthetic key slot.
   *
   * Convention: cardUid + "#verifier" → k1 = first 16 bytes, k2 = last 16 bytes.
   * PIN-6 guarantees the uid carries no `/`, `\`, `.` or `#` of its own, so the
   * `#verifier` suffix cannot be confused with a caller-supplied path fragment.
   */
  private async _storeVerifier(verifier: Uint8Array): Promise<void> {
    const lo = verifier.slice(0, 16);
    const hi = verifier.slice(16, 32);
    await this.vault.storeNfcKey(this.config.cardUid + '#verifier', 'k1', lo);
    await this.vault.storeNfcKey(this.config.cardUid + '#verifier', 'k2', hi);
  }

  private async _loadVerifier(): Promise<Uint8Array> {
    const lo = await this.vault.getNfcKey(this.config.cardUid + '#verifier', 'k1');
    const hi = await this.vault.getNfcKey(this.config.cardUid + '#verifier', 'k2');
    const verifier = new Uint8Array(32);
    verifier.set(lo, 0);
    verifier.set(hi, 16);
    return verifier;
  }

  /**
   * Persist the attempt record as one 16-byte `k2` block: count (u32 LE) then
   * lockedUntil (f64 LE).
   *
   * The original implementation also wrote a truncated JSON blob into `k1` that
   * nothing ever read (`09` §6.4, "dead write, no security effect"). That write
   * is removed: the record has exactly one representation.
   */
  private async _persistAttemptState(): Promise<void> {
    const countBuf = new Uint8Array(ATTEMPT_RECORD_BYTES);
    const view = new DataView(countBuf.buffer);
    view.setUint32(0, this.attemptState.count, true);
    view.setFloat64(4, this.attemptState.lockedUntil, true);
    await this.vault.storeNfcKey(this.config.cardUid + '#attempts', 'k2', countBuf);
  }

  /**
   * PIN-3: load the persisted attempt record, and refuse when it is missing,
   * short, or outside the shape this gate writes.
   *
   * The original `catch { this.attemptState = { count: 0, lockedUntil: 0 } }`
   * turned a deleted file into a clean slate — a lockout a file deletion clears
   * is not a lockout. Every failure here is `pin-state-unreadable`.
   */
  private async _loadAttemptState(): Promise<void> {
    let countBuf: Uint8Array;
    try {
      countBuf = await this.vault.getNfcKey(this.config.cardUid + '#attempts', 'k2');
    } catch {
      throw new PinGateError(
        'pin-state-unreadable',
        'the attempt record is absent or unreadable; refusing rather than resetting the counter (PIN-3)',
      );
    }
    if (!(countBuf instanceof Uint8Array) || countBuf.length < ATTEMPT_RECORD_BYTES) {
      throw new PinGateError(
        'pin-state-unreadable',
        'the attempt record is not the expected 16-byte block; refusing rather than resetting the counter (PIN-3)',
      );
    }
    const view = new DataView(countBuf.buffer, countBuf.byteOffset, countBuf.byteLength);
    const count = view.getUint32(0, true);
    const lockedUntil = view.getFloat64(4, true);
    // A record outside this shape is corrupt. It must refuse: a corrupted
    // counter that read as zero would re-open the guessing window the counter
    // exists to close.
    if (
      !Number.isInteger(count) ||
      count < 0 ||
      count > 1_000_000 ||
      !Number.isFinite(lockedUntil) ||
      lockedUntil < 0
    ) {
      throw new PinGateError(
        'pin-state-unreadable',
        'the attempt record is outside its written shape; refusing rather than resetting the counter (PIN-3)',
      );
    }
    this.attemptState = { count, lockedUntil };
  }

  private resetAttempts(): void {
    this.attemptState = { count: 0, lockedUntil: 0 };
  }
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Validate a uid against the two purpose-typed grammars (PIN-6).
 *
 * @throws {PinGateError} `pin-uid-invalid`
 */
function requirePinGateUid(uid: string): PinGateUidKind {
  const kind = classifyPinGateUid(uid);
  if (kind === null) {
    throw new PinGateError(
      'pin-uid-invalid',
      'card uid matches neither the card nor the software grammar',
    );
  }
  return kind;
}

/**
 * Constant-time comparison of two Uint8Arrays.
 * Prevents timing attacks that could reveal the verifier value.
 */
function timingSafeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= (a[i] ?? 0) ^ (b[i] ?? 0);
  }
  return diff === 0;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

/**
 * Create a gate for one uid.
 *
 * @throws {PinGateError} `pin-uid-invalid` when the uid matches neither grammar.
 *         Thrown here rather than at first use so an invalid identifier never
 *         reaches a salt or a vault path.
 */
export function createPinGate(vault: VaultOps, cardUid: string): PinGate {
  return new PinGate(vault, {
    cardUid,
    maxAttempts: 5,
    lockoutDuration: PIN_LEASE_MS,
  });
}

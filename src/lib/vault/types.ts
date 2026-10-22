/**
 * @module vault/types
 * @description TypeScript type definitions for the OPFS Vault module.
 *
 * The OPFS Vault is the root of all key custody in Satnam v2. Every secret
 * material — nsec keys, FROST shares, NWC URIs, NFC AES keys, NIP-46 pairing
 * state, agent credentials, and Cashu proofs — lives here and nowhere else.
 *
 * @see SPECIFICATION.md §2 — OPFS Vault
 */

// ---------------------------------------------------------------------------
// Vault Error Enum
// ---------------------------------------------------------------------------

/**
 * Typed vault error discriminant. Errors carry no data payloads — only the
 * variant name — to prevent key material or internal paths from appearing in
 * logs or error reports.
 *
 * @see SPECIFICATION.md §2.4 — Vault Security Invariants (invariant #5)
 */
export enum VaultError {
  /** Operation attempted while vault is locked (master key not in memory). */
  VaultLocked = 'VaultLocked',
  /** Requested identity (npub) does not exist in the vault. */
  IdentityNotFound = 'IdentityNotFound',
  /** Decryption of a vault entry failed — likely wrong key or corrupt data. */
  DecryptionFailed = 'DecryptionFailed',
  /** OPFS or IndexedDB storage quota exhausted. */
  StorageFull = 'StorageFull',
}

// ---------------------------------------------------------------------------
// Vault Configuration
// ---------------------------------------------------------------------------

/**
 * Vault configuration, settable by the Principal during initialization.
 * All timeout values are in milliseconds.
 */
export interface VaultConfig {
  /**
   * Idle timeout before the vault auto-locks (zeroes the master key from the
   * JavaScript heap). Defaults to 15 minutes. Clamped to [5 min, 60 min].
   *
   * @minimum 300_000 (5 minutes)
   * @maximum 3_600_000 (60 minutes)
   * @default 900_000 (15 minutes)
   */
  idleTimeoutMs: number;

  /**
   * OPFS root directory path within the Origin Private File System.
   * @default 'satnam/vault'
   */
  vaultRoot: string;
}

/** Default vault configuration values. */
export const DEFAULT_VAULT_CONFIG: VaultConfig = {
  idleTimeoutMs: 900_000, // 15 minutes
  vaultRoot: 'satnam/vault',
};

// ---------------------------------------------------------------------------
// Vault Subdirectory Categories
// ---------------------------------------------------------------------------

/** All permitted vault subdirectory names per SPECIFICATION.md §2.1. */
export type VaultDirectory =
  | 'identities'
  | 'frost'
  | 'nwc'
  | 'nfc'
  | 'nip46'
  | 'agents'
  | 'cashu'
  | 'sig4sats';

// ---------------------------------------------------------------------------
// NIP-46 Pairing State
// ---------------------------------------------------------------------------

/**
 * Encrypted NIP-46 Nostr Connect pairing session state.
 * Stored in vault/nip46/{session_id}.pairing
 *
 * Contains the ephemeral keypair used for NIP-46 encrypted communication and
 * the shared secret established during the pairing handshake.
 */
export interface Nip46PairingState {
  /** Hex-encoded ephemeral public key for this pairing session. */
  ephemeralPubkey: string;

  /** 32-byte raw ephemeral secret key for this pairing session. */
  ephemeralSecretKey: Uint8Array;

  /** Hex-encoded pubkey of the remote NIP-46 signer. */
  remotePubkey: string;

  /** Nostr Connect URI that initiated this session, if available. */
  connectUri?: string;

  /** ISO 8601 timestamp when this pairing session was established. */
  establishedAt: string;

  /** ISO 8601 expiry timestamp, if the session has a TTL. */
  expiresAt?: string;

  /** Relay URLs for this NIP-46 session. */
  relays: string[];

  /**
   * Hex-encoded 32-byte NIP-46 pairing secret. Present ONLY between
   * `nostrconnect://` URI generation and echo-verified binding; cleared from
   * the entry immediately after binding succeeds (never persisted afterwards).
   *
   * WP-2 additive extension (optional — backward-compatible with the existing
   * store/get/delete implementation). See docs/bunker-nip46-spec.md §3.6.
   */
  pairingSecret?: string;

  /**
   * Permission strings granted to this pairing, e.g. 'sign_event:1',
   * 'sign_event:7'. Bare 'sign_event' (without the per-kind ':N' suffix) is
   * never accepted.
   *
   * WP-2 additive extension (optional). Stored inside the pairing entry —
   * capabilities are per-pairing, so deleting the pairing deletes them.
   */
  declaredMethods?: string[];

  /**
   * Per-kind signing allowlist parsed from this pairing's sign_event:N
   * declarations. No wildcards; bare 'sign_event' never widens this list.
   *
   * WP-2 additive extension (optional).
   */
  signEventKinds?: number[];
}

// ---------------------------------------------------------------------------
// Authority Credential (Bot-Mother delegated authority)
// ---------------------------------------------------------------------------

/**
 * The twenty-seven-member authority credential of
 * `09-design-final-engineering-lead.md` §8.5, as patched by
 * `13-design-patch-engineering-lead.md`.
 *
 * Stored in `vault/identities/{subject_pubkey}.authority` (see
 * {@link VaultOps.storeAuthorityCredential}), which is inside the `identities`
 * directory both hardcoded vault directory lists already carry — so the record
 * is created by `initialize` and included in an encrypted backup with no list
 * change.
 *
 * The set is CLOSED. Three members are deliberately absent and must never be
 * added: `custody_mode` (a signing route, not authority), `parent_binding_id`
 * (lineage is the spawn log's job) and any declared `assurance` field —
 * assurance is derived by the verifier from what it can prove and is never
 * declared by the document (§3.4). `row_version` is not a member either: it
 * belongs to the spawn row payload (§8.4), and the credential's own version
 * member is `cred_version`.
 *
 * The type is declarative only; every member is validated by
 * `src/lib/authority/credential.ts` against the canonicaliser's closed rule
 * table before it is hashed or stored.
 */
export interface AuthorityCredential {
  /** `spawn_events.row_hash` of the birth, or null when no birth event exists. */
  birth_row_hash: string | null;

  /** Depth in the spawn tree. */
  binding_birth_depth: number;

  /** `nostr_identity_bindings.expires_at`, or null for a permanent identity. */
  binding_expires_at: string | null;

  /** `nostr_identity_bindings.id` — the row this credential is about. */
  binding_ref: string;

  /** The binding status the issuer saw (`010:156`). Windowed, not live. */
  binding_status: 'active' | 'suspended' | 'revoked';

  /** Digest dispatch; must equal the `authority-credential` tag version. `1` in v1. */
  cred_version: number;

  /** `delegated_authority.allowed_kinds`; null on a binding-half credential. */
  deleg_allowed_kinds: readonly number[] | null;

  /** `delegated_authority.expires_at`, or null when the delegation is permanent. */
  deleg_expires_at: string | null;

  /** `delegated_authority.id`; null on a binding-half credential. */
  deleg_ref: string | null;

  /** `delegated_authority.status` (`010:220`). No `suspended` in this vocabulary. */
  deleg_status: 'active' | 'revoked' | 'expired' | null;

  /** The tenant key; the credential is group-scoped. */
  group_id: string;

  /** Start of the validity window, issuer-signed (`13` C-G2c-1). */
  issued_at: string;

  /** The key that signed the commitment (D-1), or null when unsigned. */
  issuer_pubkey: string | null;

  /** 64-byte BIP-340 Schnorr signature over `commitment_digest`, or null. */
  issuer_signature: string | null;

  /** The NIP-26 conditions half, verbatim. Null on every write path today. */
  nip26_conditions: string | null;

  /** Must equal `issuer_pubkey` at the `delegated` rung. */
  nip26_delegator_pubkey: string | null;

  /** The NIP-26 signature; portable to any NIP-26 verifier. */
  nip26_signature: string | null;

  /** The heartbeat: `min(issued_at + W, binding_expires_at, deleg_expires_at)`. */
  not_after: string;

  /** `adult` | `offspring` — the schema's own bot-role vocabulary. */
  role: 'adult' | 'offspring';

  /** Reserved: kind:1040 event id. Must be null in `cred_version: 1` (K2). */
  seam_anchor: string | null;

  /** Reserved: card reference for cross-role revocation. */
  seam_card_ref: string | null;

  /** Reserved: challenge commitment (immutable carrier only — `13` K9). */
  seam_ceremony: string | null;

  /** Reserved: Circles of Trust edge reference. */
  seam_circle: string | null;

  /** Reserved: FROST verifying share. Must be null in `cred_version: 1` (§7.11). */
  seam_share_commitment: string | null;

  /** `spawn_events.spec_hash` — what the child was authorised to be. */
  spec_hash: string;

  /** The key this credential authorises; also the NIP-26 delegatee. */
  subject_pubkey: string;

  /** Reserved: `satnamd` mandate id — the value plane by reference only. */
  value_mandate_ref: string | null;
}

/**
 * The stored wrapper around an {@link AuthorityCredential}.
 *
 * `cred_digest` is
 * `lowercase_hex(SHA-256(domain_tag("authority-credential", cred_version) || utf8(canonical_json(credential))))`
 * over the credential object only. It does **not** cover `fetched_at` (written
 * by the device) or itself, so it is an integrity check and not an
 * authenticator at any rung (§8.5).
 */
export interface AuthorityCredentialRecord {
  /** The credential exactly as minted and parsed. */
  credential: AuthorityCredential;

  /** 64 lowercase hex over the canonical credential bytes. */
  cred_digest: string;

  /** When the device fetched the record: ISO-8601 UTC with milliseconds. */
  fetched_at: string;
}

// ---------------------------------------------------------------------------
// Encrypted LLM Keys
// ---------------------------------------------------------------------------

/**
 * Encrypted LLM provider API keys stored per agent.
 * Stored in vault/agents/{agent_npub}.llm_keys
 *
 * The keys themselves are plaintext when retrieved after vault decryption;
 * at-rest they are encrypted under the vault master key.
 */
export interface EncryptedLlmKeys {
  /** OpenAI API key, if configured. */
  openaiKey?: string;

  /** Anthropic API key, if configured. */
  anthropicKey?: string;

  /** OpenRouter API key, if configured. */
  openrouterKey?: string;

  /** Groq API key, if configured. */
  groqKey?: string;

  /** Generic key-value map for additional providers. */
  additionalKeys: Record<string, string>;
}

// ---------------------------------------------------------------------------
// Cashu Proof
// ---------------------------------------------------------------------------

/**
 * A Cashu eCash proof (bearer token). Proofs are the bearer instruments — if
 * leaked, the sats they represent are irretrievably lost. Vault encryption
 * is the only protection.
 *
 * Stored in vault/cashu/{mint_url_hash}.proofs as a JSON array.
 *
 * @see https://github.com/cashubtc/nuts/blob/main/00.md
 */
export interface CashuProof {
  /** The keyset ID from the mint that issued this proof. */
  id: string;

  /** Amount in satoshis this proof represents. */
  amount: number;

  /** Secret scalar (hex-encoded) — the bearer credential. */
  secret: string;

  /** Unblinded signature from the mint (hex-encoded). */
  C: string;
}

// ---------------------------------------------------------------------------
// Vault Method & Second Factor
// ---------------------------------------------------------------------------

/** Vault unlocking method — extends for PRF and NFC. Default is passphrase-only. */
export type VaultMethod = 'passphrase' | 'webauthn' | 'nfc';

/** User-selectable second factor (persists in vault settings slot, default 'none'). */
export type VaultSecondFactor = 'none' | 'yubikey' | 'nfc' | 'biometrics';

/**
 * Persisted vault settings (encrypted under master key at vault/settings.json).
 * Default secondFactor is 'none' (passphrase-only). Three peers are opt-in.
 */
export interface VaultSettings {
  /** Second factor preference — default 'none'. */
  secondFactor: VaultSecondFactor;
  /** ISO 8601 timestamp of last settings update. */
  updatedAt: string;
}

/** Default vault settings. */
export const DEFAULT_VAULT_SETTINGS: VaultSettings = {
  secondFactor: 'none',
  updatedAt: new Date().toISOString(),
};

// ---------------------------------------------------------------------------
// Wrapping Key Metadata
// ---------------------------------------------------------------------------

/**
 * Metadata stored alongside the encrypted master key to describe how the
 * wrapping key is derived. Stored in OPFS as plaintext (not secret).
 *
 * SECURITY: The wrapping key itself is NEVER persisted here. For 'webauthn'
 * and 'nfc' methods, only the public credential ID (not the PRF output) is
 * stored. The PRF output / PinGate bytes exist only in memory during unlock.
 */
export interface WrappingKeyMeta {
  /** Derivation method used for the wrapping key. */
  method: VaultMethod;

  /**
   * For 'webauthn' method: base64-encoded credential ID (public identifier,
   * not the secret PRF output). Empty string for passphrase and nfc methods.
   */
  credentialId: string;

  /**
   * For 'passphrase' method: argon2id parameters used during derivation.
   * Stored for forward compatibility.
   */
  argon2Params?: {
    m: number;
    t: number;
    p: number;
    keyLen: number;
  };

  /** ISO 8601 timestamp when this wrapping key was established. */
  createdAt: string;
}

// ---------------------------------------------------------------------------
// Vault Operations Interface
// ---------------------------------------------------------------------------

/**
 * The complete OPFS Vault operations interface.
 *
 * All method signatures exactly match SPECIFICATION.md §2.3. Implementors must
 * enforce all security invariants from §2.4:
 *
 * 1. No key material in any storage other than OPFS.
 * 2. No key material transmitted to any server.
 * 3. Vault auto-locks after configurable idle timeout (default 15 min).
 * 4. Vault backup is encrypted under the master key.
 * 5. No vault contents appear in error logs.
 *
 * @see SPECIFICATION.md §2.3
 */
export interface VaultOps {
  // -------------------------------------------------------------------------
  // Lifecycle
  // -------------------------------------------------------------------------

  /**
   * Initialize a new vault. Generates a random 256-bit master key, derives a
   * wrapping key from the provided credential, and encrypts the master key
   * under the wrapping key using AES-256-GCM. Creates all vault directory
   * structure in OPFS.
   *
   * @param method - 'passphrase' for argon2id-derived key; 'webauthn' for PRF (32-byte Uint8Array); 'nfc' for PinGate derived bytes (32-byte Uint8Array from argon2id(pin, uid, m:65536,t:3,p:4))
   * @param credential - Passphrase string, or WebAuthn PRF output (Uint8Array), or NFC PinGate bytes (Uint8Array)
   * @throws {VaultError.StorageFull} if OPFS storage is unavailable
   */
  initialize(method: VaultMethod, credential: Uint8Array | string): Promise<void>;

  /**
   * Unlock an existing vault. Derives the wrapping key from the credential,
   * decrypts the master key from OPFS, and holds it in JavaScript heap memory
   * for the duration of the idle timeout.
   *
   * @param method - Must match the method used during initialize()
   * @param credential - Passphrase string, or WebAuthn PRF output (Uint8Array), or NFC PinGate bytes (Uint8Array)
   * @throws {VaultError.DecryptionFailed} if wrapping key is incorrect
   */
  unlock(method: VaultMethod, credential: Uint8Array | string): Promise<void>;

  /**
   * Lock the vault. Zeroes the master key from the JavaScript heap. All
   * subsequent operations will throw VaultError.VaultLocked until unlock() is
   * called again.
   */
  lock(): void;

  /**
   * Returns true if the vault has a master key in memory (i.e., is unlocked
   * and within the idle timeout window).
   */
  isUnlocked(): boolean;

  // -------------------------------------------------------------------------
  // Identity
  // -------------------------------------------------------------------------

  /**
   * Store an nsec (secret key) for an identity, encrypted under the master key
   * using XChaCha20-Poly1305. Stored at vault/identities/{npub}.nsec.
   *
   * @param npub - Bech32-encoded public key identifying this identity
   * @param nsec - Raw 32-byte secret key
   * @throws {VaultError.VaultLocked} if vault is locked
   */
  storeNsec(npub: string, nsec: Uint8Array): Promise<void>;

  /**
   * Retrieve and decrypt an nsec for an identity.
   *
   * @param npub - Bech32-encoded public key
   * @throws {VaultError.VaultLocked} if vault is locked
   * @throws {VaultError.IdentityNotFound} if no nsec is stored for this npub
   * @throws {VaultError.DecryptionFailed} if decryption fails
   */
  getNsec(npub: string): Promise<Uint8Array>;

  /**
   * Delete an nsec from the vault. Does not throw if the identity does not exist.
   *
   * @param npub - Bech32-encoded public key
   * @throws {VaultError.VaultLocked} if vault is locked
   */
  deleteNsec(npub: string): Promise<void>;

  /**
   * List all npubs that have an nsec stored in the vault.
   *
   * @throws {VaultError.VaultLocked} if vault is locked
   */
  listIdentities(): Promise<string[]>;

  // -------------------------------------------------------------------------
  // FROST
  // -------------------------------------------------------------------------

  /**
   * Store a FROSTR v2 bfprofile (group profile, containing public key and
   * threshold metadata, but no secret material).
   *
   * @param groupNpub - Bech32-encoded group public key
   * @param profile - Raw bfprofile bytes
   * @throws {VaultError.VaultLocked} if vault is locked
   */
  storeBfprofile(groupNpub: string, profile: Uint8Array): Promise<void>;

  /**
   * Retrieve a FROSTR v2 bfprofile.
   *
   * @param groupNpub - Bech32-encoded group public key
   * @throws {VaultError.VaultLocked} if vault is locked
   * @throws {VaultError.IdentityNotFound} if not found
   */
  getBfprofile(groupNpub: string): Promise<Uint8Array>;

  /**
   * Store an individual FROST share (bfshare) for a group.
   *
   * @param groupNpub - Bech32-encoded group public key
   * @param share - Raw bfshare bytes
   * @throws {VaultError.VaultLocked} if vault is locked
   */
  storeBfshare(groupNpub: string, share: Uint8Array): Promise<void>;

  /**
   * Retrieve an individual FROST share (bfshare) for a group.
   *
   * @param groupNpub - Bech32-encoded group public key
   * @throws {VaultError.VaultLocked} if vault is locked
   * @throws {VaultError.IdentityNotFound} if not found
   */
  getBfshare(groupNpub: string): Promise<Uint8Array>;

  // -------------------------------------------------------------------------
  // NWC (Nostr Wallet Connect)
  // -------------------------------------------------------------------------

  /**
   * Store a Nostr Wallet Connect URI encrypted under the master key.
   *
   * @param connectionId - Unique identifier for this NWC connection
   * @param uri - The nostr+walletconnect:// URI
   * @throws {VaultError.VaultLocked} if vault is locked
   */
  storeNwcUri(connectionId: string, uri: string): Promise<void>;

  /**
   * Retrieve and decrypt a NWC URI.
   *
   * @param connectionId - Unique identifier for this NWC connection
   * @throws {VaultError.VaultLocked} if vault is locked
   * @throws {VaultError.IdentityNotFound} if not found
   */
  getNwcUri(connectionId: string): Promise<string>;

  /**
   * Delete a NWC URI from the vault.
   *
   * @param connectionId - Unique identifier for this NWC connection
   * @throws {VaultError.VaultLocked} if vault is locked
   */
  deleteNwcUri(connectionId: string): Promise<void>;

  // -------------------------------------------------------------------------
  // NFC
  // -------------------------------------------------------------------------

  /**
   * Store an NTAG424 AES-128 key (k1 or k2 slot) for a card.
   *
   * @param cardUid - Unique identifier (UID) of the NFC card
   * @param keySlot - 'k1' for SUN key, 'k2' for secondary key
   * @param key - Raw 16-byte AES-128 key
   * @throws {VaultError.VaultLocked} if vault is locked
   */
  storeNfcKey(cardUid: string, keySlot: 'k1' | 'k2', key: Uint8Array): Promise<void>;

  /**
   * Retrieve an NTAG424 AES-128 key.
   *
   * @param cardUid - Unique identifier (UID) of the NFC card
   * @param keySlot - 'k1' or 'k2'
   * @throws {VaultError.VaultLocked} if vault is locked
   * @throws {VaultError.IdentityNotFound} if not found
   */
  getNfcKey(cardUid: string, keySlot: 'k1' | 'k2'): Promise<Uint8Array>;

  // -------------------------------------------------------------------------
  // NIP-46 Pairing
  // -------------------------------------------------------------------------

  /**
   * Store a NIP-46 pairing session state encrypted under the master key.
   *
   * @param sessionId - Unique identifier for this pairing session
   * @param pairing - The pairing state to store
   * @throws {VaultError.VaultLocked} if vault is locked
   */
  storeNip46Pairing(sessionId: string, pairing: Nip46PairingState): Promise<void>;

  /**
   * Retrieve a NIP-46 pairing session state.
   *
   * @param sessionId - Unique identifier for this pairing session
   * @throws {VaultError.VaultLocked} if vault is locked
   * @throws {VaultError.IdentityNotFound} if not found
   */
  getNip46Pairing(sessionId: string): Promise<Nip46PairingState>;

  /**
   * Delete a NIP-46 pairing session from the vault.
   *
   * @param sessionId - Unique identifier for this pairing session
   * @throws {VaultError.VaultLocked} if vault is locked
   */
  deleteNip46Pairing(sessionId: string): Promise<void>;

  // -------------------------------------------------------------------------
  // Agent
  // -------------------------------------------------------------------------

  /**
   * Store an agent nsec (secret key) encrypted under the master key.
   * Stored at vault/agents/{agent_npub}.nsec.
   *
   * @param agentNpub - Bech32-encoded agent public key
   * @param nsec - Raw 32-byte secret key
   * @throws {VaultError.VaultLocked} if vault is locked
   */
  storeAgentNsec(agentNpub: string, nsec: Uint8Array): Promise<void>;

  /**
   * Retrieve and decrypt an agent nsec.
   *
   * @param agentNpub - Bech32-encoded agent public key
   * @throws {VaultError.VaultLocked} if vault is locked
   * @throws {VaultError.IdentityNotFound} if not found
   */
  getAgentNsec(agentNpub: string): Promise<Uint8Array>;

  /**
   * Store encrypted LLM provider API keys for an agent.
   *
   * @param agentNpub - Bech32-encoded agent public key
   * @param keys - LLM provider API keys
   * @throws {VaultError.VaultLocked} if vault is locked
   */
  storeAgentLlmKeys(agentNpub: string, keys: EncryptedLlmKeys): Promise<void>;

  /**
   * Retrieve and decrypt LLM provider API keys for an agent.
   *
   * @param agentNpub - Bech32-encoded agent public key
   * @throws {VaultError.VaultLocked} if vault is locked
   * @throws {VaultError.IdentityNotFound} if not found
   */
  getAgentLlmKeys(agentNpub: string): Promise<EncryptedLlmKeys>;

  // -------------------------------------------------------------------------
  // Cashu
  // -------------------------------------------------------------------------

  /**
   * Store Cashu eCash proofs encrypted under the master key.
   * Stored at vault/cashu/{mint_url_hash}.proofs.
   *
   * @param mintUrlHash - Hex-encoded SHA-256 of the mint URL
   * @param proofs - Array of Cashu proofs
   * @throws {VaultError.VaultLocked} if vault is locked
   */
  storeCashuProofs(mintUrlHash: string, proofs: CashuProof[]): Promise<void>;

  /**
   * Retrieve and decrypt Cashu proofs for a mint.
   *
   * @param mintUrlHash - Hex-encoded SHA-256 of the mint URL
   * @throws {VaultError.VaultLocked} if vault is locked
   * @throws {VaultError.IdentityNotFound} if no proofs found for this mint
   */
  getCashuProofs(mintUrlHash: string): Promise<CashuProof[]>;

  // -------------------------------------------------------------------------
  // Sig4Sats
  // -------------------------------------------------------------------------

  /**
   * Store all Sig4Sats bonds, encrypted under the master key.
   * Stored at vault/sig4sats/bonds.json.
   *
   * @param bondsJson - JSON-serialized bond map (array of {id, bond} entries)
   * @throws {VaultError.VaultLocked} if vault is locked
   */
  storeSig4SatsBonds(bondsJson: string): Promise<void>;

  /**
   * Retrieve and decrypt the Sig4Sats bond store.
   *
   * @returns JSON-serialized bond map, or null if no bonds are stored yet
   * @throws {VaultError.VaultLocked} if vault is locked
   */
  getSig4SatsBonds(): Promise<string | null>;

  // -------------------------------------------------------------------------
  // OpenTimestamps receipts (CR-F)
  // -------------------------------------------------------------------------

  /**
   * Store an OpenTimestamps receipt for an anchored event, encrypted under
   * the master key. Stored at vault/ots/{eventId}.
   *
   * @param eventId - Hex-encoded Nostr event id that was anchored
   * @param receipt - Receipt object (JSON-serializable)
   * @throws {VaultError.VaultLocked} if vault is locked
   */
  storeOtsReceipt(eventId: string, receipt: unknown): Promise<void>;

  /**
   * Retrieve an OpenTimestamps receipt for an event.
   *
   * @param eventId - Hex-encoded Nostr event id
   * @returns The receipt, or null if none stored for this event
   * @throws {VaultError.VaultLocked} if vault is locked
   */
  getOtsReceipt(eventId: string): Promise<unknown>;

  // -------------------------------------------------------------------------
  // Authority credential and NFC counter (bot-mother authority)
  // -------------------------------------------------------------------------

  /**
   * Store an authority credential record for a subject, encrypted under the
   * master key. Stored at `vault/identities/{subjectPubkey}.authority`.
   *
   * The subject is a 64-character lowercase hex pubkey and is validated before
   * the path is built: `Vault.path` does not sanitise, so an unvalidated value
   * in a filename is a traversal.
   *
   * @param subjectPubkey - 64-character lowercase hex pubkey the credential authorises
   * @param record - The credential, its `cred_digest` and the device fetch time
   * @throws {VaultError.VaultLocked} if vault is locked
   * @throws {Error} when `subjectPubkey` is not 64 lowercase hex
   */
  storeAuthorityCredential(
    subjectPubkey: string,
    record: AuthorityCredentialRecord,
  ): Promise<void>;

  /**
   * Retrieve and decrypt an authority credential record.
   *
   * @param subjectPubkey - 64-character lowercase hex pubkey
   * @returns The record, or null when no credential is stored for this subject
   * @throws {VaultError.VaultLocked} if vault is locked
   * @throws {Error} when `subjectPubkey` is not 64 lowercase hex
   */
  getAuthorityCredential(subjectPubkey: string): Promise<AuthorityCredentialRecord | null>;

  /**
   * Delete an authority credential record. Does not throw when none exists.
   *
   * This method has no production caller in this change-group: deleting an nsec
   * does not delete its authority record (§6.4, SEC-G2-BM-33 carried). The
   * operator action is to call this explicitly.
   *
   * @param subjectPubkey - 64-character lowercase hex pubkey
   * @throws {VaultError.VaultLocked} if vault is locked
   * @throws {Error} when `subjectPubkey` is not 64 lowercase hex
   */
  deleteAuthorityCredential(subjectPubkey: string): Promise<void>;

  /**
   * Persist the highest accepted NTAG424 SUN counter for a card, so a replayed
   * SUN message can be refused. Stored at `vault/nfc/{cardUid}.counter`.
   *
   * A counter is not a 32-byte key, so it does not occupy the `k1`/`k2` slots
   * and the key-slot union is not widened (`09` §7.9).
   *
   * @param cardUid - 8-16 lowercase hex characters (the SDM uid form)
   * @param counter - The counter value, a non-negative safe integer
   * @throws {VaultError.VaultLocked} if vault is locked
   * @throws {Error} when `cardUid` is not 8-16 lowercase hex, or `counter` is
   *         not a non-negative safe integer
   */
  storeNfcCounter(cardUid: string, counter: number): Promise<void>;

  /**
   * Read the highest accepted SUN counter for a card.
   *
   * @param cardUid - 8-16 lowercase hex characters
   * @returns The stored counter, or null when none has been stored yet
   * @throws {VaultError.VaultLocked} if vault is locked
   * @throws {Error} when `cardUid` is not 8-16 lowercase hex, or a stored entry
   *         is not a non-negative safe integer (a corrupt floor must refuse,
   *         never reset)
   */
  getNfcCounter(cardUid: string): Promise<number | null>;

  // -------------------------------------------------------------------------
  // Backup
  // -------------------------------------------------------------------------

  /**
   * Export an encrypted backup of the entire vault contents. The backup is
   * encrypted under the master key. Restoring requires the wrapping key
   * (WebAuthn credential or passphrase).
   *
   * @returns Serialized encrypted backup blob (format: JSON → utf8 → xchacha20poly1305)
   * @throws {VaultError.VaultLocked} if vault is locked
   */
  exportEncryptedBackup(): Promise<Uint8Array>;

  /**
   * Import and restore a vault from an encrypted backup.
   *
   * Backup format (v2): [4-byte LE encMKLen][AES-GCM(wrappingKey, masterKey)][xchacha20poly1305(masterKey, JSON(entries))]
   *
   * When the vault is already unlocked, wrappingKey may be omitted (the
   * in-memory master key is used). When the vault is locked (fresh device),
   * wrappingKey must be provided to decrypt the master key from the prefix.
   *
   * @param data - Encrypted backup blob produced by exportEncryptedBackup()
   * @param wrappingKey - 32-byte wrapping key derived from the original passphrase/WebAuthn. Optional if vault is already unlocked.
   * @throws {VaultError.DecryptionFailed} if the wrapping key is incorrect
   */
  importEncryptedBackup(data: Uint8Array, wrappingKey?: Uint8Array): Promise<void>;

  // -------------------------------------------------------------------------
  // Settings (second factor preference) — encrypted under master key at vault/settings.json
  // -------------------------------------------------------------------------

  /**
   * Retrieve vault settings (second factor preference). Returns default if none persisted.
   * @throws {VaultError.VaultLocked} if vault is locked
   */
  getVaultSettings(): Promise<VaultSettings>;

  /**
   * Persist vault second-factor preference (encrypted under master key).
   * @param settings - Settings to store
   * @throws {VaultError.VaultLocked} if vault is locked
   */
  setVaultSettings(settings: VaultSettings): Promise<void>;

  /**
   * Get the current second factor setting, or 'none' if not yet stored.
   * Convenience wrapper over getVaultSettings().
   */
  getSecondFactor(): Promise<VaultSecondFactor>;

  // -------------------------------------------------------------------------
  // FROST manifest
  // -------------------------------------------------------------------------

  /**
   * Store the FROST group manifest (list of group pubkeys) encrypted under
   * the master key at vault/frost/manifest.json.
   *
   * @param groupPubkeys - Array of hex-encoded group public keys
   * @throws {VaultError.VaultLocked} if vault is locked
   */
  storeFrostManifest(groupPubkeys: string[]): Promise<void>;

  /**
   * Retrieve the FROST group manifest.
   *
   * @returns Array of hex-encoded group public keys, or empty array if none stored
   * @throws {VaultError.VaultLocked} if vault is locked
   */
  getFrostManifest(): Promise<string[]>;

  // -------------------------------------------------------------------------
  // Generic encryption helpers (for encrypting data stored outside the vault,
  // e.g. localStorage persistence layers)
  // -------------------------------------------------------------------------

  /**
   * Encrypt arbitrary bytes under the master key using XChaCha20-Poly1305.
   * Intended for encrypting data that must be persisted outside the vault
   * (e.g. localStorage caches). The plaintext never touches persistent storage.
   *
   * @param plaintext - Bytes to encrypt
   * @returns nonce || ciphertext
   * @throws {VaultError.VaultLocked} if vault is locked
   */
  encryptBytes(plaintext: Uint8Array): Promise<Uint8Array>;

  /**
   * Decrypt bytes previously encrypted with encryptBytes().
   *
   * @param data - nonce || ciphertext blob
   * @returns Decrypted plaintext bytes
   * @throws {VaultError.VaultLocked} if vault is locked
   * @throws {VaultError.DecryptionFailed} if authentication tag is invalid
   */
  decryptBytes(data: Uint8Array): Promise<Uint8Array>;
}

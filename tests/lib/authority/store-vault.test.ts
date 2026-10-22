/**
 * @file store-vault.test.ts
 * @description Store round trip for the authority credential, over a REAL
 * `Vault`, plus the path-safety guards that stand between a subject or card
 * identifier and a storage path.
 *
 * The vault is exercised with an in-memory IndexedDB backend (the same harness
 * `tests/lib/vault.test.ts` uses): the crypto is real `@noble/*`, only the
 * persistence layer is a Map. That is what makes this a seam test rather than a
 * mock test — the record really is encrypted, really is written under
 * `vault/identities/{subject}.authority`, and really is carried by the backup.
 *
 * Groups:
 *   1. round trip, absence and delete
 *   2. backup carries the credential record
 *   3. path safety: subject and card UID
 *   4. the NFC counter floor
 *   5. a corrupt or self-inconsistent record fails closed
 */

import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { utf8ToBytes } from '@noble/hashes/utils';

import {
  authorityCredentialStore,
  clearAuthorityCredential,
  loadAuthorityCredential,
  saveAuthorityCredential,
} from '../../../src/lib/authority/store.js';
import type { AuthorityCredentialStore } from '../../../src/lib/authority/store.js';
import { buildCredential, buildCredentialRecord } from '../../../src/lib/authority/credential.js';
import { Vault, VaultError } from '../../../src/lib/vault/index.js';
import type { AuthorityCredentialRecord } from '../../../src/lib/vault/types.js';

import { FIXTURE_FETCHED_AT, FIXTURE_SUBJECT, baseCredential } from './credential-fixtures.js';

// ---------------------------------------------------------------------------
// In-memory IndexedDB harness (identical shape to tests/lib/vault.test.ts)
// ---------------------------------------------------------------------------

const memStore = new Map<string, Uint8Array>();

function makeIdbRequest<T>(resultOrError: T | Error): IDBRequest<T> {
  let onsuccess: ((event: Event) => void) | null = null;
  let onerror: ((event: Event) => void) | null = null;
  let _result: T | undefined;
  let _error: DOMException | null = null;
  const isError = resultOrError instanceof Error;
  if (!isError) {
    _result = resultOrError as T;
  } else {
    _error = new DOMException(resultOrError.message);
  }
  const req = {
    get result() {
      return _result as T;
    },
    get error() {
      return _error;
    },
    set onsuccess(fn: ((event: Event) => void) | null) {
      onsuccess = fn;
      if (fn && !isError) {
        Promise.resolve().then(() => fn({ target: req } as unknown as Event));
      }
    },
    get onsuccess() {
      return onsuccess;
    },
    set onerror(fn: ((event: Event) => void) | null) {
      onerror = fn;
      if (fn && isError) {
        Promise.resolve().then(() => fn({ target: req } as unknown as Event));
      }
    },
    get onerror() {
      return onerror;
    },
  } as unknown as IDBRequest<T>;
  return req;
}

function makeObjectStore(): IDBObjectStore {
  return {
    get: (key: IDBValidKey) => {
      const value = memStore.get(String(key));
      return makeIdbRequest<ArrayBuffer | undefined>(value ? value.buffer : undefined);
    },
    put: (value: unknown, key: IDBValidKey) => {
      const k = String(key);
      if (value instanceof ArrayBuffer) {
        memStore.set(k, new Uint8Array(value));
      } else if (ArrayBuffer.isView(value)) {
        memStore.set(k, new Uint8Array((value as Uint8Array).buffer));
      }
      return makeIdbRequest<IDBValidKey>(key);
    },
    delete: (key: IDBValidKey) => {
      memStore.delete(String(key));
      return makeIdbRequest<undefined>(undefined);
    },
    getAllKeys: () => makeIdbRequest<IDBValidKey[]>(Array.from(memStore.keys()) as IDBValidKey[]),
  } as unknown as IDBObjectStore;
}

function setupMockIndexedDb(): void {
  const fakeDb = {
    transaction: () => ({ objectStore: () => makeObjectStore() }),
    createObjectStore: () => makeObjectStore(),
  };
  const openReq = makeIdbRequest<IDBDatabase>(fakeDb as unknown as IDBDatabase);

  (global as unknown as { indexedDB: { open: (...args: unknown[]) => IDBRequest<IDBDatabase> } }).indexedDB = {
    open: () => {
      const req = {
        result: fakeDb,
        error: null,
        onupgradeneeded: null as ((e: Event) => void) | null,
        onsuccess: null as ((e: Event) => void) | null,
        onerror: null as ((e: Event) => void) | null,
      };
      const actualReq = new Proxy(req, {
        set(target, prop, value) {
          (target as Record<string, unknown>)[String(prop)] = value;
          if (prop === 'onsuccess' && value) {
            Promise.resolve().then(() =>
              (value as (e: Event) => void)({ target: actualReq } as unknown as Event),
            );
          }
          return true;
        },
      });
      return actualReq as unknown as IDBRequest<IDBDatabase>;
    },
  };

  Object.defineProperty(global, 'navigator', {
    value: {
      storage: {
        getDirectory: () => Promise.reject(new Error('OPFS not available in test env')),
      },
    },
    writable: true,
    configurable: true,
  });
  void openReq;
}

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const PASSPHRASE = 'correct-horse-battery-staple-test-12';
const AUTHORITY_PATH = `satnam/vault/identities/${FIXTURE_SUBJECT}.authority`;
const COUNTER_UID = 'aabbccddee1122';

async function unlockedVault(): Promise<Vault> {
  const vault = new Vault({ idleTimeoutMs: 300_000 });
  await vault.initialize('passphrase', PASSPHRASE);
  return vault;
}

function record(): AuthorityCredentialRecord {
  const built = buildCredential(baseCredential());
  return buildCredentialRecord(built.credential, FIXTURE_FETCHED_AT);
}

/** A store double that records calls and stores nothing. */
function spyStore(): { store: AuthorityCredentialStore; calls: string[] } {
  const calls: string[] = [];
  const store: AuthorityCredentialStore = {
    async getAuthorityCredential(subjectPubkey) {
      calls.push(`get:${subjectPubkey}`);
      return null;
    },
    async storeAuthorityCredential(subjectPubkey) {
      calls.push(`store:${subjectPubkey}`);
    },
    async deleteAuthorityCredential(subjectPubkey) {
      calls.push(`delete:${subjectPubkey}`);
    },
  };
  return { store, calls };
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('authority credential store over a real Vault', () => {
  beforeEach(() => {
    memStore.clear();
    setupMockIndexedDb();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  // -------------------------------------------------------------------------
  // 1. Round trip, absence, delete
  // -------------------------------------------------------------------------

  it('round-trips a record through the vault seam', async () => {
    const vault = await unlockedVault();
    const store = authorityCredentialStore(vault);
    const written = record();

    const saved = await saveAuthorityCredential(store, FIXTURE_SUBJECT, written);
    expect(saved.cred_digest).toBe(written.cred_digest);
    expect(saved.fetched_at).toBe(FIXTURE_FETCHED_AT);

    const loaded = await loadAuthorityCredential(store, FIXTURE_SUBJECT);
    expect(loaded).not.toBeNull();
    expect(loaded?.cred_digest).toBe(written.cred_digest);
    expect(loaded?.fetched_at).toBe(FIXTURE_FETCHED_AT);
    expect(loaded?.credential.subject_pubkey).toBe(FIXTURE_SUBJECT);
    expect(loaded?.credential.deleg_allowed_kinds).toEqual([1, 4, 42]);

    // The record really is at the published path, and really is ciphertext.
    expect(memStore.has(AUTHORITY_PATH)).toBe(true);
    const stored = memStore.get(AUTHORITY_PATH) as Uint8Array;
    const asText = Buffer.from(stored).toString('utf8');
    expect(asText).not.toContain('cred_digest');
    expect(asText).not.toContain(FIXTURE_SUBJECT);
  });

  it('returns null when no record is stored', async () => {
    const vault = await unlockedVault();
    const store = authorityCredentialStore(vault);
    expect(await loadAuthorityCredential(store, FIXTURE_SUBJECT)).toBeNull();
  });

  it('deletes the record, and deleting again is a no-op', async () => {
    const vault = await unlockedVault();
    const store = authorityCredentialStore(vault);
    await saveAuthorityCredential(store, FIXTURE_SUBJECT, record());
    expect(memStore.has(AUTHORITY_PATH)).toBe(true);

    await clearAuthorityCredential(store, FIXTURE_SUBJECT);
    expect(memStore.has(AUTHORITY_PATH)).toBe(false);
    expect(await loadAuthorityCredential(store, FIXTURE_SUBJECT)).toBeNull();

    await expect(clearAuthorityCredential(store, FIXTURE_SUBJECT)).resolves.toBeUndefined();
  });

  it('keeps records for different subjects apart', async () => {
    const vault = await unlockedVault();
    const store = authorityCredentialStore(vault);
    const other = 'c'.repeat(64);
    await saveAuthorityCredential(store, FIXTURE_SUBJECT, record());

    expect(await loadAuthorityCredential(store, other)).toBeNull();
    await clearAuthorityCredential(store, other);
    expect(await loadAuthorityCredential(store, FIXTURE_SUBJECT)).not.toBeNull();
  });

  // -------------------------------------------------------------------------
  // 2. The backup carries the record
  // -------------------------------------------------------------------------

  it('carries the record through export -> delete -> import', async () => {
    const vault = await unlockedVault();
    const store = authorityCredentialStore(vault);
    const written = await saveAuthorityCredential(store, FIXTURE_SUBJECT, record());

    const backup = await vault.exportEncryptedBackup();
    expect(backup.length).toBeGreaterThan(32);

    memStore.delete(AUTHORITY_PATH);
    expect(memStore.has(AUTHORITY_PATH)).toBe(false);

    await vault.importEncryptedBackup(backup);

    expect(memStore.has(AUTHORITY_PATH)).toBe(true);
    const restored = await loadAuthorityCredential(store, FIXTURE_SUBJECT);
    expect(restored?.cred_digest).toBe(written.cred_digest);
    expect(restored?.credential.subject_pubkey).toBe(FIXTURE_SUBJECT);
  });

  // -------------------------------------------------------------------------
  // 3. Path safety
  // -------------------------------------------------------------------------

  it('refuses a subject containing traversal or separator characters before any path is built', async () => {
    const vault = await unlockedVault();
    const store = authorityCredentialStore(vault);
    const before = memStore.size;

    const hostile = [
      '../../etc/passwd',
      '..\\..\\windows\\system32',
      'a/b',
      'a\\b',
      '..',
      '.',
      `${FIXTURE_SUBJECT}/../x`,
      `${FIXTURE_SUBJECT}.authority`,
      'b'.repeat(63),
      'B'.repeat(64),
      '',
    ];

    for (const subject of hostile) {
      await expect(loadAuthorityCredential(store, subject)).rejects.toThrow(
        /invalid subject pubkey/,
      );
      await expect(saveAuthorityCredential(store, subject, record())).rejects.toThrow(
        /invalid subject pubkey/,
      );
      await expect(clearAuthorityCredential(store, subject)).rejects.toThrow(
        /invalid subject pubkey/,
      );
    }

    // Nothing was written, and no path was derived from a hostile value.
    expect(memStore.size).toBe(before);
    for (const key of memStore.keys()) {
      expect(key).not.toContain('..');
      expect(key).not.toContain('passwd');
    }
  });

  it('refuses a hostile subject at the vault layer too', async () => {
    const vault = await unlockedVault();
    const before = memStore.size;
    await expect(
      vault.storeAuthorityCredential('../../evil', record()),
    ).rejects.toThrow(/invalid subject pubkey/);
    await expect(vault.getAuthorityCredential('../evil')).rejects.toThrow(/invalid subject pubkey/);
    await expect(vault.deleteAuthorityCredential('a/b')).rejects.toThrow(/invalid subject pubkey/);
    expect(memStore.size).toBe(before);
  });

  it('validates the subject before the store is touched at all', async () => {
    const { store, calls } = spyStore();
    await expect(loadAuthorityCredential(store, '../../x')).rejects.toThrow(/invalid subject pubkey/);
    await expect(saveAuthorityCredential(store, '../../x', record())).rejects.toThrow(
      /invalid subject pubkey/,
    );
    await expect(clearAuthorityCredential(store, '../../x')).rejects.toThrow(
      /invalid subject pubkey/,
    );
    expect(calls).toEqual([]);
  });

  it('refuses a card UID containing traversal characters before any path is built', async () => {
    const vault = await unlockedVault();
    const before = memStore.size;
    for (const uid of ['../../x', 'a/b', 'a\\b', '..', 'ABC12345', 'abc', 'a'.repeat(17), '']) {
      await expect(vault.storeNfcCounter(uid, 1)).rejects.toThrow(/invalid card uid/);
      await expect(vault.getNfcCounter(uid)).rejects.toThrow(/invalid card uid/);
    }
    expect(memStore.size).toBe(before);
  });

  // -------------------------------------------------------------------------
  // 4. The NFC counter floor
  // -------------------------------------------------------------------------

  it('round-trips the counter floor and advances it', async () => {
    const vault = await unlockedVault();
    expect(await vault.getNfcCounter(COUNTER_UID)).toBeNull();

    await vault.storeNfcCounter(COUNTER_UID, 5);
    expect(await vault.getNfcCounter(COUNTER_UID)).toBe(5);
    expect(memStore.has(`satnam/vault/nfc/${COUNTER_UID}.counter`)).toBe(true);

    await vault.storeNfcCounter(COUNTER_UID, 9);
    expect(await vault.getNfcCounter(COUNTER_UID)).toBe(9);
  });

  it('refuses a negative or non-integer counter', async () => {
    const vault = await unlockedVault();
    await expect(vault.storeNfcCounter(COUNTER_UID, -1)).rejects.toThrow(/invalid nfc counter/);
    await expect(vault.storeNfcCounter(COUNTER_UID, 1.5)).rejects.toThrow(/invalid nfc counter/);
  });

  it('refuses a corrupt stored counter rather than reading it as absent', async () => {
    const vault = await unlockedVault();
    // A floor that cannot be parsed must refuse: reading it as "absent" would
    // silently re-open the replay window the floor exists to close.
    memStore.set(
      `satnam/vault/nfc/${COUNTER_UID}.counter`,
      await vault.encryptBytes(utf8ToBytes('not-a-number')),
    );
    await expect(vault.getNfcCounter(COUNTER_UID)).rejects.toThrow(/invalid nfc counter entry/);
  });

  // -------------------------------------------------------------------------
  // 5. Corrupt or self-inconsistent records fail closed
  // -------------------------------------------------------------------------

  it('refuses to store a record whose cred_digest does not match its credential', async () => {
    const vault = await unlockedVault();
    const store = authorityCredentialStore(vault);
    const honest = record();
    const lying = { ...honest, cred_digest: 'f'.repeat(64) };

    await expect(saveAuthorityCredential(store, FIXTURE_SUBJECT, lying)).rejects.toThrow(
      /cred_digest: does not match the credential/,
    );
    expect(memStore.has(AUTHORITY_PATH)).toBe(false);
  });

  it('refuses a stored record that does not parse', async () => {
    const vault = await unlockedVault();
    const store = authorityCredentialStore(vault);
    memStore.set(
      AUTHORITY_PATH,
      await vault.encryptBytes(utf8ToBytes(JSON.stringify({ nope: true }))),
    );
    await expect(loadAuthorityCredential(store, FIXTURE_SUBJECT)).rejects.toThrow(
      /malformed/,
    );
  });

  it('refuses to read a record while the vault is locked', async () => {
    const vault = await unlockedVault();
    const store = authorityCredentialStore(vault);
    await saveAuthorityCredential(store, FIXTURE_SUBJECT, record());
    vault.lock();
    await expect(loadAuthorityCredential(store, FIXTURE_SUBJECT)).rejects.toMatchObject({
      message: VaultError.VaultLocked,
    });
    await expect(saveAuthorityCredential(store, FIXTURE_SUBJECT, record())).rejects.toMatchObject({
      message: VaultError.VaultLocked,
    });
  });
});

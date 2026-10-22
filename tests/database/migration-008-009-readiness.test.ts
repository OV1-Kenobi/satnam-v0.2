/**
 * @file migration-008-009-readiness.test.ts
 * @description Text-level DDL assertions for the two migrations that were
 * reviewed for readiness on 2026-10-22 — `008_nfc_issuer_and_counters.sql` and
 * `009_frost_mfa_bindings.sql` — plus the banner posture of the 008-011 set and
 * the still-held banner on 015.
 *
 * WHAT THIS FILE PROVES, AND WHAT IT DOES NOT
 *
 * It proves that each FILE carries the corrected shape the readiness review
 * specified, as text: the column types (C2: findings SEC-G2-BM-59, -60, -61,
 * -62, -63, -65), the corrected enforcement comment (C3 / -64), the four `009`
 * semantics (C4 / -72, -73, -74, -75), and the re-run safety plus REVOKE that
 * close C5 (-76, -77). Every fix the review named has a corresponding
 * assertion here.
 *
 * It does NOT prove that any of it EXISTS in a database, that the constraints
 * are enforced (23514 / 23503), or that a second run of either file completes.
 * Those are database facts. The review records that no database was available
 * to it either (its RV-5), so the apply step is where they are closed, in a
 * disposable copy with the output recorded.
 *
 * The assertions read the migration files from disk. They do not read, import
 * or execute `src/` or `netlify/`.
 *
 * Plan: 22-plan-bot-mother-lineage-expiry-build, WP-G.
 * Review: planning/2026/10-october/22-plan-bot-mother-lineage-expiry-build/
 *         25-review-migrations-008-009-readiness.md
 */

import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const M008 = 'database/migrations/008_nfc_issuer_and_counters.sql';
const M009 = 'database/migrations/009_frost_mfa_bindings.sql';
const M015 = 'database/migrations/015_bot_lineage_and_expiry.sql';

const SQL008 = fs.readFileSync(path.join(ROOT, M008), 'utf8');
const SQL009 = fs.readFileSync(path.join(ROOT, M009), 'utf8');

/** Collapse runs of whitespace so assertions are about content, not layout. */
function flat(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

/** The statement that begins at `marker` and ends at the next semicolon. */
function statement(sql: string, marker: string): string {
  const start = sql.indexOf(marker);
  expect(start, `statement marker not found: ${marker}`).toBeGreaterThanOrEqual(0);
  const end = sql.indexOf(';', start);
  return sql.slice(start, end + 1);
}

/**
 * A `CREATE TABLE IF NOT EXISTS <table> ( ... );` block, flattened.
 * Terminates on the closing `);` line rather than the next `;`, because a
 * column comment may legitimately contain a semicolon.
 */
function createTableBody(sql: string, table: string): string {
  const marker = `CREATE TABLE IF NOT EXISTS ${table}`;
  const start = sql.indexOf(marker);
  expect(start, `table not found: ${table}`).toBeGreaterThanOrEqual(0);
  const end = sql.indexOf('\n);', start);
  expect(end, `table body not terminated: ${table}`).toBeGreaterThan(start);
  return flat(sql.slice(start, end + 3));
}

// ---------------------------------------------------------------------------
// C2 — the six shape defects in 008
// ---------------------------------------------------------------------------

describe('C2 — 008 shape defects (SEC-G2-BM-59..-63, -65)', () => {
  it('SEC-G2-BM-59: nfc_issuer.id is TEXT for the daemon nfc-issuer-<16 hex> identifier, not uuid', () => {
    const body = createTableBody(SQL008, 'nfc_issuer');
    expect(body).toContain('id text PRIMARY KEY');
    expect(body).not.toMatch(/\bid uuid\b/);
    expect(body).not.toMatch(/gen_random_uuid/);

    // The producer's format is pinned, not merely declared.
    const guard = flat(statement(SQL008, 'ADD CONSTRAINT nfi_id_shape'));
    expect(guard).toContain("CHECK (id ~ '^nfc-issuer-[0-9a-f]{16}$')");
  });

  it('SEC-G2-BM-60: nfc_issuer carries the consumer version column ver int, bounded at 1', () => {
    const body = createTableBody(SQL008, 'nfc_issuer');
    expect(body).toContain('ver int NOT NULL DEFAULT 1');

    const guard = flat(statement(SQL008, 'ADD CONSTRAINT nfi_ver_positive'));
    expect(guard).toContain('CHECK (ver >= 1)');
  });

  it('SEC-G2-BM-61: nfc_cards.group_id is uuid with an FK to groups(id), not unconstrained text', () => {
    const body = createTableBody(SQL008, 'nfc_cards');
    expect(body).toContain('group_id uuid REFERENCES groups(id) ON DELETE CASCADE');
    expect(body).not.toMatch(/group_id text\b/);
  });

  it('SEC-G2-BM-62: one row per card — UNIQUE (uid), and the impossible UNIQUE (uid, version) is gone', () => {
    const body = createTableBody(SQL008, 'nfc_cards');
    expect(body).toContain('UNIQUE (uid)');
    expect(body).not.toMatch(/UNIQUE \(uid, version\)/);
  });

  it('SEC-G2-BM-63: last_ctr is NOT NULL and bounded below', () => {
    const body = createTableBody(SQL008, 'nfc_cards');
    expect(body).toContain('last_ctr int NOT NULL DEFAULT 0');

    const guard = flat(statement(SQL008, 'ADD CONSTRAINT nfc_last_ctr_non_negative'));
    expect(guard).toContain('CHECK (last_ctr >= 0)');
  });

  it('SEC-G2-BM-65: named shape and S1 guards exist on every column the finding names', () => {
    expect(flat(statement(SQL008, 'ADD CONSTRAINT nfi_pubkey_hex'))).toContain(
      "CHECK (pubkey ~ '^[0-9a-f]{64}$')",
    );
    expect(flat(statement(SQL008, 'ADD CONSTRAINT nfc_id_shape'))).toContain(
      "CHECK (id ~ '^[0-9a-f]{16}$')",
    );
    expect(flat(statement(SQL008, 'ADD CONSTRAINT nfc_uid_hex'))).toContain(
      "CHECK (uid ~ '^[0-9a-f]{14}$')",
    );
    expect(flat(statement(SQL008, 'ADD CONSTRAINT nfc_owner_pubkey_hex'))).toContain(
      "CHECK (owner_pubkey IS NULL OR owner_pubkey ~ '^[0-9a-f]{64}$')",
    );
    // The explicit S1 guard, matching the 010 nib_nprofile_not_key_material form.
    expect(flat(statement(SQL008, 'ADD CONSTRAINT nfc_owner_pubkey_not_key_material'))).toContain(
      "CHECK (owner_pubkey IS NULL OR owner_pubkey !~* 'nsec1')",
    );
  });
});

// ---------------------------------------------------------------------------
// C3 — the untrue enforcement comment
// ---------------------------------------------------------------------------

describe('C3 — the nfc_cards comment states where counter enforcement actually lives', () => {
  function nfcCardsComment(): string {
    return flat(statement(SQL008, 'COMMENT ON TABLE nfc_cards IS'));
  }

  it('no longer claims the database enforces monotonicity', () => {
    const comment = nfcCardsComment();
    expect(comment).not.toMatch(/enforced monotonic via atomic UPDATE/i);
    expect(comment).toContain('NOT enforced by this database');
  });

  it('names the enforcement that does exist and the obligation on a future writer', () => {
    const comment = nfcCardsComment();
    expect(comment).toContain('satnamd/src/lib/vault/storage.ts');
    expect(comment).toContain('compare-and-set');
    expect(comment).toContain('per-card Web Lock');
  });
});

// ---------------------------------------------------------------------------
// C4 — the four semantic defects in 009
// ---------------------------------------------------------------------------

describe('C4 — 009 semantic defects (SEC-G2-BM-72..-75)', () => {
  it('SEC-G2-BM-72: the threshold floor is 2, matching the only FROST ceremony code', () => {
    expect(flat(statement(SQL009, 'ADD CONSTRAINT fmb_threshold_at_least_two'))).toContain(
      'CHECK (threshold >= 2)',
    );
    expect(flat(SQL009)).not.toMatch(/CHECK \(threshold >= 1\)/);
  });

  it('SEC-G2-BM-73: the key is group_pubkey — the FROST module identity — and share_id is gone', () => {
    const body = createTableBody(SQL009, 'frost_mfa_bindings');
    expect(body).toContain('group_pubkey text PRIMARY KEY');
    expect(body).not.toMatch(/\bshare_id\b/);
    // The comment that referred to non-existent frost ceremony share tables is gone.
    expect(flat(SQL009)).not.toContain('references existing frost ceremony shares');
  });

  it('SEC-G2-BM-74: the count is total_shares and the participant set is recorded', () => {
    const body = createTableBody(SQL009, 'frost_mfa_bindings');
    expect(body).toContain('total_shares int NOT NULL');
    expect(body).toContain("participant_pubkeys text[] NOT NULL DEFAULT '{}'");
    expect(body).not.toMatch(/\bparticipants int\b/);

    expect(flat(statement(SQL009, 'ADD CONSTRAINT fmb_threshold_lte_total_shares'))).toContain(
      'CHECK (threshold <= total_shares)',
    );
  });

  it('SEC-G2-BM-75: revocation is representable and a card delete cannot erase the gate', () => {
    const body = createTableBody(SQL009, 'frost_mfa_bindings');
    expect(body).toContain('ON DELETE RESTRICT');
    expect(body).not.toMatch(/ON DELETE SET NULL/);
    expect(body).toContain("status text NOT NULL DEFAULT 'active'");
    expect(body).toContain('revoked_at timestamptz');

    expect(flat(statement(SQL009, 'ADD CONSTRAINT fmb_status_valid'))).toContain(
      "CHECK (status IN ('active', 'revoked'))",
    );
    expect(flat(statement(SQL009, 'ADD CONSTRAINT fmb_revoked_at_required'))).toContain(
      "CHECK (status <> 'revoked' OR revoked_at IS NOT NULL)",
    );
  });
});

// ---------------------------------------------------------------------------
// C5 — 009 re-run safety and the missing revoke
// ---------------------------------------------------------------------------

describe('C5 — 009 is fully re-run safe and revokes anon/authenticated', () => {
  it('SEC-G2-BM-76: REVOKE ALL on the table, with service_role excluded', () => {
    expect(flat(SQL009)).toContain(
      'REVOKE ALL ON TABLE frost_mfa_bindings FROM anon, authenticated;',
    );
    expect(flat(statement(SQL009, 'REVOKE ALL ON TABLE frost_mfa_bindings'))).not.toContain(
      'service_role',
    );
  });

  it('SEC-G2-BM-77: the policy is dropped-if-exists before it is created', () => {
    const drop = SQL009.indexOf('DROP POLICY IF EXISTS fmb_service_only ON frost_mfa_bindings;');
    const create = SQL009.indexOf('CREATE POLICY fmb_service_only');
    expect(drop).toBeGreaterThanOrEqual(0);
    expect(create).toBeGreaterThan(drop);
  });

  it('every ADD CONSTRAINT is preceded by its own DROP CONSTRAINT IF EXISTS guard', () => {
    const names = [...SQL009.matchAll(/ADD CONSTRAINT (fmb_[a-z_]+)/g)].map((m) => String(m[1]));
    expect(names.length).toBe(5);
    for (const name of names) {
      expect(SQL009, `${name} needs a DROP ... IF EXISTS guard`).toContain(
        `DROP CONSTRAINT IF EXISTS ${name};`,
      );
    }
  });
});

// ---------------------------------------------------------------------------
// Banner posture — 008-011 lifted, 015 held
// ---------------------------------------------------------------------------

describe('banner posture after the 2026-10-08 lift and the 2026-10-22 review', () => {
  const LIFTED = [
    'database/migrations/008_nfc_issuer_and_counters.sql',
    'database/migrations/009_frost_mfa_bindings.sql',
    'database/migrations/010_bot_identity_and_delegation.sql',
    'database/migrations/011_bot_audit_log.sql',
  ];

  it('008-011 carry the approval marker and no longer forbid apply', () => {
    for (const file of LIFTED) {
      const sql = fs.readFileSync(path.join(ROOT, file), 'utf8');
      expect(sql, `${file} must carry the approval marker`).toMatch(
        /APPROVAL MARKER — founder gate LIFTED 2026-10-08/,
      );
      expect(sql, `${file} must record the 2026-10-22 review of 008/009`).toMatch(
        /25-review-migrations-008-009-readiness\.md/,
      );
      expect(sql, `${file} must record that condition C1 is operational`).toMatch(
        /CONDITION C1 IS OPERATIONAL/,
      );
      expect(sql, `${file} must not still forbid apply`).not.toMatch(/DO NOT APPLY/);
    }
  });

  it('015 still carries its own banner — no founder decision names it for apply authority', () => {
    const sql = fs.readFileSync(path.join(ROOT, M015), 'utf8');
    expect(sql).toMatch(/DRAFT FOR REVIEW ONLY/);
    expect(sql).toMatch(/DO NOT APPLY/);
    expect(sql).not.toMatch(/APPROVAL MARKER — founder gate LIFTED/);
  });
});

/**
 * @file migration-015.test.ts
 * @description Text-level DDL assertions for
 * `database/migrations/015_bot_lineage_and_expiry.sql` (WP-A), in the same
 * style as the existing `010`/`011` banner assertions in
 * `tests/functions/register-identity-bot-actions.test.ts`: the migration file is
 * read from disk and its statements are asserted as text.
 *
 * WHAT THIS FILE PROVES, AND WHAT IT DOES NOT
 *
 * It proves that the FILE contains the objects the approved design specifies:
 * the `expires_at` column and its rule, the `spawn_events` column set, every
 * named CHECK and index, the genesis sentinel's shape, the one-tombstone-per-
 * binding index, all three append-only objects copied from `014`, the D-2
 * columns/index/CHECKs, the `da_supersede_and_insert` body and its
 * SECURITY INVOKER setting, the service-role RLS + REVOKE block, and the
 * COMMENT ON statements. Those are file facts, not database facts.
 *
 * It does NOT prove that any of them EXIST in a database. Per design
 * `09-design-final-engineering-lead.md` §12.3 those are database facts and are
 * listed as the operator checklist in the migration header. They are DEFERRED
 * TO THE APPLY STEP and deliberately have no test here: a test that asserted
 * them without a database would silently pass and claim a fact nobody checked.
 * Specifically deferred:
 *
 *   1. that the unique indexes and CHECKs are enforced (23505 / 23514);
 *   2. that `se_append_only` refuses UPDATE/DELETE and `se_no_truncate`
 *      refuses TRUNCATE with `restrict_violation`;
 *   3. that a DELETE of a referenced binding/delegation is refused;
 *   4. that `superseded_by`'s ON DELETE RESTRICT yields 23503;
 *   5. that `da_supersede_and_insert` runs with INVOKER rights
 *      (`prosecdef = false`);
 *   6. `has_table_privilege('anon', 'spawn_events', 'SELECT') = false`;
 *   7. that `ALTER TABLE ... ADD CONSTRAINT` validates pre-existing rows as the
 *      operator checklist warns;
 *   8. (amendment B1) that a rotation through `da_supersede_and_insert` succeeds
 *      — the deferred self-FK must not fire during the UPDATE — and that a
 *      reference to a non-existent successor is still refused at COMMIT;
 *   9. (amendment B2) that `'withdrawn'` is refused at runtime with SQLSTATE
 *      0A000 and writes nothing.
 *
 * Items 8 and 9 are operator-checklist step 10 in the migration header.
 *
 * One rule is executable without a database and is executed below: the
 * `se_prev_hash_shape` regex, which is the DDL's genesis-sentinel constraint.
 * The test runs the same pattern the CHECK carries against the sentinel and its
 * near-misses, so the shape rule is exercised rather than merely quoted.
 *
 * Plan: 22-plan-bot-mother-lineage-expiry-build, WP-A.
 */

import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const MIGRATION_REL = 'database/migrations/015_bot_lineage_and_expiry.sql';
const SQL = fs.readFileSync(path.join(ROOT, MIGRATION_REL), 'utf8');

/** Collapse runs of whitespace so assertions are about content, not layout. */
function flat(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

/**
 * Strip the SQL comment marker from each line, then flatten. Needed for
 * assertions against prose that spans comment lines: a raw flatten leaves the
 * next line's `--` inside the sentence.
 */
function prose(text: string): string {
  return flat(
    text
      .split(/\r?\n/)
      .map((line) => line.replace(/^\s*--\s?/, ''))
      .join('\n'),
  );
}

/** The statement that begins at `marker` and ends at the next semicolon. */
function statement(marker: string): string {
  const start = SQL.indexOf(marker);
  expect(start, `statement marker not found: ${marker}`).toBeGreaterThanOrEqual(0);
  const end = SQL.indexOf(';', start);
  return SQL.slice(start, end + 1);
}

/** A `CREATE OR REPLACE FUNCTION ... AS $$ ... $$;` block, semicolons and all. */
function functionBlock(name: string): string {
  const marker = `CREATE OR REPLACE FUNCTION ${name}`;
  const start = SQL.indexOf(marker);
  expect(start, `function not found: ${name}`).toBeGreaterThanOrEqual(0);
  const end = SQL.indexOf('$$;', start);
  expect(end, `function body not terminated: ${name}`).toBeGreaterThan(start);
  return SQL.slice(start, end + 3);
}

/**
 * A `COMMENT ON FUNCTION ... IS '...';` statement. `statement()` cannot be used
 * here: the comment's own text contains semicolons, so slicing to the next `;`
 * would truncate it. This helper terminates on the `';` that ends the line.
 */
function functionComment(name: string): string {
  const marker = `COMMENT ON FUNCTION ${name}(`;
  const start = SQL.indexOf(marker);
  expect(start, `function comment not found: ${name}`).toBeGreaterThanOrEqual(0);
  const tail = SQL.slice(start);
  const end = /';[ \t]*(?:\r?\n|$)/.exec(tail);
  expect(end, `function comment not terminated: ${name}`).not.toBeNull();
  return flat(tail.slice(0, (end as RegExpExecArray).index + 1));
}

/** The CREATE TABLE body's column names, in declaration order. */
function tableColumns(table: string): string[] {
  const block = statement(`CREATE TABLE IF NOT EXISTS ${table}`);
  const lines = block.split(/\r?\n/);
  const names: string[] = [];
  let inBody = false;
  for (const line of lines) {
    const trimmed = line.trim();
    if (!inBody) {
      if (trimmed.startsWith('(') || (trimmed.includes('(') && !trimmed.startsWith('--'))) {
        inBody = true;
      }
      continue;
    }
    if (trimmed.startsWith(')')) break;
    if (trimmed === '' || trimmed.startsWith('--')) continue;
    const match = /^([a-z_][a-z0-9_]*)\s+/.exec(trimmed);
    if (match?.[1]) names.push(match[1]);
  }
  return names;
}

describe('migration 015 — gate posture and header', () => {
  // 015 carries its own banner and no founder decision has named it for apply
  // authority (WP-G, 2026-10-22), so this assertion is unchanged.
  it('the file exists and still carries its draft / do-not-apply banner', () => {
    expect(fs.existsSync(path.join(ROOT, MIGRATION_REL))).toBe(true);
    expect(SQL).toMatch(/DRAFT FOR REVIEW ONLY/);
    expect(SQL).toMatch(/DO NOT APPLY/);
  });

  it('states the dependency on 010 and the full 008->013, 011->014, 010->015 apply set', () => {
    expect(prose(SQL)).toContain('015 is NOT APPLICABLE IN ANY ENVIRONMENT until 010 is lifted');
    expect(SQL).toContain('008 -> 013');
    expect(SQL).toContain('011 -> 014');
    expect(SQL).toContain('010 -> 015');
    expect(SQL).toMatch(/010_bot_identity_and_delegation\.sql/);
  });

  it('is a single forward-only BEGIN/COMMIT pass with no down-migration', () => {
    expect(SQL).toMatch(/\nBEGIN;/);
    expect(SQL).toMatch(/COMMIT;\s*$/);
    expect(SQL).not.toMatch(/DROP TABLE/i);
    expect(SQL).not.toMatch(/--\s*down migration/i);
  });

  it('carries the apply-step operator checklist the design requires (09 §12.3)', () => {
    expect(SQL).toMatch(/OPERATOR CHECKLIST — APPLY STEP ONLY, NOT PROVEN BY `npm test`/);
    expect(prose(SQL)).toContain('All THREE append-only objects');
    expect(prose(SQL)).toContain("has_table_privilege('anon', 'spawn_events', 'SELECT') = false");
    expect(prose(SQL)).toContain('prosecdef = false');
  });

  it('the 008-011 gate was lifted on 2026-10-08: approval marker present, do-not-apply banner gone', () => {
    for (const file of [
      'database/migrations/008_nfc_issuer_and_counters.sql',
      'database/migrations/009_frost_mfa_bindings.sql',
      'database/migrations/010_bot_identity_and_delegation.sql',
      'database/migrations/011_bot_audit_log.sql',
    ]) {
      const sql = fs.readFileSync(path.join(ROOT, file), 'utf8');
      expect(sql, `${file} must carry the approval marker`).toMatch(
        /APPROVAL MARKER — founder gate LIFTED 2026-10-08/,
      );
      expect(sql, `${file} must record the 2026-10-22 readiness review of 008/009`).toMatch(
        /25-review-migrations-008-009-readiness\.md/,
      );
      expect(sql, `${file} must record that condition C1 is operational`).toMatch(
        /CONDITION C1 IS OPERATIONAL/,
      );
      expect(sql, `${file} must not still forbid apply`).not.toMatch(/DO NOT APPLY/);
      expect(sql, `${file} must not still describe itself as a review draft`).not.toMatch(
        /DRAFT FOR REVIEW ONLY/,
      );
    }
  });
});

describe('migration 015 — C-1: expires_at on nostr_identity_bindings', () => {
  it('adds a nullable timestamptz column', () => {
    expect(flat(statement('ALTER TABLE nostr_identity_bindings'))).toBe(
      'ALTER TABLE nostr_identity_bindings ADD COLUMN expires_at timestamptz;',
    );
  });

  it('requires an expiry for offspring and only for offspring', () => {
    expect(flat(SQL)).toContain(
      "ALTER TABLE nostr_identity_bindings ADD CONSTRAINT nib_offspring_expiry_required CHECK (role <> 'offspring' OR expires_at IS NOT NULL);",
    );
  });

  it('refuses an expiry that predates creation', () => {
    const c = flat(statement('ADD CONSTRAINT nib_expiry_after_creation'));
    expect(c).toContain('CHECK (expires_at IS NULL OR expires_at > created_at)');
  });

  it('indexes the expiry scan path, partially', () => {
    const idx = flat(statement('CREATE INDEX IF NOT EXISTS idx_nib_expiry'));
    expect(idx).toBe(
      'CREATE INDEX IF NOT EXISTS idx_nib_expiry ON nostr_identity_bindings (group_id, expires_at) WHERE expires_at IS NOT NULL;',
    );
  });

  it('documents that the column is the revocation bound, and that NULL is copied as null', () => {
    const comment = flat(statement('COMMENT ON COLUMN nostr_identity_bindings.expires_at'));
    expect(comment).toContain('revocation bound a credential must not outlive');
    expect(comment).toContain('NULL means permanent');
    expect(comment).toContain('a permanent identity does NOT get a permanent credential');
  });
});

describe('migration 015 — spawn_events column set (05 §3.2, carried by 09 §1.4)', () => {
  it('declares exactly the fifteen design columns, in order (14 + row_version, R-WPB-1)', () => {
    expect(tableColumns('spawn_events')).toEqual([
      'seq',
      'group_id',
      'event_type',
      'row_version',
      'binding_id',
      'subject_pubkey',
      'parent_pubkey',
      'delegation_id',
      'role',
      'spec',
      'spec_hash',
      'terminal_status',
      'created_at',
      'prev_hash',
      'row_hash',
    ]);
  });

  it('R-WPB-1: row_version is smallint NOT NULL with no default, and the header records the amendment', () => {
    // A default would be the "silent default" the amendment forbids: an insert
    // that omitted the version would hash under 1 while claiming nothing.
    expect(flat(SQL)).toContain('row_version smallint NOT NULL');
    expect(flat(SQL)).not.toMatch(/row_version\s+smallint\s+NOT NULL\s+DEFAULT/);
    expect(prose(SQL)).toContain('FOUNDER-DIRECTED AMENDMENT R-WPB-1');
    expect(prose(SQL)).toContain('never a silent default');
  });

  it('R-WPB-1: pins the version to 1 with a named CHECK, and says why a bump widens it', () => {
    const c = flat(statement('ADD CONSTRAINT se_row_version_current'));
    // `statement()` starts at the marker, so the ALTER TABLE prefix is outside it;
    // the constraint seen by the engine is the one below, on spawn_events.
    expect(c).toBe('ADD CONSTRAINT se_row_version_current CHECK (row_version = 1);');
    expect(prose(SQL)).toContain('ALTER TABLE spawn_events');
    // The constraint is the database half of the rule; the code half is that the
    // verifier reads the value from the row (asserted in spawn-log.test.ts).
    expect(prose(SQL)).toContain('reads it from THIS COLUMN rather than being told it out of band');
  });

  it('R-WPB-1: the operator checklist gains the new constraint as an apply-step assertion', () => {
    expect(prose(SQL)).toContain('spawn_events` exists with fifteen columns');
    expect(prose(SQL)).toContain('an INSERT carrying `row_version = 2` must be');
  });

  it('keeps created_at as text with no database default, and the chain columns as text', () => {
    expect(flat(SQL)).toContain('created_at text NOT NULL');
    expect(flat(SQL)).toContain('prev_hash text NOT NULL');
    expect(flat(SQL)).toContain('row_hash text NOT NULL');
    expect(flat(SQL)).not.toMatch(/created_at\s+text\s+NOT NULL\s+DEFAULT/);
  });

  it('uses ON DELETE RESTRICT for the group FK and SET NULL for the two evidence FKs', () => {
    expect(flat(SQL)).toContain('group_id uuid NOT NULL REFERENCES groups(id) ON DELETE RESTRICT');
    expect(flat(SQL)).toContain(
      'binding_id uuid REFERENCES nostr_identity_bindings(id) ON DELETE SET NULL',
    );
    expect(flat(SQL)).toContain(
      'delegation_id uuid REFERENCES delegated_authority(id) ON DELETE SET NULL',
    );
  });

  it('fixes the created_at byte shape with the design 8.3 grammar, not \\d', () => {
    const c = flat(statement('ADD CONSTRAINT se_created_at_shape'));
    expect(c).toContain(
      "CHECK (created_at ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}[.][0-9]{3}Z$')",
    );
    expect(c).not.toMatch(/\\d/);
  });
});

describe('migration 015 — chain, genesis sentinel and tombstone uniqueness', () => {
  it('admits exactly 64 lowercase hex in prev_hash, which is the genesis sentinel\'s shape', () => {
    const c = flat(statement('ADD CONSTRAINT se_prev_hash_shape'));
    expect(c).toContain("CHECK (prev_hash ~ '^[0-9a-f]{64}$')");
  });

  it('the same rule accepts 64 ASCII "0" and refuses 63, 65 and a NUL byte (executed)', () => {
    const rule = /^[0-9a-f]{64}$/;
    expect(rule.test('0'.repeat(64))).toBe(true);
    expect(rule.test('0'.repeat(63))).toBe(false);
    expect(rule.test('0'.repeat(65))).toBe(false);
    expect(rule.test(`${'0'.repeat(63)}\u0000`)).toBe(false);
    expect(rule.test('A'.repeat(64))).toBe(false);
  });

  it('states the sentinel as 64 ASCII characters, bytes 0x30, not 32 zero bytes and not NULL', () => {
    const comment = flat(statement('COMMENT ON COLUMN spawn_events.prev_hash'));
    expect(comment).toContain('exactly 64 ASCII "0" characters');
    expect(comment).toContain('bytes 0x30 repeated');
    expect(comment).toContain('not 32 zero bytes and not NULL');
  });

  it('makes UNIQUE (group_id, prev_hash) the chain arbiter and the one-genesis guarantee', () => {
    const idx = flat(statement('CREATE UNIQUE INDEX IF NOT EXISTS se_chain_unique'));
    expect(idx).toBe(
      'CREATE UNIQUE INDEX IF NOT EXISTS se_chain_unique ON spawn_events (group_id, prev_hash);',
    );
    const comment = flat(statement('COMMENT ON INDEX se_chain_unique'));
    expect(comment).toContain('appear at most once per group');
  });

  it('limits one birth and one death per binding', () => {
    expect(flat(statement('CREATE UNIQUE INDEX IF NOT EXISTS se_birth_once'))).toBe(
      "CREATE UNIQUE INDEX IF NOT EXISTS se_birth_once ON spawn_events (binding_id) WHERE event_type = 'birth';",
    );
    expect(flat(statement('CREATE UNIQUE INDEX IF NOT EXISTS se_tombstone_once'))).toBe(
      "CREATE UNIQUE INDEX IF NOT EXISTS se_tombstone_once ON spawn_events (binding_id) WHERE event_type = 'tombstone';",
    );
    // K3: the pair form would let an expiry followed by a revocation write two deaths.
    expect(flat(SQL)).not.toContain(
      "ON spawn_events (binding_id, terminal_status) WHERE event_type = 'tombstone'",
    );
  });

  it('records the binding_id IS NULL dependency on both exactly-once indexes', () => {
    expect(flat(statement('COMMENT ON INDEX se_birth_once'))).toContain(
      'Effective while binding_id is non-null',
    );
    expect(flat(statement('COMMENT ON INDEX se_tombstone_once'))).toContain(
      'Effective while binding_id is non-null',
    );
  });
});

describe('migration 015 — birth/tombstone shape and K3 terminal vocabulary', () => {
  it('a birth carries spec, spec_hash and role, and no terminal status', () => {
    const c = flat(statement('ADD CONSTRAINT se_birth_shape'));
    expect(c).toContain('event_type <> \'birth\'');
    expect(c).toContain('spec IS NOT NULL AND spec_hash IS NOT NULL');
    expect(c).toContain('role IS NOT NULL AND terminal_status IS NULL');
  });

  it('an offspring birth names its parent', () => {
    expect(flat(SQL)).toContain(
      "ALTER TABLE spawn_events ADD CONSTRAINT se_birth_parent_required CHECK (event_type <> 'birth' OR role <> 'offspring' OR parent_pubkey IS NOT NULL);",
    );
  });

  it('a tombstone carries no spec and no role, and must carry a terminal status', () => {
    const c = flat(statement('ADD CONSTRAINT se_tombstone_shape'));
    expect(c).toContain('spec IS NULL AND spec_hash IS NULL');
    expect(c).toContain('role IS NULL AND terminal_status IS NOT NULL');
  });

  it("admits only 'expired' and 'revoked' — 'suspended' is not terminal (K3)", () => {
    const c = flat(statement('ADD CONSTRAINT se_terminal_status_vocab'));
    expect(c).toContain("terminal_status IS NULL OR terminal_status IN ('expired','revoked')");
    expect(c).not.toMatch(/suspended/i);
  });

  it('has the subject/parent/hash/spec guards named by the design', () => {
    expect(flat(statement('ADD CONSTRAINT se_subject_hex'))).toContain(
      "CHECK (subject_pubkey ~ '^[0-9a-f]{64}$')",
    );
    expect(flat(statement('ADD CONSTRAINT se_parent_hex'))).toContain(
      "CHECK (parent_pubkey IS NULL OR parent_pubkey ~ '^[0-9a-f]{64}$')",
    );
    expect(flat(statement('ADD CONSTRAINT se_row_hash_shape'))).toContain(
      "CHECK (row_hash ~ '^[0-9a-f]{64}$')",
    );
    expect(flat(statement('ADD CONSTRAINT se_spec_hash_shape'))).toContain(
      "CHECK (spec_hash IS NULL OR spec_hash ~ '^[0-9a-f]{64}$')",
    );
    expect(flat(statement('ADD CONSTRAINT se_spec_is_object'))).toContain(
      "CHECK (spec IS NULL OR jsonb_typeof(spec) = 'object')",
    );
    expect(flat(statement('ADD CONSTRAINT se_spec_not_key_material'))).toContain(
      "CHECK (spec IS NULL OR spec::text !~* 'nsec1')",
    );
  });
});

describe('migration 015 — append-only enforcement (all three objects, 014:43-75)', () => {
  const fn = functionBlock('spawn_events_append_only');

  it('defines one raising function with a pinned search_path', () => {
    expect(fn).toContain('RETURNS trigger');
    expect(fn).toContain('LANGUAGE plpgsql');
    expect(fn).toContain('SET search_path = public');
    expect(fn).toContain('RAISE EXCEPTION');
    expect(fn).toContain("USING ERRCODE = 'restrict_violation'");
    expect(fn).toContain('TG_OP');
  });

  it('installs the row trigger for UPDATE and DELETE', () => {
    expect(flat(statement('CREATE TRIGGER se_append_only'))).toBe(
      'CREATE TRIGGER se_append_only BEFORE UPDATE OR DELETE ON spawn_events FOR EACH ROW EXECUTE FUNCTION spawn_events_append_only();',
    );
  });

  it('installs the statement-level TRUNCATE trigger, because row triggers do not fire on TRUNCATE', () => {
    expect(flat(statement('CREATE TRIGGER se_no_truncate'))).toBe(
      'CREATE TRIGGER se_no_truncate BEFORE TRUNCATE ON spawn_events FOR EACH STATEMENT EXECUTE FUNCTION spawn_events_append_only();',
    );
  });

  it('is re-runnable: DROP TRIGGER IF EXISTS precedes both CREATE TRIGGER statements', () => {
    expect(flat(SQL)).toContain('DROP TRIGGER IF EXISTS se_append_only ON spawn_events');
    expect(flat(SQL)).toContain('DROP TRIGGER IF EXISTS se_no_truncate ON spawn_events');
  });

  it('documents the deletion posture: a referenced binding or delegation cannot be deleted', () => {
    expect(prose(SQL)).toContain(
      'A DELETE of a referenced binding or delegation fires its FK SET NULL as an UPDATE and is refused here',
    );
  });
});

describe('migration 015 — D-2: supersession schema', () => {
  it('replaces the non-unique idx_da_active with a unique partial index', () => {
    expect(flat(statement('DROP INDEX IF EXISTS idx_da_active'))).toBe(
      'DROP INDEX IF EXISTS idx_da_active;',
    );
    expect(flat(statement('CREATE UNIQUE INDEX IF NOT EXISTS da_one_active_per_delegatee'))).toBe(
      "CREATE UNIQUE INDEX IF NOT EXISTS da_one_active_per_delegatee ON delegated_authority (group_id, delegatee_pubkey) WHERE status = 'active';",
    );
    expect(flat(statement('COMMENT ON INDEX da_one_active_per_delegatee'))).toContain(
      'At most one live delegation per (group, delegatee)',
    );
  });

  it('adds the three markers, with superseded_by ON DELETE RESTRICT (not SET NULL)', () => {
    const alter = flat(statement('ADD COLUMN superseded_by'));
    expect(alter).toContain(
      'ADD COLUMN superseded_by uuid REFERENCES delegated_authority(id) ON DELETE RESTRICT',
    );
    expect(alter).toContain('ADD COLUMN superseded_at timestamptz');
    expect(alter).toContain('ADD COLUMN revocation_reason text');
    expect(alter).not.toContain('ON DELETE SET NULL');
  });

  it('closes the reason vocabulary', () => {
    const c = flat(statement('ADD CONSTRAINT da_revocation_reason_vocab'));
    expect(c).toContain(
      "CHECK (revocation_reason IS NULL OR revocation_reason IN ('superseded','compromised','withdrawn'))",
    );
  });

  it('uses IS NOT DISTINCT FROM so the supersession marker CHECK fires on the NULL case (SEC-G2-BM-43)', () => {
    const c = flat(statement('ADD CONSTRAINT da_superseded_by_iff_superseded'));
    expect(c).toContain(
      "CHECK ((revocation_reason IS NOT DISTINCT FROM 'superseded') = (superseded_by IS NOT NULL))",
    );
    expect(flat(SQL)).not.toContain(
      "CHECK ((revocation_reason = 'superseded') = (superseded_by IS NOT NULL))",
    );
  });

  it('keeps the two supersession columns moving together', () => {
    const c = flat(statement('ADD CONSTRAINT da_superseded_at_iff_superseded_by'));
    expect(c).toContain('CHECK ((superseded_by IS NULL) = (superseded_at IS NULL))');
  });

  it('refuses self-supersession and a supersession before creation', () => {
    expect(flat(statement('ADD CONSTRAINT da_no_self_supersession'))).toContain(
      'CHECK (superseded_by IS NULL OR superseded_by <> id)',
    );
    expect(flat(statement('ADD CONSTRAINT da_superseded_after_creation'))).toContain(
      'CHECK (superseded_at IS NULL OR superseded_at >= created_at)',
    );
  });

  it('requires revoked_at on a revoked row and a reason only on a revoked row', () => {
    expect(flat(statement('ADD CONSTRAINT da_revoked_at_required'))).toContain(
      "CHECK (status <> 'revoked' OR revoked_at IS NOT NULL)",
    );
    expect(flat(statement('ADD CONSTRAINT da_reason_requires_revoked'))).toContain(
      "CHECK (revocation_reason IS NULL OR status = 'revoked')",
    );
  });

  it('states the effective RESTRICT behaviour honestly (G2d R3): the successor is retained, not cleared', () => {
    expect(prose(SQL)).toContain('A DELETE of a successor row that a predecessor names is REFUSED with 23503');
    expect(prose(SQL)).toContain(
      'clearing superseded_by and superseded_at alone does NOT unlock the delete',
    );
  });

  it('documents the three markers', () => {
    for (const column of ['superseded_by', 'superseded_at', 'revocation_reason']) {
      expect(SQL).toContain(`COMMENT ON COLUMN delegated_authority.${column} IS`);
    }
  });
});

describe('migration 015 — da_supersede_and_insert', () => {
  const fn = functionBlock('da_supersede_and_insert');

  it('is the designed function: uuid-returning plpgsql, INVOKER rights, pinned search_path', () => {
    expect(fn).toContain('RETURNS uuid');
    expect(fn).toContain('LANGUAGE plpgsql');
    expect(fn).toContain('SECURITY INVOKER');
    expect(fn).not.toContain('SECURITY DEFINER');
    expect(fn).toContain('SET search_path = public');
    expect(fn).toContain('RETURN v_new_id');
  });

  it('takes the seven designed parameters in order', () => {
    expect(flat(fn)).toContain(
      'p_group_id uuid, p_delegator text, p_delegatee text, p_allowed_kinds int[], p_expires_at timestamptz, p_relay_url text, p_reason text',
    );
  });

  it('refuses a missing or unknown reason before doing any work, and no longer tolerates withdrawn (B2)', () => {
    expect(fn).toContain("IF p_reason IS NULL OR p_reason NOT IN ('superseded','compromised') THEN");
    expect(fn).toContain("RAISE EXCEPTION 'da_supersede_and_insert: reason is required'");
    expect(fn).toContain("USING ERRCODE = 'check_violation'");
    // 'withdrawn' is refused by its own typed guard above, so it must never be
    // accepted by this generic check: the pre-amendment list included it.
    expect(fn).not.toContain("NOT IN ('superseded','compromised','withdrawn')");
  });

  it('serialises the old row with FOR UPDATE, revokes it, then inserts the replacement', () => {
    const selectStart = fn.indexOf('SELECT id INTO v_old_id');
    const selectForUpdate = fn.indexOf('FOR UPDATE');
    const updateOld = fn.indexOf('UPDATE delegated_authority');
    const insertNew = fn.indexOf('INSERT INTO delegated_authority');
    expect(selectStart).toBeGreaterThan(-1);
    expect(selectForUpdate).toBeGreaterThan(selectStart);
    expect(updateOld).toBeGreaterThan(selectForUpdate);
    expect(insertNew).toBeGreaterThan(updateOld);
    expect(flat(fn.slice(selectStart, updateOld))).toContain(
      "WHERE group_id = p_group_id AND delegatee_pubkey = p_delegatee AND status = 'active'",
    );
  });

  it('refuses a non-superseded reason with no existing active delegation', () => {
    expect(fn).toContain("ELSIF p_reason <> 'superseded' THEN");
    expect(fn).toContain(
      "RAISE EXCEPTION 'da_supersede_and_insert: % requires an existing active delegation', p_reason",
    );
  });

  it('writes the successor marker only for a rotation, and never writes a delegation token', () => {
    expect(fn).toContain(
      "superseded_by = CASE WHEN p_reason = 'superseded' THEN v_new_id ELSE NULL END",
    );
    expect(fn).toContain(
      "superseded_at = CASE WHEN p_reason = 'superseded' THEN now()    ELSE NULL END",
    );
    expect(flat(fn)).toContain(
      'INSERT INTO delegated_authority (id, delegator_pubkey, delegatee_pubkey, delegation_token, allowed_kinds, group_id, status, expires_at, relay_url) VALUES (v_new_id, p_delegator, p_delegatee, NULL, p_allowed_kinds, p_group_id, \'active\', p_expires_at, p_relay_url);',
    );
  });

  it('is commented with its invoker-rights property', () => {
    const comment = flat(statement('COMMENT ON FUNCTION da_supersede_and_insert'));
    expect(comment).toContain('SECURITY INVOKER');
    expect(comment).toContain('cannot bypass RLS');
  });
});

/**
 * The founder-directed amendment `16-amendment-d2-deferrability-and-withdrawal.md`
 * (2026-10-21) governs `09` and `13` for these two objects. These assertions pin
 * the amendment, not the earlier design text.
 *
 * They are FILE facts only. The amendment also requires LIVE behaviour — a
 * rotation succeeding, a dangling successor reference being refused at COMMIT,
 * and a `'withdrawn'` call writing nothing. None of that can be proven by
 * reading the file, and a test that asserted it without a database would pass
 * vacuously; the three live checks are operator-checklist step 10 in the
 * migration header, to be run against a disposable instance before apply.
 */
describe('migration 015 — D-2 amendment: deferrability (B1) and withdrawal refusal (B2)', () => {
  it('B1: declares the superseded_by self-reference DEFERRABLE INITIALLY DEFERRED', () => {
    const alter = flat(statement('ADD COLUMN superseded_by'));
    expect(alter).toContain(
      'ADD COLUMN superseded_by uuid REFERENCES delegated_authority(id) ON DELETE RESTRICT DEFERRABLE INITIALLY DEFERRED',
    );
    // Deferral changes WHEN the reference is checked, not what it requires.
    expect(alter).toContain('ON DELETE RESTRICT');
    expect(alter).not.toContain('ON DELETE SET NULL');
    // Guard against a regression to the pre-amendment declaration.
    expect(alter).not.toMatch(
      /ON DELETE RESTRICT,(?=\s*ADD COLUMN superseded_at)/,
    );
  });

  it('B1: states why it is deferred, and that a dangling reference is still refused', () => {
    expect(prose(SQL)).toContain(
      'revokes the old row by pointing it at `v_new_id` and only THEN inserts the row carrying that id',
    );
    expect(prose(SQL)).toContain(
      'a dangling reference is still refused, at COMMIT instead of per statement',
    );
    expect(prose(SQL)).toContain('RESTRICT does not allow the check to be deferred');
  });

  it("B2: refuses p_reason = 'withdrawn' before the SELECT, the UPDATE and the INSERT", () => {
    const fn = functionBlock('da_supersede_and_insert');
    const guard = fn.indexOf("IF p_reason = 'withdrawn' THEN");
    expect(guard, 'the withdrawal guard is missing').toBeGreaterThan(-1);

    // The guard is the first statement of the BEGIN block, so no row is read,
    // locked or written before the refusal: the call writes nothing.
    expect(fn.indexOf('SELECT id INTO v_old_id')).toBeGreaterThan(guard);
    expect(fn.indexOf('UPDATE delegated_authority')).toBeGreaterThan(guard);
    expect(fn.indexOf('INSERT INTO delegated_authority')).toBeGreaterThan(guard);

    const guardBody = flat(fn.slice(guard, fn.indexOf('END IF;', guard)));
    expect(guardBody).toContain(
      "RAISE EXCEPTION 'da_supersede_and_insert: withdrawal is not supported by this function'",
    );
    // A typed error, deliberately not check_violation: 'withdrawn' is inside the
    // column's vocabulary; this function simply does not implement it.
    expect(guardBody).toContain("USING ERRCODE = 'feature_not_supported'");
  });

  it('B2: documents the refusal, its SQLSTATE and the deferral in the migration comments', () => {
    const fnComment = functionComment('da_supersede_and_insert');
    expect(fnComment).toContain('WITHDRAWAL IS NOT SUPPORTED by this function');
    expect(fnComment).toContain('feature_not_supported (SQLSTATE 0A000)');
    expect(fnComment).toContain('writes nothing');
    expect(fnComment).toContain('a revoke-only withdrawal path is deferred');

    expect(prose(SQL)).toContain(
      'A revoke-only withdrawal path (no insert, no successor) is DEFERRED to',
    );
    expect(prose(SQL)).toContain('must not be read as support here');
  });
});

describe('migration 015 — RLS and REVOKE', () => {
  it('enables RLS on spawn_events', () => {
    expect(flat(statement('ALTER TABLE spawn_events ENABLE ROW LEVEL SECURITY'))).toBe(
      'ALTER TABLE spawn_events ENABLE ROW LEVEL SECURITY;',
    );
  });

  it('has one service-role policy using the 010 claim expression', () => {
    const policy = flat(statement('CREATE POLICY se_service_only'));
    expect(policy).toContain('ON spawn_events');
    expect(policy).toContain('FOR ALL');
    expect(policy).toContain(
      "current_setting('request.jwt.claims', true)::jsonb ->> 'role' = 'service_role'",
    );
    // Exactly one policy on the table: no public or authenticated read path.
    expect(SQL.match(/CREATE POLICY /g)?.length).toBe(1);
  });

  it('revokes anon and authenticated, leaving service_role out of the revoke list', () => {
    expect(
      flat(statement('REVOKE ALL ON TABLE spawn_events FROM anon, authenticated')),
    ).toBe('REVOKE ALL ON TABLE spawn_events FROM anon, authenticated;');
  });
});

describe('migration 015 — comments required by the design', () => {
  it('comments the table and every key column', () => {
    const targets = [
      'TABLE spawn_events',
      'COLUMN spawn_events.seq',
      'COLUMN spawn_events.group_id',
      'COLUMN spawn_events.binding_id',
      'COLUMN spawn_events.delegation_id',
      'COLUMN spawn_events.created_at',
      'COLUMN spawn_events.prev_hash',
      'COLUMN spawn_events.row_hash',
      'COLUMN spawn_events.spec',
      'COLUMN spawn_events.spec_hash',
      'COLUMN spawn_events.role',
      'COLUMN spawn_events.terminal_status',
    ];
    for (const target of targets) {
      expect(SQL, `missing COMMENT ON ${target}`).toContain(`COMMENT ON ${target} IS`);
    }
  });

  it('says created_at is the hashed bytes and must never be generated or reformatted', () => {
    const comment = flat(statement('COMMENT ON COLUMN spawn_events.created_at'));
    expect(comment).toContain('EXACT bytes that are hashed');
    expect(comment).toContain('never generated, cast, reformatted or re-rendered');
  });

  it('names the row-hash domain tag in the row_hash comment', () => {
    expect(flat(statement('COMMENT ON COLUMN spawn_events.row_hash'))).toContain(
      'domain_tag("spawn-row", row_version)',
    );
  });

  it('comments the three chain indexes and the two functions', () => {
    for (const index of ['se_chain_unique', 'se_birth_once', 'se_tombstone_once']) {
      expect(SQL).toContain(`COMMENT ON INDEX ${index} IS`);
    }
    expect(SQL).toContain('COMMENT ON FUNCTION spawn_events_append_only()');
    expect(SQL).toContain(
      'COMMENT ON FUNCTION da_supersede_and_insert(uuid, text, text, integer[], timestamptz, text, text)',
    );
  });
});

describe('migration 015 — S1/S6 hygiene on the statements (comments excluded)', () => {
  const code = SQL.split(/\r?\n/)
    .filter((line) => !line.trimStart().startsWith('--'))
    .join('\n');

  it('declares no key-material or NFC column', () => {
    const columnNames = [...tableColumns('spawn_events')];
    expect(columnNames.filter((name) => /nsec|secret|priv/i.test(name))).toEqual([]);
    expect(code).not.toMatch(/\bsecret_key\b/i);
    expect(code).not.toMatch(/\bprivate_key\b/i);
    expect(code).not.toMatch(/\bcmac\b/i);
    expect(code).not.toMatch(/\bpicc/i);
  });

  it('contains no business-row seed data', () => {
    // The only INSERT is inside da_supersede_and_insert, i.e. inside a function
    // body that runs on an authenticated call, not at apply time.
    expect(code.match(/^\s*INSERT INTO /gm)?.length).toBe(1);
    expect(functionBlock('da_supersede_and_insert')).toContain('INSERT INTO delegated_authority');
  });
});

-- =============================================================================
-- Satnam v2 — Issuer Registry Reconciliation Migration
-- Migration: 012_issuer_registry_reconciliation.sql
-- Date: 2026-10-08
-- Plan: 08-plan-supabase-schema-replacement / schema-code-reconciliation-plan-2026-10-08.md
-- Work package: WP-IMPL-SCHEMA-RECONCILIATION-01
--
-- F-01 (security verdict v2, conditions C1 / C12c): migration 002 created
-- issuer_registry in an administrator-curated shape (issuer_pubkey, type,
-- base_url, added_by_pubkey) that is DISJOINT from the shape the shipped
-- netlify/functions/issuer-registry.ts actually reads and writes. This
-- migration reconciles the table to the code, which is the table's only reader
-- and writer and the source of its public GET response contract.
--
-- Shape after this migration (the code's union, corroborated by the legacy
-- block at docs/DEPLOYMENT.md section 3.2 lines 131-142):
--   pubkey           text NOT NULL, UNIQUE (64-hex CHECK)   <- onConflict target
--   name             text NOT NULL                          (kept)
--   about            text                                   (added, nullable)
--   capabilities     text[] NOT NULL DEFAULT '{}'           (added)
--   credential_types text[] NOT NULL DEFAULT '{}'           (added)
--   metadata         jsonb  DEFAULT '{}'                    (added)
--   is_active        boolean NOT NULL DEFAULT true          (kept)
--   created_at       timestamptz NOT NULL DEFAULT now()     (kept)
--   updated_at       timestamptz NOT NULL DEFAULT now()     (kept)
--
-- The UNIQUE constraint and the 64-hex CHECK are the inline constraints from
-- 002, which RENAME COLUMN rewrites onto the new column name; this migration
-- additionally names an explicit supporting index on pubkey.
--
-- This is an ALTER-based reshape (NOT drop-and-create), so the table-level
-- objects survive: the RLS policies ir_public_read / ir_service_write, the
-- idx_ir_active index, and the ir_updated_at trigger are all preserved. The
-- read-posture tightening (security condition C12) is a SEPARATE change-group
-- and is deliberately NOT enacted here.
--
-- SECURITY INVARIANTS:
--   S1: No encrypted_nsec, nsec, secret_key, or private_key column.
--       Key material is NEVER stored server-side.
--
-- Forward-only and re-run safe: the rename is guarded by a column-existence
-- check, and every drop/add carries IF EXISTS / IF NOT EXISTS.
-- =============================================================================

BEGIN;

-- -----------------------------------------------------------------------------
-- 1. Rename the key column issuer_pubkey -> pubkey.
--    The inline UNIQUE constraint (and its implicit unique index) and the inline
--    64-hex CHECK from 002 are bound to the column, so RENAME COLUMN rewrites
--    their definitions onto the new name. Guarded so a rehearsal re-run is a
--    safe no-op (RENAME COLUMN is not itself idempotent).
-- -----------------------------------------------------------------------------
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'issuer_registry'
      AND column_name = 'issuer_pubkey'
  ) THEN
    ALTER TABLE issuer_registry RENAME COLUMN issuer_pubkey TO pubkey;
  END IF;
END $$;

-- -----------------------------------------------------------------------------
-- 2. Supporting index on pubkey (the upsert conflict target). The UNIQUE
--    constraint keeps its own implicit unique index; this explicit index makes
--    the lookup path greppable and mirrors the code-era legacy shape.
-- -----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_ir_pubkey ON issuer_registry (pubkey);

-- -----------------------------------------------------------------------------
-- 3. Drop the DDL-only columns the shipped function never reads or writes.
-- -----------------------------------------------------------------------------
ALTER TABLE issuer_registry DROP COLUMN IF EXISTS type;
ALTER TABLE issuer_registry DROP COLUMN IF EXISTS base_url;
ALTER TABLE issuer_registry DROP COLUMN IF EXISTS added_by_pubkey;

-- -----------------------------------------------------------------------------
-- 4. Add the columns the shipped function reads and writes.
--    Types taken from the code's request/response payloads and corroborated by
--    docs/DEPLOYMENT.md section 3.2 lines 131-142.
-- -----------------------------------------------------------------------------
ALTER TABLE issuer_registry ADD COLUMN IF NOT EXISTS about TEXT;
ALTER TABLE issuer_registry ADD COLUMN IF NOT EXISTS capabilities TEXT[] NOT NULL DEFAULT '{}';
ALTER TABLE issuer_registry ADD COLUMN IF NOT EXISTS credential_types TEXT[] NOT NULL DEFAULT '{}';
ALTER TABLE issuer_registry ADD COLUMN IF NOT EXISTS metadata JSONB DEFAULT '{}';

COMMIT;

-- =============================================================================
-- Satnam v2 — Sign-Event Audit Append-Only Enforcement
-- Migration: 014_sign_event_audit_append_only.sql
-- Date: 2026-10-08
-- Plan: 08-plan-supabase-schema-replacement / read-posture-and-append-only-change-plan-2026-10-08.md
-- Work package: WP-EL-READPOSTURE-01
-- Depends on: 011_bot_audit_log.sql (sign_event_audit must exist)
--
-- Founder decision (2026-10-08, Decision 5 Option A): DDL-enforced append-only
-- for sign_event_audit. Security condition C10's recommendation: a BEFORE
-- UPDATE OR DELETE trigger that raises, rather than relying on
-- application-only enforcement. 011 explicitly recorded that the enforcement
-- was referred to the Security Agent and "intentionally unimplemented" (lines
-- 59-63); this migration implements it.
--
-- Security condition C-RP-4 (founder-confirmed): a BEFORE UPDATE OR DELETE row
-- trigger does not fire on TRUNCATE, which removes all rows in one statement,
-- so a BEFORE TRUNCATE statement-level trigger is added to make the append-only
-- guarantee precise against bulk erasure.
--
-- Semantics: the triggers fire for EVERY caller including service_role (RLS
-- bypass does not bypass triggers). Only the table owner (the apply user /
-- Supabase project owner) can drop or disable the triggers, so an
-- UPDATE/DELETE/TRUNCATE-capable path (compromised function or operator
-- mistake) cannot silently rewrite or erase the audit trail through normal DML.
--
-- SECURITY INVARIANTS:
--   S1: No encrypted_nsec, nsec, secret_key, or private_key column.
--   S6: No cmacHex / piccDataHex.
--
-- Rollback (per-file):
--   DROP TRIGGER IF EXISTS sea_append_only ON sign_event_audit;
--   DROP TRIGGER IF EXISTS sea_no_truncate ON sign_event_audit;
--   DROP FUNCTION IF EXISTS sign_event_audit_append_only();
--   -- restores 011's intent-only state exactly.

-- Forward-only and re-run safe: CREATE OR REPLACE FUNCTION plus
-- DROP TRIGGER IF EXISTS plus CREATE TRIGGER.
-- =============================================================================

BEGIN;

CREATE OR REPLACE FUNCTION sign_event_audit_append_only()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  RAISE EXCEPTION
    'sign_event_audit is append-only; % is not permitted (audit evidence must be immutable)',
    TG_OP
    USING ERRCODE = 'restrict_violation';
END;
$$;

COMMENT ON FUNCTION sign_event_audit_append_only()
IS 'Append-only guard for sign_event_audit: raises restrict_violation on UPDATE, DELETE, or TRUNCATE so audit evidence cannot be silently rewritten or erased through normal DML.';

-- Row-level guard: UPDATE and DELETE raise restrict_violation.
DROP TRIGGER IF EXISTS sea_append_only ON sign_event_audit;

CREATE TRIGGER sea_append_only
  BEFORE UPDATE OR DELETE ON sign_event_audit
  FOR EACH ROW
  EXECUTE FUNCTION sign_event_audit_append_only();

-- Security condition C-RP-4: row triggers do not fire on TRUNCATE, which
-- removes all rows in one statement. This statement-level guard closes that
-- residual (TRUNCATE triggers must be FOR EACH STATEMENT).
DROP TRIGGER IF EXISTS sea_no_truncate ON sign_event_audit;

CREATE TRIGGER sea_no_truncate
  BEFORE TRUNCATE ON sign_event_audit
  FOR EACH STATEMENT
  EXECUTE FUNCTION sign_event_audit_append_only();

COMMIT;

-- =============================================================================
-- Satnam v2 — Read-Posture Enforcement: Service-Only Read (Rls-policy drop)
-- Migration: 013_read_posture_service_only.sql
-- Date: 2026-10-08
-- Plan: 08-plan-supabase-schema-replacement / read-posture-and-append-only-change-plan-2026-10-08.md
-- Work package: WP-EL-READPOSTURE-01
--
-- Founder decision (2026-10-08, Decision 5 Option A): the public-read tables
-- are service-only read wherever no shipped public read path exists. All
-- shipped Netlify function reads use the service-role key, so the RLS
-- public-read policies below are not required by any shipped path.
--
-- This migration is the named artifact for Security condition C12: it enacts
-- the C3 read-posture decision against the FROZEN corpus 001-011 + 012. It
-- drops exactly the eight surviving FOR SELECT USING (true) policies created
-- by 001, 002, and 008; it does not touch RLS enablement, any
-- *_service_write or *_service_only policy (20 survive the full apply), any
-- constraint, or any index. The four public-read policies created by 003 live
-- on tables that 004 drops (CASCADE), so they do not exist after the apply and
-- must NOT be named here.
--
-- Security condition C-RP-5 (founder-confirmed): in addition to the policy
-- drops, this migration revokes ALL table privileges from anon and
-- authenticated for the eight tables, mirroring the belt-and-braces precedent
-- set by 007 (rate_limit_counters), 010 (the four bot-authority tables), and
-- 011 (sign_event_audit). service_role is intentionally NOT in the list.
--
-- SECURITY INVARIANTS:
--   S1: No encrypted_nsec, nsec, secret_key, or private_key column.
--       Dropping SELECT policies does not add or read key material.
--
-- Forward-only and re-run safe: every policy statement is DROP POLICY IF
-- EXISTS and every REVOKE is idempotent.
-- =============================================================================

BEGIN;

-- Drop the eight surviving public-read (FOR SELECT USING (true)) policies.
DROP POLICY IF EXISTS nip05_public_read  ON nip05_identifiers;
DROP POLICY IF EXISTS la_public_read     ON lightning_addresses;
DROP POLICY IF EXISTS groups_public_read ON groups;
DROP POLICY IF EXISTS gm_public_read     ON group_members;
DROP POLICY IF EXISTS ap_public_read     ON agent_profiles;
DROP POLICY IF EXISTS ir_public_read     ON issuer_registry;
DROP POLICY IF EXISTS nfc_issuer_public_read ON nfc_issuer;
DROP POLICY IF EXISTS nfc_cards_public_read  ON nfc_cards;

-- Belt-and-braces on top of RLS, following the REVOKE precedent in 007/010/011
-- (Security condition C-RP-5). service_role is intentionally NOT in this list.
REVOKE ALL ON TABLE nip05_identifiers  FROM anon, authenticated;
REVOKE ALL ON TABLE lightning_addresses FROM anon, authenticated;
REVOKE ALL ON TABLE groups             FROM anon, authenticated;
REVOKE ALL ON TABLE group_members      FROM anon, authenticated;
REVOKE ALL ON TABLE agent_profiles     FROM anon, authenticated;
REVOKE ALL ON TABLE issuer_registry    FROM anon, authenticated;
REVOKE ALL ON TABLE nfc_issuer         FROM anon, authenticated;
REVOKE ALL ON TABLE nfc_cards          FROM anon, authenticated;

COMMIT;

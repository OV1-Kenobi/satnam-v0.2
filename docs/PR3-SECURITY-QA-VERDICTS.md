# PR #3 Security + QA Review Verdicts — fix/migrations-neon

- **PR:** https://github.com/OV1-Kenobi/satnam-v0.2/pull/3 (base `master`)
- **Commit reviewed:** `0fbef530981418acb8da4a7d7238a6ad4d26cf08`
- **Reviewed by:** Security + QA review agent (standing merge gate — Orchestrator directs; only a pass verdict merges)
- **Date:** 2026-12-10
- **Diff verified:** GitHub PR diff == local `git diff master...HEAD` (byte-identical modulo `index` lines)

---

## SECURITY REVIEW — VERDICT: PASS

### (a) Secret handling — PASS

Evidence:

- Full PR diff scanned for `postgres(ql)://`, `neon.tech`, `password`, `secret`, `api_key`, `nsec`, `sk-`, `token=`: the only hit is the variable name `const NETLIFY_TOKEN = fs.readFileSync(path.join(DROP, 'netlify_tok'), ...)` in `satnam_final_deploy.mjs` — a variable name, no secret value. No connection string, key material, or credential appears anywhere in the diff, the commit message (`fix(neon): migrations run cleanly on plain Postgres from a fresh database`), or any new file.
- `scripts/run-migrations.mjs` never logs the URL. Every log statement was audited (`MIGRATION OK/SKIP/ERROR`, the summary line, and `tables_now(...)`): none interpolates `dbUrl`. Error messages come from `pg` (`e.message`), which does not echo the connection string.
- Drop-file lifecycle: the runner reads the drop-file once (`fs.readFileSync(...).trim()`), uses it only as `new Client({ connectionString })`, and never writes it anywhere. Deletion is owned by the caller per the stated secrets-drop pattern; verified in this review that the caller path (read → immediate `DELETE`) works and the file is gone after use.
- Advisory (non-blocking): neither new script contains an `unlink`/`rmSync`, so if the *caller* crashes between read and delete, the drop-file remains on disk until the caller's next step deletes it. Recommendation (follow-up, one line): have `run-migrations.mjs` delete the drop-file itself immediately after reading (defense in depth).
- Advisory (non-blocking): `satnam_final_deploy.mjs` writes `/tmp/satnam_deploy_state.json` containing only Netlify site id/name/url — no DB URL or token in that state file.

### (b) SQL surface — PASS

Evidence:

- `006/007/010/011/015`: the only changes are `COMMENT ON ... IS '...' || '...'` → adjacent string literals. Same text, no expressions introduced, no dynamic SQL, no `EXECUTE`, no functions added or altered.
- Grants: zero changes to any `GRANT`/`REVOKE` statement in the diff. Existing `REVOKE ALL ... FROM PUBLIC` lines are untouched (context lines only).
- `003`: adds `UNIQUE(username)` to `group_nip05_identifiers` and `agent_nip05_identifiers` (composite `UNIQUE(username, domain)` retained). This is a *tightening* of the integrity posture, not a weakening: it makes the pre-existing FKs from `*_lightning_addresses` (which reference `username` alone) valid. The security judgment call is sound — `domain` is `DEFAULT 'satnam.pub'` and not user-selectable in these tables, so username is effectively globally unique within the satnam.pub namespace; no privilege decision reads weaker from this change. Note: migration `004` intentionally supersedes (drops) all four tables; 003 only needs to apply cleanly for the chain to run — it now does.
- `sign_event_audit` append-only: migration `014` is **not touched by the diff** (verified: `014` appears zero times in the PR diff). Both guards (`sea_append_only` BEFORE UPDATE OR DELETE, `sea_no_truncate`) survive and were proven live against the real database — see QA (a) evidence below: UPDATE, DELETE, and TRUNCATE all raise `sign_event_audit is append-only; ... is not permitted`. Even the group-level cascade path is blocked (deleting the parent group raises the same append-only guard).
- No auth-bypass surface: the diff introduces no new roles, no `SECURITY DEFINER` changes, no RLS changes, and no reachable-from-app DDL.

### (c) Dependency risk — PASS

Evidence:

- `pg@^8.23.1` declared in `package.json`, locked in `package-lock.json` with registry integrity hashes. `npm view pg version` → `8.23.1` — the declared range pins to the current registry latest, no risk of surprise drift beyond 8.x caret range within the lockfile.
- New dependency chain is exactly `pg` + its transitive deps (`pg-connection-string`, `pg-pool`, `pg-protocol`, `pg-types`, `pgpass`, `pg-cloudflare` (optional), and their transitive `postgres-*`, `pg-int8`, `split2`, `xtend`) — all MIT/ISC, all required by pg. No other dependencies added.
- Advisory (non-blocking): `pg` emits an upstream SSL-mode warning (`prefer`/`require` currently treated as `verify-full`; semantics change in pg v9). Harmless today; worth a note in the eventual pg v9 upgrade.

---

## QA REVIEW — VERDICT: PASS

All four gate checks executed fresh by the reviewer against the real Neon test database (founder-approved), plus build and diff verification.

### (a) Fresh migration re-run — PASS (15/15 OK)

Evidence (reviewer-executed, not taken from the PR's claim):

- Broker drop-file used: `bws-run --copy-to /home/ov1kn/.hermes/secrets-drop/neon_url --need HERMES_NEON_DATABASE_URL -- true` → exit 0; drop-file read; **deleted immediately after use** (verified gone).
- True fresh state: `DROP SCHEMA public CASCADE; CREATE SCHEMA public;` executed against the Neon test DB first.
- Runner executed exactly as the deploy path uses it (`runMigrations(DB_URL, migrationsDir)` from `scripts/run-migrations.mjs`):
  `migrations: files=15 ok=15 skipped=0 errors=0` — all 15 files OK in one pass on the fresh schema.
- Runner exit status 0.

**Defect found (non-blocking, recorded for the record):** the runner's **CLI entry is broken** — `node scripts/run-migrations.mjs <drop-file>` fails with `ENOENT: scandir '/tmp/database/migrations'`. Cause: `path.resolve(here, '..', '..', 'database', 'migrations')` applies one `..` too many from the `scripts/` directory. One-line fix: `path.resolve(here, '..', 'database', 'migrations')`. The primary integration (`satnam_final_deploy.mjs` importing `runMigrations` with an explicit directory) is unaffected — that is the path used for the fresh-run evidence above. Recommend fixing in this PR or the immediate follow-up; it does not affect migration correctness, ordering, or the deploy path.

### (b) Final table list matches migration intent — PASS (23 tables)

Evidence (runner's `tables_now` on the live fresh-run DB, count re-verified via `information_schema`):

`agent_delegation_constraints, agent_profiles, agent_spend_policies, approval_policies, delegated_authority, frost_mfa_bindings, group_invitations, group_members, groups, issuer_registry, lightning_addresses, nfc_backups, nfc_cards, nfc_issuer, nip05_identifiers, nip98_seen_events, nostr_identity_bindings, rate_limit_counters, rate_limits, role_grants, sign_event_audit, spawn_events, username_reservations`

All named intent tables present: `frost_mfa_bindings` (009), `nip98_seen_events` (005), `sign_event_audit` (011/014), `agent_profiles` (002/010), `delegated_authority` (010), `nostr_identity_bindings` (010), `spawn_events` (015). The four 003 directory tables (`group_nip05_identifiers`, `agent_nip05_identifiers`, `group_lightning_addresses`, `agent_lightning_addresses`) are correctly absent — superseded and dropped by 004 as documented.

### (c) `npm run build` — PASS

Evidence: build completes, `✓ built in 6.61s`, exit code 0, Vite bundle emitted to `dist/`.

### (d) PR diff matches local fixes — PASS

Evidence: `gh pr diff 3` saved and compared against local `git diff master...HEAD` — byte-identical modulo `index` hash lines. Same 10 files, same hunks (6 migration files, `package.json`, `package-lock.json`, `satnam_final_deploy.mjs`, `scripts/run-migrations.mjs`). Local HEAD `0fbef53` == `FETCH_HEAD` of `fix/migrations-neon` on GitHub == PR head.

### Reviewer-probe artifacts left in the test DB

The live append-only proof inserted one probe `groups` row (charter `__qa_probe`) and one `sign_event_audit` row with actor pubkey `aaaa…aa` (64 `a`s). These are **not removable via DML — by design** (the append-only guard correctly blocks the delete). They are cleaned by the next `DROP SCHEMA public CASCADE` fresh run. No production data was touched; only the founder-approved test database was used.

---

## Summary

| Review | Verdict |
|---|---|
| Security | **PASS** |
| QA | **PASS** |

Blocking findings: none.

Non-blocking advisories recorded:

1. `scripts/run-migrations.mjs` CLI entry has a wrong relative path (`ENOENT`) — one-line fix recommended; deploy-path import unaffected.
2. Drop-file deletion is caller-owned; consider having the runner self-delete after read.
3. Upstream pg SSL-mode semantics warning (future pg v9 behavior change).

Recommended merge decision for the Orchestrator: both verdicts PASS; merge is authorized under the standing gate, with advisory 1 either fixed in-PR (one line) or ticketed as the immediate follow-up.

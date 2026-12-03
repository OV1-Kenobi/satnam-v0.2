# Phase 2 Queue Record — NIP-05 bare-root follow-up (queue only — NO execution authorized)

Recorded: 2026-12-03. Founder approval for this record: founder reply 2026-12-03 approving "the commit (item 1), the F-1 fix (item 2), and the Phase 2 queue (items 3–4)" — the approval scope is the QUEUE RECORD ONLY. Executing items (a)–(c) below requires a fresh founder go. Executor of record: Implementation Agent. Source review: `phase1-founder-review-2026-12-03.md` (items 3–4 in this same folder).

## Shipped state (for context)

Phase 1 shipped and is committed in this round: bare-root human NIP-05 parsing and Lightning-address domain parity in `src/lib/identity/domain-whitelist.ts`, the minimal resolver change in `netlify/functions/nip05-resolver.ts`, the F-1 env-read fix, documentation in `.env.example`/`docs/DEPLOYMENT.md`, and the T1–T8 test file. **The shipped code is inert and fail-closed until item (a) exists**: the database cannot hold bare rows, so every bare lookup correctly returns "not found" and no bare identity can be registered. Nothing widens silently — an unset or empty `VITE_NIP05_HUMAN_BARE_ROOTS` means zero bare acceptance.

## Finding A — the DB blocker (Low; evidence)

- Code side: `netlify/functions/nip05-resolver.ts` lines 229–232 (the handler's root-serving check that admits a bare root only from the human-bare list) and the resolver/register paths generally assume rows with `subdomain_prefix` either in ('my','our','agent') or NULL can exist.
- Database side: `database/migrations/004_unified_subdomain_categorizer.sql` lines 35, 38, 40 — `subdomain_prefix` is NOT NULL with `nip05_subdomain_check CHECK (subdomain_prefix IN ('my','our','agent'))` (line 38) and `nip05_root_domain_whitelist CHECK (root_domain IN ('satnam.pub','openagents.com','sovereignhybridcompute.com'))` (line 40); `lightning_addresses` carries the mirrored `la_subdomain_check` (line 65 region) and `la_root_whitelist` (is_imported bypass only).
- Consequence: a bare row (`subdomain_prefix` NULL, `root_domain` = a human-bare-listed root such as dynastic.me) violates all four constraints. This is why `register-identity.ts` was deliberately NOT changed in Phase 1 — a half-path inserting rows the database would reject was judged worse than no change.

## Queued items (each requires a fresh founder go; NOT authorized by this record)

(a) **One SQL migration relaxing migration-004's four constraints** — `nip05_subdomain_check`, `nip05_root_domain_whitelist`, `la_subdomain_check`, `la_root_whitelist` — to admit bare rows (`subdomain_prefix` NULL) on human-bare-listed roots while keeping the my/our/agent vocabulary and the default-root guards for prefixed rows. Application is founder-only per the standing manual-application rule (founder-only, one file at a time, no automatic application — see `docs/DEPLOYMENT.md` §3.2); the migration draft would carry the same draft-for-review discipline as 015 until the founder lifts it.

(b) **The minimal `register-identity.ts` change admitting bare/human identities AFTER the migration lands** — validation accepts two-part domains on human-bare-listed roots; explicit `.is('subdomain_prefix', null)` branching at the query/insert sites that consume `subdomain_prefix` (rotate/update/dedupe/insert/lightning paths reviewed during Phase 1); response strings rendered as `username@root.tld` for the bare class. Sequenced strictly after (a): without the migration the change would create insert failures, not functionality.

(c) **Resolver test coverage (Finding B, Low) plus the ROOT_REGEX alignment hardening (Finding C, info)** — Finding B: the Netlify resolver, the only server-reachable changed surface, has zero test coverage (its local `parseNip05` is unexported; exporting it for tests is the named approach). Finding C: the resolver's bare-list parse (`split(',') → trim → lowercase → filter(Boolean)`) lacks the client's `ROOT_REGEX` validation; non-exploitable as judged by the Phase 1 security review, aligned whenever the resolver is next touched — fold it into the same package so it is not lost.

## Boundary statements

- Nothing in this record authorizes SQL execution, deployment, DNS, or code changes to items (a)–(c).
- Push remained and remains a separate founder decision; nothing was pushed in this round.
- The standing credential boundary applies to any future execution: no agent reads `.env`, `auth.json`, or any credential value.

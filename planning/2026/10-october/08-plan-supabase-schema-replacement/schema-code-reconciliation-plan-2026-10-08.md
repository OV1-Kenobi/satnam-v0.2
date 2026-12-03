---
type: plan
date: 2026-10-08
project: satnam-v0.2
status: awaiting-founder-approval
tags: [schema-code-reconciliation, issuer-registry, username-reservations, protected-surface, netlify-functions, satnam-v0.2]
---

# WP-EL-SCHEMA-REVISION-01 — Code-Reconciliation Change Plan: The Two Surviving Code/Schema Mismatches

Prepared by the Engineering Lead, 2026-10-08. This is a plan for your review and approval. It executes nothing. No database was contacted, no credential was opened or handled, no `.env` was opened, no code or migration was written or edited, and no commit or push was made. Every factual claim cites a file I read in full this session or is labelled as something still to be verified.

This is the second deliverable of Work Package `WP-EL-SCHEMA-REVISION-01`. Its companion is `C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\10-october\08-plan-supabase-schema-replacement\supabase-schema-replacement-plan-v2-2026-10-08.md` (the greenfield apply plan). Its checkpoint is `C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\10-october\08-plan-supabase-schema-replacement\checkpoint-engineering-lead-revision-2026-10-08.md`.

Repository under review: `C:\Users\ov1kn\Documents\satnam-v0.2`, branch `master`, commit `e31bd39515e37fcd7791c5d125572da2e8e47909` (confirmed by git reads this session).

---

## 1. Why these two mismatches survive greenfield, and what that means

Going greenfield removes the legacy database, so there is no data to preserve and no drop-versus-additive question. It does **not** reconcile the shipped code with the committed migration DDL. The two mismatches below are properties of the code against the eleven committed SQL files, so they are reproduced exactly by applying `001`–`011` to a brand-new empty project.

Both were confirmed by the independent security review of 2026-10-08 (findings F-01 and F-02) and re-confirmed by me at the code-path level this session. The security verdict's conditions C1 (the `issuer_registry` mismatch) and C2 (the `register-identity` reservation mismatch) require each to be reconciled or explicitly risk-accepted in writing before any live apply. Nothing in the greenfield decision discharges either condition.

The recommended fix is different for the two, and the reasoning is the point: in the first case the **schema** is wrong relative to the code, so the fix is a schema-side reconciling migration; in the second case the **code** is wrong relative to the schema, so the fix is a code change. Section 2 and section 3 state each mismatch precisely; sections 4 and 5 give the reasoning and the recommendation; section 6 gives the bounded allow-list, acceptance criteria, functional verification, and rollback; section 7 states the change-group and authorisation requirements; section 8 covers the capability-cap implications.

In one line: **F-01 (`issuer_registry`) is fixed by a new reconciling migration `012`; F-02 (`username_reservations`) is fixed by a code change to `register-identity.ts`.**

---

## 2. Mismatch F-01, stated precisely with file and line evidence

The schema side is `C:\Users\ov1kn\Documents\satnam-v0.2\database\migrations\002_groups_agents_whitelist.sql`, lines 149–159. It creates `issuer_registry` with these columns: `id` (uuid, primary key), `issuer_pubkey` (text, NOT NULL, UNIQUE, constrained to 64 hex characters), `name` (text, NOT NULL), `type` (text, NOT NULL, constrained to `cashu_mint`, `lnbits`, or `other`), `base_url` (text, NOT NULL, constrained to an https URL), `is_active` (boolean, NOT NULL, default true), `added_by_pubkey` (text, NOT NULL, constrained to 64 hex characters), `created_at`, and `updated_at`. The same file adds the index `idx_ir_active` (line 161), the trigger `ir_updated_at` (line 162), and the row-level-security policies `ir_public_read` and `ir_service_write` (lines 195–197).

The code side is `C:\Users\ov1kn\Documents\satnam-v0.2\netlify\functions\issuer-registry.ts`. On the public GET path it reads the table at lines 142–147: it selects `pubkey, name, about, capabilities, credential_types, metadata, created_at, updated_at`, filters on `.eq('pubkey', pubkey.toLowerCase())` at line 145, and filters on `.eq('is_active', true)` at line 146. On the NIP-98-authenticated POST path it upserts at lines 298–312, writing `pubkey`, `name`, `about`, `capabilities`, `credential_types`, `metadata`, `is_active`, and `updated_at`, with `{ onConflict: 'pubkey' }` at line 311.

The two column sets do not intersect on the key column at all. The code's key is `pubkey`; the DDL's key is `issuer_pubkey`. The mismatch is worse than a single renamed column, and this matters for the fix: even if the key column were reconciled, the code's upsert supplies only `pubkey`, `name`, `about`, `capabilities`, `credential_types`, `metadata`, `is_active`, and `updated_at`, so it would still violate the DDL's NOT NULL columns `type`, `base_url`, and `added_by_pubkey`, none of which the code ever provides. And the DDL's shape models a different concept from the code's — the DDL is an administrator-curated allowlist of mints and issuers (an enumerated `type`, a `base_url`, and an `added_by_pubkey` recording who added the row), whereas the code implements a self-published capability registry where the authenticated caller registers its own pubkey, capabilities, credential types, and metadata. `added_by_pubkey` is never written anywhere in the shipped code.

The consequence on a correctly applied `001`–`011` database is therefore two failures, not one. The GET's filter on the non-existent `pubkey` column makes PostgREST return an error, which the code logs and turns into HTTP 500 at lines 149–152. The POST's upsert against a conflict target that does not exist (there is no unique constraint on a `pubkey` column) makes PostgREST return an error, which the code turns into HTTP 500 at lines 314–317. Neither failure is visible to a schema-shape verification that only checks whether `issuer_registry` exists with twenty-two-table completeness — the table can exist with the wrong shape and all twelve structural assertions of the companion plan could still pass.

One provenance note that supports the recommended direction: the stale SQL block in `C:\Users\ov1kn\Documents\satnam-v0.2\docs\DEPLOYMENT.md` §3.2 is recorded by the security verdict (lines 131–142) as creating the **code** shape of this table, not the migration shape. That is the likely origin of the divergence — the function was written against the older hand-applied block, and migration `002` was written independently with a different model for the same table name.

---

## 3. Mismatch F-02, stated precisely with file and line evidence

The schema side is `C:\Users\ov1kn\Documents\satnam-v0.2\database\migrations\001_v2_schema.sql`, lines 140–145. It creates `username_reservations` with these columns: `username` (text, primary key), `reserved_by_pubkey` (text, NOT NULL, with the comment "hex-encoded Nostr pubkey of claimant"), `reserved_at`, and `expires_at` (defaulted to fifteen minutes after `reserved_at`). The same file constrains `reserved_by_pubkey` to 64 hex characters as `ur_pubkey_hex_format` (lines 148–150) and indexes it as `idx_ur_pubkey` (lines 162–163), and it constrains `expires_at > reserved_at` as `ur_expiry_after_reservation` (lines 153–155). There is no `pubkey` column, and no later migration adds one. The table's stated purpose (lines 136–138) is a short-lived registration lock, and the name `reserved_by_pubkey` is the deliberate, documented, self-describing choice.

The code side is `C:\Users\ov1kn\Documents\satnam-v0.2\netlify\functions\register-identity.ts`, in the registration path. At lines 1338–1343 it issues `select('pubkey, expires_at')` against `username_reservations`, filtered on the username and on `expires_at` being in the future. At lines 1345–1348 it checks the error and, if there is one, logs it and returns `errorResponse(500, 'Internal server error', ...)`. At line 1350, if a reservation row were returned, it compares `reservation.pubkey !== pubkey`.

Because `pubkey` does not exist in the target schema, PostgREST returns an unknown-column error on the select at line 1338; the code assigns it to `resCheckErr`; and line 1345–1348 returns HTTP 500. The registration path fails closed before the insert at line 1355. This is not a benign no-op and not an unreachable branch in the sense the earlier inventory used — the branch is unreachable precisely because the query above it errors and the function returns before reaching it. (The second latent defect sits in the same block: line 1350 reads `reservation.pubkey`, so a fix that renamed only the selected column and not the compared field would leave the comparison reading `undefined`.)

Two further facts sharpen the diagnosis. First, this is specific to `register-identity.ts`: `C:\Users\ov1kn\Documents\satnam-v0.2\netlify\functions\check-username.ts` reads the same table at lines 213–218 selecting only `username` and `expires_at`, both of which exist, so `check-username.ts` works correctly against the target schema. Second, no shipped function ever inserts into `username_reservations` — `register-identity.ts` only selects (line 1338) and deletes (lines 1403–1406), and `check-username.ts` only selects (line 213) — so the table is write-dead and its rows can never exist under the shipped code. Uniqueness of a claimed name therefore currently rests on the `23505` unique-violation catch at lines 1366–1368, exactly as the earlier inventory said; the correction is that the reservation *read* is not harmless but fatal.

The consequence on a correctly applied `001`–`011` database is that every registration that reaches line 1338 returns HTTP 500. This is the sharpest go-live blocker in the repository, because registration is the front door; and, exactly as with F-01, a shape verification that confirmed `username_reservations` has `reserved_by_pubkey` and not `pubkey` would **pass** while the registration path is broken.

One provenance note that supports the recommended direction: the stale `docs/DEPLOYMENT.md` §3.2 block is recorded by the security verdict (line 124) as defining `username_reservations.pubkey`. The code's `pubkey` is the legacy name; the schema's `reserved_by_pubkey` is the deliberate name.

---

## 4. F-01 — the two fix options, and the recommendation

**Option A — a reconciling migration (schema-side).** Add `C:\Users\ov1kn\Documents\satnam-v0.2\database\migrations\012_issuer_registry_reconciliation.sql`, which alters `issuer_registry` into the shape the shipped function actually uses: a `pubkey` column (text, unique, 64-hex constrained) replacing `issuer_pubkey` as the key, plus `about` (text), `capabilities` (array of text), `credential_types` (array of text), and `metadata` (JSON), keeping the existing `name`, `is_active`, `created_at`, and `updated_at`; and dropping the DDL columns the code never uses (`type`, `base_url`, `added_by_pubkey`) together with their NOT NULL constraints and the `issuer_pubkey` unique constraint and hex check.

**Option B — a code change (function-side).** Rewrite `C:\Users\ov1kn\Documents\satnam-v0.2\netlify\functions\issuer-registry.ts` so that it reads and writes the migration `002` shape: key on `issuer_pubkey`, and supply `type` (one of the three enumerated values), `base_url`, and `added_by_pubkey` in the upsert.

**Recommendation: Option A, the reconciling migration.** The reasoning is about which side is the true source of truth, and here it is the **code**.

The shipped function is the table's only writer and its only reader, across all eight functions and three helpers I read. Its GET contract — returning `name`, `about`, `capabilities`, `credential_types`, and `metadata` for a registered issuer — is a public response contract documented in the function's own header, and Option B would destroy it. The function's POST semantics — a NIP-98-authenticated caller registering *its own* pubkey and capabilities — are self-registration; the DDL's `added_by_pubkey` implies third-party administration, a model no shipped code implements and which the endpoint's contract contradicts. The DDL's `type` enum (`cashu_mint`, `lnbits`, `other`) and `base_url` have no counterpart in the endpoint's request or response, and the code validates `capabilities` as a non-empty array of short strings and `metadata` as a string-to-string map — the DDL has no column for either.

Choosing Option B would therefore mean rewriting a shipped, reviewed, public-facing function to fit a data model nothing else uses, in order to preserve three columns that no code reads and one of which (`added_by_pubkey`) the flow cannot populate at all. Choosing Option A means correcting the DDL to the model the application actually implements, on an empty database where the change is free. Greenfield makes this clean: `issuer_registry` will have zero rows, so reshaping it loses nothing and requires no data migration.

Two implementation cautions for Option A. First, the exact column types must be taken from the code's actual request and response payloads rather than guessed; `metadata` must hold a JSON object (the code builds a string-to-string map) and `capabilities`/`credential_types` must hold arrays of text. The stale block at `C:\Users\ov1kn\Documents\satnam-v0.2\docs\DEPLOYMENT.md` §3.2, which the security verdict cites as creating the code shape, should be read in full by the implementer to confirm the widths and types the code was written against, and I did not read it in this Work Package because it is outside the authorised input list. This is `[REQUIRES VERIFICATION]` and is named as the implementer's first step. Second, `012` should preserve the table-level row-level-security policies (`ir_public_read`, `ir_service_write`), the `idx_ir_active` index, and the `ir_updated_at` trigger, because those are table-level and unaffected by the column change; if the companion plan's condition C3 is resolved toward service-only read, then dropping `ir_public_read` is the natural place to do it, but that is a separate founder decision and is not assumed here.

---

## 5. F-02 — the two fix options, and the recommendation

**Option A — a reconciling migration (schema-side).** Add a migration that renames `username_reservations.reserved_by_pubkey` to `pubkey`, or adds a `pubkey` column. This makes the schema match the code's select at line 1338.

**Option B — a code change (function-side).** Change the select at `C:\Users\ov1kn\Documents\satnam-v0.2\netlify\functions\register-identity.ts` line 1340 from `select('pubkey, expires_at')` to `select('reserved_by_pubkey, expires_at')`, and change the comparison at line 1350 from `reservation.pubkey !== pubkey` to `reservation.reserved_by_pubkey !== pubkey`. Change nothing else.

**Recommendation: Option B, the code change.** The reasoning is again about the true source of truth, and here it is the **schema** — the opposite of F-01, and deliberately so.

The schema's name `reserved_by_pubkey` is the deliberate, documented, self-describing choice: migration `001`'s own comment (lines 136–138) defines it as "the hex pubkey of the user claiming the username", and the name is bound into the `ur_pubkey_hex_format` CHECK constraint (lines 148–150) and the `idx_ur_pubkey` index (lines 162–163). The second shipped consumer of the same table, `check-username.ts`, already reads it correctly. The code's `pubkey` is a legacy name that matches the stale `docs/DEPLOYMENT.md` block, not the committed schema.

Choosing Option A would rename a correct, documented schema column to match a buggy reader — enshrining the legacy name, contradicting the table's own comment, forcing edits to the CHECK constraint and the index, and leaving `reserved_by_pubkey`'s clear meaning replaced by an ambiguous `pubkey`. Choosing Option B corrects the single drifted consumer, leaves the schema as designed, and matches the second consumer that already works.

The functional outcome of Option B, stated so it is not a surprise: because nothing writes rows into `username_reservations`, the corrected select returns no rows, so `reservation` is null and the check passes through to the insert at line 1355; uniqueness continues to rest on the `23505` catch at lines 1366–1368, which is the existing intended design. In other words, the fix converts a hard 500 that blocks all registration into a valid no-op check, and it neither activates nor retires the reservation mechanism. Whether to *activate* that mechanism (add an insert path so reservations actually function) or to *retire* the table is a separate founder-gated question, carried from the inventory's RV1 and from the machine-independent candidate list in `wp-eval4-nip-minimal-placement.md` §2.4; this plan does not decide it and does not expand into it.

**Rejected third option (recorded so it is not silently rediscovered):** adding a `pubkey` column alongside `reserved_by_pubkey`. That duplicates the same meaning in two columns, guarantees a future divergence between them, and is rejected on the single-source-of-truth rule.

---

## 6. Bounded allow-list, acceptance criteria, functional verification, and rollback

### 6.1 The exact file allow-list

For F-01, the only file permitted is a **new** file: `C:\Users\ov1kn\Documents\satnam-v0.2\database\migrations\012_issuer_registry_reconciliation.sql`. It is created as a new file and never by editing `001`–`011`, which stay frozen as the reviewed corpus.

For F-02, the only file permitted is an **edit** to `C:\Users\ov1kn\Documents\satnam-v0.2\netlify\functions\register-identity.ts`, and within that file only the reservation-check block at lines 1337–1352. Nothing else in that large monolith is touched: the six preserved actions and the shared preamble stay exactly as they are.

Evidence files for this change-group go under `C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\10-october\08-plan-supabase-schema-replacement\`.

Explicitly OUTSIDE the allow-list and not to be touched: migrations `001` through `011`; `C:\Users\ov1kn\Documents\satnam-v0.2\netlify.toml`; `C:\Users\ov1kn\Documents\satnam-v0.2\package.json`; `C:\Users\ov1kn\Documents\satnam-v0.2\.github\workflows\ci.yml`; anything under `src\`; the other seven `netlify\functions\` files; the three `_lib\` files; `.env` or any credential file; `C:\Users\ov1kn\Documents\satnam-v0.2\docs\DEPLOYMENT.md` (its own separate change-group, per the companion plan's section 13); and the satnamd tree at `C:\Users\ov1kn\satnamd`.

### 6.2 Preserve artifact, created before the edit

For the code edit, the preserve artifact is a `.bak-*` copy of `C:\Users\ov1kn\Documents\satnam-v0.2\netlify\functions\register-identity.ts` created **before** the first edit, following the standing preserve-before-delete rule and the backup policy. Note that a prior backup already exists in that directory as `register-identity.ts.bak-cfui-2026-09-29`; I confirmed by git read that it is **untracked** (it is not in git), which is consistent with the backup policy that backups never enter git. The keep-N-equals-two rule applies, so the oldest of the two may be pruned once the new change is pushed and the backup it protects is no longer needed.

For the migration `012`, no preserve artifact is required, because the schema being changed has zero rows and `001` and `002` are not edited; the migration file itself plus its rehearsal output are the record. The project-level preserve consideration (a `pg_dump`) applies only once the project holds data, per the companion plan's section 11.

### 6.3 Acceptance criteria

For F-01, on a clean `001`–`011` project with `012` applied: the `issuer_registry` columns are exactly the reconciled set (`pubkey` unique and 64-hex constrained; `name`; `about`; `capabilities`; `credential_types`; `metadata`; `is_active`; `created_at`; `updated_at`), and the DDL-only columns `type`, `base_url`, and `added_by_pubkey` are gone. It fails if any of the code's columns is absent, if any DDL-only column remains, or if the row-level-security policies on the table were lost.

For F-01, functionally: a GET of `issuer-registry` with a registered pubkey returns HTTP 200 with the issuer's `name` and `about` and its `capabilities`, `credential_types`, and `metadata` values; a POST with a valid NIP-98 header returns HTTP 200 with `{"registered":true,"pubkey":"<hex>"}`, and a second POST for the same pubkey updates the existing row rather than erroring. It fails if either returns HTTP 500 or if the returned fields are wrong.

For F-02, functionally: a `register` POST with a fresh username and a valid NIP-98 header returns HTTP 201 with a `nip05` value and writes one `nip05_identifiers` row; the reservation select issues no error; a second registration of the same username on the same categoriser returns HTTP 409; and a registration race still returns HTTP 409 through the `23505` catch. It fails if any registration returns HTTP 500.

For both, structurally: `012` is forward-only, wrapped in its own `BEGIN`/`COMMIT` like the rest of the corpus, and uses `IF EXISTS`/`IF NOT EXISTS` guards on its drops and adds so that a rehearsal re-run is safe; the S1 invariant holds (no key-material column is introduced); and no new function file and no new dependency appears (section 8).

### 6.4 Functional verification for each fix

The verification is the companion plan's section-3 smoke test, specifically the `issuer-registry` entries (item 5 of that inventory) for F-01, and the `register` action assertion (item 4 of that inventory) for F-02. The verification must run against the role-faithful rehearsal environment, because only an environment with PostgREST in front of the schema reproduces the failure modes these fixes address. The captured outputs are the evidence: the GET response, the POST response, and the registration response, each showing the HTTP status before and after the fix, so the change is demonstrated to have turned a 500 into a success rather than merely re-shaped a table.

### 6.5 Rollback

For F-01, the reverse of `012` is to drop the added columns (`pubkey` and its constraint and index, `about`, `capabilities`, `credential_types`, `metadata`) and restore the `002` columns (`issuer_pubkey` with its unique constraint and hex check, `type` with its enum check, `base_url` with its https check, and `added_by_pubkey` with its hex check). Because the greenfield table has zero rows, no data can be lost and the restore is structural only; the reverse statements must nonetheless be proven in the rehearsal before they are needed. If the project is still empty, the cheaper and more certain rollback is to rebuild the empty project and re-apply, exactly as the companion plan's section 11 states.

For F-02, the rollback is either `git revert` of the single commit that carries the edit, or restoration from the `.bak-*` preserve artifact created before the edit. Because the change is a two-token correction inside one block, the revert is trivially safe.

---

## 7. This is a CODE change-group, and it stops at the protected surface

This is a code change-group, not a planning artefact. It **stops at the protected surface**: producing this plan grants no authority to write `012`, to edit `register-identity.ts`, to run anything, or to touch any database. Implementation requires your explicit authorisation in the task that orders it.

Both fixes are additionally **security-sensitive** under the engineering role rules. Reconciling a database schema is a schema change (a listed security trigger), and F-02 edits a NIP-98-authenticated write endpoint that is the registration front door (auth and write-path surface). Both therefore keep the full flow: **change plan (this document) → Security Agent plan review → Implementation Agent → Test & QA Agent → Security Agent re-review → founder deployment authorisation before any live apply.** Existing founder gates are unchanged; nothing in this plan waives a review or accepts risk on your behalf. The Bug-Repair Loop's fix-plan gate is satisfied by this document (a verified defect record exists for each mismatch, and this is the smallest safe fix for each), and the security-sensitive routing keeps the Change-plan-plus-Security-review-plus-founder-decision flow.

Sequencing and merge order, because the two fixes touch different artefacts: F-01 writes a new file under `database/migrations/`; F-02 edits an existing file under `netlify/functions/`. They do not overlap and may be reviewed together, but if the founder authorises only one, F-02 should go first — registration is the front door, and a working registration path on a schema with a broken issuer table degrades one endpoint, whereas the reverse blocks all signups.

Deletion disposition for this change-group: none. It deletes, removes, hides, or quarantines nothing. It creates one new migration file and corrects one code block. `001`–`011` and all other files survive untouched.

---

## 8. Capability-cap implications (S9 and S8)

The repository enforces two standing caps, both defined in `C:\Users\ov1kn\Documents\satnam-v0.2\scripts\check-invariants.mjs`: S9 caps the deployable Netlify function count at eight (lines 253–262), and S8 caps the production dependency count at twenty-two (lines 237–250). Neither recommended fix spends either cap, and here is the confirmation for each.

**S9 — the eight-function ceiling is exactly full, and neither fix adds a function.** I established the current count by direct enumeration this session rather than by relying on the checker: `C:\Users\ov1kn\Documents\satnam-v0.2\netlify\functions\` holds exactly eight deployable TypeScript files (`check-username.ts`, `issuer-registry.ts`, `nip05-resolver.ts`, `nwc-proxy.ts`, `register-identity.ts`, `simpleproof-anchor.ts`, `unified-comms.ts`, `well-known-agent.ts`) plus three helpers under `_lib\`. F-01's file is a `.sql` file under `database/migrations/`, which is outside `netlify/functions` entirely, so it cannot affect S9. F-02 edits one of the eight existing functions in place, so the count stays at eight. The cap implication is a constraint on the *solution space* rather than a cost: because the ceiling is full, no fix may be implemented as a new function file — a hypothetical "issuer-registry-reconcile" function is rejected on that ground — and both recommended fixes are therefore cap-safe by construction.

One important caveat on citing S9 as evidence, carried from the companion plan's section 6: the checker's S9 can pass **vacuously on Windows**. The `countFiles` helper (lines 88–102) shells out to `find` and returns `0` on any error, including `find` being unavailable, and `0 ≤ 8` passes. So the "eight and full" claim must be established by direct enumeration as above, and must not be rested on `check-invariants.mjs` exiting zero on a Windows host. (The `.bak-*` file that sits in that directory is untracked and is not counted by S9, because its filename does not end in `.ts`; it is a backup-policy artefact, not a function.)

**S8 — the twenty-two-dependency ceiling has one slot free, and neither fix spends it.** I read `C:\Users\ov1kn\Documents\satnam-v0.2\package.json` this session: the `dependencies` block lists twenty-one production dependencies, so the ceiling of twenty-two leaves exactly one unused slot. F-01 is a SQL file and introduces no dependency. F-02's code change uses the `@supabase/supabase-js` client that is already a dependency (line 29 of `package.json`) and adds nothing new. Neither fix therefore touches the dependency count, and the single remaining slot stays unspent. This matters because the slot is scarce — the `wp-eval4-nip-minimal-placement.md` assessment records that an ACP adapter would consume the last slot — so a fix that needed a new package would have been a founder-level trade-off; neither recommended fix does. (S8 reads `package.json` directly rather than shelling out, so it is not subject to the Windows vacuity problem; and as with S9, a CI pass is only evidence if the CI job actually ran.)

Net cap position: **S9 unaffected (still 8/8, no new function, both fixes cap-safe); S8 unaffected (still 21/22, one slot free, no new dependency).**

---

## Required Output Format

**Objective.** Produce the bounded code-reconciliation change plan for the two confirmed code-versus-schema mismatches that survive the greenfield Supabase decision — the `issuer_registry` column disjointness (F-01) and the `register-identity` reservation-column mismatch (F-02) — for founder review, executing nothing.

**Inputs used.** The founder decision record of 2026-10-08; the security verdict of 2026-10-08 (findings F-01 and F-02 and conditions C1 and C2, plus the provenance evidence in F-01 for the stale `docs/DEPLOYMENT.md` block); all eleven migrations `001`–`011` (read in full); `C:\Users\ov1kn\Documents\satnam-v0.2\netlify\functions\issuer-registry.ts` and `C:\Users\ov1kn\Documents\satnam-v0.2\netlify\functions\register-identity.ts` (read in full); `check-username.ts` and the other shipped functions and `_lib` helpers (read in full); `wp-eval1-data-inventory.md` and `wp-eval4-nip-minimal-placement.md` (read in full); `scripts/check-invariants.mjs` and `package.json` (read in full); and git reads (HEAD, branch, tracked-file listings). I did not read `docs/DEPLOYMENT.md` in this Work Package, and the plan names it as the implementer's required first read.

**What I found, drafted, or changed.** F-01 is a deeper mismatch than a renamed key: the shipped `issuer-registry.ts` uses `pubkey`, `about`, `capabilities`, `credential_types`, and `metadata`, and never supplies the DDL's NOT NULL `type`, `base_url`, or `added_by_pubkey`, so the recommended fix is a schema-side reconciling migration (`012`) — the code, as the table's only writer and reader and as the source of the public response contract, is the truth for this table. F-02 is the opposite: the schema's `reserved_by_pubkey` is the deliberate documented name and `check-username.ts` already reads it correctly, so the recommended fix is a code change to `register-identity.ts` (the select at line 1340 and the comparison at line 1350); the schema is the truth here, and the table is write-dead so the corrected check becomes a valid no-op while uniqueness rests on the existing `23505` catch. Both fixes are cap-safe: S9 is full at eight functions but neither fix adds one, and S8 is 21/22 but neither fix adds a dependency. This document is new; no code, migration, config, or tracked file was changed.

**Assumptions and conflicts.** Assumption: the code and migrations I read are the artefact at commit `e31bd39` on `master`, confirmed by git reads. Conflict surfaced, not silently reconciled: the code's shapes agree with the stale `docs/DEPLOYMENT.md` §3.2 block rather than with the committed migrations, which is the likely origin of both mismatches and is why the reconcile direction is decided per-mismatch rather than uniformly. Carried, not resolved: whether to activate or retire the reservation mechanism (inventory RV1) is a separate founder question this plan does not decide.

**Claims requiring verification.** The exact column types for the reconciled `issuer_registry` (particularly that `metadata` holds a JSON object and `capabilities`/`credential_types` hold text arrays), to be taken from the code's payloads and the legacy block at `docs/DEPLOYMENT.md` §3.2 by the implementer; and the empirical PostgREST error and HTTP status produced by both mismatches, to be captured in the role-faithful rehearsal before and after each fix.

**Risks, blockers, dependencies.** Blockers: both mismatches break shipped functionality on a correctly applied schema, and F-02 blocks all registration. Dependencies: the fixes presuppose the schema has been applied (or is about to be), and the verification depends on the role-faithful rehearsal from the companion plan. Risk if the fixes are implemented as a new function file (F-01) they would breach the full S9 cap; if F-02's fix changes only the selected column and not the compared field, the comparison would read `undefined`. Both are prevented by the acceptance criteria in section 6.

**Recommended next action.** Approve this change plan; run the Security Agent plan review; then authorise Implementation, QA, and Security re-review in the standard order. Authorise F-02 first if only one is taken, because registration is the front door. Do not apply either to a live project until both are reconciled or explicitly risk-accepted in writing, per conditions C1 and C2.

**Founder approval required: Yes** — for this change plan, for the Security plan review, for implementation of `012` and the `register-identity.ts` edit, and for any live apply. This document itself required no execution authority to produce.

---
type: review
date: 2026-10-22
project: satnam
status: complete
tags:
  - security-review
  - migrations
  - nfc-issuer
  - frost-mfa
  - schema-readiness
  - card-gated-signing
---

# Review — Readiness of Migrations 008 and 009

**Reviewer:** Security Agent (independent gate)
**Checkpoint:** `C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\10-october\22-plan-bot-mother-lineage-expiry-build\checkpoint-security-008-009-2026-10-21.md`
**This artifact:** `C:\Users\ov1kn\Documents\satnam-v0.2\planning\2026\10-october\22-plan-bot-mother-lineage-expiry-build\25-review-migrations-008-009-readiness.md`

## 1. What this review is, and what it is not

This is a read-only review of two migration files that have never been exercised. It answers the three questions the `DRAFT FOR REVIEW ONLY` banner asks: has the schema been checked against its consumers, has it been checked for security, and is it safe to apply. It does not apply anything, does not lift anything, and does not modify the migrations.

Two limits bound everything below and are stated once rather than repeated in every finding.

The first limit is that **no database was available to this session.** Every SQL claim in this document is a reading of DDL text. Where I describe PostgreSQL behaviour — that `DROP POLICY` requires its table to exist, that a malformed value cast to `uuid` raises — that is a reading of the documented grammar, not an observed execution. Nothing here has been run, and I make no claim that the corpus applies cleanly to a real Postgres. That claim belongs to the apply step, in a disposable copy, with output recorded.

The second limit is that **these two tables have no consumers at all.** I searched for them and found none, in either repository. That is not a gap in my search; it is the central finding. Section 4 records exactly how I searched and what I could not find, because a negative result is only worth as much as the method behind it.

The review continues the `SEC-G2-BM-nn` finding series used across the five prior gates in this change-group. The highest identifier in use before this review is `SEC-G2-BM-58`, recorded in `19-security-implementation-verdict.md`; new findings therefore begin at `SEC-G2-BM-59`.

## 2. Bottom line

**Migration 008 — READY WITH CONDITIONS.**

The file creates three empty tables and contains no key material. It is safe to apply, provided it is never applied without `013` in the same pass, and provided six named shape defects are corrected — either by editing `008` now, while nothing has been applied anywhere, or by a numbered follow-on migration that the founder knowingly accepts as debt. The defects are real but none is reachable today, because nothing reads or writes the tables.

**Migration 009 — READY WITH CONDITIONS.**

The file creates one empty table, holds no share material and no PIN verifier, and its constraints are already re-run safe. It depends correctly on `008`. But two of its constraints encode the wrong security invariants for precisely the table that is meant to become the card gate, and they are one-line fixes in a file that has never been applied.

**Can the founder lift both banners?** Yes — with the conditions in Section 14 attached and recorded. Neither file is blocked. Neither file is clean. The honest summary is that both are *applicable* and neither is *proven*: they have been checked against a PRD, not against code, because there is no code to check them against yet.

The single most important operational condition is this: **`008` must not be applied without `013` in the same window.** `008` creates public-read policies on `nfc_issuer` and `nfc_cards`. `013` removes them. If the greenfield apply stops between `011` and `013`, two tables of card inventory — including owner pubkeys and group ids — are readable by anyone holding the anon key, which is a public client credential.

## 3. Evidence basis

Read in full, in the order the task directed: `008`, `009`, `001`, `002`, `013`, `007`, `010`, `docs/DEPLOYMENT.md` (migration section, lines 1 to 130), then the consuming code.

On the daemon side: `satnamd/src/lib/nfcIssuer.ts`, `satnamd/src/lib/nfc/verifier.ts`, `satnamd/src/lib/vault/pinGate.ts`, `satnamd/src/lib/auth/pinVerifier.ts`, plus `satnamd/src/index.ts` lines 430 to 609 (the issuer route mounts), `satnamd/src/lib/registrar.ts`, `satnamd/src/lib/vault/storage.ts`, and `satnamd/src/lib/vault/index.ts`.

On the client side: `src/lib/nfc/ntag424.ts`, `pin-gate.ts`, `card-authorization.ts`, `card-counter.ts`, and all six files in `src/lib/frost/` plus `src/hooks/useFrost.tsx`.

Also read because they bear directly on the verdict: `012_issuer_registry_reconciliation.sql` (the defect class the task names), `011_bot_audit_log.sql` and `007_shared_rate_limiting.sql` (REVOKE precedent), `003` and `004` (to test `013`'s claim about which policies survive), and `planning/2026/09-september/28-plan-n424-mfa-lnbits-removal/wp0a-migration-drafts/wp0a-migration-review.md` (the only prior review of these two files, which I credit accurately below).

Tools: file reads and text search only. No scanner was run, because there is no executable artifact to scan — these are two SQL files with no build step and no test harness. No database client was invoked. No process was spawned.

**Prior review, credited.** `wp0a-migration-review.md` (2026-09-28) reviewed the two `0xx` drafts against PRD §4.2 and found exact column fidelity. That review is accurate on its own terms and explicitly limits itself: "No columns added beyond PRD definitions", "Static review only", and its section 5 states the atomic counter pattern is "specified for backend use, not executed here". So the founder's premise stands — these files have been checked for *PRD conformance* and for nothing else. No one has checked them against code, for security, or for applyability. That is what this document does.

## 4. Consumer map

This is the answer to "does the DDL match what the code reads and writes". The answer is that it matches nothing, because nothing consumes it. Here is the evidence, table by table, and then the method.

**`nfc_issuer`** (created by `008`, lines 35 to 39). No consumers found. No `supabase.from('nfc_issuer')`, no literal reference anywhere in `satnam-v0.2/src`, `satnam-v0.2/netlify`, `satnam-v0.2/scripts`, or anywhere in `satnamd`. The daemon does have a route that produces an issuer identity — `POST /nfc/issuer/init` at `satnamd/src/index.ts:441` — and its response `{ ok, id, pubkey, ver }` at line 456 looks exactly like a mirror row. It is not one. The route writes the issuer key to the local vault via `storeIssuerKey` and returns; it never touches Postgres. The shape of that response is nonetheless the most useful evidence in this review, and it is what produces findings 59 and 60.

**`nfc_cards`** (created by `008`, lines 48 to 58). No consumers found, same sweep. The daemon's per-card state — `{ lastCtr, version, state, uid }` — lives in a sealed local vault file, written at `satnamd/src/index.ts:501-504` and read at `satnamd/src/lib/vault/index.ts:143-155`. That record is the closest thing in the system to a row of `nfc_cards`, and it is not in the database.

**`nfc_backups`** (created by `008`, lines 74 to 78). No consumers found. `POST /nfc/backup/:id` at `satnamd/src/index.ts:582` stores `encBlob` to `IssuerPaths.backupPath(id)`, a local vault path. The daemon never writes this table.

**`frost_mfa_bindings`** (created by `009`). No consumers found. The FROST module is entirely vault-and-relay: `src/lib/frost/vault-storage.ts:8-9` states the invariant in terms — "No FROST key material ever touches localStorage, sessionStorage, IndexedDB directly, or Supabase." Nothing in `src/lib/frost/` or `src/hooks/useFrost.tsx` mentions a database, a table, or a card.

**Non-consumer references, which are the only references there are.** `013:45-46` and `013:56-57` drop policies on and revoke privileges from `nfc_issuer` and `nfc_cards`; that is the only repository object that depends on `008`'s existence. `009:33` is a foreign key to `nfc_cards(id)`, the only DDL dependency between the two files. `010:30-31` is a header comment naming the two files as convention sources, with no dependency. `DEPLOYMENT.md:99` declares that the tables exist. Nothing else in either repository names any of the four tables.

**The controlling contrast.** `010` and `011` are consumer-backed. Extracting every `.from('...')` call across `satnam-v0.2/src` and `satnam-v0.2/netlify` yields nineteen tables in active use, including `nostr_identity_bindings`, `delegated_authority`, `role_grants`, `approval_policies`, `sign_event_audit`'s neighbours, and `spawn_events`. `008`'s and `009`'s four tables are not among them. That asymmetry explains the history: `010` and `011` have been read closely across five gates because code depends on them and defects would bite; `008` and `009` have waited because nothing depends on them and no defect can bite yet.

**How I searched, so the negative can be judged.** I extracted every Supabase table reference from the client and function trees with a regex over `.from(` and listed the distinct results. I then swept all four table names as literal strings across `satnam-v0.2/src`, `satnam-v0.2/netlify`, `satnam-v0.2/database`, `satnam-v0.2/scripts`, and the whole of `satnamd`, excluding `node_modules` and backup files. I separately confirmed that `satnamd` has no database client of any kind: no `supabase` entry in its `package.json`, and no `@supabase` or `pg` import anywhere under `satnamd/src`. An earlier repo-wide sweep that included the planning trees returned only planning documents and the migration files themselves — no code. So the negative is not "I did not happen to see one"; the client for these tables does not exist.

**What this means for the banner's first question.** It cannot be answered affirmatively, and that is itself the finding. The schema has not been checked against its consumers because it has none. It has been checked against the PRD's column list, which is a weaker test: a schema can mirror a spec perfectly and still be wrong relative to the code, which is exactly how `002` produced `issuer_registry` in a shape the shipped function could not use, and why `012` exists. `008` and `009` are the same class of risk approached from the other direction — not a table the code outgrew, but a table the code has not yet met.

## 5. Migration 008 — verdict

**READY WITH CONDITIONS.**

It is safe to apply. It is not yet fit to be relied on. Those are different statements and the founder should hold both.

## 6. Migration 008 — findings

**SEC-G2-BM-59 — Medium — `nfc_issuer.id` is declared `uuid`, but the only issuer identifier the system can produce is a text string that is not a UUID.**

`008:36` declares `id uuid PRIMARY KEY DEFAULT gen_random_uuid()`. At `satnamd/src/index.ts:453-454` the daemon computes `const pubkey = getRegistrarPubkey(); const id = \`nfc-issuer-${pubkey.slice(0, 16)}\`;` and returns it at line 456. `getRegistrarPubkey()` returns a 64-character lowercase hex public key (`satnamd/src/lib/registrar.ts:30`, where `pubkeyHex = getPublicKey(secBytes)`, and `:44-46`). So the issuer identifier is `nfc-issuer-` followed by sixteen hex characters — twenty-seven characters and two hyphens, not a UUID. Inserting that value into a `uuid` column raises, because a value that is not a UUID cannot be cast to one. The mirror therefore cannot be written without inventing a second identifier that the daemon never emits, and two identifiers for one object is how a reconciliation migration gets born. This is the same defect class as `002` to `012`: a column type the code will not round-trip.

**SEC-G2-BM-60 — Medium — `nfc_issuer` has no column for the issuer key version the daemon emits and depends on.**

The daemon returns `ver` as part of the issuer-init response (`index.ts:456`, `ver: stored.ver`), and the vault interface the verifier consumes returns it too: `loadIssuerKey(): Promise<{ ok: true; key: Uint8Array; ver: number }>` at `satnamd/src/lib/nfc/verifier.ts:26`. `008`'s table has `id`, `pubkey`, `created_at` and nothing else. There is therefore no way to record which issuer key version is current, and no way to record a rotation. A reader of the table cannot tell whether the `pubkey` it holds corresponds to the key the daemon is actually using. The daemon does support rotation in principle — `storeIssuerKey` returns a version, and the issuer-init route returns it — so this is a real omission, not a hypothetical one.

**SEC-G2-BM-61 — Medium — `nfc_cards.group_id` is `text` with no foreign key, while `groups.id` is `uuid`; the column the file documents as the tenant key cannot be joined to the tenant table and carries no referential integrity.**

`008:54` declares `group_id text,` with the comment "optional family/DAO group". `002:39-40` declares `groups.id UUID PRIMARY KEY DEFAULT gen_random_uuid()`. `010` — the ratified precedent in this same corpus — uses `group_id uuid NOT NULL REFERENCES groups(id) ON DELETE CASCADE` at lines 157, 219, 283 and 320. So `008` deviates from `010` on the tenant key in three ways at once: wrong type, no foreign key, and nullable where `010` is not.

Three consequences follow, and I separate what is certain from what is not. It is certain that the types differ, so any comparison or join between `nfc_cards.group_id` and `groups.id` requires an explicit cast. It is certain that a value that is not a UUID raises when cast, so a malformed `group_id` becomes a runtime error at query time rather than a rejected insert. It is certain that no foreign key exists, so a card may name a tenant that does not exist, and deleting a group leaves its cards pointing at nothing. I have not executed a query to observe the precise operator-resolution error, and I do not claim one.

The honest limit on severity: because the only policy on this table is service-only, tenant isolation today is enforced by "only `service_role` may read", not by `group_id` at all. There is no present isolation bypass. What there is, is a schema-locked trap. The type cannot be corrected later without another forward-only migration, and there is no down-path in this corpus. If a consumer is ever written against `group_id text`, it will either fail to join or perform an unchecked cast.

**SEC-G2-BM-62 — Medium — the card primary key is derived without `version`, yet the table declares `UNIQUE (uid, version)`; the two cannot both be satisfied by the wipe and re-provision flow the daemon already implements.**

This one is checkable against code and the file contradicts itself.

`008:49` documents the identifier as `PRF(IssuerKey, 0x2d003f7b || UID)[:16 hex]` — the derivation takes the issuer key and the UID, and no version. `satnamd/src/lib/nfcIssuer.ts` confirms it twice: `deriveCardId` at lines 34 to 37 computes `prfCmac(issuerKey, 0x2d003f7b || uid)` with no version input, and `deriveCardKeys` at line 29 computes the same `idRaw` while using `version` only for the card key. So `id` is a pure function of issuer key and UID.

Then `008:57` adds `UNIQUE (uid, version)`. That constraint only means something if multiple rows may exist for one `uid` at different versions. But such a row set is impossible, because both rows would carry the same `id` and collide on the primary key.

The daemon's actual flow settles which model is intended: `POST /nfc/wipe/:id` at `index.ts:548` reads the existing record, computes `newVersion = state.version + 1` at line 566, and writes **the same `id`** back with `version: newVersion`, `state: "reset"`, `lastCtr: 0` (lines 567 to 576). One row per card, version as a mutable field. Re-provision then updates it in place at lines 480 to 509, again keyed on the same derived `id`. So `UNIQUE (uid, version)` describes a model the system does not use and cannot use. An implementer who reads the constraint as an instruction and inserts a version-plus-one row will hit a primary key violation on the first wipe.

**SEC-G2-BM-63 — Low — `last_ctr` is nullable and has no lower bound.**

`008:55` declares `last_ctr int DEFAULT 0`. A default does not prevent an explicit `NULL`, and there is no `CHECK (last_ctr >= 0)`. The daemon's interface types the field as a number (`verifier.ts:27`, `lastCtr: number`), so a `NULL` is a runtime type lie. The practical effect is fail-closed rather than open: a comparison against `NULL` yields `NULL`, which matches no row, so a documented compare-and-set against a null floor would reject every tap on that card. That is a defect, not a vulnerability, and it is cheap to close with `NOT NULL`.

**SEC-G2-BM-64 — Medium — the table comment claims atomic backend counter enforcement that exists in no code path.**

`008:129` states: "Counter enforced monotonic via atomic UPDATE ... WHERE last_ctr < ... RETURNING (backend)." That sentence describes a control. The control does not exist.

The only compare-and-set in the tree is in the daemon's local vault, at `satnamd/src/lib/vault/storage.ts:159` — `if (lastCtr >= expectedNext) return { ok: false, reason: "stale" }` — operating on a sealed file, not on this table. The pattern `008` names appears elsewhere only as a sketch in `wp0a-migration-review.md` section 5, which says in terms: "This statement is NOT run in WP-0A; it is recorded here so the backend step has the exact compare-and-set shape." No writer, no function, no trigger, and no RPC implements it against `nfc_cards`.

I rate this Medium rather than Low because of what it does to a future reader. The replay-defence property is the one thing a counter table exists to provide. A comment that asserts the database enforces it is precisely the assurance that lets an implementer skip the application-side guard. The correct statement is that the database does not enforce monotonicity, cannot enforce it with a CHECK (the predicate is cross-row), and would need either a trigger or a compare-and-set in the writer. The comment should say so, or the control should be built.

**SEC-G2-BM-65 — Medium — no column in `008` carries a shape guard or an S1 guard; `nfc_issuer.pubkey`, `nfc_cards.uid`, `nfc_cards.owner_pubkey` and `nfc_cards.id` accept arbitrary text, including a pasted `nsec1…`.**

`008` defines no named constraints at all. The only checks are the inline `CHECK (state IN ('configured','reset'))` at line 52 and the inline `UNIQUE (uid, version)` at line 57.

Every other table in this corpus guards the same column classes. `001:36-38` guards pubkey shape with `CHECK (pubkey ~ '^[0-9a-f]{64}$')`. `002:48` does the same for `groups.created_by_pubkey`, and `:66-67` for member and inviter pubkeys. `010` goes further and adds an explicit key-material guard on a text column that should never hold a secret: `nib_nprofile_not_key_material`, `CHECK (nprofile IS NULL OR nprofile !~* 'nsec1')` at `010:182-184`, and the same shape for `delegation_token` at `010:252-254`.

`008` has neither. `nfc_issuer.pubkey text NOT NULL` accepts any string. `nfc_cards.owner_pubkey text` accepts any string. `nfc_cards.uid text NOT NULL` accepts any string, although the daemon validates exactly fourteen lowercase hex on the way in (`index.ts:464`, `!/^[0-9a-f]{14}$/.test(uid)`), so the constraint could be exact. `nfc_cards.id text` accepts any string although `deriveCardId` always produces sixteen lowercase hex.

The security consequence is specific rather than general. Before `013` runs, `nfc_cards` is publicly readable. A pasted `nsec1…` in `owner_pubkey` would therefore be stored and then published to anyone with the anon key. That window closes with `013`, but the missing `CHECK` does not, and the corpus-wide convention that makes these columns predictable is simply absent here.

**SEC-G2-BM-66 — Medium — `nfc_issuer` and `nfc_cards` are publicly readable as written; the file is only safe because `013` later removes the read. The pair is the unit of review, not the file.**

`008:87-90` creates `nfc_issuer_public_read` as `FOR SELECT USING (true)`. `008:101-104` creates `nfc_cards_public_read` the same way. `013:45-46` drops exactly those two policies, and `013:56-57` revokes anon and authenticated privileges on exactly those two tables.

Before `013`, anyone holding the anon key can read every row of `nfc_cards`: the card UID, its version, its state, the owning pubkey, the group id, and the last counter. The anon key is not a secret — it ships in the client bundle as `VITE_SUPABASE_ANON_KEY`, and `DEPLOYMENT.md:55` lists `SUPABASE_ANON_KEY` as an optional server-side fallback. This is disclosure of card inventory, ownership and group membership. It is not disclosure of key material, and I want that distinction to be exact: `008` stores no keys, so none can leak from these tables.

The severity is Medium and it is conditional by construction. In the planned numeric pass `008` is followed by `009`, `010`, `011`, `012`, `013`, so the window is minutes and the tables are empty. It becomes a genuine exposure only if the apply stops between `011` and `013`, or if `008` is ever applied alone. That is why Section 2 states the pairing as the top operational condition.

**SEC-G2-BM-67 — Low — `008` issues no `REVOKE`, so anon and authenticated retain Supabase's default grants until `013`; and `013` does not revoke on `nfc_backups`, so that table keeps them permanently.**

`008` contains five `CREATE POLICY`, three `ENABLE ROW LEVEL SECURITY`, and zero `REVOKE`. The ratified precedent in this corpus is belt-and-braces: `007:75` revokes on `rate_limit_counters`, `010:423-426` revokes on all four of its tables, `011:154` revokes on `sign_event_audit`, and `013:50-57` revokes on its eight tables. Every one of them deliberately leaves `service_role` out of the list, so `service_role` remains able to write. `008` follows none of this, and `013` covers only `nfc_issuer` and `nfc_cards`.

The asymmetry is worth naming precisely. `nfc_backups` holds `enc_blob`, the client-side-encrypted backup of a card's key material, and it is the one table in the set where revoking default privileges matters most. After the full apply it ends with default grants intact while `nfc_cards` does not. Row-level security still denies — `nfc_backups_service_only` at `008:115-120` is the only policy and it admits `service_role` only — so there is no reachable path, which is why this is Low and not Medium. It is an inconsistency, not a hole.

**SEC-G2-BM-68 — Low — `008` names no constraints, departing from the `abbrev_...` convention the rest of the corpus follows, so the inline `state` check and the uniqueness constraint receive system-generated names.**

`008:52` and `008:57` are inline. Compare `002:48`, `002:66-67`, `009:39-46`, and all of `010:170-184`, which use `ALTER TABLE ... ADD CONSTRAINT <abbrev>_<what> CHECK (...)`. The practical cost is that a later forward-only migration must discover the generated name — `nfc_cards_state_check`, or whatever this Postgres version emits — in order to alter or drop it. `009` already demonstrates the better pattern in the same change-group, and it is the pattern `012:54-65` uses when it guards a rename behind a `DO` block. Low, but it is the kind of thing that makes the third migration in a series expensive.

**SEC-G2-BM-69 — Low — `nfc_backups` cascades on card delete, so deleting a card row destroys the encrypted backup that exists to survive card loss.**

`008:75` declares `id text PRIMARY KEY REFERENCES nfc_cards (id) ON DELETE CASCADE`. The backup's stated purpose (`008:70-73`) is recovery: an opaque client-encrypted blob the user can download. Cascading the delete means the only server-side copy of that blob is destroyed with its parent row. In practice the daemon never deletes a card — wipe sets `state = 'reset'` and increments the version (`index.ts:566-576`) — and `009`'s own comment at line 75 treats revoke as "re-bind spare", which is not a delete. So this is reachable only by an explicit delete that nothing currently performs. Low, and worth a deliberate decision rather than an inherited default.

**SEC-G2-BM-70 — Info — `nfc_cards` has no `updated_at`, although `state` and `last_ctr` are mutable.**

`001`, `002` and `010` all carry `updated_at` plus an `update_updated_at_column()` trigger on rows that change. `008` carries `created_at` only, so a wipe or a counter advance leaves no timestamp. This matters more than usual given finding 62: the wipe flow rewrites `version`, `state` and `last_ctr` on an existing row, and nothing records when.

**SEC-G2-BM-71 — Info — the code's `card_revoked` vocabulary is wider than the column's two-value check.**

`verifier.ts:42` treats any `state !== 'configured'` as `card_revoked`. `008:52` permits only `configured` and `reset`. So `card_revoked` can only ever mean "reset". The DDL is adequate and the daemon's wipe path agrees with it (`state: "reset"` at `index.ts:569` and `:574`). Recording it because a future reader looking for a `revoked` state will not find one, and should not add one without deciding what `reset` currently means.

## 7. Migration 008 — security assessment

**Key material — clean, and the boundary is in the right place.** There is no `k0`, `k1`, `k2`, `k3`, `k4`, `nsec`, `secret_key`, `private_key` or `encrypted_nsec` column in `008`, and no PIN verifier. S1 holds as written. I verified the other half of that boundary rather than assuming it: the key material really does exist, and it lives in the daemon's sealed vault. `POST /nfc/provision` builds `cardJson` containing `k0` through `k4` in hex (`index.ts:489-498`) and passes it to `vault!.storeCardObject(id, cardJson)` at line 499 — a vault write, not a table write. So the split the file asserts is the split the code implements.

**`nfc_backups` cannot be decrypted server-side, and that claim is supported.** `008:76` describes `enc_blob` as AES-GCM under a PIN-derived key, "NOT server-decryptable". The daemon stores the string opaquely (`index.ts:588-596`: it checks the value is a non-empty string and writes the bytes). No read path exists that decrypts it. The design intent holds.

**Row-level security and privileges — functional, but not following the ratified precedent.** All three tables have RLS enabled and a policy admitting `service_role` only, or `service_role` for writes plus public read for the two mirrors. That is the `001`/`002` pattern. It is not the `007`/`010`/`011` pattern, which adds a `REVOKE` on top and admits no public read at all. `008` explicitly chose the older pattern and flagged it for decision in its own header (lines 20 to 25). `013` then converts it to the newer pattern. So the posture is coherent across the pair, and the deviation is documented in the file — but `008` read alone is the weaker posture, which is finding 66.

**`service_role` remains able to write after the revokes — verified.** `013:50-57` revokes from `anon, authenticated` only, and `007:75`, `010:423-426` and `011:154` do the same. No `REVOKE` in this corpus names `service_role`, and `013:26` states the exclusion explicitly. So no shipped function loses its write path.

**Priorities of object access — absent, and that is the honest finding.** There is no object-level authorization on these tables, because there is no object-level reader. The only posture is service-only. Whether a given card belongs to the caller's tenant is not a question the schema answers; `group_id` is unconstrained (finding 61) and `owner_pubkey` is unvalidated (finding 65).

**Counter monotonicity — not enforced, and the file says it is.** This is finding 64 and it is the most consequential security item in `008`. The counter is the replay defence. The database does not enforce it, cannot enforce it with a `CHECK`, and no code enforces it against this table. The enforcement that does exist is on the daemon's local vault record (`vault/storage.ts:159`) and, separately and independently, in the client's serialised store (`card-counter.ts:211-226`, guarded by a per-card Web Lock at line 138). Two real implementations, neither of them this table.

## 8. Migration 008 — applyability assessment

**Single `BEGIN`/`COMMIT` pass: works as written.** `BEGIN` at line 28, `COMMIT` at line 134. Every statement in between is transactional in PostgreSQL — `CREATE TABLE`, `CREATE INDEX` (non-concurrent), `ALTER TABLE ... ENABLE ROW LEVEL SECURITY`, `CREATE POLICY`, `COMMENT ON`. Nothing requires running outside a transaction. `gen_random_uuid()` requires PostgreSQL 13 or the pgcrypto extension, which is the same requirement `001` and `002` already impose, so it adds nothing new.

**Dependency order: satisfied, and one dependency is missing that should not be.** `008` must precede `009`, because `009:33` references `nfc_cards(id)`. `008` must precede `013`, because `013` drops policies on its tables. `008` has **no** dependency on `001` or `002` — which is itself a symptom of finding 61: because `group_id` carries no foreign key, nothing in `008` requires `groups` to exist. That means `008` would apply cleanly to a database that had never run `002`, leaving a table whose tenant column points at nothing. Correct ordering is therefore necessary for correctness, not because the DDL would refuse.

**Idempotency: not idempotent, and the failure is on the policies.** `CREATE TABLE IF NOT EXISTS` and `CREATE INDEX IF NOT EXISTS` are guarded. `ALTER TABLE ... ENABLE ROW LEVEL SECURITY` is naturally idempotent. The five `CREATE POLICY` statements at lines 87, 92, 101, 106 and 115 are not guarded and will raise "policy already exists" on a second run. `DEPLOYMENT.md:85` already documents this in terms, naming `008` among the files that fail on re-run, so this is a known and accepted property of the corpus rather than a surprise. For completeness: `012:54-65` shows the in-corpus remedy — a `DO` block testing `information_schema` before acting — if the founder ever wants these files re-runnable.

**Partial-failure behaviour: safe.** Because the whole file is one transaction, any error rolls the file back entirely. A failure at the fifth policy leaves no tables behind. The operator re-runs only that file, which is exactly what `DEPLOYMENT.md:85` instructs.

**Named-constraint convention: not followed.** See finding 68.

## 9. Migration 009 — verdict

**READY WITH CONDITIONS.**

## 10. Migration 009 — findings

**SEC-G2-BM-72 — Medium — `fmb_threshold_positive` admits `threshold = 1`, a degenerate one-of-n binding, while the only FROST code in the system refuses anything below two.**

`009:40` declares `CHECK (threshold >= 1)`. The FROST ceremony refuses a threshold below two in both places it is set: `runTrustedDealerCreation` at `src/lib/frost/ceremony.ts:309-311` — `if (threshold < 2) throw new Error('FROST threshold must be at least 2')` — and `initiateDkg` at `:483-485`. The table therefore permits a row the code would never create, and that row means something the code considers invalid.

The consequence is specific to the founder's stated direction. If the card becomes the load-bearing gate on a FROST share, a one-of-n binding means one share, and therefore one card tap, is sufficient to sign. The threshold property is gone. The table's own comment at `009:69` claims "k-of-n enforced by threshold <= participants" — which is true, and insufficient, because k equals one satisfies it. The invariant the code actually holds is `2 <= threshold <= participants`, and that is what the constraint should say.

**SEC-G2-BM-73 — Medium — `frost_mfa_bindings.share_id` has no producer, no referent, and no format; the FROST module keys everything by `groupPubkey`, not by a share id.**

`009:32` declares `share_id text PRIMARY KEY`. The column comment at `009:72` says it "references existing frost ceremony shares". There are no such tables. The `CREATE TABLE` inventory across `001` to `015` shows `frost_mfa_bindings` is the only FROST table in the corpus, and `010`'s own header records the same fact — "No frost/* tables exist in 001–007 at all". So the comment describes a table that does not exist.

In code, the durable FROST identity is the group public key. `types.ts:36` defines `groupPubkey` as the group's identity; `vault-storage.ts:105` and `:157` store profiles and shares under `frost/{groupPubkey}.bfprofile` and `frost/{groupPubkey}.bfshare`; `client.ts` keys every operation on `groupPubkey`. A search for `share_id` or `shareId` across `src` returns only two unrelated `shareId: null` literals in `src/lib/claim/claim-path.ts:375` and `:389`. `DkgSession.groupId` (`types.ts:186`) is a 32-byte random session identifier, not a share identity.

So the primary key is a free-text string that nothing can populate consistently. The first implementation must invent the identifier, and two clients can invent different ones for the same share — which is the failure mode a natural key exists to prevent.

**SEC-G2-BM-74 — Medium — `participants int` collides in meaning with the code's `participants: string[]`, and the table cannot record who the participants are, so a binding cannot be checked against its group.**

`009:35` declares `participants int NOT NULL`. In code, `participants` is a list of hex public keys in share-index order: `types.ts:45` says exactly that, `ceremony.ts:336` assigns `participants: [...participants]`, and the count is a different field entirely, `totalShares: group.members.length` at `:449`. So the DDL's `participants` is the code's `totalShares`, under the name of a different field.

Two consequences. A reader mapping a `BfProfile` onto this row will write an array where an integer is expected. And because only a count is stored, nothing in the row can verify that the share bound to a card actually belongs to the group and threshold recorded beside it — the binding asserts a relationship it cannot evidence.

**SEC-G2-BM-75 — Medium — `nfc_card_id` is nullable and `ON DELETE SET NULL`, so deleting a card silently downgrades a bound share to unbound, and there is no revoked state to distinguish the two.**

`009:33` declares `nfc_card_id text REFERENCES nfc_cards (id) ON DELETE SET NULL`. The comment at `009:75` reads: "SET NULL on card delete; re-bind spare on revoke per PRD §6.5." The table has no `status` column and no `revoked_at`.

This is the most security-relevant item in `009`, and its shape is a fail-open. For the intended construction — a share that cannot be used without its card — "never bound" and "binding removed by a card deletion" are the same stored value, `NULL`. Any reader that tests `nfc_card_id IS NULL` to mean "no card requirement" will treat a deleted card as a removal of the gate rather than a revocation of access. Revocation has no fail-closed representation: the only ways to withdraw a binding are to delete the row, which loses the link, or to null the card, which loses the gate.

The mitigating fact is that deleting a `nfc_cards` row requires `service_role`, so this is an operator action rather than an attacker one. It is still the wrong default for an authorization link, and it is one line to make right: a `status` column with `active` and `revoked`, or `ON DELETE RESTRICT`, so that removing a card cannot quietly weaken a share.

**SEC-G2-BM-76 — Low — `009` creates no `REVOKE` for anon and authenticated, and `013` does not cover `frost_mfa_bindings` either.**

`009` contains one `CREATE POLICY` and zero `REVOKE`. `013:50-57` lists eight tables and `frost_mfa_bindings` is not among them, because `013`'s scope is the tables that carried a public-read policy and `009` never created one. So after the full apply this table is protected by RLS alone, where `007`, `010` and `011` all add a revoke. RLS denies — `fmb_service_only` at `009:58-63` admits `service_role` only — so there is no reachable path. Low, and recorded for consistency rather than risk.

**SEC-G2-BM-77 — Low — `fmb_service_only` is an unguarded `CREATE POLICY`, so a re-run of `009` fails after its three constraints have already been re-created.**

`009:39-46` is genuinely re-run safe: each constraint is dropped with `IF EXISTS` before being added. `009:58` is not guarded. The result is that `009` is *partly* idempotent, which is a worse property than being uniformly non-idempotent, because the failure arrives after the file has done most of its work and the operator has to reason about what state the table is in. `DEPLOYMENT.md:85` already lists `009` among the files that fail on re-run, so this is documented and known. Recorded because the fix is one guard, and because `009` is the file in this pair that got the constraint pattern right.

**SEC-G2-BM-78 — Info — neither bound nor format is constrained beyond the three checks.**

`participants` has no upper bound, so a row may declare a million participants. `share_id` has no length or character constraint, so it may be an empty string or a kilobyte of prose. Neither is a vulnerability; both are the sort of omission that makes bad data indistinguishable from good.

**SEC-G2-BM-79 — Info — all four tables are orphans; the PRD's mirror writes are unimplemented.**

This is the systemic observation rather than a per-file defect, and Section 4 carries the evidence. No code in `satnam-v0.2` or `satnamd` reads or writes `nfc_issuer`, `nfc_cards`, `nfc_backups` or `frost_mfa_bindings`. The PRD's mirror endpoints exist as daemon routes but write to the local vault, not to Postgres. So these tables are a schema awaiting a writer.

I record this as Info rather than as a severity because an unused table cannot be exploited. But it is the reason both verdicts are conditional rather than approved: an unexercised schema is unproven, and the defects in Section 6 will be discovered by whoever writes the first consumer — at which point they are no longer one-line fixes in an unapplied file, but a forward-only migration.

## 11. Migration 009 — security assessment

**Share material — clean, and the invariant is stated in code.** There is no column in `009` that could hold a FROST share scalar, a share package, or an encoded `bfshare1…` credential. That is not an accident of the PRD; it is an invariant the module asserts. `vault-storage.ts:8-9`: "No FROST key material ever touches localStorage, sessionStorage, IndexedDB directly, or Supabase." The secret itself is `BfShare.secretShare`, described in `types.ts:76-79` as "SENSITIVE — treat as equivalent to an nsec" and, at `:66-68`, as something that must "never be transmitted to any server". A table holding only a link cannot leak what it does not hold. This is the strongest property of `009` and it holds.

**PIN verifier — cannot leak, because it is not here and is not server-side anywhere.** `009` has no verifier column. The client's verifier is an argon2id output stored in the OPFS vault at `nfc/{card_uid}.pin_verifier` (`src/lib/nfc/pin-gate.ts:13`, and the storage mechanics at `:540-556`, which split the 32-byte verifier across two synthetic key slots). The daemon's PIN check is a single global bcrypt hash from configuration — `config.pinHash` at `satnamd/src/lib/auth/pinVerifier.ts:65-73` — not stored in any table, and `satnamd/src/lib/vault/pinGate.ts:17-25` is a thin wrapper that adds no state. So there is no PIN verifier in Postgres to leak, and no column in `009` that could be repurposed to hold one without a schema change that would itself be reviewable.

**Row-level security and privileges — correct in posture, incomplete in precedent.** RLS is enabled and `fmb_service_only` admits `service_role` only; no public read is proposed, which is the right call for a table that gates signing authority. The missing `REVOKE` is finding 76 and it is defence in depth, not a hole.

**Tenant isolation — the table has no tenant key at all.** Unlike `008`, `009` carries no `group_id`. That is defensible if a binding is meaningful only in the context of a share that is itself tenant-scoped, but it means the binding cannot be filtered by tenant on its own. Any future query that needs "bindings for this group" must join through `nfc_cards.group_id` — which is the unconstrained text column from finding 61. So `009`'s tenant isolation currently depends on a column in `008` that cannot be relied on.

**Counter monotonicity — not applicable; no counter in this table.** Worth stating explicitly because the pair is often discussed together: `009` has no counter and no replay surface.

**Can the table leak share material or a PIN verifier — no, and I state why in each direction.** It holds five columns: a share identifier, a card identifier, two integers, and a timestamp. `threshold` and `participants` are public parameters in the FROST model — the group package carries them openly (`types.ts:34-45`). `share_id` is a label. `nfc_card_id` is an opaque sixteen-hex identifier, not key material. Nothing in the row is secret.

## 12. Migration 009 — applyability assessment

**Single `BEGIN`/`COMMIT` pass: works as written.** `BEGIN` at line 24, `COMMIT` at line 77. `CREATE TABLE`, `ALTER TABLE ... DROP/ADD CONSTRAINT`, `CREATE INDEX` and `CREATE POLICY` are all transactional.

**Dependency order: correct and declared.** `009`'s header at line 8 states the dependency, and `009:33` enforces it: the foreign key to `nfc_cards(id)` means `009` cannot apply before `008`. If `008` were absent, the `CREATE TABLE` itself would fail with a missing referenced relation, inside the transaction, so nothing partial would remain.

**Idempotency: partially safe, and the exception is the policy.** The three constraints use `DROP CONSTRAINT IF EXISTS` then `ADD CONSTRAINT`, which is the correct and re-runnable pattern. `CREATE TABLE IF NOT EXISTS` and `CREATE INDEX IF NOT EXISTS` are guarded. `CREATE POLICY` at line 58 is not. See finding 77.

**Partial-failure behaviour: safe.** One transaction; any error rolls back the whole file, including the three re-created constraints.

**Named-constraint convention: followed, and this is the better file of the two.** `fmb_threshold_positive`, `fmb_participants_positive`, `fmb_threshold_lte_participants` all carry the `fmb_` abbreviation and are added by name. If `008` is ever revised, `009` is the pattern to copy.

**A note on `ON DELETE SET NULL` and applyability.** The foreign key is satisfiable and the action is legal. The objection in finding 75 is semantic, not syntactical. `009` will apply cleanly; the question is what its shape permits afterwards.

## 13. The `013` interaction, stated precisely

This section answers both directions the task asks for, and it also certifies `013`'s own factual claims, because I tested them rather than taking them.

**If `008` is absent and `013` is applied.** `013:45` runs `DROP POLICY IF EXISTS nfc_issuer_public_read ON nfc_issuer;`. The documented grammar is `DROP POLICY [ IF EXISTS ] name ON table_name`; `IF EXISTS` qualifies the policy, not the table. So when the table is missing, the statement raises a missing-relation error rather than being skipped.

Because the entire file is one transaction — `BEGIN` at `013:36`, `COMMIT` at `013:59` — that error aborts the transaction and **nothing is committed**. The drops that succeeded before line 45 (`nip05_public_read`, `la_public_read`, `groups_public_read`, `gm_public_read`, `ap_public_read`, `ir_public_read`) and the revokes that would have run afterwards are all rolled back. The net effect is that `013` fails atomically and applies nothing at all. Every table keeps its public read. No partial read-posture change is left behind.

That is a fail-closed outcome and it is the safe one, but it is worth being explicit about the operator experience: the error names `nfc_issuer`, so the cause is obvious, and `DEPLOYMENT.md:82` already mandates numeric order with `008` before `013`. So `008` is a hard prerequisite for `013`, `013` cannot be applied to a database lacking `008`, and the failure mode leaves no damage.

I have not executed this, and I do not claim the exact error text. The grammar claim is from the PostgreSQL documentation for `DROP POLICY`; the transactional claim follows from `013`'s own structure.

**Given `008` present, is `013` correct against what `008` actually creates.** Yes. I checked each element rather than accepting the file's description of itself.

The two policy names match exactly. `008:87` creates `nfc_issuer_public_read`; `013:45` drops `nfc_issuer_public_read`. `008:101` creates `nfc_cards_public_read`; `013:46` drops `nfc_cards_public_read`. Both are `FOR SELECT USING (true)`, so the drop removes precisely the public read and leaves `nfc_issuer_service_write` and `nfc_cards_service_write` intact.

The revokes target tables that `008` creates. `013:56-57` revokes on `nfc_issuer` and `nfc_cards`, both of which exist once `008` has run.

`013` correctly says nothing about `nfc_backups`. `008` creates that table with a service-only policy and no public read, so there is no policy to drop and `013`'s stated scope — the tables that carried a public-read policy — excludes it. Attempting a drop there would have been wrong. The only gap is that `013` also declines to revoke on it, which is finding 67.

**`013`'s arithmetic is exactly right, and I verified each count.** The file claims eight surviving `FOR SELECT USING (true)` policies and twenty surviving service policies across the frozen corpus. Counting the `CREATE POLICY` statements in `001` through `012`: `001` has six (two public, four service), `002` has eleven (four public, seven service), `003` has eight (four public, four service) on tables that `004:82-85` drops with `CASCADE`, `005` and `007` have none, `008` has five (two public, three service), `009` has one, `010` has four, `011` has one. That gives eight public-read policies surviving (`001` two, `002` four, `008` two) and twenty service policies surviving (four plus seven plus three plus one plus four plus one). Both figures match the file's own claims exactly, and `013` correctly does not name `003`'s tables, which no longer exist after `004`.

So: **`013` is correct given `008`, `008` is a hard prerequisite for `013`, and the pairing is the safe unit.** `008` alone is not.

## 14. Conditions

These are the conditions attached to both verdicts. Each names its owner and the method by which it would be re-verified, so that closure is a proof rather than an assurance.

**C1 — `008` is never applied without `013` in the same window.** Owner: DevOps and Release, under founder authorisation. Re-verification: the applied-state record required by `DEPLOYMENT.md:85` shows `013` applied in the same session as `008`, and a query against `pg_policies` shows no `nfc_issuer_public_read` or `nfc_cards_public_read` remaining. Rationale: findings 66 and 67. This is the one condition that is operational rather than structural, and it is the most important one.

**C2 — the six shape defects in `008` are corrected before the first consumer is written.** Owner: Engineering Lead, with Implementation. The six are finding 59 (`nfc_issuer.id` type), 60 (missing issuer version column), 61 (`group_id` type and foreign key), 62 (the `id`-without-version contradiction), 63 (`last_ctr` nullability) and 65 (shape and S1 checks). Re-verification: each is a DDL assertion that can be checked from `information_schema` and `pg_constraint` — the column type of `nfc_issuer.id`, the presence of a `version`/`ver` column, the type of `nfc_cards.group_id` and the existence of the foreign key to `groups`, a `NOT NULL` on `last_ctr`, and the named `CHECK` constraints. The founder chooses the vehicle: editing `008` now costs nothing because it has never been applied anywhere, and a numbered follow-on migration costs one more file and leaves the debt visible. My recommendation is to edit now.

**C3 — the enforcement claim in `COMMENT ON TABLE nfc_cards` is corrected or the control is built.** Owner: Engineering Lead. Re-verification: either the comment names where enforcement lives, or a writer exists that performs the compare-and-set and a test proves a stale counter is rejected. Rationale: finding 64. Until then the comment is the one thing most likely to cause a future implementer to omit the real guard.

**C4 — the four semantic defects in `009` are corrected before any binding row is written.** Owner: Engineering Lead, with Implementation. The four are finding 72 (`threshold >= 2`), 73 (`share_id` referent or replacement key), 74 (`participants` meaning and the absent participant set), and 75 (fail-closed revocation rather than `SET NULL`). Re-verification: the constraint expression on `threshold`, the primary key definition, the presence of a participant list or an explicit decision that the count is sufficient, and the absence of `ON DELETE SET NULL` on `nfc_card_id` together with the presence of a revoked state. Rationale: these four encode wrong security invariants on the table that is meant to become the card gate, and they will be inherited by the first implementation.

**C5 — `009` is made fully re-run safe and given the missing revoke.** Owner: Implementation. Re-verification: a second run of the file completes without error, and `information_schema.role_table_grants` shows no `anon` or `authenticated` grant on `frost_mfa_bindings`. Rationale: findings 76 and 77.

**A note on what is deliberately not a condition.** I am not requiring that a consumer exist before the tables are applied. That would invert the founder's intent — a greenfield database is supposed to arrive before the code that uses it — and it would hold up `010` and `011`, which are consumer-backed and have already passed five gates. The conditions above are shaped so that the apply can proceed today and the schema debt is named rather than hidden.

## 15. Forward compatibility — observation, not redesign

The founder has directed that N424 tags serve dual functions, event signing and payment authorisation, both PIN-protected; that multiple keys and sub-keys per card are wanted; and that a FROST share gated by the card is the eventual construction that makes the card load-bearing. The question is what `008`'s and `009`'s schema supports.

**Per-card counters — supported.** `last_ctr` is a column on `nfc_cards`, so the counter is per card by construction. `009` has no counter and needs none.

**Multiple keys or sub-keys per card — not supported as a relation, and deliberately so in part.** There is no key table anywhere, and that is correct under S1: the K0 to K4 material lives in the daemon's vault (`index.ts:489-499`), not in Postgres. So "multiple keys per card" can be represented today only as `version` — a rotation counter, one live key set at a time. If the founder wants two simultaneous authorisation functions with distinct keys, each independently PIN-protected, then the schema has nowhere to record which key authorises which function. That would need either a new table keyed by card and purpose, or a purpose column on the card. I am not proposing the design; I am recording that the current shape cannot express it, and that the absence is not an oversight in the migration so much as an assumption that one card equals one key set.

**Multiple cards per share, or multiple shares per card — one direction works, the other does not.** `009` puts the primary key on `share_id` and the foreign key on `nfc_card_id`. So one share binds to at most one card, and one card can gate many shares. If the intended construction is "k shares, each bound to a different card, k taps to sign", the shape fits: k rows, k distinct cards. If the intent is ever "one share usable with any of several cards", the shape forbids it, because `share_id` is the primary key. That is the precise fork, and it is worth deciding which side the founder is on before the table is populated.

**Card-gated FROST as the load-bearing construction — not expressed.** Nothing in either file links a signature to a card tap. `009` is a metadata link: a share identifier, a card identifier, two integers, a timestamp. There is no nonce, no session, no consumed-tap record, no assertion that a given signature was authorised by a given card. And the FROST signing path itself has no card step at all: `FrostClient.groupSign` at `client.ts:200-212` opens a node and requests a threshold signature; `requestThresholdSignature` at `node.ts:136-156` calls `node.req.sign` and verifies the group pubkey. No tap, no PIN, no card. So the founder's eventual construction is not implemented and is not prefigured by these tables beyond the link itself. That is an honest statement of distance, not a criticism of the migration, which was scoped to PRD §4.2.

## 16. The banner's three questions, answered per file

**Migration 008.**

*Has the schema been checked against its consumers?* No, and it cannot be, because there are none. What has been done instead is a column-by-column comparison against the one interface in the system that resembles a consumer — the daemon's counter record `{ lastCtr, version, state, uid }` at `verifier.ts:27`, which maps cleanly onto `last_ctr`, `version`, `state`, `uid` — and against the shapes the daemon actually emits at its route boundaries. That comparison surfaced four mismatches (findings 59, 60, 61, 62) that a PRD-only review could not have found. So the answer is: checked against the nearest available evidence, and found wanting in four places; not checked against a consumer, because the consumer does not exist.

*Has it been checked for security?* Yes, in this document. Key material is absent and the boundary is implemented as asserted. Row-level security is coherent across the `008` plus `013` pair. Tenant isolation does not exist as a control and is carried by a column that cannot bear it. Counter monotonicity is claimed in a comment and implemented nowhere. Seven Medium and four Low findings, all latent because nothing reads the tables.

*Is it safe to apply?* Yes, with C1. The file creates empty tables in one transaction, is re-run safe on its tables and indexes but not on its policies, and has no destructive statement in it. Applied alone it exposes card inventory to the anon key until `013`; applied in the planned numeric pass it does not.

**Migration 009.**

*Has the schema been checked against its consumers?* No, for the same reason, and the gap is wider: not only is there no consumer, there is no `share_id` producer anywhere, and the identifier the FROST module actually uses is `groupPubkey`. So the table's primary key is not the code's identity for the thing it claims to bind.

*Has it been checked for security?* Yes. It cannot leak share material or a PIN verifier, and I verified that in both directions rather than inferring it. Its weaknesses are not disclosure; they are the two invariants it encodes wrongly — a threshold that admits one, and a card link whose absence is indistinguishable from its revocation. Two Medium findings on those, two more on the identifier and the participant count.

*Is it safe to apply?* Yes. One table, one transaction, a correct and enforced dependency on `008`, and three constraints that are already re-run safe. It is the better-built of the two files.

## 17. `[REQUIRES VERIFICATION]` register

Each item is stated with what would close it, so none of them can be closed by assumption.

**RV-1 — whether `nfc_cards` is intended to be a live mirror written by `satnamd`, or a discovery table written by the application.** The schema cannot serve both: `owner_pubkey` and `group_id` have no source in the daemon's records, and `last_ctr` lives in a separate vault object. Closed by a founder decision naming the writer. Owner: founder, on Engineering Lead's recommendation.

**RV-2 — the intended identity of `nfc_issuer`.** A UUID generated by the table, or the daemon's `nfc-issuer-<16 hex>` string. Closed by the decision that resolves finding 59.

**RV-3 — the intended cardinality of a FROST binding.** One card per share, which the DDL enforces, or several cards per share, which it forbids. Closed by the founder's answer to the fork in Section 15.

**RV-4 — what "multiple keys per card" means in schema terms.** Successive `version` values of one key set, which the schema supports, or simultaneous named key slots with distinct purposes, which it does not. Closed by the founder's decision, then by Engineering Lead's shape.

**RV-5 — whether the corpus applies cleanly to a real PostgreSQL instance.** No database was available to this session. Every SQL claim here is a reading of DDL text and of the documented grammar. Closed by the apply step in a disposable copy, with `\d` output recorded for each table, as `wp0a-migration-review.md` section 7 already prescribes.

**RV-6 — the exact PostgreSQL error text for `DROP POLICY ... ON` a missing table.** I am confident in the grammar and in the transactional consequence; I did not execute it. Closed by a single statement in a disposable database if the founder wants the message recorded rather than the behaviour.

## 18. Threat model

A full `templates/engineering/threat-model.md` is not required here, and I state the reason rather than omitting the step silently. These migrations introduce no runtime component, no network surface, no credential, and no external integration. They create four tables that no code reads or writes. The assets at stake are therefore latent: card inventory and ownership metadata, the encrypted card backup blob, and the eventual linkage between a FROST share and a physical card.

The trust boundaries that will matter once a writer exists are three, and they are worth naming now because the schema is being fixed in place. The first is the daemon-to-database boundary, where the daemon's vault records would become table rows; findings 59, 60 and 62 are all defects at that boundary. The second is the tenant boundary, carried today by service-only RLS and only nominally by `group_id`; finding 61 is the defect there. The third is the card-to-share boundary, which is the founder's intended load-bearing construction and which finding 75 leaves fail-open by a nullable foreign key.

The attacker who matters for the applied-but-unwritten state is the holder of the anon key, and the only thing they can reach is the public read that `013` removes. That is finding 66 and condition C1.

## 19. Boundaries observed

No migration was applied. No database was contacted, no connection string used, no client invoked. No `.env` file was opened and no credential was read — the only credential-shaped fact in this document is that `SUPABASE_SERVICE_ROLE_KEY` exists as an environment variable name, taken from `DEPLOYMENT.md:48`, with no value. No banner was lifted. No code was changed, no file outside this artifact and its checkpoint was written, and nothing was committed or pushed. No process was spawned at any point, so there is nothing to reap.

## 20. Observations beyond the DDL, recorded and not acted on

Two things I noticed in the consuming code that are outside this review's scope and do not affect either verdict. I record them so they are not lost, and I explicitly do not treat them as findings against the migrations.

First: `POST /nfc/backup/:id` at `satnamd/src/index.ts:582` gates on `requireBearer` and a card-existence check only. It does not require a tap or a PIN, although the PRD's endpoint table describes the backup route as "auth NIP-98 + tap+PIN". Since that endpoint is the only writer that would populate `nfc_backups`, the confidentiality of a backup currently rests on the bearer token alone. That is a code question for a separate review, not a schema question.

Second: `POST /nfc/provision` returns `{ ok, id, uid, version, uri, state }` at `index.ts:509` and does not return the `k0` to `k4` material, where the PRD's endpoint table says it returns those keys in hex. The keys are written to the vault at line 499 and not returned. Whether that is the intended design is a product question, not a schema question, and it does not change anything in `008`.

## 21. Required Output Format

**Objective.** Determine whether migrations `008_nfc_issuer_and_counters.sql` and `009_frost_mfa_bindings.sql` can have their `DO NOT APPLY` banners lifted, by checking each against its consumers, its security posture, and its applyability, and by verifying the `013` dependency precisely. Review only; nothing applied, nothing lifted, nothing modified.

**Inputs used.** Both migration files in full; `001`, `002`, `003`, `004`, `007`, `010`, `011`, `012`, `013` in full; `docs/DEPLOYMENT.md` lines 1 to 130; the four daemon files named in the task plus `satnamd/src/index.ts` lines 430 to 609, `registrar.ts`, `vault/storage.ts`, `vault/index.ts`; the four client NFC modules; all six `src/lib/frost/` files plus `src/hooks/useFrost.tsx`; `wp0a-migration-review.md` as prior art; the findings ledger for series continuity.

**What I found.** Both files are safe to apply and neither is clean. `008` has seven Medium and four Low findings: the issuer identifier cannot round-trip its type, the issuer key version has no column, the tenant key is the wrong type with no foreign key, the card identifier and the uniqueness constraint contradict each other, the counter is nullable, a comment claims enforcement that does not exist, four columns have no shape or S1 guard, and the tables are publicly readable until `013`. `009` has four Medium findings — a threshold that admits one, an identifier with no producer, a participant count standing where the code has a participant list, and a card link whose removal is indistinguishable from its revocation — plus two Low. All four tables are orphans: no code in either repository reads or writes them. The `013` dependency is exact in both directions: the two policy names match, the revokes target tables `008` creates, the arithmetic of eight public-read and twenty service policies is precisely correct, and `008`'s absence makes `013` fail atomically and commit nothing.

**Assumptions and conflicts.** One assumption, stated because it shapes C2: I assume a greenfield apply means the tables will be empty for a period, so latent shape defects can be corrected before data exists. If a writer is going to be built immediately, C2 moves from condition to prerequisite. One conflict, named rather than resolved: `008:57`'s `UNIQUE (uid, version)` and `008:49`'s version-free identifier derivation describe different data models, and so does the daemon's in-place wipe at `index.ts:566-576`. The file contradicts itself and the code agrees with one half. No conflict exists between the two migrations; `009`'s dependency on `008` is correctly declared and enforced.

**Claims requiring verification.** RV-1 through RV-6 in Section 17. The load-bearing one for this review is RV-5: no database was available, so the corpus has not been shown to apply cleanly, only read.

**Risks, blockers, or dependencies.** The risk with a date on it is C1: applying `008` without `013` exposes card inventory, ownership pubkeys and group ids to the anon key. The blocker-shaped risk is the orphan status — four tables with no consumer means the next migration that touches them will be discovered by the person writing the first writer, not by a reviewer. The dependency is ordering: `008` before `009` (enforced by foreign key) and `008` before `013` (enforced by the transaction, but with an atomic failure rather than a clean skip).

**Recommended next action.** Lift both banners, with C1 through C5 recorded as conditions in the change-group record so they are carried rather than remembered. Do now: C1, which is an operational instruction for the apply and costs nothing. Do now and cheaply: C2 and C4, as edits to files that have never been applied anywhere — six one-line changes to `008`, four to `009` — because the same changes later cost two more forward-only migrations with no down-path. Evaluate later: the Section 15 fork on binding cardinality, which is a design decision rather than a defect. Do not do yet: any change to `009`'s lack of a tenant key, which is defensible while a binding is meaningful only through its share.

**Founder approval required: Yes.** Lifting the two banners is the founder's decision, as is the choice between editing the files now and accepting the schema debt through a follow-on migration. I recommend the edit, because the files have never been applied and the cost of correction rises to a migration the moment they are.

---
type: review
date: 2026-10-21
project: satnam-v0.2
status: complete
gate: G4 close-out — WP-F change-group record
role: implementation-agent
plan_id: 22-plan-bot-mother-lineage-expiry-build
slice: WP-F
range: 7d744f9..WP-F
tags: [bot-mother, g4-conditions, sec-g2-bm-55, sec-g2-bm-56, sec-g2-bm-57, sec-g2-bm-58, r1-r4, migration-015, wp-f, satnam-v0.2]
---

# WP-F change-group record — the seven G4 conditions, and everything that must not be lost

Purpose: carry the G4 close-out items into one record so that QA close-out cannot drop a
finding for want of a place to put it (conditions 6 and 7), and record the disposition of
each of the seven conditions.

---

## 1. Disposition of the seven conditions

| # | Condition (`19` §13) | Disposition | Evidence |
|---|---|---|---|
| 1 | Correct the birth-sequence record; name the proof-failure recovery (SEC-G2-BM-51) | **DONE — record corrected, recovery NAMED (documented operator path + response shape).** The code order was kept. | `20-birth-sequence-order-wpf.md` §1–§2; `register-identity.ts` proof-read block (`:1982-2025`); test `a PROOF failure after activation leaves live authority and returns the NAMED recovery` |
| 2 | Validate `relay_hints` with the published grammar before the insert (SEC-G2-BM-52) | **DONE — validator now uses the hasher's own exported grammar object, plus an array-count bound; a typed 400 precedes every write.** | `canonical/json.ts` `RELAY_URL` (exported, `:165`); `register-identity.ts` `:1759-1793` (`bot_bind`) and `:2141-2153` (`bot_delegate`); six tests in the lineage file |
| 3 | Make the prepare-mode statement precise and its test complete (SEC-G2-BM-53) | **DONE — comment states "no authority state / no bot-action budget / no credential" and names the two preamble writes; the test asserts the precise claim.** | `register-identity.ts` `bot_authorize` header (`:2373-2396`) and the prepare branch comment (`:2533-2541`); test `bot_authorize prepare writes no AUTHORITY state (the per-request preamble writes still occur)` |
| 4 | Name the recovery for the activated-without-grant prefix (SEC-G2-BM-54) | **DONE — completion transition implemented.** A matching retry writes the missing grant and re-exports the proof; a completed bind still refuses 409. | `completeBindingDraft` active branch (`:1066-1105`) and `readRoleGrantStatuses` (`:695-712`); tests `an ACTIVE binding whose GRANT is missing is completed by a matching retry` and `a COMPLETED bind still refuses a repeat with 409 and writes nothing` |
| 5 | Correct the two WP-C closure records | **DONE — closure blocks appended to `17` for C-WPC-1 and C-WPC-2.** | `17-implementation-corrections-wp-c.md` §C-WPC-1 and §C-WPC-2, "Closure record (WP-F, 2026-10-21)" |
| 6 | Carry the four Info findings and the R1–R4 status | **DONE — this record, §2 and §3.** | This file |
| 7 | Do not report the migration as verified | **DONE — stated here, in `20` §4, and in the WP-F return; `015` stays unapplied and `010`'s banner stays.** | This file §4 |

---

## 2. The four Info findings, carried with owners

None of these is fixed by WP-F; each is carried so close-out loses nothing. Owners are the
roles `19` §13 assigns or, where it assigns none, the role whose artefact the item touches.

| Finding | What it is | Impact | Owner | Status at WP-F |
|---|---|---|---|---|
| **SEC-G2-BM-55** | A hand-inserted binding whose `role` is `guardian`/`steward` produces a 500 at the commitment digest rather than the designed 400 `commitment-malformed` (`buildAuthorityCredential` copies the row's role; `canonicalPayload` refuses a role outside `adult`/`offspring`). | No credential, no write; the route is a hand-inserted row only. Fail-closed error-mapping difference. | Engineering Lead → Implementation, next slice that touches `bot_authorize` | **Recorded, not fixed.** WP-F does not change the mapping. NOTE: the mint's `buildCredential` call is already wrapped and returns `400 commitment-malformed` (`:2647-2668`), so the remaining 500 is the **commitment-digest recomputation** at step 8 (`:2593`) — a hand-inserted human-role binding reaches that call before the mint. A one-line try/catch there is the whole fix; it is not in any of the seven conditions and was therefore not made. |
| **SEC-G2-BM-56** | `AUTHORITY_MAX_FUTURE_ISSUED_AT_MS` is declared twice: exported by `credential.ts:90` and re-declared at `register-identity.ts:410` (both 30 minutes). | A later change to one copy silently diverges from the other. | Engineering Lead | **Recorded, not fixed.** Removing the local copy is a one-line import change but is not among the seven conditions; changing it now would also change what `13` §3.5 step 7 cites. Flagged. |
| **SEC-G2-BM-57** | `bot_delegate` runs `sweepTombstones` before `da_supersede_and_insert`, so a `'withdrawn'` or ambiguity refusal leaves the sweep's tombstones in place, while the comment said "a request that will be refused writes nothing". | Every tombstone the sweep writes is a true outstanding death, so the record is not corrupted; the comment was too strong. | Implementation | **Recorded, not fixed.** The comment's precision is the fix, and WP-F did not touch that comment (it is outside the seven conditions). Do not re-read the existing comment as a claim about this order. |
| **SEC-G2-BM-58** | The completion comparison covers the design's five fields and omits `relay_hints` and `nprofile`, so a completing steward can change the birth spec's hint set while the binding row keeps the original. | Relay hints are discovery metadata and carry no authority; the two records can disagree. | Engineering Lead | **Recorded, not fixed.** Note the interaction WP-F introduces: the new active-row comparison also omits them, but an active-row completion appends no birth (the birth exists), so no spec is written by that path. The disagreement remains possible only on the suspended completion path, exactly as `05` §7.3 defines the five fields. |

---

## 3. R1–R4 status, as G4 recorded it

| Residual | Status (`19` §13.6) | Where it stands |
|---|---|---|
| **R1** — the bunker's 3d uses `not_after > issued_at + W` (inequality) while the credential verifier requires equality with the clamp | The **effective behaviour is the stricter one**: the equality check at `credential.ts:776` requires `not_after` to equal `min(issued_at + W, death dates)`, and the delegated path reaches it through 3l's `verifyCredential`. `09` §7.6's 3d text still carries the older inequality and **remains to be revised by the Engineering Lead**. | Documentary residual; no code change owed by WP-F. |
| **R2** — two stale Tier 1 lines remain in `09` | Documentary, not code: `09` still describes Tier 1 in terms `13` §4 replaced. | Documentary residual; Engineering Lead. |
| **R3** — the supersession `ON DELETE` remedy sentence | **Corrected in the migration comment** (`015`), per `13` §9 (SEC-G2-BM-43): `ON DELETE RESTRICT` makes the declared and effective actions agree. | Closed as a comment correction. No engine observation. |
| **R4** — prepare's read breadth | **Stated in the code comment**: prepare does not enforce step 9's issuer equality and does not run step 11, so any active guardian/steward may prepare and a dead row can be prepared (`register-identity.ts` prepare branch comment, kept by WP-F and made explicit about the preamble writes too). | Closed as a comment; behaviour unchanged. |

---

## 4. The migration: NOT verified, never applied (condition 7)

`database/migrations/015_bot_lineage_and_expiry.sql` **has never been through a PostgreSQL
engine and has never been applied to any database.** It remains bannered; `010`'s banner
remains in place; the dependency set (`008→013`, `011→014`, `010→015`) is unchanged.

Nothing in WP-F is evidence about:

- any constraint, CHECK, index, trigger, deferrability or RLS policy in `015`;
- the `23503` / `23514` / `23505` SQLSTATEs the application maps;
- PostgREST's error shape for a named constraint (RV-1);
- the timestamptz rendering (the code path is exercised only against the double).

The WP-F tests exercise the handler against a Supabase double, and the new tests assert
application behaviour only. The named pre-apply evidence remains operator checklist step 10
in the `015` header: a parse-and-execute check on a disposable instance, with the B1 live
assertions and the B2 refusal recorded, before any apply. **No green `npm test` may be
reported as proving any of it.**

---

## 5. Verification commands actually run in WP-F

| Command | Result |
|---|---|
| `npx vitest run tests/functions/register-identity-bot-actions-lineage.test.ts` | exit 0 — 1 file passed, 38 tests passed |
| `npm test -- --run` | exit 0 — 78 files passed / 1 skipped; **2,087 tests passed / 3 skipped** |
| `npm run lint` (`tsc --noEmit`) | exit 0, no diagnostics |
| `npm run build` | exit 0 — `✓ built in 14.44s` |

`node scripts/check-invariants.mjs` was **not** run: it is fail-open on this host
(`15-explainer-windows-vacuity-caveat.md`), so it is not cited as evidence. No
`@ts-expect-error` is cited as evidence: `tsconfig.json` includes `src`, `types` and
`netlify` only, so the compiler never sees `tests/`.

---

## 6. What WP-F did not touch

`database/migrations/008`–`011` (byte-identical; no banner lifted). `015` was not applied.
`vault.ts`, `types.ts`, `ntag424.ts` and `bunker.ts` were not modified. No dependency, no
Netlify function file, no database, relay, `.env`, credential, push or branch switch. The
design's decisions, numbering and ordering are unchanged.

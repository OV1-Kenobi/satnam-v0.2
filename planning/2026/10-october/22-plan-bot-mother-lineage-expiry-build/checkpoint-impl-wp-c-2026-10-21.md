---
type: plan
date: 2026-10-21
project: satnam-v0.2
status: in-progress
gate: G3 / WP-C implementation
role: implementation-agent
plan_id: 22-plan-bot-mother-lineage-expiry-build
work_package: WP-C
tags: [bot-mother, c-6, pin-gate, card-authorization, card-counter, bunker-presence, tier-2, satnam-v0.2]
---

# Checkpoint — Implementation WP-C (C-6 dual-use PIN gate, counter store, delegated path)

Session: impl-wp-c-2026-10-21
Plan: 22-plan-bot-mother-lineage-expiry-build
Specification: `09-design-final-engineering-lead.md` §§7.1–7.12, §9 K2/PIN-1..PIN-6, §11.2–11.3, as amended by `13-design-patch-engineering-lead.md` §§3–8 (supersedes `09` where they differ), governed by `11-founder-decision-tap-tiers-and-scope-clarification.md`, cleared by `14-security-verdict-g2d.md`.

Working directory: `C:\Users\ov1kn\Documents\satnam-v0.2`

## Ordered step list

1. Read mandated governance files (AGENTS.md, implementation-agent.md, engineering-lead.md, production-change-policy.md, agent-and-skill-security-policy.md).
2. Read the four design/governance documents for this slice (09, 13, 11, 14).
3. Create this checkpoint. **[mandatory first write]**
4. Read the current source files in full: `src/lib/nfc/pin-gate.ts`, `src/lib/nfc/ntag424.ts`, `src/lib/nip46/presence.ts`, `src/lib/nip46/bunker.ts`, `src/lib/authority/credential.ts`, `src/lib/authority/store.ts`, `src/lib/canonical/json.ts`, `src/lib/vault/types.ts`, `src/lib/vault/vault.ts` (counter methods), `tests/lib/nip46-bunker.test.ts`, `tests/lib/nfc-pin-gate.test.ts`, `package.json`.
5. Record baseline: `git status`, `git log --oneline -5`, existing test/typecheck state.
6. Create `.bak-*` copies of every file to be modified; confirm `.gitignore` excludes them.
7. Step 1 — `src/lib/nfc/pin-gate.ts`: PIN-1..PIN-6.
8. Step 2 — `src/lib/nfc/card-counter.ts`: counter store over the two WP-E VaultOps methods, `navigator.locks`.
9. Step 3 — `src/lib/nfc/card-authorization.ts`: `CardAuthorizationVerifier`.
10. Step 4 — `src/lib/nip46/presence.ts`: nineteen codes at both sites.
11. Step 5 — `src/lib/nip46/bunker.ts`: `authorizeDelegatedRequest`, strict/permissive scope helpers.
12. Tests: nineteen reasons once each, pairing-expiry regression, Tier 2 closed list, tap-and-PIN per Tier 2 act + negative arms, PIN-1..PIN-6, unparseable/absent `not_after`.
13. Verification: `npm test`, `npm run lint`, `npm run build` with real tails and exit codes.
14. Commit locally, stage only this slice's files, reference `22-plan-bot-mother-lineage-expiry-build WP-C`.

## Last completed step

Step 14 — committed; all acceptance evidence recorded below.

## Completion record

Files created:
- `src/lib/nfc/card-counter.ts` — `SerializedCardCounterStore` over `storeNfcCounter`/`getNfcCounter`, with `navigator.locks` when present and a per-card in-process queue otherwise; `advance()` is the only read-check-write path.
- `src/lib/nfc/card-authorization.ts` — `parseSunMessageStrict`, `nip01EventHash`, `buildCardAuthorizationPayload`, `createVaultSunKeyStore`, `createCardAuthorizationVerifier`, `PinGateHandle`, `SigningRequest`, `CardAuthorization`.
- `tests/lib/nfc-pin-gate-integrity.test.ts` (28 tests, PIN-1..PIN-6).
- `tests/lib/nfc-card-authorization.test.ts` (27 tests, C6.1–C6.10 + payload + strict parse).
- `tests/lib/nip46-bunker-authority.test.ts` (34 tests, nineteen reasons + closed list + branded result).

Files modified:
- `src/lib/nfc/pin-gate.ts` — PIN-1..PIN-6; `createOperationToken(payload)`; new `verifyOperationToken`; `PinGateError` with `pin-not-verified` / `pin-state-unreadable` / `pin-uid-invalid`; `PIN_LEASE_MS`; `classifyPinGateUid`; `getUidKind()`; `dispose()`; dead `k1` attempt write removed.
- `src/lib/nip46/presence.ts` — the nineteen codes at BOTH union sites.
- `src/lib/nip46/bunker.ts` — `authorizeDelegatedRequest` (7 args), `DelegatedAuthority`, `AuthorizedSigningRequest` brand, `assertPresenceAndPairingExpiry`, `checkPairingScopePermissive`, `checkPairingScopeStrict`.
- `src/lib/canonical/json.ts` — the `card-authz` domain (7 members) registered in the one canonicaliser.
- `src/hooks/useNfc.tsx` — `createOperationToken(uid, payload)` follows the gate; `'default'` fallback replaced by a null return.
- `tests/lib/nfc-pin-gate.test.ts` — the three `createOperationToken` tests follow the API change (PIN-2).

## Verification (real output)

- `npx vitest run` → Test Files **77 passed | 1 skipped (78)**; Tests **2041 passed | 3 skipped (2044)**; exit **0**. Baseline before this slice: 74/1 files, 1952/3 tests, exit 0.
- `npm run lint` (`tsc --noEmit`) → exit **0**.
- `npm run build` (`tsc && vite build`) → `✓ built in 6.91s`, exit **0**.
- `tests/lib/nip46-bunker.test.ts` **unmodified** (`git status` clean) and passing 16/16 — the regression evidence for `authorizeRequest`.
- Protected range `bunker.ts:163-179` verified byte-identical: the exact 17-line block from the `.bak` is contained verbatim in the new file (script assertion printed `True`).
- `node scripts/check-invariants.mjs` was **not** run as evidence (fail-open on this host per the dispatch).

## Deviations and disclosures (all founder/QA-visible)

1. **`cmac` grammar length.** `09` §7.4 step 1 writes the SUN `cmac` parameter grammar as `^[0-9a-f]{16}$`; `cmac.ts` emits and compares a 16-**byte** (32-hex) RFC 4493 tag and refuses a length mismatch (`cmac.ts:91`). Taken literally, every genuine SUN message fails, and C6.1's happy path is unrepresentable. The implementation uses `^[0-9a-f]{32}$`, refuses everything the stricter reading refuses, and records the contradiction in the module. **Requires Engineering Lead / Security acknowledgement.**
2. **`src/lib/canonical/json.ts` touched.** Not in the dispatch's file list, but that file's own header assigns the `card-authz` payload member set to "the card authorisation gate ... a separate work package" (this one), and design §11.2 makes it the only file that may stringify a hashed payload. The change is additive (one interface, one rule table, one key list, one schema row, one type member); no existing domain's bytes change.
3. **`src/hooks/useNfc.tsx` touched.** Compile-forced by PIN-2's signature change (`npm run lint` fails otherwise) and by C-G2c-6 §8.2's `'default'` fallback removal. No consumer exists.
4. **3d split into its parts.** Performed as one lump, the `not_after` clamp makes a past death date always make `not_after` past, so `expired-binding` and `expired-delegation` could never be reported. The window and the two death-date checks are therefore evaluated in a stated order inside 3d; all checks stay conjunctive and fail-closed, and expiry is still reported before status.
5. **`authorizeRequest` evaluates steps 1-2 twice.** The brief forbids editing `:163-179`; the design requires delegation to a shared helper. Both are honoured: the helper runs first and is authoritative, the protected block is retained byte-identical as an idempotent second evaluation. Deleting it needs the protection lifted.
6. **`@ts-expect-error` assertions in tests are inert.** `tsconfig.json` includes `src`, `types`, `netlify` only, so `npm run lint` never compiles `tests/`. The compile-time claims (C6.12 one-argument token, C6.16 seven-argument delegated call) are recorded as intent; the executed evidence is the runtime refusal and the arity assertions.
7. **The dispatch's "ten typed reasons"** does not match the design's nineteen-code list, which the dispatch's own test clause ("each of the nineteen") confirms. Nineteen were implemented.
8. **`not_after` "unparseable → expired"** is enforced structurally at 3b: the timestamp grammar refuses a non-ISO string before 3d runs, so the test evidence for an unparseable/absent `not_after` is `authority-credential-malformed`. 3d/3f/3i keep the SEC-008 mapping for defence in depth.

## Known limitation (recorded, not fixed)

`authorizeDelegatedRequest` has **no production call site** in this change-group. Its acceptance criteria are proven by unit tests of a function the signing path does not yet call. The suite proves the absence (only `src/lib/nip46/bunker.ts` mentions the predicate; `authorizeRequest` contains no call to it). The gate language must say this rather than present it as enforcement.

## Commit

- `43a8612` — `feat(nfc,nip46): C-6 dual-use PIN gate, card authorisation + counter store, delegated Tier 2 path [22-plan-bot-mother-lineage-expiry-build WP-C]`.
- 11 files, +3592 / −93. Working tree clean for `src`, `netlify`, `tests`, `database`.
- No push, no branch switch (still `master`). `.bak-wpc-2026-10-21` copies of the six modified files exist and are git-ignored (`git status --ignored` shows them as `!!`).

## Child processes spawned

None. No server, browser, backend or long-running process was launched in this session.

## Baseline

- HEAD: `c469a89` (WP-E), on `master`. No branch switch (dispatch forbids it).
- `npx vitest run`: Test Files 74 passed | 1 skipped (75); Tests 1952 passed | 3 skipped (1955); exit 0.
- `npm run lint` (`tsc --noEmit`): exit 0.
- `.gitignore` line 24 `*.bak-*` — backups are excluded (confirmed).

## Implementation notes recorded during reading (decisions, not assumptions)

1. `canonical/json.ts` declares the five domain names but implements four schemas; the `card-authz` payload member set is explicitly assigned by that file's own header to "the card authorisation gate ... a separate work package" — i.e. this one. Adding the `card-authz` schema there is required so the card payload is canonicalised by the one leaf module rather than by a second stringifier.
2. `card-authz` grammar: 7 members per §7.3 — `card_uid`, `event_hash`, `kind`, `operation`, `subject_pubkey`, `sun_counter`, `token_version`.
3. `ntag424.ts` `decodeSUNMessage` is private; the only reachable reuse point is the exported `verifySUNMessage(sunMessage, sunKeyHex, lastKnownCounter?)` on `ntag424Manager`. The strict-parsed values are re-emitted as a canonical `?uid=..&ctr=..&cmac=..` string so the lenient decoder cannot see anything the strict parser refused.
4. `verifySUNMessage` is called **without** `lastKnownCounter` (CMAC only); the counter floor is enforced by the mandatory store's serialised `advance()`, so CMAC failure and counter replay map to different typed reasons.
5. `cmac.ts` `buildSunSv2` requires a 7-byte UID, so a grammar-valid 8..16-hex UID that is not 14 hex cannot produce a valid CMAC and fails closed as `card-sun-invalid`. Pre-existing constraint, not changed here.
6. `authorizeRequest` lines 163-179 are protected by the brief. The shared first-two-checks helper is called by both paths; `authorizeRequest` keeps its original inline block byte-identical, so the two predicates are evaluated twice on that path (idempotent, no side effects, no security effect). The duplication is the cost of the prohibition and is commented at the call site.
7. `useNfc.tsx` must follow the `createOperationToken` signature break or `npm run lint` fails; the C-G2c-6 `'default'` fallback removal is also there. Both are compile/design-forced and disclosed in the report.

## Child processes spawned

None yet. (Spawn-and-reap discipline: any process launched will be recorded here with PID and reap state.)

## Disclosure

- Files read so far: the five mandated Livingry governance files, and `09`, `13`, `11`, `14` from this plan folder. All read in full.
- No shell command has been run yet at the time this checkpoint was written.
- No file under `src/`, `netlify/` or `tests/` has been modified yet.

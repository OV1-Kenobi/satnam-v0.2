# Checkpoint — wp-marmot-assess-retry-2026-09-30

- session id: wp-marmot-assess-retry-2026-09-30
- plan id: 30-plan-relay-data-architecture
- task: Security-Agent assessment of Marmot (MLS over Nostr, as shipped in White Noise v2) as a protection layer for user data resting on relays. Assessment only — no code written, no commits, no pushes, no installs, no live or database contact, never open any .env. Marmot / White Noise are REFERENCE ONLY (patterns, never authority); no library adopted.
- childPids: []
- status: **COMPLETE**
- artifact: `planning/2026/09-september/30-plan-relay-data-architecture/wp-marmot-assessment.md` (189 lines)

## Ordered steps

- [x] STEP-02 — Read fully wp-eval1-data-inventory.md (296 lines; 22 tables; 20 STAY-SERVER / 2 MIRROR / 0 MOVE; RV1–RV9)
- [x] STEP-03 — Read fully wp-eval3-threat-review.md (147 lines; F-INV-01 through F-INV-08; verdict Blocked)
- [x] STEP-04 — Read fully wp-eval2-mirrors-design.md (231 lines; M-1 + M-2 field-split; Supabase-wins; six-rule verification; derived-data marking; RV-M1–RV-M6)
- [x] STEP-05 — Temp parent verified present (`Test-Path` → True); `git clone --depth 1 https://github.com/marmot-protocol/marmot` into `C:\Users\ov1kn\AppData\Local\Temp\opencode\marmot-ref` (EXIT=0). No other folder created; no repo content executed; Flutter app NOT cloned
- [x] STEP-06 — Read `README.md`, `mip-coverage.md`, `principles.md`, `transports/nostr.md`, `foundation/mls-protocol.md` from the clone. **No `EE.md` or `MIP-*.md` exist at master** (the clone's only MIP artifact is the historical map `mip-coverage.md`); located EE.md + MIP-00…MIP-05 at the pre-replacement commit `cc73aa82f09edb51fd8353509b9297b9b7469fb2` (parent of `c47436a` "Replace Marmot docs with v2 spec", 2026-07-02) and read them via read-only web fetch
- [x] STEP-07 — Read-only web fetches only (no clone): white noise `README.md` + `REPOS.md`, and `whitenoise-android` / `whitenoise-ios` / `whitenoise-linux` READMEs for v2 at-rest behaviour; NIP-03, NIP-17, NIP-42 raw text. All eight starting facts checked and reported with verdicts (MIP-04 "HKDF from the group secret" carries one correction: v2 needs the **random** nonce stored in `imeta` `n`, and v1 is deprecated and MUST be rejected)
- [x] STEP-08 — Drafted `wp-marmot-assessment.md` answering (a)–(f) + Assumptions + Requires Verification (RV-M1–RV-M8) + verdict + handoff
- [x] STEP-09 — Findability footer: file exists (`EXISTS=True`); one grep round-trip `Select-String -Pattern 'the relay can read our metadata and can still refuse to serve us'` → 2 matches, line 77 (substantive) + line 178 (the footer's own quoted command, as in wp-eval2-mirrors-design.md §12). A first candidate pattern was found to hit only its own footer quotation and was replaced; counts are from the re-run
- [x] STEP-10 — Final checkpoint update; returning COMPLETED with evidence

## Step log

- 2026-09-30 — STEP-01 complete: retry checkpoint created first, before any other tool call. Prior session (wp-marmot-assess-2026-09-30) reached STEP-05 with steps 02–04 flagged complete; this retry re-read the three artifacts in full rather than trusting the flag.
- 2026-09-30 — STEP-02/03/04 complete: all three wave-1 artifacts read in full.
- 2026-09-30 — STEP-05 complete: clone at `07da8ffbfa7aa6c1e73e8e326085d0c47dc298e7` (2026-09-30 12:32:50 +0200).
- 2026-09-30 — STEP-06/07 complete: adopted spec read locally; MIP-era EE.md + MIP-00…04 read in full, MIP-05 read in full; White Noise per-platform READMEs read; NIP-03/17/42 read. Not read (recorded as RV-M1): MIP-era `threat_model.md` (95 KB), `data_flows.md`, `dependency_reqs.md`, and the `flutter-final` Flutter sources.
- 2026-09-30 — STEP-08/09/10 complete: artifact written and verified; footer counts reconciled to the actual re-run.

## Result in one line

FS/PCS are real content-confidentiality gains that leave every disposition in the inventory and every blocker in the threat review unchanged; the two designed mirrors must **not** be MLS-wrapped (they are public-by-design); the only plausible future MLS scope is a **new private messaging scope that does not currently exist**.

## Evidence summary

- Artifact: `planning/2026/09-september/30-plan-relay-data-architecture/wp-marmot-assessment.md` — `Test-Path` → True; 189 lines; grep round-trip 2 hits (line 77 substantive, line 178 footer self-quote).
- Reference clone (read-only, no execution): `C:\Users\ov1kn\AppData\Local\Temp\opencode\marmot-ref` @ `07da8ffbfa7aa6c1e73e8e326085d0c47dc298e7`.
- MIP-era pins (read-only web fetch): `cc73aa82f09edb51fd8353509b9297b9b7469fb2` for `EE.md`, `00.md`–`05.md`.
- Deletion disposition: **N/A** (nothing deleted, hidden, or quarantined). Preserve artifact: **N/A**.
- Commit evidence: **no commit**. `git status --porcelain` on `satnam-v0.2` scoped to this plan folder shows only the pre-existing untracked planning directory (`?? planning/2026/09-september/30-plan-relay-data-architecture/`) — this session created no tracked change anywhere.
- Boundaries: no code, no commits, no push, no installs, no live contact, no database contact; no `.env` file opened; no repository content executed; no library adopted.

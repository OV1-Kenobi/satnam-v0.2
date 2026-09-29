# Checkpoint — WP-BUILD-03 Implementation

- Session id: wp-build03-impl-2026-09-28
- Plan id: 28-plan-n424-mfa-lnbits-removal
- Plan file: `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-build03-plan.md` (marker WP-BUILD-03-PLAN-2026-09-28, 763 lines, read in full)
- Security verdict: `...\wp-build03-sec-plan-verdict.md` (marker WP-BUILD-03-SEC-PLAN-VERDICT-2026-09-28, 103 lines, read in full; conditions C1-C9; task folds in C1-C5)
- Work tree: `C:\Users\ov1kn\satnamd` (all commands run from here)
- Modality: text-only Tier 0
- childPids: []

## Ordered steps

1. Write this checkpoint (first write).
2. Verify workspace trust + git baseline at `C:\Users\ov1kn\satnamd`: HEAD `563a89616a86804c6d197efe4fa312f608fb2ed7`, chain `6fcc14f` -> `b977e4c` -> `5ff48e3` -> `c7c82f6` -> `171043a` -> `563a896`, clean tracked tree, `.bak-vault-2026-09-28` untracked; confirm no `.env` read; confirm package scripts; record.
3. RV-1 baseline gates BEFORE edits: `npm run type-check` (exit 0) and `npm test` (9 files, 123 passed / 1 skipped); record raw outputs.
4. C4 CSPRNG proof: read `generateIssuerKey` implementation in `src/lib/nfcIssuer.ts`; record code path (expect `crypto.randomBytes(16)`); escalate if not CSPRNG.
5. Step 1 — `src/lib/vault/index.ts`: `.bak-wp-build03-2026-09-28` snapshot BEFORE edit; apply 1a isRevoked fail-closed, 1b releaseWithPin fixed reason, 1c loadIssuerKey, 1d getCounterState, 1e clearRevokeMark; acceptance `npm run type-check && npx vitest run tests/wp06-vault-custody.test.ts`.
6. Step 2 — `src/lib/vault/storage.ts`: `.bak-wp-build03-2026-09-28` snapshot BEFORE edit; atomicIncrementCounter preserve fields; acceptance monotonic + storage vitest runs.
7. Step 3 — `src/lib/nfcIssuer.ts`: `.bak-wp-build03-2026-09-28` snapshot BEFORE edit; delete verifyScanStub + commented mounts; add deriveCardId, parseScanPayload, verifyScanMac, createRateLimiter (with C1 bounded-keys cap), issuerRateLimiter, scanUri/SCAN_BASE; acceptance `npm run type-check`.
8. Step 4 — `src/index.ts`: `.bak-wp-build03-2026-09-28` snapshot BEFORE edit; add imports + flag gate + five mounts after `initVault()`; C2 coarse per-IP scan cap before issuer-key load; acceptance `npm run type-check`.
9. Step 5 — create `tests/wp06-issuer-mounts.test.ts`; run the 8 exact acceptance commands (full file, -t "scan", -t "init", -t "provision", -t "rate", -t "corrupt", -t "flag", type-check, npm test).
10. Package exit gate: grep evidence (verifyScanStub zero; k0|k1|k2|k3|k4 in index.ts response paths zero), diff vs allow-list, package.json/package-lock.json diff empty, secret-shaped scan on diff.
11. Boundary commit at passed gate (Work-Package Commit Rule 2026-09-03) referencing WP-BUILD-03/plan id; NO push.
12. Reap children with evidence (record PIDs, verify exits, port 18778 free).
13. Write implementation report with evidence, C1-C5 fold-in records (C3 crash-window analysis, C4 CSPRNG proof, C5 prod-key scope), deletion disposition, preserve artifacts (git chain + .bak names), commit evidence, findability footer (file-existence + one grep round-trip).

## Last completed step

Step 3 (RV-1 baseline gates BEFORE edits: `npm run type-check` exit 0; `npm test` 9 files passed, 123 passed / 1 skipped, exit 0; outputs captured in session transcript). Next: Step 1 vault/index.ts edits (snapshot then apply 1a-1e).
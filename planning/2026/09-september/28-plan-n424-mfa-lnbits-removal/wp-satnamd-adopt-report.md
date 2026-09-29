---
type: review
date: 2026-09-28
project: n424-mfa-lnbits-removal
status: complete
tags: [satnamd, adopt-existing, git-init, gitignore, inventory, n424]
---

# Adopt-prep assessment — unversioned satnamd tree (founder decision 2A adopt-existing)

Marker: WP-SATNAMD-ADOPT-2026-09-28.

## Objective

Assess the existing unversioned tree at C:\Users\ov1kn\satnamd for adoption under founder decision 2A (adopt-existing): read-only inventory, .gitignore adequacy verdict, conditional local-only git init, and the exact remote-creation details still needed from the founder. No commits, no remote creation, no pushes, no installs, no live contact, no credential access were performed.

## Inputs used

The Bot-Mother review read in full at C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\bot-mother-review.md (79 lines; satnamd reality section taken as the baseline — dry stubs were not re-proved, only extended). On-disk reads in C:\Users\ov1kn\satnamd: top-level directory listing, src listing, src\lib listing, src\lib\auth listing, src\lib\nfc listing, tests listing, scripts listing, bin listing, dist listing, package.json (42 lines), tsconfig.json (21 lines), README.md (135 lines), .env.example (33 lines), .gitignore (6 lines, 51 bytes). The file C:\Users\ov1kn\satnamd\.env was observed in listings only and was never opened, printed, or copied. Log files were noted by filename only and never tailed. The checkpoint at C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\checkpoint-wp-satnamd-adopt-2026-09-28.md was written first and updated after every step.

## What was found — read-only inventory of C:\Users\ov1kn\satnamd

Top-level entries (15): .env, .env.example, .gitignore, bin/, dist/, node_modules/, package-lock.json, package.json, README.md, satnamd.err.log, satnamd.log, scripts/, src/, tests/, tsconfig.json. After the STEP-4 git init, .git/ is a 16th entry (the only mutation; see evidence below).

Source tree: src/ holds index.ts (412 lines) plus lib/. src\lib/ holds 12 entries: auth/, botMother.ts, bunker.ts, capability.ts, config.ts, mandate.ts, nfc/, nfcIssuer.ts, paymentBroker.ts, registrar.ts, signerProxy.ts, strfry.ts. auth/ holds pinVerifier.ts (1 file). nfc/ holds challenge.ts and verifier.ts (2 files). src\index.ts wires Express with Bearer gating, NFC challenge plus activate plus sign plus bunker-connect plus capability plus mandate plus pay plus pay-preview routes, and ends with two commented Phase-0 dry mount lines for botMother and nfcIssuer. This matches the Bot-Mother review baseline (dry birth stub, commented mounts, unwired directory mirror).

Tests tree: 6 files — wp01-gate.test.ts, wp02-gate.test.ts, wp03-f1-fix.test.ts, wp03-gate.test.ts, wp04-payment-broker.test.ts, wp05-signer-proxy.test.ts. No test was run under this instruction.

Scripts tree: 4 files — hash-pin.ts, live-wp04-test.mjs, mock-lnbits.ts, mock-nfc-tap.ts. The name live-wp04-test.mjs signals a live-contact-capable script; it was listed only and never run (live contact is outside this authorization).

Bin: 1 file — satnam-hermes-signer.mjs, matching the package.json bin entry for satnam-hermes-signer.

Docs and readme claims: no docs/ folder exists; documentation is README.md (135 lines). Claims on disk: NTAG 424 tap plus 6-digit PIN becomes a 20-minute narrow agent capability; endpoints cover health, nfc-challenge, activate, sign, bunker-connect, capability inspect and revoke, mandate create/inspect/query/revoke, pay, and pay-preview; security notes claim HMAC-SHA256 simulation of 424 crypto with an AES-CMAC placeholder at src/lib/nfc/ntag424.ts, bcrypt PIN with 5-tries lockout, and no secrets in logs; Hermes integration claims a local proxy (not native NIP-46, deferred); provenance cites planning paths under Livingry-Company-OS planning 2026/09-september/16-plan-hermes-satnam-omega-integration. Provenance-path existence was not re-verified here.

package.json dependencies: name satnamd, version 0.1.0, private true, type module, engines node >= 20.0.0. Direct dependencies (all caret-pinned): @noble/secp256k1 ^1.7.1, bcryptjs ^3.0.2, bolt11 ^1.2.0, cors ^2.8.5, dotenv ^16.4.5, express ^5.1.0, nostr-tools ^2.15.0, qrcode ^1.5.4, uuid ^11.1.0. Dev dependencies (all caret-pinned): @types/bcryptjs, @types/cors, @types/express, @types/node, @types/uuid, tsx ^4.20.3, typescript ^5.9.2, vitest ^3.2.4. Caret-on-pre-one-dot-zero verdict: no direct dependency is on a 0.x line — every direct dep is >= 1.0.0 — so there is no caret-on-0.x money-code instance to flag in the direct set. The residual flag is that all nine runtime deps float on caret (minor plus patch float, including money-adjacent bolt11, nostr-tools, and secp256k1); exact pinning plus lockfile enforcement belongs to a future hardening instruction, not this assessment. Absence checks: noble-ciphers is absent (confirms the Bot-Mother baseline that the real AES-CMAC upgrade needs a new founder-gated dependency), and clink-sdk (CLINK kit) is absent (confirms the baseline that any live enroll path needs a new founder-gated dependency). @noble/secp256k1 is present but is a signing curve library, not the cipher package.

tsconfig strictness: strict true, target ES2022, module and moduleResolution NodeNext, esModuleInterop and allowSyntheticDefaultImports true, declaration plus declarationMap plus sourceMap true, resolveJsonModule true, skipLibCheck true, forceConsistentCasingInFileNames true, types node only, include src only, exclude node_modules, dist, and tests. Strict is on, but skipLibCheck true softens third-party checking and tests are excluded from the build.

Log files presence: satnamd.log and satnamd.err.log exist at the tree root. Presence only is recorded; contents were never opened or tailed because logs can carry bearer material. Both match the *.log ignore pattern (see verdict).

Other presence notes: .env exists (secret-bearing; never opened — presence recorded as a risk only). .env.example exists (33-line template with placeholder values; safe to read). node_modules/ exists. package-lock.json exists. dist/ exists with index.js, index.d.ts, maps, and lib/ (build output on disk; future commits will exclude it via dist/).

## .gitignore verdict: ADEQUATE (proceed to init was authorized)

.gitignore content (6 lines, 51 bytes):

```
node_modules/
dist/
.env
*.log
.DS_Store
coverage/
```

Coverage check: .env is covered by line 3 (.env); node_modules is covered by line 1; dist is covered by line 2; logs are covered by line 4 (*.log matches satnamd.log and satnamd.err.log; no logs/ directory exists on disk); OS cruft is covered by line 5 (.DS_Store). Verdict is ADEQUATE for a safe local git init: the secret-bearing .env will be ignored, build output and dependencies will be ignored, and logs will be ignored. Non-blocking gaps recorded for a future hardening instruction (file not edited here): the .env line covers only the exact .env filename and not .env.* variants; OS cruft covers macOS .DS_Store only and not Windows Thumbs.db or Desktop.ini; npm-debug logs are covered only via the generic *.log pattern. No edit was made to .gitignore under this instruction.

## Git-init evidence (local only, founder-directed under 2A)

Init command `git init` with workdir C:\Users\ov1kn\satnamd returned: `Initialized empty Git repository in C:/Users/ov1kn/satnamd/.git/`. NO git add, NO git commit, NO remote add, and NO push were run.

Verification: Test-Path .git returned True; `git rev-parse --git-dir` returned `.git`; `git check-ignore -v .env` returned `.gitignore:3:.env  .env` (ignored by line 3); `git check-ignore -v .env.example` returned exit 1 (template correctly NOT ignored). `git status --short --untracked-files=all` listed 31 untracked paths (including .env.example, .gitignore, README.md, bin, package files, scripts, src files, tests, tsconfig.json) with the bare .env correctly absent — the .env-appears check returned empty, so no BLOCKED condition for a future add/commit on secrecy grounds from this vector. Directory listing with hidden files shows .git alongside bin, dist, node_modules, scripts, src, tests, .env, .env.example, .gitignore, package files, README.md, both .log files, and tsconfig.json.

## Remote details still needed from the founder

No remote was created (remote creation is an external action outside this authorization). Before any future push can be authorized, the founder must supply all three: (1) the hosting account or organization that will own the repo, (2) the exact repository name to create, and (3) visibility — recommended private, consistent with a tree that holds money-path code and a live .env alongside it. No remote URL is assumed and no push target exists.

## Assumptions and conflicts

It is assumed founder decision 2A (adopt-existing) is the standing authority for the local-only git init performed here, and that the Bot-Mother review's satnamd reality section is an accurate baseline extended rather than re-proved. It is assumed the .gitignore adequacy bar for init is secrecy safety (the .env ignores correctly), not ideal hygiene — the noted gaps are future hardening, not init blockers. No conflict with recorded context was encountered in this work package.

## Claims requiring verification

Gate re-runs from the Bot-Mother review remain unverified here (typecheck, dependency count, invariants) because no install, test, or typecheck was run under this instruction. Directory mirror parity between birthed and manual records, birth rate-limit plus replay behavior once wired, real-CMAC vector conformance, hardware scan behavior, tap-plus-PIN signing through the bunker, backup restore, threshold plus revoke across birthed shares, and the full scanner suite all remain Requires Verification. The README provenance paths and the live-wp04-test.mjs script contents were not examined. The .git directory health beyond init plus status plus rev-parse was not verified (no fsck, no commit, no remote).

## Risks, blockers, or dependencies

The tree itself is unbacked-up: no preserve artifact (branch, stash, or snapshot) was created here, and no commit exists yet, so a disk event before the first boundary commit loses work — this is the single largest ongoing risk. The live .env sits beside the code with no history and no backup; its presence is the standing secret-handling risk (content never accessed). Carets on all runtime deps allow float on money-adjacent code until a pinning instruction lands. dist/ build output and node_modules/ exist on disk but are now git-ignored going forward. The live-capable script name (live-wp04-test.mjs) and the placeholder bridge/relay destinations from the baseline remain deferred external-action risks. No blocker to a future first-commit instruction was found on secrecy grounds (.env ignores correctly), but that instruction must still come from the founder with its own scope.

## Recommended next action

Founder supplies the three remote-creation details (account or org, repo name, visibility with private recommended) and, as a separate explicit instruction when ready, authorizes the first boundary commit scope plus the .gitignore hardening lines (if wanted) — no further git action is taken until then.

Founder approval required: Yes (remote-creation details and any future add/commit/push scope).

## Commit evidence, mutation report, deletion and preserve disposition, modality

Commit evidence: no commit was created; commits await a future instruction. Mutation report: the sole write into C:\Users\ov1kn\satnamd is the .git/ directory created by the founder-directed local-only `git init`; no file in the tree was edited, and .gitignore was deliberately not edited. Deletion disposition: N/A — nothing was deleted, removed, hidden, or quarantined. Preserve artifact: N/A — no preserve artifact was created here; the tree itself is unbacked-up and that is stated above as a risk. Modality: text-only, Tier 0 (no image, screenshot, chart, diagram, or video source was used).

## Findability footer

File existence: this artifact exists at C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-satnamd-adopt-report.md (confirmed by successful write). Grep round-trip: search for marker WP-SATNAMD-ADOPT-2026-09-28 in the plan folder returned 2 matches, both in this file (marker line plus this footer line — one grep round-trip completed and recorded here).

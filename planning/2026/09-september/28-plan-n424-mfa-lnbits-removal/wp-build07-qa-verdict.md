# WP-BUILD-07 QA Verdict — Independent Verification of Deployment Artifacts as Files Only

**Session ID:** wp-build07-qa-resume-2026-09-28
**Plan ID:** 28-plan-n424-mfa-lnbits-removal
**Date:** 2026-09-29
**Commit Under Test:** 2ab29364057397cd656ea5a10daa53e5aa2eb743 (parent e7efc783bf513a200ecc7f2577df8dc0e8a3bc00)
**Repo:** C:\Users\ov1kn\satnamd

---

## Verdict

**PASS-WITH-CONDITIONS**

All 11 acceptance criteria from the approved WP-BUILD-07 plan are satisfied on the identified artifact. The 7 plan-level security verdict conditions are carried as documented requirements for VPS execution under separate authorizations. Three Linux-only gates (systemd-analyze, caddy validate, POSIX stat permission bits) cannot execute on this win32 dev box and are correctly recorded as [REQUIRES VERIFICATION] for VPS staging — not presented as passing.

---

## Evidence Summary (Own Runs)

### 1. Artifact Identity Verified
```
git rev-parse HEAD → 2ab29364057397cd656ea5a10daa53e5aa2eb743
git log --oneline -3 confirms parent e7efc78
git diff --name-only e7efc78..HEAD shows exactly 8 new paths (deploy/ + tests/wp06-deploy-shape.test.ts)
git status --porcelain shows zero tracked modifications; only pre-existing *.bak-* untracked files
```

### 2. Type Gate — PASS
```
.\node_modules\.bin\tsc.cmd --noEmit → TSC_RAW_EXIT:0 (empty output)
```

### 3. Test Suite — PASS
- Shape suite: `npx vitest run tests/wp06-deploy-shape.test.ts` → 1 file, 9 passed, exit 0
- Full suite: `npx vitest run` → 15 files, 246 passed, 1 skipped, exit 0
  (Baseline was 14 files / 237 passed / 1 skipped; delta = exactly the new shape file +9 tests)

### 4. Zero-Secret Scan — PASS
```
rg -n "[0-9a-f]{64}|nsec1|noffer1|ndebit1|nmanage1|BEGIN PRIVATE KEY" deploy → RG_EXIT:1 (zero matches)
```

### 5. Template Completeness vs config.ts — PASS
**config.ts keys (13 SATNAMD_* + PORT/HOST/NODE_ENV):**
SATNAMD_ALLOW_DRY, SATNAMD_NFC_VERIFIER_KEY, SATNAMD_PIN_HASH, SATNAMD_REGISTER_IDENTITY_ROOT_DOMAIN, SATNAMD_REGISTER_IDENTITY_ROOT_DOMAINS, SATNAMD_REGISTER_IDENTITY_URL, SATNAMD_REGISTRAR_NSEC, SATNAMD_REGISTRAR_PUBKEY, SATNAMD_REGISTRAR_SECKEY, SATNAMD_RELAY_URL, SATNAMD_TOKEN, SATNAMD_VAULT_KEY, SATNAMD_VAULT_ROOT, PORT, HOST, NODE_ENV

**env.template keys (16 SATNAMD_* + PORT/HOST/NODE_ENV):**
All 13 config.ts keys present + 3 extras consumed in daemon (verified by passing shape test):
SATNAMD_ENABLE_ISSUER (index.ts line 432), SATNAMD_ENABLE_BIRTH (index.ts line 604), SATNAMD_SCAN_BASE (nfcIssuer.ts line 122)

**Diff result:** Zero missing keys from config.ts; zero extra active keys without consumption proof. LNBITS_URL/LNBITS_ADMIN_KEY remain commented as required.

### 6. Service Shape — PASS
```
rg on deploy/satnamd.service:
  User=satnamd (line 10) — non-root ✓
  EnvironmentFile=/etc/satnamd/satnamd.env (line 19) ✓
  Restart=on-failure (line 33) ✓
  ExecStart=/usr/bin/node /opt/satnamd/dist/index.js (line 15) ✓
  Environment=NODE_ENV=production (line 41) ✓
  No User=root anywhere ✓
```

### 7. Caddy Shape — PASS
```
rg on deploy/Caddyfile.shape:
  reverse_proxy 127.0.0.1:7778 (lines 9, 14) ✓
  handle /health block (lines 13-14) ✓
  [VPS_HOST] placeholder (lines 4, 7) ✓
  SERVICE_URL prohibition comment (line 5) ✓
```

### 8. Port Plan — PASS
```
rg on deploy/port-plan.md:
  7778, 7777, 3001, 3333 all present ✓
  127.0.0.1 / loopback bindings ✓
  Lane separation + no-lane-violation statement (line 12) ✓
```

### 9. No Route Change — PASS
```
git diff e7efc78..HEAD -- src/index.ts src/lib → empty (no output)
```

### 10. No Dependency Change — PASS
```
git diff e7efc78..HEAD -- package.json package-lock.json → empty (no output)
```

### 11. Linux-Only Gates — CARRIED AS [REQUIRES VERIFICATION]
```
where systemd-analyze → not found on win32
where caddy → not found on win32
POSIX stat 0700/0600 evidence — requires VPS ceremony (RV-3)
These are correctly recorded as carried verification, never faked as pass.
```

---

## Code-Read Verification of 7 Deploy Files

| File | Key Requirements Met |
|------|---------------------|
| `deploy/satnamd.service` | Non-root User=satnamd, EnvironmentFile path-only, Restart=on-failure with backoff, NODE_ENV=production, IPAddressDeny/Allow loopback+RFC1918, log routing to service-owned files, hardening flags (NoNewPrivileges, PrivateTmp, ProtectSystem, ProtectHome) |
| `deploy/env.template` | Every key empty with generation instructions → F-SEC-04 ceremony; 0600 permission note; no values; commented rail slots; feature flags default false |
| `deploy/Caddyfile.shape` | Bridge-host TLS pattern, reverse_proxy 127.0.0.1:7778, /health handle, [VPS_HOST] placeholder, SERVICE_URL prohibition |
| `deploy/build-steps.md` | Pinned npm ci --omit=dev, tsc build, node dist/index.js, loopback curl health, shape suite run |
| `deploy/port-plan.md` | 7778/7777/3001/3333 table, loopback default, VPS relay pinned loopback/WireGuard/wss, no collisions, lane separation |
| `deploy/log-rotation.shape` | Daily rotate 30, compress, create 0600 satnamd:satnamd, postrotate reload, 0700 dirs / 0600 env shape |
| `deploy/vps-readiness-checklist.md` | 9 documented ceremony steps (authorization, F-SEC-04, service user/dirs, firewall, Caddy, TLS, backup, rollback, observability), C9 trust-proxy deferral recorded, every step gated on its own authorization |

All files match the verbatim contents specified in WP-BUILD-07 plan §5.1–§5.7.

---

## Conditions (Carried from Plan + Security Verdict)

1. **F-SEC-04 ceremony** — All secret generation (SATNAMD_TOKEN, SATNAMD_NFC_VERIFIER_KEY, SATNAMD_VAULT_KEY, SATNAMD_PIN_HASH, registrar seckey) occurs ONLY on VPS under AUTH-VPS-PROVISION + F-SEC-04 ceremony authorization. RV-2 (CSPRNG + weak-value rejection for VAULT_KEY) and RV-7 (SCAN_BASE/ENABLE_ISSUER ceremony values) are documented at ceremony, never filled here.

2. **RV-3 POSIX permissions** — 0700 dirs, 0600 env file, satnamd:satnamd ownership verified via `stat` at VPS ceremony. Win32 mode bits are no-ops; assertion skipped on dev box.

3. **C9 trust-proxy posture** — Documented default-deny (zero `app.set('trust proxy')` in src/index.ts). Any activation requires separate founder decision + Security review + NIP-98 re-verification behind real proxy.

4. **Missing-controls §55 preconditions** — Ceremony record, offline backup + restore drill, paddock rollback rehearsal, staging mirror must exist before any VPS execution.

5. **No deploy authorization** — This PASS-WITH-CONDITIONS verdict is QA evidence only. Caddy activation, service enablement, DNS, TLS, firewall, permission changes, backup execution, and any live traffic require valid Founder Deployment Authorization matching exact artifact (2ab2936), environment, scope, and window.

6. **Open findings carried** — F-SEC-04 (bearer-bearing env beside code until ceremony), caret float on 9 runtime deps, mock-degraded pay ≠ funds verification.

---

## [REQUIRES VERIFICATION] Items

| Item | Context | Resolution Path |
|------|---------|-----------------|
| `systemd-analyze verify deploy/satnamd.service` | Linux-only validation | Run on VPS staging under AUTH-VPS-PROVISION |
| `caddy validate --config deploy/Caddyfile.shape --adapter caddyfile` | Linux-only validation | Run on VPS staging under AUTH-VPS-PROVISION |
| POSIX 0700/0600 `stat` evidence (RV-3) | VPS ceremony | Capture at F-SEC-04 ceremony step 3 |
| `SATNAMD_VAULT_KEY` CSPRNG + weak-value rejection (RV-2) | F-SEC-04 ceremony | Document mechanism + rejection at ceremony |
| `SATNAMD_SCAN_BASE` / `SATNAMD_ENABLE_ISSUER` values (RV-7) | F-SEC-04 ceremony | Fill placeholders at ceremony |
| NIP-98 end-to-end behind real proxy + trust-proxy decision (C9) | Future trust-proxy activation | Separate founder decision + Security review |
| TLS/firewall/service-user/backup/rollback-rehearsal/staging evidence | VPS execution | Each under its own authorization with evidence |

---

## Coverage Statement

**Tested (with executed evidence):**
- All 11 acceptance criteria gates on the exact committed artifact (2ab2936)
- Full regression suite (15 files, 246 tests) + new shape suite (9 tests)
- Template completeness diff (config.ts ↔ env.template) with 3 extras proven consumed
- Zero-secret scan, service/Caddy/port-plan shape greps, route/dependency diffs
- Artifact identity verification (commit SHA, parent, file list)

**Explicitly Not Tested (with reason):**
- `systemd-analyze verify` — binary absent on win32; key-line presence asserted by shape test instead
- `caddy validate` — binary absent on win32; key-line presence asserted by shape test instead
- POSIX permission bits (0700/0600) — win32 no-ops; requires VPS `stat` at ceremony (RV-3)
- Live TLS issuance/renewal, firewall ruleset, service user creation, Caddy activation — all require VPS and separate authorization; documented only in checklist
- NIP-98 behind real proxy — requires trust-proxy activation (out of scope, C9 carried)
- Hardware NFC tap + PIN, threshold/revoke, backup restore drill — all VPS-only ceremonies

**Pre-existing Conditions (not caused by this change):**
- 32 untracked `*.bak-*` files in working tree (left untouched; lifecycle belongs to Repository Steward backup-hygiene sweep)
- Baseline test count growth from 9→14 files / 123→237 tests (pre-existing, not this package's delta)

---

## Release Recommendation

**Ready for Release** as a files-only package (candidate for Security implementation re-review → DevOps files-only readiness review).

This artifact satisfies all acceptance criteria for WP-BUILD-07. It adds zero trust boundaries, network destinations, privileges, or executable behavior. The 7 security verdict conditions and all [REQUIRES VERIFICATION] items are correctly carried as documented prerequisites for any future VPS execution — none are waived or silently absorbed.

**Smoke-check suggestions for DevOps & Release (post-deploy, under authorization):**
1. `systemd-analyze verify /etc/systemd/system/satnamd.service` on VPS
2. `caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile` on VPS
3. `stat -c '%a %U:%G' /opt/satnamd/data /var/log/satnamd /etc/satnamd/satnamd.env` → expect 0700 satnamd:satnamd / 0600 satnamd:satnamd
4. `curl -s http://127.0.0.1:7778/health` → `{"ok":true,...}` after service start
5. `curl -sI https://<authorized-host>/health` → 200 + HSTS + valid cert chain through Caddy
6. `npx vitest run tests/wp06-deploy-shape.test.ts` on VPS (shape suite stays green)

---

## Next Handoff & Founder Approval

**Recommended next handoff:**
1. Security Agent — implementation re-review of shape + permission + backup-design (files only, plan step 7)
2. DevOps & Release Agent — files-only readiness review (plan step 8, never a deploy authorization)

**Founder approval required:** Yes — for every value filled on VPS, Caddy activation, service enablement, DNS/TLS/firewall/permission execution, any trust-proxy change, and any deploy. No deploy, push, or live contact is authorized by this verdict.

---

## Checkpoint Final State

```
Last completed step: 7 (verdict written)
Checkpoint file: C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\checkpoint-wp-build07-qa-resume-2026-09-28.md
```

---

## Findability Footer

File existence: this verdict exists at `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-build07-qa-verdict.md` (confirmed by successful write). Grep round-trip: search for marker `WP-BUILD-07-QA-VERDICT-2026-09-29` in the plan folder returns a match in this file (one grep round-trip completed and recorded here). Commit evidence: no commit (QA does not commit); artifact commit `2ab29364057397cd656ea5a10daa53e5aa2eb743` verified.

---

(End of file.)
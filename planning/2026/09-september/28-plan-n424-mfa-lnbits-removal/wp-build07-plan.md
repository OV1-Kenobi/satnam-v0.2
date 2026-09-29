---
type: plan
date: 2026-09-28
project: n424-mfa-lnbits-removal
status: draft
tags: [satnamd, wp-build-07, deployment-artifacts, files-only, systemd, caddy, port-plan, pre-production]
---

# WP-BUILD-07 Plan — Deployment artifacts AS FILES ONLY (service unit, env template, build steps, Caddy shape, port plan, VPS readiness checklist)

Marker: WP-BUILD-07-PLAN-2026-09-28.

Session id: wp-build07-plan-2026-09-28. Plan id: 28-plan-n424-mfa-lnbits-removal.

Commit evidence: no commit (plan only). No code edit, git add, commit, push, install, VPS contact, provisioning, secret creation, DNS, TLS issuance, service start, or live traffic runs in this session. `C:\Users\ov1kn\satnamd\.env` was never opened.

## 1. Objective

Produce the VPS deployment shape for satnamd as reviewable files only — systemd service unit, env template with no secrets, build steps, Caddy shape, port plan for StrFry coexistence, VPS readiness checklist — with zero provisioning, zero key creation, zero live contact, and zero configuration change. This is the verbatim implementation plan for the one future change-group that creates those files. Implementation awaits founder scope approval plus Security plan-review of this plan, then executes as exactly one dispatch under one-change-group slicing with its own checkpoint file.

Request class: Security-sensitive (infrastructure, networking, service-user, file-permission, backup design) + Architecture-affecting (deployment shape other work will follow). Minimum flow is change plan + Security review gate + founder decision before any implementation. This plan does not recast the work as standard to reduce gates. Founder-directed under the FINISH WHAT YOU STARTED directive covering the build chain.

## 2. Inputs used (read in full)

1. Approved build plan `planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-satnamd-build-plan.md` (291 lines), WP-BUILD-07 section lines 195–218: seven new files under `C:\Users\ov1kn\satnamd\deploy\` (satnamd.service, Caddyfile.shape, env.template, build-steps.md, port-plan.md, log-rotation.shape, wp06-deploy-shape.test.ts shape-validation only); service file (dedicated non-root user, loopback bind, restart, env-file pointer by path only); env template (empty placeholders, change-me markers, no values); build steps (node 20+, pinned install, tsc build, node dist/index.js, dist git-ignored); Caddy shape (site block, loopback + WireGuard only, TLS intent, health-check route); port plan (daemon 7778, local relay 7777, mock LNbits 3333, VPS relay pinned loopback/WireGuard/wss, per-lane allow-lists); log rotation + permission shape; exit gate (shape tests, zero secret values, non-root user, loopback, health route, TLS intent, all ports + lane separation; tsc 0; vitest green); rollback (delete seven new files); founder-gated values/activation/enablement/DNS/TLS/firewall/backup execution.
2. Plan-level security review `wp-satnamd-build-plan-secreview.md` (85 lines): whole-plan APPROVED-WITH-CONDITIONS; WP-BUILD-07 APPROVED-WITH-CONDITIONS (lines 25, 41–44): files-only shape for Blockers 7 + F-SEC-09 without executing any of it; conditions — every value filled on VPS only in a Section-12-style ceremony under its own authorization; Caddy activation, service enablement, DNS, TLS, firewall, permission changes, backup execution out of scope; shape tests + secret-scan proof (zero secret values); DevOps readiness review files-only, never deploy authorization. Missing-controls §55 (ceremony, offline backup + restore drill record, paddock rollback rehearsal, staging mirror) carried as preconditions to any VPS execution.
3. Dry-run correction addendum `dry-run-correction-addendum.md` (46 lines): build order step 7 is this package (deployment artifacts as files only); boundary rule (stub only at the external-contact adapter; guards real); mock elimination (F-SEC-01 refuse, F-SEC-02 field deleted, F-SEC-03 fail-closed boot) already landed.
4. Pre-production declaration `pre-production-build-declaration.md` (34 lines): pre-production posture (real internals; seam only at relay/sats/keys/hardware); dry-run label superseded; CLINK rail pending; guards are hardening, not a mock license.
5. WP-BUILD-02 implementation security verdict `wp-build02-sec-verdict.md` (135 lines): VERIFIED-WITH-CONDITIONS at `563a896`; F-SEC-04 stays open by design; RV-2 (`SATNAMD_VAULT_KEY` CSPRNG generation + weak-value rejection documented at ceremony, joins WP-BUILD-07 env template as placeholder only) deferred to WP-BUILD-07; RV-3 (POSIX 0700/0600 evidence on VPS; win32 mode bits no-ops; mode-0600 assertion skipped on win32) deferred to VPS; SEC-WPB2-01/02 Low carries (revoke-mark fail-open on corrupt mark; log-whitelist audit into wiring).
6. WP-BUILD-06 independent post-implementation security verdict `wp-build06-sec-verdict.md` (83 lines): VERIFIED-WITH-CONDITIONS at `e7efc78` (parent `558b735`); production-dry separation proven (config default-deny + boot FATAL + runtime 403; LOOP 1 + LOOP 2 approved fail-closed); no new dependency/CORS/route/secret; 13 plan-level conditions met or carried; carried opens — standing High F-SEC-04, CORS origin list/removal, global throttle values, exact pins, residual SCA risk acceptance, OBS-3/OBS-4, and **C9 trust-proxy posture deferred with WP-BUILD-07 ownership** (§10); NIP-98 end-to-end behind a real proxy deferred to WP-BUILD-07 (RV list §12).
7. Bot-Mother review `bot-mother-review.md` (79 lines): naming (Bot-Mother agentic path at Claim Your Name alongside manual path, never replacement); convergence rule; bridge-URL-vs-SERVICE_URL posture and VPS placeholders carried from the bridgelet reference (see §8: Caddyfile line 5 `DO NOT set SERVICE_URL — Bridge URL only`; `[VPS_HOST]`/`[VPS_IP]`/`[RELAY_PLACEHOLDER]` placeholders; bridge.satnam.pub placeholder; NOT a Netlify site).
8. Hermes bridgelet references in `C:\Users\ov1kn\Documents\satnam-v0.2` at HEAD via `git show HEAD:ops/bridgelet/...`: Caddyfile (5 lines — `[VPS_HOST]` site block, `reverse_proxy localhost:3001`, DNS CNAME/A comments, SERVICE_URL prohibition); docker-compose.yml (bridgelet `node:20-alpine`, `3001:3001`, env `PORT=3001`, `CLINK_RELAY=wss://relay.satnam.pub` + `[RELAY_PLACEHOLDER]`, `DOMAIN=[VPS_HOST]`, `DRY_RUN=true`, `restart: unless-stopped`); server.js head-60 (express + cors, `DRY_RUN` gate, dry LNURL-p shapes with `bridge.satnam.pub` callback, `/health`, `listen 3001`). TLS pattern adopted: Caddy terminates TLS at the bridge host and reverse-proxies to loopback (`reverse_proxy localhost:<PORT>`); satnamd Caddy shape follows the same pattern with its own host placeholder and loopback target.
9. satnamd read-only sources (`.env` never opened): `src/index.ts` (694 lines — strict `app.listen(config.port, config.host)` line 675; `GET /health` no-auth lines 46–55 returning ok/service/version/registrar_pubkey/registrar_npub/uptime_s; flags `SATNAMD_ENABLE_ISSUER`/`SATNAMD_ENABLE_BIRTH` default-off lines 432/604; per-IP/per-id limiters; `req.ip` bucket keys lines 127/444/461/514/551/585; **no `app.set('trust proxy', …)` anywhere — Express default applies**); `src/lib/config.ts` (117 lines — required-key set in §4); `package.json` (43 lines — scripts `build: tsc`, `start: node dist/index.js`, `type-check: tsc --noEmit`, `test: vitest run`; engines `node >= 20.0.0`; `@noble/ciphers 2.1.1` exact + nine caret deps); `.env.example` (31 lines — `PORT=7778`, `HOST=127.0.0.1`, `SATNAMD_TOKEN=change-me-generate-32-bytes-hex`, empty registrar/PIN slots, `SATNAMD_NFC_VERIFIER_KEY=change-me-32-byte-hex`, `SATNAMD_RELAY_URL=ws://127.0.0.1:7777`, commented `LNBITS_URL`/`LNBITS_ADMIN_KEY` with rail-not-configured note); `README.md` (135 lines — deploy-relevant: node ≥ 20, `npm run build && npm start`, `http://127.0.0.1:7778`, bind 127.0.0.1 + WireGuard only §Security Notes + `src/index.ts` pointer, proxy env `SATNAMD_URL=http://127.0.0.1:7778`).
10. On-disk git chain in `C:\Users\ov1kn\satnamd` (own `git log --oneline -12` + `rev-list --parents` runs): `e7efc78` (WP-BUILD-06) ← `558b735` (R3) ← `80e3c47` (R2) ← `f93f6d8` (R1) ← `1eef762` (WP-BUILD-05) ← `f196bb8` (WP-BUILD-04) ← `d7101a5` (WP-BUILD-03) ← `563a896` (WP-BUILD-02) ← `171043a` (WP-BUILD-01) ← `c7c82f6` (F-SEC-03) ← `5ff48e3` (F-SEC-01) ← `b977e4c` (F-SEC-02).

## 3. Scope

Included: one future change-group creating the deployment-artifact files listed in §4, with the verbatim artifact contents in §5, shape-validation test in §6, acceptance gates in §7, and documented (never executed) VPS readiness procedure in §9. Nothing else.

Explicitly excluded: any edit to any existing source, test, config, doc, or lockfile; any VPS contact, provisioning, DNS, TLS issuance, firewall change, service-user creation, permission change, Caddy activation, service enablement/start/restart, live traffic, health probing of any live host, secret generation or filling, F-SEC-04 ceremony execution, issuer/registrar key creation, backup execution or restore drill, rollback rehearsal, staging definition, new dependency/skill/plugin/hook/MCP/integration, CORS/throttle/pin changes, flag flips, migrations, or production configuration change. Each excluded item needs its own explicit founder authorization with its own plan plus security review (AUTH-VPS-PROVISION, AUTH-ISSUER-KEY, AUTH-LIVE-PAY, AUTH-LIVE-ENROLL, AUTH-KIT-INSTALL, AUTH-STORM-TEST per the approved build plan §6).

## 4. Strict file allow-list (new files ONLY — every path justified; no existing-source edits)

The implementation dispatch may create exactly the files below and may modify no other path. Any file outside this list, or any edit to an existing file, stops the dispatch under production-change stop conditions and returns to the Engineering Lead for plan revision.

| # | Absolute path | Justification |
|---|---|---|
| 1 | `C:\Users\ov1kn\satnamd\deploy\satnamd.service` | systemd unit: dedicated non-root service user, working directory, node start command, restart policy, log routing, env-file pointer (path only). Required by approved build plan WP-BUILD-07 file list. Task-named "service unit file". |
| 2 | `C:\Users\ov1kn\satnamd\deploy\env.template` | Env template with NO values: every required variable named with EMPTY values + generation instructions pointing at the F-SEC-04 ceremony, never values. Required by approved build plan. Task-named ".env template with no secrets" (task example name `.env.vps.example` maps to this file; single canonical name avoids duplicate templates drifting). |
| 3 | `C:\Users\ov1kn\satnamd\deploy\Caddyfile.shape` | Caddy shape: `reverse_proxy localhost:<PORT>` with the bridge-host TLS pattern from the bridgelet reference, `[VPS_HOST]` placeholders. Required by approved build plan. Task-named "CADDYFILE shape". |
| 4 | `C:\Users\ov1kn\satnamd\deploy\build-steps.md` | Build steps: pinned install, tsc build, node start, loopback health check. Required by approved build plan. Task-named "build steps". |
| 5 | `C:\Users\ov1kn\satnamd\deploy\port-plan.md` | Port plan: satnamd vs StrFry 7777 vs bridgelet 3001 vs mock-LNbits 3333, no collisions, loopback default, per-lane allow-lists. Required by approved build plan. Task-named "port plan for StrFry coexistence". |
| 6 | `C:\Users\ov1kn\satnamd\deploy\log-rotation.shape` | Log rotation + permission shape (0700 dirs / 0600 env, service-user-only logs). Required by approved build plan. |
| 7 | `C:\Users\ov1kn\satnamd\deploy\vps-readiness-checklist.md` | VPS readiness checklist (firewall ruleset, service user, file permissions, TLS verification, backup record, rollback procedure — all DOCUMENTED, never executed). Task-named "DEPLOY-CHECKLIST.md"; single canonical filename avoids a second checklist drifting from the procedure in §9. |
| 8 | `C:\Users\ov1kn\satnamd\tests\wp06-deploy-shape.test.ts` | Shape-validation test only (file-existence, key-line presence, zero-secret scan, template-completeness vs `config.ts` required keys). Required by approved build plan. Only test file; asserts shapes, never contacts any host. |

No existing source edits: `src/index.ts`, `src/lib/config.ts`, `package.json`, `package-lock.json`, `.env.example`, `README.md`, `docs/*`, and every existing test file are read as evidence only. The dispatch justifies zero edits because every WP-BUILD-07 requirement is satisfiable with new files: the daemon already binds `config.host:config.port`, already exposes `GET /health`, already fails closed at boot, and already defaults loopback — the package documents that shape, it does not change it. If implementation discovers a source change is needed (e.g., a missing env key), it stops and returns to the Engineering Lead; it does not expand the allow-list on its own authority.

## 5. Artifact contents verbatim (the implementation dispatch writes exactly these shapes, with bracketed placeholders filled only as placeholders)

### 5.1 `deploy/satnamd.service` (systemd unit)

```ini
[Unit]
Description=satnamd — headless sovereign control plane (pre-production)
Documentation=file:///opt/satnamd/README.md
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
# Dedicated non-root service user. Created ONLY under AUTH-VPS-PROVISION ceremony, never by this package.
User=satnamd
Group=satnamd
# Working directory holds the pinned checkout + dist build + data/vault root.
WorkingDirectory=/opt/satnamd
# Node start command from the pinned build (see deploy/build-steps.md).
ExecStart=/usr/bin/node /opt/satnamd/dist/index.js
# Env-file pointer BY PATH ONLY. The file itself is created ONLY in the
# F-SEC-04 ceremony (see deploy/env.template + deploy/vps-readiness-checklist.md).
# Permissions MUST be 0600 satnamd:satnamd (verified at ceremony, never here).
EnvironmentFile=/etc/satnamd/satnamd.env
# Loopback bind is enforced by the daemon default (HOST=127.0.0.1 in env file);
# the unit adds defense-in-depth network restriction. Adjust ONLY with founder approval.
IPAddressDeny=any
IPAddressAllow=localhost
IPAddressAllow=10.0.0.0/8
IPAddressAllow=172.16.0.0/12
IPAddressAllow=192.168.0.0/16
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ProtectHome=true
ReadWritePaths=/opt/satnamd/data /var/log/satnamd
# Restart policy: always restart on failure with backoff; never restart-bomb.
Restart=on-failure
RestartSec=10s
StartLimitIntervalSec=300
StartLimitBurst=5
# Log routing: stdout/stderr to the service journal + rotated file (see deploy/log-rotation.shape).
StandardOutput=append:/var/log/satnamd/satnamd.log
StandardError=append:/var/log/satnamd/satnamd-error.log
# Production-dry separation: production boots refuse dry execution (see src/lib/config.ts allowDry FATAL).
Environment=NODE_ENV=production

[Install]
WantedBy=multi-user.target
```

Notes the implementation must preserve: `User=satnamd` is non-root; `ExecStart` is `node <working-dir>/dist/index.js` (matches `package.json` `start`); `EnvironmentFile=` names the path only; restart is `on-failure` with `RestartSec` + start limits; logs route to service-owned files; `NODE_ENV=production` engages the WP-BUILD-06 default-deny. Enabling the unit (`systemctl enable/start`) is OUT OF SCOPE.

### 5.2 `deploy/env.template` (EVERY required variable named, EMPTY values, generation instructions → F-SEC-04 ceremony, never values)

```dotenv
# satnamd VPS env template — PLACEHOLDERS ONLY. NO VALUES.
# Fill ONLY in the F-SEC-04 ceremony on the VPS under its own authorization
# (AUTH-VPS-PROVISION / F-SEC-04 ceremony). Never commit filled values.
# Every generator below runs ON THE VPS. Record mechanism + rotation path by
# type and location only, with no values in prompts, repos, or logs.
# File permissions MUST be 0600 satnamd:satnamd (see deploy/vps-readiness-checklist.md).

# Bind: loopback default. Never 0.0.0.0 (daemon binds config.host strictly).
PORT=
HOST=127.0.0.1

# Bearer token Hermes presents on /agent/*. Generate on VPS: openssl rand -hex 32
SATNAMD_TOKEN=

# NFC verifier key, 32 bytes hex. Provision from the tag ceremony. Generate placeholder format check: openssl rand -hex 32
SATNAMD_NFC_VERIFIER_KEY=

# Vault key, 32 bytes hex. Generate on VPS ONLY: openssl rand -hex 32
# RV-2: ceremony documents CSPRNG generation + rejects trivially-weak values at ceremony time.
SATNAMD_VAULT_KEY=
# Vault root (POSIX path on VPS; default resolves under the service working directory).
SATNAMD_VAULT_ROOT=

# PIN hash: bcrypt hash of the operator PIN. Generate on VPS: npx tsx scripts/hash-pin.ts <6-digit-pin>
SATNAMD_PIN_HASH=

# Registrar identity: ONE of the two seckey slots, 32 bytes hex. Generate on VPS: openssl rand -hex 32
# Optional pubkey slot (64 hex) may be recorded after derivation for inventory.
SATNAMD_REGISTRAR_NSEC=
SATNAMD_REGISTRAR_SECKEY=
SATNAMD_REGISTRAR_PUBKEY=

# Relay URL: VPS relay pinned to loopback, WireGuard, or wss (see deploy/port-plan.md). Empty/commented = local default.
SATNAMD_RELAY_URL=

# Register-identity convergence mirror (WP-BUILD-05): empty = deferred fail-closed (no live mirror send).
# When set: https-only, no query, no fragment (boot FATAL otherwise).
SATNAMD_REGISTER_IDENTITY_URL=
SATNAMD_REGISTER_IDENTITY_ROOT_DOMAINS=
SATNAMD_REGISTER_IDENTITY_ROOT_DOMAIN=

# Production-dry separation: NEVER true in production (boot FATAL). Leave unset/false on VPS.
SATNAMD_ALLOW_DRY=false
NODE_ENV=production

# Feature flags: default OFF. Flip ONLY with explicit founder authorization per flag.
SATNAMD_ENABLE_ISSUER=false
SATNAMD_ENABLE_BIRTH=false

# Payment rail: NO mock values. Unset = pay refuses 503 rail_not_configured (fail-closed; CLINK rail pending).
# Fill ONLY under AUTH-LIVE-PAY with the accepted rail. Never a synthetic preimage or mock balance.
# LNBITS_URL=
# LNBITS_ADMIN_KEY=

# NFC scan base: placeholder host until the VPS host is assigned under AUTH-VPS-PROVISION.
SATNAMD_SCAN_BASE=
```

Completeness rule: the template MUST name every key read in `src/lib/config.ts` (`PORT`, `HOST`, `SATNAMD_TOKEN`, `SATNAMD_NFC_VERIFIER_KEY`, `SATNAMD_VAULT_KEY`, `SATNAMD_VAULT_ROOT`, `SATNAMD_PIN_HASH`, `SATNAMD_REGISTRAR_NSEC`, `SATNAMD_REGISTRAR_SECKEY`, `SATNAMD_REGISTRAR_PUBKEY`, `SATNAMD_RELAY_URL`, `SATNAMD_REGISTER_IDENTITY_URL`, `SATNAMD_REGISTER_IDENTITY_ROOT_DOMAINS`, `SATNAMD_REGISTER_IDENTITY_ROOT_DOMAIN`, `SATNAMD_ALLOW_DRY`, `NODE_ENV`, `SATNAMD_ENABLE_ISSUER`, `SATNAMD_ENABLE_BIRTH`, `SATNAMD_SCAN_BASE`) plus the commented rail slots. The shape test (§6) diffs template keys against `config.ts` and fails on any missing or extra active key.

### 5.3 `deploy/build-steps.md` (build steps)

```md
# satnamd VPS build steps (files only — execution under AUTH-VPS-PROVISION only)

1. Provision the host per `deploy/vps-readiness-checklist.md` (service user, dirs, env file 0600, firewall, TLS).
   Do NOT proceed until the F-SEC-04 ceremony inputs exist on the VPS.
2. Check out the exact boundary commit (founder names the commit at authorization time; baseline `e7efc78`).
3. Verify toolchain: `node --version` (>= 20), `npm --version`.
4. Pinned install from lockfile: `npm ci --omit=dev`.
5. Type gate: `npm run type-check` (expects exit 0, empty output).
6. Build from source: `npm run build` (= `tsc`; emits `dist/`, which stays git-ignored).
7. Start from the build output: `npm start` (= `node dist/index.js`) under the `satnamd.service` unit (after authorization).
8. Health check against loopback ONLY: `curl -s http://127.0.0.1:7778/health` (expects `{"ok":true,...}`).
   Never probe a public host from the build lane; TLS verification is a separate checklist step.
9. Run the shape suite: `npx vitest run tests/wp06-deploy-shape.test.ts`.
```

### 5.4 `deploy/Caddyfile.shape` (Caddy shape — bridge-host TLS pattern, loopback proxy, VPS-host placeholders)

```caddy
# satnamd Caddy shape — REVIEW ONLY. Activation under AUTH-VPS-PROVISION only.
# Pattern follows ops/bridgelet/Caddyfile: Caddy terminates TLS at the site host
# and reverse-proxies to the loopback daemon. Daemon itself stays on 127.0.0.1.
# DNS: CNAME satnamd → [VPS_HOST] or A satnamd → [VPS_IP] — NOT a Netlify site.
# DO NOT set SERVICE_URL — satnamd URL only (bridgelet prohibition applies per lane).

[VPS_HOST] # e.g. satnamd.[VPS_HOST] — supply YOUR_VPS_HOSTNAME at ceremony, never here.
{
	reverse_proxy 127.0.0.1:7778

	# Health-check route stays reachable through the proxy for readiness.
	# Authenticated routes keep Bearer + NIP-98 + rate-limit semantics from the daemon.
	handle /health {
		reverse_proxy 127.0.0.1:7778
	}

	# TLS intent: Caddy automatic HTTPS (port 443) at activation. No TLS config is
	# executed by this package; issuance + renewal verification is a checklist step.
}
```

### 5.5 `deploy/port-plan.md` (port plan — satnamd vs StrFry vs bridgelet, no collisions, loopback default)

```md
# satnamd port plan — StrFry coexistence (files only)

| Surface | Port | Bind | Notes |
|---|---|---|---|
| satnamd daemon | 7778 | 127.0.0.1 (plus WireGuard if present; never public) | `PORT`/`HOST` in env file; `GET /health` loopback. |
| Local StrFry relay (dev) | 7777 | 127.0.0.1 | `SATNAMD_RELAY_URL` default `ws://127.0.0.1:7777`; best-effort degrade, local truth is auth source. |
| Bridgelet (dry LNURL) | 3001 | localhost | `ops/bridgelet` reference; `reverse_proxy localhost:3001` at bridge host. |
| Mock LNbits (dev default) | 3333 | 127.0.0.1 | Dev default only; VPS has NO mock rail — unset rail refuses 503. |
| VPS relay (authorized only) | pinned | loopback, WireGuard, or `wss://` | Pinned at ceremony per lane allow-lists; cleartext `ws://` to a remote host is forbidden. |

No collisions: 7778 / 7777 / 3001 / 3333 are pairwise distinct.
Per-lane allow-lists: human lane via founder StrFry path with NWC indirection; agent lane scoped to its own relay + provider set; flags default off; dry-run true until authorized. No lane violation.
```

### 5.6 `deploy/log-rotation.shape` (log rotation + permission shape)

```ini
# /etc/logrotate.d/satnamd — SHAPE ONLY. Installed under AUTH-VPS-PROVISION only.
/var/log/satnamd/*.log {
  daily
  rotate 30
  compress
  delaycompress
  missingok
  notifempty
  create 0600 satnamd satnamd
  sharedscripts
  postrotate
    systemctl reload satnamd.service >/dev/null 2>&1 || true
  endscript
}
# Permission shape: /opt/satnamd/data + /var/log/satnamd owned satnamd:satnamd, dirs 0700;
# env file /etc/satnamd/satnamd.env 0600 satnamd:satnamd. Verified at ceremony (RV-3), never here.
```

### 5.7 `deploy/vps-readiness-checklist.md` (VPS readiness checklist — DOCUMENTED procedure, never executed)

Content is the procedure in §9, shipped as the file. Every step is a human ceremony step gated on its own authorization; the implementation dispatch writes the checklist, it performs none of it.

### 5.8 `tests/wp06-deploy-shape.test.ts` (shape validation only — no network, no secrets)

Asserts: all seven deploy files exist; service file names `User=satnamd` (not root), `EnvironmentFile=`, `Restart=on-failure`, `NODE_ENV=production`; env template contains zero secret values (no 64-hex, no `nsec1`/`noffer1`/`ndebit1`/`nmanage1`, no `BEGIN PRIVATE KEY`) and names every `config.ts` required key; Caddy shape names `reverse_proxy 127.0.0.1:7778` + `/health` + `[VPS_HOST]` placeholder; port plan names 7778 + 7777 + 3001 + 3333 + lane separation; build steps name `npm ci --omit=dev`, `npm run build`, `node dist/index.js`, loopback `curl`; checklist names firewall, service user, 0600/0700, TLS verification, backup record, rollback. Uses synthetic placeholders only. Full suite must stay green.

## 6. C9 trust-proxy posture (documented, default deny)

Express applies NO `trust proxy` setting in `src/index.ts` (verified by read: zero `app.set('trust proxy')` matches; `req.ip` used directly for rate-limit bucket keys at lines 127/444/461/514/551/585). Posture is therefore **default deny**: without an explicit trust setting, `req.ip` reflects the direct TCP peer, and `X-Forwarded-For` is NOT trusted. This package DOCUMENTS that posture and changes nothing:

- Behind the future Caddy reverse proxy, rate-limit keys will see the proxy peer (127.0.0.1) unless trust-proxy is explicitly configured later.
- Any `trust proxy` activation (e.g., `app.set('trust proxy', 'loopback')`) is a behavior change to `req.ip`-derived throttling and NIP-98 URL construction, and is therefore OUT OF SCOPE here — it requires its own founder decision + Security review (carried C9 per WP-BUILD-06 sec verdict §10), with NIP-98 end-to-end behind the real proxy re-verified at that time (RV).
- The Caddy shape (§5.4) and checklist (§9) record this deferral so a future proxy activation cannot be mistaken for an already-reviewed setting.

## 7. Work breakdown (single change-group; named owner per task)

| Step | Task | Owner agent |
|---|---|---|
| 1 | Create checkpoint file in the owning task planning folder (session id, plan id, ordered steps, `childPids: []`); update after every step | Implementation Agent (executing) |
| 2 | Write deploy files §5.1–§5.7 exactly as specified (placeholders only, no values) | Implementation Agent |
| 3 | Write shape test §5.8 | Implementation Agent |
| 4 | Run acceptance gates in §8 (tsc, vitest, grep gates, secret scan, template-completeness diff) WITHOUT any VPS contact | Implementation Agent |
| 5 | Shape + permission + backup-design review (files only) | Security Agent |
| 6 | Independent gate re-run + QA verdict (including consumer-coverage confirmation that no route changed) | Test & QA Agent |
| 7 | Files-only readiness review (never a deploy authorization) | DevOps & Release Agent |
| 8 | Gate message with commit SHA (Work-Package Commit Rule) or no-commit statement | Implementation Agent |

Sequencing: strictly ordered 1→8; no parallel edits (single change-group, single dispatch). Entry gate: this plan founder-approved + Security plan-review of this plan recorded + WP-BUILD-06 exit gate evidence (`e7efc78`: tsc 0, full vitest green) re-run at implementation start. No implementation starts before all three.

## 8. Acceptance criteria (verifiable, falsifiable, bounded; every command runs WITHOUT a VPS)

1. **Allow-list integrity:** `git status --porcelain` shows ONLY the 8 new paths in §4 (plus the planning-folder plan/checkpoint writes, which live outside the satnamd tree). Fails if any existing satnamd file is modified or any ninth path appears. Verify: `git -C C:\Users\ov1kn\satnamd status --porcelain` and `git -C C:\Users\ov1kn\satnamd diff --name-only` (expects empty — new files are untracked until the gated boundary commit).
2. **Type gate:** `tsc --noEmit` exit 0 via the local binary. Verify: `.\node_modules\.bin\tsc.cmd --noEmit; echo TSC_RAW_EXIT:$LASTEXITCODE` in `C:\Users\ov1kn\satnamd` (expects `TSC_RAW_EXIT:0`, empty output).
3. **Shape suite green:** `npx vitest run tests/wp06-deploy-shape.test.ts` passes; full `npx vitest run` stays green (baseline 9 files / 123 passed / 1 skipped carries; new file adds its cases). Fails on any non-zero exit or skipped gate presented as pass. Verify with raw exit captured.
4. **Zero-secret scan:** `rg` over `deploy/` for `[0-9a-f]{64}`, `nsec1`, `noffer1`, `ndebit1`, `nmanage1`, `BEGIN PRIVATE KEY` returns zero matches (exit 1 = clean). Fails on any match. Verify: `rg -n "[0-9a-f]{64}|nsec1|noffer1|ndebit1|nmanage1|BEGIN PRIVATE KEY" deploy` (expects exit 1).
5. **Template completeness:** every `SATNAMD_*`/`PORT`/`HOST`/`NODE_ENV` key read in `src/lib/config.ts` appears in `deploy/env.template`, and every active (non-commented) template key is consumed in `config.ts`. Fails on any missing or extra active key. Verify: `rg -o "SATNAMD_[A-Z_]+" src/lib/config.ts | Sort-Object -Unique` diffed against `rg -o "SATNAMD_[A-Z_]+" deploy/env.template | Sort-Object -Unique` plus manual `PORT/HOST/NODE_ENV` row check.
6. **Service shape:** unit names `User=satnamd` (and NOT `User=root`), `EnvironmentFile=/etc/satnamd/satnamd.env`, `Restart=on-failure`, `NODE_ENV=production`, `ExecStart=… node …/dist/index.js`. Fails otherwise. Verify: `rg -n "^User=|^EnvironmentFile=|^Restart=|^ExecStart=|NODE_ENV" deploy/satnamd.service`.
7. **Caddy shape:** names `reverse_proxy 127.0.0.1:7778`, `/health`, `[VPS_HOST]` placeholder, and carries the SERVICE_URL prohibition comment. Fails otherwise. Verify: `rg -n "reverse_proxy|/health|VPS_HOST|SERVICE_URL" deploy/Caddyfile.shape`.
8. **Port plan:** names 7778 + 7777 + 3001 + 3333, loopback default, lane separation, no-lane-violation statement. Fails otherwise. Verify: `rg -n "7778|7777|3001|3333|127\.0\.0\.1|lane" deploy/port-plan.md`.
9. **No-route-change proof:** `git diff <baseline>..HEAD -- src/index.ts src/lib` is empty (or names only theZero allowed touch — none planned), and `rg -n "app\.(post|get|put|delete|use)"` over the diff returns zero new routes. Fails on any route/mount change. (Baseline: `e7efc78`; placeholder diff command recorded in the report even when empty.)
10. **No-dependency proof:** `git diff <baseline>..HEAD -- package.json package-lock.json` is empty. Fails otherwise.
11. **Linux-only gates carried as RV (never faked on win32):** `systemd-analyze verify deploy/satnamd.service` and `caddy validate --config deploy/Caddyfile.shape --adapter caddyfile` run at VPS staging under authorization, not on the dev box. The shape test asserts key-line presence instead; absence of these binaries on win32 is recorded, never presented as pass.

## 9. VPS readiness checklist (DOCUMENTED procedure — every step requires its own authorization and is NEVER executed by this package)

1. **Authorization:** valid Founder Deployment Authorization matching exact artifact (boundary commit SHA), environment, scope, and window; open Critical findings block; open High findings need written founder risk acceptance. (F-SEC-04 open until the ceremony below.)
2. **F-SEC-04 ceremony (Section-12-style, on the VPS only):** generate `SATNAMD_TOKEN`, `SATNAMD_NFC_VERIFIER_KEY`, `SATNAMD_VAULT_KEY`, `SATNAMD_PIN_HASH` (via `scripts/hash-pin.ts`), registrar seckey — each via its approved mechanism on the VPS; CSPRNG note for `SATNAMD_VAULT_KEY` (`openssl rand -hex 32`) + weak-value rejection (RV-2); fill `/etc/satnamd/satnamd.env` from `deploy/env.template`; verify boot shows NO weak/ephemeral warnings; record mechanism + rotation path by type and location only (no values anywhere).
3. **Service user + dirs:** create `satnamd:satnamd`; `chown satnamd:satnamd /opt/satnamd/data /var/log/satnamd`; dirs `0700`; env file `0600 satnamd:satnamd`; capture `stat` evidence (RV-3).
4. **Firewall ruleset:** deny-by-default ingress; allow 443 (Caddy) + WireGuard/SSH management only; satnamd port 7778 reachable ONLY via loopback/proxy; record `ufw`/`nft` ruleset output.
5. **Caddy activation:** install `Caddyfile.shape` with `[VPS_HOST]` replaced by the authorized hostname; `caddy validate`; `systemctl reload caddy`; verify automatic HTTPS + renewal (`curl -sI https://<host>/health`).
6. **TLS verification steps:** certificate chain valid; HSTS present; `/health` serves expected JSON through the proxy; authenticated routes still demand Bearer (401 without token).
7. **Backup record:** offline backup of issuer key + registrar key + vault root BEFORE first live boot (date + location type only, no material); restore drill to a paddock recorded separately (named authorization; never in this package).
8. **Rollback (documented):** stop service (`systemctl stop satnamd.service`), restore previous boundary commit (`git checkout <prior-SHA>` + pinned rebuild per §5.3), restart (`systemctl start satnamd.service`), verify loopback `/health`; rollback rehearsal in a paddock precedes any production deploy per production-change policy.
9. **Observability:** redacted logs only (8-char prefixes, fixed reasons, never nsec/token/preimage/full eventId/URL query); `GET /health` liveness + version + registrar pubkey prefix; degraded relay never blocks auth decisions.

## 10. Test plan summary

`tsc --noEmit` (exit 0) + full `vitest run` (green incl. new shape file) + §8 grep/scan/diff gates, all on the dev box with synthetic placeholders only. No live host, no real secret, no hardware tap, no relay contact. VPS-only gates (systemd verify, caddy validate, permission-bit `stat`, TLS probes, backup/restore drill, NIP-98 behind real proxy, hardware tap-plus-PIN, threshold/revoke) stay `[REQUIRES VERIFICATION]` under their own authorizations.

## 11. Security-review triggers

Infrastructure + networking + service-user + file-permission + backup design + new test file on a money-adjacent tree ⇒ Security review required (plan review of THIS plan before implementation; implementation re-review of the artifact before release routing). F-SEC-04 remains open by design; closure needs ceremony + permission bits + backup record under separate authorization. No skill/plugin/hook/MCP/integration added (no manifest due). No risk accepted in this plan; only the founder accepts risk in writing.

## 12. Data, tenant, privacy, integration impact

No customer data, PII, payment data, or production exports handled. No directory writes (birth convergence untouched). StrFry stays best-effort with local truth as auth source; relay pinned per §5.5 with no live verification here. PWA integration needs no change. Allow-lists stay fail-closed empty until explicitly supplied under future authorization.

## 13. Deletion disposition

N/A — unless the implementation removes a stub file, in which case the report states the disposition in writing (delete-from-repo vs exclude-from-build vs gate-behind-auth vs hide-from-navigation) with founder confirmation when the reading changes what survives. Ambiguity in destructive wording is resolved by asking, never by the most literal reading (LRN-2026-071). Default expectation: no deletion; rollback is file-delete of the new files only (§14).

## 14. Preserve-before-delete + rollback

Preserve artifact (pre-existing, referenced not created): boundary chain `e7efc783bf513a200ecc7f2577df8dc0e8a3bc00` (WP-BUILD-06) ← `558b735` (R3) ← `80e3c47` (R2) ← `f93f6d8` (R1) ← `1eef762` (WP-BUILD-05) ← `f196bb8` (WP-BUILD-04) ← `d7101a5` (WP-BUILD-03) ← `563a896` (WP-BUILD-02) ← `171043a` (WP-BUILD-01) ← `c7c82f6` ← `5ff48e3` ← `b977e4c`, verified by own `git rev-list --parents` run. No repo-level deletion of a non-regenerable surface occurs in this package, so no new preserve artifact is due; the gated boundary commit at package close (Work-Package Commit Rule) is the new preserve point. Rollback: delete the 8 new files; confirm `git status` clean of them; re-run tsc + vitest to baseline.

## 15. Loop-vs-escalate call

Loop (bounded fix within this plan, same allow-list, same gates): shape-test assertion wording, placeholder naming, comment precision, checklist ordering — returned to Implementation with a bounded fix scope. Escalate to founder (work returns to `Awaiting Founder Decision`): any architecture change (new route, trust-proxy activation, schema/table change, new dependency/pin change, CORS/throttle change, flag-flip request), any scope growth (extra file, source edit, live VPS step), any residual High finding, any Critical at any severity, any request to fill/execute/ceremony/provision/deploy, any push/remote/branch operation. Any live VPS step is OUT OF SCOPE and escalates to Founder Deployment Authorization — it is never looped.

## 16. What stays out of scope (never executed, never implied)

Any VPS contact, provisioning, secret creation or filling, DNS, TLS issuance, firewall changes, service-user creation, permission changes, Caddy activation, service enable/start/restart, live traffic or health probing of any live host, F-SEC-04 ceremony execution, issuer/registrar key creation, backup execution, restore drill, rollback rehearsal, staging definition, live enroll, kit install, live money movement, storm tests, pushes, or production configuration change.

## 17. Assumptions and conflicts

Assumptions: founder authorization in the current task covers plan drafting only; gate baselines (`e7efc78`: tsc 0, 9 files / 123 passed / 1 skipped) taken as reported in the WP-BUILD-06 sec verdict, not re-proved here; Shocknet SHAs (clink 37c4f34, bridgelet 46ca819, Lightning.Pub c0bdc6d) are API-shape references conferring no trust; no assumption about `.env` contents, VPS/DNS/TLS/firewall state, hardware NFC, or live balances. Conflicts: none between the approved build plan and its security review at WP-BUILD-07 scope; where the task example filenames (`.env.vps.example`, `DEPLOY-CHECKLIST.md`) differ from the approved canonical names (`deploy/env.template`, `deploy/vps-readiness-checklist.md`), the approved plan governs and the mapping is stated in §4 (single canonical file each, no duplicates).

## 18. Claims requiring verification `[REQUIRES VERIFICATION]`

Gate re-runs (tsc, full vitest, shape suite) at implementation with output paths attached. `systemd-analyze verify` + `caddy validate` on Linux (win32 cannot prove them). POSIX 0700/0600 `stat` evidence on VPS (RV-3). `SATNAMD_VAULT_KEY` CSPRNG + weak-value rejection at ceremony (RV-2). NIP-98 end-to-end behind the real proxy + trust-proxy decision (C9). RV-7 as named in the tasking was NOT found as a distinct item in the WP-BUILD-02/06 verdicts read — carried as `[REQUIRES VERIFICATION]`: the owning verdict/section that defines RV-7 must be cited before it gates anything; no number is assumed closed. TLS/firewall/service-user/backup/rollback-rehearsal/staging evidence under their own authorizations. Every item carries `[REQUIRES VERIFICATION]` until run under authorization with evidence attached.

## 19. Risks, blockers, dependencies

Unbacked-up-tree risk is now bounded by the boundary chain in §14 (boundary commit `e7efc78` exists), but the F-SEC-04 bearer-bearing-env-beside-code posture persists until the ceremony — carried, not remediated, by this files-only package. Caret float on nine runtime deps persists until exact pins land under their own authorization (this package pins nothing). Single-instance in-memory limiter/replay semantics unchanged. Mock-degraded pay assumptions must never be mistaken for funds verification. Dependency: WP-BUILD-06 exit gate (`e7efc78`) re-run at implementation start; then Security plan-review of THIS plan; then founder scope decision; then the single implementation dispatch. Parallel work on the same files is prohibited.

## 20. Recommended next action

Founder approves or amends this WP-BUILD-07 plan, then routes it to the Security Agent for plan-level review (7 added-condition style: allow-list, zero-secret, completeness, C9, no-route-change, no-dependency, ceremony-deferral), then authorizes the single one-change-group implementation dispatch with checkpoint mandate. Any VPS execution waits for its own authorization with ceremony + backup + rehearsal + staging preconditions met.

Founder approval required: Yes — for this plan, for the implementation dispatch start, for every value filled on VPS, for Caddy activation, service enablement, DNS/TLS/firewall/permission execution, for any trust-proxy change, and for any deploy.

## 21. Commit evidence, mutation report, modality

Commit evidence: no commit (plan only). No git add, commit, remote add, or push ran in this session. Mutation report: no file in `C:\Users\ov1kn\satnamd` or `C:\Users\ov1kn\Documents\satnam-v0.2` was edited, added, or deleted; the sole writes are this plan artifact and the checkpoint file in the planning folder. Modality: text-only Tier 0. No image, screenshot, chart, diagram, or video source was used. No vision model was invoked.

## 22. Findability footer

File existence: this artifact exists at `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-build07-plan.md` (confirmed by successful write). Checkpoint exists at `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\checkpoint-wp-build07-plan-2026-09-28.md` (written first, before any other command; session id `wp-build07-plan-2026-09-28`, plan id `28-plan-n424-mfa-lnbits-removal`, childPids []). Grep round-trip: search for marker `WP-BUILD-07-PLAN-2026-09-28` in the plan folder returns a match in this file (marker line plus this footer line — one grep round-trip completed and recorded here).

(End of file.)

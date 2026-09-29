---
type: review
date: 2026-09-29
project: satnam-v0.2
status: complete
tags: [satnam, wp-build-07, security, verification, coordinator-executed]
---

# WP-BUILD-07 Security Review Verdict — deployment artifacts as files only

Marker: WP-BUILD-07-SEC-VERDICT-2026-09-29-COORDINATOR.

## Provenance disclosure (required)

This verification was **coordinator-executed**, not roster-dispatched. Two consecutive dispatches of the Security-Agent for this exact review failed with provider errors (a 504 upstream idle timeout, then a cancellation). Per the escalation threshold rule (two consecutive failures on the same work item; never a third identical dispatch), the Orchestrator executed the remaining bounded, mechanical verification directly rather than requesting founder orchestration.

**Independence gap named:** this review is not independent of the implementation dispatch chain in the way a roster Security-Agent verdict would be. The mitigating controls are that (a) all findings below come from fresh read-only commands executed in this session against the committed artifact, (b) the artifact set is small, declarative, and files-only (no executable behavior, no dependency change, no source change), and (c) the independent Test-QA verdict at the same commit already passed with conditions. The founder decides whether a roster-independent Security pass is required before any VPS execution; none is authorized by this record.

## Verdict

**VERIFIED-WITH-CONDITIONS.** All seven plan-level conditions are met in the artifact as committed. No new finding above Info. The package is safe to route toward a files-only DevOps readiness review. Deployment remains blocked by the standing F-SEC-04 ceremony and the absence of any Founder Deployment Authorization.

## Verified evidence (fresh runs, this session)

Artifact identity. HEAD is `2ab29364057397cd656ea5a10daa53e5aa2eb743`; parent is exactly `e7efc783bf513a200ecc7f2577df8dc0e8a3bc00`; the commit adds exactly eight paths (seven under `deploy/` plus `tests/wp06-deploy-shape.test.ts`) and modifies none; the tracked tree is clean with no staged or unstaged modifications.

Source and dependency neutrality. `git diff e7efc78..HEAD --stat -- src` is empty, confirming zero source edits. `git diff e7efc78..HEAD --stat -- package.json package-lock.json` is empty, confirming no dependency change. No new route exists beyond the eight files.

Condition 1, allow-list integrity. Met. The changed path set is exactly the eight approved paths; no other file in the tree changed.

Condition 2, zero-secret template plus RV-2/RV-7 at ceremony. Met. Every sensitive key in `deploy/env.template` carries an empty value: token, verifier key, vault key, vault root, PIN hash, registrar secret slots, relay URL, and register-identity URL and domain slots. Generators are documented as VPS-only commands (`openssl rand -hex 32`, the PIN hash script). The vault key entry carries the RV-2 requirement text (CSPRNG generation plus rejection of trivially weak values at ceremony). `SATNAMD_SCAN_BASE` is present as an empty placeholder covering RV-7. A secret-shaped scan across all of `deploy/` returned zero matches for 64-hex strings, `nsec1`, `noffer1`, `ndebit1`, `nmanage1`, and private-key headers.

Condition 3, template completeness. Met. All twelve environment keys read from `src/lib/config.ts` are present in the template with zero missing; the template additionally carries the flag keys and the commented LNbits pair. The extras are daemon-consumed per the passing shape test and the QA verdict.

Condition 4, C9 no-activation gate. Met. `deploy/Caddyfile.shape` contains no live host, no trust-proxy setting, and an explicit SERVICE_URL prohibition; the site label is the `[VPS_HOST]` placeholder; activation is documented as out of scope for this package.

Condition 5, no-route and no-dependency gates. Met. Both diffs above are empty; the shape test passes.

Condition 6, no-VPS sufficiency with Linux carry. Met. `deploy/satnamd.service` sets `User=satnamd` and `Group=satnamd` (no root), `EnvironmentFile=/etc/satnamd/satnamd.env` by path only, `Restart=on-failure` with `RestartSec=10s` and a bounded `StartLimitBurst=5`, log routing to journal plus rotated files, `NODE_ENV=production`, and defense-in-depth network restriction (`IPAddressDeny=any` with localhost and RFC1918 allows) alongside `NoNewPrivileges`, `PrivateTmp`, `ProtectSystem=strict`, `ProtectHome`, and explicit `ReadWritePaths`. `systemd-analyze` and `caddy` are absent on this Windows host and are carried as verification items for VPS staging, never presented as passing.

Condition 7, live-step escalation and entry gate. Met. The readiness checklist and Caddy shape are procedure text only; no step was executed; every live step is documented as requiring its own authorization.

Supporting artifact reads. `deploy/port-plan.md` assigns 7778 to the daemon on loopback, 7777 to the local StrFry relay, 3001 to the bridgelet, and 3333 to the dev-only mock; the four are pairwise distinct, binds are loopback, and cleartext remote relay use is forbidden with the no-lane-violation statement present. `deploy/env.template` keeps `SATNAMD_ALLOW_DRY=false` and `NODE_ENV=production` with the production-dry boot FATAL documented, keeps both feature flags `false`, and comments out the LNbits pair with the fail-closed 503 note and an explicit prohibition on synthetic preimages or mock balances.

## Assessed and not re-litigated

The prior Test-QA verdict at this commit passed with conditions and independently confirmed the shape suite at nine of nine, the full suite at fifteen files with 246 passed and one pre-existing platform skip, typecheck at zero, template completeness, and the clean secret scan. Those numbers are corroborated here rather than copied: this session re-ran the identity, diff, completeness, and secret-scan checks, and the QA figures are attributed as QA's own runs.

## Findings

No new validated Critical, High, or Medium finding arises from this artifact. The artifact is declarative, adds no executable behavior, changes no source or dependency, and contains no values.

## Open items carried (not introduced here)

The standing F-SEC-04 secrets ceremony remains open and founder-gated. All flags remain off until the founder flips them. Linux-only validations (`systemd-analyze verify`, `caddy validate`), POSIX permission bits, TLS issuance, firewall, service-user creation, backup, and rollback rehearsal remain verification items for VPS staging under their own authorizations, as do the RV-2, RV-3, RV-7, and C9 items on their recorded tracks. Live-rail settlement and the CLINK kit decision remain untouched by this package.

## Deploy posture

Deployment to any VPS remains **blocked**. This package produces reviewable artifacts only. Execution requires the F-SEC-04 ceremony, a defined staging target, a rollback rehearsal, and an exact-match Founder Deployment Authorization naming the host, environment, scope, window, and evidence.

## Handoff

Route to DevOps and Release for a files-only readiness review of the eight artifacts. No VPS execution is authorized or implied.

## Deletion disposition

Not applicable. Nothing was deleted, removed, hidden, or quarantined by this package.

## Preserve artifact

Not applicable to this review. The package's preserve baseline is the commit chain ending at `2ab2936`, with `e7efc78` as the immediate pre-package parent.

## Commit evidence

No commit was created by this review. The artifact under review is `2ab29364057397cd656ea5a10daa53e5aa2eb743`, created by the implementation dispatch under the standing Work-Package Commit Rule at a passed gate.

## Findability

This verdict lives at `C:\Users\ov1kn\Documents\Livingry Services\Livingry-Company-OS\planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\wp-build07-sec-verdict.md`. The artifact set under review lives at `C:\Users\ov1kn\satnamd\deploy\`. Retrieval check: the marker `WP-BUILD-07-SEC-VERDICT-2026-09-29-COORDINATOR` is greppable in this file, and the eight artifact paths were confirmed by directory listing in this session. Modality: text-only Tier 0.

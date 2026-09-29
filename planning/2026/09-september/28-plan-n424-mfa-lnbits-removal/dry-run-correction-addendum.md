---
type: plan
date: 2026-09-28
project: satnam-v0.2
status: active
tags: [satnam, dry-run-correction, production-grade, build, n424, clink]
---

# DRY-RUN CORRECTION ADDENDUM — production-grade build now, placeholders only at external boundaries

## The correction (founder decision, 2026-09-28)

"Dry run" was misread as a license to build stubs, synthetic strings, mock adapters, demo helpers, and deferred wiring. That was a mix-up. The dry-run decision meant only: do not contact live external systems and do not use real-value assets yet. It never meant the architecture itself should be fake.

Corrected scope: everything that can be built and tested locally is built production-grade now — real AES-CMAC, real Vault and custody, real issuer endpoints with real authentication and rate limits and counter persistence, real birth wiring with NIP-98 and convergence through preserved actions, fail-closed boot, fail-closed payment-rail behavior. Placeholders remain ONLY at the true external boundaries that cannot be exercised without live systems: the real relay at relay.shock.network, real Lightning sats and wallets, real Nostr keys, and physical NFC tag hardware. Those become integration seams with typed stubs at the seam, never fake logic behind the seam.

## Boundary rule

A stub is allowed in exactly one place: the adapter that would talk to an external system we are not allowed to contact yet. The interface, the types, the guards, the fail-closed behavior, and the tests around that adapter are all real. The synthetic value lives only inside the seam, is visibly labeled, and is rejected by any consumer guard before display or settlement.

## Mock elimination list (maps to security findings)

- F-SEC-01 payment mock fail-open: DELETE the mock-success branch. Payment refuses with a clear rail-not-configured error when no rail is configured. The LNbits path is being removed entirely, not mocked. Replacement rail is CLINK per founder direction; until the CLINK rail is wired, pay refuses fail-closed.
- F-SEC-02 demo mock tag response: DELETE the _demo_mockTagResponse field and its generator. The NFC challenge endpoint returns only real challenge data. No verifier-key material reaches any response.
- F-SEC-03 ephemeral fail-open boot: REPLACE warnings with fail-closed boot. Missing or placeholder token, verifier key, PIN hash, or registrar key exits non-zero or refuses money and identity routes. Identity and verification behavior must never silently change per boot.
- SHA-256 CMAC stub: REPLACE with real AES-CMAC via exact-pinned noble-ciphers with RFC 4493 vector tests.
- Synthetic CLINK strings: REPLACE with a real CLINK protocol client built against the pinned Shocknet reference (clink 37c4f34, bridgelet 46ca819, Lightning.Pub c0bdc6d), with the npm kit decision (pin-with-provenance vs protocol-client-from-spec) surfaced as the one remaining dependency gate.
- Synthetic LDK mock: keep ONLY as the seam stub for the human lane until LDK-native build, visibly labeled and guard-rejected.

## Build order (bounded change-groups)

1. Fail-closed fixes, no new dependencies: delete demo mock tag response, replace mock pay with fail-closed refuse, fail-closed boot on missing secrets. Gates: tsc 0, vitest green, boot-with-empty-env exits non-zero, pay-without-rail returns refusal, challenge response contains no mock field.
2. Real CMAC: exact-pinned noble-ciphers with RFC 4493 vector tests replacing the SHA-256 stub. Founder gate: exact version acceptance.
3. Vault and custody module: issuer key, card objects, counters, PIN-gated release, backup paths, no values in shared stores.
4. Issuer wiring: init, provision, scan with atomic counter plus replay rejection, wipe, backup, all behind real auth and rate limits. Provision never returns raw card keys.
5. Birth wiring: NIP-98, per-mother rate limit, replay dedupe, Vault custody, convergence through preserved register-identity actions only. No direct table writes.
6. CLINK rail seam: real protocol client against pinned spec, dry-seam only at relay contact, consumer guards with tests.
7. Deployment artifacts as files only: service unit, env template with no secrets, build steps, Caddy shape, port plan for StrFry coexistence.

## Gates and verification

Every package gates on tsc 0 plus vitest green plus its specific acceptance test with raw output paths attached. Independent QA verdict after each package. Security re-review of implementation outputs before any deploy consideration. No push, no deploy, no live contact, no real-value assets until the full chain passes and the founder authorizes each live surface per-occurrence.

## Still founder-gated (unchanged)

Noble-ciphers exact version acceptance. Kit pin-with-provenance decision (or protocol-client-from-spec). Remote reconcile direction for satnamd. RLS posture. Split QA. VPS provisioning, secret ceremony, deploy window, rollback owner. Any live contact, real tags, real sats, real keys. Eight design answers feeding the Claim and Foundry build.
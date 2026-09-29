---
type: decision-record
date: 2026-09-28
project: satnam-v0.2
status: active
tags: [satnam, pre-production, certification, dry-run-correction, build]
---

# PRE-PRODUCTION BUILD DECLARATION — founder certification 2026-09-28

## Certification

The founder certifies, and this record binds, that the satnamd backend build and the Satnam integration program are being built for **PRE-PRODUCTION**: production-shaped, functional, real code that can be deployed to a controlled environment and exercised with real (or clearly separable placeholder) values. The "dry-run" framing used earlier in planning was a misunderstanding and is **REMEMBERED as such**. It is not the build posture.

## What pre-production means here

1. Every internal surface is real: real AES-CMAC, real Vault and custody, real issuer wiring, real birth wiring, real convergence, real authentication, real rate limits, real replay rejection, real fail-closed behavior. These are DONE for the packages landed (WP-BUILD-01..05).
2. A stub or mock that surfaces as the product is a DEFECT to be repaired through the normal loop, not accepted scaffolding. This includes synthetic invoice strings, fake preimages, zero-key enroll returns, mock adapters, and demo helpers — wherever they still exist.
3. The only legitimate seam is an EXTERNAL LIVE-CONTACT boundary we are not yet authorized to reach: the real relay at relay.shock.network, real Lightning sats and wallets, real Nostr keys, and physical NFC tag hardware. Even those seams must carry real types, real guards, fail-closed behavior, and visibly labeled values until the boundary is authorized — a stub inside a guard is still a stub.

## Standing decisions that flow from this

- "Dry run" as a mode label is superseded. Flags that gate live contact (e.g., VITE_DRY_RUN-style) are re-read as pre-production-to-live transitions with explicit authorization, never as a reason to ship mocks.
- Payment without a configured rail refuses fail-closed (already landed) and the CLINK rail is the replacement being built — not an LNbits mock.
- The CLINK kit decision remains remove-until-proven on the npm package, but the CLINK protocol client work proceeds against the pinned Shocknet references (clink 37c4f34, bridgelet 46ca819, Lightning.Pub c0bdc6d) so the rail is REAL once the kit or protocol client is accepted.
- Consumer dry guards and dry-labeling (WP-BUILD-06) are hardening, not a license to keep dry stubs in the shipped surface.

## Repair obligation

Every remaining stub or mock identified in the inventory sweep is routed through the standard loop: Engineering-Lead plan -> Security plan review -> Implementation -> QA -> Security re-review, with boundary commits at passed gates. The inventory sweep is dispatched immediately after this declaration.

## Citation

Lesson candidates staged in context\learning\lesson-candidates-draft.md (2026-09-28 rows). This declaration lives at planning\2026\09-september\28-plan-n424-mfa-lnbits-removal\pre-production-build-declaration.md. Owner: Michael Ovsen. Status: active.
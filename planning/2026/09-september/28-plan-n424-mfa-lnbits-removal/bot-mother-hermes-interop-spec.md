---
type: plan
date: 2026-09-29
project: satnam-v0.2
status: active
tags: [satnam, bot-mother, hermes, rbac, delegation, nostr, interop, telegram-replacement]
---

# Bot-Mother to Hermes interoperability spec (founder refinement 2026-09-29)

## Purpose and posture

This record captures a founder-supplied refinement of what Bot-Mother must be able to do and how it must interoperate with Hermes, with the strategic goal of eventually replacing the Telegram dependency and raising RBAC granularity when that happens. It is a requirement set, not a description of existing code. Nothing in it has been implemented in the Satnam tree yet, and nothing has been verified against the Hermes tree in this session.

## The requirement, as given

Bot-Mother is the Nostr mirror of Telegram's BotFather. The Telegram side is governed by require_mention, allowed_chats, command_allowlist, and security.tirith. The Nostr side is governed by nostr_identity_bindings, delegated_authority, role_grants, and approval_policies per ADR-0004. The signer is the only component that touches an nsec, exposed as POST /internal/sign-event; the browser and PWA never hold a key.

Who the bot can speak as. One row in nostr_identity_bindings carrying pubkey, custody_mode, status, and tenant_scope bound to organization_id. Satnam registers it the way /newbot does, publishes a Kind-0 profile for the bot, and stores the pubkey plus an nprofile with relay hints. Status of active, suspended, or revoked is the kill switch; the signer refuses sign-event when the status is not active.

What the bot can do. It must never receive a broad command_allowlist of the execute_code kind. BotFather's /setcommands maps instead to a delegated_authority row plus role_grants. Satnam issues a NIP-26 delegation token whose delegator is the Satnam registrar pubkey and whose delegatee is the Bot-Mother pubkey, with conditions covering event kinds 1, 4, and 42, a created-before bound, the tenant relay, and an expiry. Hermes checks that delegation on every sign-event call across actor, event kind, purpose, and tenant, and logs the check to audit_log.

Where the bot can speak. Telegram's allowed_chats becomes NIP-42 AUTH against a per-tenant private relay. The relay is private per the migration plan; Bot-Mother receives AUTH only for the organization_id it is bound to. There is no cross-tenant read or write of operational_events, and RLS checks identity derived from auth.uid() rather than any client-settable value.

What the bot can never do. No raw nsec in Postgres. No SECURITY DEFINER bypass. No use of user_metadata inside auth.jwt() for authorization decisions. service_role appears only in server and Edge Function paths.

What the Nostr client must provide. Identity proof as npub or nprofile plus the ability to sign a challenge during binding; where a remote signer is used, a NIP-46 nostrconnect URI instead of an nsec, with NIP-07 window.nostr acceptable for browser clients. Discovery through NIP-05 so Satnam acts as the BotFather-like directory, with relay hints in the nprofile. Delegation by presenting the NIP-26 delegation string Satnam signed, which Hermes stores in delegated_authority and validates issuer to subject on every event. Relay auth through NIP-42 AUTH to the tenant private relay plus public fallbacks for OTP-style direct messages. API auth through NIP-98 for HTTP calls to Hermes, presented as an Authorization header carrying a signed event over the request method and URL, which lets Hermes map the Nostr pubkey to Supabase auth.uid() without ever seeing an nsec. Direct messages and events through NIP-44 encrypted payloads, with NIP-04 as the legacy fallback, and NIP-59 GiftWrap for the Bot-Mother to tenant notification pattern.

## What already exists in our tree (verified at pinned commit ad39d7a)

NIP-98 verification already exists in the Satnam repository across the Netlify functions and the shared replay helper, so the API-auth half of this spec has a working precedent to build on.

NIP-46 already exists in the Satnam repository as a bunker, a client, and an approval sheet under src/lib/nip46, so the remote-signer half of this spec also has a working precedent.

The signer-only custody principle is already the posture in the satnamd backend, where the bunker, the signer proxy, and the registrar hold signing authority and the caller never receives an nsec. This matches the spec's central rule directly.

Per-tenant relay separation is already the documented lane policy, with the human lane on the founder's own relay and the agent lane on the Shock network relay, and with loopback-or-WireGuard binding recorded in the deployment artifacts.

## Gaps and mismatches to resolve

Tenant vocabulary mismatch. The spec binds to organization_id and tenant_scope. Our schema has no organization, tenant, or tenant_scope vocabulary anywhere in the migrations; our grouping concept is groups with group_members and group_id. Before any binding row is written, we must decide whether group_id is the tenant key mapped one-to-one to organization_id, or whether Hermes expects a separate organizations concept that Satnam would have to introduce. This is a real mapping decision, not a rename.

Relay host mismatch. The spec names a tenant relay at relay.livingry.services under a per-tenant path. Our documented relays are the founder's own relay at relay.satnam.pub and the Shock network relay at relay.shock.network. No livingry.services relay appears anywhere in our tree. If livingry.services is the intended tenant relay, it is new infrastructure requiring provisioning, DNS, and TLS, all founder-gated.

NIP-26 status and tooling. Our tree contains no NIP-26 implementation; only NIP-98 is present. Before building delegation on NIP-26, the current status of that NIP and its support in the libraries we use must be verified, because delegations are load-bearing for the spec's authority model and a deprecated or poorly supported primitive would be a structural risk. This is a verification item, not an assertion.

Approval policies and role grants are new tables. Nothing resembling approval_policies, delegated_authority, role_grants, or nostr_identity_bindings exists in our migrations, which currently end at 009. These would be new migrations, and per our standing rule any push carrying migrations is gated as a live database change.

Hermes-side surfaces are unverified here. ADR-0004, POST /internal/sign-event, the audit_log table, and security.tirith were not found in the Satnam repository and were not inspected in any Hermes tree in this session. They are accepted as given for planning and remain unverified.

## The two asks, answered

First ask, the nprofile and relay list Satnam will register. A real nprofile cannot be produced from this session because it is derived from an actual Bot-Mother keypair, and our posture requires signer-only custody with key material originating in a gated ceremony rather than in an agent session. Fabricating an nprofile would be inventing an identity. What can be fixed now is the registration shape and the relay list policy. The registration should carry the Bot-Mother pubkey, a custody mode of remote signer with the NIP-46 bunker URI, a status of active on creation, a tenant scope mapped to our group identifier pending the tenant mapping decision above, and relay hints drawn from the lane policy rather than invented. The relay list should be the tenant private relay first, the public fallback relays second for OTP-style direct messages only, and nothing else; the exact hosts depend on the relay host decision above. To actually mint the nprofile, the founder must authorize the key ceremony that produces the Bot-Mother identity, at which point the registration row and the nprofile fall out of that ceremony rather than from guesswork.

Second ask, Developer or Administrator. The recommendation is Developer, with an explicit role grant and an explicit delegated authority row, and with the status field as the kill switch. Reasoning: the spec's own authority model grants capability by delegation with tightly scoped conditions, which means org role is the wrong place to carry Bot-Mother's power. Administrator would grant membership and role-management reach that directly contradicts the no-cross-tenant rule, the human-approval posture, and the least-privilege direction of the whole requirement. Administrator becomes defensible only if Bot-Mother must itself manage members or roles, which the spec forbids in spirit by routing approvals and policy through approval_policies instead. Developer plus narrow delegation keeps the bot's blast radius equal to exactly the event kinds and tenant it is delegated for, and revoking it is a status flip plus a delegation expiry rather than a role surgery.

## Recommended next action

Adopt this spec as the Bot-Mother to Hermes interoperability requirement. Resolve the three structural decisions it exposes, namely the tenant mapping between organization_id and our group identifier, the relay host question including whether livingry.services is intended as new tenant infrastructure, and the NIP-26 status check before any delegation is built. Then scope a dedicated work package that adds the four tables as migrations, wires the signer-only sign-event path against the existing NIP-46 and NIP-98 precedents, and builds the bot registration flow that mints the nprofile inside the founder-gated key ceremony. None of that is authorized by this record.

## Citation and provenance

Founder refinement given in the current task on 2026-09-29. On-disk verification performed in this session against C:\Users\ov1kn\Documents\satnam-v0.2 at pinned commit ad39d7a for the existence claims and the absence claims recorded above. Related records: bot-mother-review.md, wp-claim-foundry-design.md, claim-foundry-founder-decisions-2026-09-29.md, pre-production-build-declaration.md, and the deployment artifacts at C:\Users\ov1kn\satnamd\deploy. Owner: Michael Ovsen.
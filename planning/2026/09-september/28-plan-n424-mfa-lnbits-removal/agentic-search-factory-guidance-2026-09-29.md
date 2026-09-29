---
type: review
date: 2026-09-29
project: satnam-v0.2
status: active
tags: [satnam, bot-mother, agentic-search, discovery, factory, directional-guidance]
---

# Agentic Search and Bot-Mother Factory — directional guidance captured, mapped, and safety-read

## Status of this record

**This is NOT canonical.** It is directional guidance supplied by the founder on 2026-09-29, sourced from a Hermes-side proposal that does not have access to our coding resources. Nothing here is authority. It is captured so it can be woven into the existing systems deliberately, with the mapping and the safety analysis below attached, rather than absorbed by default. Every item remains subject to the normal plan, security review, implementation, QA, and founder gates.

## The guidance, as given

The proposal is the inverse of the llms.txt blocking trend: make Satnam an open, machine-readable registrar that agents can find and call headlessly, with rate limits, proof-of-work, and flagging as the guardrail instead of a wall.

Discovery for agents, not just humans. Nostr-native surfaces: a well-known NIP-05 file for the human and mirrored agent addresses, a NIP-11 relay information document describing the registrar, and nip05, nprofile, and noffer carried in every profile. Web surfaces for crawlers: llms.txt, ai.txt, and robots.txt allowing named AI crawlers, a sitemap, schema.org Service JSON-LD, and an OpenAPI description plus a well-known AI plugin manifest. One agentic handshake file at a well-known path that returns the registrar URL, the bridge URL, the relay list, and the birth and scan endpoints in a single fetch.

The headless birth factory. A birth endpoint accepting NIP-98 authentication or proof-of-work when anonymous, taking a label and tier, returning an nprofile plus the noffer, ndebit, and audited address fields, dry on one relay and live on another, plus public rate-limit and birth-status endpoints so an agent can poll.

Guardrails as a factory, not a lockout. Tiered rate limits per mother, per address, and globally with a sliding window, returning a rate-limit response with a retry delay and a required difficulty. Adaptive proof-of-work difficulty rising with load. Flagging rather than blocking: suspicious patterns flagged into a review queue carrying a human-review requirement, emitted to the operations log, while the caller still receives an accepted response and a queue identifier.

## Mapping onto what we actually have

Already built and landed, with commits at C:\Users\ov1kn\satnamd. The birth endpoint exists behind a default-off flag with NIP-98 verification, replay rejection, a per-mother ten-per-hour limiter, label sanitization, Vault custody, and a dry mode that writes nothing. The rate-limiter pattern, the NIP-98 header contract, the dry and live separation, and the fail-closed defaults all exist and are tested. A proof-of-work function exists in the birth module but is stubbed at zero difficulty by design in dry mode. The relay lane policy already names our own relay, the agent-lane relay, and the public fallbacks. Deployment artifacts exist as files only.

Not built, and therefore new work if adopted. No discovery surfaces of any kind exist: no well-known registrar handshake file, no llms.txt, ai.txt, or robots.txt changes, no sitemap entry, no JSON-LD, no OpenAPI description, no plugin manifest. No public rate-limit endpoint and no birth-status endpoint. No global or per-address rate tiers beyond the per-mother limiter. No adaptive difficulty. No flagging system, no review queue integration, no operations-log emission for flagged births.

## Safety read, stated plainly

Three items need deliberate decisions rather than adoption.

Anonymous birth by proof-of-work is the sharpest one. Our posture is fail-closed with accountable identity and a kill switch per binding. A proof-of-work path lets an unauthenticated caller create a real agent identity, and proof-of-work buys only a delay, not accountability. Rate limits bound the volume, not the responsibility. If anonymous birth is wanted, it should be its own founder decision with the risk stated, and the safest first form is a sandwich where anonymous births are dry-only until a human claims the binding.

The flagging-not-blocking design is sound in shape and depends on infrastructure we do not have. A review queue with a human-review requirement, an operations log emission, and a queue identifier returned to the caller all presuppose a queue that does not exist yet. Building the flagging without the queue would produce alerts nobody acts on, which is worse than not having them, because it would look like a control.

Discovery surfaces are public surfaces. Everything in the discovery list is externally visible copy and schema, which puts it under the evidence and claims discipline: no capability may be advertised that is not actually true, no endpoint may be published while it is flag-gated off, and the handshake file must not promise a live birth path while the live path is pending. The prompt's own framing, ship it without touching the network, is correct for drafting and wrong for exposure.

Two items are low risk and simply not present yet: the public rate-limit endpoint and the birth-status endpoint. Both are additive, both are privacy-neutral if the status endpoint returns only the caller's own birth by identifier, and both fit the existing read-only endpoint pattern.

## Recommended disposition

Adopt the guidance as a scoped discovery and factory work package that starts with the things that are safe now and defers the things that need decisions. Safe now: the well-known registrar handshake file, the crawler files, the JSON-LD, the OpenAPI description, the public rate-limit endpoint, and the birth-status endpoint, all drafted with placeholders and gated like every other artifact. Needs a founder decision: anonymous birth by proof-of-work, adaptive difficulty, and the entire flagging and review-queue design, because that last one is only meaningful once a queue exists. Not to be published: any discovery surface that advertises the live birth path before live enrollment and the kit acceptance land.

## Citation

Founder-supplied directional guidance, 2026-09-29, recorded by the Orchestrator. Existing-state claims verified in this session against the landed commits and the stub and mock inventory. Related records: bot-mother-hermes-interop-spec.md, bot-mother-review.md, wp-stub-mock-inventory.md, and the build chain WP-BUILD-01 through WP-BUILD-07.
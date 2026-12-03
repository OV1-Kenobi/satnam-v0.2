---
type: review
date: 2026-10-21
project: satnam-v0.2
status: active
tags: [correction, cmac, grammar, ts-expect-error, ordering, wp-c, satnam-v0.2]
plan_id: 22-plan-bot-mother-lineage-expiry-build
---

# Implementation Corrections from WP-C

Three corrections found during WP-C. Two change the approved design and need Engineering and Security acknowledgement; one is an error in my own dispatch brief. Recorded here rather than left in a return message, because each would otherwise be re-discovered by a later reader.

---

## C-WPC-1 — The SUN `cmac` grammar was half the real tag

**What the design said.** The `cmac` field is validated against `^[0-9a-f]{16}$`.

**What is actually true.** `cmac.ts` emits and compares a 16-**byte** AES-CMAC tag, which is 32 hex characters, and `verifyCmac` refuses a length mismatch. So a literal implementation of the design's grammar would reject every genuine SUN message. The happy path would have been unrepresentable while every refusal test still passed — a defect that passes a full suite and fails in the field.

**What WP-C implemented.** `^[0-9a-f]{32}$`. This refuses everything the stricter reading refuses and additionally refuses nothing a real tag can produce. It is a narrowing of the acceptable set in one direction and a widening in the other, and it is the only version in which C-6 can work at all.

**Why it matters beyond itself.** This is the second grammar in this programme transcribed shorter or differently from the artefact it validates. The first was the PIN-6 registration-uid grammar, where the security verdict's own suggested pattern would have rejected live data. The pattern is now unmistakable: a grammar copied into a design from a description is a guess until it is measured against the encoder that produces the value.

**Action needed.** Engineering Lead acknowledgement, and a design amendment so the
published grammar and the code agree. The tests already pin the 32-character form.

### Closure record (WP-F, 2026-10-21) — C-WPC-1

**ACKNOWLEDGED by Security at G4.** `19-security-implementation-verdict.md` §8 verified the
claim at its source: `src/lib/nfc/cmac.ts` returns a **16-byte** AES-128-CMAC tag
(`cmac()` at `:55-87`), and `verifyCmac` refuses a length mismatch outright (`:89-93`). A
16-hex (8-byte) `cmac` could therefore never verify; the design's `^[0-9a-f]{16}$` would
make C6.1's happy path unrepresentable while every refusal test still passed.

**The record, corrected:**

- The implemented grammar is `^[0-9a-f]{32}$` (`src/lib/nfc/card-authorization.ts:190-202`)
  and it stands. It refuses everything the shorter grammar refuses and additionally
  refuses only lengths no real tag can produce. **There is no widening of the accepted set
  beyond what the verifier can accept, and no weakening.**
- The code comment names the deviation. What is **still owed** is the *design text*: an
  amendment publishing the 32-hex grammar so the governing document and the code agree.
  `09` §7.4 step 1 still writes `^[0-9a-f]{16}$`. **Owner: Engineering Lead. This closure
  record does not claim the amendment exists.**
- C-WPC-1 is closed as a *code and acknowledgement* matter; it stays open as a *document*
  matter until that amendment lands. No gate may cite `09` §7.4's 16-hex grammar as the
  implemented grammar.


---

## C-WPC-2 — The `@ts-expect-error` assertions are inert

**What the security gate required.** G2c condition C1 asked for a construction in which a five-argument call cannot reach a delegated decision, "with a compiling `@ts-expect-error` test".

**What is actually true.** `tsconfig.json` includes `src`, `types` and `netlify` only. It does not include `tests`. So `npm run lint`, which is `tsc --noEmit`, never compiles the test files, and a `@ts-expect-error` inside a test proves nothing. The compiler never sees it.

WP-C implemented the assertions anyway and disclosed that they are inert. The executed evidence for the same claim is different and real: a runtime refusal, plus arity assertions pinning `authorizeRequest.length === 5` and `authorizeDelegatedRequest.length === 7`.

**Why it matters.** A condition recorded as "verified by a compiling test" was not verified by a compiling test. The property is still true — the runtime evidence is genuine and stronger than the compile-time assertion would have been for this purpose — but the gate record is inaccurate as written, and an inaccurate gate record is the thing this programme has been most careful about.

**Action needed.** Security acknowledgement that C1 is satisfied by the runtime evidence,
and a correction to the closure record. If a genuine compile-time proof is wanted,
`tsconfig` must include the tests, which is a separate and larger change.

### Closure record (WP-F, 2026-10-21) — C-WPC-2

**ACKNOWLEDGED by Security at G4.** `19-security-implementation-verdict.md` §8 confirmed
`tsconfig.json` includes `src`, `types` and `netlify` only; `npm run lint` is
`tsc --noEmit`, so it never compiles `tests/`. A `@ts-expect-error` inside a test file is
therefore **inert** — the compiler never sees it — and the earlier C1 verification sentence
("QA verifies by … running `npm run lint`, which compiles the `@ts-expect-error`
assertion") was false for this repository.

**The record, corrected — C1 is satisfied by runtime evidence, not by a compiling test:**

1. `authorizeDelegatedRequest` declares **seven required parameters**, with no optional
   parameter and no default, so a five-argument call cannot reach a delegated decision in
   a typed caller (`src/lib/nip46/bunker.ts`).
2. The **arity assertions are executed**: `authorizeRequest.length === 5` and
   `authorizeDelegatedRequest.length === 7`.
3. A **runtime call with five arguments throws** (`TypeError`) rather than returning a
   permissive result.

**And the standing rule this record adds:** no future gate may cite a test-file
`@ts-expect-error` as executed evidence until a second `tsconfig` includes `tests/`. That
second configuration is a separate, larger change and is **not** required for this
close-out. The assertions remain in the tests as recorded intent; they are not evidence.


---

## C-WPC-3 — My dispatch said ten typed reasons; the design says nineteen

**What I wrote.** "Seven arguments, ten typed reasons."

**What the design specifies.** Nineteen codes, and the same dispatch's own test clause says "each of the nineteen typed reasons". I copied "ten" forward from an earlier return without checking it against the design.

**What WP-C did.** Implemented nineteen, and said so plainly rather than quietly following either number.

**Action needed.** None beyond this record. It is a dispatch error, not a design change, and it is noted because it is the second time a number in one of my briefs has been wrong — the first was "twenty-two production dependencies" when the manifest had twenty-one.

---

## Two ordering findings worth carrying as method

**The `not_after` clamp made two reasons unreachable.** Performed as a single step, the clamp turns a past death date into a past `not_after`, so `expired-binding` and `expired-delegation` could never fire. WP-C split the step so each typed reason has its own reachable trigger. When a design requires each reason to have its own test, the order of the checks is part of the acceptance criteria rather than a stylistic choice.

**The protected block and the shared helper both hold.** My brief forbade editing `bunker.ts:163-179` while the design required `authorizeRequest` to delegate its first two checks to a shared helper. Both were satisfied: the helper runs first and is authoritative, and the seventeen-line block is retained byte-identical as an idempotent second evaluation, verified programmatically as contained verbatim.

---

## What is still open and must not be lost

`authorizeDelegatedRequest` has **no production call site** in this change-group. Its criteria are proven by unit tests of a function the signing path does not yet call. Gate language must describe it as a Tier 2 predicate awaiting a Tier 2 signing act, not as enforcement.

The stored PIN verifier is still byte-identical to the vault wrapping key. PIN-5 separates the token key only. That remains the stage-two triage item the founder has already sequenced.

The SUN counter's wire byte order remains unverified, and no test touches a real tag — the card tests use `cmac.ts`-generated fixtures.

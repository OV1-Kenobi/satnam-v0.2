---
type: review
date: 2026-10-21
project: satnam-v0.2
status: complete
gate: G4 close-out — condition 1 (birth-sequence record and proof-failure recovery) and condition 4 (activated-without-grant recovery)
role: implementation-agent
plan_id: 22-plan-bot-mother-lineage-expiry-build
slice: WP-F
tags: [bot-mother, birth-sequence, proof-export, recovery, sec-g2-bm-51, sec-g2-bm-54, wp-f, satnam-v0.2]
---

# Birth sequence — the true order, and the two named recoveries

This note exists because the commit message for `dd8f4a4` asserts an order the code
does not implement, and a commit message that has already succeeded cannot be rewritten.
It is the correction of record (G4 condition 1, SEC-G2-BM-51). Nothing in this note
changes a design decision; it records what the code does and names what to do when it
stops midway.

---

## 1. The order the code actually executes

Committed at `dd8f4a4`, unchanged by WP-F in sequence:

| # | Step | Committed anchor (`dd8f4a4`) | WP-F anchor (current tree) |
|---|---|---|---|
| 0 | Validate the request (role, lineage presence, expiry, relay hints) — no write | `:1653-1751` | `:1732-1855` |
| 1 | INSERT the binding `suspended` | `:1764-1783` (insert `:1768`) | `:1868-1887` (insert `.from` `:1873`) |
| 2 | APPEND the birth event — **the commit point** | `:1828-1844` (append `:1829`) | `:1932-1948` (append `:1933`) |
| 3 | UPDATE the binding to `active` | `:1846-1858` (update `:1847`) | `:1950-1963` (update `:1953`) |
| 4 | INSERT the role grant (a duplicate is success) | `:1861-1876` (insert `:1866`) | `:1965-1980` (insert `:1970`) |
| 5 | READ the group chain and export the four proof values | `:1878-1879` (read `:1879`) | `:1982-2025` (read `:1997`) |
| 6 | Build the phase-1 commitment and return | `:1881-1912` | `:2026-2058` |

**The order is: append, activate, grant, prove.**

The commit message states: *"insert suspended, append the birth (commit point), prove,
activate, grant"*. That is not the tree. `05` §7.1 records the four-step sequence as
insert `suspended` → append the birth → flip to `active` → insert the grant, and §7.3
answers a duplicate that has a birth event with `409`; neither document places the proof
read before the activation. The proof read was never a step of the sequence — it is the
response's evidence export, and it runs where the response is assembled.

**Why WP-F did not re-order it.** Re-ordering would be a behaviour change to a sequence
the security gate has already assessed as safe at every prefix (the binding is inserted
`inert`, and activation is reachable only after a successful append). The gate's
condition offered either correction; WP-F took the record correction and the named
recovery rather than a code re-order that would also turn the completion path's
designed `409` into a success.

---

## 2. What a proof-read failure leaves, and the named recovery

**The state.** If the proof export (step 5) fails, the binding is
`active`, the birth event exists and the role grant exists — the authority is live —
while the four values (`spawn_seq`, `spawn_row_hash`, `parent_row_hash`,
`genesis_row_hash`) were not returned. Re-running `bot_bind` does not repair it: the
duplicate path answers an active binding that has a birth with `409 binding-conflict`.

**The response states it.** The failure is no longer a bare `500 Internal server error`.
The caller receives:

```json
{
  "success": false,
  "error": "spawn-proof-unavailable: the birth is recorded and the binding is active, but the group spawn chain could not be read and verified, so the four proof values (...) were not exported",
  "binding_id": "<uuid of the binding>",
  "spawn_seq": <the birth row's seq>,
  "recovery": "Re-export the four values without another write: read the group's spawn_events rows in seq order with the service-role key and verify them with exportBirthProof(rows, spawn_seq) from src/lib/bots/spawn-log.ts. Do not assemble the values by hand; if that verifier refuses, the chain has an integrity fault and must be investigated before a proof can be exported."
}
```

No hash, no key and no other row content is returned or logged; the log line carries the
code, `binding_id` and `spawn_seq` only.

**The operator procedure, precisely.** The four values are a pure function of the group's
verified chain, so they are recoverable without a write:

1. With the service-role key, read the group's rows:
   `SELECT * FROM spawn_events WHERE group_id = '<group_id>' ORDER BY seq ASC;`
   Every column is required, because `row_hash` commits to the whole row: `seq`,
   `binding_id`, `created_at` (the stored text, never re-rendered), `delegation_id`,
   `event_type`, `group_id`, `parent_pubkey`, `role`, `row_version`, `spec_hash`,
   `subject_pubkey`, `terminal_status`, `prev_hash`, `row_hash`.
2. Map each row to a `SpawnEventRow` (the shape `toSpawnRow` in
   `netlify/functions/register-identity.ts` produces) and call:

   ```
   npx tsx -e "import { exportBirthProof } from './src/lib/bots/spawn-log.ts'; \
     /* rows = the array read in step 1 */ \
     console.log(exportBirthProof(rows, <spawn_seq>));"
   ```

   `tsx` is a devDependency of this repository (`package.json`), and the process needs
   the rows supplied by the caller; it contacts no database itself.
3. `exportBirthProof` runs `verifySpawnChain` first and **refuses** (`SpawnChainError`)
   when the chain does not verify, when `seq` names no row, or when that row is not a
   birth. A refusal is a chain-integrity fault: stop and investigate.
4. **Never assemble the four values by hand.** They are exported from one verified walk
   precisely so that a hand-built proof cannot silently state a position in a chain
   nobody checked.

**What this recovery does not claim.** It does not make the original request succeed, and
it does not repair a chain that genuinely fails verification. It removes the state from
"someone will discover it": the caller is told the state, the identifiers, and the action.

---

## 3. The activated-without-grant prefix (G4 condition 4, SEC-G2-BM-54)

**The state.** Step 4 can fail after step 3 succeeds (a 500-class database error, not the
idempotent `23505`). The binding is then `active` and born, with no active grant. A
binding-half `bot_authorize` refuses `409 issuer-not-found`, and a plain retry used to
refuse `409 binding-conflict` — the state was live and stuck.

**The recovery, implemented.** A retry of the SAME `bot_bind` request (the same five
fields: `role`, `parent_binding_id`, `birth_depth`, `custody_mode`, `expires_at`) now
finishes the interrupted sequence:

- `completeBindingDraft` runs the five-field comparison for an active row too, so a
  different request still refuses;
- if the stored row is `active`, has its birth, and **no** `role_grants` row exists, the
  completion returns and the shared idempotent grant insert writes the missing grant with
  the retrying caller as `granted_by_pubkey`;
- the response is the ordinary birth response, including the four proof values and the
  commitment.

**What still refuses.** `active` + birth + an active grant is a completed bind: `409
binding-conflict`, no write. `active` + birth + a grant that exists but is not `active`
is refused `409 grant-not-active` — reactivating authority is an operator action, never a
side effect of retrying a bind. `active` with no birth is refused `409 binding-conflict`
(unreachable through this sequence; fail closed).

Exercised by two tests in `tests/functions/register-identity-bot-actions-lineage.test.ts`:
`an ACTIVE binding whose GRANT is missing is completed by a matching retry (SEC-G2-BM-54)`
and `a COMPLETED bind still refuses a repeat with 409 and writes nothing`.

---

## 4. What this note does not claim

No database was contacted. `015` has never been through a PostgreSQL engine and remains
unapplied and bannered; nothing here is evidence about a constraint, a trigger, RLS or the
apply step. The state descriptions above are about the application's sequence, which the
unit tests exercise against a double.

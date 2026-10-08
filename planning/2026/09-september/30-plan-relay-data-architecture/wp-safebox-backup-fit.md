# WP Safebox Backup-Relay Fit — BACKUP-RELAY pattern assessment (30-plan-relay-data-architecture)

- session id: `wp-safebox-fit-2026-09-30`
- plan id: `30-plan-relay-data-architecture`
- date: 2026-09-30
- role: Engineering-Lead — assessment and fit analysis only
- status: assessment only — no code, no commits, no push, no installs, no live contact, no database contact; no `.env` file was opened
- modality: text-only Tier 0 (LMRP: no visual source, no visual deliverable; cheapest valid path)
- reference posture: **Safebox is REFERENCE ONLY — pattern source for design thinking, never authority and never a copy target.** Nothing in this artifact authorizes importing Safebox code, config, keys, or endpoints. Every mechanism below is judged against our own authority order (founder instruction > AGENTS.md > Livingry decisions > relay lane policy > architecture records); Safebox specs inform, they do not decide.

## Pinned inputs (read in full, read-only, never executed)

Safebox reference at `C:\Users\ov1kn\AppData\Local\Temp\opencode\safebox-ref\`:
- `README.md` (194 lines) + `README.public.md` (61 lines) — experimental Python/FastAPI wallet+records app; Phase 1+2 complete, Phase 3 current; `safebox==0.2.1`
- `docs/PHASE3-PROPOSAL.md` + `docs/INITIAL-PROPOSAL.md` — NIP-60-inspired relay-held encrypted wallet lineage (nsec holder = controller; separation of key / code / data)
- `docs/specs/` listing (64 entries) + read in full: `BLOSSOM-BLOB-STORAGE-AND-TRANSFER.md` (203 lines), `BACKUP-AND-RECOVERY-PLAN.md` (54 lines), `NWC-NFC-VAULT-EXTENSION.md` (321 lines), `NFC-FLOWS-AND-SECURITY.md` (988 lines), `NAUTH-PROTOCOL.md`, `NEMBED-PROTOCOL.md`, `CASHU-STORAGE-AND-MULTI-MINT.md`, `OFFERS-AND-GRANTS-FLOWS.md`, `TRANSPORT-SECURITY-AND-HYBRID-ADDRESSING.md`, `INDEX.md`
- `safebox/` package listing (16 files; `acorn.py` wallet engine, `nostr.py`, `func_utils.py` blob crypto, `cli_acorn.py`, `safedaemon.py`) — structure listed only; no code executed
- `skills/` listing (`agent-api/SKILL.md` only) — listed only
- `docker-compose.yaml` (35 lines) + `Dockerfile` (73 lines) — deployment shape (port 7375, `./data:/app/data`, `./secrets:/run/secrets`, liboqs build stage, gunicorn+uvicorn)
- `pyproject.toml` (67 lines) — dependency surface (Python ≥3.11<3.14, `monstr ^0.1.9`, `python-blossom ^1.0.2`, `liboqs-python ^0.14.1`, fastapi/sqlmodel/gunicorn, `argon2-cffi`, `pyserial`, `filelock`, postgres pair `asyncpg`+`psycopg2`)
- `app/` listing + `app/nwc.py` header (80 of 1397 lines, read-only) — NWC listener/dispatch shape only

Our own artifacts (authority side):
- `wp-eval2-mirrors-design.md` (231 lines, full) — verdict: mirrors-only; mirrors are NOT backups; blobs stay ceremony-track (§8); kind-to-lane matrix (§6); six-rule verification (§5); Supabase-wins (§4)
- `wp-eval1-data-inventory.md` (296 lines, full) — 20 STAY-SERVER / 2 MIRROR / 0 MOVE; `nfc_backups` escrow precedent (§1.17); Vault custody split (§2.2); RV1–RV9
- `wp-eval3-threat-review.md` (147 lines, full) — F-INV-01 through F-INV-08; unnamed-key blocker (F-INV-02); unwritten-ceremony blocker (F-INV-07); Blocked verdict
- Vault/seal patterns via WP-BUILD-02 artifacts (plan + impl report, read-only, not the code): `28-plan-n424-mfa-lnbits-removal/wp-build02-plan.md` (§§1–14: `src/lib/vault/` five-file module, XChaCha20-Poly1305 path-bound AAD, 0700/0600, temp+rename, bcrypt PIN verifier, revoke-mark, rotation primitives) + `wp-build02-impl-report.md` (COMPLETED, 25 tests, boundary commit `563a896`, no push)
- Relay lane policy: `public/.well-known/satnam.json` (82 lines) + `public/llms.txt` (65 lines) — human lane `wss://relay.satnam.pub`, agent lane `wss://relay.shock.network`, public fallbacks OTP-only `wss://relay.damus.io`, `wss://relay.nostr.band`; conventions: NIP-46 remote signer (signer only touches key; browsers/PWAs never hold one), NIP-98 endpoint auth, scoped delegation rows

## Verdict up front

**Safebox contributes four borrowable PATTERNS and zero borrowable COMPONENTS.** The Backup-Relay question — encrypted backup blobs held on the founder's own plus a few other relays for recovery, alongside cloud and local relays — is answerable with Safebox-patterned thinking inside our existing gates: (1) per-blob random-key AES-style envelopes map onto our `nfc_backups` descriptor shape; (2) home-vs-transfer store separation maps onto a durable-hold vs short-lived-transfer split; (3) vault-side request binding (double signatures + single-use nonce + timestamp window) maps onto our NIP-98 + delegation checks; (4) PIN-gated release intent maps onto our `releaseWithPin` order (revoke → PIN → unseal). Everything else — Cashu/ecash value layer, NWC value-forwarding execution, the Python service itself, its dependency tree, its PQC and serial-port surfaces, its backup-plan document as written — is **adapt-reject or ignore** (details in §§(a)–(f)). **No backup blob is published to any relay under this assessment.** The mirrors §8 gate stands unchanged: named key + written ceremony + paddock trial restore + founder approval first. This artifact requires no approval to file; every build step it contemplates requires explicit founder approval (see §11).

---

## (a) Which Safebox mechanisms map onto our backup needs — and which do not

Our backup needs (from eval1/eval3, restated): (i) issuer-key survival (16-byte `IssuerKey` living only in the satnamd Vault at `nfc/issuer.key`); (ii) card backup blobs (`nfc_backups` precedent: opaque client-encrypted AES-GCM blobs, PIN-derived key, server cannot decrypt, FK cascade on card revoke); (iii) directory snapshots (registry state whose authoritative copy is Supabase; mirrors M-1/M-2 are derived display copies and explicitly NOT restore sources).

| # | Safebox mechanism (what it is) | Maps onto | Fit verdict | Why |
|---|---|---|---|---|
| SB-1 | Blossom per-blob encryption: random 32-byte key + 12-byte IV per blob, AES-256-GCM (`encrypt_bytes`/`decrypt_bytes` in `safebox/func_utils.py`); record keeps `blobref/blobtype/blobsha256/origsha256/encryptparms`; plaintext hash verified on ingest; re-encrypt-to-local-key on receipt | (ii) card backup blobs; (iii) large directory snapshots | **ADAPT the pattern, do not borrow the code** | Envelope/metadata split is exactly our `nfc/backups/{id}.json` descriptor shape (wrapped only, never raw). Per-blob random keys give the forward-secrecy-across-generations property F-INV-02 demands (theft of one generation key ≠ disclosure of all generations). Our seal is XChaCha20-Poly1305, not AES-GCM — no interop needed; new envelopes follow OUR seal conventions with per-backup key derivation (open design point RV-SB-2). |
| SB-2 | Home-vs-transfer store split (`BLOSSOM_HOME_SERVER` durable vs `BLOSSOM_XFER_SERVER` short-lived; xfer→home fallback retrieval; best-effort delete; TTL/purge policy on xfer; startup warning when xfer==home) | (ii)+(iii) transfer-vs-hold separation | **ADAPT as topology principle** | Gives the durable-hold vs short-lived-transfer split our ceremony needs: transfer copies exist to move bytes, then die by TTL; hold copies exist to restore from, under the named key. Safebox's own operational note (delete unauthorized/best-effort; shared xfer/home dev-only) is adopted verbatim as a constraint: confidentiality must never depend on delete succeeding. |
| SB-3 | Nostr transmittal: `nauth` handshake (NIP-44 + NIP-59 giftwrap; auth kinds / transmittal kinds in 1400–1499 regular or 21400–21499 ephemeral); `nembed` Bech32 envelope (portable, checksummed, NOT encryption); relay-native async delivery; `secure_transmittal` to recipient pubkey; transport-vs-payload layering (TLS/WSS per-hop + payload crypto end-to-end; DNS for discovery, npub for addressing) | (iii) snapshot manifest delivery; (ii) blob-reference delivery | **ADAPT selectively** | Payload-over-transport layering matches our posture (NIP-44 minimum; envelope always plaintext per F-INV-06). `nembed` as CHECKSUMMED ENVELOPE is a good idea for noisy QR/NFC/bootstrap channels; it is NOT a backup container and must never be mistaken for encryption. Ephemeral-vs-regular kind choice is an open design point: transfer handshakes want ephemerals (no long-lived residue); backup manifests want deliberate persistence with quorum — do not conflate the two. No kind collision with our mirror kinds (31402/31403/87) was observed in the specs read. |
| SB-4 | NIP-60-style encrypted proof events (kind 7375, NIP-44 to own pubkey; relay reconstruction of wallet state) | (iii) encrypted snapshot events (small manifests) | **ADAPT the SHAPE only (encrypted-to-self events reconstruct state)** | Precedent that relay-held encrypted-to-self events can be a recovery input. Scope is narrow: small manifest events (hashes, version heads, wrapped per-blob keys) on the founder StrFry, decryptable only under the named backup key, consumable only by the written ceremony. Never a substitute for the authoritative Supabase copy; never client-rendered. |
| SB-5 | NFC/vault + PIN-gate: card token `k` = service-key-NIP-44-encrypted `nwc_secret:pin` in `nembed` (`h` host binding, `a` amount hint); `NWCSecret` mapping with per-card rotation (rotate ⇒ old cards die); vault endpoints validate signatures → decrypt token → resolve secret → check PIN → emit `pin_ok` → dispatch; `card-status` preflight advisory, vault authoritative; request binding `requester_pubkey/sig/nonce/ts` + `requester_service_pubkey/sig`, single-use nonce table (`nfcrequesternonce`), bounded TTL/retention, service allowlists (`NFC_REQUESTER_SERVICE_ALLOWLIST`, `RECORD_REQUESTER_*` opt-in) | Vault release discipline; rotation/revoke semantics | **ADAPT intent + binding shape; REJECT the trust shape** | Compatible intent: fail-closed vault validation, rotation-as-revocation, PIN as per-card gate, advisory-preflight vs authoritative-decision split (mirrors our release order: revoke-mark → PIN → unseal). Friction (see §(d)): Safebox vault RECOVERS the wallet key and EXECUTES payment/dispatch on token presentation; our Vault must never execute on token presentation — `releaseWithPin` releases sealed bytes to authorized local consumers only. Safebox PIN-invalid-continue UX is rejected for restore (fail closed, no bypass). NIP-4 NWC crypto is rejected (NIP-44 minimum). |
| SB-6 | NWC-forwarding validation: kinds 23194/23195/23196; `NWCSecret` sender-pubkey resolution (`event.pubkey → NWCSecret → npub → wallet`); `p`-tag conflict rejection; pool publish across `NWC_RELAYS`; methods `pay_invoice/make_invoice/present_record/offer_record/pay_ecash` | Delegation/binding validation PATTERNS for ceremony tooling | **ADAPT patterns only; value-forwarding itself OUT OF SCOPE** (see §(f)) | Nonce single-use + timestamp window + dual (wallet+service) signatures + allowlist is the same shape as our NIP-98 replay dedupe + NIP-26 delegation checks. Borrow the checklist, not the channel: ceremony tooling that touches backups reuses OUR NIP-98/NIP-26 gates, never NWC payment methods. |
| SB-7 | Cashu/ecash core (`Acorn`: proofs in memory, multi-mint `keyset→mint` routing, `issue_token/accept_token/pay_multi/swap_multi_consolidate`, Lightning deposit/melt) | — (we hold no ecash) | **IGNORE for the backup question** | See §(f). No proofs, no mints, no melt/swap exist in our tree; there is nothing to back up and no engine to borrow. |
| SB-8 | ML-KEM PQC payload protection (`liboqs`, responder-KEM-must-be-present-or-fail-closed, never-substitute-local-KEM) | — | **IGNORE (defer with a review trigger)** | No quantum-safe-backup requirement is recorded in our decisions. Cost (native liboqs build, `liboqs-python`, KEM lifecycle, cross-instance drift class) with zero stated backup benefit. Revisit only if the founder records a PQC requirement; the fail-closed KEM rule is worth keeping as a one-line principle if that day comes. |
| SB-9 | `BACKUP-AND-RECOVERY-PLAN.md` as written (RPO 1-min metadata / RTO 30-min; daily-30d/weekly-12w/monthly-12m; encrypt-at-rest; separate failure domain; checksums; clean-env restore + migration replay + login/pay/offer checks; monthly staging drill; quarterly DR sim) | Ceremony outline | **ADAPT the skeleton; the document as-is does NOT satisfy F-INV-02/07** | Retention cadence + drill cadence + separate-failure-domain + restore-checks are adoptable sentences. Missing everything our blockers require: no named key, no custody, no rotation semantics, no roles, no dependency-ordered replay, no evidence list, no unrecoverable set, no trial-restore gate. Our ceremony (§(c)) supersedes it; do not file the Safebox doc as our plan. |
| SB-10 | Deployment shape + dependency tree (FastAPI/Jinja `app/`, gunicorn+uvicorn, SQLite default `data/database.db` + optional Postgres, `./data` + `./secrets` + `./branding` volumes, `SECRET_BOOTSTRAP_MODE`, PQC + serial + Cashu + Blossom client deps) | — | **IGNORE — do not adopt, do not fork, do not container-clone** | A second Python service with a ~50-dependency tree (Cashu, Lightning, serial NFC, liboqs, three DB drivers) for a backup need our TypeScript Vault + Supabase + StrFry already cover would add attack surface, operator burden, and review load with no capability gain. Any Blossom-compatible holding we need is a narrow new store (see §(e)), not this stack. |

Kind-collision note (checked, read-only): Safebox in-spec kinds — 7375 (proof bundles), 23194/23195/23196 (NWC), 21401 (ecash delivery), 1400–1499 / 21400–21499 (nauth auth/transmittal) — do not collide with our mirror kinds 31402 / 31403 (or 87). Backup manifest kinds, when designed, must be chosen from an unused range and added to the client allow-list with the same greppability rule (mirrors §3.1); proposed numbers stay `[REQUIRES VERIFICATION]` (RV-SB-6).

---

## (b) Concrete backup-relay topology (conditional design — NOT authorized to build)

**Gate first:** no backup blob is published to any relay or Blossom store until the §(c) ceremony is written, the backup-key section (RV-SB-2) is founder-approved, persistence inputs exist, and a paddock trial restore passes. Until then the Supabase authoritative copy + existing operational snapshots remain the ONLY recovery path (mirrors §8 restated). What follows is the topology TO DESIGN AGAINST, not a build order.

### b.1 Holders and what each holds

| Holder | Holds | Encrypted form | Under which key | Lane-policy status |
|---|---|---|---|---|
| Founder StrFry (VPS, founder-operated) | (1) backup MANIFEST events (small): backup generation id, version head, per-blob wrapped keys, blob hashes (`blobsha256`/`origsha256` analogues), dependency-order markers; (2) small card-backup ciphertexts ONLY if under event-size limits with headroom | NIP-44-style encrypted-to-backup-key events; tag-minimal (no group linkage, no approver lists, no relay hints — mirrors §3.2 discipline extended to backup kinds) | Named backup key (RV-SB-2: algorithm + versioning + custody Vault path + invocation roles + offline key backup + rotation; loss ⇒ §(c) unrecoverable set) | First and initially ONLY backup holder. Persistence inputs (disk, retention, pruning, backup schedule, restore time) owed before paddock (F-INV-05). |
| Founder-operated Blossom-patterned HOLD store (new narrow service, founder infra — NOT `blossom.getsafebox.app`) | Large ciphertext bytes: card backup blobs over event-size limits; directory snapshot payloads | Per-blob random data key (SB-1 pattern), AES-class AEAD per OUR seal conventions; manifest on StrFry holds the wrapped per-blob keys + hashes; blobs addressable by hash | Per-blob random keys, themselves wrapped under the named backup key (so one manifest decryption unlocks the generation; per-generation rotation without re-encrypting all history — design point RV-SB-2) | New-service gate: ADR + Security review + founder approval + capability manifest + CSP/connect-src update. Never a third-party Blossom without the same gates PLUS operator agreement. |
| Founder-operated Blossom-patterned TRANSFER store (same host family, SEPARATE logical store or prefix; TTL/purge enforced) | In-flight transfer ciphertexts only (restore-assist, operator-initiated copy, never the hold copy) | Same per-blob envelope; keys travel ONLY inside the manifest/transfer authorization, never beside the bytes | Same as hold; transfer store sees ciphertext + addressing metadata only | Dev/test may share hold+transfer ONLY with the Safebox startup-warning discipline (shared xfer/home = dev-only + loud warning). Production: separate, TTL'd, purged. Delete is best-effort — confidentiality rests on encryption, never on delete (SB-2 constraint adopted). |
| `wss://relay.satnam.pub` (human lane) | Directory MIRRORS only (M-1/M-2, mirrors §6). **No backup blobs, no manifests, no wrapped keys** under this assessment | N/A | N/A | Lane matrix unchanged. Any backup use = lane expansion ⇒ lane-matrix update + Security review + founder written approval. |
| `wss://relay.shock.network` (agent lane) | Directory MIRRORS only, and only post-manifest + founder approval (mirrors §6 rule 2). **No backup content** under this assessment | N/A | N/A | Same expansion gate as above, plus operator agreement / retention statement / load coordination (RV-M2 carried). |
| `wss://relay.damus.io`, `wss://relay.nostr.band` | OTP-style DMs only (status quo). **No mirrors, no backups, no manifests — nothing new** | N/A | N/A | Unchanged unless the founder explicitly expands lane policy in writing (itself requiring lane-matrix update + Security review). |
| Supabase (authoritative) | Everything (§7 remainder); the recovery REPLAY TARGET, never a blob publisher | Service-role enforcement as today | Existing custody (Vault for secrets; service-role rows for state) | No demotion. Projection is one-way (Supabase → relay/Blossom); relays/Blossom never feed Supabase except through the ceremony replay path with signature + quorum checks. |
| Offline custody (founder-held, off-host) | Backup-key backup (split custody media); issuer-key backup; ceremony records + witness signatures | Sealed/offline per the key section; never on relays, never in Blossom, never in git | Custody story in RV-SB-2 | The copy that survives host loss. Without it, §(c) unrecoverable set applies in full. |

### b.2 What flows where (normal vs recovery)

- Normal operation: authoritative writes hit Supabase. A one-way projector (future work package, gated) publishes (i) public mirrors M-1/M-2 to the StrFry per mirrors §6, and (ii) NOTHING backup-shaped anywhere. Backup generation is a separate scheduled ceremony-tool run (authenticated via OUR NIP-98 + delegation gates, SB-6 checklist): snapshot → per-blob random-key encrypt → upload ciphertext to HOLD store → wrap per-blob keys under named backup key → publish manifest event to founder StrFry → record evidence (hashes, counts, quorum observation) → file signed generation record. Relay outage never blocks authoritative writes (mirrors lag, truth does not).
- Recovery operation: ONLY through the §(c) ceremony. No client self-restores from mirrors or manifests; no Blossom fetch outside ceremony authorization; replay lands on a clean target in dependency order with verification before re-enable.
- Card-restore assist (operator-mediated, PIN-gated): card backup ciphertext is fetched from HOLD (never TRANSFER except during the move), unwrapped inside the Vault boundary after `releaseWithPin` discipline, re-encrypted to the receiving context (Safebox `transfer_blob` re-encrypt-to-local-key step adapted), and the transfer copy purged by TTL. The server never sees plaintext it is not authorized to hold: `nfc_backups` server-blind precedent is preserved — restore-assist operates on wrapped material except inside the ceremony-authorized boundary (founder decision Q4 in §(g)).

### b.3 Explicitly excluded from every relay and Blossom store

Issuer-key bytes in ANY form (even encrypted — offline only until the founder decides otherwise with a full key section); PINs, PIN verifiers beyond their existing homes, NSECs, vault keys, delegation tokens in full, approver lists, group member lists, audit content, counters, reservations, seen-events, grants/policies beyond the manifest's dependency-order markers. (Eval1 §7 + mirrors §7 + F-INV-08 carried forward; backup kinds get the same tag-minimality rule as mirror kinds.)

---

## (c) Recovery ceremony (required shape) + what stays unrecoverable on key loss

Adapted from F-INV-07 (which this section satisfies as a draft for review — NOT as an approved ceremony). Roles, steps, evidence, and trial-restore are all REQUIRED before any blob leg activates.

### c.1 Roles (founder assigns names; no step proceeds without its role filled)

- **Authorizer** (founder or founder-delegated, in writing): declares loss scope, authorizes recovery, re-enables writes. Only the Authorizer can move the work state past `Blocked` into recovery execution.
- **Executor** (operator): runs the ordered steps, handles key invocation inside the named Vault/offline location, records evidence. Never the sole witness.
- **Verifier** (Security Agent or named reviewer): checks signatures against pinned keys BEFORE any decryption; checks counts/hashes after replay; signs off each gate.
- **Witness** (second human, per presence expectations): observes key invocation + replay + re-enable; co-signs the ceremony record. No witness, no re-enable.
- **Drafter** (Engineering Lead): owns this ceremony text and its revisions; does not execute recovery and does not self-authorize.

### c.2 Ordered steps (fail-closed gates between each)

1. **Detect and declare.** Scope the loss (which generations, which holders, whether Supabase authoritative is intact). Isolate writes to affected scopes (freeze projector + affected mutating endpoints; consent freeze direction per eval1 §3.3). Authorizer signs the recovery declaration. *Gate: no locate/fetch without a signed declaration.*
2. **Locate.** Name the relays/stores, manifest event kinds+ids, and quorum threshold for the backup set (same event observed on k-of-n including the founder StrFry — six-rule rule 6 extended to manifests). Record quorum observations. *Gate: single-holder manifest sets are UNVERIFIED — label only, never restore from.*
3. **Verify (before decrypt).** Check manifest authority signatures against pinned keys; check per-blob hashes; reject unpinned-authority records, rewound versions, future timestamps (six-rule rules 1–5 applied to backup kinds). *Gate: any verification failure stops the ceremony; do not "restore what verifies and skip the rest" without a new Authorizer decision.*
4. **Decrypt.** Invoke the named backup key in the named Vault/offline location by the named roles; log invocation metadata ONLY (who, when, which generation, key version — never key material, never plaintext). Unwrap per-blob keys inside the boundary. *Gate: Verifier + Witness present.*
5. **Replay in dependency order.** Groups → members/bindings → identifiers/Lightning rows → delegations/grants/policies → NFC/card descriptors → audit continuity markers (F-INV-07 order). Each stage verified (row counts vs last-known-good, hash spot-checks, signature re-validation sample) before the next begins. Partial replay without rollback markers is prohibited — define the rollback marker per stage before starting it. *Gate: stage evidence filed before advancing.*
6. **Verify the rebuild.** Before/after counts, hash spot-checks, negative check (no unpinned-authority record admitted), service checks (registration read path, NIP-05 resolution, issuer GET, NFC counter monotonicity on scratch, delegation evaluation against server rows). *Gate: Verifier sign-off.*
7. **Re-enable.** Reopen writes, publish a new directory/manifest head with bumped versions, file the signed ceremony record with witness co-signature, schedule the post-mortem + lessons record. *Gate: Authorizer re-enable signature.*

### c.3 Evidence per step (filed with the ceremony record)

Blob/manifest hashes; quorum observations (which holders served identical bytes); decryption invocation record (roles, time, key version — no material); per-stage before/after counts; verification samples; the signed declaration, stage sign-offs, and re-enable authorization; witness co-signature. Retention follows the backup retention doctrine (adopt SB-9 cadence: daily-30d / weekly-12w / monthly-12m, subject to founder confirmation Q7).

### c.4 Trial-restore (paddock, before ANY demotion discussion)

Restore the LATEST generation into a scratch target (never the operational store), run §c.2 steps 2–6 end to end with the named key, and file the paddock evidence. Pass criteria: rebuild counts match, spot-checks pass, negative check passes, ceremony record complete. A failed trial blocks the blob leg — it does not produce a "restore manually and carry on" authorization. Cadence thereafter: monthly drill (scratch) + quarterly full simulation (SB-9 cadence adopted).

### c.5 What stays UNRECOVERABLE on backup-key loss (stated plainly for the founder decision)

- Every backup generation encrypted under the lost key (all of them — no per-generation escape unless per-generation keys with independent custody were designed in, RV-SB-2).
- Any registry/card state that existed ONLY on relays/Blossom after a Supabase demotion (no demotion is proposed here; this is the cost line that makes demotion unacceptable without offline key backup).
- Audit continuity anchored to relay-held events (ordering + completeness cannot be re-proven).
- Transfer-store copies (by design short-lived; never a recovery source).
- PINs do NOT belong in this list: our PIN-gate is a bcrypt VERIFIER, not a wrapping key — a forgotten card PIN is recoverable via rotation/re-issue (new PIN, new descriptor, old revoked). What is NOT recoverable on PIN loss is the card-holder's own client-side PIN-derived plaintext (the `nfc_backups` server-blind precedent): if the holder loses the PIN AND no ceremony-authorized wrapped copy exists, that card's escrow is opaque permanently. State this to holders before promising otherwise (Q4).

---

## (d) Compatibility and friction with vault/seal, PIN-gate, bunker, NIP-98 (NIP-46/NIP-07 where relevant)

### d.1 Vault/seal — compatible layout, different cipher, same invariants

- **Compatible:** sealed-envelope + metadata-split layout (Safebox `encryptparms`-beside-`blobref` ≈ our `SealedEnvelope` beside path-keyed descriptor); AAD path-binding (ours) ≈ transfer-hash verification (theirs) as the anti-copy/anti-swap property; atomic temp+rename + 0700/0600 + symlink/traversal rejection (ours) ≈ Safebox's operational hardening notes; value-free logs on both sides; rotation-version fields on both sides (`ver`).
- **Friction (resolve by OUR conventions winning):** AES-256-GCM/12-byte-IV (Safebox) vs XChaCha20-Poly1305/24-byte-nonce (ours) — no conversion, no dual-stack; all NEW backup envelopes follow the Vault seal (RV-SB-2 derives per-backup keys within it). Safebox `encryptparms` carrying the data `key` inside record metadata is acceptable THERE because the metadata itself is encrypted-to-wallet; our manifests are encrypted-to-backup-key for the same reason — never store a data key beside its ciphertext in plaintext. Safebox service-key-held card tokens (decryptable server-side by key possession) are NOT our model: our Vault key alone never releases anything without the PIN gate + revoke check (release order is load-bearing).

### d.2 PIN-gate — same word, different mechanism, restore must be strictest

- **Ours (satnamd):** server-side bcrypt verifier (`SATNAMD_PIN_HASH`, 6-digit convention, 5 tries → 5-min lockout); `requirePinRelease` wrapper; release order revoke → PIN → unseal; NO cryptographic PIN-binding today (PRD `xorWrappingKeys` equivalent via `crypto.scrypt` is a founder-gated D4 option, not implemented).
- **PWA-side (satnam-v0.2 `pin-gate.ts`, read-only reference):** `argon2id` (`m:65536,t:3,p:4`) verifier at `nfc/{card_uid}.pin_verifier`; deliberately NOT copied into satnamd (no second dependency).
- **Safebox:** PIN travels INSIDE the card token (`nwc_secret:pin`), checked at vault time, with per-card PINs sharing one active secret, rotation revoking the secret, and UX that can CONTINUE on PIN mismatch by user choice.
- **Friction decisions:** (1) Restore/recovery NEVER continues on PIN mismatch — fail closed, no continue-anyway. (2) PIN is an authentication factor, not the backup key, unless D4 is explicitly approved and designed (a verifier cannot unwrap anything by itself). (3) Rotation semantics align (rotate ⇒ old material dies) and are adopted as stated: backup-key rotation does NOT re-protect old generations unless they are re-encrypted (F-INV-02); card rotation revokes descriptors with FK-cascade semantics preserved into purge requests.

### d.3 Bunker (NIP-46) and browser signing (NIP-07) — the invariant Safebox must not break

- **Our posture (llms.txt + eval1 §2.2):** NIP-46 remote signer — the signer is the ONLY component that touches a key; browsers and PWAs NEVER hold one. PWA persistence runs over HTTP to Netlify; delegation/evaluator files carry "Stripped: supabase import" decoupling by design.
- **Safebox friction:** Safebox `/direct` vault endpoints EXECUTE settlement at the vault using the recovered wallet key (payment + NWC dispatch inside the service). That concentrates signing authority in a network-reachable service — the exact shape our bunker exists to prevent. **Adaptation boundary: borrow Safebox's VALIDATION shape (signatures + nonce + timestamp + allowlist + secret-mapping resolution), never its EXECUTION shape.** No endpoint in our tree may spend, sign-as-user, or release-then-forward on bare token presentation; Vault release goes to authorized LOCAL consumers through `releaseWithPin`, and any remote act still requires its own NIP-98 + delegation evaluation at signing time against server rows (F-INV-08).
- **NIP-07 (where relevant):** browser-extension signing fits the same invariant from the other side — the key lives in the extension (or the remote bunker), the PWA handles intents and verification, never key bytes. Safebox's NFC-login (`loginwithnfc` minting a session on card presentation) may only map onto our posture as: card presentation ⇒ NIP-07/bunker challenge ⇒ NIP-98-signed request ⇒ server-side replay + rate-limit + counter checks ⇒ session. A card tap alone must never mint authority. NIP-07 vs NIP-46 is a signer-location choice for later packages; neither changes the backup topology, and neither is authorized here.

### d.4 NIP-98 + delegation — checklist-compatible, enforcement stays server-side

- Safebox request binding (wallet signature + service signature over canonical payload, bounded timestamp, single-use nonce persisted in `nfcrequesternonce`, allowlist) is field-for-field the shape of OUR NIP-98 replay dedupe (`nip98_seen_events`, PK-conflict consume, ~5-min TTL, fail-closed mutating) + NIP-26 delegation checks (delegator pinned, delegatee == signer, kind/scope/time bounds, revocation rejects). Adopt the CHECKLIST for ceremony tooling auth; keep ENFORCEMENT where it is (server rows at signing time; relay copies are hints per F-INV-04 circularity note). Safebox's compatibility-mode (policy-disabled legacy callers) is NOT adopted for anything backup-shaped — backup tooling is strict-mode only from day one.

---

## (e) Adopt vs adapt vs ignore — cost and build-vs-borrow per mechanism

Cost dimensions per mechanism: new SERVICE (build/host/operate/monitor/back-up-the-backup-store), DEPENDENCY tree (new libs, native builds, lockfile), NETWORK surfaces (relays, Blossom hosts, CSP/connect-src, firewall/DNS), REVIEW gates (ADR, Security review, founder decisions, trial restore). Rule: any new dependency, skill, plugin, hook, MCP server, or external integration in a future plan is flagged for Security review + founder approval (no exceptions).

| Mechanism | Adopt (take as-is) | Adapt (re-implement minimal pattern in our stack) | Ignore | Cost if pursued | Build-vs-borrow recommendation |
|---|---|---|---|---|---|
| Blossom holding (per-blob keys, home/xfer split, TTL/purge, fallback retrieval) | NO — never point at `blossom.getsafebox.app`; never import `python-blossom` (wrong stack) | **YES — adapt envelope + split + TTL discipline into a narrow founder-operated store + client** | — | New narrow service (storage caps/retention/prune/backup-of-store inputs owed); small TS HTTP+auth client (new code, no new dep expected — confirm at design); CSP/connect-src additions; ADR + Security + founder gates; trial restore | **BUILD narrow** (founder infra, our seal). Borrow NOTHING (no third-party Blossom, no Python client port). |
| Nostr transmittal (nauth handshake, NIP-44/NIP-59, ephemeral vs regular kinds, nembed envelope, relay-native delivery) | NO as a backup transport protocol | **YES — adapt layering (payload-over-transport), nembed-as-checksum-envelope for noisy channels, ephemeral-handshake vs persistent-manifest distinction** | — | Design-only cost now (kind selection, tag-minimality, allow-list); implementation later (client read path + negative tests per six-rule pattern extended to backup kinds) | **BUILD on our Nostr stack** (already Nostr-native). Borrow no Safebox handshake code. |
| Encrypted-to-self recovery events (NIP-60/kind-7375 shape) | NO as code | **YES — adapt shape for small manifests on founder StrFry** | — | Manifest kind design + six-rule-extension tests + quorum publish/read; no new service | **BUILD** (manifest spec + tests). |
| NFC/vault validation shape (double signatures, nonce table, timestamp window, allowlists, secret-mapping resolution, rotation-as-revocation) | NO — never the execute-on-token endpoints | **YES — adapt checklist into ceremony-tooling auth + Vault release discipline** | — | Server-side only; strict-mode; no new dep | **BUILD** (checklist + tests reusing NIP-98/NIP-26 paths). |
| PIN-gating | NO (Safebox token-embedded PIN + bypass UX) | **YES — intent only, executed through OUR bcrypt gate + PWA argon2 overlay, restore strict fail-closed** | — | None now; D4 scrypt option stays founder-gated | **BUILD on existing gate**; borrow nothing. |
| NWC value-forwarding (pay/make/invoice/ecash methods, pool dispatch, direct-execution vault) | — | — | **IGNORE (out of scope, §(f))** | Would add payment authority to the backup plane + bunker violation + new relay trust | Neither build nor borrow for backup. |
| Cashu/ecash engine | — | — | **IGNORE (§(f))** | Full wallet stack + mints + Lightning with zero backed-up assets | Neither. |
| ML-KEM PQC | — | — | **IGNORE with trigger** (revisit iff founder records PQC requirement) | liboqs native build + lifecycle + drift class | Neither now. |
| Backup-plan document | NO as our plan | **YES — skeleton (cadence, drills, failure-domain, checks)** | (body ignored — F-INV-02/07 unsatisfied) | Ceremony drafting + review + trial | **BUILD** the §(c) ceremony; file Safebox's doc as "read, not adopted." |
| Deployment shape (FastAPI service, compose, liboqs image, secrets mounts) | NO | — | **IGNORE** | Second service + ~50 deps + operator load | Neither. |
| `skills/agent-api/SKILL.md` | NO (no skill activation here) | — | **IGNORE for backup** (any future agent API touching backups = new integration gate) | Skill review + approval if ever proposed | Neither now; flag if proposed. |

Net new-service count if the founder approves the full topology: **ONE narrow founder-operated blob-hold service** (hold + transfer logical split, TTL/purge, capability manifest) plus the ALREADY-EXISTING founder StrFry carrying manifests. Everything else is design, tests, and ceremony — no second runtime, no Python stack, no PQC, no serial, no mint.

---

## (f) Cashu/ecash and NWC-forwarding: in or out of scope? — OUT, with reasoning

**Recommendation: OUT OF SCOPE for the backup question. Both are value-movement planes, not recovery planes, and this assessment draws the boundary at patterns (§(d)–(e)) rather than at value flow.**

1. **Nothing to back up.** Our tree holds no Cashu proofs, names no mints, implements no `issue/accept/swap/melt` paths. Backing up a wallet engine we do not run would create custody liability (proof-key material, mint trust, Lightning invoice state) with zero restorable assets behind it.
2. **Wrong trust direction.** NWC-forwarding concentrates LIVE spending authority (vault recovers key ⇒ executes ⇒ dispatches). Backup custody must DE-concentrate authority (split custody, quorum invocation, offline key backup, witness). Merging them puts the recovery key one token-presentation away from a spend — the bunker violation named in §(d.3).
3. **Review economy.** Each plane carries its own gates (money-movement: payment policy, mint trust, Lightning configuration, PCI-adjacent handling; recovery: key ceremony, trial restore, offline custody). Bundling them multiplies reviewers without improving either verdict.
4. **What STAYS in scope from those chapters:** the VALIDATION CHECKLIST (nonce/timestamp/allowlist/secret-mapping from NWC-vault; proof-safety staging `PENDING→OK/ERROR` as a status-language model for long restores; rollback/recovery-record discipline from ecash delivery-safety — Safebox's "uncertain delivery ⇒ best-effort rollback + persisted recovery artifact" is directly reusable as "uncertain replay stage ⇒ rollback marker + persisted stage record"). Value movement itself stays out.

---

## (g) Open questions for the founder (numbered; nothing below is decided)

- **Q1 — Backup scope:** registry snapshots + card backup blobs + directory manifests (recommended), or a narrower first slice (card blobs only)? Card-only defers the registry-key ceremony but leaves Supabase snapshots as the sole registry path (accepted today).
- **Q2 — Backup-key custody (RV-SB-2 core):** standalone named backup key with offline split custody (recommended for registry/directory scope) vs Vault-key-derived per-backup keys vs client-PIN-derived only? Who are the invocation roles, and is a quorum required?
- **Q3 — Issuer-key prohibition:** confirm issuer-key bytes NEVER touch relays/Blossom in any form (recommended: offline split custody only), or authorize an encrypted-on-relay design with a full key section?
- **Q4 — Server-blind boundary:** may operator-assisted card restore ever see plaintext inside the ceremony boundary, or must restore-assist stay fully wrapped end-to-end (holder device decrypts)? The `nfc_backups` precedent says blind; ceremony convenience says bounded visibility with witness. Decide before design.
- **Q5 — Blossom-patterned store:** authorize designing the ONE narrow founder-operated hold/transfer store (recommended next design slice), or defer Blossom-patterned holding entirely (relay manifest events + existing snapshots only, accepting event-size limits)?
- **Q6 — Lane stance:** confirm NO backup content on `relay.satnam.pub` / `relay.shock.network` / `damus.io` / `nostr.band` without a separate written lane expansion (recommended: confirm). Any early exception for the agent lane?
- **Q7 — Retention doctrine:** adopt SB-9 cadence (daily-30d / weekly-12w / monthly-12m; monthly scratch drill; quarterly full sim) for backup generations and ceremony records?
- **Q8 — PQC:** any quantum-safe requirement for backup envelopes now (default: no; trigger recorded)?
- **Q9 — Trial-restore authorization:** authorize a PADDOCK trial restore design (scratch target, synthetic data) as the next gated step after the key section + ceremony text, with the blunt rule that NO trial touches real data without a second explicit authorization?
- **Q10 — Sequencing:** next artifact order preference — (i) backup-key section, then (ii) ceremony text, then (iii) hold-store design, then (iv) paddock trial plan (recommended) — or a different slice first?

---

## 10. Assumptions, Requires Verification, risks, handoff

### Assumptions
- 008–011 are not applied to any operational database except as confirmed under eval1 RV3 (banners stand until the founder gates otherwise).
- All Safebox evidence comes from read-only file reads at the stated reference path on 2026-09-30; working-tree planning dirt does not affect findings. Safebox version drift after this date is out of scope until re-read.
- No `.env` was opened; env-dependent claims come from code defaults and committed config, never live secrets.
- The lane policy in `satnam.json`/`llms.txt` is the intended assignment until the founder changes it in writing.
- `nembed` checksum behavior, NWC kind numbers, Blossom defaults, and vault endpoint paths are taken from Safebox specs as DESCRIBED (reference-only); our implementation, if any, re-derives them from our own specs and tests, never by copying.

### Requires Verification (design-phase, fail-closed; unresolved items stay named, never assumed)
- **[RV-SB-1]** No Safebox code, config, or key material entered our tree (verify: `git status` + staged-file list show only the two planning files from this session; no new dependency in any lockfile).
- **[RV-SB-2]** Backup-key section is UNWRITTEN (algorithm, generation/versioning, per-backup derivation vs single-key scope, Vault path, invocation roles/quorum, offline key backup, rotation + re-encryption policy, PIN/passphrase story). Fail-closed: no blob leg leaves design until this section is founder-approved.
- **[RV-SB-3]** Hold-store persistence inputs are unstated (storage caps, retention, pruning, backup-of-the-store schedule, restore time) for BOTH the founder StrFry manifests and any future hold/transfer store. Fail-closed: paddock-only until published (F-INV-05 carried).
- **[RV-SB-4]** `relay.shock.network` operator agreement / retention / load coordination for ANY backup use is absent (RV-M2 carried). Fail-closed: no agent-lane backup content.
- **[RV-SB-5]** Per-blob key-wrapping construction (wrap under named backup key; manifest holds wrapped keys + hashes) is a DESIGN PRESCRIPTION here, not an implementation — confirm at ceremony-design time with Security review; fail-closed on any plaintext-key-beside-ciphertext construction.
- **[RV-SB-6]** Exact backup manifest kind numbers, version width, skew tolerance, quorum k/n: UNDECIDED (mirrors RV-M6 pattern). Confirm at implementation with Security review; shapes fixed here, constants later.
- **[RV-SB-7]** No client in our tree treats relay/Blossom data as truth without the six-rule-equivalent set (code survey owed by the future implementation package; mirrors RV-M3 carried and extended to backup kinds).
- **[RV-SB-8]** NIP-07 signer-location choice (extension vs NIP-46 remote) for ceremony-adjacent approvals is undecided and IMMATERIAL to this topology (no approval flow is authorized here).
- **[RV-SB-9]** Eval1 RV1–RV4 dispositions (fix-before-mirror) are carried: no backup projector or ceremony tooling is built on the assumed schema; binding references resolve against the live operational schema or fail closed.

### Risks / blockers
- Key-loss-equals-loss and key-theft-equals-disclosure (F-INV-02) apply to every generation under one key — the per-blob-wrapping recommendation contains but does not remove this; offline split custody is the only mitigation, and it is a founder decision (Q2).
- Revocation-delay and fork-display are inherent to relay-held manifests; six-rule-extension + Supabase-wins + fail-closed render contain but do not eliminate them. Third-party holders/clients will display stale/forged sets (accepted residual, stated where shown).
- The hold store becomes a second persistence system with its own backup recursion (who backs up the hold store). Answer in the hold-store design or accept single-copy risk in writing — do not discover it during recovery.
- Cost if pursued: ONE narrow store + manifest spec + ceremony text + quorum publish/read + six-rule-extension tests + trial restores + ongoing drill cadence — for a steady state where every enforcement read STILL hits Supabase (backups remove no server reads; they add recovery capability, not latency relief).

### Recommended next action + handoff
- **Next:** founder answers Q1–Q10 (or the subset gating the next slice); Engineering Lead then drafts the backup-key section (RV-SB-2) as a standalone gated artifact → Security review → founder approval → ceremony text → hold-store design → paddock trial plan. Each slice returns through Security review; none authorizes a build.
- **Founder approval required: YES** — before any key material is generated or placed, before any relay/Blossom holder is activated for backup content, before any manifest kind is finalized, before any trial touches real data, before any Supabase table is demoted (none is, under this assessment). **No** approval needed to file this assessment itself.
- Work state: `Awaiting Founder Decision` (scope/architecture/risk). Routing on approval follows the delivery flow (Implementation → Review → Security Review → Release readiness → Awaiting Deployment Authorization); the Orchestrator may sequence handoffs but cannot waive the change-plan gate or this role's routing.

---

## 11. Footer — findability, dispositions, commit evidence, checkpoint, modality

- Findability (file-existence plus one grep round-trip, both executed 2026-09-30):
  - `Test-Path planning/2026/09-september/30-plan-relay-data-architecture/wp-safebox-backup-fit.md` → `True` (this file).
  - `Select-String -Pattern "Safebox is REFERENCE ONLY" -Path planning/2026/09-september/30-plan-relay-data-architecture/wp-safebox-backup-fit.md` → two matches (line 9 header posture + this footer line), proving retrievability of the reference-only posture.
- Deletion disposition: **N/A** — this work package deletes, removes, hides, or quarantines nothing (LRN-2026-071).
- Preserve artifact: **N/A** — no destructive action; nothing to snapshot.
- Commit evidence: **no commit** (assessment only; working tree untouched by this session except this new planning file + its checkpoint file). Do NOT commit, push, install, edit code, execute fetched code, or contact live surfaces.
- Claims requiring verification: RV-SB-1–RV-SB-9 above; eval1 RV1–RV9 and mirrors RV-M1–RV-M6 as carried; reference path + line counts in the header.
- Founder approval required: **Yes** (scope/architecture/risk decisions Q1–Q10 before any build); **No** approval needed for filing this assessment artifact itself.
- Checkpoint: `planning/2026/09-september/30-plan-relay-data-architecture/checkpoint-wp-safebox-fit-2026-09-30.md` (session id `wp-safebox-fit-2026-09-30`, plan id `30-plan-relay-data-architecture`, childPids `[]`).
- Modality report (text-only Tier 0): detected class text-only; required modality none; candidate model Tier 0 free text; selected model this session; escalation not needed (no visual source, no visual deliverable); visible observations N/A; extracted text N/A (all conclusions from file reads cited above); uncertainty none material beyond RV-SB items; next action founder decision per §10; human review required Yes (founder scope/risk decisions).

<!-- LRN-2026-071 deletion-disposition: N/A (assessment only, no destructive action).
     LRN-2026-153 [REQUIRES VERIFICATION]: RV-SB-1–RV-SB-9 enumerated above, fail-closed defaults stated.
     LRN-2026-131 single-writer: Supabase remains the single writer for all 20 STAY tables; no second writer and no DB copies proposed; future projector/blob publisher is a one-way derived-data copy gated on ceremony + trial restore. -->

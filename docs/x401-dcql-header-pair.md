# x401 + DCQL header pair for SatNam Pylon — draft for review

Open in VS Code via `powershell.exe code --reuse-window 'C:\...\path'` through execute_code. Do not use WSL `code "/mnt/c/..."`.

## What this proves

A single guarded route, for example `GET /pylon/mandate/:id`, asks the caller to prove they hold a SatNam authority credential that is still inside its window. The verifier is SatNam itself at `did:web:satnam.pub`. The credential type inside DCQL is `https://satnam.pub/credentials/authority-credential/v1`. The credential is your 27-member authority credential, whose window is `not_after = min(issued_at + 24h, binding_expires_at, deleg_expires_at)`. The wallet only discloses the four fields the route needs.

## DCQL query (the verifier puts this inside credential_requirements.digital)

```json
{
  "credentials": [
    {
      "id": "satnam-authority-1",
      "format": "dc+sd-jwt",
      "meta": {
        "vct": "https://satnam.pub/credentials/authority-credential/v1",
        "type_values": [["VerifiableCredential", "SatnamAuthorityCredential"]]
      },
      "claims": [
        { "path": ["credentialSubject", "groupId"] },
        { "path": ["credentialSubject", "role"] },
        { "path": ["credentialSubject", "bindingStatus"] },
        { "path": ["credentialSubject", "subjectPubkey"] },
        { "path": ["validFrom"] },
        { "path": ["validUntil"] },
        { "path": ["issuer"] }
      ],
      "trusted_authorities": [
        { "type": "openid_federation", "openid_federation": "https://satnam.pub/.well-known/openid-federation" }
      ]
    }
  ]
}
```

Notes: `format` is `dc+sd-jwt` when you add Selective Disclosure JWT, or `jwt_vc_json` for a plain JWT verifiable credential. `trusted_authorities` uses dereferenceable pointers the wallet follows to learn where to obtain the credential. Do not add an x401-specific issuer list.

## Wire headers (copy the shape, replace nonce and vp_token live)

**Challenge the verifier sends on a 401:**

```
HTTP/1.1 401 Unauthorized
WWW-Authenticate: x401 proof_type="dc_api" realm="satnam"
PROOF-REQUEST: <base64url of JSON below>
```

`PROOF-REQUEST` body as JSON before base64url:

```json
{
  "credential_requirements": {
    "digital": {
      "client_id": "did:web:satnam.pub",
      "response_type": "vp_token",
      "response_mode": "dc_api",
      "nonce": "<fresh 16+ bytes base64url>",
      "dcql_query": { "...same as above..." }
    }
  }
}
```

Sign this inner OpenID for Verifiable Presentations request as the verifier with a JWS so the wallet sees you as the relying party. Include `aud` as the wallet origin and `nonce` freshness when you go to the Digital Credentials API. Without a signature the request is bound to the invoking origin and nonce.

**Retry the agent sends:**

```
GET /pylon/mandate/:id
PROOF-RESPONSE: <base64url of JSON below>
```

`PROOF-RESPONSE` body as JSON before base64url:

```json
{
  "vp_token": "<SD-JWT VC string: <issuer JWT>~<disclosure>~<holder JWT>>"
}
```

For a plain Data Integrity proof the `vp_token` is a JSON verifiable presentation with a proof instead. If the verifier issues a reusable OAuth Verification Token after proving, carry it as `Authorization: DPoP <token>` on later calls.

If money is also required on the same route, do not fold it into x401. Return a separate `402 Payment Required` with `scheme_hint x402` per the x401 non-goal. Keep the proof header and the payment header separate, same as your treasury measured by the Treasurer.

## Mapper (where the W3C view comes from)

The function `authorityCredentialToW3CView` in `C:\Users\ov1kn\Documents\satnam-v0.2\src\lib\authority\to-w3c-vc.ts` builds the W3C Verifiable Credentials Data Model version 2.0 shape from the same 27-member credential at presentation time. It does not store a second copy. The context is `https://www.w3.org/ns/credentials/v2` plus `https://satnam.pub/contexts/authority-v1.jsonld`, the credential type is `SatnamAuthorityCredential`, `validFrom` is `issued_at`, `validUntil` is `not_after`, `issuer` is `did:web:satnam.pub#<issuer_pubkey>`, and the subject is `did:key:<subject_pubkey>`. The five `seam_*` fields and `value_mandate_ref` stay null in `cred_version 1` and are not mapped.

## How to wire locally

1. Netlify gateway: on a guarded handler, if no valid `PROOF-RESPONSE`, respond 401 with `PROOF-REQUEST` built by `buildProofRequestHeaderValue({ nonce, verifierDid, dcql: SATNAM_DCQL_QUERY })`.
2. Wallet/PWA: invoke the DC API with that request, assemble the SD-JWT presentation from the OPFS vault, post to the handler, and include `PROOF-RESPONSE` built by `buildProofResponseHeaderValue({ vpToken })`.
3. Handler verification: verify the holder signature, verify the issuer Schnorr over the 12-member commitment via `verifyCredential`, check `bindingStatus === "active"` and `groupId` matches the tenant, and check `validFrom <= now < validUntil`. Optionally mint a Verification Token for replay.

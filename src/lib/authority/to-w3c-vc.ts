/**
 * x401 DCQL query + HTTP header pair for SatNam authority — DRAFT for founder review
 *
 * Route: any guarded HTTP resource, e.g. GET /pylon/mandate/:id
 * What the verifier asks for: "prove you hold a SatNam authority credential
 * that authorises this subject_pubkey for this tenant, and that it is still
 * inside its window." The verifier is SatNam itself (did:web:satnam.pub), the
 * request is signed by the verifier, and the wallet proves with a presentation
 * that is selective — only binding_status, role, group_id and subject_pubkey.
 *
 * Files opened via: powershell.exe code --reuse-window 'C:\...\path' through execute_code
 */
import type { AuthorityCredential } from "../vault/types.js";

// ---------------------------------------------------------------------------
// 1. AuthorityCredential → W3C VC Data Model 2.0 view (derived, not stored)
// ---------------------------------------------------------------------------
//
// The 27-member SatNam credential is the source of truth, hashed as
// lowercase_hex(SHA-256(domain_tag("authority-credential", cred_version) || utf8(canonical_json(credential)))).
// The W3C view is computed at presentation time and never persisted alongside it.
//
// Mapping used here (conservative, no invented fields):
//   id               → urn:uuid:<binding_ref>            (nostr_identity_bindings.id)
//   type             → ["VerifiableCredential","SatnamAuthorityCredential"]
//   issuer           → did:web:satnam.pub#<issuer_pubkey>  (or did:key: when issuer_pubkey is a raw x-only key)
//   validFrom        → issued_at
//   validUntil       → not_after (= min(issued_at+W, binding_expires_at, deleg_expires_at) per §5.3)
//   credentialSubject.id → did:key:<subject_pubkey>  (also npub display in app)
//   credentialSubject.groupId, role, bindingStatus, specHash  → the four claims you actually need to disclose
//   credentialStatus → { id: "https://satnam.pub/status/<binding_ref>#<cred_digest>", type:"BitstringStatusList" } (future; null today)
//   proof            → external: the issuer_signature over the 12-member commitment (BIP-340 Schnorr), carried as DataIntegrityProof or as JWT envelope when you add SD-JWT
//
// Everything with prefix seam_ and value_mandate_ref stays null in cred_version 1 (K2 + §7.11) and is not mapped.

export interface W3CSatnamVC {
  "@context": ["https://www.w3.org/ns/credentials/v2", "https://satnam.pub/contexts/authority-v1.jsonld"];
  id: string;
  type: ["VerifiableCredential", "SatnamAuthorityCredential"];
  issuer: string;
  validFrom: string;
  validUntil: string;
  credentialSubject: {
    id: string;
    groupId: string;
    role: "adult" | "offspring";
    bindingStatus: "active" | "suspended" | "revoked";
    bindingRef: string;
    subjectPubkey: string;
    specHash: string;
    // Delegation half is omitted on binding-half credentials; included only when deleg_* is non-null.
    delegation?: {
      allowedKinds: readonly number[];
      expiresAt: string | null;
      ref: string;
      status: "active" | "revoked" | "expired";
    } | null;
  };
  credentialStatus?: { id: string; type: string };
  // proof is added by the securing mechanism, not here
}

export function authorityCredentialToW3CView(
  cred: AuthorityCredential,
  opts: { issuerDidWeb: string; credDigest: string }
): W3CSatnamVC {
  const { issuerDidWeb, credDigest } = opts;
  // issuerDidWeb is e.g. "did:web:satnam.pub"; key fragment is the signing pubkey when present
  const issuer = cred.issuer_pubkey ? `${issuerDidWeb}#${cred.issuer_pubkey}` : issuerDidWeb;
  const vc: W3CSatnamVC = {
    "@context": ["https://www.w3.org/ns/credentials/v2", "https://satnam.pub/contexts/authority-v1.jsonld"],
    id: `urn:uuid:${cred.binding_ref}`,
    type: ["VerifiableCredential", "SatnamAuthorityCredential"],
    issuer,
    validFrom: cred.issued_at,
    validUntil: cred.not_after,
    credentialSubject: {
      id: `did:key:${cred.subject_pubkey}`,
      groupId: cred.group_id,
      role: cred.role,
      bindingStatus: cred.binding_status,
      bindingRef: cred.binding_ref,
      subjectPubkey: cred.subject_pubkey,
      specHash: cred.spec_hash,
      delegation: cred.deleg_ref
        ? {
            allowedKinds: cred.deleg_allowed_kinds ?? [],
            expiresAt: cred.deleg_expires_at,
            ref: cred.deleg_ref,
            status: cred.deleg_status as "active" | "revoked" | "expired",
          }
        : null,
    },
    credentialStatus: {
      id: `https://satnam.pub/status/${cred.binding_ref}#${credDigest}`,
      type: "BitstringStatusList",
    },
  };
  return vc;
}

// ---------------------------------------------------------------------------
// 2. DCQL query for x401 (what the verifier puts inside credential_requirements.digital)
// ---------------------------------------------------------------------------
//
// x401 carries a Verifier-composed OpenID4VP request. The DCQL says which
// credentials satisfy which query. The verifier is the relying party, so the
// request is signed by the verifier (JWS), not by the wallet. The wallet may
// fulfil it natively, relay it, or fetch a remote result.
//
// This query asks for one credential of type SatnamAuthorityCredential where
// the holder can disclose groupId + role + bindingStatus + subjectPubkey, and
// the verifier will also check validFrom/validUntil and issuer trust.
// The issuer trust is expressed as dereferenceable pointers the wallet can follow
// (OpenID Federation), not as an x401-specific allowlist.

export const SATNAM_DCQL_QUERY = {
  credentials: [
    {
      id: "satnam-authority-1",
      format: "dc+sd-jwt", // SD-JWT VC when you add it; "jwt_vc_json" also valid for plain JWT VC
      meta: {
        vct: "https://satnam.pub/credentials/authority-credential/v1",
        type_values: [["VerifiableCredential", "SatnamAuthorityCredential"]],
      },
      claims: [
        // Claims the verifier needs to see; SD-JWT lets the holder hide the rest.
        { path: ["credentialSubject", "groupId"] },
        { path: ["credentialSubject", "role"] },
        { path: ["credentialSubject", "bindingStatus"] },
        { path: ["credentialSubject", "subjectPubkey"] },
        { path: ["validFrom"] },
        { path: ["validUntil"] },
        { path: ["issuer"] },
      ],
      trusted_authorities: [
        // Dereferenceable — wallet follows to learn where to obtain the credential.
        { type: "openid_federation", openid_federation: "https://satnam.pub/.well-known/openid-federation" },
      ],
    },
  ],
} as const;

// ---------------------------------------------------------------------------
// 3. HTTP header pair — what hits the wire (base64url JSON, no secrets)
// ---------------------------------------------------------------------------
//
// The verifier protects GET /pylon/mandate/:id (or any guarded route) like this:
//
//   401 Unauthorized
//   WWW-Authenticate: x401 proof_type="dc_api" realm="satnam"
//   PROOF-REQUEST: <base64url(JSON)>        ← the object below, as one header value
//
// The agent retries with:
//
//   GET /pylon/mandate/:id
//   PROOF-RESPONSE: <base64url(JSON)>       ← VP token(s) or return_uri
//   // optionally, Authorization: DPoP <token> if the verifier issued a Verification Token (OAuth)
//
// x401 explicitly does not carry payment here; for a paid action also return
// 402 Payment Required with scheme_hint x402 per the spec. Keep the two headers separate.

function b64urlJson(v: unknown): string {
  const json = JSON.stringify(v);
  const b64 = Buffer.from(json, "utf8").toString("base64");
  return b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

// The Verifier-composed request — add "aud" (wallet origin) and "nonce" per
// OpenID4VP when you sign it. The signature (JWS) binds the verifier as relying party.
export function buildProofRequestHeaderValue(opts: {
  nonce: string;                // fresh 16+ bytes, base64url
  verifierDid: string;          // e.g. "did:web:satnam.pub"
  dcql: typeof SATNAM_DCQL_QUERY;
}): string {
  const payload = {
    // x401 top-level — reserved for values not yet expressible inside the native request
    credential_requirements: {
      digital: {
        // This inner object is a valid OpenID4VP Authorization Request with DCQL
        // Fields shown are the minimum; add client_id, response_type, response_mode, aud as you wire the DC API.
        client_id: opts.verifierDid,
        response_type: "vp_token",
        response_mode: "direct_post.jwt", // or "dc_api" when using the browser Digital Credentials API
        nonce: opts.nonce,
        dcql_query: opts.dcql,
      },
    },
    // Optional: where the wallet should POST the VP if not returning inline
    // return_uri: "https://satnam.pub/pylon/verify/callback",
    // Optional: OAuth token endpoint hint for a reusable Verification Token after proving
    // token_endpoint: "https://satnam.pub/oauth/token",
  };
  return b64urlJson(payload);
}

// What the wallet sends back (inline presentation)
// For SD-JWT VC this is the SD-JWT string: <issuer JWT>~<disclosure 1>~...~<holder binding JWT>
// For DataIntegrity it is a JSON VP with proof.
export function buildProofResponseHeaderValue(opts: {
  vpToken: string;              // the SD-JWT VC string or JWT VP, already signed by holder/issuer
  presentationSubmission?: unknown; // DCQL presentation_submission when using OpenID4VP
}): string {
  const payload = {
    vp_token: opts.vpToken,
    ...(opts.presentationSubmission ? { presentation_submission: opts.presentationSubmission } : {}),
  };
  return b64urlJson(payload);
}

// ---------------------------------------------------------------------------
// 4. Example wire values (copyable, no secrets — replace nonce + tokens live)
// ---------------------------------------------------------------------------

// Example verifier challenge (what your gateway would send on a 401):
//
//   PROOF-REQUEST: eyJjcmVkZW50aWFsX3JlcXVpcmVtZW50cyI6eyJkaWdpdGFsIjp7ImNsaWVudF9pZCI6ImRpZDp3ZWI6c2F0bmFtLnB1YiIsInJlc3BvbnNlX3R5cGUiOiJ2cF90b2tlbiIsInJlc3BvbnNlX21vZGUiOiJkaXJlY3RfcG9zdC5qd3QiLCJub25jZSI6IjEyMzQ1NiIsImRjcWxfcXVlcnkiOnsiY3JlZGVudGlhbHMiOlt7ImlkIjoic2F0bmFtLWF1dGhvcml0eS0xIiwiZm9ybWF0IjoiZGMrc2Qtand0IiwibWV0YSI6eyJ2Y3QiOiJodHRwczovL3NhdG5hbS5wdWIvY3JlZGVudGlhbHMvYXV0aG9yaXR5LWNyZWRlbnRpYWwvdjEiLCJ0eXBlX3ZhbHVlcyI6W1siVmVyaWZpYWJsZUNyZWRlbnRpYWwiLCJT YXRuYW1BdXRob3JpdHlDcmVkZW50aWFsIl1dLCJjbGFpbXMiOlt7InBhdGgiOlsiY3JlZGVudGlhbFN1YmplY3QiLCJncm91cElkIl19LHsicGF0aCI6WyJjcmVkZW50aWFsU3ViamVjdCIsInJvbGUiXX0seyJwYXRoIjpbImNyZWRlbnRpYWxTdWJqZWN0IiwiYmluZGluZ1N0YXR1cyJdfSx7InBhdGgiOlsiY3JlZGVudGlhbFN1YmplY3QiLCJzdWJqZWN0UHVia2V5Il19LHsicGF0aCI6WyJ2YWxpZEZyb20iXX0seyJwYXRoIjpbInZhbGlkVW50aWwiXX0seyJwYXRoIjpbImlzc3VlciJdfV0sInRydXN0ZWRfYXV0aG9yaXRpZXMiOlt7InR5cGUiOiJvcGVuaWRfZmVkZXJhdGlvbiIsIm9wZW5pZF9mZWRlcmF0aW9uIjoiaHR0cHM6Ly9zYXRuYW0ucHViLy53ZWxsLWtub3duL29wZW5pZC1mZWRlcmF0aW9uIn1dfV19fX0=
//
// Decode that value with: JSON.parse(Buffer.from(headerValue.replace(/-/g,"+").replace(/_/g,"/"),"base64").toString("utf8"))
//
// Example retry (what the holder sends after obtaining the VP):
//
//   PROOF-RESPONSE: eyJ2cF90b2tlbiI6IjxT RC1KV1QgfiBEaXNjbG9zdXJlc34gSG9sZGVyIEpXVD4ifQ

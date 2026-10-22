/**
 * @module bots/binding-payload
 * @description WP-CLAIM-FOUNDRY-BUILD (plan 29-plan-claim-foundry-ui) — pure
 * validators and payload builders for the three additive bot actions on the
 * preserved register-identity function: `bot_bind`, `bot_delegate`,
 * `bot_approval_policy`.
 *
 * Every builder returns the exact JSON body live mode would sign, so the same
 * value is shown in the dry preview, asserted in tests, and posted in live mode —
 * one source, no divergence. Validation messages are kept in the same shape as
 * the server's so a person never sees two vocabularies for one rule.
 *
 * CONVERGENCE (plan §7): the only transport is a NIP-98 signed POST to
 * REGISTER_IDENTITY_PATH. This module contains no database client and performs
 * no direct table write.
 *
 * SECURITY Condition 2 (plan verdict): `delegation_token` is REFUSED. Nothing in
 * this package validates a token, and persisting an unvalidated string into a
 * column a future signer path may read as delegation proof would create a stored,
 * unverified authority claim. The fail-closed default is refusal plus NULL.
 */

import { REGISTER_IDENTITY_PATH } from '../claim/claim-path';

// ---------------------------------------------------------------------------
// Shared vocabulary (mirrors migration 010 and the server branches)
// ---------------------------------------------------------------------------

export const CUSTODY_MODES = ['remote_signer', 'local_signer', 'nip07'] as const;
export type CustodyMode = (typeof CUSTODY_MODES)[number];

/** Bot roles only — guardian/steward are human custody roles in this flow. */
export const BOT_ROLES = ['adult', 'offspring'] as const;
export type BotRole = (typeof BOT_ROLES)[number];

/** The four roles the schema accepts anywhere a role is written. */
export const ALL_ROLES = ['guardian', 'steward', 'adult', 'offspring'] as const;
export type AnyRole = (typeof ALL_ROLES)[number];

export const DEFAULT_ALLOWED_KINDS = [1, 4, 42] as const;

export const TEN_YEARS_MS = 10 * 365 * 24 * 60 * 60 * 1000;

/**
 * Plan §11 step D1: the delegation expiry defaults to one year. Applied here,
 * client-side, so the composed payload ALWAYS carries an `expires_at` — the 010
 * column is NOT NULL and the server refuses a delegation with no expiry rather
 * than inventing a lifetime for an authority row (register-identity.ts
 * `bot_delegate`).
 */
export const DELEGATION_DEFAULT_EXPIRY_MS = 365 * 24 * 60 * 60 * 1000;

/** The documented one-year default expiry, as an ISO string. */
export function defaultDelegationExpiryIso(nowMs: number = Date.now()): string {
  return new Date(nowMs + DELEGATION_DEFAULT_EXPIRY_MS).toISOString();
}

/** The expiry actually sent: the caller's value, or the documented default. */
export function effectiveDelegationExpiry(expiresAt?: string | null): string {
  return expiresAt && expiresAt.length > 0 ? expiresAt : defaultDelegationExpiryIso();
}

export const ACTION_KINDS = {
  bot_bind: 'bot_bind',
  bot_delegate: 'bot_delegate',
  bot_approval_policy: 'bot_approval_policy',
} as const;

/** The refused-token message. Same shape the UI shows and the tests assert. */
export const DELEGATION_TOKEN_REFUSED =
  'delegation_token is refused: this package does not validate delegation tokens, ' +
  'so it will not store one. Token minting and validation are a server-side path.';

// ---------------------------------------------------------------------------
// Primitives
// ---------------------------------------------------------------------------

const HEX64 = /^[0-9a-f]{64}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isHex64(value: unknown): value is string {
  return typeof value === 'string' && HEX64.test(value);
}

export function isUuid(value: unknown): value is string {
  return typeof value === 'string' && UUID.test(value);
}

export function isCustodyMode(value: unknown): value is CustodyMode {
  return typeof value === 'string' && (CUSTODY_MODES as readonly string[]).includes(value);
}

export function isBotRole(value: unknown): value is BotRole {
  return typeof value === 'string' && (BOT_ROLES as readonly string[]).includes(value);
}

export function isAnyRole(value: unknown): value is AnyRole {
  return typeof value === 'string' && (ALL_ROLES as readonly string[]).includes(value);
}

/** wss:// only — a tenant private relay cannot be named over plain ws. */
export function isWssRelay(value: unknown): value is string {
  return typeof value === 'string' && /^wss:\/\/[^\s]+$/i.test(value);
}

/**
 * Validate an expiry against the same rules the server applies before any write:
 * parseable, future-only, within a ten-year horizon. Mirrors
 * `register-identity.ts:494-515`.
 */
export function validateExpiry(value: unknown): { ok: boolean; iso?: string; error?: string } {
  if (value === undefined || value === null || value === '') return { ok: true };
  if (typeof value !== 'string') {
    return { ok: false, error: 'expires_at must be an ISO 8601 timestamp string' };
  }
  const parsedMs = Date.parse(value);
  if (Number.isNaN(parsedMs)) return { ok: false, error: 'expires_at is not a valid date' };
  const nowMs = Date.now();
  if (parsedMs <= nowMs) return { ok: false, error: 'expires_at must be in the future' };
  if (parsedMs - nowMs > TEN_YEARS_MS) {
    return { ok: false, error: 'expires_at may not exceed 10 years from now' };
  }
  return { ok: true, iso: new Date(parsedMs).toISOString() };
}

/**
 * Validate an allowed-kinds set: non-empty array of non-negative integers. The
 * empty set is refused with the same shape the schema's non-empty check would
 * produce.
 */
export function validateAllowedKinds(value: unknown): { ok: boolean; kinds?: number[]; error?: string } {
  if (!Array.isArray(value) || value.length === 0) {
    return { ok: false, error: 'allowed_kinds must be a non-empty array of event kinds' };
  }
  const kinds: number[] = [];
  for (const entry of value) {
    if (typeof entry !== 'number' || !Number.isInteger(entry) || entry < 0) {
      return { ok: false, error: 'allowed_kinds must contain non-negative integers only' };
    }
    kinds.push(entry);
  }
  return { ok: true, kinds };
}

// ---------------------------------------------------------------------------
// bot_bind
// ---------------------------------------------------------------------------

export interface BotBindInput {
  groupId: string;
  botPubkey: string;
  custodyMode: string;
  role: string;
  parentBindingId?: string;
  /**
   * The binding's death date (C-1). REQUIRED for `offspring` — a dependent
   * identity always dies — and optional (null/absent means permanent) for
   * `adult`. The server applies the same rule; the client mirrors it so the
   * composed payload cannot carry a shape the server would refuse.
   */
  expiresAt?: string;
  nprofile?: string;
  relayHints?: string[];
}

/**
 * The client-side mirror. Note deliberately absent: `birth_depth`. The server
 * computes it (offspring = parent + 1, adult = 0) and ignores any client value,
 * so the payload has no field for it.
 */
export function validateBotBind(input: BotBindInput): string[] {
  const errors: string[] = [];
  if (!isUuid(input.groupId)) errors.push('group_id must be a valid uuid');
  if (!isHex64(input.botPubkey)) errors.push('bot_pubkey must be 64 hex chars');
  if (!isCustodyMode(input.custodyMode)) {
    errors.push(`custody_mode must be one of ${CUSTODY_MODES.join('/')}`);
  }
  if (!isBotRole(input.role)) {
    errors.push('role must be adult or offspring');
  }
  if (input.role === 'offspring' && !isUuid(input.parentBindingId)) {
    errors.push('offspring requires a parent_binding_id uuid');
  }
  if (input.role === 'adult' && input.parentBindingId) {
    errors.push('an adult binding must not carry a parent_binding_id');
  }
  // ── C-1: an offspring carries a death date ────────────────────────────────
  // The PRESENCE check comes BEFORE `validateExpiry` on purpose: that function
  // returns `{ ok: true }` for `undefined`, `null` AND the empty string
  // (`:112`), so a naive `validateExpiry(input.expiresAt)` would pass `''`
  // straight through to the server and turn a 400 into a 500. Presence is
  // therefore decided here, and only a present value is validated.
  if (input.role === 'offspring') {
    if (
      input.expiresAt === undefined ||
      input.expiresAt === null ||
      input.expiresAt === ''
    ) {
      errors.push('expires_at is required for an offspring binding');
    } else {
      const expiry = validateExpiry(input.expiresAt);
      if (!expiry.ok && expiry.error) errors.push(expiry.error);
    }
  } else if (input.expiresAt !== undefined && input.expiresAt !== null && input.expiresAt !== '') {
    // An adult MAY carry an expiry (a planned retirement), and when it does the
    // same rules apply. Absent means permanent, which is the C-1 default for an
    // adult: no implicit death date is ever invented for one.
    const expiry = validateExpiry(input.expiresAt);
    if (!expiry.ok && expiry.error) errors.push(expiry.error);
  }
  if (input.nprofile && /nsec1/i.test(input.nprofile)) {
    errors.push('nprofile must not contain an nsec1 key');
  }
  for (const hint of input.relayHints ?? []) {
    if (!isWssRelay(hint)) errors.push('relay_hints must all be wss:// urls');
  }
  return errors;
}

/** Build the exact signed body. Returns null when validation fails. */
export function buildBotBindPayload(input: BotBindInput): Record<string, unknown> | null {
  if (validateBotBind(input).length > 0) return null;
  // The expiry actually sent, normalised exactly as the server normalises it, so
  // the previewed body and the posted body are the same bytes.
  const expiry = validateExpiry(input.expiresAt);
  return {
    action: 'bot_bind',
    group_id: input.groupId,
    bot_pubkey: input.botPubkey,
    custody_mode: input.custodyMode,
    role: input.role,
    ...(input.role === 'offspring' ? { parent_binding_id: input.parentBindingId } : {}),
    ...(expiry.iso ? { expires_at: expiry.iso } : {}),
    ...(input.nprofile ? { nprofile: input.nprofile } : {}),
    ...(input.relayHints && input.relayHints.length > 0 ? { relay_hints: input.relayHints } : {}),
  };
}

// ---------------------------------------------------------------------------
// bot_delegate
// ---------------------------------------------------------------------------

export interface BotDelegateInput {
  groupId: string;
  delegateePubkey: string;
  allowedKinds?: number[];
  expiresAt?: string;
  relayUrl?: string;
  /** Present only to be REFUSED. See Condition 2. */
  delegationToken?: string | null;
}

export function validateBotDelegate(input: BotDelegateInput): string[] {
  const errors: string[] = [];

  if (!isUuid(input.groupId)) errors.push('group_id must be a valid uuid');
  if (!isHex64(input.delegateePubkey)) errors.push('delegatee_pubkey must be 64 hex chars');

  const kinds = validateAllowedKinds(input.allowedKinds ?? [...DEFAULT_ALLOWED_KINDS]);
  if (!kinds.ok && kinds.error) errors.push(kinds.error);

  // Validate the expiry that will actually be sent, so the mirror cannot accept
  // a payload the server refuses.
  const expiry = validateExpiry(effectiveDelegationExpiry(input.expiresAt));
  if (!expiry.ok && expiry.error) errors.push(expiry.error);

  if (input.relayUrl && !isWssRelay(input.relayUrl)) {
    errors.push('relay_url must be a wss:// url');
  }

  // ── Condition 2: refuse a client-supplied delegation token outright. ──
  if (input.delegationToken !== undefined && input.delegationToken !== null && input.delegationToken !== '') {
    errors.push(DELEGATION_TOKEN_REFUSED);
  }

  return errors;
}

/**
 * Build the exact signed body. `delegation_token` is ALWAYS written as null:
 * the fail-closed default, never an unvalidated client string.
 */
export function buildBotDelegatePayload(input: BotDelegateInput): Record<string, unknown> | null {
  if (validateBotDelegate(input).length > 0) return null;
  const kinds = validateAllowedKinds(input.allowedKinds ?? [...DEFAULT_ALLOWED_KINDS]);
  const expiry = validateExpiry(effectiveDelegationExpiry(input.expiresAt));
  return {
    action: 'bot_delegate',
    group_id: input.groupId,
    delegatee_pubkey: input.delegateePubkey,
    allowed_kinds: kinds.kinds ?? [...DEFAULT_ALLOWED_KINDS],
    delegation_token: null,
    expires_at: expiry.iso ?? defaultDelegationExpiryIso(),
    ...(input.relayUrl ? { relay_url: input.relayUrl } : {}),
  };
}

// ---------------------------------------------------------------------------
// bot_approval_policy
// ---------------------------------------------------------------------------

export interface BotApprovalPolicyInput {
  groupId: string;
  actionKind: string;
  requiredRole: string;
  threshold: number;
  approverPubkeys?: string[];
}

export function validateBotApprovalPolicy(input: BotApprovalPolicyInput): string[] {
  const errors: string[] = [];
  if (!isUuid(input.groupId)) errors.push('group_id must be a valid uuid');
  if (!input.actionKind || input.actionKind.trim().length === 0) {
    errors.push('action_kind is required');
  }
  if (!isAnyRole(input.requiredRole)) {
    errors.push('required_role must be guardian/steward/adult/offspring');
  }
  if (!Number.isInteger(input.threshold) || input.threshold < 1) {
    errors.push('threshold must be an integer of at least 1');
  }
  const approvers = input.approverPubkeys ?? [];
  if (approvers.length > 0) {
    for (const pk of approvers) {
      if (!isHex64(pk)) errors.push('approver_pubkeys must all be 64 hex chars');
    }
    if (Number.isInteger(input.threshold) && input.threshold > approvers.length) {
      errors.push('threshold may not exceed the number of approvers');
    }
  }
  return errors;
}

export function buildBotApprovalPolicyPayload(input: BotApprovalPolicyInput): Record<string, unknown> | null {
  if (validateBotApprovalPolicy(input).length > 0) return null;
  return {
    action: 'bot_approval_policy',
    group_id: input.groupId,
    action_kind: input.actionKind.trim(),
    required_role: input.requiredRole,
    threshold: input.threshold,
    ...(input.approverPubkeys && input.approverPubkeys.length > 0
      ? { approver_pubkeys: input.approverPubkeys }
      : {}),
  };
}

// ---------------------------------------------------------------------------
// Role and lineage rule (restated in code per the founder clarifications)
// ---------------------------------------------------------------------------

/**
 * A birthed bot is an `adult` at `birth_depth` zero. An identity an adult
 * creates is an `offspring` at the parent's depth plus one. The human who
 * stewards the family holds `steward`. The roles mirror across human groups and
 * agent families, and a bound identity may be a person or a bot.
 *
 * `birth_depth` is SERVER-COMPUTED. The client's expectation is `0` for an
 * adult and `null` (unknown, do not compute) for an offspring.
 */
export function expectedClientBirthDepth(role: string): 0 | null {
  return role === 'adult' ? 0 : null;
}

/** The one writer route this module's payloads are posted to. */
export function bindActionUrl(origin: string): string {
  return `${origin}${REGISTER_IDENTITY_PATH}`;
}

/**
 * @file bot-binding-payload.test.ts
 * @description C11 — the client mirror of the bot rules, plus Condition 2 (plan
 * verdict): a client-supplied `delegation_token` is refused and the composed
 * payload always writes `delegation_token: null`.
 *
 * The mirror deliberately keeps the SAME message shapes the server emits
 * (netlify/functions/register-identity.ts, the three additive branches), so a
 * person never sees two vocabularies for one rule and a mismatch fails this test
 * rather than reaching a user.
 */

import { describe, it, expect } from 'vitest';
import {
  DELEGATION_TOKEN_REFUSED,
  DEFAULT_ALLOWED_KINDS,
  buildBotApprovalPolicyPayload,
  buildBotBindPayload,
  buildBotDelegatePayload,
  bindActionUrl,
  effectiveDelegationExpiry,
  expectedClientBirthDepth,
  validateBotApprovalPolicy,
  validateBotBind,
  validateBotDelegate,
} from '../../src/lib/bots/binding-payload';

const GROUP = '11111111-2222-3333-4444-555555555555';
const BOT = 'b'.repeat(64);
const OTHER = 'f'.repeat(64);
const inAYear = (): string => new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString();

describe('C11 — bot_bind mirror: role and lineage mapping', () => {
  it('a birthed bot is an adult with no parent, and the client expects depth 0', () => {
    const payload = buildBotBindPayload({
      groupId: GROUP,
      botPubkey: BOT,
      custodyMode: 'nip07',
      role: 'adult',
    });
    expect(payload).toMatchObject({ action: 'bot_bind', role: 'adult', group_id: GROUP });
    expect(payload).not.toHaveProperty('parent_binding_id');
    // The client does NOT send a depth at all — the server computes it.
    expect(payload).not.toHaveProperty('birth_depth');
    expect(expectedClientBirthDepth('adult')).toBe(0);
  });

  it('an offspring carries a parent binding and the client does NOT compute its depth', () => {
    const payload = buildBotBindPayload({
      groupId: GROUP,
      botPubkey: BOT,
      custodyMode: 'local_signer',
      role: 'offspring',
      parentBindingId: GROUP,
    });
    expect(payload).toMatchObject({ role: 'offspring', parent_binding_id: GROUP });
    expect(payload).not.toHaveProperty('birth_depth');
    // null == "unknown, do not compute" (NOT zero).
    expect(expectedClientBirthDepth('offspring')).toBeNull();
  });

  it('refuses guardian/steward as bot roles, with the server message', () => {
    for (const role of ['guardian', 'steward']) {
      const errors = validateBotBind({
        groupId: GROUP,
        botPubkey: BOT,
        custodyMode: 'nip07',
        role,
      });
      expect(errors).toContain('role must be adult or offspring');
    }
  });

  it('refuses an offspring without a parent uuid, an adult with one, and nsec paste', () => {
    expect(
      validateBotBind({ groupId: GROUP, botPubkey: BOT, custodyMode: 'nip07', role: 'offspring' }),
    ).toContain('offspring requires a parent_binding_id uuid');
    expect(
      validateBotBind({
        groupId: GROUP,
        botPubkey: BOT,
        custodyMode: 'nip07',
        role: 'adult',
        parentBindingId: GROUP,
      }),
    ).toContain('an adult binding must not carry a parent_binding_id');
    expect(
      validateBotBind({
        groupId: GROUP,
        botPubkey: BOT,
        custodyMode: 'nip07',
        role: 'adult',
        nprofile: 'nprofile1abc-nsec1leaked',
      }),
    ).toContain('nprofile must not contain an nsec1 key');
  });
});

describe('C11 — bot_delegate mirror: Condition 2 refusal and the one-year default', () => {
  it('a supplied delegation_token is refused with the exact refusal message', () => {
    const errors = validateBotDelegate({
      groupId: GROUP,
      delegateePubkey: OTHER,
      delegationToken: 'nip26-delegation-token',
    });
    expect(errors).toContain(DELEGATION_TOKEN_REFUSED);
    // Refusal means NO payload is composed at all.
    expect(
      buildBotDelegatePayload({
        groupId: GROUP,
        delegateePubkey: OTHER,
        delegationToken: 'nip26-delegation-token',
      }),
    ).toBeNull();
  });

  it('the composed payload ALWAYS writes delegation_token: null', () => {
    const payload = buildBotDelegatePayload({ groupId: GROUP, delegateePubkey: OTHER });
    expect(payload).toMatchObject({ action: 'bot_delegate', delegation_token: null });
    expect(payload?.delegation_token).toBeNull();
    // …and it carries an expiry, because the 010 column is NOT NULL.
    expect(typeof payload?.expires_at).toBe('string');
  });

  it('applies the documented one-year delegation default', () => {
    const iso = effectiveDelegationExpiry(undefined);
    const delta = Date.parse(iso) - Date.now();
    const oneYear = 365 * 24 * 60 * 60 * 1000;
    expect(delta).toBeGreaterThan(oneYear - 60_000);
    expect(delta).toBeLessThan(oneYear + 60_000);
  });

  it('refuses an empty allowed-kinds set, a past expiry, an over-ten-year expiry, and a non-wss relay', () => {
    expect(
      validateBotDelegate({ groupId: GROUP, delegateePubkey: OTHER, allowedKinds: [] }),
    ).toContain('allowed_kinds must be a non-empty array of event kinds');

    expect(
      validateBotDelegate({
        groupId: GROUP,
        delegateePubkey: OTHER,
        expiresAt: new Date(Date.now() - 60_000).toISOString(),
      }),
    ).toContain('expires_at must be in the future');

    expect(
      validateBotDelegate({
        groupId: GROUP,
        delegateePubkey: OTHER,
        expiresAt: new Date(Date.now() + 11 * 365 * 24 * 60 * 60 * 1000).toISOString(),
      }),
    ).toContain('expires_at may not exceed 10 years from now');

    expect(
      validateBotDelegate({ groupId: GROUP, delegateePubkey: OTHER, relayUrl: 'ws://relay.example' }),
    ).toContain('relay_url must be a wss:// url');

    // A valid relay is accepted.
    expect(
      validateBotDelegate({ groupId: GROUP, delegateePubkey: OTHER, relayUrl: 'wss://relay.example' }),
    ).toEqual([]);
    expect(DEFAULT_ALLOWED_KINDS).toEqual([1, 4, 42]);
  });
});

describe('C11 — bot_approval_policy mirror', () => {
  it('refuses a blank action kind and a threshold above a non-empty approver list', () => {
    expect(
      validateBotApprovalPolicy({
        groupId: GROUP,
        actionKind: '   ',
        requiredRole: 'guardian',
        threshold: 1,
      }),
    ).toContain('action_kind is required');

    expect(
      validateBotApprovalPolicy({
        groupId: GROUP,
        actionKind: 'release_funds',
        requiredRole: 'guardian',
        threshold: 3,
        approverPubkeys: [BOT, OTHER],
      }),
    ).toContain('threshold may not exceed the number of approvers');

    expect(
      validateBotApprovalPolicy({
        groupId: GROUP,
        actionKind: 'release_funds',
        requiredRole: 'guardian',
        threshold: 2,
        approverPubkeys: [BOT, OTHER],
      }),
    ).toEqual([]);
  });

  it('trims the action kind and omits an empty approver list', () => {
    const payload = buildBotApprovalPolicyPayload({
      groupId: GROUP,
      actionKind: '  release_funds  ',
      requiredRole: 'steward',
      threshold: 1,
    });
    expect(payload).toMatchObject({ action_kind: 'release_funds', threshold: 1 });
    expect(payload).not.toHaveProperty('approver_pubkeys');
  });

  it('refuses a non-integer or sub-one threshold and a malformed approver pubkey', () => {
    expect(
      validateBotApprovalPolicy({
        groupId: GROUP,
        actionKind: 'x',
        requiredRole: 'adult',
        threshold: 0,
      }),
    ).toContain('threshold must be an integer of at least 1');
    expect(
      validateBotApprovalPolicy({
        groupId: GROUP,
        actionKind: 'x',
        requiredRole: 'adult',
        threshold: 1,
        approverPubkeys: ['not-hex'],
      }),
    ).toContain('approver_pubkeys must all be 64 hex chars');
  });
});

describe('C11 — the one writer route', () => {
  it('every payload is posted to the preserved register-identity route', () => {
    expect(bindActionUrl('https://satnam.pub')).toBe(
      'https://satnam.pub/.netlify/functions/register-identity',
    );
  });

  it('the three action names are fixed', () => {
    expect(buildBotBindPayload({ groupId: GROUP, botPubkey: BOT, custodyMode: 'nip07', role: 'adult' })?.action).toBe('bot_bind');
    expect(buildBotDelegatePayload({ groupId: GROUP, delegateePubkey: OTHER })?.action).toBe('bot_delegate');
    expect(
      buildBotApprovalPolicyPayload({
        groupId: GROUP,
        actionKind: 'x',
        requiredRole: 'guardian',
        threshold: 1,
      })?.action,
    ).toBe('bot_approval_policy');
  });
});

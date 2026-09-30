/**
 * @file foundry-flow.test.tsx
 * @description C10 / plan §11 step C2 — the Family Foundry behaviour.
 *
 * Proves, over the PRESERVED onboarding machine with its two posters injected:
 *
 *  - family and business both complete through `submitGroupCreate` once and
 *    `submitAgentDeploy` once per helper, in that order, with no other writer;
 *  - the creator's chosen guardian-or-steward role and the typed member rows are
 *    handed to the group call, and the created group id is handed to every
 *    helper call (the server-side active/invited split is proven by the existing
 *    `group_create` test in tests/functions/netlify-functions.test.ts);
 *  - helper deployment is blocked in the UI when the caller's own membership is
 *    still `invited`, with the refusal surfaced rather than swallowed;
 *  - the charter gate refuses under 3 and over 2000 characters;
 *  - helper guardrails refuse a zero single-spend, a daily limit below the
 *    single limit, and a malformed pubkey;
 *  - a mid-sequence failure preserves the successful prefix and `Resume`
 *    re-issues only the failed call;
 *  - the invited-until-consent, cap, least-privilege and role-mapping copy is
 *    present, and the flow reaches no network and no table of its own.
 *
 * SCOPE NOTE (recorded honestly, see the implementation report): the helper
 * EXPIRY refusal is NOT a client-side guardrail — the preserved
 * `validateAgentGuardrails` does not inspect an expiry, and the adapter
 * deliberately re-exports it unchanged so `src/lib/groups/onboarding.ts` stays
 * byte-identical. The expiry rule is enforced server-side before any write by
 * `agent_deploy` (proven by the existing suite test 'Wave 2 — M-3/W2-4:
 * delegation_expires_at validation'), and this flow surfaces that refusal as the
 * persistent failure banner asserted here.
 */

import { describe, it, expect, vi, afterEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import React from 'react';

import { FoundryFlow, type FoundryDeps } from '../../src/components/foundry/FoundryFlow';
import {
  HELPERS_COPY,
  MEMBERS_COPY,
  ROLE_ASSIGNMENT_MAPPING_TEXT,
} from '../../src/content/foundry-screens';
import {
  canAdvanceFromCharter,
  initialOnboardingState,
  validateAgentGuardrails,
} from '../../src/lib/groups/onboarding';
import { MEMBER_ROW_CAP, validateMemberRows, roleLabelsFor } from '../../src/lib/foundry/foundry-flow';

const ROOT = process.cwd();

const PK_1 = '1'.repeat(64);
const PK_2 = '2'.repeat(64);
const GROUP_ID = 'g-22222222-2222-3333-4444-555555555555';

afterEach(() => cleanup());

/** The two preserved posters, recorded. Nothing else may write. */
function makeDeps(overrides?: Partial<FoundryDeps>): FoundryDeps & {
  groupCalls: Array<{ secretHex: string; state: unknown }>;
  deployCalls: Array<{ secretHex: string; groupId: string; agent: { pubkey: string } }>;
} {
  const groupCalls: Array<{ secretHex: string; state: unknown }> = [];
  const deployCalls: Array<{ secretHex: string; groupId: string; agent: { pubkey: string } }> = [];
  return {
    groupCalls,
    deployCalls,
    submitGroupCreate: vi.fn(async (params: { secretHex: string; state: unknown }) => {
      groupCalls.push(params);
      return { groupId: GROUP_ID };
    }),
    submitAgentDeploy: vi.fn(
      async (params: { secretHex: string; groupId: string; agent: { pubkey: string } }) => {
        deployCalls.push(params);
        return { profileId: 'p-33333333-2222-3333-4444-555555555555' };
      },
    ),
    ...overrides,
  } as FoundryDeps & {
    groupCalls: Array<{ secretHex: string; state: unknown }>;
    deployCalls: Array<{ secretHex: string; groupId: string; agent: { pubkey: string } }>;
  };
}

/** Walk the six screens to Review. Live mode, so the confirm checkbox is required. */
function driveToReview(opts: {
  groupType?: 'family' | 'business';
  charter?: string;
  helperPubkeys?: string[];
  memberPubkeys?: string[];
} = {}): void {
  const { groupType = 'family', charter = 'A home for the Lovelace family', helperPubkeys = [], memberPubkeys = [] } = opts;

  fireEvent.click(screen.getByTestId(`start-type-${groupType}`));
  fireEvent.change(screen.getByTestId('charter-input'), { target: { value: charter } });
  fireEvent.click(screen.getByTestId('charter-continue'));
  fireEvent.click(screen.getByTestId('role-continue'));

  memberPubkeys.forEach((pk, i) => {
    fireEvent.click(screen.getByTestId('add-another-member'));
    fireEvent.change(screen.getByLabelText(`Member ${i + 1} pubkey`), { target: { value: pk } });
  });
  fireEvent.click(screen.getByTestId('members-continue'));

  if (helperPubkeys.length === 0) {
    fireEvent.click(screen.getByTestId('helpers-skip'));
  } else {
    helperPubkeys.forEach((pk, i) => {
      fireEvent.change(screen.getByTestId(`helper-pubkey-${i}`), { target: { value: pk } });
    });
    fireEvent.click(screen.getByTestId('helpers-continue'));
  }
}

/** Click the live confirm checkbox and submit. */
function confirmAndSubmit(): void {
  fireEvent.click(screen.getByTestId('confirm-checkbox'));
  fireEvent.click(screen.getByTestId('mode-submit'));
}

describe('C10 — family and business complete through the preserved posters only', () => {
  it('family: one group_create, then one agent_deploy per helper, in that order', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const deps = makeDeps();
    render(
      <FoundryFlow mode="live" onModeChange={() => {}} secretHex={'ab'.repeat(32)} deps={deps} />,
    );

    driveToReview({ groupType: 'family', helperPubkeys: [PK_1, PK_2] });
    confirmAndSubmit();

    // The sequence is async: await the completed run before counting calls.
    const banner = await screen.findByTestId('foundry-result-text');
    expect(banner.textContent).toContain('Created group');

    expect(deps.submitGroupCreate).toHaveBeenCalledTimes(1);
    expect(deps.submitAgentDeploy).toHaveBeenCalledTimes(2);

    const state = deps.groupCalls[0]?.state as {
      groupType: string;
      charter: string;
      creatorRole: string;
      members: unknown[];
    };
    expect(state.groupType).toBe('family');
    expect(state.charter).toBe('A home for the Lovelace family');
    expect(state.creatorRole).toBe('guardian');
    expect(state.members).toEqual([]);

    // Every deploy carries the id returned by the group call.
    for (const call of deps.deployCalls) {
      expect(call.groupId).toBe(GROUP_ID);
    }
    expect(deps.deployCalls.map((c) => c.agent.pubkey)).toEqual([PK_1, PK_2]);

    // Ordering: the group call is invoked before every deploy.
    const order = [
      vi.mocked(deps.submitGroupCreate).mock.invocationCallOrder[0] ?? 0,
      ...vi.mocked(deps.submitAgentDeploy).mock.invocationCallOrder,
    ];
    expect(order[0]).toBeLessThan(order[1] ?? 0);
    expect(order[1]).toBeLessThan(order[2] ?? 0);

    // No other writer and no network: the injected posters are the only route.
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });

  it('business: same flow, and the role labels come from the machine (Director / Operations Lead)', () => {
    const deps = makeDeps();
    render(
      <FoundryFlow mode="live" onModeChange={() => {}} secretHex={'ab'.repeat(32)} deps={deps} />,
    );

    fireEvent.click(screen.getByTestId('start-type-business'));
    fireEvent.change(screen.getByTestId('charter-input'), { target: { value: 'A crew for the workshop' } });
    fireEvent.click(screen.getByTestId('charter-continue'));

    expect(screen.getByTestId('role-card-guardian').textContent).toContain('Director');
    expect(screen.getByTestId('role-card-steward').textContent).toContain('Operations Lead');

    fireEvent.click(screen.getByTestId('role-continue'));
    fireEvent.click(screen.getByTestId('members-continue'));
    fireEvent.click(screen.getByTestId('helpers-skip'));
    confirmAndSubmit();

    expect(deps.submitGroupCreate).toHaveBeenCalledTimes(1);
    expect(deps.submitAgentDeploy).not.toHaveBeenCalled();
    const state = deps.groupCalls[0]?.state as { groupType: string };
    expect(state.groupType).toBe('business');
  });

  it('carries the typed member rows and the chosen steward role to the group call', () => {
    const deps = makeDeps();
    render(
      <FoundryFlow mode="live" onModeChange={() => {}} secretHex={'ab'.repeat(32)} deps={deps} />,
    );

    fireEvent.click(screen.getByTestId('start-type-family'));
    fireEvent.change(screen.getByTestId('charter-input'), { target: { value: 'A home for four' } });
    fireEvent.click(screen.getByTestId('charter-continue'));
    fireEvent.click(screen.getByTestId('role-radio-steward'));
    fireEvent.click(screen.getByTestId('role-continue'));
    fireEvent.click(screen.getByTestId('add-another-member'));
    fireEvent.change(screen.getByLabelText('Member 1 pubkey'), { target: { value: PK_1 } });
    fireEvent.click(screen.getByTestId('members-continue'));
    fireEvent.click(screen.getByTestId('helpers-skip'));
    confirmAndSubmit();

    const state = deps.groupCalls[0]?.state as {
      creatorRole: string;
      members: Array<{ pubkey: string; role: string }>;
    };
    expect(state.creatorRole).toBe('steward');
    expect(state.members).toEqual([{ pubkey: PK_1, role: 'adult' }]);
  });
});

describe('C10 — invited caller cannot deploy helpers, and the refusal is surfaced', () => {
  it('blocks the helper step and states the invited-until-consent rule', () => {
    const deps = makeDeps();
    render(
      <FoundryFlow
        mode="live"
        onModeChange={() => {}}
        secretHex={'ab'.repeat(32)}
        callerRoleStatus="invited"
        deps={deps}
      />,
    );

    fireEvent.click(screen.getByTestId('start-type-family'));
    fireEvent.change(screen.getByTestId('charter-input'), { target: { value: 'A home for four' } });
    fireEvent.click(screen.getByTestId('charter-continue'));
    fireEvent.click(screen.getByTestId('role-continue'));
    fireEvent.click(screen.getByTestId('members-continue'));

    expect(screen.getByTestId('helpers-blocked').textContent).toBe(MEMBERS_COPY.invitedUntilConsent);
    expect(screen.getByTestId('helpers-continue')).toBeDisabled();
    // The refusal is stated, not silently swallowed.
    expect(MEMBERS_COPY.invitedUntilConsent).toContain('cannot deploy helpers until they have approved');
  });
});

describe('C10 — the charter gate (3 to 2000 characters)', () => {
  it('canAdvanceFromCharter refuses under 3 and over 2000, and accepts the boundary', () => {
    const type = 'family' as const;
    const withCharter = (charter: string) => ({ ...initialOnboardingState(type), charter });

    expect(canAdvanceFromCharter(withCharter('ab'))).toBe(false);
    expect(canAdvanceFromCharter(withCharter('abc'))).toBe(true);
    expect(canAdvanceFromCharter(withCharter('x'.repeat(2000)))).toBe(true);
    expect(canAdvanceFromCharter(withCharter('x'.repeat(2001)))).toBe(false);
    // Whitespace is trimmed before the lower bound.
    expect(canAdvanceFromCharter(withCharter('   '))).toBe(false);
  });

  it('the Continue control follows the gate in the DOM', () => {
    render(<FoundryFlow mode="live" onModeChange={() => {}} secretHex={'ab'.repeat(32)} deps={makeDeps()} />);
    fireEvent.click(screen.getByTestId('start-type-family'));

    fireEvent.change(screen.getByTestId('charter-input'), { target: { value: 'ab' } });
    expect(screen.getByTestId('charter-continue')).toBeDisabled();

    fireEvent.change(screen.getByTestId('charter-input'), { target: { value: 'x'.repeat(2001) } });
    expect(screen.getByTestId('charter-continue')).toBeDisabled();

    fireEvent.change(screen.getByTestId('charter-input'), { target: { value: 'abc' } });
    expect(screen.getByTestId('charter-continue')).not.toBeDisabled();
  });
});

describe('C10 — helper guardrails (preserved machine) and the member cap (adapter)', () => {
  const base = {
    pubkey: PK_1,
    name: 'helper-1',
    max_single_spend_msats: 100_000,
    daily_limit_msats: 500_000,
    allowed_kinds: ['1'],
  };

  it('refuses a zero single-spend limit', () => {
    const result = validateAgentGuardrails({ ...base, max_single_spend_msats: 0 });
    expect(result.ok).toBe(false);
    expect(result.errors).toContain('single-spend limit must be positive');
  });

  it('refuses a daily limit below the single-spend limit', () => {
    const result = validateAgentGuardrails({ ...base, max_single_spend_msats: 500_000, daily_limit_msats: 100_000 });
    expect(result.ok).toBe(false);
    expect(result.errors).toContain('daily limit must be ≥ single-spend limit');
  });

  it('refuses a malformed pubkey', () => {
    const result = validateAgentGuardrails({ ...base, pubkey: 'not-hex' });
    expect(result.ok).toBe(false);
    expect(result.errors).toContain('agent pubkey must be 64 hex');
  });

  it('accepts a well-formed helper', () => {
    expect(validateAgentGuardrails(base)).toEqual({ ok: true, errors: [] });
  });

  it('the helpers step surfaces a malformed pubkey and blocks Continue', () => {
    render(<FoundryFlow mode="live" onModeChange={() => {}} secretHex={'ab'.repeat(32)} deps={makeDeps()} />);
    driveToReviewCharterAndMembers();

    fireEvent.change(screen.getByTestId('helper-pubkey-0'), { target: { value: 'not-hex' } });
    expect(screen.getByTestId('helpers-errors').textContent).toContain('agent pubkey must be 64 hex');
    expect(screen.getByTestId('helpers-continue')).toBeDisabled();

    fireEvent.change(screen.getByTestId('helper-pubkey-0'), { target: { value: PK_1 } });
    expect(screen.queryByTestId('helpers-errors')).toBeNull();
    expect(screen.getByTestId('helpers-continue')).not.toBeDisabled();
  });

  it('enforces the fifty-per-call member cap', () => {
    expect(MEMBER_ROW_CAP).toBe(50);
    const atCap = Array.from({ length: MEMBER_ROW_CAP }, () => ({ pubkey: PK_1, role: 'adult' as const }));
    expect(validateMemberRows(atCap)).toEqual([]);

    const overCap = [...atCap, { pubkey: PK_2, role: 'adult' as const }];
    const errors = validateMemberRows(overCap);
    expect(errors).toContain('no more than 50 members may be added in one call');
  });

  it('refuses a member row that is not 64-hex', () => {
    expect(validateMemberRows([{ pubkey: 'nope', role: 'adult' }])).toContain(
      'each member needs a valid 64-hex pubkey',
    );
  });
});

/** Walk only to the Helpers screen (charter + role + members, no members typed). */
function driveToReviewCharterAndMembers(): void {
  fireEvent.click(screen.getByTestId('start-type-family'));
  fireEvent.change(screen.getByTestId('charter-input'), { target: { value: 'A home for four' } });
  fireEvent.click(screen.getByTestId('charter-continue'));
  fireEvent.click(screen.getByTestId('role-continue'));
  fireEvent.click(screen.getByTestId('members-continue'));
}

describe('C10 — a mid-sequence failure preserves the prefix and Resume is scoped', () => {
  it('second helper failure: group + first helper kept, register-side untouched, Resume re-issues only the failed call', async () => {
    let deployAttempts = 0;
    const deps = makeDeps({
      submitAgentDeploy: vi.fn(async (params: { secretHex: string; groupId: string; agent: { pubkey: string } }) => {
        deployAttempts += 1;
        if (deployAttempts === 2) throw new Error('delegation_expires_at must be in the future');
        return { profileId: 'p-1' };
      }),
    }) as FoundryDeps;

    const groupSpy = vi.fn(async () => ({ groupId: GROUP_ID }));
    const combined = { ...deps, submitGroupCreate: groupSpy } as FoundryDeps;

    render(<FoundryFlow mode="live" onModeChange={() => {}} secretHex={'ab'.repeat(32)} deps={combined} />);
    driveToReview({ groupType: 'family', helperPubkeys: [PK_1, PK_2] });
    confirmAndSubmit();

    // The failure is surfaced with the server's message, not swallowed.
    const failedBanner = await screen.findByTestId('foundry-result-text');
    expect(failedBanner.textContent).toContain('Stopped at agent');
    expect(failedBanner.textContent).toContain('future');
    expect(groupSpy).toHaveBeenCalledTimes(1);

    // Resume is offered and re-issues ONLY the failed helper.
    expect(screen.getByTestId('foundry-resume')).toBeDefined();
    fireEvent.click(screen.getByTestId('foundry-resume'));

    // No second group was created; the failed helper was retried once.
    await waitFor(() =>
      expect(screen.getByTestId('foundry-result-text').textContent).toContain('Created group'),
    );
    expect(groupSpy).toHaveBeenCalledTimes(1);
    expect(deployAttempts).toBe(3);
  });

  it('group failure reports failedAt group and offers Resume with no helper deployed', async () => {
    const groupSpy = vi.fn(async () => {
      throw new Error('charter must be 3–2000 characters');
    });
    const deps = { ...makeDeps(), submitGroupCreate: groupSpy } as FoundryDeps;

    render(<FoundryFlow mode="live" onModeChange={() => {}} secretHex={'ab'.repeat(32)} deps={deps} />);
    driveToReview({ groupType: 'family', helperPubkeys: [PK_1] });
    confirmAndSubmit();

    const banner = await screen.findByTestId('foundry-result-text');
    expect(banner.textContent).toContain('Stopped at group');
    expect(deps.submitAgentDeploy).not.toHaveBeenCalled();
    expect(screen.getByTestId('foundry-resume')).toBeDefined();
  });
});

describe('C10 — copy and convergence', () => {
  it('renders the invited-until-consent, cap, least-privilege and role-mapping text', () => {
    render(<FoundryFlow mode="live" onModeChange={() => {}} secretHex={'ab'.repeat(32)} deps={makeDeps()} />);
    fireEvent.click(screen.getByTestId('start-type-family'));
    fireEvent.change(screen.getByTestId('charter-input'), { target: { value: 'A home for four' } });
    fireEvent.click(screen.getByTestId('charter-continue'));
    fireEvent.click(screen.getByTestId('role-continue'));

    expect(screen.getByTestId('invited-until-consent').textContent).toBe(MEMBERS_COPY.invitedUntilConsent);
    expect(screen.getByTestId('member-cap-line').textContent).toBe(MEMBERS_COPY.capLine);

    fireEvent.click(screen.getByTestId('members-continue'));
    expect(screen.getByTestId('helpers-least-privilege').textContent).toBe(HELPERS_COPY.leastPrivilege);

    fireEvent.click(screen.getByTestId('helpers-skip'));
    expect(screen.getByTestId('role-assignment-mapping').textContent).toBe(ROLE_ASSIGNMENT_MAPPING_TEXT);
  });

  it('the flow holds no database client and no direct table write (convergence rule)', () => {
    const source = fs
      .readFileSync(path.join(ROOT, 'src/components/foundry/FoundryFlow.tsx'), 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, ' ')
      .replace(/(^|[^:])\/\/.*$/gm, '$1 ');

    expect(source).not.toMatch(/createClient|@supabase|\.from\(\s*['"`]/);
    expect(source).not.toMatch(/\.insert\(\s*['"`]|\.upsert\(\s*['"`]|\.delete\(\s*['"`]/);
    expect(source).not.toMatch(/sign_event_audit/);
    // The only writers are the preserved machine's two signed posters.
    expect(source).toMatch(/from '\.\.\/\.\.\/lib\/groups\/onboarding'/);
    expect(source).toMatch(/submitGroupCreate/);
    expect(source).toMatch(/submitAgentDeploy/);
  });

  it('role labels come from the machine for every type (no local vocabulary)', () => {
    expect(roleLabelsFor('business')).toEqual({
      guardian: 'Director',
      steward: 'Operations Lead',
      adult: 'Member',
      offspring: 'Trainee',
    });
    expect(roleLabelsFor('family').guardian).toBe('Guardian');
  });
});

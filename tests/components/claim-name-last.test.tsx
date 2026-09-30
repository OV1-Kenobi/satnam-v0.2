/**
 * @file claim-name-last.test.tsx
 * @description C6 / founder decision 3 — name-claim stays LAST.
 *
 * Ordering is proven at unit level by driving the pure orchestrator with a
 * recorder transport. That seam is deliberate (plan verdict Condition 5): the
 * component reads its enrollment gate from a fail-closed module constant with no
 * prop, so a live run is not reachable from shipped UI — the ordering proof must
 * therefore exercise `buildBirthCalls` + `runBirthSequence` directly rather than
 * flipping an authorization gate.
 */

import { describe, it, expect, vi } from 'vitest';
import {
  birthStepOrder,
  buildBirthCalls,
  runBirthSequence,
  type BirthCall,
} from '../../src/lib/claim/claim-path';

const NAME = { username: 'ada', domain: 'my.satnam.pub' };
const GROUP = {
  charter: 'A home for the Lovelace family',
  role: 'guardian',
  members: [{ pubkey: 'c'.repeat(64), role: 'adult' }],
};
const HELPERS = [
  { agent_pubkey: 'd'.repeat(64), name: 'helper-1', spend_policy: { max_single_spend_msats: 1 } },
  { agent_pubkey: 'e'.repeat(64), name: 'helper-2', spend_policy: { max_single_spend_msats: 1 } },
];

describe('C6 — decision 3: claim is last', () => {
  it('birthStepOrder appends claim after group and agents', () => {
    expect(birthStepOrder({ group: false, agents: false })).toEqual(['name', 'claim']);
    expect(birthStepOrder({ group: true, agents: false })).toEqual(['name', 'group', 'claim']);
    expect(birthStepOrder({ group: true, agents: true })).toEqual([
      'name',
      'group',
      'agents',
      'claim',
    ]);
  });

  it('buildBirthCalls orders group_create, then each agent_deploy, then register', () => {
    const plan = buildBirthCalls({
      intent: { group: true, agents: true },
      name: NAME,
      group: GROUP,
      helpers: HELPERS,
    });
    expect(plan.map((c) => c.action)).toEqual([
      'group_create',
      'agent_deploy',
      'agent_deploy',
      'register',
    ]);
    // claim is last in the plan, and its body carries the resolved category.
    const last = plan[plan.length - 1] as BirthCall;
    expect(last.step).toBe('claim');
    expect(last.body).toMatchObject({
      action: 'register',
      username: 'ada',
      domain: 'my.satnam.pub',
    });
  });

  it('a group-and-two-helper run records group_create, both deploys, then register', async () => {
    const plan = buildBirthCalls({
      intent: { group: true, agents: true },
      name: NAME,
      group: GROUP,
      helpers: HELPERS,
    });
    const recorded: string[] = [];
    const result = await runBirthSequence({
      plan,
      send: async (call) => {
        recorded.push(call.action);
      },
    });

    expect(recorded).toEqual(['group_create', 'agent_deploy', 'agent_deploy', 'register']);
    expect(result.ok).toBe(true);
    expect(result.resume).toBeNull();
    // register is the LAST thing that happened.
    expect(recorded[recorded.length - 1]).toBe('register');
  });

  it('a failure on the second agent_deploy leaves register uncalled and preserves the prefix', async () => {
    const plan = buildBirthCalls({
      intent: { group: true, agents: true },
      name: NAME,
      group: GROUP,
      helpers: HELPERS,
    });
    const recorded: string[] = [];
    const send = vi.fn(async (call: BirthCall) => {
      if (call.action === 'agent_deploy' && recorded.filter((a) => a === 'agent_deploy').length === 1) {
        throw new Error('helper deployment refused');
      }
      recorded.push(call.action);
    });

    const result = await runBirthSequence({ plan, send });

    // Exactly one deploy succeeded, register never ran.
    expect(recorded).toEqual(['group_create', 'agent_deploy']);
    expect(recorded).not.toContain('register');
    expect(result.ok).toBe(false);
    expect(result.failedIndex).toBe(2);
    // The completed prefix is preserved and visible.
    expect(result.completed.map((c) => c.action)).toEqual(['group_create', 'agent_deploy']);
    // Resume is scoped to the failed call ONLY.
    expect(result.resume?.action).toBe('agent_deploy');
    expect(result.resume?.body).toEqual(plan[2]?.body);
  });

  it('Resume re-issues only the failed call, never an earlier one', async () => {
    const plan = buildBirthCalls({
      intent: { group: true, agents: true },
      name: NAME,
      group: GROUP,
      helpers: HELPERS,
    });
    let deploys = 0;
    const firstRun = await runBirthSequence({
      plan,
      send: async (call) => {
        if (call.action === 'agent_deploy') {
          deploys += 1;
          if (deploys === 2) throw new Error('refused');
        }
      },
    });
    expect(firstRun.resume?.action).toBe('agent_deploy');

    const resumed: string[] = [];
    const resumedRun = await runBirthSequence({
      plan: [firstRun.resume as BirthCall],
      send: async (call) => {
        resumed.push(call.action);
      },
    });

    expect(resumed).toEqual(['agent_deploy']);
    expect(resumedRun.ok).toBe(true);
    // register still has not run — Resume did not skip ahead.
    expect(resumed).not.toContain('register');
  });
});

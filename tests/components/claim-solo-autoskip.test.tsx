/**
 * @file claim-solo-autoskip.test.tsx
 * @description C4 / founder decision 2 — a solo personal name skips the group and
 * helper steps automatically.
 *
 * Proves the pure step model, that the solo render exposes no group/agents step,
 * and that a full solo run issues exactly ONE POST — the `register` action — and
 * never `group_create` or `agent_deploy` (driven through the pure orchestrator,
 * because the shipped enrollment gate is fail-closed by design).
 */

import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import React from 'react';

import { BotMotherBirthSequence } from '../../src/components/claim/BotMotherBirthSequence';
import {
  birthStepOrder,
  buildBirthCalls,
  isSoloAutoSkip,
  runBirthSequence,
  type BirthCall,
} from '../../src/lib/claim/claim-path';

afterEach(() => cleanup());

describe('C4 — decision 2: solo auto-skip', () => {
  it('birthStepOrder({group:false,agents:false}) is exactly [name, claim]', () => {
    expect(birthStepOrder({ group: false, agents: false })).toEqual(['name', 'claim']);
    expect(isSoloAutoSkip({ group: false, agents: false })).toBe(true);
    expect(isSoloAutoSkip({ group: true, agents: false })).toBe(false);
    expect(isSoloAutoSkip({ group: false, agents: true })).toBe(false);
  });

  it('a solo plan contains exactly one call, the register action', () => {
    const plan = buildBirthCalls({
      intent: { group: false, agents: false },
      name: { username: 'solo', domain: 'my.satnam.pub' },
    });
    expect(plan).toHaveLength(1);
    expect(plan[0]?.action).toBe('register');
    expect(plan[0]?.step).toBe('claim');
  });

  it('the solo render exposes no group step and no agents step', () => {
    render(
      <BotMotherBirthSequence
        intent={{ group: false, agents: false }}
        mode="dry"
        onModeChange={() => {}}
        planInput={{
          intent: { group: false, agents: false },
          name: { username: 'solo', domain: 'my.satnam.pub' },
        }}
        send={async () => {}}
      />,
    );
    // Only name + claim are listed.
    expect(screen.getByTestId('birth-step-name')).toBeDefined();
    expect(screen.getByTestId('birth-step-claim')).toBeDefined();
    expect(screen.queryByTestId('birth-step-group')).toBeNull();
    expect(screen.queryByTestId('birth-step-agents')).toBeNull();
    expect(screen.queryByTestId('birth-group-section')).toBeNull();
    expect(screen.queryByTestId('birth-agents-section')).toBeNull();
    // The auto-skip is stated to the person, not silent.
    expect(screen.getByTestId('solo-autoskip-note')).toBeDefined();
    // The dry preview shows exactly one planned call.
    expect(screen.getByTestId('dry-call-0').textContent).toContain('register');
    expect(screen.queryByTestId('dry-call-1')).toBeNull();
  });

  it('a full solo run issues exactly one POST, being register, and never group_create/agent_deploy', async () => {
    const plan = buildBirthCalls({
      intent: { group: false, agents: false },
      name: { username: 'solo', domain: 'my.satnam.pub' },
    });
    const posted: Array<Record<string, unknown>> = [];
    const result = await runBirthSequence({
      plan,
      send: async (call: BirthCall) => {
        // This recorder stands in for the one NIP-98 signed POST.
        posted.push(call.body);
      },
    });

    expect(posted).toHaveLength(1);
    expect(posted[0]?.['action']).toBe('register');
    const actions = posted.map((b) => b['action']);
    expect(actions).not.toContain('group_create');
    expect(actions).not.toContain('agent_deploy');
    expect(result.ok).toBe(true);
  });

  it('asking for a group and helpers does add those steps (the skip is conditional)', () => {
    expect(birthStepOrder({ group: true, agents: true })).toEqual([
      'name',
      'group',
      'agents',
      'claim',
    ]);
    const plan = buildBirthCalls({
      intent: { group: true, agents: true },
      name: { username: 'fam', domain: 'our.satnam.pub' },
      group: { charter: 'A home', role: 'guardian', members: [] },
      helpers: [{ agent_pubkey: 'a'.repeat(64), name: 'h1', spend_policy: {} }],
    });
    expect(plan.map((c) => c.action)).toEqual(['group_create', 'agent_deploy', 'register']);
  });
});

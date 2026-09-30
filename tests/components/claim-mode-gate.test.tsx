/**
 * @file claim-mode-gate.test.tsx
 * @description C7 / founder decision 7 — the per-step confirm agreement, plus
 * Security Conditions 3 (the live verb is structural, not caller-supplied),
 * 4 (every live write call site is ModeGate-wrapped, enumerated), and 5 (the
 * shipped enrollment gate is closed by construction and cannot be set from a
 * call site, an environment flag, or an exported setter).
 */

import { describe, it, expect, vi, afterEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import React, { useState } from 'react';

import { ModeGate } from '../../src/components/claim/ModeGate';
import { BotMotherBirthSequence } from '../../src/components/claim/BotMotherBirthSequence';
import {
  CONFIRM_CHECKBOX_LABEL,
  DRY_BANNER,
  DRY_BUTTON_LABEL,
  LIVE_ENROLLMENT_AUTHORIZED,
  PILL_LIVE_LOCKED,
  gateAgreement,
  pillLabelFor,
  type WriteMode,
} from '../../src/lib/claim/claim-path';

const ROOT = process.cwd();
afterEach(() => cleanup());

describe('C7 — gateAgreement is a falsifiable predicate', () => {
  it('disables submit when the pill label disagrees with the mode, even when confirmed', () => {
    const result = gateAgreement({
      mode: 'live',
      pillLabel: 'Dry run',
      writingVerb: 'Register name',
      confirmed: true,
      liveAuthorized: true,
    });
    expect(result.pillAgrees).toBe(false);
    expect(result.canSubmit).toBe(false);
  });

  it('disables submit in live mode without the checkbox, and without authorization', () => {
    expect(
      gateAgreement({
        mode: 'live',
        pillLabel: 'Live',
        writingVerb: 'Register name',
        confirmed: false,
        liveAuthorized: true,
      }).canSubmit,
    ).toBe(false);
    expect(
      gateAgreement({
        mode: 'live',
        pillLabel: 'Live',
        writingVerb: 'Register name',
        confirmed: true,
        liveAuthorized: false,
      }).canSubmit,
    ).toBe(false);
  });

  it('disables submit in live mode when the writing verb is empty (no verb, no write)', () => {
    expect(
      gateAgreement({
        mode: 'live',
        pillLabel: 'Live',
        writingVerb: '   ',
        confirmed: true,
        liveAuthorized: true,
      }).canSubmit,
    ).toBe(false);
  });

  it('enables submit only when all three agree', () => {
    expect(
      gateAgreement({
        mode: 'live',
        pillLabel: 'Live',
        writingVerb: 'Bind bot',
        confirmed: true,
        liveAuthorized: true,
      }).canSubmit,
    ).toBe(true);
  });

  it('dry mode needs no checkbox and never claims a live verb', () => {
    const dry = gateAgreement({
      mode: 'dry',
      pillLabel: 'Dry run',
      writingVerb: 'anything',
      confirmed: false,
      liveAuthorized: false,
    });
    expect(dry.canSubmit).toBe(true);
    expect(pillLabelFor('dry', false)).toBe('Dry run');
  });
});

describe('C7 — ModeGate rendering and the dry-mode no-write rule', () => {
  it('dry mode renders the Nothing was written banner and the rehearsal button', () => {
    render(
      <ModeGate
        mode="dry"
        pillLabel="Dry run"
        writingVerb="Register name"
        confirmed={false}
        onConfirmedChange={() => {}}
        liveAuthorized={false}
        onSubmit={() => {}}
      />,
    );
    expect(screen.getByTestId('dry-banner').textContent).toBe(DRY_BANNER);
    expect(screen.getByTestId('mode-submit').textContent).toBe(DRY_BUTTON_LABEL);
  });

  it('dry mode issues no POST when submitted', () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const onSubmit = vi.fn();
    render(
      <ModeGate
        mode="dry"
        pillLabel="Dry run"
        writingVerb="Register name"
        confirmed={false}
        onConfirmedChange={() => {}}
        liveAuthorized={false}
        onSubmit={onSubmit}
      />,
    );
    fireEvent.click(screen.getByTestId('mode-submit'));
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });

  it('Condition 3: the live button label is RENDERED FROM writingVerb, not passed in', () => {
    const { rerender } = render(
      <ModeGate
        mode="live"
        pillLabel="Live"
        writingVerb="Bind bot"
        confirmed
        onConfirmedChange={() => {}}
        liveAuthorized
        onSubmit={() => {}}
      />,
    );
    expect(screen.getByTestId('mode-submit').textContent).toBe('Bind bot');
    // Changing only the verb changes the label → the label is derived.
    rerender(
      <ModeGate
        mode="live"
        pillLabel="Live"
        writingVerb="Set approval policy"
        confirmed
        onConfirmedChange={() => {}}
        liveAuthorized
        onSubmit={() => {}}
      />,
    );
    expect(screen.getByTestId('mode-submit').textContent).toBe('Set approval policy');
  });

  it('live mode requires the confirm checkbox, which carries the exact required label', () => {
    const onChange = vi.fn();
    render(
      <ModeGate
        mode="live"
        pillLabel="Live"
        writingVerb="Register name"
        confirmed={false}
        onConfirmedChange={onChange}
        liveAuthorized
        onSubmit={() => {}}
      />,
    );
    expect(screen.getByTestId('mode-submit')).toBeDisabled();
    fireEvent.click(screen.getByTestId('confirm-checkbox'));
    expect(onChange).toHaveBeenCalledWith(true);
  });

  it('criterion C7: a mid-flow mode change disables submit until re-confirmation', () => {
    function Harness(): React.JSX.Element {
      const [mode, setMode] = useState<WriteMode>('live');
      const [confirmed, setConfirmed] = useState(false);
      return (
        <div>
          <ModeGate
            mode={mode}
            pillLabel={pillLabelFor(mode, true)}
            writingVerb="Register name"
            confirmed={confirmed}
            onConfirmedChange={setConfirmed}
            liveAuthorized
            onSubmit={() => {}}
          />
          <button type="button" data-testid="flip" onClick={() => setMode((m) => (m === 'live' ? 'dry' : 'live'))}>
            flip
          </button>
        </div>
      );
    }
    render(<Harness />);
    // Live, unconfirmed → blocked.
    expect(screen.getByTestId('mode-submit')).toBeDisabled();
    // Confirm → enabled.
    fireEvent.click(screen.getByTestId('confirm-checkbox'));
    expect(screen.getByTestId('mode-submit')).not.toBeDisabled();
    // Toggle away and back: the confirmation is invalidated, so it is blocked again.
    fireEvent.click(screen.getByTestId('flip'));
    fireEvent.click(screen.getByTestId('flip'));
    expect(screen.getByTestId('mode-submit')).toBeDisabled();
    // Only a fresh confirmation re-enables it.
    fireEvent.click(screen.getByTestId('confirm-checkbox'));
    expect(screen.getByTestId('mode-submit')).not.toBeDisabled();
  });
});

describe('Condition 5 — the shipped enrollment gate is closed by construction', () => {
  it('LIVE_ENROLLMENT_AUTHORIZED is the constant false', () => {
    expect(LIVE_ENROLLMENT_AUTHORIZED).toBe(false);
  });

  it('claim-path declares it as a const with no setter, no env read, no export let', () => {
    const source = fs.readFileSync(path.join(ROOT, 'src/lib/claim/claim-path.ts'), 'utf8');
    expect(source).toMatch(/export const LIVE_ENROLLMENT_AUTHORIZED = false;/);
    expect(source).not.toMatch(/export let LIVE_ENROLLMENT_AUTHORIZED/);
    expect(source).not.toMatch(/setLiveEnrollment\w*/);
    expect(source).not.toMatch(/LIVE_ENROLLMENT_AUTHORIZED\s*=\s*.*process\.env/);
  });

  it('no component exposes a liveAuthorized prop to its callers', () => {
    for (const rel of [
      'src/components/claim/BotMotherBirthSequence.tsx',
      'src/components/foundry/FoundryFlow.tsx',
      'src/components/bots/BotBindingPanel.tsx',
    ]) {
      const source = fs.readFileSync(path.join(ROOT, rel), 'utf8');
      expect(source, `${rel} must not accept a liveAuthorized prop`).not.toMatch(/liveAuthorized\?:/);
      expect(source, `${rel} must not default liveAuthorized to true`).not.toMatch(/liveAuthorized = true/);
    }
  });

  it('the birth surface renders the locked pill and a disabled submit in live mode', () => {
    render(
      <BotMotherBirthSequence
        intent={{ group: false, agents: false }}
        mode="live"
        onModeChange={() => {}}
        planInput={{ intent: { group: false, agents: false }, name: { username: 'ada', domain: 'my.satnam.pub' } }}
        send={async () => {}}
      />,
    );
    expect(screen.getByTestId('mode-pill').textContent).toBe(PILL_LIVE_LOCKED);
    expect(screen.getByTestId('mode-submit')).toBeDisabled();
    expect(screen.getByTestId('confirm-checkbox')).toBeDefined();
  });
});

describe('Condition 3/4 — every live write call site is ModeGate-wrapped, enumerated', () => {
  const WRITE_SURFACES = [
    'src/components/claim/BotMotherBirthSequence.tsx',
    'src/components/foundry/FoundryFlow.tsx',
    'src/components/bots/BotBindingPanel.tsx',
    'src/pages/AuthPage.tsx',
  ];

  it('the set of files that render ModeGate is exactly the enumerated write set', () => {
    const filesWithModeGate: string[] = [];
    const walk = (dir: string): void => {
      for (const entry of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
        const rel = `${dir}/${entry.name}`;
        if (entry.isDirectory()) walk(rel);
        else if (/\.tsx?$/.test(entry.name)) {
          const source = fs.readFileSync(path.join(ROOT, rel), 'utf8');
          if (/<ModeGate[\s>]/.test(source)) filesWithModeGate.push(rel);
        }
      }
    };
    walk('src');
    expect(filesWithModeGate.sort()).toEqual([...WRITE_SURFACES].sort());
  });

  it('every ModeGate call site derives its writing verb from WRITING_VERBS', () => {
    for (const rel of WRITE_SURFACES) {
      const source = fs.readFileSync(path.join(ROOT, rel), 'utf8');
      // A gate is either self-closing (`/>`) or wraps dry-preview children
      // (`</ModeGate>`). The earlier `/\/>/`-only pattern could not match the
      // children form at all, so it proved nothing about the two gates that use
      // it; this matches whichever terminator comes first and stays non-greedy.
      const callSites = source.match(/<ModeGate\b[\s\S]*?(?:\/>|<\/ModeGate>)/g) ?? [];
      expect(callSites.length, `${rel} must render at least one ModeGate`).toBeGreaterThan(0);
      for (const callSite of callSites) {
        expect(callSite, `a ModeGate in ${rel} has no writingVerb`).toMatch(/writingVerb=/);
        expect(
          callSite,
          `a ModeGate in ${rel} passes a raw label instead of WRITING_VERBS`,
        ).toMatch(/writingVerb=\{WRITING_VERBS\.\w+\}/);
      }
    }
  });

  it('every file that performs a write also renders the gate (no unwrapped writer)', () => {
    for (const rel of WRITE_SURFACES) {
      const source = fs.readFileSync(path.join(ROOT, rel), 'utf8');
      const writesThroughTheOneRoute =
        /register-identity/.test(source) || /REGISTER_IDENTITY_PATH/.test(source) || /submitGroupCreate|submitAgentDeploy/.test(source);
      if (writesThroughTheOneRoute) {
        expect(source, `${rel} writes without the ModeGate triplet`).toMatch(/<ModeGate/);
      }
    }
  });

  it('the enumeration is not empty and each enumerated file exists', () => {
    expect(WRITE_SURFACES.length).toBe(4);
    for (const rel of WRITE_SURFACES) {
      expect(fs.existsSync(path.join(ROOT, rel)), `${rel} must exist`).toBe(true);
    }
  });

  it('the required confirmation label is the one the plan fixes', () => {
    expect(CONFIRM_CHECKBOX_LABEL).toBe('I understand this writes to the shared directory.');
  });
});

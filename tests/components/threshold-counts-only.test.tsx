/**
 * @file threshold-counts-only.test.tsx
 * @description C9 / founder decision 8 — threshold ceremonies show COUNTS ONLY,
 * never participant identities.
 *
 * The component receives `threshold` and `collected` and no participant list at
 * all, so identity cannot leak by construction. This test asserts that the
 * rendered output carries no 64-hex string, no `npub1` string, and none of the
 * participant labels handed to sibling components.
 */

import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import React from 'react';

import { ThresholdCountsPanel } from '../../src/components/claim/ThresholdCountsPanel';

afterEach(() => cleanup());

/** Participant labels that exist somewhere else on the same ceremony screen. */
const SIBLING_LABELS = ['Alice Guardian', 'Bob Steward', 'carol@example.com'];

describe('C9 — decision 8: counts only', () => {
  it('renders the collected-versus-threshold count and the remaining count', () => {
    render(<ThresholdCountsPanel threshold={3} collected={2} />);
    expect(screen.getByTestId('threshold-collected').textContent).toBe('2 of 3 taps collected');
    expect(screen.getByTestId('threshold-remaining').textContent).toBe('1 taps remaining');
  });

  it('renders zero-of-threshold for a ceremony that has not started', () => {
    render(<ThresholdCountsPanel threshold={2} collected={0} />);
    expect(screen.getByTestId('threshold-collected').textContent).toBe('0 of 2 taps collected');
    expect(screen.getByTestId('threshold-remaining').textContent).toBe('2 taps remaining');
  });

  it('never renders negative or fractional counts', () => {
    render(<ThresholdCountsPanel threshold={-4} collected={9.7} />);
    expect(screen.getByTestId('threshold-collected').textContent).toBe('9 of 0 taps collected');
    expect(screen.getByTestId('threshold-remaining').textContent).toBe('0 taps remaining');
  });

  it('contains no 64-hex string, no npub1 string, and no participant label', () => {
    const { container } = render(<ThresholdCountsPanel threshold={3} collected={1} />);
    const text = container.textContent ?? '';

    expect(text).not.toMatch(/[0-9a-f]{64}/);
    expect(text).not.toMatch(/npub1/);
    for (const label of SIBLING_LABELS) {
      expect(text).not.toContain(label);
    }
  });

  it('takes no participant list in its props (structurally impossible to leak)', () => {
    // Rendering with extra props is ignored rather than rendered — a caller
    // cannot pass identities in and have them shown.
    const WithSmuggledProps = ThresholdCountsPanel as unknown as (props: Record<string, unknown>) => React.JSX.Element;
    const { container } = render(
      <WithSmuggledProps
        threshold={2}
        collected={1}
        participants={['npub1qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq']}
      />,
    );
    expect(container.textContent).not.toMatch(/npub1/);
    expect(container.textContent).toContain('1 of 2 taps collected');
  });
});

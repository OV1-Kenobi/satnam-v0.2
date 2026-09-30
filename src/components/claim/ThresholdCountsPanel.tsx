/**
 * ThresholdCountsPanel — counts-only threshold ceremony progress (plan §11 step
 * A3 / §5 decision 8).
 *
 * Decision 8: threshold ceremonies show counts only, never participant
 * identities. This component receives `threshold` and `collected` and NO
 * participant list at all in its props, so identity cannot leak by construction.
 */

import React from 'react';

export interface ThresholdCountsPanelProps {
  threshold: number;
  collected: number;
}

export function ThresholdCountsPanel({
  threshold,
  collected,
}: ThresholdCountsPanelProps): React.JSX.Element {
  const safeThreshold = Math.max(0, Math.trunc(threshold));
  const safeCollected = Math.max(0, Math.trunc(collected));
  const remaining = Math.max(0, safeThreshold - safeCollected);

  return (
    <section
      className="rounded-xl border border-slate-800 bg-slate-900/50 p-4"
      data-testid="threshold-counts"
      aria-label="Threshold progress"
    >
      <p className="text-sm text-slate-200" data-testid="threshold-collected">
        {safeCollected} of {safeThreshold} taps collected
      </p>
      <p className="mt-1 text-xs text-slate-500" data-testid="threshold-remaining">
        {remaining} taps remaining
      </p>
    </section>
  );
}

export default ThresholdCountsPanel;

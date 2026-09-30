/**
 * ModeGate — the dry/live triplet (plan §11 step A1, decision 7).
 *
 * One implementation, reused by every write in this package, so the agreement
 * rule cannot drift between screens.
 *
 * SECURITY (plan verdict Condition 3): the live button label is rendered BY this
 * component from `writingVerb`. There is deliberately no `buttonLabel` prop, so
 * live-mode verb agreement is a property of the component rather than of every
 * call site. The remaining falsifiable inputs are the pill label, the mode, the
 * confirm checkbox, and the fail-closed `liveAuthorized` gate.
 *
 * The dry preview never renders request headers, and in particular never the
 * NIP-98 Authorization value (plan verdict §9 item 1).
 */

import React, { useEffect } from 'react';
import {
  CONFIRM_CHECKBOX_LABEL,
  DRY_BADGE,
  DRY_BANNER,
  DRY_BUTTON_LABEL,
  gateAgreement,
  pillLabelFor,
  type WriteMode,
} from '../../lib/claim/claim-path';

export interface ModeGateProps {
  mode: WriteMode;
  /** The pill label the caller believes is showing; the agreement check needs it. */
  pillLabel: string;
  /** The writing verb for this action; the live button label is derived from it. */
  writingVerb: string;
  confirmed: boolean;
  onConfirmedChange: (next: boolean) => void;
  liveAuthorized: boolean;
  onSubmit: () => void;
  busy?: boolean;
  /** Preview facts for the dry run (action / url / body). Never headers. */
  children?: React.ReactNode;
}

export function ModeGate({
  mode,
  pillLabel,
  writingVerb,
  confirmed,
  onConfirmedChange,
  liveAuthorized,
  onSubmit,
  busy = false,
  children,
}: ModeGateProps): React.JSX.Element {
  const agreement = gateAgreement({ mode, pillLabel, writingVerb, confirmed, liveAuthorized });
  const disabled = !agreement.canSubmit || busy;
  const lockedReason = mode === 'live' && !liveAuthorized ? pillLabelFor('live', false) : '';

  // Decision 7 / criterion C7: the mode is re-read on every change and any prior
  // confirmation is invalidated, so a mid-flow switch leaves submit disabled
  // until the person confirms again. A stale confirmation can never carry across
  // a mode change.
  useEffect(() => {
    onConfirmedChange(false);
    // Intentionally keyed on the mode alone: this is a reset-on-change effect,
    // not a subscription to the caller's setter identity.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  return (
    <div className="space-y-3" data-mode={mode}>
      <div
        className="inline-flex items-center rounded-full border border-slate-700 bg-slate-900 px-3 py-1 text-xs font-medium text-slate-300"
        data-testid="mode-pill"
      >
        {pillLabel}
      </div>

      {mode === 'dry' && (
        <>
          <p className="text-xs text-slate-400" role="status" data-testid="dry-banner">
            {DRY_BANNER}
          </p>
          {children && (
            <div className="rounded-lg border border-slate-800 bg-slate-900/50 p-3" data-testid="dry-preview">
              <span className="mb-2 inline-block rounded bg-slate-700 px-2 py-0.5 text-[10px] uppercase tracking-wide text-slate-300">
                {DRY_BADGE}
              </span>
              {children}
            </div>
          )}
        </>
      )}

      {mode === 'live' && (
        <div className="rounded-lg border border-slate-800 bg-slate-900/50 p-3">
          <label className="flex items-start gap-2 text-xs text-slate-300">
            <input
              type="checkbox"
              checked={confirmed}
              onChange={(e) => onConfirmedChange(e.target.checked)}
              data-testid="confirm-checkbox"
              className="mt-0.5"
            />
            <span>{CONFIRM_CHECKBOX_LABEL}</span>
          </label>
          {lockedReason && (
            <p className="mt-2 text-xs text-amber-300" data-testid="locked-reason">
              {lockedReason}
            </p>
          )}
        </div>
      )}

      <button
        type="button"
        onClick={onSubmit}
        disabled={disabled}
        data-testid="mode-submit"
        className="flex w-full items-center justify-center rounded-lg bg-bitcoin-500 px-6 py-3 text-sm font-semibold text-white transition-all hover:bg-bitcoin-600 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {mode === 'dry' ? DRY_BUTTON_LABEL : writingVerb}
      </button>
    </div>
  );
}

export default ModeGate;

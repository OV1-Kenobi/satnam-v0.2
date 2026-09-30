/**
 * ClaimPathChoice — the branch point (plan §11 step A2, decision 1).
 *
 * Renders, in this order: the heading; the explainer; the manual card with its
 * title, body and primary action; the `Advanced` disclosure carrying
 * `aria-expanded`/`aria-controls`; and — only when expanded — the Bot-Mother card
 * with its `Pending live demo` pill, the honest pending-status line, and its
 * primary action rendered DISABLED with the reason. The convergence promise
 * renders unconditionally, because it is true regardless of which path is
 * reachable.
 *
 * The expanded state is session state only; it is never persisted.
 */

import React, { useState } from 'react';
import {
  ADVANCED_LINK_LABEL,
  BOT_MOTHER_CARD,
  CLAIM_EXPLAINER,
  CLAIM_HEADING,
  CONVERGENCE_PROMISE,
  MANUAL_CARD,
  PENDING_PILL,
  PENDING_STATUS,
  SWITCH_LINE,
} from '../../content/claim';
import type { ClaimPath } from '../../lib/claim/claim-path';

export interface ClaimPathChoiceProps {
  onSelectPath: (path: ClaimPath) => void;
  /** Bot-Mother is not enabled until its first live demo passes (decision 1). */
  botMotherDemoPassed?: boolean;
}

export function ClaimPathChoice({
  onSelectPath,
  botMotherDemoPassed = false,
}: ClaimPathChoiceProps): React.JSX.Element {
  const [expanded, setExpanded] = useState(false);

  return (
    <section className="space-y-5" aria-labelledby="claim-heading">
      <div>
        <h2 id="claim-heading" className="font-display text-xl font-semibold text-white mb-2">
          {CLAIM_HEADING}
        </h2>
        <p className="text-sm text-slate-400" data-testid="claim-explainer">
          {CLAIM_EXPLAINER}
        </p>
      </div>

      {/* Manual card LEADS — enabled, visually primary (decision 1). */}
      <div
        className="rounded-xl border border-bitcoin-800/50 bg-bitcoin-950/20 p-4"
        data-testid="manual-card"
      >
        <h3 className="text-sm font-semibold text-white">{MANUAL_CARD.title}</h3>
        <p className="mt-1 text-xs text-slate-400">{MANUAL_CARD.body}</p>
        <button
          type="button"
          onClick={() => onSelectPath('manual')}
          data-testid="manual-card-action"
          className="mt-3 w-full rounded-lg bg-bitcoin-500 px-4 py-2.5 text-sm font-semibold text-white transition-all hover:bg-bitcoin-600"
        >
          Do it myself, step by step
        </button>
      </div>

      <div>
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls="bot-mother-card"
          onClick={() => setExpanded((prev) => !prev)}
          data-testid="advanced-link"
          className="text-xs text-slate-500 underline transition-colors hover:text-slate-300"
        >
          {ADVANCED_LINK_LABEL}
        </button>
      </div>

      {expanded && (
        <div
          id="bot-mother-card"
          className="rounded-xl border border-slate-800 bg-slate-900/50 p-4"
          data-testid="bot-mother-card"
        >
          <h3 className="text-sm font-semibold text-white">{BOT_MOTHER_CARD.title}</h3>
          <p className="mt-1 text-xs text-slate-400">{BOT_MOTHER_CARD.body}</p>
          <span
            className="mt-2 inline-block rounded-full border border-amber-800/50 bg-amber-950/30 px-2.5 py-0.5 text-[10px] uppercase tracking-wide text-amber-300"
            data-testid="pending-pill"
          >
            {PENDING_PILL}
          </span>
          <p className="mt-2 text-xs text-slate-500" data-testid="pending-status">
            {PENDING_STATUS}
          </p>
          <button
            type="button"
            disabled={!botMotherDemoPassed}
            onClick={() => onSelectPath('bot_mother')}
            data-testid="bot-mother-card-action"
            className="mt-3 w-full cursor-not-allowed rounded-lg border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm font-semibold text-slate-500 opacity-60"
          >
            Let Bot-Mother birth it for me
          </button>
          {!botMotherDemoPassed && (
            <p className="mt-2 text-xs text-slate-500" data-testid="bot-mother-disabled-reason">
              {PENDING_STATUS}
            </p>
          )}
        </div>
      )}

      <p className="text-xs text-slate-500" data-testid="switch-line">
        {SWITCH_LINE}
      </p>
      <p className="text-xs text-slate-500" data-testid="convergence-promise">
        {CONVERGENCE_PROMISE}
      </p>
    </section>
  );
}

export default ClaimPathChoice;

/**
 * MultisigOptIn — the optional single-user two-of-two opt-in (plan §11 step A3,
 * founder decision 2's amendment).
 *
 * Unchecked by default; leaving it unchecked changes nothing.
 *
 * SECURITY — the honest state (plan verdict Conditions 3 and 6, RV1 fail-closed):
 * until Share B is sealed to a tag the person taps, BOTH shares sit on one device,
 * which is not two factors. This component therefore records INTENT ONLY and
 * renders the second share as `unbound_awaiting_tag`. It makes no multi-factor
 * claim, uses no wording that implies two-device or two-factor protection, and
 * never fabricates a share, a share id, or a signature.
 *
 * There is no PIN readout, copy, export, share, clipboard, or print affordance of
 * any kind, and no server call carries any share or PIN material. The delegated
 * `Approve taps until <date>` action is the alternative to sharing anything.
 */

import React, { useState } from 'react';
import {
  MULTISIG_BODY,
  MULTISIG_CUSTODY,
  MULTISIG_INTENT_STATUS,
  MULTISIG_TITLE,
  delegatedTapActionLabel,
} from '../../content/claim';
import { recordTwoOfTwoIntent, type TwoOfTwoIntentRecord } from '../../lib/claim/claim-path';
import { ThresholdCountsPanel } from './ThresholdCountsPanel';

export interface MultisigOptInProps {
  /** Injectable so a test can assert the recorder is not called while unchecked. */
  onRecordIntent?: () => TwoOfTwoIntentRecord;
  /** ISO date for the delegated-tap action label. */
  delegatedTapUntil: string;
  onApproveTaps?: (until: string) => void;
}

export function MultisigOptIn({
  onRecordIntent = recordTwoOfTwoIntent,
  delegatedTapUntil,
  onApproveTaps,
}: MultisigOptInProps): React.JSX.Element {
  const [checked, setChecked] = useState(false);
  const [intent, setIntent] = useState<TwoOfTwoIntentRecord | null>(null);

  const handleRecord = (): void => {
    setIntent(onRecordIntent());
  };

  return (
    <section className="rounded-xl border border-slate-800 bg-slate-900/50 p-4" data-testid="multisig-optin">
      <label className="flex items-start gap-2 text-sm text-slate-200">
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => {
            setChecked(e.target.checked);
            if (!e.target.checked) setIntent(null);
          }}
          data-testid="multisig-checkbox"
          className="mt-0.5"
        />
        <span>{MULTISIG_TITLE}</span>
      </label>

      {checked && (
        <div className="mt-3 space-y-2">
          <p className="text-xs text-slate-400" data-testid="multisig-body">
            {MULTISIG_BODY}
          </p>
          <p className="text-xs text-slate-400" data-testid="multisig-custody">
            {MULTISIG_CUSTODY}
          </p>

          <button
            type="button"
            onClick={handleRecord}
            data-testid="multisig-record-intent"
            className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-semibold text-slate-200 transition-colors hover:bg-slate-800"
          >
            Record this intent
          </button>

          {/* Decision 8: the threshold ceremony reports COUNTS ONLY. Zero taps
              have been collected because no ceremony has run in this package. */}
          <ThresholdCountsPanel threshold={2} collected={0} />

          <button
            type="button"
            onClick={() => onApproveTaps?.(delegatedTapUntil)}
            data-testid="multisig-approve-taps"
            className="ml-2 rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-semibold text-slate-200 transition-colors hover:bg-slate-800"
          >
            {delegatedTapActionLabel(delegatedTapUntil)}
          </button>

          {intent && (
            <dl
              className="mt-2 space-y-1 border-t border-slate-800 pt-2 text-xs text-slate-400"
              data-testid="multisig-intent"
            >
              <div>
                <dt className="inline text-slate-500">Status: </dt>
                <dd className="inline">{intent.status}</dd>
              </div>
              <div>
                <dt className="inline text-slate-500">Second share: </dt>
                <dd className="inline">{intent.secondShare}</dd>
              </div>
              <div>
                <dt className="inline text-slate-500">Ceremony: </dt>
                <dd className="inline">{intent.ceremony}</dd>
              </div>
              <div>
                <dt className="inline text-slate-500">Protection in force: </dt>
                <dd className="inline">{String(intent.protectionInForce)}</dd>
              </div>
              <p className="pt-1 text-amber-300" data-testid="multisig-intent-status">
                {MULTISIG_INTENT_STATUS}
              </p>
            </dl>
          )}
        </div>
      )}
    </section>
  );
}

export default MultisigOptIn;

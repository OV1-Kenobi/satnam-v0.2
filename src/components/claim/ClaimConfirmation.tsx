/**
 * ClaimConfirmation — the shared confirmation screen (plan §11 step A3).
 *
 * ONE component reading back the same record shape from both paths — the claimed
 * NIP-05 string, the category, the owning pubkey short form, the group name when
 * one was created, and the helper names when agents were deployed. Sharing the
 * component is what makes "same record shape" true rather than asserted.
 *
 * It also restates the mode each artifact was created in, so a mixed session is
 * visible rather than implied.
 */

import React from 'react';
import {
  CONFIRMATION_GO_TO_DASHBOARD,
  CONFIRMATION_HEADING,
  modeRestatement,
} from '../../content/claim';
import type { WriteMode } from '../../lib/claim/claim-path';

export interface ClaimConfirmationProps {
  nip05: string;
  category: string;
  /**
   * The owning identity's short form. Optional because the vault may hand back an
   * npub the caller chooses not to render; the row is omitted rather than filled
   * with a placeholder.
   */
  ownerPubkey?: string;
  groupName?: string;
  helperNames?: string[];
  mode: WriteMode;
  onGoToDashboard?: () => void;
}

/** Short form only — the full pubkey is never rendered on this screen. */
function shortPubkey(pubkey: string): string {
  return pubkey.length > 12 ? `${pubkey.slice(0, 8)}…${pubkey.slice(-4)}` : pubkey;
}

export function ClaimConfirmation({
  nip05,
  category,
  ownerPubkey,
  groupName,
  helperNames,
  mode,
  onGoToDashboard,
}: ClaimConfirmationProps): React.JSX.Element {
  return (
    <section className="space-y-4 text-center" data-testid="claim-confirmation">
      <h3 className="text-lg font-semibold text-white">{CONFIRMATION_HEADING}</h3>

      <dl className="space-y-1 text-sm">
        <div>
          <dt className="text-xs text-slate-500">Address</dt>
          <dd className="font-mono text-bitcoin-400" data-testid="confirmation-nip05">
            {nip05}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500">Category</dt>
          <dd className="text-slate-300" data-testid="confirmation-category">
            {category}
          </dd>
        </div>
        {ownerPubkey && (
          <div>
            <dt className="text-xs text-slate-500">Owner</dt>
            <dd className="font-mono text-slate-300" data-testid="confirmation-owner">
              {shortPubkey(ownerPubkey)}
            </dd>
          </div>
        )}
        {groupName && (
          <div>
            <dt className="text-xs text-slate-500">Group</dt>
            <dd className="text-slate-300" data-testid="confirmation-group">
              {groupName}
            </dd>
          </div>
        )}
        {helperNames && helperNames.length > 0 && (
          <div>
            <dt className="text-xs text-slate-500">Helpers</dt>
            <dd className="text-slate-300" data-testid="confirmation-helpers">
              {helperNames.join(', ')}
            </dd>
          </div>
        )}
      </dl>

      <p className="text-xs text-slate-500" data-testid="confirmation-mode">
        {modeRestatement(mode)}
      </p>

      <button
        type="button"
        onClick={onGoToDashboard}
        data-testid="confirmation-dashboard"
        className="flex w-full items-center justify-center gap-2 rounded-lg bg-bitcoin-500 px-6 py-3 text-sm font-semibold text-white transition-all hover:bg-bitcoin-600"
      >
        {CONFIRMATION_GO_TO_DASHBOARD}
      </button>
    </section>
  );
}

export default ClaimConfirmation;

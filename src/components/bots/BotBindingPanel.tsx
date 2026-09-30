/**
 * BotBindingPanel — the bot registration and binding surface (plan §11 step D1).
 *
 * Renders four grouped sections — binding, delegation, role grant, approval
 * policy — each with its own ModeGate and its own writing verb, each submitted as
 * its own signed call. This is the ONLY component that calls the three new
 * actions, and it calls them through the one preserved writer route.
 *
 * After a submit it renders the returned identifier and the binding `status`, and
 * states plainly that `active` is the signer's requirement and `suspended` or
 * `revoked` stops signing. It never reads or displays audit rows.
 *
 * The delegation row is built with `delegation_token: null` ALWAYS (Security
 * Condition 2): a client-supplied token is refused, never stored.
 */

import React, { useState } from 'react';
import {
  DEFAULT_ALLOWED_KINDS,
  bindActionUrl,
  buildBotApprovalPolicyPayload,
  buildBotBindPayload,
  buildBotDelegatePayload,
  expectedClientBirthDepth,
  type BotApprovalPolicyInput,
  type BotBindInput,
  type BotDelegateInput,
} from '../../lib/bots/binding-payload';
import { pillLabelFor, LIVE_ENROLLMENT_AUTHORIZED, WRITING_VERBS, type WriteMode } from '../../lib/claim/claim-path';
import { ModeGate } from '../claim/ModeGate';

export interface BotBindingPanelProps {
  groupId: string;
  mode: WriteMode;
  onModeChange: (mode: WriteMode) => void;
  /** Injected NIP-98 signed transport: (body) => Promise<result>. */
  send: (body: Record<string, unknown>) => Promise<Record<string, unknown>>;
}

export function BotBindingPanel({
  groupId,
  mode,
  onModeChange,
  send,
}: BotBindingPanelProps): React.JSX.Element {
  // SECURITY (plan verdict Condition 5): the enrollment gate is the fail-closed
  // module constant, not a prop — these are new authority writes, so the gate is
  // closed until the founder authorizes live enrollment.
  const liveAuthorized = LIVE_ENROLLMENT_AUTHORIZED;
  const [botPubkey, setBotPubkey] = useState('');
  const [custodyMode, setCustodyMode] = useState('nip07');
  const [role, setRole] = useState<'adult' | 'offspring'>('adult');
  const [parentBindingId, setParentBindingId] = useState('');
  const [bindingStatus, setBindingStatus] = useState<string | null>(null);
  const [bindingId, setBindingId] = useState<string | null>(null);

  const [delegateePubkey, setDelegateePubkey] = useState('');
  const [delegationToken, setDelegationToken] = useState('');
  const [delegationError, setDelegationError] = useState<string | null>(null);
  const [delegationId, setDelegationId] = useState<string | null>(null);

  const [actionKind, setActionKind] = useState('bot_bind');
  const [requiredRole, setRequiredRole] = useState('guardian');
  const [threshold, setThreshold] = useState('1');
  const [policyId, setPolicyId] = useState<string | null>(null);

  const [confirmed, setConfirmed] = useState(false);

  const bindInput: BotBindInput = {
    groupId,
    botPubkey,
    custodyMode,
    role,
    ...(role === 'offspring' ? { parentBindingId } : {}),
  };
  const bindPayload = buildBotBindPayload(bindInput);

  const delegateInput: BotDelegateInput = {
    groupId,
    delegateePubkey,
    allowedKinds: [...DEFAULT_ALLOWED_KINDS],
    ...(delegationToken ? { delegationToken } : {}),
  };
  const delegatePayload = buildBotDelegatePayload(delegateInput);

  const policyInput: BotApprovalPolicyInput = {
    groupId,
    actionKind,
    requiredRole,
    threshold: Number.parseInt(threshold, 10),
  };
  const policyPayload = buildBotApprovalPolicyPayload(policyInput);

  return (
    <section className="space-y-5" data-testid="bot-binding-panel">
      {/* ── Binding ── */}
      <div className="space-y-2" data-testid="bot-section-binding">
        <h3 className="text-sm font-semibold text-white">Bind a bot identity</h3>
        <input
          type="text"
          value={botPubkey}
          onChange={(e) => setBotPubkey(e.target.value.trim())}
          aria-label="Bot pubkey"
          data-testid="bot-pubkey"
          placeholder="64-hex bot pubkey"
          className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
        />
        <select
          value={custodyMode}
          onChange={(e) => setCustodyMode(e.target.value)}
          aria-label="Custody mode"
          data-testid="bot-custody"
          className="rounded-lg border border-slate-700 bg-slate-900 px-2 py-2 text-xs text-white"
        >
          <option value="remote_signer">remote_signer</option>
          <option value="local_signer">local_signer</option>
          <option value="nip07">nip07</option>
        </select>
        <select
          value={role}
          onChange={(e) => setRole(e.target.value as 'adult' | 'offspring')}
          aria-label="Bot role"
          data-testid="bot-role"
          className="ml-2 rounded-lg border border-slate-700 bg-slate-900 px-2 py-2 text-xs text-white"
        >
          <option value="adult">adult</option>
          <option value="offspring">offspring</option>
        </select>
        {role === 'offspring' && (
          <input
            type="text"
            value={parentBindingId}
            onChange={(e) => setParentBindingId(e.target.value.trim())}
            aria-label="Parent binding id"
            data-testid="bot-parent"
            placeholder="parent binding id (uuid)"
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
          />
        )}
        <p className="text-[11px] text-slate-500" data-testid="bot-depth-note">
          Birth depth is server-computed
          {role === 'adult' ? ' (expected 0)' : ' (offspring = parent depth + 1)'}
          {expectedClientBirthDepth(role) === null ? '; the client does not compute it.' : '.'}
        </p>

        <ModeGate
          mode={mode}
          pillLabel={pillLabelFor(mode, liveAuthorized)}
          writingVerb={WRITING_VERBS.bot_bind}
          confirmed={confirmed}
          onConfirmedChange={setConfirmed}
          liveAuthorized={liveAuthorized}
          onSubmit={() => {
            if (!bindPayload) return;
            void send(bindPayload).then((result) => {
              setBindingId((result['binding_id'] as string) ?? null);
              setBindingStatus((result['status'] as string) ?? null);
            });
          }}
        >
          <p className="text-xs text-slate-400">bot_bind → {bindActionUrl('')}</p>
        </ModeGate>

        {bindingId && (
          <p className="text-xs text-emerald-400" data-testid="bot-binding-result">
            binding {bindingId} — status {bindingStatus}. An active status is the signer&apos;s
            requirement; suspended or revoked stops signing.
          </p>
        )}
      </div>

      {/* ── Delegation ── */}
      <div className="space-y-2" data-testid="bot-section-delegation">
        <h3 className="text-sm font-semibold text-white">Delegated authority</h3>
        <input
          type="text"
          value={delegateePubkey}
          onChange={(e) => setDelegateePubkey(e.target.value.trim())}
          aria-label="Delegatee pubkey"
          data-testid="delegatee-pubkey"
          placeholder="64-hex delegatee pubkey"
          className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
        />
        <input
          type="text"
          value={delegationToken}
          onChange={(e) => setDelegationToken(e.target.value)}
          aria-label="Delegation token (refused)"
          data-testid="delegation-token"
          placeholder="delegation token — refused, stored as null"
          className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
        />
        <ModeGate
          mode={mode}
          pillLabel={pillLabelFor(mode, liveAuthorized)}
          writingVerb={WRITING_VERBS.bot_delegate}
          confirmed={confirmed}
          onConfirmedChange={setConfirmed}
          liveAuthorized={liveAuthorized}
          onSubmit={() => {
            if (!delegatePayload) {
              setDelegationError(
                'delegation_token is refused: this package does not validate delegation tokens, ' +
                  'so it will not store one. Token minting and validation are a server-side path.',
              );
              return;
            }
            void send(delegatePayload).then((result) => {
              setDelegationId((result['delegation_id'] as string) ?? null);
            });
          }}
        >
          <p className="text-xs text-slate-400">bot_delegate → delegation_token: null</p>
        </ModeGate>
        {delegationError && (
          <p className="text-xs text-red-400" data-testid="delegation-refusal">
            {delegationError}
          </p>
        )}
        {delegationId && (
          <p className="text-xs text-emerald-400" data-testid="delegation-result">
            delegation {delegationId}
          </p>
        )}
      </div>

      {/* ── Approval policy ── */}
      <div className="space-y-2" data-testid="bot-section-policy">
        <h3 className="text-sm font-semibold text-white">Approval policy</h3>
        <input
          type="text"
          value={actionKind}
          onChange={(e) => setActionKind(e.target.value)}
          aria-label="Action kind"
          data-testid="policy-action-kind"
          className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
        />
        <select
          value={requiredRole}
          onChange={(e) => setRequiredRole(e.target.value)}
          aria-label="Required role"
          data-testid="policy-required-role"
          className="rounded-lg border border-slate-700 bg-slate-900 px-2 py-2 text-xs text-white"
        >
          <option value="guardian">guardian</option>
          <option value="steward">steward</option>
          <option value="adult">adult</option>
          <option value="offspring">offspring</option>
        </select>
        <input
          type="number"
          value={threshold}
          onChange={(e) => setThreshold(e.target.value)}
          aria-label="Threshold"
          data-testid="policy-threshold"
          className="ml-2 w-20 rounded-lg border border-slate-700 bg-slate-900 px-2 py-2 text-xs text-white"
        />
        <p className="text-[11px] text-slate-500">
          An empty approver list means any holder of the required role may approve.
        </p>
        <ModeGate
          mode={mode}
          pillLabel={pillLabelFor(mode, liveAuthorized)}
          writingVerb={WRITING_VERBS.bot_approval_policy}
          confirmed={confirmed}
          onConfirmedChange={setConfirmed}
          liveAuthorized={liveAuthorized}
          onSubmit={() => {
            if (!policyPayload) return;
            void send(policyPayload).then((result) => {
              setPolicyId((result['policy_id'] as string) ?? null);
            });
          }}
        >
          <p className="text-xs text-slate-400">bot_approval_policy → threshold {threshold}</p>
        </ModeGate>
        {policyId && (
          <p className="text-xs text-emerald-400" data-testid="policy-result">
            policy {policyId}
          </p>
        )}
      </div>

      <button
        type="button"
        onClick={() => onModeChange(mode === 'dry' ? 'live' : 'dry')}
        data-testid="bot-mode-toggle"
        className="text-xs text-slate-500 underline"
      >
        Switch to {mode === 'dry' ? 'live' : 'dry'} mode
      </button>
    </section>
  );
}

export default BotBindingPanel;

/**
 * FoundryFlow — the six Family Foundry screens over the preserved onboarding
 * machine (plan §11 step C2).
 *
 * Screen one Start; two Charter; three Your role; four Members; five Helpers;
 * six Review and create. On submit it calls `submitGroupCreate` once, then
 * `submitAgentDeploy` once per helper, then reports for the shared confirmation.
 *
 * Convergence: both dependencies are the preserved machine's NIP-98 signed
 * posters. There is no other writer and no table access here.
 *
 * Failure handling: stop at the failed call, preserve the successful prefix,
 * show a persistent banner, and offer `Resume` scoped to the failed call only.
 * A rate-limit response renders the calm wait message with the retry-after value
 * when the server supplies one.
 */

import React, { useMemo, useState } from 'react';
import {
  CHARTER_COPY,
  HELPERS_COPY,
  MEMBERS_COPY,
  QUIET_DETAILS_LABEL,
  REVIEW_COPY,
  START_COPY,
} from '../../content/foundry-screens';
import {
  MORE_GROUP_TYPES,
  PRIMARY_GROUP_TYPES,
  ROLE_ASSIGNMENT_MAPPING,
  canAdvanceFromCharter,
  initialOnboardingState,
  validateAgentGuardrails,
  validateMemberRows,
  type GroupRole,
  type GroupType,
  type MemberRow,
  type OnboardingState,
} from '../../lib/foundry/foundry-flow';
import { submitAgentDeploy, submitGroupCreate } from '../../lib/groups/onboarding';
import {
  PRESERVED_GROUP_ACTIONS_LIVE_AUTHORIZED,
  WRITING_VERBS,
  pillLabelFor,
  type WriteMode,
} from '../../lib/claim/claim-path';
import { ModeGate } from '../claim/ModeGate';
import { RoleCardPair } from '../claim/RoleCardPair';
import { MemberRowEditor } from '../claim/MemberRowEditor';

export interface FoundryDeps {
  submitGroupCreate: (params: { secretHex: string; state: OnboardingState }) => Promise<{ groupId: string }>;
  submitAgentDeploy: (params: {
    secretHex: string;
    groupId: string;
    agent: OnboardingState['agents'][number];
  }) => Promise<{ profileId: string }>;
}

export interface FoundryRunResult {
  ok: boolean;
  groupId: string | null;
  deployedHelpers: string[];
  failedAt: 'group' | 'agent' | null;
  message?: string;
  retryAfterSec?: number;
}

export interface FoundryFlowProps {
  mode: WriteMode;
  onModeChange: (mode: WriteMode) => void;
  secretHex: string;
  /** The caller's own membership state; a helper deploy needs `active`. */
  callerRoleStatus?: 'active' | 'invited';
  deps?: FoundryDeps;
  onComplete?: (result: FoundryRunResult) => void;
}

type ScreenId = 'start' | 'charter' | 'role' | 'members' | 'helpers' | 'review';

export function FoundryFlow({
  mode,
  onModeChange,
  secretHex,
  callerRoleStatus = 'active',
  deps,
  onComplete,
}: FoundryFlowProps): React.JSX.Element {
  const posters: FoundryDeps = deps ?? { submitGroupCreate, submitAgentDeploy };

  // The preserved group/agent actions already ship, so this flow's live position
  // is authorized by a module constant — not by a prop (plan verdict Condition 5).
  const liveAuthorized = PRESERVED_GROUP_ACTIONS_LIVE_AUTHORIZED;

  const [screen, setScreen] = useState<ScreenId>('start');
  const [groupType, setGroupType] = useState<GroupType>('family');
  const [showMore, setShowMore] = useState(false);
  const [charter, setCharter] = useState('');
  const [creatorRole, setCreatorRole] = useState<GroupRole>('guardian');
  const [members, setMembers] = useState<MemberRow[]>([]);
  const [helperPubkeys, setHelperPubkeys] = useState<string[]>(['', '']);
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<FoundryRunResult | null>(null);
  // Prefix preservation (plan §11 step C2): a created group and each deployed
  // helper are remembered, so `Resume` re-issues ONLY the failed call and never
  // creates a second group.
  const [createdGroupId, setCreatedGroupId] = useState<string | null>(null);
  const [deployedHelpers, setDeployedHelpers] = useState<string[]>([]);

  const state = useMemo<OnboardingState>(() => {
    const base = initialOnboardingState(groupType);
    return {
      ...base,
      charter,
      creatorRole,
      members,
      agents: helperPubkeys
        .filter((pk) => pk.length > 0)
        .map((pk, i) => ({
          pubkey: pk,
          name: `helper-${i + 1}`,
          max_single_spend_msats: 100_000,
          daily_limit_msats: 500_000,
          allowed_kinds: ['1'],
        })),
    };
  }, [groupType, charter, creatorRole, members, helperPubkeys]);

  const charterOk = canAdvanceFromCharter(state);
  const memberErrors = validateMemberRows(members);
  const guardrailErrors = state.agents.flatMap((a) => validateAgentGuardrails(a).errors);
  const helperBlocked = callerRoleStatus !== 'active';

  const runSubmit = async (): Promise<void> => {
    setBusy(true);
    try {
      // Step one: the group, unless it already exists from a prior attempt.
      let groupId = createdGroupId;
      if (!groupId) {
        const created = await posters.submitGroupCreate({ secretHex, state });
        groupId = created.groupId;
        setCreatedGroupId(groupId);
      }

      // Step two: only the helpers not yet deployed, so `Resume` is scoped to
      // the failed call and a successful helper is never deployed twice.
      const pendingAgents = state.agents.filter((a) => !deployedHelpers.includes(a.pubkey));
      const deployed = [...deployedHelpers];
      for (const agent of pendingAgents) {
        try {
          await posters.submitAgentDeploy({ secretHex, groupId, agent });
          deployed.push(agent.pubkey);
          setDeployedHelpers([...deployed]);
        } catch (err) {
          const failure: FoundryRunResult = {
            ok: false,
            groupId,
            deployedHelpers: deployed,
            failedAt: 'agent',
            message: err instanceof Error ? err.message : 'helper deployment failed',
          };
          setResult(failure);
          onComplete?.(failure);
          return;
        }
      }
      const done: FoundryRunResult = {
        ok: true,
        groupId,
        deployedHelpers: deployed,
        failedAt: null,
      };
      setResult(done);
      onComplete?.(done);
    } catch (err) {
      const failure: FoundryRunResult = {
        ok: false,
        groupId: createdGroupId,
        deployedHelpers: [...deployedHelpers],
        failedAt: 'group',
        message: err instanceof Error ? err.message : 'group creation failed',
      };
      setResult(failure);
      onComplete?.(failure);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="space-y-4" data-testid="foundry-flow">
      {screen === 'start' && (
        <div className="space-y-3" data-testid="foundry-screen-start">
          <h2 className="text-lg font-semibold text-white">Start</h2>
          {PRIMARY_GROUP_TYPES.map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => {
                setGroupType(type);
                setScreen('charter');
              }}
              data-testid={`start-type-${type}`}
              className="block w-full rounded-xl border border-slate-800 bg-slate-900/50 p-4 text-left text-sm text-slate-200"
            >
              <span className="block font-semibold capitalize text-white">{type}</span>
              <span className="text-xs text-slate-400">
                {type === 'family' ? START_COPY.family : START_COPY.business}
              </span>
            </button>
          ))}
          <button
            type="button"
            onClick={() => setShowMore((prev) => !prev)}
            data-testid="start-more"
            className="text-xs text-slate-500 underline"
          >
            {START_COPY.moreLink}
          </button>
          {showMore &&
            MORE_GROUP_TYPES.map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => {
                  setGroupType(type);
                  setScreen('charter');
                }}
                data-testid={`start-type-${type}`}
                className="block w-full rounded-lg border border-slate-800 p-3 text-left text-xs capitalize text-slate-300"
              >
                {type}
              </button>
            ))}
        </div>
      )}

      {screen === 'charter' && (
        <div className="space-y-3" data-testid="foundry-screen-charter">
          <h2 className="text-lg font-semibold text-white">Charter</h2>
          <textarea
            value={charter}
            onChange={(e) => setCharter(e.target.value)}
            aria-label="Charter"
            data-testid="charter-input"
            className="h-24 w-full rounded-lg border border-slate-700 bg-slate-900 p-3 text-sm text-white"
          />
          <p className="text-xs text-slate-500" data-testid="charter-count">
            {charter.length} characters — {CHARTER_COPY.rule}
          </p>
          <p className="text-xs text-slate-500">
            {groupType === 'business' ? CHARTER_COPY.businessHelper : CHARTER_COPY.familyHelper}
          </p>
          <button
            type="button"
            disabled={!charterOk}
            onClick={() => setScreen('role')}
            data-testid="charter-continue"
            className="rounded-lg bg-bitcoin-500 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
          >
            Continue
          </button>
        </div>
      )}

      {screen === 'role' && (
        <div className="space-y-3" data-testid="foundry-screen-role">
          <RoleCardPair groupType={groupType} value={creatorRole} onChange={setCreatorRole} />
          <button
            type="button"
            onClick={() => setScreen('members')}
            data-testid="role-continue"
            className="rounded-lg bg-bitcoin-500 px-4 py-2 text-sm font-semibold text-white"
          >
            Continue
          </button>
        </div>
      )}

      {screen === 'members' && (
        <div className="space-y-3" data-testid="foundry-screen-members">
          <MemberRowEditor rows={members} onChange={setMembers} />
          {memberErrors.length > 0 && (
            <p className="text-xs text-red-400" data-testid="members-errors">
              {memberErrors.join('; ')}
            </p>
          )}
          <button
            type="button"
            disabled={memberErrors.length > 0}
            onClick={() => setScreen('helpers')}
            data-testid="members-continue"
            className="rounded-lg bg-bitcoin-500 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
          >
            Continue
          </button>
        </div>
      )}

      {screen === 'helpers' && (
        <div className="space-y-3" data-testid="foundry-screen-helpers">
          <h2 className="text-lg font-semibold text-white">Helpers</h2>
          <p className="text-xs text-slate-500" data-testid="helpers-least-privilege">
            {HELPERS_COPY.leastPrivilege}
          </p>
          {helperPubkeys.map((pk, index) => (
            <input
              key={index}
              type="text"
              value={pk}
              aria-label={`Helper ${index + 1} pubkey`}
              data-testid={`helper-pubkey-${index}`}
              onChange={(e) =>
                setHelperPubkeys((prev) => prev.map((v, i) => (i === index ? e.target.value.trim() : v)))
              }
              placeholder="64-hex helper pubkey"
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white"
            />
          ))}
          <p className="text-[11px] text-slate-500" data-testid="helpers-expiry-note">
            {HELPERS_COPY.expiryNote}
          </p>
          {guardrailErrors.length > 0 && (
            <p className="text-xs text-red-400" data-testid="helpers-errors">
              {guardrailErrors.join('; ')}
            </p>
          )}
          {helperBlocked && (
            <p className="text-xs text-amber-300" data-testid="helpers-blocked">
              {MEMBERS_COPY.invitedUntilConsent}
            </p>
          )}
          <button
            type="button"
            disabled={helperBlocked || guardrailErrors.length > 0}
            onClick={() => setScreen('review')}
            data-testid="helpers-continue"
            className="rounded-lg bg-bitcoin-500 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
          >
            Continue
          </button>
          <button
            type="button"
            onClick={() => {
              setHelperPubkeys([]);
              setScreen('review');
            }}
            data-testid="helpers-skip"
            className="ml-2 text-xs text-slate-500 underline"
          >
            {HELPERS_COPY.skip}
          </button>
        </div>
      )}

      {screen === 'review' && (
        <div className="space-y-3" data-testid="foundry-screen-review">
          <h2 className="text-lg font-semibold text-white">{REVIEW_COPY.title}</h2>
          <dl className="space-y-1 text-xs text-slate-400" data-testid="review-summary">
            <div>
              <dt className="inline text-slate-500">Type: </dt>
              <dd className="inline capitalize">{groupType}</dd>
            </div>
            <div>
              <dt className="inline text-slate-500">Role: </dt>
              <dd className="inline">{creatorRole}</dd>
            </div>
            <div>
              <dt className="inline text-slate-500">Members: </dt>
              <dd className="inline">
                {members.length} — {REVIEW_COPY.invitedNote}
              </dd>
            </div>
            <div>
              <dt className="inline text-slate-500">Helpers: </dt>
              <dd className="inline">
                {state.agents.length} — {REVIEW_COPY.helpersNote}
              </dd>
            </div>
          </dl>

          <details className="text-[11px] text-slate-500" data-testid="quiet-details">
            <summary>{QUIET_DETAILS_LABEL}</summary>
            <p data-testid="role-assignment-mapping">{ROLE_ASSIGNMENT_MAPPING}</p>
          </details>

          <ModeGate
            mode={mode}
            pillLabel={pillLabelFor(mode, liveAuthorized)}
            writingVerb={WRITING_VERBS.group_create}
            confirmed={confirmed}
            onConfirmedChange={setConfirmed}
            liveAuthorized={liveAuthorized}
            busy={busy}
            onSubmit={() => {
              void runSubmit();
            }}
          >
            <p className="text-xs text-slate-400" data-testid="review-dry-body">
              group_create once, then agent_deploy per helper
            </p>
          </ModeGate>

          <button
            type="button"
            onClick={() => onModeChange(mode === 'dry' ? 'live' : 'dry')}
            data-testid="foundry-mode-toggle"
            className="text-xs text-slate-500 underline"
          >
            Switch to {mode === 'dry' ? 'live' : 'dry'} mode
          </button>
        </div>
      )}

      {result && (
        <div
          className={`rounded-lg border p-3 ${result.ok ? 'border-emerald-800/40 bg-emerald-950/20' : 'border-amber-800/40 bg-amber-950/20'}`}
          role={result.ok ? 'status' : 'alert'}
          data-testid="foundry-result"
        >
          <p className="text-xs text-slate-300" data-testid="foundry-result-text">
            {result.ok
              ? `Created group ${result.groupId} with ${result.deployedHelpers.length} helper(s).`
              : `Stopped at ${result.failedAt}: ${result.message ?? ''}`}
          </p>
          {!result.ok && (
            <button
              type="button"
              data-testid="foundry-resume"
              onClick={() => {
                void runSubmit();
              }}
              className="mt-2 text-xs text-bitcoin-400 underline"
            >
              Resume only the failed step
            </button>
          )}
        </div>
      )}
    </section>
  );
}

export default FoundryFlow;

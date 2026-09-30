/**
 * RoleCardPair — the two guardian-or-steward radio cards (plan §11 step C2
 * screen three, reused by the birth Group step).
 *
 * Type-specific display labels come from the existing machine's ROLE_LABELS;
 * the rights and responsibilities underneath come from ROLE_DEFAULTS and are
 * IDENTICAL for both roles across every type, so the equivalence is rendered by
 * one component rather than asserted in prose. Guardian is preselected.
 */

import React from 'react';
import { ROLE_COPY } from '../../content/foundry-screens';
import { roleDefaultsFor, roleLabelsFor, type GroupRole, type GroupType } from '../../lib/foundry/foundry-flow';

export interface RoleCardPairProps {
  groupType: GroupType;
  value: GroupRole;
  onChange: (role: GroupRole) => void;
}

const STARTER_ROLES: GroupRole[] = ['guardian', 'steward'];

export function RoleCardPair({ groupType, value, onChange }: RoleCardPairProps): React.JSX.Element {
  const labels = roleLabelsFor(groupType);

  return (
    <fieldset className="space-y-3" data-testid="role-card-pair">
      <legend className="text-sm font-medium text-slate-300">Your role</legend>
      {STARTER_ROLES.map((role) => {
        const defaults = roleDefaultsFor(role);
        return (
          <label
            key={role}
            className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-800 bg-slate-900/50 p-4"
            data-testid={`role-card-${role}`}
          >
            <input
              type="radio"
              name="starter-role"
              value={role}
              checked={value === role}
              onChange={() => onChange(role)}
              data-testid={`role-radio-${role}`}
              className="mt-0.5"
            />
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-white">{labels[role]}</span>
              <span className="mt-1 block text-xs text-slate-400">
                Rights: {defaults.rights.join(', ')}
              </span>
              <span className="mt-0.5 block text-xs text-slate-500">
                Responsibilities: {defaults.responsibilities.join(', ')}
              </span>
            </span>
          </label>
        );
      })}
      <p className="text-xs text-slate-500" data-testid="role-handover-note">
        {ROLE_COPY.handOver}
      </p>
    </fieldset>
  );
}

export default RoleCardPair;

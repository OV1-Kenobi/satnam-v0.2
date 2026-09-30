/**
 * MemberRowEditor — member rows of pubkey plus role (plan §11 step C2 screen
 * four, reused by the birth Group step).
 *
 * One place to enforce the 64-hex and four-role validation and the fifty-per-call
 * cap. The cap line and the invited-until-consent text come from the content
 * module so they cannot drift from the copy the founder proofreads.
 */

import React from 'react';
import { MEMBERS_COPY } from '../../content/foundry-screens';
import {
  MEMBER_ROW_CAP,
  validateMemberRow,
  type GroupRole,
  type MemberRow,
} from '../../lib/foundry/foundry-flow';

export interface MemberRowEditorProps {
  rows: MemberRow[];
  onChange: (rows: MemberRow[]) => void;
}

const ROLES: GroupRole[] = ['guardian', 'steward', 'adult', 'offspring'];

export function MemberRowEditor({ rows, onChange }: MemberRowEditorProps): React.JSX.Element {
  const update = (index: number, patch: Partial<MemberRow>): void => {
    onChange(rows.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  };

  const remove = (index: number): void => {
    onChange(rows.filter((_, i) => i !== index));
  };

  const add = (): void => {
    if (rows.length >= MEMBER_ROW_CAP) return;
    onChange([...rows, { pubkey: '', role: 'adult' }]);
  };

  return (
    <section className="space-y-3" data-testid="member-row-editor">
      <p className="text-xs text-slate-400" data-testid="invited-until-consent">
        {MEMBERS_COPY.invitedUntilConsent}
      </p>

      {rows.map((row, index) => {
        const errors = row.pubkey || row.role ? validateMemberRow(row) : [];
        return (
          <div key={index} className="flex items-start gap-2" data-testid={`member-row-${index}`}>
            <div className="flex-1">
              <input
                type="text"
                value={row.pubkey}
                onChange={(e) => update(index, { pubkey: e.target.value.trim() })}
                placeholder="64-hex member pubkey"
                aria-label={`Member ${index + 1} pubkey`}
                autoComplete="off"
                spellCheck={false}
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white placeholder-slate-600 focus:border-bitcoin-500 focus:outline-none"
              />
              {errors.length > 0 && (
                <p className="mt-1 text-[11px] text-red-400" data-testid={`member-row-${index}-error`}>
                  {errors.join('; ')}
                </p>
              )}
            </div>
            <select
              value={row.role}
              onChange={(e) => update(index, { role: e.target.value as GroupRole })}
              aria-label={`Member ${index + 1} role`}
              className="rounded-lg border border-slate-700 bg-slate-900 px-2 py-2 text-xs text-white focus:border-bitcoin-500 focus:outline-none"
            >
              {ROLES.map((role) => (
                <option key={role} value={role}>
                  {role}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => remove(index)}
              className="px-2 py-2 text-xs text-slate-500 underline hover:text-slate-300"
            >
              Remove
            </button>
          </div>
        );
      })}

      <button
        type="button"
        onClick={add}
        disabled={rows.length >= MEMBER_ROW_CAP}
        data-testid="add-another-member"
        className="text-xs text-bitcoin-400 underline disabled:cursor-not-allowed disabled:opacity-50"
      >
        {MEMBERS_COPY.addAnother}
      </button>
      <p className="text-[11px] text-slate-500" data-testid="member-cap-line">
        {MEMBERS_COPY.capLine}
      </p>
    </section>
  );
}

export default MemberRowEditor;

/**
 * @module foundry/foundry-flow
 * @description WP-CLAIM-FOUNDRY-BUILD (plan 29-plan-claim-foundry-ui) — the thin
 * adapter over the preserved `src/lib/groups/onboarding.ts` state machine.
 *
 * The machine needs NO edit for this package, and this adapter exists precisely
 * so it stays byte-identical: it maps the five group types to the existing
 * ROLE_LABELS/ROLE_DEFAULTS, exposes the six Foundry screens as an ordered list,
 * re-exposes `canAdvanceFromCharter` and `validateAgentGuardrails` unchanged, and
 * adds the two things the machine does not have — a member-row validator
 * enforcing 64-hex plus the four-role set with the fifty-per-call cap, and the
 * role-assignment mapping statement rendered in the review screen's quiet
 * details line.
 *
 * CONVERGENCE (plan §7): the only transport is a NIP-98 signed POST to
 * REGISTER_IDENTITY_PATH (see foundryActionTarget). No database client, no table
 * write.
 */

import {
  ROLE_DEFAULTS,
  ROLE_LABELS,
  canAdvanceFromCharter,
  initialOnboardingState,
  validateAgentGuardrails,
  type GroupRole,
  type GroupType,
  type OnboardingState,
} from '../groups/onboarding';
import { REGISTER_IDENTITY_PATH } from '../claim/claim-path';
import { ROLE_ASSIGNMENT_MAPPING_TEXT } from '../../content/foundry-screens';

export { canAdvanceFromCharter, initialOnboardingState, validateAgentGuardrails };
export type { GroupRole, GroupType, OnboardingState };

/** Reviewer-facing statement of the role-assignment mapping (one source of copy). */
export const ROLE_ASSIGNMENT_MAPPING = ROLE_ASSIGNMENT_MAPPING_TEXT;

export type FoundryScreenId = 'start' | 'charter' | 'role' | 'members' | 'helpers' | 'review';

export interface FoundryScreen {
  id: FoundryScreenId;
  title: string;
}

/** The six Foundry screens, ordered. */
export const FOUNDRY_SCREENS: readonly FoundryScreen[] = [
  { id: 'start', title: 'Start' },
  { id: 'charter', title: 'Charter' },
  { id: 'role', title: 'Your role' },
  { id: 'members', title: 'Members' },
  { id: 'helpers', title: 'Helpers' },
  { id: 'review', title: 'Review and create' },
] as const;

/** The two primary types lead; team/club/event sit behind `More`. */
export const PRIMARY_GROUP_TYPES: readonly GroupType[] = ['family', 'business'] as const;
export const MORE_GROUP_TYPES: readonly GroupType[] = ['team', 'club', 'event'] as const;

/** Type labels come from the machine — no duplicate vocabulary. */
export function roleLabelsFor(type: GroupType): Record<GroupRole, string> {
  return ROLE_LABELS[type];
}

export function roleDefaultsFor(role: GroupRole): { rights: string[]; responsibilities: string[] } {
  return ROLE_DEFAULTS[role];
}

// ---------------------------------------------------------------------------
// Member-row validation (64-hex + four roles + fifty-per-call cap)
// ---------------------------------------------------------------------------

export const MEMBER_ROW_CAP = 50;

export interface MemberRow {
  pubkey: string;
  role: GroupRole;
}

const HEX64 = /^[0-9a-f]{64}$/;

/** Validate one row. Returns the same message shapes the server emits. */
export function validateMemberRow(row: MemberRow): string[] {
  const errors: string[] = [];
  if (!HEX64.test(row.pubkey)) errors.push('each member needs a valid 64-hex pubkey');
  if (!['guardian', 'steward', 'adult', 'offspring'].includes(row.role)) {
    errors.push('member roles must be guardian/steward/adult/offspring');
  }
  return errors;
}

/** Validate the whole batch, including the fifty-per-call cap. */
export function validateMemberRows(rows: MemberRow[]): string[] {
  const errors: string[] = [];
  if (rows.length > MEMBER_ROW_CAP) {
    errors.push(`no more than ${MEMBER_ROW_CAP} members may be added in one call`);
  }
  for (const row of rows) {
    for (const error of validateMemberRow(row)) {
      if (!errors.includes(error)) errors.push(error);
    }
  }
  return errors;
}

// ---------------------------------------------------------------------------
// The two server actions this flow names — every screen names its action
// ---------------------------------------------------------------------------

export type FoundryAction = 'group_create' | 'agent_deploy';

/** The preserved writer route for a Foundry action. */
export function foundryActionTarget(origin: string): string {
  return `${origin}${REGISTER_IDENTITY_PATH}`;
}

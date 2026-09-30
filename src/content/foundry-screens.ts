/**
 * @module content/foundry-screens
 * @description WP-CLAIM-FOUNDRY-BUILD (plan 29-plan-claim-foundry-ui, §9) —
 * Family Foundry screen copy (screens one through six).
 *
 * Carried VERBATIM from the design note's recommended copy where the design note
 * gives recommended text; the remaining lines are the design's own screen
 * descriptions rendered as user-facing copy. Repository convention keeps
 * founder-facing strings in a content module so proofreading has one source.
 *
 * PROPOSED COPY — founder proofreads before release.
 */

export const FOUNDRY_SCREENS_TITLE = 'Family Foundry';

/** Screen 1 — Start. */
export const START_COPY = {
  family: 'Create a shared home for your people.',
  business: 'Create a shared home for your crew.',
  moreLink: 'More',
} as const;

/** Screen 2 — Charter. */
export const CHARTER_COPY = {
  rule: 'Between 3 and 2000 characters.',
  familyHelper: 'Write who this home is for in one or two sentences.',
  businessHelper: 'Write what this crew is responsible for in one or two sentences.',
} as const;

/** Screen 3 — Your role. */
export const ROLE_COPY = {
  handOver:
    'You can hand stewardship over later. Guardian and Steward share the same rights; only the display name changes.',
} as const;

/** Screen 4 — Members. */
export const MEMBERS_COPY = {
  /** Verbatim from the plan (§9). */
  invitedUntilConsent:
    'People you add start as invited. Each person approves with their own key before they count as a member. Guardians and stewards cannot deploy helpers until they have approved.',
  capLine: 'You can add up to fifty people at once.',
  addAnother: 'Add another member',
} as const;

/** Screen 5 — Helpers. */
export const HELPERS_COPY = {
  /** Verbatim from the design note (least-privilege helper text). */
  leastPrivilege:
    'Helpers start with the smallest powers that work. They cannot invite people, create other helpers, change spending rules, or rotate keys unless you change that later.',
  skip: 'Skip',
  expiryNote: 'Expiry defaults to one year and cannot exceed ten years.',
} as const;

/** Screen 6 — Review and create. */
export const REVIEW_COPY = {
  title: 'Review and create',
  invitedNote: 'Provisioned members still need to approve with their own key.',
  helpersNote: 'Helpers are deployed after the group is created.',
} as const;

/**
 * Role-assignment mapping, stated on screen in a quiet details line so support
 * and audit share one vocabulary (design note, verbatim intent).
 */
export const ROLE_ASSIGNMENT_MAPPING_TEXT =
  'Role assignment: the creator row in group_members becomes active with the chosen guardian or steward role; provisioned rows in group_members become invited with the picked role and the inviter recorded; agent rows in agent_profiles carry group id plus agent pubkey plus name plus creator; spend rows in agent_spend_policies carry the three limits plus allowed kinds plus rails plus mints plus expiry; delegation rows in agent_delegation_constraints deny invite plus create plus policy-modify plus key-rotate with max depth one unless a later authorized change alters them.';

export const QUIET_DETAILS_LABEL = 'Details';

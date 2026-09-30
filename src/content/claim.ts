/**
 * @module content/claim
 * @description WP-CLAIM-FOUNDRY-BUILD (plan 29-plan-claim-foundry-ui, §9) —
 * Claim Your Name copy.
 *
 * Repository convention: all founder-facing strings live in content modules so
 * proofreading has a single source. The choice-screen heading, explainer, card
 * titles and bodies, the switch line, and the convergence promise are carried
 * VERBATIM from the design note's recommended copy
 * (planning/2026/09-september/28-plan-n424-mfa-lnbits-removal/wp-claim-foundry-design.md).
 * The advanced-link copy, the multisig copy, the cross-domain note, and the
 * dry/live labels are new and honest per founder decisions 1, 2 and 4.
 *
 * PROPOSED COPY — founder proofreads before release.
 */

/** Heading copy (design note: "Recommended heading copy is …"). */
export const CLAIM_HEADING = 'Claim your name';

/** Explainer copy (design note, verbatim). */
export const CLAIM_EXPLAINER =
  'Your name becomes your Nostr address. Both paths give you the same address and the same ownership record. The difference is who does the steps.';

/** Manual card (design note, verbatim). The manual path LEADS — decision 1. */
export const MANUAL_CARD = {
  title: 'Do it myself, step by step',
  body: 'You type your name, you check it is free, and you press register. Your vault signs each step. Best when you want full control or you are claiming one personal name.',
} as const;

/** Bot-Mother card (design note, verbatim) — revealed only via `Advanced`. */
export const BOT_MOTHER_CARD = {
  title: 'Let Bot-Mother birth it for me',
  body: 'Bot-Mother creates the name, the group if you need one, and any helper agents, then asks you to approve each result. Your vault still signs the approval. Best when you are setting up a family or a business with members and helpers.',
} as const;

/** Switch line under the cards (design note, verbatim). */
export const SWITCH_LINE =
  'You can switch paths before anything is written. Nothing is created until you approve.';

/** Convergence promise (design note, verbatim), rendered unconditionally. */
export const CONVERGENCE_PROMISE =
  'Both paths write to the same directory through the same checks. A name birthed by Bot-Mother and a name you register yourself cannot collide or split into two records.';

// ---------------------------------------------------------------------------
// Advanced-link treatment — decision 1, honest about the pending live demo
// ---------------------------------------------------------------------------

export const ADVANCED_LINK_LABEL = 'Advanced';
export const PENDING_PILL = 'Pending live demo';
export const PENDING_STATUS =
  'Bot-Mother birth has not had its first live demo yet. You can walk through the steps and see exactly what it will do; the live buttons stay switched off until that demo passes.';

/**
 * Which condition governs when the demo passes (plan verdict item (b) precision
 * point, recorded so the surface cannot later be enabled by the wrong thing):
 * the demo gate is the founder's "until its first live demo passes"; the
 * live-enrollment authorization is the separate, per-occurrence founder gate.
 * BOTH must be satisfied before a birth write becomes reachable.
 */
export const LIVE_GATE_NOTE =
  'Both the first live demo and the live-enrollment authorization are required before birth writes turn on.';

// ---------------------------------------------------------------------------
// Single-user two-of-two opt-in — decision 2 amendment
// Security Condition 3 + Condition 6: intent recorded, NOT protection in force.
// ---------------------------------------------------------------------------

export const MULTISIG_TITLE = 'Add single-user multi-signature to this name (optional)';

export const MULTISIG_BODY =
  'Two of two must sign. Share A stays on this device. Share B is sealed to a tag you tap.';

export const MULTISIG_CUSTODY =
  'Your PIN never leaves this device. It protects taps and restores on this device only.';

/**
 * The honest state line. Both shares sit on one device until a tag is bound, so
 * this is recorded intent, not multi-factor protection in force. No MVP copy may
 * use words implying two-device or two-factor protection.
 */
export const MULTISIG_INTENT_STATUS =
  'Intent recorded — not protection in force yet. Until Share B is sealed to a tag you tap, both shares sit on this device.';

/** `Approve taps until <date>` — the delegated-tap alternative to sharing anything. */
export function delegatedTapActionLabel(dateIso: string): string {
  return `Approve taps until ${dateIso}`;
}

/** The declared, complete set of interactive affordances the opt-in may render. */
export const MULTISIG_OPT_IN_AFFORDANCES = ['record_intent', 'approve_taps'] as const;

// ---------------------------------------------------------------------------
// Cross-domain block — decision 4
// ---------------------------------------------------------------------------

export const CROSS_DOMAIN_NOTE =
  'Names that repeat across different categories are blocked for now. The directory check and the NIP-05 resolver cannot tell them apart yet.';

/** The resolved domain line is static and non-interactive. */
export const DOMAIN_LINE_LABEL = 'Your address';

// ---------------------------------------------------------------------------
// Birth step names
// ---------------------------------------------------------------------------

export const BIRTH_STEP_LABELS = {
  name: 'Name',
  group: 'Group',
  agents: 'Agents',
  claim: 'Claim',
} as const;

export const BIRTH_STEP_TITLES = {
  name: 'Step 1 — Name',
  group: 'Step 2 — Group',
  agents: 'Step 3 — Agents',
  claim: 'Step 4 — Claim',
} as const;

export const CONFIRMATION_HEADING = 'Identity Registered';
export const CONFIRMATION_GO_TO_DASHBOARD = 'Go to Dashboard';

/** Restates the mode each artifact was created in, so a mixed session is visible. */
export function modeRestatement(mode: 'dry' | 'live'): string {
  return mode === 'dry'
    ? 'This walkthrough ran in Dry run. Nothing was written.'
    : 'This run was in Live mode. The writes above were sent to the shared directory.';
}

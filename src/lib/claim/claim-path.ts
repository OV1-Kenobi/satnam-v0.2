/**
 * @module claim/claim-path
 * @description WP-CLAIM-FOUNDRY-BUILD (plan 29-plan-claim-foundry-ui) — the pure
 * path and step model for the Claim Your Name alternate path.
 *
 * Everything here is deliberately free of DOM, network, and vault access so the
 * branch logic, the write-mode agreement predicate, the dry-preview builder, the
 * birth call ordering, and the single-user two-of-two intent record are all
 * unit-testable without a browser.
 *
 * CONVERGENCE (plan §7): every write this package performs is a NIP-98 signed
 * POST to `/.netlify/functions/register-identity` (REGISTER_IDENTITY_PATH). This
 * module never writes a table and never constructs a database client.
 *
 * FAIL-CLOSED AUTHORIZATION: LIVE_ENROLLMENT_AUTHORIZED is a constant `false`.
 * It is not read from the environment, has no setter, and cannot be flipped by a
 * production-facing parameter. The manual NIP-05 registration write is a
 * separate, already-shipped capability and is named separately.
 */

// ---------------------------------------------------------------------------
// Constants — endpoints, labels, modes
// ---------------------------------------------------------------------------

/** The one preserved writer route every write in this package travels through. */
export const REGISTER_IDENTITY_PATH = '/.netlify/functions/register-identity';

/** The public, unauthenticated availability endpoint (a GET; no write). */
export const CHECK_USERNAME_PATH = '/.netlify/functions/check-username';

/**
 * Live-enrollment authorization for the Bot-Mother birth path and the bot
 * authority writes. FAIL-CLOSED by construction: a module constant, never an
 * environment flag, never a function argument that shipped UI can set.
 *
 * Plan §8: with this false, the birth pills render
 * `Live (locked — enrollment pending)`, submit is disabled, and the reason is
 * shown. That is an authorization gate, not a stub.
 */
export const LIVE_ENROLLMENT_AUTHORIZED = false;

/**
 * SECURITY — plan-level verdict Condition 10 (finding SEC-CF-PLAN-10).
 *
 * The named migration-application gate for this package's authority writes.
 * Migrations 010 and 011 are present at master as FILES but each still carries
 * the header `DRAFT FOR REVIEW ONLY — DO NOT APPLY — DO NOT PROMOTE WITHOUT
 * FOUNDER GATE`, and nothing in this package applies them. Until the founder
 * confirms application in the target environment AND those draft headers are
 * resolved, no live call to `bot_bind`, `bot_delegate`, or `bot_approval_policy`
 * may be made: this constant is `false`, is not environment-derived, and has no
 * setter.
 *
 * This is a SEPARATE gate from LIVE_ENROLLMENT_AUTHORIZED above. Both must be
 * satisfied before a bot authority write is reachable; neither substitutes for
 * the other. Fail-closed: a test asserts this stays false and that no test or
 * configuration pretends the 010/011 tables are live.
 */
export const BOT_ACTIONS_MIGRATION_APPLICATION_CONFIRMED = false;

/**
 * The manual NIP-05 registration write already ships today (AuthPage
 * `handleRegister`), so its live position is authorized. This is NOT the
 * enrollment gate above and must never be used to authorize a birth/bot write.
 */
export const MANUAL_REGISTER_LIVE_AUTHORIZED = true;

/**
 * The preserved group/agent actions (`group_create`, `agent_deploy`) already
 * ship today through the onboarding machine, so the Foundry flow's live position
 * is authorized. This is NOT the enrollment gate above and must never be used to
 * authorize a Bot-Mother birth or a bot-authority write.
 */
export const PRESERVED_GROUP_ACTIONS_LIVE_AUTHORIZED = true;

export const DRY_BANNER = 'Nothing was written.';
export const DRY_BUTTON_LABEL = 'Try this step — no writing';
export const DRY_BADGE = 'Dry';
export const CONFIRM_CHECKBOX_LABEL = 'I understand this writes to the shared directory.';
export const PILL_DRY = 'Dry run';
export const PILL_LIVE = 'Live';
export const PILL_LIVE_LOCKED = 'Live (locked — enrollment pending)';

/** The writing verb per action — the live button label is derived from this. */
export const WRITING_VERBS = {
  register: 'Register name',
  group_create: 'Create group',
  agent_deploy: 'Deploy agent',
  bot_bind: 'Bind bot',
  // Plan §11 step D1: each of the panel's sections has its own writing verb, and
  // a delegation or a policy is not a group creation or an agent deployment.
  bot_delegate: 'Delegate authority',
  bot_approval_policy: 'Set approval policy',
} as const;

export type WritingAction = keyof typeof WRITING_VERBS;

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type ClaimPath = 'manual' | 'bot_mother';
export type WriteMode = 'dry' | 'live';
export type BirthStepId = 'name' | 'group' | 'agents' | 'claim';

export interface BirthIntent {
  group: boolean;
  agents: boolean;
}

// ---------------------------------------------------------------------------
// Step ordering — decision 2 (solo auto-skip) and decision 3 (claim last)
// ---------------------------------------------------------------------------

/**
 * Decision 3: `claim` is appended unconditionally, and only after any `group`
 * and `agents` steps, so a failed group or helper step never leaves an orphaned
 * name tied to an incomplete setup.
 */
export function birthStepOrder(intent: BirthIntent): BirthStepId[] {
  const steps: BirthStepId[] = ['name'];
  if (intent.group) steps.push('group');
  if (intent.agents) steps.push('agents');
  steps.push('claim');
  return steps;
}

/** Decision 2: a solo personal name skips group and helper steps entirely. */
export function isSoloAutoSkip(intent: BirthIntent): boolean {
  return !intent.group && !intent.agents;
}

// ---------------------------------------------------------------------------
// Write-mode agreement — decision 7 (pill + verb + confirm must agree)
// ---------------------------------------------------------------------------

export interface GateAgreementInput {
  mode: WriteMode;
  pillLabel: string;
  writingVerb: string;
  confirmed: boolean;
  liveAuthorized: boolean;
}

export interface GateAgreement {
  pillAgrees: boolean;
  verbAgrees: boolean;
  confirmOk: boolean;
  canSubmit: boolean;
}

/**
 * The submit-agreement predicate, exported pure so a test can falsify it
 * directly.
 *
 * Security Condition 3: the live button label is RENDERED BY ModeGate from
 * `writingVerb`, so verb agreement is a property of the component rather than of
 * each call site. What remains falsifiable is that a non-empty writing verb
 * exists for a live write, the pill label matches the mode, and — in live mode
 * only — the confirm checkbox is checked AND the write is authorized.
 */
export function gateAgreement(input: GateAgreementInput): GateAgreement {
  const pillAgrees = input.pillLabel === (input.mode === 'live' ? PILL_LIVE : PILL_DRY);
  const verbAgrees = input.mode === 'dry' ? true : input.writingVerb.trim().length > 0;
  const confirmOk = input.mode === 'dry' ? true : input.confirmed && input.liveAuthorized;
  return {
    pillAgrees,
    verbAgrees,
    confirmOk,
    canSubmit: pillAgrees && verbAgrees && confirmOk,
  };
}

/** The pill label for a mode, including the fail-closed locked state. */
export function pillLabelFor(mode: WriteMode, liveAuthorized: boolean): string {
  if (mode === 'dry') return PILL_DRY;
  return liveAuthorized ? PILL_LIVE : PILL_LIVE_LOCKED;
}

// ---------------------------------------------------------------------------
// Dry preview — decision 7 / §8 / §20 item 1 Option A
// ---------------------------------------------------------------------------

export interface DryPreview {
  /** The exact action name live mode would send. */
  action: string;
  /** The exact target URL live mode would post to. */
  url: string;
  /** The exact request body bytes live mode would sign, serialized. */
  bodyJson: string;
  /** Always the literal `Dry` badge, rendered on preview facts only. */
  badge: typeof DRY_BADGE;
  /** Always true: a dry preview posts nothing. */
  posted: false;
}

/**
 * Build the dry preview for a write. It performs no network call and fabricates
 * no identifier: the caller has already run real validation, the real public
 * availability call, and real local NIP-98 construction.
 *
 * SECURITY (plan verdict §9, item 1): the preview deliberately carries ONLY the
 * action, the URL, and the body. It NEVER carries request headers, and in
 * particular never the NIP-98 `Authorization` value. There is no field for it.
 */
export function buildDryPreview(input: {
  action: string;
  body: Record<string, unknown>;
  origin?: string;
}): DryPreview {
  const base = input.origin ?? (typeof window !== 'undefined' ? window.location.origin : '');
  return {
    action: input.action,
    url: `${base}${REGISTER_IDENTITY_PATH}`,
    bodyJson: JSON.stringify(input.body),
    badge: DRY_BADGE,
    posted: false,
  };
}

// ---------------------------------------------------------------------------
// Birth call planning and ordering execution — decisions 2 and 3
// ---------------------------------------------------------------------------

export type BirthAction = 'group_create' | 'agent_deploy' | 'register';

export interface BirthCall {
  step: BirthStepId;
  action: BirthAction;
  body: Record<string, unknown>;
  label: string;
}

export interface BirthRunResult {
  ok: boolean;
  /** Successful calls, in the order they completed. */
  completed: BirthCall[];
  /** Index into the plan of the call that failed, or null when all succeeded. */
  failedIndex: number | null;
  /** The single call `Resume` must re-issue, or null when there is nothing to resume. */
  resume: BirthCall | null;
}

export interface BirthPlanInput {
  intent: BirthIntent;
  name: { username: string; domain: string; lud16?: string };
  group?: { charter: string; role: string; members: Array<{ pubkey: string; role: string }> };
  helpers?: Array<{ agent_pubkey: string; name: string; spend_policy: Record<string, unknown> }>;
}

/**
 * Decision 3 in code: group first, then one `agent_deploy` per helper, then
 * `register` last. A solo run yields exactly one `register` call.
 */
export function buildBirthCalls(input: BirthPlanInput): BirthCall[] {
  const calls: BirthCall[] = [];

  if (input.intent.group) {
    calls.push({
      step: 'group',
      action: 'group_create',
      label: WRITING_VERBS.group_create,
      body: {
        action: 'group_create',
        charter: input.group?.charter ?? '',
        role: input.group?.role ?? 'guardian',
        members: input.group?.members ?? [],
      },
    });
  }

  if (input.intent.agents) {
    for (const helper of input.helpers ?? []) {
      calls.push({
        step: 'agents',
        action: 'agent_deploy',
        label: WRITING_VERBS.agent_deploy,
        body: {
          action: 'agent_deploy',
          agent_pubkey: helper.agent_pubkey,
          name: helper.name,
          spend_policy: helper.spend_policy,
        },
      });
    }
  }

  calls.push({
    step: 'claim',
    action: 'register',
    label: WRITING_VERBS.register,
    body: {
      action: 'register',
      username: input.name.username,
      domain: input.name.domain,
      ...(input.name.lud16 ? { lud16: input.name.lud16 } : {}),
    },
  });

  return calls;
}

/**
 * Execute the planned calls in order. On the first failure it stops, preserves
 * the completed prefix, and reports `resume` scoped to the failed call only — so
 * a person retries the failed call and never re-claims an already-claimed name.
 *
 * `send` is the injected transport. In the shipping UI it is the NIP-98 signed
 * POST to REGISTER_IDENTITY_PATH; in a unit test it is a recorder, which is how
 * the ordering proof avoids the (fail-closed) live-enrollment gate.
 */
export async function runBirthSequence(params: {
  plan: BirthCall[];
  send: (call: BirthCall) => Promise<void>;
}): Promise<BirthRunResult> {
  const completed: BirthCall[] = [];
  for (let i = 0; i < params.plan.length; i += 1) {
    const call = params.plan[i];
    if (!call) continue;
    try {
      await params.send(call);
      completed.push(call);
    } catch {
      return { ok: false, completed, failedIndex: i, resume: call };
    }
  }
  return { ok: true, completed, failedIndex: null, resume: null };
}

// ---------------------------------------------------------------------------
// Single-user two-of-two — decision 2 amendment, RV1 fail-closed resolution
// ---------------------------------------------------------------------------

/**
 * RV1 RESOLUTION (named decision, recorded per LRN-2026-153).
 *
 * The plan offered a fail-closed branch for the case where the local FROST path
 * cannot produce a relay-free two-of-two. Reading the actual seam resolves the
 * question against the happy path:
 *
 *   - `runTrustedDealerCreation` (src/lib/frost/ceremony.ts:309-314) throws when
 *     `threshold < 2` and when `participants.length < threshold`. A single-owner
 *     two-of-two has one participant against threshold 2, so it is refused.
 *   - `FrostClient.createGroup` (src/lib/frost/client.ts:118-139) additionally
 *     announces over a relay (`initiateDkg`) and delivers shares over NIP-44 DMs
 *     (`deliverShareInvitation`) — both network egress, which this package forbids.
 *
 * Therefore the local path CANNOT produce a relay-free single-user two-of-two,
 * and the fail-closed branch governs: the opt-in records INTENT ONLY and never
 * fabricates a share, a share id, or a signature. Both shares would sit on one
 * device until a tag is bound, which is why no copy may present this as
 * protection in force (Security Condition 3 and Condition 6).
 */
export const TWO_OF_TWO_RV_RESOLUTION =
  'Local FROST trusted-dealer creation refuses a single-participant threshold-2 group ' +
  '(ceremony.ts:309-314) and would require relay + DM egress (client.ts:118-139); ' +
  'the relay-free two-of-two is therefore not producible and the opt-in records intent only.';

export type TwoOfTwoStatus = 'intent_recorded';

export interface TwoOfTwoIntentRecord {
  status: TwoOfTwoStatus;
  /** Share B is not tag-bound yet — reported as unbound, never as active. */
  secondShare: 'unbound_awaiting_tag';
  /** The share ceremony is pending. */
  ceremony: 'pending';
  /**
   * Always false: an unbound on-device two-of-two is recorded intent, NOT
   * multi-factor protection in force.
   */
  protectionInForce: false;
  /** Always null — no share material exists in this package. */
  share: null;
  /** Always null — no share identifier is fabricated. */
  shareId: null;
  /** Always null — no signature is fabricated. */
  signature: null;
  reason: string;
}

/** Record the two-of-two opt-in as intent only. Never mints any share material. */
export function recordTwoOfTwoIntent(): TwoOfTwoIntentRecord {
  return {
    status: 'intent_recorded',
    secondShare: 'unbound_awaiting_tag',
    ceremony: 'pending',
    protectionInForce: false,
    share: null,
    shareId: null,
    signature: null,
    reason: TWO_OF_TWO_RV_RESOLUTION,
  };
}

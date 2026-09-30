/**
 * BotMotherBirthSequence — the numbered birth sequence (plan §11 step A3).
 *
 * One orchestrator owns call order, which is what makes name-last correctness
 * provable: the build plan is produced by `buildBirthCalls` (group → each helper
 * → register) and executed by `runBirthSequence`, which stops at the first
 * failure, preserves the completed prefix, and offers `Resume` scoped to the
 * failed call only.
 *
 * The step list is produced by `birthStepOrder`: a solo personal name skips the
 * group and agents steps entirely (decision 2) and renders no section for them.
 *
 * The transport is injected so the ordering proofs can be driven at unit level
 * without touching the fail-closed live-enrollment gate (plan verdict
 * Condition 5). The shipping UI injects the NIP-98 signed POST.
 */

import React, { useMemo, useState } from 'react';
import {
  BIRTH_STEP_LABELS,
  BIRTH_STEP_TITLES,
} from '../../content/claim';
import {
  birthStepOrder,
  buildBirthCalls,
  isSoloAutoSkip,
  LIVE_ENROLLMENT_AUTHORIZED,
  pillLabelFor,
  runBirthSequence,
  WRITING_VERBS,
  type BirthCall,
  type BirthIntent,
  type BirthPlanInput,
  type BirthRunResult,
  type WriteMode,
} from '../../lib/claim/claim-path';
import { ModeGate } from './ModeGate';

export interface BotMotherBirthSequenceProps {
  intent: BirthIntent;
  mode: WriteMode;
  onModeChange: (mode: WriteMode) => void;
  planInput: BirthPlanInput;
  send: (call: BirthCall) => Promise<void>;
  onComplete?: (result: BirthRunResult) => void;
  /** Secondary affordance: the bot binding entry (plan §11 step A3). */
  renderBindingEntry?: React.ReactNode;
}

export function BotMotherBirthSequence({
  intent,
  mode,
  onModeChange,
  planInput,
  send,
  onComplete,
  renderBindingEntry,
}: BotMotherBirthSequenceProps): React.JSX.Element {
  // SECURITY (plan verdict Condition 5): the enrollment gate is read from the
  // fail-closed module constant, NOT from a prop. There is deliberately no
  // `liveAuthorized` prop and no setter, so no call site, environment flag, or
  // export can open this gate. Ordering proofs drive the pure orchestrator.
  const liveAuthorized = LIVE_ENROLLMENT_AUTHORIZED;
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [run, setRun] = useState<BirthRunResult | null>(null);

  const steps = useMemo(() => birthStepOrder(intent), [intent]);
  const plan = useMemo(() => buildBirthCalls({ ...planInput, intent }), [planInput, intent]);
  const solo = isSoloAutoSkip(intent);

  const handleSubmit = async (): Promise<void> => {
    setBusy(true);
    try {
      const result = await runBirthSequence({ plan, send });
      setRun(result);
      onComplete?.(result);
    } finally {
      setBusy(false);
    }
  };

  const completedCount = run?.completed.length ?? 0;

  return (
    <section className="space-y-4" data-testid="birth-sequence">
      <ol className="space-y-2" data-testid="birth-steps">
        {steps.map((step, index) => (
          <li
            key={step}
            className="flex items-center gap-2 text-xs text-slate-400"
            data-testid={`birth-step-${step}`}
          >
            <span className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-slate-700 text-[10px]">
              {index + 1}
            </span>
            <span className={index < completedCount ? 'text-emerald-400' : ''}>
              {BIRTH_STEP_TITLES[step]}
            </span>
          </li>
        ))}
      </ol>

      {solo && (
        <p className="text-xs text-slate-500" data-testid="solo-autoskip-note">
          A solo personal name skips the group and helper steps.
        </p>
      )}

      {intent.group && (
        <p className="text-xs text-slate-500" data-testid="birth-group-section">
          {BIRTH_STEP_LABELS.group}: the group is created before anything else is written.
        </p>
      )}
      {intent.agents && (
        <p className="text-xs text-slate-500" data-testid="birth-agents-section">
          {BIRTH_STEP_LABELS.agents}: each helper is deployed after the group.
        </p>
      )}

      <ModeGate
        mode={mode}
        pillLabel={pillLabelFor(mode, liveAuthorized)}
        writingVerb={WRITING_VERBS.register}
        confirmed={confirmed}
        onConfirmedChange={setConfirmed}
        liveAuthorized={liveAuthorized}
        busy={busy}
        onSubmit={() => {
          void handleSubmit();
        }}
      >
        <div className="space-y-1 text-xs text-slate-400">
          {plan.map((call, index) => (
            <p key={`${call.action}-${index}`} data-testid={`dry-call-${index}`}>
              {call.action} → {BIRTH_STEP_LABELS[call.step]}
            </p>
          ))}
        </div>
      </ModeGate>

      <button
        type="button"
        onClick={() => onModeChange(mode === 'dry' ? 'live' : 'dry')}
        data-testid="birth-mode-toggle"
        className="text-xs text-slate-500 underline hover:text-slate-300"
      >
        Switch to {mode === 'dry' ? 'live' : 'dry'} mode
      </button>

      {run && !run.ok && (
        <div className="rounded-lg border border-amber-800/40 bg-amber-950/20 p-3" role="alert">
          <p className="text-xs text-amber-200" data-testid="birth-failure">
            Stopped at {run.resume?.action ?? 'the failed call'}. The steps already completed are kept.
          </p>
          <button
            type="button"
            data-testid="birth-resume"
            onClick={() => {
              if (!run.resume) return;
              void (async () => {
                setBusy(true);
                try {
                  await runBirthSequence({ plan: [run.resume!], send });
                  setRun({ ok: true, completed: [...run.completed, run.resume!], failedIndex: null, resume: null });
                } catch {
                  /* stays failed; Resume remains scoped to this call */
                } finally {
                  setBusy(false);
                }
              })();
            }}
            className="mt-2 text-xs text-bitcoin-400 underline"
          >
            Resume only this step
          </button>
        </div>
      )}

      {renderBindingEntry}
    </section>
  );
}

export default BotMotherBirthSequence;

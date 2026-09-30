/**
 * @file claim-no-pin-display.test.ts
 * @description C8 / founder decision 5 — the wrapping PIN is VAULT-ONLY. There
 * is no display, readout, copy, export, share, clipboard, print, or reveal
 * affordance for a PIN anywhere in this package, and no print pathway anywhere
 * in `src/`.
 *
 * Security conditions folded in here:
 *
 *  - Condition 7 (PIN-grep hardening): the keyword set is extended past
 *    show/copy/display/export/print/reveal to the clipboard, `writeText` and
 *    `navigator.share` channels, the opt-in module's COMPLETE affordance set is
 *    asserted positively so a new control cannot be added silently, and the
 *    PIN-shaped digit-run check is scoped away from the rendered date (that
 *    half lives in `claim-multisig-optin.test.tsx`, which owns the rendered
 *    surface — the `Approve taps until <date>` label legitimately carries a
 *    4-digit year).
 *
 *  - Condition 4 (decision 6's absence posture): no revoke affordance is
 *    rendered from the new components. `revoked` remains legitimate STATUS
 *    vocabulary — the panel must say that a revoked binding stops signing — so
 *    the assertion targets controls, handlers and action names rather than the
 *    word, and a positive control proves the negative is not vacuous.
 *
 * ANTI-VACUITY: every file in the swept set must exist and the swept set is
 * asserted non-empty. A source-scanning assertion that passes because it scanned
 * nothing is the exact failure mode that makes `scripts/check-invariants.mjs`
 * untrustworthy on this Windows host (`grep`/`find` are absent, so its checks
 * report empty passes), and it is not repeated here.
 */

import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

import { WRITING_VERBS } from '../../src/lib/claim/claim-path';
import { MULTISIG_OPT_IN_AFFORDANCES } from '../../src/content/claim';

const ROOT = process.cwd();

/**
 * Remove comments before scanning. The opt-in module's own doc comment states
 * that there is no "PIN readout, copy, export, share, clipboard, or print
 * affordance" — a naive grep would match that sentence and report a violation
 * that does not exist. Only CODE is evidence here.
 */
function stripComments(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/(^|[^:])\/\/.*$/gm, '$1 ');
}

/** Every module this package creates or edits that could carry an affordance. */
const NEW_SURFACES = [
  'src/lib/claim/claim-path.ts',
  'src/lib/bots/binding-payload.ts',
  'src/lib/foundry/foundry-flow.ts',
  'src/content/claim.ts',
  'src/content/foundry-screens.ts',
  'src/components/claim/ClaimPathChoice.tsx',
  'src/components/claim/BotMotherBirthSequence.tsx',
  'src/components/claim/ModeGate.tsx',
  'src/components/claim/MultisigOptIn.tsx',
  'src/components/claim/ClaimConfirmation.tsx',
  'src/components/claim/ThresholdCountsPanel.tsx',
  'src/components/claim/RoleCardPair.tsx',
  'src/components/claim/MemberRowEditor.tsx',
  'src/components/foundry/FoundryFlow.tsx',
  'src/components/bots/BotBindingPanel.tsx',
  'src/pages/FoundryBuildPage.tsx',
  // Condition 8: the edited AuthPage remains a writer and is in the allow-list,
  // so it is swept too and not silently exempted.
  'src/pages/AuthPage.tsx',
] as const;

const COMPONENT_SURFACES = [
  'src/components/claim/ClaimPathChoice.tsx',
  'src/components/claim/BotMotherBirthSequence.tsx',
  'src/components/claim/ModeGate.tsx',
  'src/components/claim/MultisigOptIn.tsx',
  'src/components/claim/ClaimConfirmation.tsx',
  'src/components/claim/ThresholdCountsPanel.tsx',
  'src/components/claim/RoleCardPair.tsx',
  'src/components/claim/MemberRowEditor.tsx',
  'src/components/foundry/FoundryFlow.tsx',
  'src/components/bots/BotBindingPanel.tsx',
] as const;

/** Read one swept file with its comments removed. */
function readCode(rel: string): string {
  return stripComments(fs.readFileSync(path.join(ROOT, rel), 'utf8'));
}

/** Every .ts/.tsx file under a directory, repo-relative, POSIX separators. */
function walk(dir: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    const rel = `${dir}/${entry.name}`;
    if (entry.isDirectory()) out.push(...walk(rel));
    else if (/\.tsx?$/.test(entry.name)) out.push(rel);
  }
  return out;
}

/** The plan's C8 keyword set. */
const PIN_AFFORDANCE_BASE = /show[ _-]?pin|copy[ _-]?pin|display[ _-]?pin|export[ _-]?pin|print[ _-]?pin|reveal[^"']{0,16}pin/i;

/** Condition 7's hardened set: adds share/readout/getter forms. */
const PIN_AFFORDANCE_HARDENED = /show[ _-]?pin|copy[ _-]?pin|display[ _-]?pin|export[ _-]?pin|print[ _-]?pin|reveal[^"']{0,16}pin|share[ _-]?pin|pin[ _-]?readout|readPin|getPin\b|pinValue|revealPin/i;

/** Condition 7's added channels: a differently-named variable copied to the clipboard is still an affordance. */
const PIN_WRITE_CHANNEL = /clipboard|writeText|navigator\.share|\.share\(/i;

/** C8's print-pathway set. */
const PRINT_PATHWAY = /window\.print|\.print\(\)|@media print|print\.css/;

describe('Decision 5 — the absence proof is not vacuous', () => {
  it('every swept file exists and the swept set is not empty', () => {
    expect(NEW_SURFACES.length).toBe(17);
    expect(COMPONENT_SURFACES.length).toBe(10);
    for (const rel of [...NEW_SURFACES, ...COMPONENT_SURFACES]) {
      expect(fs.existsSync(path.join(ROOT, rel)), `${rel} must exist`).toBe(true);
    }
  });

  it('the repo-wide sweep actually finds files (a walk that returns nothing proves nothing)', () => {
    const all = walk('src');
    expect(all.length).toBeGreaterThan(50);
  });
});

describe('Decision 5 / C8 — no PIN affordance exists', () => {
  it('no PIN show/copy/display/export/print/reveal/share/readout identifier in the package surfaces', () => {
    const offenders: string[] = [];
    for (const rel of NEW_SURFACES) {
      const code = readCode(rel);
      if (PIN_AFFORDANCE_HARDENED.test(code)) offenders.push(rel);
    }
    expect(offenders).toEqual([]);
  });

  it('Condition 7: no clipboard, writeText, or navigator.share channel in the package surfaces', () => {
    const offenders: string[] = [];
    for (const rel of NEW_SURFACES) {
      const code = readCode(rel);
      if (PIN_WRITE_CHANNEL.test(code)) offenders.push(rel);
    }
    expect(offenders).toEqual([]);
  });

  it('the plan C8 keyword grep is empty across all of src/', () => {
    const offenders: string[] = [];
    for (const rel of walk('src')) {
      if (PIN_AFFORDANCE_BASE.test(readCode(rel))) offenders.push(rel);
    }
    expect(offenders).toEqual([]);
  });

  it('the plan C8 print-pathway grep is empty across all of src/', () => {
    const offenders: string[] = [];
    for (const rel of walk('src')) {
      if (PRINT_PATHWAY.test(readCode(rel))) offenders.push(rel);
    }
    expect(offenders).toEqual([]);
  });

  it('no swept module exports a function whose name matches a PIN-readout pattern', () => {
    const offenders: string[] = [];
    for (const rel of NEW_SURFACES) {
      const code = readCode(rel);
      for (const match of code.matchAll(/export\s+(?:async\s+)?function\s+([A-Za-z0-9_]+)/g)) {
        const name = match[1] ?? '';
        if (/pin/i.test(name) || PIN_AFFORDANCE_HARDENED.test(name)) offenders.push(`${rel}:${name}`);
      }
    }
    expect(offenders).toEqual([]);
  });
});

describe('Condition 7 — the opt-in affordance set cannot grow silently', () => {
  it('the declared affordance set is exactly record_intent and approve_taps', () => {
    expect([...MULTISIG_OPT_IN_AFFORDANCES]).toEqual(['record_intent', 'approve_taps']);
  });

  it('the opt-in module renders exactly one checkbox and two buttons, each a declared affordance', () => {
    const code = readCode('src/components/claim/MultisigOptIn.tsx');

    expect((code.match(/<input\b/g) ?? []).length).toBe(1);
    expect((code.match(/type="checkbox"/g) ?? []).length).toBe(1);

    const buttonTestIds = [...code.matchAll(/<button[\s\S]*?data-testid="([^"]+)"/g)].map((m) => m[1]);
    expect(buttonTestIds.length).toBe(2);
    // The two rendered affordances map one-to-one onto the declared set.
    expect(buttonTestIds.sort()).toEqual(['multisig-approve-taps', 'multisig-record-intent']);
    expect(buttonTestIds.length).toBe(MULTISIG_OPT_IN_AFFORDANCES.length);
  });

  it('emits no PIN value: the intent record carries null share, shareId and signature', () => {
    const code = readCode('src/lib/claim/claim-path.ts');
    expect(code).toMatch(/share:\s*null/);
    expect(code).toMatch(/shareId:\s*null/);
    expect(code).toMatch(/signature:\s*null/);
  });
});

describe('Condition 4 / decision 6 — no revoke affordance is rendered', () => {
  it('no revoke control, handler, action name, or testid exists in the new components', () => {
    const offenders: string[] = [];
    for (const rel of COMPONENT_SURFACES) {
      const code = readCode(rel);
      if (/onRevoke|handleRevoke|revokeTag|revokeShare|revokeBinding|revokeSurface|Revoke incomplete/.test(code)) {
        offenders.push(`${rel}:revoke-handler`);
      }
      if (/data-testid="[^"]*revoke/i.test(code)) offenders.push(`${rel}:revoke-testid`);
      if (/<button[^>]*>\s*Revoke/i.test(code)) offenders.push(`${rel}:revoke-button`);
    }
    expect(offenders).toEqual([]);
  });

  it('no revoke action exists in the writing-verb vocabulary', () => {
    for (const verb of Object.values(WRITING_VERBS)) {
      expect(verb.toLowerCase()).not.toContain('revoke');
    }
    expect(Object.keys(WRITING_VERBS).some((k) => /revoke/i.test(k))).toBe(false);
  });

  it('positive control: the status word IS present, so the negative assertion is meaningful', () => {
    // The binding panel must state that a suspended/revoked binding stops
    // signing (plan §11 step D1). If this ever disappears the absence grep above
    // would start passing for the wrong reason.
    const panel = readCode('src/components/bots/BotBindingPanel.tsx');
    expect(panel).toContain('revoked');
    expect(panel).toContain('stops signing');
  });
});

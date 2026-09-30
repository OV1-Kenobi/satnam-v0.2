/**
 * @file claim-multisig-optin.test.tsx
 * @description C5 / founder decision 2's amendment — the optional single-user
 * two-of-two opt-in is a CHOICE, unchecked by default.
 *
 * Security folds in here:
 *  - Condition 6: both shares sit on one device until a tag is bound, so the
 *    opt-in records INTENT and makes no multi-factor / two-device claim.
 *  - Condition 7: the positive affordance set is asserted, and the digit-run
 *    check is scoped away from the rendered date.
 *  - RV1 fail-closed: no share, share id, or signature is ever fabricated.
 */

import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import React from 'react';

import { MultisigOptIn } from '../../src/components/claim/MultisigOptIn';
import {
  MULTISIG_BODY,
  MULTISIG_CUSTODY,
  MULTISIG_INTENT_STATUS,
  MULTISIG_OPT_IN_AFFORDANCES,
} from '../../src/content/claim';
import { recordTwoOfTwoIntent } from '../../src/lib/claim/claim-path';

afterEach(() => cleanup());

const UNTIL = '2027-09-29';

describe('C5 — the opt-in is a choice, not a default', () => {
  it('renders unchecked by default and records nothing until ticked', () => {
    const record = vi.fn(recordTwoOfTwoIntent);
    render(<MultisigOptIn delegatedTapUntil={UNTIL} onRecordIntent={record} />);

    const checkbox = screen.getByTestId('multisig-checkbox') as HTMLInputElement;
    expect(checkbox.checked).toBe(false);
    // Body, custody line and the record control are not even present yet.
    expect(screen.queryByTestId('multisig-body')).toBeNull();
    expect(screen.queryByTestId('multisig-record-intent')).toBeNull();
    expect(record).not.toHaveBeenCalled();
  });

  it('no FROST creation call and no intent unless it is checked', () => {
    const record = vi.fn(recordTwoOfTwoIntent);
    render(<MultisigOptIn delegatedTapUntil={UNTIL} onRecordIntent={record} />);
    const checkbox = screen.getByTestId('multisig-checkbox');
    fireEvent.click(checkbox); // check
    fireEvent.click(checkbox); // uncheck again — nothing recorded
    expect(record).not.toHaveBeenCalled();
    expect(screen.queryByTestId('multisig-intent')).toBeNull();
  });

  it('checking it surfaces the two-of-two explanation and the vault-only custody line', () => {
    render(<MultisigOptIn delegatedTapUntil={UNTIL} />);
    fireEvent.click(screen.getByTestId('multisig-checkbox'));
    expect(screen.getByTestId('multisig-body').textContent).toBe(MULTISIG_BODY);
    expect(screen.getByTestId('multisig-custody').textContent).toBe(MULTISIG_CUSTODY);
    expect(MULTISIG_CUSTODY).toContain('never leaves this device');
    // The delegated-tap alternative to sharing anything is offered.
    expect(screen.getByTestId('multisig-approve-taps').textContent).toContain(
      'Approve taps until',
    );
  });
});

describe('C5 / Condition 6 — intent recorded, NOT protection in force', () => {
  it('records intent only, with no fabricated share, share id, or signature', () => {
    const record = vi.fn(recordTwoOfTwoIntent);
    render(<MultisigOptIn delegatedTapUntil={UNTIL} onRecordIntent={record} />);
    fireEvent.click(screen.getByTestId('multisig-checkbox'));
    fireEvent.click(screen.getByTestId('multisig-record-intent'));

    expect(record).toHaveBeenCalledTimes(1);
    const intent = record.mock.results[0]?.value as ReturnType<typeof recordTwoOfTwoIntent>;
    expect(intent.status).toBe('intent_recorded');
    expect(intent.secondShare).toBe('unbound_awaiting_tag');
    expect(intent.ceremony).toBe('pending');
    expect(intent.protectionInForce).toBe(false);
    expect(intent.share).toBeNull();
    expect(intent.shareId).toBeNull();
    expect(intent.signature).toBeNull();
  });

  it('the rendered state says intent, not protection, and names the unbound second share', () => {
    render(<MultisigOptIn delegatedTapUntil={UNTIL} />);
    fireEvent.click(screen.getByTestId('multisig-checkbox'));
    fireEvent.click(screen.getByTestId('multisig-record-intent'));

    expect(screen.getByTestId('multisig-intent-status').textContent).toBe(MULTISIG_INTENT_STATUS);
    expect(screen.getByTestId('multisig-intent-status').textContent).toContain(
      'not protection in force',
    );
    const rendered = screen.getByTestId('multisig-intent').textContent ?? '';
    expect(rendered).toContain('unbound_awaiting_tag');
    expect(rendered).toContain('pending');
    expect(rendered).toContain('false');
  });

  it('no copy claims two-factor or two-device protection before a tag is bound', () => {
    render(<MultisigOptIn delegatedTapUntil={UNTIL} />);
    fireEvent.click(screen.getByTestId('multisig-checkbox'));
    fireEvent.click(screen.getByTestId('multisig-record-intent'));
    const rendered = (screen.getByTestId('multisig-optin').textContent ?? '').toLowerCase();

    for (const forbidden of ['two-factor', 'two factor', '2fa', 'two devices', 'second device']) {
      expect(rendered).not.toContain(forbidden);
    }
    expect(rendered).toContain('intent recorded');
  });
});

describe('Condition 7 — the affordance set and the digit-run scope', () => {
  it('the opt-in module exports exactly the declared affordance set', () => {
    expect([...MULTISIG_OPT_IN_AFFORDANCES]).toEqual(['record_intent', 'approve_taps']);
  });

  it('the rendered controls are exactly the declared affordances (a new one cannot be added silently)', () => {
    render(<MultisigOptIn delegatedTapUntil={UNTIL} />);
    fireEvent.click(screen.getByTestId('multisig-checkbox'));
    const controls = screen.getAllByRole('button').map((b) => b.getAttribute('data-testid'));
    expect(controls.sort()).toEqual(['multisig-approve-taps', 'multisig-record-intent']);
  });

  it('renders no PIN-shaped token once the date field is excluded', () => {
    render(<MultisigOptIn delegatedTapUntil={UNTIL} />);
    fireEvent.click(screen.getByTestId('multisig-checkbox'));
    fireEvent.click(screen.getByTestId('multisig-record-intent'));

    const raw = screen.getByTestId('multisig-optin').textContent ?? '';
    // The `Approve taps until <date>` label legitimately carries a 4-digit year;
    // it is removed before the PIN-shaped check so the assertion cannot
    // false-positive on the date (Condition 7).
    const withoutDate = raw.split(UNTIL).join('');
    expect(withoutDate).not.toMatch(/\b\d{4,8}\b/);
  });
});

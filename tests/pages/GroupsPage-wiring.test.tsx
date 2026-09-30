/**
 * GroupsPage creation wiring (plan 28-plan-n424-mfa-lnbits-removal, TASK-1, AC-6b).
 *
 * The REAL GroupCreateFlow is a six-step DKG ceremony (relay + vault) that a
 * unit test cannot complete without hiding behavior behind mocks — so THIS
 * file stubs ONLY the child wizard's completion signal to prove the PARENT's
 * wiring: completing creation attributes the creator as the REAL
 * current-user pubkey (the "You" badge on the Guardian row), never the
 * removed mock key. The real wizard's presence is proven unmocked in
 * GroupsPage.test.tsx ("navigates to the real create wizard").
 */

import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import React from 'react';
import { HelmetProvider } from 'react-helmet-async';

import GroupsPage from '../../src/pages/GroupsPage';

vi.mock('../../src/components/groups/GroupCreateFlow.js', () => ({
  default: ({
    onComplete,
    onCancel,
  }: {
    onComplete?: (pubkey: string) => void;
    onCancel?: () => void;
  }) => (
    <div>
      <p>Stubbed create flow</p>
      <button onClick={() => onComplete?.('e5'.repeat(32))}>Complete creation</button>
      <button onClick={() => onCancel?.()}>Cancel creation</button>
    </div>
  ),
}));

afterEach(() => cleanup());

const TEST_PUBKEY = 'b2'.repeat(32);
const REMOVED_MOCK_MARKER = 'a1b2c3d4e5f6';

function setNip07(getPublicKey: () => Promise<string>): void {
  (window as unknown as { nostr?: unknown }).nostr = { getPublicKey };
}

function clearNip07(): void {
  delete (window as unknown as { nostr?: unknown }).nostr;
}

describe('GroupsPage creation wiring', () => {
  it('attributes a completed creation to the real current-user pubkey', async () => {
    setNip07(async () => TEST_PUBKEY);
    try {
      render(
        <HelmetProvider>
          <GroupsPage />
        </HelmetProvider>,
      );
      await waitFor(() => expect(screen.getByText('No Groups Yet')).toBeInTheDocument());

      fireEvent.click(screen.getByText('+ Create Group'));
      await waitFor(() => expect(screen.getByText('Stubbed create flow')).toBeInTheDocument());

      fireEvent.click(screen.getByText('Complete creation'));

      // Creator lands in the group detail as a Guardian member …
      await waitFor(() => expect(screen.getByLabelText('guardian members')).toBeInTheDocument());
      // … and the "You" badge proves isSelf: member.pubkey === real pubkey.
      expect(screen.getByText('You')).toBeInTheDocument();
      // The removed mock key appears nowhere.
      expect(document.body.textContent ?? '').not.toContain(REMOVED_MOCK_MARKER);
    } finally {
      clearNip07();
    }
  });

  it('refuses creation while the identity is unresolved (fail-closed, no invented pubkey)', async () => {
    clearNip07();
    try {
      render(
        <HelmetProvider>
          <GroupsPage />
        </HelmetProvider>,
      );
      await waitFor(() => expect(screen.getByText('No Groups Yet')).toBeInTheDocument());

      fireEvent.click(screen.getByText('+ Create Group'));
      await waitFor(() => expect(screen.getByText('Stubbed create flow')).toBeInTheDocument());

      fireEvent.click(screen.getByText('Complete creation'));

      // No group is created; the failure surfaces as a distinct error.
      await waitFor(() => expect(screen.getByRole('alert')).toBeInTheDocument());
      expect(screen.getByText('Connect an identity to create a group.')).toBeInTheDocument();
      expect(screen.queryByLabelText('guardian members')).toBeNull();
    } finally {
      clearNip07();
    }
  });
});

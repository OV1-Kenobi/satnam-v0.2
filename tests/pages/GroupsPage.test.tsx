/**
 * GroupsPage without mocks (plan 28-plan-n424-mfa-lnbits-removal, TASK-1, AC-6).
 *
 * Proves, with the REAL child components (no component mocks):
 * - empty group list renders the honest "No Groups Yet" empty state
 *   (not blank, not mock-seeded);
 * - loading is visually distinct from empty;
 * - identity failure renders a distinct error state (never silent empty)
 *   with a working Retry;
 * - the empty-state CTA navigates to the REAL create wizard
 *   (GroupCreateFlow path preserved);
 * - GroupDetail never renders membership to an unauthorized viewer
 *   (C2 negative test) and defaults an unresolved identity to least
 *   privilege (no privileged actions);
 * - the removed mock pubkey marker appears nowhere in the rendered output.
 */

import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import React from 'react';
import { HelmetProvider } from 'react-helmet-async';

import GroupsPage, { GroupDetail } from '../../src/pages/GroupsPage';
import { RoleType } from '../../src/lib/nip26/types.js';
import type { GroupMember } from '../../src/components/groups/GroupMemberList';

afterEach(() => cleanup());

const TEST_PUBKEY = 'b2'.repeat(32);
const STRANGER_PUBKEY = 'c3'.repeat(32);
// Prefix of the REMOVED mock pubkey — must appear nowhere after TASK-1.
const REMOVED_MOCK_MARKER = 'a1b2c3d4e5f6';

function setNip07(getPublicKey: () => Promise<string>): void {
  (window as unknown as { nostr?: unknown }).nostr = { getPublicKey };
}

function clearNip07(): void {
  delete (window as unknown as { nostr?: unknown }).nostr;
}

function renderPage(): void {
  render(
    <HelmetProvider>
      <GroupsPage />
    </HelmetProvider>,
  );
}

function makeMember(pubkey: string, role: RoleType): GroupMember {
  return { pubkey, role, delegationChainValid: true, isOnline: true };
}

describe('GroupsPage renders without mocks', () => {
  it('shows loading first, then the honest empty state (not blank, not mock-seeded)', async () => {
    setNip07(async () => TEST_PUBKEY);
    try {
      renderPage();

      // Loading is visually distinct from empty.
      expect(screen.getByRole('status')).toHaveTextContent('Loading groups…');
      expect(screen.queryByText('No Groups Yet')).toBeNull();

      // Empty resolves to the honest EmptyGroups component.
      await waitFor(() => expect(screen.getByText('No Groups Yet')).toBeInTheDocument());
      expect(screen.getByText('+ Create Group')).toBeInTheDocument();
      expect(screen.queryByRole('status')).toBeNull();

      // The removed mock pubkey appears nowhere in the rendered output.
      expect(document.body.textContent ?? '').not.toContain(REMOVED_MOCK_MARKER);
    } finally {
      clearNip07();
    }
  });

  it('renders a distinct error (not silent empty) when identity resolution fails, and Retry recovers', async () => {
    setNip07(async () => {
      throw new Error('Extension locked');
    });
    try {
      renderPage();

      await waitFor(() => expect(screen.getByRole('alert')).toBeInTheDocument());
      expect(screen.getByText('Could not load your identity.')).toBeInTheDocument();
      // Failure must not masquerade as empty.
      expect(screen.queryByText('No Groups Yet')).toBeNull();

      // Retry with a working extension recovers to the honest empty state.
      setNip07(async () => TEST_PUBKEY);
      fireEvent.click(screen.getByText('Retry'));
      await waitFor(() => expect(screen.getByText('No Groups Yet')).toBeInTheDocument());
      expect(screen.queryByRole('alert')).toBeNull();
    } finally {
      clearNip07();
    }
  });

  it('navigates to the real create wizard via the empty-state CTA', async () => {
    setNip07(async () => TEST_PUBKEY);
    try {
      renderPage();
      await waitFor(() => expect(screen.getByText('No Groups Yet')).toBeInTheDocument());

      fireEvent.click(screen.getByText('+ Create Group'));

      // The REAL GroupCreateFlow (not a stub) renders its wizard chrome.
      await waitFor(() =>
        expect(screen.getByRole('region', { name: 'Create group wizard' })).toBeInTheDocument(),
      );
      expect(screen.getByText('New Group')).toBeInTheDocument();
    } finally {
      clearNip07();
    }
  });

  it('GroupDetail shows membership to a member with privileged actions', () => {
    const group = {
      pubkey: 'd4'.repeat(32),
      name: 'New Group',
      threshold: 2,
      totalParticipants: 3,
      members: [makeMember(TEST_PUBKEY, RoleType.Guardian)],
      createdAt: 1700000000,
    };
    render(
      <GroupDetail
        group={group}
        currentUserPubkey={TEST_PUBKEY}
        currentUserRole={RoleType.Guardian}
        onAssignRole={() => undefined}
        onBack={() => undefined}
      />,
    );

    expect(screen.getByLabelText('guardian members')).toBeInTheDocument();
    expect(screen.getByText('+ Add Member')).toBeInTheDocument();
    expect(screen.queryByText('You are not a member of this group.')).toBeNull();
  });

  it('GroupDetail hides membership from an unauthorized viewer (C2 negative test)', () => {
    const group = {
      pubkey: 'd4'.repeat(32),
      name: 'New Group',
      threshold: 2,
      totalParticipants: 3,
      members: [makeMember(TEST_PUBKEY, RoleType.Guardian)],
      createdAt: 1700000000,
    };
    render(
      <GroupDetail
        group={group}
        currentUserPubkey={STRANGER_PUBKEY}
        currentUserRole={RoleType.Adult}
        onAssignRole={() => undefined}
        onBack={() => undefined}
      />,
    );

    // Refusal renders; no member section, no privileged action, no member key.
    expect(screen.getByText('You are not a member of this group.')).toBeInTheDocument();
    expect(screen.queryByLabelText('guardian members')).toBeNull();
    expect(screen.queryByText('+ Add Member')).toBeNull();
    expect(document.body.textContent ?? '').not.toContain(TEST_PUBKEY.slice(0, 12));
  });

  it('GroupDetail defaults an unresolved identity to least privilege', () => {
    const group = {
      pubkey: 'd4'.repeat(32),
      name: 'New Group',
      threshold: 2,
      totalParticipants: 3,
      members: [makeMember(TEST_PUBKEY, RoleType.Guardian)],
      createdAt: 1700000000,
    };
    render(
      <GroupDetail
        group={group}
        currentUserPubkey=""
        currentUserRole={RoleType.Adult}
        onAssignRole={() => undefined}
        onBack={() => undefined}
      />,
    );

    expect(screen.getByText('You are not a member of this group.')).toBeInTheDocument();
    expect(screen.queryByLabelText('guardian members')).toBeNull();
    expect(screen.queryByText('+ Add Member')).toBeNull();
  });
});

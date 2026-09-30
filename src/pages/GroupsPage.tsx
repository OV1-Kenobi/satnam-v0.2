/**
 * Satnam v0.2 — Groups Page
 * Phase 2: FROST DKG ceremony + NIP-26 delegation graph management.
 *
 * Provides full group management:
 * - Create new groups (FROST DKG)
 * - View existing group members
 * - Assign/revoke roles via NIP-26 delegation
 *
 * Identity source (RV-1, plan 28-plan-n424-mfa-lnbits-removal): the current
 * user's hex pubkey resolves from the NIP-07 browser extension
 * (`window.nostr.getPublicKey`) — the existing authenticated auth path, cf.
 * `src/pages/AuthPage.tsx` (`hasNip07Extension`, `Nip07View.handleConnect`).
 * No vault/relay group-list source exists for this page's Group shape
 * (FROST `listGroups()` returns BfProfile, a different domain), so the list
 * renders the honest empty state until a canonical source is introduced.
 */

import { useState, useMemo, useEffect, useCallback } from 'react';
import { Helmet } from 'react-helmet-async';

import GroupCreateFlow from '../components/groups/GroupCreateFlow.js';
import GroupMemberList, { type GroupMember } from '../components/groups/GroupMemberList.js';
import RoleAssignment from '../components/groups/RoleAssignment.js';
import { RoleType } from '../lib/nip26/types.js';
import type { DelegationEvent } from '../lib/nip26/types.js';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface Group {
  pubkey: string;
  name: string;
  threshold: number;
  totalParticipants: number;
  members: GroupMember[];
  createdAt: number;
}

type View = 'list' | 'create' | 'group' | 'assign-role';

// ---------------------------------------------------------------------------
// Identity resolution (C1: existing authenticated source only — NIP-07)
// ---------------------------------------------------------------------------

type Nip07Window = Window & { nostr?: { getPublicKey(): Promise<string> } };

/**
 * Resolve the current user's hex pubkey from the NIP-07 extension.
 * Returns null when no extension is present (unresolved, not an error).
 * Throws when the extension is present but returns an invalid key.
 */
async function resolveCurrentUserPubkey(): Promise<string | null> {
  if (typeof window === 'undefined') return null;
  const nostr = (window as Nip07Window).nostr;
  if (!nostr || typeof nostr.getPublicKey !== 'function') return null;
  const pubkey = await nostr.getPublicKey();
  if (!pubkey || typeof pubkey !== 'string' || !/^[0-9a-fA-F]{64}$/.test(pubkey.trim())) {
    throw new Error('Identity extension returned an invalid public key.');
  }
  return pubkey.trim().toLowerCase();
}

// ---------------------------------------------------------------------------
// Group card
// ---------------------------------------------------------------------------

function GroupCard({ group, onSelect }: { group: Group; onSelect: () => void }) {

  return (
    <button
      onClick={onSelect}
      className="card w-full text-left hover:border-[#F7931A]/40 transition-all duration-150 active:scale-[0.99] group"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <div className="w-8 h-8 rounded-lg bg-[#F7931A]/10 border border-[#F7931A]/20 flex items-center justify-center text-sm">
              👥
            </div>
            <h3 className="font-display text-[#F7931A] tracking-wide truncate">{group.name}</h3>
          </div>
          <p className="font-mono text-xs text-[#555555] truncate">{group.pubkey.slice(0, 20)}…</p>
        </div>
        <div className="flex-shrink-0 text-[#555555] group-hover:text-[#a0a0a0] transition-colors">
          →
        </div>
      </div>

      <div className="flex gap-4 mt-4 pt-4 border-t border-[#2a2a2a]">
        <div className="text-center">
          <p className="font-bold text-[#f5f5f5]">{group.members.length}</p>
          <p className="text-xs text-[#555555]">Members</p>
        </div>
        <div className="text-center">
          <p className="font-bold text-[#F7931A]">{group.threshold}/{group.totalParticipants}</p>
          <p className="text-xs text-[#555555]">Threshold</p>
        </div>
        <div className="text-center">
          <p className="text-sm text-green-500">●</p>
          <p className="text-xs text-[#555555]">Active</p>
        </div>
      </div>
    </button>
  );
}

// ---------------------------------------------------------------------------
// Empty state
// ---------------------------------------------------------------------------

function EmptyGroups({ onCreate }: { onCreate: () => void }) {
  return (
    <div className="text-center py-16 space-y-6">
      <div className="w-20 h-20 mx-auto rounded-2xl bg-[#1a1a1a] border border-[#2a2a2a] flex items-center justify-center text-4xl">
        🏛
      </div>
      <div>
        <h3 className="font-display text-xl text-[#f5f5f5] mb-2">No Groups Yet</h3>
        <p className="text-sm text-[#555555] max-w-xs mx-auto">
          Create a FROST threshold group to manage shared keys and trust relationships.
        </p>
      </div>
      <button
        onClick={onCreate}
        className="
          inline-flex items-center gap-2 px-6 py-3 rounded-xl
          bg-[#F7931A] text-black font-medium
          hover:bg-[#c46e00] active:scale-95
          transition-all duration-150
        "
      >
        + Create Group
      </button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Group detail view
// ---------------------------------------------------------------------------

export function GroupDetail({
  group,
  currentUserPubkey,
  currentUserRole,
  onAssignRole,
  onBack,
}: {
  group: Group;
  currentUserPubkey: string;
  currentUserRole: RoleType;
  onAssignRole: (pubkey: string) => void;
  onBack: () => void;
}) {
  // C2 authorization boundary: membership is visible to members only.
  // An unresolved/unknown viewer ('' or non-member pubkey) sees a refusal,
  // never the member list.
  const isMember = group.members.some(m => m.pubkey === currentUserPubkey);
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <button
          onClick={onBack}
          className="p-2 rounded-lg border border-[#2a2a2a] text-[#555555] hover:text-[#a0a0a0] hover:border-[#3a3a3a] transition-colors"
          aria-label="Back to groups"
        >
          ←
        </button>
        <div className="flex-1 min-w-0">
          <h2 className="font-display text-lg text-[#F7931A] tracking-wide truncate">{group.name}</h2>
          <p className="text-xs text-[#555555] font-mono truncate">{group.pubkey.slice(0, 24)}…</p>
        </div>
      </div>

      {/* Group stats */}
      <div className="grid grid-cols-3 gap-3">
        <div className="card p-3 text-center">
          <p className="text-xl font-bold text-[#F7931A]">{group.threshold}</p>
          <p className="text-xs text-[#555555]">Threshold</p>
        </div>
        <div className="card p-3 text-center">
          <p className="text-xl font-bold text-[#f5f5f5]">{group.members.length}</p>
          <p className="text-xs text-[#555555]">Members</p>
        </div>
        <div className="card p-3 text-center">
          <p className="text-sm text-green-500">ACTIVE</p>
          <p className="text-xs text-[#555555]">Status</p>
        </div>
      </div>

      {/* Member list */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-medium text-[#a0a0a0] uppercase tracking-widest">
            Members
          </h3>
          {isMember && (currentUserRole === RoleType.Guardian || currentUserRole === RoleType.Steward) && (
            <button
              onClick={() => onAssignRole('')}
              className="text-xs text-[#F7931A] hover:underline"
            >
              + Add Member
            </button>
          )}
        </div>

        {isMember ? (
          <GroupMemberList
            members={group.members}
            currentUserPubkey={currentUserPubkey}
            currentUserRole={currentUserRole}
            onAssignRole={onAssignRole}
          />
        ) : (
          <div className="card text-center py-12">
            <p className="text-sm text-[#a0a0a0]">You are not a member of this group.</p>
            <p className="text-xs text-[#555555] mt-1">Membership is visible to members only.</p>
          </div>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main Page
// ---------------------------------------------------------------------------

export default function GroupsPage() {
  const [view, setView] = useState<View>('list');
  const [selectedGroup, setSelectedGroup] = useState<Group | null>(null);
  const [assignRolePubkey, setAssignRolePubkey] = useState('');
  // No canonical group-list source exists for this page's Group shape yet
  // (plan 28-plan-n424-mfa-lnbits-removal RV-1 fallback): honest empty state.
  // Groups created in-session via GroupCreateFlow accumulate here.
  const [groups, setGroups] = useState<Group[]>([]);
  // C1: current-user pubkey from the NIP-07 extension; null while unresolved.
  const [currentUserPubkey, setCurrentUserPubkey] = useState<string | null>(null);
  const [identityLoading, setIdentityLoading] = useState(true);
  // C7: fetch failures surface as a distinct error — never as silent empty,
  // and never by overwriting already-loaded groups.
  const [identityError, setIdentityError] = useState<string | null>(null);

  const loadIdentity = useCallback(async () => {
    setIdentityLoading(true);
    setIdentityError(null);
    try {
      const pubkey = await resolveCurrentUserPubkey();
      setCurrentUserPubkey(pubkey);
    } catch (err) {
      setIdentityError(err instanceof Error ? err.message : 'Could not load your identity.');
      setCurrentUserPubkey(null);
    } finally {
      setIdentityLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadIdentity();
  }, [loadIdentity]);

  // Determine current user's role in selected group.
  // C2 least privilege: unresolved identity defaults to Adult with
  // privileged actions disabled.
  const currentUserRole = useMemo(() => {
    if (!selectedGroup) return RoleType.Adult;
    if (!currentUserPubkey) return RoleType.Adult;
    const member = selectedGroup.members.find(m => m.pubkey === currentUserPubkey);
    return member?.role ?? RoleType.Adult;
  }, [selectedGroup, currentUserPubkey]);

  const handleGroupCreated = (pubkey: string) => {
    // C2 fail-closed: creating a group attributes Guardian membership, so a
    // resolved identity is required. Never invent or substitute a pubkey.
    if (!currentUserPubkey) {
      setIdentityError('Connect an identity to create a group.');
      setView('list');
      return;
    }
    const newGroup: Group = {
      pubkey,
      name: 'New Group',
      threshold: 2,
      totalParticipants: 3,
      members: [{
        pubkey: currentUserPubkey,
        role: RoleType.Guardian,
        delegationChainValid: true,
        isOnline: true,
      }],
      createdAt: Math.floor(Date.now() / 1000),
    };
    setGroups(prev => [newGroup, ...prev]);
    setSelectedGroup(newGroup);
    setView('group');
  };

  const handleRoleAssigned = (_delegation: DelegationEvent) => {
    setView('group');
  };

  return (
    <>
      <Helmet>
        <title>Satnam — Groups</title>
        <meta name="description" content="FROST threshold group key management." />
      </Helmet>

      <main className="min-h-screen bg-[#0a0a0a] pb-safe">
        <div className="max-w-lg mx-auto px-4 py-6">
          {/* ── List view ─────────────────────────────────────────────────── */}
          {view === 'list' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h1 className="font-display text-2xl text-[#F7931A] tracking-wider uppercase">
                  Groups
                </h1>
                {groups.length > 0 && (
                  <button
                    onClick={() => setView('create')}
                    className="px-4 py-2 rounded-lg text-sm font-medium bg-[#F7931A] text-black hover:bg-[#c46e00] transition-colors"
                  >
                    + New
                  </button>
                )}
              </div>

              {identityLoading ? (
                <div className="text-center py-16 space-y-4" role="status" aria-live="polite">
                  <p className="text-sm text-[#a0a0a0]">Loading groups…</p>
                </div>
              ) : identityError ? (
                <div className="card text-center py-12 space-y-4" role="alert">
                  <p className="text-sm text-red-400">Could not load your identity.</p>
                  <p className="text-xs text-[#555555] max-w-xs mx-auto">{identityError}</p>
                  <button
                    onClick={() => void loadIdentity()}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#F7931A] text-black font-medium hover:bg-[#c46e00] transition-all duration-150"
                  >
                    Retry
                  </button>
                </div>
              ) : groups.length === 0 ? (
                <>
                  {!currentUserPubkey && (
                    <p className="text-center text-xs text-[#555555]">
                      No identity connected — connect a NIP-07 extension to create groups.
                    </p>
                  )}
                  <EmptyGroups onCreate={() => setView('create')} />
                </>
              ) : (
                <div className="space-y-3">
                  {groups.map(group => (
                    <GroupCard
                      key={group.pubkey}
                      group={group}
                      onSelect={() => {
                        setSelectedGroup(group);
                        setView('group');
                      }}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ── Create view ──────────────────────────────────────────────── */}
          {view === 'create' && (
            <GroupCreateFlow
              onComplete={handleGroupCreated}
              onCancel={() => setView('list')}
            />
          )}

          {/* ── Group detail view ─────────────────────────────────────────── */}
          {view === 'group' && selectedGroup && (
            <GroupDetail
              group={selectedGroup}
              currentUserPubkey={currentUserPubkey ?? ''}
              currentUserRole={currentUserRole}
              onAssignRole={(pubkey) => {
                setAssignRolePubkey(pubkey);
                setView('assign-role');
              }}
              onBack={() => setView('list')}
            />
          )}

          {/* ── Role assignment view ──────────────────────────────────────── */}
          {view === 'assign-role' && selectedGroup && (
            <RoleAssignment
              delegateePubkey={assignRolePubkey || 'new'}
              assignerRole={currentUserRole}
              onAssigned={(delegation) => {
                handleRoleAssigned(delegation);
              }}
              onCancel={() => setView('group')}
            />
          )}
        </div>
      </main>
    </>
  );
}

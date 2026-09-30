/**
 * FoundryBuildPage — the protected Foundry build page (plan §11 step E1).
 *
 * The protected-route wrapper in App.tsx already requires an unlocked vault,
 * which is precisely the precondition every Foundry write needs, so this page
 * only assembles the flow and, once a group exists, the bot binding entry.
 */

import React, { useCallback, useEffect, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { FOUNDRY_SCREENS_TITLE } from '../content/foundry-screens';
import { FoundryFlow, type FoundryRunResult } from '../components/foundry/FoundryFlow';
import { BotBindingPanel } from '../components/bots/BotBindingPanel';
import { buildNip98AuthHeader } from '../lib/nip98/construct';
import { REGISTER_IDENTITY_PATH, type WriteMode } from '../lib/claim/claim-path';
import { getVault } from '../lib/vault/vault';

/**
 * The vault returns the secret key as bytes; the signed transport accepts either
 * bytes or a 64-char hex string (src/lib/nip98/construct.ts:80-86), and the
 * preserved onboarding poster types it as a string. One explicit conversion here
 * keeps that contract without widening a preserved signature, and the value stays
 * in component state only — never storage, never a log.
 */
function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export default function FoundryBuildPage(): React.JSX.Element {
  const [mode, setMode] = useState<WriteMode>('dry');
  const [secretHex, setSecretHex] = useState('');
  const [createdGroupId, setCreatedGroupId] = useState<string | null>(null);
  const [result, setResult] = useState<FoundryRunResult | null>(null);

  // The one vault read this page performs: the key that signs, never held anywhere else.
  useEffect(() => {
    void (async () => {
      try {
        const vault = getVault();
        if (!vault.isUnlocked()) return;
        const identities = await vault.listIdentities();
        const npub = identities[0];
        if (!npub) return;
        setSecretHex(bytesToHex(await vault.getNsec(npub)));
      } catch {
        // Unlock is handled by ProtectedLayout; a failure here simply leaves the
        // flow unable to sign, and the submit path will surface it.
      }
    })();
  }, []);

  /** The one signed transport in this package's Foundry surface. */
  const send = useCallback(
    async (body: Record<string, unknown>): Promise<Record<string, unknown>> => {
      const url = `${window.location.origin}${REGISTER_IDENTITY_PATH}`;
      const encoded = new TextEncoder().encode(JSON.stringify(body));
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          Authorization: buildNip98AuthHeader(secretHex, url, 'POST', encoded),
          'Content-Type': 'application/json',
        },
        body: encoded,
      });
      return (await response.json()) as Record<string, unknown>;
    },
    [secretHex],
  );

  return (
    <>
      <Helmet>
        <title>Satnam — {FOUNDRY_SCREENS_TITLE}</title>
      </Helmet>
      <main className="min-h-screen bg-slate-950 p-6">
        <div className="mx-auto max-w-md space-y-6">
          <h1 className="font-display text-2xl font-semibold text-white">{FOUNDRY_SCREENS_TITLE}</h1>
          <FoundryFlow
            mode={mode}
            onModeChange={setMode}
            secretHex={secretHex}
            onComplete={(r) => {
              setResult(r);
              if (r.groupId) setCreatedGroupId(r.groupId);
            }}
          />
          {result?.ok && createdGroupId && (
            <BotBindingPanel
              groupId={createdGroupId}
              mode={mode}
              onModeChange={setMode}
              send={send}
            />
          )}
        </div>
      </main>
    </>
  );
}

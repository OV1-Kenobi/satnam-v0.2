/**
 * @file claim-advanced-link.test.tsx
 * @description C3 / founder decision 1 — the manual path LEADS and the Bot-Mother
 * card sits behind a quiet `Advanced` disclosure until its first live demo passes,
 * with honest pending-status copy and a disabled primary action.
 *
 * The last test renders the real registration view (`AuthPage` via `?register=1`)
 * to prove the branch point renders before any availability call is issued.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';

import { ClaimPathChoice } from '../../src/components/claim/ClaimPathChoice';
import AuthPage from '../../src/pages/AuthPage';
import { CONVERGENCE_PROMISE, CROSS_DOMAIN_NOTE, PENDING_PILL, PENDING_STATUS } from '../../src/content/claim';
import { resolveRequestedDomain } from '../../src/lib/identity/domain-whitelist';
import type { ClaimPath } from '../../src/lib/claim/claim-path';

afterEach(() => cleanup());
beforeEach(() => cleanup());

describe('C3 — decision 1: advanced-link gating and manual-first', () => {
  it('renders the manual card first, enabled, and NO Bot-Mother card', () => {
    render(<ClaimPathChoice onSelectPath={() => {}} />);

    const manual = screen.getByTestId('manual-card');
    expect(manual).toBeDefined();
    expect(screen.getByTestId('manual-card-action')).not.toBeDisabled();
    // The advanced treatment is collapsed, so the Bot-Mother card is absent.
    expect(screen.queryByTestId('bot-mother-card')).toBeNull();
    expect(screen.getByTestId('advanced-link').getAttribute('aria-expanded')).toBe('false');
    // The manual card precedes the disclosure in document order.
    const html = document.body.innerHTML;
    expect(html.indexOf('manual-card')).toBeGreaterThan(-1);
    expect(html.indexOf('manual-card')).toBeLessThan(html.indexOf('advanced-link'));
  });

  it('the disclosure carries aria-expanded/aria-controls and starts collapsed', () => {
    render(<ClaimPathChoice onSelectPath={() => {}} />);
    const link = screen.getByTestId('advanced-link');
    expect(link.getAttribute('aria-expanded')).toBe('false');
    expect(link.getAttribute('aria-controls')).toBe('bot-mother-card');
    expect(link.textContent).toBe('Advanced');
  });

  it('after activating the disclosure the card appears with the pending pill and a disabled action plus the stated reason', () => {
    render(<ClaimPathChoice onSelectPath={() => {}} />);
    fireEvent.click(screen.getByTestId('advanced-link'));

    expect(screen.getByTestId('advanced-link').getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByTestId('bot-mother-card')).toBeDefined();
    expect(screen.getByTestId('pending-pill').textContent).toBe(PENDING_PILL);
    expect(screen.getByTestId('pending-status').textContent).toBe(PENDING_STATUS);
    expect(screen.getByTestId('bot-mother-card-action')).toBeDisabled();
    expect(screen.getByTestId('bot-mother-disabled-reason').textContent).toBe(PENDING_STATUS);
  });

  it('the manual primary action reports the chosen path', () => {
    const chosen: ClaimPath[] = [];
    render(<ClaimPathChoice onSelectPath={(p) => chosen.push(p)} />);
    fireEvent.click(screen.getByTestId('manual-card-action'));
    expect(chosen).toEqual(['manual']);
  });

  it('the convergence promise renders unconditionally', () => {
    render(<ClaimPathChoice onSelectPath={() => {}} />);
    expect(screen.getByTestId('convergence-promise').textContent).toBe(CONVERGENCE_PROMISE);
  });

  it('the expanded state is session-only (a remount is collapsed again)', () => {
    const first = render(<ClaimPathChoice onSelectPath={() => {}} />);
    fireEvent.click(screen.getByTestId('advanced-link'));
    expect(screen.getByTestId('bot-mother-card')).toBeDefined();
    first.unmount();

    render(<ClaimPathChoice onSelectPath={() => {}} />);
    expect(screen.queryByTestId('bot-mother-card')).toBeNull();
    expect(screen.getByTestId('advanced-link').getAttribute('aria-expanded')).toBe('false');
  });

  it('the pending copy states that the live buttons stay switched off', () => {
    expect(PENDING_STATUS).toContain('live buttons stay switched off');
    const source = fs.readFileSync(path.join(process.cwd(), 'src/content/claim.ts'), 'utf8');
    // Both gates must be named, so the surface cannot later be opened by the wrong condition.
    expect(source).toContain('LIVE_GATE_NOTE');
    expect(source).toContain('first live demo');
  });
});

describe('C3 — entering the register view issues no availability call before the choice renders', () => {
  it('the real registration view renders the choice first and calls no endpoint', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    window.history.replaceState({}, '', '/auth?register=1');

    render(
      <HelmetProvider>
        <MemoryRouter initialEntries={['/auth?register=1']}>
          <AuthPage />
        </MemoryRouter>
      </HelmetProvider>,
    );

    await waitFor(() => expect(screen.getByTestId('manual-card')).toBeDefined());
    expect(screen.getByTestId('manual-card-action')).not.toBeDisabled();
    expect(screen.queryByTestId('bot-mother-card')).toBeNull();
    expect(screen.getByTestId('advanced-link').getAttribute('aria-expanded')).toBe('false');
    expect(screen.getByTestId('path-not-chosen')).toBeDefined();
    // No availability call, and no write, before a path is chosen.
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
    window.history.replaceState({}, '', '/');
  });
});

// ---------------------------------------------------------------------------
// Security Condition 4 — decision 4's missing criterion:
// the removed domain picker, the static primary-root resolution, and the
// visible resolver-dependency note.
// ---------------------------------------------------------------------------

describe('Condition 4 / decision 4 — no domain picker, static resolution, stated dependency', () => {
  async function renderRegisterViewAndChooseManual(): Promise<void> {
    window.history.replaceState({}, '', '/auth?register=1');
    render(
      <HelmetProvider>
        <MemoryRouter initialEntries={['/auth?register=1']}>
          <AuthPage />
        </MemoryRouter>
      </HelmetProvider>,
    );
    await waitFor(() => expect(screen.getByTestId('manual-card')).toBeDefined());
    fireEvent.click(screen.getByTestId('manual-card-action'));
  }

  it('no domain <select> or picker exists once the manual path is open', async () => {
    await renderRegisterViewAndChooseManual();

    // Nothing selectable anywhere in the rendered registration view.
    expect(document.querySelectorAll('select')).toHaveLength(0);
    expect(screen.queryByTestId('reg-domain')).toBeNull();
    expect(screen.queryByLabelText('Domain')).toBeNull();
    window.history.replaceState({}, '', '/');
  });

  it('the address line is static, non-interactive, and resolves from the primary root only', async () => {
    await renderRegisterViewAndChooseManual();

    const line = screen.getByTestId('resolved-domain');
    expect(line.tagName).toBe('P');
    expect(line.textContent).toBe('@my.satnam.pub');
    // The value comes from the existing resolver with NO argument — that is the
    // mechanical reason the picker could be deleted.
    expect(resolveRequestedDomain(undefined)).toBe('my.satnam.pub');
    window.history.replaceState({}, '', '/');
  });

  it('the cross-domain dependency note is on screen, in the plan’s words', async () => {
    await renderRegisterViewAndChooseManual();

    expect(screen.getByTestId('cross-domain-note').textContent).toBe(CROSS_DOMAIN_NOTE);
    window.history.replaceState({}, '', '/');
  });

  it('the source keeps no picker state and drops the whitelist-domains import', () => {
    const source = fs.readFileSync(path.join(process.cwd(), 'src/pages/AuthPage.tsx'), 'utf8');

    // The deleted element and its state are gone (plan §16 deletion disposition:
    // delete-from-repo, confined to that one file).
    expect(source).not.toMatch(/selectedDomain/);
    expect(source).not.toMatch(/<select/);
    // The then-unused import is gone — and can only be gone because the
    // placeholder and the submit condition were re-pointed at the static value.
    expect(source).not.toMatch(/getWhitelistedDomains/);
    expect(source).toMatch(/resolveRequestedDomain\(undefined\)/);
  });
});

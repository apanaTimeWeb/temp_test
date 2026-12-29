// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockPathname = vi.hoisted(() => ({ value: '/manager' }));
vi.mock('next/navigation', () => ({
  usePathname: () => mockPathname.value,
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn(), back: vi.fn() }),
}));
vi.mock('@/components/ThemeToggle', () => ({ ThemeToggle: () => <button type="button">Theme</button> }));

import * as navApi from '@/app/frontend_manager/manager_navigation/navigation/api/manager_navigation_navigation.api';
import { ManagerNavigationRoute } from '@/app/frontend_manager/manager_navigation/navigation/components/ManagerNavigationNavigationRoute';
import { ManagerNavigationShellErrorBoundary } from '@/app/frontend_manager/manager_navigation/navigation/components/ManagerNavigationShellErrorBoundary';
import messages from '@/app/frontend_manager/manager_navigation/navigation/locales/manager_navigation_navigation_domain_en.json';
import { createManagerNavigationTestQueryClient } from '@/app/frontend_manager/manager_navigation/navigation/tests/harness/bootstrap';

function renderRoute(content: React.ReactNode = <div data-testid="protected-page">Secret</div>) {
  const queryClient = createManagerNavigationTestQueryClient();
  return render(
    <QueryClientProvider client={queryClient}>
      <NextIntlClientProvider locale="en" messages={messages}>
        <ManagerNavigationRoute>{content}</ManagerNavigationRoute>
      </NextIntlClientProvider>
    </QueryClientProvider>,
  );
}

describe('ManagerNavigationRoute entitlement gate & shell error boundary', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    mockPathname.value = '/manager';
    vi.spyOn(navApi, 'fetchManagerHeaderNotifications').mockResolvedValue({
      success: true,
      message: 'OK',
      data: [],
      requestId: 'req-notif',
    });
    vi.spyOn(navApi, 'fetchManagerHeaderProfile').mockResolvedValue({
      success: true,
      message: 'OK',
      data: { userName: 'Asha', userEmail: 'asha@example.com', branchLabel: 'All Branches', tenantId: 't1', branchId: null, userId: 'u1' },
      requestId: 'req-profile',
    });
  });

  it('shows loading skeleton while entitlements are pending and never flashes protected content', () => {
    vi.spyOn(navApi, 'fetchManagerFeatureEntitlements').mockReturnValue(new Promise(() => {}));
    renderRoute();
    expect(screen.getByTestId('manager-entitlements-loading')).toBeTruthy();
    expect(screen.queryByTestId('protected-page')).toBeNull();
  });

  it('fails closed with retryable error state when entitlements fetch fails', async () => {
    vi.spyOn(navApi, 'fetchManagerFeatureEntitlements').mockResolvedValue({
      success: false,
      message: 'Unavailable',
      data: null,
      error: 'SERVICE_UNAVAILABLE',
      errorCode: 'ENTITLEMENTS_DOWN',
      statusCode: 503,
      requestId: 'req-ent-err',
    });
    renderRoute();
    expect(await screen.findByTestId('manager-entitlements-error')).toBeTruthy();
    expect(screen.queryByTestId('protected-page')).toBeNull();
    expect(screen.getByTestId('manager-entitlements-retry')).toBeTruthy();
  });

  it('gates exact /manager route as HIDDEN when decision is missing (fail-closed)', async () => {
    vi.spyOn(navApi, 'fetchManagerFeatureEntitlements').mockResolvedValue({
      success: true,
      message: 'OK',
      data: {
        portal: 'MANAGER',
        planTier: 'Starter',
        subscriptionStatus: 'SUSPENDED',
        subscriptionExpired: false,
        isBillingRecoveryOnly: true,
        isGracePeriod: false,
        enabledKeys: [],
        lockedKeys: [],
        hiddenKeys: [],
        decisions: {},
        resolvedAt: '2026-12-26T00:00:00.000Z',
      },
      requestId: 'req-ent-empty',
    });
    renderRoute();
    await waitFor(() => {
      expect(screen.getByTestId('manager_navigation-feature-hidden')).toBeTruthy();
    });
    expect(screen.queryByTestId('protected-page')).toBeNull();
  });

  it('catches child render crashes via ManagerNavigationShellErrorBoundary', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const Crash = (): never => {
      throw new Error('boom');
    };
    render(
      <ManagerNavigationShellErrorBoundary
        title="Nav error"
        description="Retry section"
        reloadLabel="Reload"
      >
        <Crash />
      </ManagerNavigationShellErrorBoundary>,
    );
    expect(screen.getByTestId('manager_navigation-shell-error-boundary')).toBeTruthy();
    fireEvent.click(screen.getByTestId('manager_navigation-shell-error-reload'));
    spy.mockRestore();
  });
});

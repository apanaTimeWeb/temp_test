// RESPONSIBILITY: Regression tests for staged dashboard-overview fixes (loginRole forwarding/reset, ticket count, active sessions route, KPI title wrap).
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, act, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';

const fetchOverviewMock = vi.fn();

vi.mock('next-intl', () => ({
  useLocale: () => 'en',
  useTranslations: () => (key: string) => key,
}));
vi.mock('@/lib/auth', () => ({
  getCurrentUser: () => ({ id: 'sa-1', tenantId: 'platform', branchId: null }),
}));
vi.mock('@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/api/superadmin_dashboard_overview.api', () => ({
  fetchSuperadminDashboardOverview: (...args: unknown[]) => fetchOverviewMock(...args),
}));

import { useSuperadminDashboardOverview } from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/hooks/useSuperadminDashboardOverview';
import SuperadminDashboardOverviewInfrastructureHealth from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/components/SuperadminDashboardOverviewInfrastructureHealth';
import SuperadminDashboardOverviewRecentActivityAudit from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/components/SuperadminDashboardOverviewRecentActivityAudit';
import { SUPERADMIN_DASHBOARD_DEFAULT_INFRA_HEALTH } from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/constants/SuperadminDashboardOverviewStaticConstants';
import { SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES } from '@/app/frontend_superadmin/superadmin_dashboard/dashboard_overview/config/superadmin_dashboard_overview.url_config';

function createWrapper() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return function TestQueryClientWrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  };
}

describe('dashboard overview staged fixes', () => {
  beforeEach(() => {
    fetchOverviewMock.mockReset();
    fetchOverviewMock.mockResolvedValue({ success: true, data: { openSupportTickets: 25, openTickets: [] } });
  });

  it('forwards loginRole to the API and resets it back to ALL on handleResetFilters', async () => {
    const { result } = renderHook(() => useSuperadminDashboardOverview(), { wrapper: createWrapper() });

    await waitFor(() => expect(fetchOverviewMock).toHaveBeenCalledTimes(1));
    expect(fetchOverviewMock).toHaveBeenLastCalledWith(expect.objectContaining({ loginRole: 'ALL' }));

    act(() => {
      result.current.setLoginRole('MANAGER');
    });
    await waitFor(() => expect(result.current.loginRole).toBe('MANAGER'));
    await waitFor(() =>
      expect(fetchOverviewMock).toHaveBeenLastCalledWith(expect.objectContaining({ loginRole: 'MANAGER' })),
    );

    act(() => {
      result.current.handleResetFilters();
    });
    await waitFor(() => expect(result.current.loginRole).toBe('ALL'));
    await waitFor(() =>
      expect(fetchOverviewMock).toHaveBeenLastCalledWith(expect.objectContaining({ loginRole: 'ALL' })),
    );
  });

  it('shows server totalOpenTickets and "(latest N shown)" when tickets are capped', () => {
    render(
      <SuperadminDashboardOverviewInfrastructureHealth
        health={SUPERADMIN_DASHBOARD_DEFAULT_INFRA_HEALTH}
        tickets={[
          {
            id: 't1',
            ticketNumber: 'TKT-0001',
            libraryName: 'Apex',
            subject: 'Issue 1',
            priority: 'high',
            status: 'open',
            slaMinutesRemaining: 10,
            createdAt: '2026-12-10T10:00:00Z',
          },
        ]}
        totalOpenTickets={25}
      />,
    );
    expect(screen.getByText('25 Active')).toBeInTheDocument();
    expect(screen.getByText(/25 open ticket\(s\) currently tracked/i)).toBeInTheDocument();
    expect(screen.getByText(/latest 1 shown/i)).toBeInTheDocument();
  });

  it('points Active Sessions link to the dedicated security_active_sessions route', () => {
    render(<SuperadminDashboardOverviewRecentActivityAudit adminLogins={[]} superadminActivities={[]} />);
    const link = screen.getByRole('link', { name: /Active Sessions/i });
    expect(link).toHaveAttribute('href', SUPERADMIN_DASHBOARD_OVERVIEW_ROUTES.MODULE_URLS.ACTIVE_SESSIONS);
    expect(link.getAttribute('href')).toBe('/superadmin/superadmin_security/security_active_sessions');
  });
});

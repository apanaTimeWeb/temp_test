import {
  fetchAdminDashboardBranchSummary,
  fetchAdminDashboardOverview,
} from '@/app/frontend_admin/admin_dashboard/dashboard_overview/api/admin_dashboard_overview.api';
import {
  adminDashboardOverviewQueryKeys,
  buildDashboardScopeKey,
} from '@/app/frontend_admin/admin_dashboard/dashboard_overview/api/admin_dashboard_overview.query_keys';
import AdminDashboardOverviewMain from '@/app/frontend_admin/admin_dashboard/dashboard_overview/components/AdminDashboardOverviewMain';
import { AdminDashboardOverviewSectionErrorBoundary } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/components/AdminDashboardOverviewSectionErrorBoundary';
import en from '@/app/frontend_admin/admin_dashboard/dashboard_overview/locales/admin_dashboard_overview_en.json';
import hi from '@/app/frontend_admin/admin_dashboard/dashboard_overview/locales/admin_dashboard_overview_hi.json';
import { ADMIN_DASHBOARD_OVERVIEW_SCENARIOS } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/mocks/scenarios/admin_dashboard_overview.scenarios';
import { formatAdminDashboardCurrency } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/utils/formatAdminDashboardCurrency';
import { resolveAdminDashboardErrorMessage } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/utils/resolveAdminDashboardErrorMessage';
import { ApiResponseError } from '@/lib/apiSchema';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { apiFetchMock } = vi.hoisted(() => ({
  apiFetchMock: vi.fn(async (_url: string) => ({ success: true, message: 'OK', data: {}, requestId: 'req-1' })),
}));

vi.mock('@/lib/api', () => ({
  apiFetch: apiFetchMock,
}));

const { mockReplace } = vi.hoisted(() => ({
  mockReplace: vi.fn(),
}));

let mockSearchParams = new URLSearchParams();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: mockReplace, prefetch: vi.fn() }),
  usePathname: () => '/admin/admin_dashboard/dashboard_overview',
  useSearchParams: () => mockSearchParams,
}));

const moduleDir = path.resolve(process.cwd(), 'src/app/frontend_admin/admin_dashboard/dashboard_overview');

function renderOverview(locale: 'en' | 'hi' = 'en') {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <NextIntlClientProvider locale={locale} messages={locale === 'hi' ? hi : en}>
        <AdminDashboardOverviewMain />
      </NextIntlClientProvider>
    </QueryClientProvider>,
  );
}

describe('Admin dashboard overview canonical route and behavior', () => {
  beforeEach(() => {
    mockSearchParams = new URLSearchParams();
    mockReplace.mockReset();
    apiFetchMock.mockReset();
    apiFetchMock.mockImplementation(async (url: string) => {
      if (url.includes('/branch-summary')) {
        return ADMIN_DASHBOARD_OVERVIEW_SCENARIOS.ACTIVE_RECORDS.leaderboardEnvelope;
      }
      return ADMIN_DASHBOARD_OVERVIEW_SCENARIOS.ACTIVE_RECORDS.overviewEnvelope;
    });
  });

  it('renders the overview and only routes into the requested active domains', async () => {
    renderOverview('en');

    expect(screen.getByRole('heading', { name: 'Library overview' })).toBeTruthy();
    const destinations = screen.getByRole('region', { name: 'Library destinations' });
    const links = within(destinations).getAllByRole('link', { name: 'Open workspace' });
    expect(links).toHaveLength(3);
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/admin/admin_members/members_directory',
      '/admin/admin_seats/seats_matrix',
      '/admin/admin_finance/finance_payments',
    ]);
    expect(screen.getByRole('status').textContent).toContain('No live Library KPI endpoint');
    expect(screen.queryByText('Catalog')).toBeNull();
    expect(screen.queryByText('Circulation')).toBeNull();
  });

  it('uses strictly _ROUTES and _API exports in url_config and canonical domain redirect', () => {
    const routeConfig = readFileSync(
      path.join(moduleDir, 'config/admin_dashboard_overview.url_config.ts'),
      'utf8',
    );
    const domainRoute = readFileSync(
      path.resolve(process.cwd(), 'src/app/frontend_admin/admin_dashboard/page.tsx'),
      'utf8',
    );
    expect(routeConfig).toContain("ROOT: '/admin/admin_dashboard/dashboard_overview'");
    expect(routeConfig).not.toContain('ADMIN_DASHBOARD_OVERVIEW_CANONICAL_ROUTE');
    expect(domainRoute).toContain('redirect(ADMIN_DASHBOARD_OVERVIEW_ROUTES.ROOT)');
  });

  it('forwards real date windows, branchId, currency, expenses, and renewalRate across overview APIs', async () => {
    apiFetchMock.mockReset();
    apiFetchMock.mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-1',
      data: {
        activeMembers: 42,
        totalMembers: 50,
        monthlyRevenueMinor: '250000',
        monthlyExpenseMinor: '50000',
        currency: 'USD',
      },
    });

    const overview = await fetchAdminDashboardOverview({
      branchId: 'br-1',
      range: 'custom',
      startDate: '2026-06-01',
      endDate: '2026-06-15',
    });
    expect(overview.currency).toBe('USD');
    expect(overview.monthlyRevenueMinor).toBe('250000');
    expect(apiFetchMock).toHaveBeenCalledWith(
      '/api/v1/admin/dashboard/overview?branchId=br-1&range=custom&startDate=2026-06-01&endDate=2026-06-15',
      { method: 'GET' },
    );

    apiFetchMock.mockResolvedValueOnce({
      success: true,
      message: 'OK',
      requestId: 'req-2',
      data: {
        currency: 'USD',
        branchSummary: [
          {
            branchId: 'br-1',
            branchName: 'Karol Bagh Central',
            city: 'New Delhi',
            managerName: 'Vikram Singh',
            activeMembers: 45,
            occupiedSeats: 40,
            totalSeats: 50,
            revenueMinor: '450000',
            expensesMinor: '120000',
            renewalRate: 90,
            openComplaints: 1,
          },
        ],
      },
    });

    const summary = await fetchAdminDashboardBranchSummary({
      branchId: 'br-1',
      range: 'today',
    });
    expect(summary.currency).toBe('USD');
    expect(summary.branchSummary?.[0]?.expensesMinor).toBe('120000');
    expect(summary.branchSummary?.[0]?.renewalRate).toBe(90);
    expect(apiFetchMock).toHaveBeenLastCalledWith(
      '/api/v1/admin/dashboard/overview/branch-summary?branchId=br-1&range=today',
      { method: 'GET' },
    );
    expect(formatAdminDashboardCurrency(1500, 'en', 'USD')).toContain('$1,500');
  });

  it('renders distinct pulse badge labels and populated leaderboard rows with accessible progressbar', async () => {
    renderOverview('en');

    await waitFor(() => {
      expect(screen.getAllByText(/Central Study Branch 1/).length).toBeGreaterThan(0);
    });
    expect(screen.getByText('Open Queue')).toBeTruthy();
    expect(screen.getByText('Reconciliation')).toBeTruthy();
    expect(screen.getByText('Upcoming')).toBeTruthy();
    expect(screen.getByText('Status')).toBeTruthy();
    expect(screen.getAllByRole('progressbar').length).toBeGreaterThan(0);
  });

  it('renders localized Hindi labels, bottleneck text, and sort aria labels cleanly', async () => {
    renderOverview('hi');

    expect(screen.getByRole('heading', { name: hi.ADMIN_DASHBOARD.LIBRARY_OVERVIEW_TITLE })).toBeTruthy();
    await waitFor(() => {
      expect(screen.getAllByText(/खुली शिकायत/).length).toBeGreaterThan(0);
    });
    expect(screen.getByText(hi.ADMIN_DASHBOARD.PULSE_COMPLAINTS_BADGE)).toBeTruthy();
    expect(
      screen.getByRole('button', {
        name: hi.ADMIN_DASHBOARD.SORT_HEADER_ASC_ARIA.replace('{label}', hi.ADMIN_DASHBOARD.COL_BRANCH),
      }),
    ).toBeTruthy();
  });

  it('shows empty state when branch leaderboard returns zero rows', async () => {
    apiFetchMock.mockImplementation(async (url: string) => {
      if (url.includes('/branch-summary')) {
        return ADMIN_DASHBOARD_OVERVIEW_SCENARIOS.EMPTY_DATA.leaderboardEnvelope;
      }
      return ADMIN_DASHBOARD_OVERVIEW_SCENARIOS.EMPTY_DATA.overviewEnvelope;
    });

    renderOverview('en');
    await waitFor(() => {
      expect(screen.getByText('No branch metrics found')).toBeTruthy();
    });
  });

  it('shows sanitized error banner and allows retry recovery on 500 server errors', async () => {
    let shouldFail = true;
    apiFetchMock.mockImplementation(async (url: string) => {
      if (shouldFail) {
        throw new ApiResponseError('Request failed with status 500', { statusCode: 500 });
      }
      if (url.includes('/branch-summary')) {
        return ADMIN_DASHBOARD_OVERVIEW_SCENARIOS.ACTIVE_RECORDS.leaderboardEnvelope;
      }
      return ADMIN_DASHBOARD_OVERVIEW_SCENARIOS.ACTIVE_RECORDS.overviewEnvelope;
    });

    renderOverview('en');
    await waitFor(() => {
      expect(screen.getByText('Failed to load dashboard overview')).toBeTruthy();
    });
    expect(screen.queryByText(/Request failed with status 500/i)).toBeNull();
    expect(screen.getByText('Status: Sync failed')).toBeTruthy();

    shouldFail = false;
    fireEvent.click(screen.getByTestId('admin_dashboard_dashboard_overview-error-retry'));
    await waitFor(() => {
      expect(screen.queryByText('Failed to load dashboard overview')).toBeNull();
    });
  });

  it('shows inline validation error when custom start date is after end date', () => {
    mockSearchParams = new URLSearchParams('range=custom&from=2026-06-20&to=2026-06-10');
    renderOverview('en');
    expect(screen.getAllByText('Start date must be on or before end date.').length).toBeGreaterThan(0);
  });

  it('includes role, userId, libraryId, and branchId in query keys for strict tenant isolation', () => {
    const scopeA = { libraryId: 'lib-1', branchId: 'br-1', userId: 'u-1', role: 'admin' };
    const scopeB = { libraryId: 'lib-1', branchId: 'br-1', userId: 'u-2', role: 'admin' };
    expect(buildDashboardScopeKey(scopeA)).not.toBe(buildDashboardScopeKey(scopeB));
    expect(adminDashboardOverviewQueryKeys.all(scopeA)).not.toEqual(
      adminDashboardOverviewQueryKeys.all(scopeB),
    );
  });

  it('masks raw JS, timeout, and 5xx error messages via resolveAdminDashboardErrorMessage', () => {
    const t = (key: string) => en.ADMIN_DASHBOARD[key as keyof typeof en.ADMIN_DASHBOARD] ?? key;
    expect(resolveAdminDashboardErrorMessage(new Error('Failed to fetch'), t, 'LOAD_FAILED')).toBe(
      en.ADMIN_DASHBOARD.ERRORS_NETWORK,
    );
    expect(resolveAdminDashboardErrorMessage(new Error('Request timed out'), t, 'LOAD_FAILED')).toBe(
      en.ADMIN_DASHBOARD.ERRORS_TIMEOUT,
    );
    expect(
      resolveAdminDashboardErrorMessage(
        new ApiResponseError('DATABASE_CRASH_STACK', { statusCode: 500 }),
        t,
        'LOAD_FAILED',
      ),
    ).toBe(en.ADMIN_DASHBOARD.LOAD_FAILED);
    expect(
      resolveAdminDashboardErrorMessage(
        new ApiResponseError('Invalid branch filter selected.', { statusCode: 400 }),
        t,
        'LOAD_FAILED',
      ),
    ).toBe('Invalid branch filter selected.');
  });

  it('isolates section render crashes inside AdminDashboardOverviewSectionErrorBoundary', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const BrokenWidget = () => {
      throw new Error('Boom');
    };
    render(
      <NextIntlClientProvider locale="en" messages={en}>
        <div>
          <AdminDashboardOverviewSectionErrorBoundary sectionName="kpis">
            <BrokenWidget />
          </AdminDashboardOverviewSectionErrorBoundary>
          <div>Healthy Sibling Section</div>
        </div>
      </NextIntlClientProvider>,
    );
    expect(screen.getByText('This section could not be displayed')).toBeTruthy();
    expect(screen.getByText('Healthy Sibling Section')).toBeTruthy();
    spy.mockRestore();
  });
});

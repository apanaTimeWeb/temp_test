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
    expect(screen.queryByText('No live Library KPI endpoint')).toBeNull();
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

  it('renders live data-driven pulse badge labels and populated leaderboard rows with sticky bottleneck column', async () => {
    renderOverview('en');

    await waitFor(() => {
      expect(screen.getAllByText(/Central Study Branch 1/).length).toBeGreaterThan(0);
    });
    expect(screen.getByText('5 Open')).toBeTruthy();
    expect(screen.getByText('Due Now')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'View members' }).getAttribute('href')).toBe('/admin/admin_members/members_directory');
    expect(screen.getByRole('link', { name: 'Open locker matrix' }).getAttribute('href')).toBe('/admin/admin_lockers/lockers_matrix');
    expect(screen.getByText('19 Expiring')).toBeTruthy();
    expect(screen.getByText('78% Used')).toBeTruthy();
    expect(screen.getAllByRole('progressbar').length).toBeGreaterThan(0);
    const bottleneckHeader = screen.getByRole('columnheader', { name: en.ADMIN_DASHBOARD.LEADERBOARD_COL_BOTTLENECK_ALERT });
    expect(bottleneckHeader.className).toContain('sticky');
    expect(bottleneckHeader.className).toContain('end-0');
    expect(bottleneckHeader.className).toContain('bg-surface-highlight');
  });

  it('renders localized Hindi labels, live pulse badges, bottleneck text, and sort aria labels cleanly', async () => {
    renderOverview('hi');

    expect(screen.getByRole('heading', { name: hi.ADMIN_DASHBOARD.LIBRARY_OVERVIEW_TITLE })).toBeTruthy();
    await waitFor(() => {
      expect(screen.getAllByText(/खुली शिकायत/).length).toBeGreaterThan(0);
    });
    expect(screen.getByText(hi.ADMIN_DASHBOARD.PULSE_COMPLAINTS_BADGE_OPEN.replace('{count}', '5'))).toBeTruthy();
    expect(screen.getByText(hi.ADMIN_DASHBOARD.PULSE_SETTLEMENT_BADGE_DUE)).toBeTruthy();
    expect(screen.getByText(hi.ADMIN_DASHBOARD.PULSE_RENEWALS_BADGE_COUNT.replace('{count}', '19'))).toBeTruthy();
    expect(screen.getByText(hi.ADMIN_DASHBOARD.PULSE_FACILITY_BADGE_USED.replace('{percent}', '78'))).toBeTruthy();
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
    expect(screen.getByText('All Clear')).toBeTruthy();
    expect(screen.getByText('Settled')).toBeTruthy();
    expect(screen.getByText('Up to Date')).toBeTruthy();
    expect(screen.getByText('No Lockers')).toBeTruthy();
    const kpis = within(screen.getByRole('region', { name: en.ADMIN_DASHBOARD.KPI_SECTION_LABEL }));
    expect(kpis.getAllByText('0')).toHaveLength(2);
    expect(kpis.getByText('0%')).toBeTruthy();
  });

  it('shows the active-member share and the exact one-paise profit in both leaderboard layouts', async () => {
    const fixture = ADMIN_DASHBOARD_OVERVIEW_SCENARIOS.ACTIVE_RECORDS;
    apiFetchMock.mockImplementation(async (url: string) => url.includes('/branch-summary')
      ? { ...fixture.leaderboardEnvelope, data: { currency: 'INR', branchSummary: [{
        branchId: 'branch-1', branchName: 'Central', revenueMinor: '99950', expensesMinor: '99949', renewalRate: 75,
      }] } }
      : fixture.overviewEnvelope);
    renderOverview();
    await waitFor(() => expect(screen.getAllByText('+₹0.01')).toHaveLength(2));
    expect(screen.getAllByText('₹999.50')).toHaveLength(2);
    expect(screen.getAllByText('₹999.49')).toHaveLength(2);
    expect(screen.getAllByText('75%')).toHaveLength(2);
    expect(screen.getAllByText(en.ADMIN_DASHBOARD.LEADERBOARD_ACTIVE_MEMBER_PCT)).toHaveLength(2);
  });

  it('shows neutral break-even and no-warning states and includes manager details on mobile', async () => {
    const fixture = ADMIN_DASHBOARD_OVERVIEW_SCENARIOS.ACTIVE_RECORDS;
    apiFetchMock.mockImplementation(async (url: string) => url.includes('/branch-summary')
      ? { ...fixture.leaderboardEnvelope, data: { currency: 'INR', branchSummary: [{
        branchId: 'branch-1', branchName: 'West', managerName: 'Asha', city: 'Pune',
        occupiedSeats: 1, totalSeats: 2, revenueMinor: '100', expensesMinor: '100', openComplaints: 0,
      }] } }
      : fixture.overviewEnvelope);
    renderOverview();
    const desktop = (await screen.findByText('West')).closest('tr')!;
    const mobile = screen.getByText(/#1.*West/).closest('article')!;
    for (const container of [desktop, mobile]) {
      expect(container.textContent).toContain('Pune');
      expect(container.textContent).toContain('Asha');
      expect(within(container).getByText('₹0.00').classList.contains('text-text-secondary')).toBe(true);
      expect(container.querySelector('.lucide-shield-alert')).toBeNull();
      expect(within(container).getByText('—')).toBeTruthy();
    }
  });

  it('shows the API branch count and applies the selected period only to collections', async () => {
    mockSearchParams = new URLSearchParams('range=today');
    renderOverview();
    const kpis = within(screen.getByRole('region', { name: en.ADMIN_DASHBOARD.KPI_SECTION_LABEL }));
    expect(await kpis.findByText('125')).toBeTruthy();
    const cards = kpis.getAllByRole('article');
    for (const card of cards) {
      expect(card.querySelector('svg[viewBox="0 0 150 45"]')).toBeNull();
      const badge = within(card).queryByText(en.ADMIN_DASHBOARD.HORIZON_TODAY);
      expect(Boolean(badge)).toBe(Boolean(within(card).queryByText(en.ADMIN_DASHBOARD.KPI_REVENUE_TODAY)));
    }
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
    const kpis = within(screen.getByRole('region', { name: en.ADMIN_DASHBOARD.KPI_SECTION_LABEL }));
    expect(kpis.getAllByText('—')).toHaveLength(4);

    shouldFail = false;
    fireEvent.click(screen.getByTestId('admin_dashboard_dashboard_overview-error-retry'));
    await waitFor(() => {
      expect(screen.queryByText('Failed to load dashboard overview')).toBeNull();
    });
    expect(kpis.getByText('125')).toBeTruthy();
  });

  it('shows inline validation error when custom start date is after end date', () => {
    mockSearchParams = new URLSearchParams('range=custom&from=2026-06-20&to=2026-06-10');
    renderOverview('en');
    expect(screen.getAllByText(en.ADMIN_DASHBOARD.CUSTOM_DATE_INVALID_RANGE).length).toBeGreaterThan(0);
  });

  it.each(['', '&from=2026-06-10', '&to=2026-06-10', '&from=2026-02-30&to=2026-03-01'])(
    'keeps both queries idle for an invalid custom window %s', (params) => {
      mockSearchParams = new URLSearchParams('range=custom' + params);
      renderOverview();
      const sync = screen.getByTestId('admin_dashboard_dashboard_overview-sync-button');
      expect(sync.hasAttribute('disabled')).toBe(true);
      fireEvent.click(sync);
      expect(screen.getByRole('alert').textContent).toBe(en.ADMIN_DASHBOARD.CUSTOM_DATE_INVALID_RANGE);
      expect(apiFetchMock).not.toHaveBeenCalled();
    },
  );

  it('loads both dashboard resources after completing a same-day custom range', async () => {
    mockSearchParams = new URLSearchParams('range=custom&from=2028-02-29');
    renderOverview();
    expect(apiFetchMock).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText(en.ADMIN_DASHBOARD.DATE_TO), { target: { value: '2028-02-29' } });
    await waitFor(() => expect(apiFetchMock).toHaveBeenCalledTimes(2));
    const urls = apiFetchMock.mock.calls.map(([url]) => new URL(url, 'http://localhost'));
    expect(urls.map(url => url.pathname).sort()).toEqual(['/api/v1/admin/dashboard/overview', '/api/v1/admin/dashboard/overview/branch-summary']);
    for (const url of urls) {
      expect(url.searchParams.get('startDate')).toBe('2028-02-29');
      expect(url.searchParams.get('endDate')).toBe('2028-02-29');
    }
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
        new ApiResponseError('relation "admin_members" violates foreign key constraint', { statusCode: 400 }),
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

  it('sorts huge BigInt revenue/profit values accurately without Number precision loss', async () => {
    const fixture = ADMIN_DASHBOARD_OVERVIEW_SCENARIOS.ACTIVE_RECORDS;
    apiFetchMock.mockImplementation(async (url: string) => url.includes('/branch-summary')
      ? {
          ...fixture.leaderboardEnvelope,
          data: {
            currency: 'INR',
            branchSummary: [
              { branchId: 'b-low', branchName: 'Low Huge', revenueMinor: '900719925474099300', expensesMinor: '0' },
              { branchId: 'b-high', branchName: 'High Huge', revenueMinor: '900719925474099301', expensesMinor: '0' },
            ],
          },
        }
      : fixture.overviewEnvelope);
    renderOverview('en');
    await waitFor(() => expect(screen.getAllByText('High Huge').length).toBeGreaterThan(0));
    const table = screen.getByRole('table');
    const bodyRows = within(table).getAllByRole('row').slice(1);
    expect(bodyRows[0]?.textContent).toContain('High Huge');
    expect(bodyRows[1]?.textContent).toContain('Low Huge');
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

  it('removes dead no-live-API, book-library, and fake trend locale keys with EN/HI parity', () => {
    const enKeys = Object.keys(en.ADMIN_DASHBOARD).sort();
    const hiKeys = Object.keys(hi.ADMIN_DASHBOARD).sort();
    expect(enKeys).toEqual(hiKeys);
    for (const deadKey of [
      'LIBRARY_CATALOG_TITLE',
      'LIBRARY_CATALOG_UNAVAILABLE',
      'LIBRARY_CIRCULATION_TITLE',
      'LIBRARY_CIRCULATION_UNAVAILABLE',
      'LIBRARY_DATA_PENDING_TITLE',
      'LIBRARY_DATA_PENDING_DESCRIPTION',
      'KPI_BRANCHES_TREND_ALL',
      'KPI_BRANCHES_TREND_SINGLE',
      'KPI_MEMBERS_TREND',
      'KPI_OCCUPANCY_TREND',
      'KPI_REVENUE_TREND',
    ]) {
      expect(enKeys).not.toContain(deadKey);
    }
    expect(en.ADMIN_DASHBOARD.LIBRARY_MEMBERS_UNAVAILABLE).not.toMatch(/not shown without/i);
  });
});

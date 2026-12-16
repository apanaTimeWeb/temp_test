import {
  fetchAdminDashboardBranchSummary,
  fetchAdminDashboardOverview,
} from '@/app/frontend_admin/admin_dashboard/dashboard_overview/api/admin_dashboard_overview.api';
import AdminDashboardOverviewMain from '@/app/frontend_admin/admin_dashboard/dashboard_overview/components/AdminDashboardOverviewMain';
import en from '@/app/frontend_admin/admin_dashboard/dashboard_overview/locales/admin_dashboard_overview_en.json';
import { formatAdminDashboardCurrency } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/utils/formatAdminDashboardCurrency';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render,screen,within } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe,expect,it,vi } from 'vitest';

const { apiFetchMock } = vi.hoisted(() => ({
  apiFetchMock: vi.fn(async () => ({ success: true, data: {} })),
}));

vi.mock('@/lib/api', () => ({
  apiFetch: apiFetchMock,
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => '/admin/admin_dashboard/dashboard_overview',
  useSearchParams: () => new URLSearchParams(),
}));

const moduleDir = path.resolve(process.cwd(), 'src/app/frontend_admin/admin_dashboard/dashboard_overview');
function renderOverview() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <NextIntlClientProvider locale="en" messages={en}>
        <AdminDashboardOverviewMain />
      </NextIntlClientProvider>
    </QueryClientProvider>,
  );
}

describe('Admin dashboard overview canonical route and behavior', () => {
  it('renders the overview and only routes into the requested active domains', () => {
    renderOverview();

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

  it('uses the canonical leaf route config and the domain redirect', () => {
    const routeConfig = readFileSync(
      path.join(moduleDir, 'config/admin_dashboard_overview.url_config.ts'),
      'utf8',
    );
    const domainRoute = readFileSync(path.resolve(process.cwd(), 'src/app/frontend_admin/admin_dashboard/page.tsx'), 'utf8');
    expect(routeConfig).toContain("ROOT: '/admin/admin_dashboard/dashboard_overview'");
    expect(domainRoute).toContain('redirect(ADMIN_DASHBOARD_OVERVIEW_CANONICAL_ROUTE)');
  });

  it('forwards real date windows, branchId, currency, expenses, and renewalRate across overview APIs', async () => {
    apiFetchMock.mockReset();
    apiFetchMock.mockResolvedValueOnce({
      success: true,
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
});

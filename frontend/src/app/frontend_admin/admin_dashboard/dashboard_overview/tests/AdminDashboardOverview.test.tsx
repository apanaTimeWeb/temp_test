import AdminDashboardOverviewMain from '@/app/frontend_admin/admin_dashboard/dashboard_overview/components/AdminDashboardOverviewMain';
import en from '@/app/frontend_admin/admin_dashboard/dashboard_overview/locales/admin_dashboard_overview_en.json';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render,screen,within } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe,expect,it,vi } from 'vitest';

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
});

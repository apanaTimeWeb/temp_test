// @vitest-environment jsdom
import * as reportsApi from '@/app/frontend_manager/manager_dashboard/dashboard_reports/api/manager_dashboard_reports.api';
import ManagerDashboardReportsPage from '@/app/frontend_manager/manager_dashboard/dashboard_reports/components/manager_dashboard_reports_views/ManagerDashboardReportsPage';
import messages from '@/app/frontend_manager/manager_dashboard/dashboard_reports/locales/manager_dashboard_reports_domain_en.json';
import { createManagerDashboardReportsTestQueryClient } from '@/app/frontend_manager/manager_dashboard/dashboard_reports/tests/harness/bootstrap';
import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const replaceMock = vi.fn();
let currentSearchParams = new URLSearchParams();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: replaceMock, push: vi.fn() }),
  useSearchParams: () => currentSearchParams,
}));

vi.mock('@/app/frontend_manager/manager_dashboard/dashboard_reports/components/manager_dashboard_reports_charts/ManagerDashboardReportsChartsGrid', () => ({
  ManagerDashboardReportsChartsGrid: () => <div data-testid="mock-charts-grid" />,
}));

function renderReportsPage() {
  const queryClient = createManagerDashboardReportsTestQueryClient();
  return render(
    <QueryClientProvider client={queryClient}>
      <NextIntlClientProvider locale="en" messages={messages}>
        <ManagerDashboardReportsPage />
      </NextIntlClientProvider>
    </QueryClientProvider>,
  );
}

describe('ManagerDashboardReportsPage behavioral integration', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    replaceMock.mockReset();
    currentSearchParams = new URLSearchParams();
  });

  it('renders loading skeleton first and then renders live report KPIs', async () => {
    vi.spyOn(reportsApi, 'fetchManagerReports').mockResolvedValue({
      kpiCards: [{ title: 'Active Members', value: '142', icon: 'Users', trend: '+8%' }],
      occupancyData: [],
      growthData: [],
      attendanceData: [],
      absenteesChartData: [],
      complaintsData: [],
      absenteeRows: [],
      conversionRows: [],
      seatRows: [],
      lockerRows: [],
      maintenanceRows: [],
    });

    renderReportsPage();
    expect(screen.getByTestId('manager-reports-loading-skeleton')).toBeTruthy();
    expect(await screen.findByText('142')).toBeTruthy();
    expect(screen.getByTestId('mock-charts-grid')).toBeTruthy();
  });

  it('renders error state with retry button and refetches on click', async () => {
    const spy = vi
      .spyOn(reportsApi, 'fetchManagerReports')
      .mockRejectedValueOnce(new Error('Network down'))
      .mockRejectedValueOnce(new Error('Network down'))
      .mockRejectedValueOnce(new Error('Network down'))
      .mockRejectedValueOnce(new Error('Network down'))
      .mockResolvedValueOnce({
        kpiCards: [{ title: 'Active Members', value: '99', icon: 'Users' }],
        occupancyData: [],
        growthData: [],
        attendanceData: [],
        absenteesChartData: [],
        complaintsData: [],
        absenteeRows: [],
        conversionRows: [],
        seatRows: [],
        lockerRows: [],
        maintenanceRows: [],
      });

    renderReportsPage();
    const retryBtn = await screen.findByRole('button', { name: /Retry/i });
    fireEvent.click(retryBtn);

    expect(await screen.findByText('99')).toBeTruthy();
    expect(spy).toHaveBeenCalledTimes(5);
  });

  it('syncs date range selection to URL search params', async () => {
    vi.spyOn(reportsApi, 'fetchManagerReports').mockResolvedValue({
      kpiCards: [],
      occupancyData: [],
      growthData: [],
      attendanceData: [],
      absenteesChartData: [],
      complaintsData: [],
      absenteeRows: [],
      conversionRows: [],
      seatRows: [],
      lockerRows: [],
      maintenanceRows: [],
    });

    renderReportsPage();
    const weekBtn = await screen.findByRole('button', { name: 'This Week' });
    fireEvent.click(weekBtn);

    await waitFor(() => {
      expect(replaceMock).toHaveBeenCalledWith(
        '/frontend_manager/manager_dashboard/dashboard_reports?range=This+Week',
      );
    });
    expect(document.getElementById('manager-reports-date-range')).toBeNull();
  });

  it('blocks API fetch, shows alert, and disables Export CSV for future custom endDate', async () => {
    currentSearchParams = new URLSearchParams('mode=custom&startDate=2026-12-01&endDate=2099-12-31');
    const spy = vi.spyOn(reportsApi, 'fetchManagerReports');

    renderReportsPage();

    const alerts = await screen.findAllByRole('alert');
    expect(alerts.length).toBeGreaterThanOrEqual(1);
    expect(spy).not.toHaveBeenCalled();
    const exportBtn = screen.getByRole('button', { name: /Export CSV/i });
    expect((exportBtn as HTMLButtonElement).disabled).toBe(true);
  });
});

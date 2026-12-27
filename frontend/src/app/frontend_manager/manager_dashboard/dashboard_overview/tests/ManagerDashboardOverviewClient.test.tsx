// @vitest-environment jsdom
import * as dashboardApi from '@/app/frontend_manager/manager_dashboard/dashboard_overview/api/manager_dashboard_overview.api';
import { ManagerDashboardOverviewClient } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/components/manager_dashboard_overview_views/ManagerDashboardOverviewClient';
import messages from '@/app/frontend_manager/manager_dashboard/dashboard_overview/locales/manager_dashboard_overview_domain_en.json';
import { ManagerDashboardOverviewDataSchema } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/schemas/ManagerDashboardOverviewSchema';
import { createManagerDashboardOverviewTestQueryClient } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/tests/harness/bootstrap';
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

function renderDashboard() {
  const queryClient = createManagerDashboardOverviewTestQueryClient();
  return render(
    <QueryClientProvider client={queryClient}>
      <NextIntlClientProvider locale="en" messages={messages}>
        <ManagerDashboardOverviewClient />
      </NextIntlClientProvider>
    </QueryClientProvider>,
  );
}

describe('ManagerDashboardOverviewClient behavioral integration', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    replaceMock.mockReset();
    currentSearchParams = new URLSearchParams();
  });

  it('renders loading skeleton first and then renders live backend KPI, seat, and activity data', async () => {
    const payload = ManagerDashboardOverviewDataSchema.parse({
      kpiData: [{ title: 'Total Students', value: 142, trend: '+8%', icon: 'Users' }],
      seatData: [{ id: 'A-01', status: 'occupied' }],
      actionItems: [{ title: 'Fees due today', count: '4' }],
      recentAdmissions: [{ name: 'Aarav Sharma', smartId: 'LIB-101', shift: 'Morning' }],
      recentEnquiries: [{ name: 'Neha Patel', phone: '9876543210', status: 'New' }],
    });

    vi.spyOn(dashboardApi, 'fetchManagerDashboardData').mockResolvedValue(payload);

    renderDashboard();
    expect(screen.getByTestId('manager-dashboard-loading-skeleton')).toBeTruthy();

    expect(await screen.findByText('142')).toBeTruthy();
    expect(screen.getByText('A-01')).toBeTruthy();
    expect(screen.getByText('Aarav Sharma')).toBeTruthy();
    expect(screen.getByText('Neha Patel')).toBeTruthy();
    expect(dashboardApi.fetchManagerDashboardData).toHaveBeenCalledWith({
      timeRange: 'today',
      startDate: undefined,
      endDate: undefined,
      branchId: undefined,
    });
  });

  it('renders empty state components when backend returns empty arrays', async () => {
    const emptyPayload = ManagerDashboardOverviewDataSchema.parse({
      kpiData: [],
      seatData: [],
      actionItems: [],
      recentAdmissions: [],
      recentEnquiries: [],
    });
    vi.spyOn(dashboardApi, 'fetchManagerDashboardData').mockResolvedValue(emptyPayload);

    renderDashboard();

    expect(await screen.findByTestId('manager-dashboard-kpi-empty')).toBeTruthy();
    expect(screen.getByTestId('manager-dashboard-seat-matrix-empty')).toBeTruthy();
    expect(screen.getByTestId('manager-dashboard-action-items-empty')).toBeTruthy();
  });

  it('renders error state with retry CTA and refetches on click', async () => {
    const payload = ManagerDashboardOverviewDataSchema.parse({
      kpiData: [{ title: 'Total Students', value: 12, trend: '+1%', icon: 'Users' }],
      seatData: [],
      actionItems: [],
      recentAdmissions: [],
      recentEnquiries: [],
    });

    const spy = vi
      .spyOn(dashboardApi, 'fetchManagerDashboardData')
      .mockRejectedValueOnce(new Error('Network failure'))
      .mockResolvedValueOnce(payload);

    renderDashboard();

    const retryBtn = await screen.findByRole('button', { name: /Retry/i });
    fireEvent.click(retryBtn);

    expect(await screen.findByText('12')).toBeTruthy();
    expect(spy).toHaveBeenCalledTimes(2);
  });

  it('syncs timeRange selection to URL search params', async () => {
    const emptyPayload = ManagerDashboardOverviewDataSchema.parse({
      kpiData: [],
      seatData: [],
      actionItems: [],
      recentAdmissions: [],
      recentEnquiries: [],
    });
    vi.spyOn(dashboardApi, 'fetchManagerDashboardData').mockResolvedValue(emptyPayload);

    renderDashboard();
    const weekBtn = await screen.findByRole('button', { name: 'This Week' });
    fireEvent.click(weekBtn);

    await waitFor(() => {
      expect(replaceMock).toHaveBeenCalledWith(
        '/frontend_manager/manager_dashboard/dashboard_overview?timeRange=this_week',
      );
    });
  });

  it('uses ?branchId=, Live badges on snapshots, and correct operational CTA links', async () => {
    currentSearchParams = new URLSearchParams('timeRange=this_week&branchId=branch-123');
    const payload = ManagerDashboardOverviewDataSchema.parse({
      kpiData: [{ title: 'Total Members', value: 50, trend: '50 active', icon: 'Users' }],
      seatData: [
        { id: 'M-1', status: 'maintenance' },
        { id: 'B-1', status: 'broken' },
      ],
      actionItems: [{ title: 'Fees due today', count: '2' }],
      recentAdmissions: [
        { name: 'Asha', smartId: 'PENDING', shift: 'Morning' },
        { name: 'Riya', smartId: 'PENDING', shift: 'Evening' },
      ],
      recentEnquiries: [],
      liveShift: {
        currentShiftName: 'Evening Shift',
        shiftTiming: '14:00 - 20:00',
        timeRemaining: 'Ends in 2h',
        activeOccupancy: 10,
        totalCapacity: 20,
        overstayCount: 3,
      },
      cashDrawer: {
        cashInDrawerMinor: 50000,
        digitalCollectionsMinor: 25000,
        totalCollectionsMinor: 75000,
        currency: 'INR',
        settlementStatus: 'pending',
      },
      operationalAlerts: { dropoutRiskCount: 2, facilityTicketsCount: 1, hotLeadsCount: 4 },
    });
    vi.spyOn(dashboardApi, 'fetchManagerDashboardData').mockResolvedValue(payload);

    renderDashboard();

    await screen.findByText('Evening Shift');
    expect(dashboardApi.fetchManagerDashboardData).toHaveBeenCalledWith({
      timeRange: 'this_week',
      startDate: undefined,
      endDate: undefined,
      branchId: 'branch-123',
    });
    expect(screen.getAllByText('Live').length).toBeGreaterThanOrEqual(4);
    expect(screen.getByText('4 Open Enquiries')).toBeTruthy();
    expect(screen.getByRole('link', { name: /3 Overstay Alerts/i }).getAttribute('href')).toBe(
      '/frontend_manager/manager_attendance/attendance_daily',
    );
    expect(screen.getByRole('link', { name: /2 Consecutive Absentees/i }).getAttribute('href')).toBe(
      '/frontend_manager/manager_attendance/attendance_absentee_report',
    );
    expect(screen.getByRole('link', { name: /Open Daily Settlement/i }).getAttribute('href')).toBe(
      '/frontend_manager/manager_accounts_assets/accounts_daily_settlement',
    );
    expect(screen.getByLabelText(/seat M-1 \(Maintenance\)/i)).toBeTruthy();
    expect(screen.getByLabelText(/seat B-1 \(Broken\)/i)).toBeTruthy();
  });

  it('blocks API fetch and shows validation error for future custom endDate', async () => {
    currentSearchParams = new URLSearchParams('timeRange=custom&startDate=2026-12-01&endDate=2099-12-31');
    const spy = vi.spyOn(dashboardApi, 'fetchManagerDashboardData');

    renderDashboard();

    const alerts = await screen.findAllByRole('alert');
    expect(alerts.length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/End date cannot be in the future/i).length).toBeGreaterThanOrEqual(1);
    expect(spy).not.toHaveBeenCalled();
  });
});

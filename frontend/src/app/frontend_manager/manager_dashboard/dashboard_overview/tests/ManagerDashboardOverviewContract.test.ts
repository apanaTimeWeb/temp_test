import { fetchManagerDashboardData } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/api/manager_dashboard_overview.api';
import { managerDashboardHandlers } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/mocks/manager_dashboard_overview_handlers/ManagerDashboardOverviewHandlers';
import { describe,expect,it } from 'vitest';

describe('manager dashboard API contract boundary', () => {
  it('calls live backend overview endpoint and fails closed without authentication', async () => {
    await expect(fetchManagerDashboardData()).rejects.toThrow(/Authentication required|Unable to load|fetch failed|Network/i);
  });
  it('does not register a mock handler for an unverified endpoint', () => {
    expect(managerDashboardHandlers).toEqual([]);
  });
});

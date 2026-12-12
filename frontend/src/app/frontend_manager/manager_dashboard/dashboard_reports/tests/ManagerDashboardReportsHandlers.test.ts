import { fetchManagerReports } from '@/app/frontend_manager/manager_dashboard/dashboard_reports/api/manager_dashboard_reports.api';
import { MANAGER_DASHBOARD_REPORTS_API,MANAGER_DASHBOARD_REPORTS_ROUTES } from '@/app/frontend_manager/manager_dashboard/dashboard_reports/config/manager_dashboard_reports.url_config';
import { managerReportsHandlers } from '@/app/frontend_manager/manager_dashboard/dashboard_reports/mocks/manager_dashboard_reports_handlers/ManagerDashboardReportsHandlers';
import { describe,expect,it } from 'vitest';

describe('Manager Reports API contract guard', () => {
  it('keeps the browser route separate from the live API contract', () => {
    expect(MANAGER_DASHBOARD_REPORTS_ROUTES.REPORTS).toBe('/frontend_manager/manager_dashboard/dashboard_reports');
    expect(MANAGER_DASHBOARD_REPORTS_API.REPORTS).toBe('/api/v1/manager/dashboard/reports');
  });
  it('does not register a fake JSON handler on the browser route', () => {
    expect(managerReportsHandlers).toEqual([]);
  });
  it('fails closed on live endpoint errors instead of falling back to mock data', async () => {
    await expect(fetchManagerReports('This Month')).rejects.toThrow();
  });
});

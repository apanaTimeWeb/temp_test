import {
  getManagerReportsQueryKey,
  MANAGER_DASHBOARD_REPORTS_QUERY_KEYS,
} from '@/app/frontend_manager/manager_dashboard/dashboard_reports/api/manager_dashboard_reports.query_keys';
import { describe, expect, it } from 'vitest';

describe('ManagerDashboardReportsQueryKeys', () => {
  it('uses tenant-scoped canonical module namespace', () => {
    const scopeA = { tenantId: 'gym-a', branchId: 'branch-1', userId: 'mgr-1' };
    const scopeB = { tenantId: 'gym-b', branchId: 'branch-1', userId: 'mgr-1' };
    expect(getManagerReportsQueryKey('This Month', scopeA)[0]).toBe('manager_dashboard_reports');
    expect(MANAGER_DASHBOARD_REPORTS_QUERY_KEYS.report(scopeA, { dateRange: 'This Month' })).not.toEqual(
      MANAGER_DASHBOARD_REPORTS_QUERY_KEYS.report(scopeB, { dateRange: 'This Month' }),
    );
  });
});

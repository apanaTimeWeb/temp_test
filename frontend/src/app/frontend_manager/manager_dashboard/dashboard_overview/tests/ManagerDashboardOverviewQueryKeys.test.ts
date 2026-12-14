import { MANAGER_DASHBOARD_QUERY_KEYS } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/api/manager_dashboard_overview.query_keys';
import { describe, expect, it } from 'vitest';

describe('ManagerDashboardOverviewQueryKeys', () => {
  it('uses tenant-scoped canonical module namespace and distinct resource keys', () => {
    const scopeA = { tenantId: 'gym-a', branchId: 'branch-1', userId: 'mgr-1' };
    const scopeB = { tenantId: 'gym-b', branchId: 'branch-1', userId: 'mgr-1' };
    expect(MANAGER_DASHBOARD_QUERY_KEYS.all(scopeA)).toEqual([
      'manager_dashboard_overview',
      'gym-a',
      'branch-1',
      'mgr-1',
    ]);
    expect(MANAGER_DASHBOARD_QUERY_KEYS.overview(scopeA, { timeRange: 'today' })).not.toEqual(
      MANAGER_DASHBOARD_QUERY_KEYS.overview(scopeB, { timeRange: 'today' }),
    );
  });
});

// RESPONSIBILITY: Tenant-, branch-, role-, and user-scoped TanStack Query key factory for dashboard_overview.
import type { AdminDashboardQueryTenantScope } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/types/admin_dashboard_overview.types';

export type QueryTenantScope = AdminDashboardQueryTenantScope;

export function buildDashboardScopeKey(scope: AdminDashboardQueryTenantScope): string {
  return `${scope.role}|${scope.userId}|${scope.libraryId ?? 'all'}|${scope.branchId ?? 'all'}`;
}

export const adminDashboardOverviewQueryKeys = {
  all: (scope: AdminDashboardQueryTenantScope) =>
    [
      'admin_dashboard_overview',
      {
        role: scope.role,
        userId: scope.userId,
        libraryId: scope.libraryId ?? null,
        branchId: scope.branchId ?? null,
      },
    ] as const,
  summary: (
    scope: AdminDashboardQueryTenantScope,
    window?: { range?: string; startDate?: string; endDate?: string },
  ) => [...adminDashboardOverviewQueryKeys.all(scope), 'summary', window ?? {}] as const,
  leaderboard: (
    scope: AdminDashboardQueryTenantScope,
    range: string,
    window?: { startDate?: string; endDate?: string },
  ) =>
    [
      ...adminDashboardOverviewQueryKeys.all(scope),
      'leaderboard',
      { range, ...(window ?? {}) },
    ] as const,
};

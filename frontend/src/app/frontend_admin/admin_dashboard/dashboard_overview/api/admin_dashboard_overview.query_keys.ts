export interface QueryTenantScope {
  libraryId?: string | null;
  branchId?: string | null;
}

export const adminDashboardOverviewQueryKeys = {
  all: (scope: QueryTenantScope) =>
    ['admin', 'dashboard', 'overview', { libraryId: scope.libraryId ?? null, branchId: scope.branchId ?? null }] as const,
  summary: (scope: QueryTenantScope) =>
    [...adminDashboardOverviewQueryKeys.all(scope), 'summary'] as const,
  leaderboard: (scope: QueryTenantScope, range: string) =>
    [...adminDashboardOverviewQueryKeys.all(scope), 'leaderboard', { range }] as const,
};

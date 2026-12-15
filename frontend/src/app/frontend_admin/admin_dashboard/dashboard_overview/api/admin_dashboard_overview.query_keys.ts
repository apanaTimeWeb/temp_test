export interface QueryTenantScope {
  libraryId?: string | null;
  branchId?: string | null;
}

export const adminDashboardOverviewQueryKeys = {
  all: (scope: QueryTenantScope) =>
    ['admin', 'dashboard', 'overview', { libraryId: scope.libraryId ?? null, branchId: scope.branchId ?? null }] as const,
  summary: (scope: QueryTenantScope, window?: { range?: string; startDate?: string; endDate?: string }) =>
    [...adminDashboardOverviewQueryKeys.all(scope), 'summary', window ?? {}] as const,
  leaderboard: (scope: QueryTenantScope, range: string, window?: { startDate?: string; endDate?: string }) =>
    [...adminDashboardOverviewQueryKeys.all(scope), 'leaderboard', { range, ...(window ?? {}) }] as const,
};

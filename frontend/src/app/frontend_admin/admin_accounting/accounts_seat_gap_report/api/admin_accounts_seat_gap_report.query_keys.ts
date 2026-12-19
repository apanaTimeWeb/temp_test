export interface QueryTenantScope {
  libraryId?: string | null;
  branchId?: string | null;
  userId?: string | null;
}

export interface AdminAccountsSeatGapReportFilters {
  shift?: string;
  status?: string;
  search?: string;
  startDate?: string;
  endDate?: string;
}

export const adminAccountsSeatGapReportQueryKeys = {
  all: (scope: QueryTenantScope) =>
    ['admin', 'accounting', 'seat-gap-report', { libraryId: scope.libraryId ?? null, branchId: scope.branchId ?? null }] as const,
  list: (scope: QueryTenantScope, filters?: AdminAccountsSeatGapReportFilters) =>
    [
      ...adminAccountsSeatGapReportQueryKeys.all(scope),
      'list',
      {
        shift: filters?.shift ?? 'all',
        status: filters?.status ?? 'all',
        search: filters?.search ?? '',
        startDate: filters?.startDate ?? '',
        endDate: filters?.endDate ?? '',
      },
    ] as const,
};

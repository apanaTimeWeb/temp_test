export interface QueryTenantScope {
  role?: string | null;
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

export function buildAccountsSeatGapReportScopeKey(scope: QueryTenantScope): string {
  return [scope.role ?? 'admin', scope.libraryId ?? '', scope.branchId ?? '', scope.userId ?? ''].join('|');
}

export const adminAccountsSeatGapReportQueryKeys = {
  all: (scope: QueryTenantScope) =>
    [
      'admin',
      'accounting',
      'seat-gap-report',
      {
        role: scope.role ?? 'admin',
        libraryId: scope.libraryId ?? null,
        branchId: scope.branchId ?? null,
        userId: scope.userId ?? null,
      },
    ] as const,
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

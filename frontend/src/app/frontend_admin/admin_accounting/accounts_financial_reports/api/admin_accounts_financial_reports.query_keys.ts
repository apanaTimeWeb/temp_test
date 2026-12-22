export interface QueryTenantScope {
  role?: string | null;
  libraryId?: string | null;
  branchId?: string | null;
  userId?: string | null;
}

export interface AdminAccountsFinancialReportsFilters {
  period: string;
  startDate?: string;
  endDate?: string;
}

export function buildAccountsFinancialReportsScopeKey(scope: QueryTenantScope): string {
  return [scope.role ?? 'admin', scope.libraryId ?? '', scope.branchId ?? '', scope.userId ?? ''].join('|');
}

export const adminAccountsFinancialReportsQueryKeys = {
  all: (scope: QueryTenantScope) =>
    [
      'admin',
      'accounting',
      'financial-reports',
      {
        role: scope.role ?? 'admin',
        libraryId: scope.libraryId ?? null,
        branchId: scope.branchId ?? null,
        userId: scope.userId ?? null,
      },
    ] as const,
  report: (scope: QueryTenantScope, filters: AdminAccountsFinancialReportsFilters) =>
    [
      ...adminAccountsFinancialReportsQueryKeys.all(scope),
      'report',
      {
        period: filters.period,
        startDate: filters.startDate ?? '',
        endDate: filters.endDate ?? '',
      },
    ] as const,
};

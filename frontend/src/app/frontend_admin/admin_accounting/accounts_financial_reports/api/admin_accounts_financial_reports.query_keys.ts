export interface QueryTenantScope {
  libraryId?: string | null;
  branchId?: string | null;
  userId?: string | null;
}

export interface AdminAccountsFinancialReportsFilters {
  period: string;
  startDate?: string;
  endDate?: string;
}

export const adminAccountsFinancialReportsQueryKeys = {
  all: (scope: QueryTenantScope) =>
    ['admin', 'accounting', 'financial-reports', { libraryId: scope.libraryId ?? null, branchId: scope.branchId ?? null }] as const,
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

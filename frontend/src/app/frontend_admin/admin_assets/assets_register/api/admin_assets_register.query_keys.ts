export interface QueryTenantScope {
  libraryId?: string | null;
  branchId?: string | null;
  userId?: string | null;
}

export interface AdminAssetsRegisterListFilters {
  tab?: string;
  category?: string;
  search?: string;
}

export const adminAssetsRegisterQueryKeys = {
  all: (scope: QueryTenantScope) =>
    ['admin', 'assets', 'register', { libraryId: scope.libraryId ?? null, branchId: scope.branchId ?? null }] as const,
  list: (scope: QueryTenantScope, filters?: AdminAssetsRegisterListFilters) =>
    [
      ...adminAssetsRegisterQueryKeys.all(scope),
      'list',
      {
        tab: filters?.tab ?? 'ALL',
        category: filters?.category ?? 'ALL',
        search: filters?.search ?? '',
      },
    ] as const,
  detail: (scope: QueryTenantScope, id: string) =>
    [...adminAssetsRegisterQueryKeys.all(scope), 'detail', id] as const,
  kpis: (scope: QueryTenantScope) =>
    [...adminAssetsRegisterQueryKeys.all(scope), 'kpis'] as const,
};

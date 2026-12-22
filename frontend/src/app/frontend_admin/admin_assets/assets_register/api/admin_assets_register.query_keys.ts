export interface QueryTenantScope {
  role?: string | null;
  libraryId?: string | null;
  branchId?: string | null;
  userId?: string | null;
}

export interface AdminAssetsRegisterListFilters {
  tab?: string;
  category?: string;
  search?: string;
}

export function buildAssetsRegisterScopeKey(scope: QueryTenantScope): string {
  return [scope.role ?? 'admin', scope.libraryId ?? '', scope.branchId ?? '', scope.userId ?? ''].join('|');
}

export const adminAssetsRegisterQueryKeys = {
  all: (scope: QueryTenantScope) =>
    [
      'admin',
      'assets',
      'register',
      {
        role: scope.role ?? 'admin',
        libraryId: scope.libraryId ?? null,
        branchId: scope.branchId ?? null,
        userId: scope.userId ?? null,
      },
    ] as const,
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

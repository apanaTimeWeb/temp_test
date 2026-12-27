// RESPONSIBILITY: Session-scoped and tenant-scoped TanStack Query keys for manager assets_register.
// DATA FLOW: Session auth context -> QueryTenantScope -> queryKey factories -> reads/invalidations.

export interface ManagerAssetsRegisterQueryTenantScope {
  tenantId?: string;
  branchId?: string;
  userId?: string;
}

export const MANAGER_ASSETS_REGISTER_QUERY_KEYS = {
  all: ['manager', 'accounts_assets', 'assets_register'] as const,
  list: (libraryId: string | undefined) =>
    ['manager', 'accounts_assets', 'assets_register', 'list', libraryId ?? 'active'] as const,
  scopedAll: (scope?: ManagerAssetsRegisterQueryTenantScope) =>
    [
      'manager',
      'accounts_assets',
      'assets_register',
      scope?.tenantId ?? 'anon',
      scope?.branchId ?? 'active',
      scope?.userId ?? 'unknown',
    ] as const,
  scopedList: (scope?: ManagerAssetsRegisterQueryTenantScope) =>
    [
      'manager',
      'accounts_assets',
      'assets_register',
      scope?.tenantId ?? 'anon',
      scope?.branchId ?? 'active',
      scope?.userId ?? 'unknown',
      'list',
    ] as const,
  scopedKpis: (scope?: ManagerAssetsRegisterQueryTenantScope) =>
    [
      'manager',
      'accounts_assets',
      'assets_register',
      scope?.tenantId ?? 'anon',
      scope?.branchId ?? 'active',
      scope?.userId ?? 'unknown',
      'kpis',
    ] as const,
} as const;

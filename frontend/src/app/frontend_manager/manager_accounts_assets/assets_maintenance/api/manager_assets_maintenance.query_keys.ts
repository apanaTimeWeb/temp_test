// RESPONSIBILITY: Session-scoped TanStack Query v5 key factory for manager assets_maintenance.
export interface ManagerAssetsMaintenanceQueryTenantScope {
  tenantId?: string;
  branchId?: string;
  userId?: string;
}

const BASE_KEY = ['manager', 'accounts_assets', 'assets_maintenance'] as const;

export const MANAGER_ASSETS_MAINTENANCE_QUERY_KEYS = {
  all: BASE_KEY,
  scopedAll: (scope: ManagerAssetsMaintenanceQueryTenantScope) =>
    [
      ...BASE_KEY,
      'scope',
      scope.tenantId ?? 'unknown-tenant',
      scope.branchId ?? 'active',
      scope.userId ?? 'anonymous',
    ] as const,
  scopedList: (scope: ManagerAssetsMaintenanceQueryTenantScope) =>
    [
      ...BASE_KEY,
      'scope',
      scope.tenantId ?? 'unknown-tenant',
      scope.branchId ?? 'active',
      scope.userId ?? 'anonymous',
      'list',
    ] as const,
  scopedKpis: (scope: ManagerAssetsMaintenanceQueryTenantScope) =>
    [
      ...BASE_KEY,
      'scope',
      scope.tenantId ?? 'unknown-tenant',
      scope.branchId ?? 'active',
      scope.userId ?? 'anonymous',
      'kpis',
    ] as const,
  scopedAssets: (scope: ManagerAssetsMaintenanceQueryTenantScope) =>
    [
      ...BASE_KEY,
      'scope',
      scope.tenantId ?? 'unknown-tenant',
      scope.branchId ?? 'active',
      scope.userId ?? 'anonymous',
      'assets',
    ] as const,
  list: (libraryId: string | undefined) =>
    [...BASE_KEY, 'list', libraryId ?? 'active'] as const,
  assets: (libraryId: string | undefined) =>
    [...BASE_KEY, 'assets', libraryId ?? 'active'] as const,
} as const;

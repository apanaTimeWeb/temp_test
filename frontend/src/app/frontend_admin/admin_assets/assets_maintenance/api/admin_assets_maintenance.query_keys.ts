// RESPONSIBILITY: Tenant-scoped TanStack Query keys for admin assets maintenance viewer.
// FLOW: hooks/useAdminAssetsMaintenanceState.ts -> admin_assets_maintenance.query_keys.ts

export interface MaintenanceQueryTenantScope {
  readonly role?: string | null;
  readonly libraryId?: string | null;
  readonly branchId?: string | null;
  readonly userId?: string | null;
}

export interface MaintenanceListKeyFilters {
  readonly branchId?: string;
  readonly status?: string;
  readonly priority?: string;
  readonly maintenanceType?: string;
  readonly search?: string;
  readonly page?: number;
  readonly limit?: number;
}

export function buildMaintenanceScopeKey(scope: MaintenanceQueryTenantScope): string {
  return [scope.role ?? 'admin', scope.libraryId ?? '', scope.branchId ?? '', scope.userId ?? ''].join('|');
}

export const adminAssetsMaintenanceQueryKeys = {
  all: (scope: MaintenanceQueryTenantScope) =>
    [
      'admin',
      'assets',
      'maintenance',
      {
        role: scope.role ?? 'admin',
        libraryId: scope.libraryId ?? null,
        branchId: scope.branchId ?? null,
        userId: scope.userId ?? null,
      },
    ] as const,
  list: (scope: MaintenanceQueryTenantScope, filters: MaintenanceListKeyFilters) =>
    [
      ...adminAssetsMaintenanceQueryKeys.all(scope),
      'list',
      {
        branchId: filters.branchId ?? 'ALL',
        status: filters.status ?? 'ALL',
        priority: filters.priority ?? 'ALL',
        maintenanceType: filters.maintenanceType ?? 'ALL',
        search: filters.search ?? '',
        page: filters.page ?? 1,
        limit: filters.limit ?? 10,
      },
    ] as const,
  kpis: (scope: MaintenanceQueryTenantScope, branchId?: string) =>
    [...adminAssetsMaintenanceQueryKeys.all(scope), 'kpis', { branchId: branchId ?? 'ALL' }] as const,
};

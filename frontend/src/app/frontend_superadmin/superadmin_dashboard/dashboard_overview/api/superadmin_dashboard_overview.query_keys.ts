// RESPONSIBILITY: Canonical session-scoped TanStack Query key factory for dashboard overview.
export interface DashboardOverviewQueryScope {
  userId?: string;
  tenantId?: string;
  branchId?: string | null;
}

const BASE = ['superadmin', 'superadmin_dashboard', 'dashboard_overview'] as const;

export const SUPERADMIN_DASHBOARD_OVERVIEW_QUERY_KEYS = {
  /** Prefix for every query owned by this leaf. */
  all: BASE,
  /** Prefix for list queries owned by this leaf. */
  lists: () => [...BASE, 'list'] as const,
  /** Key for a list query with typed, serializable filter values. */
  list: (filters: Readonly<Record<string, string | number | boolean | null | undefined>>) => [...BASE, 'list', filters] as const,
  /** Prefix for detail queries owned by this leaf. */
  details: () => [...BASE, 'detail'] as const,
  /** Key for a detail query for a stable record identifier. */
  detail: (id: string) => [...BASE, 'detail', id] as const,
  /** Session-scoped prefix for cache isolation across tenant/branch/user switches. */
  scopedAll: (scope: DashboardOverviewQueryScope) =>
    [...BASE, scope.tenantId ?? 'platform', scope.branchId ?? 'all', scope.userId ?? 'anon'] as const,
  /** Session-scoped overview query key with full serialized filter state. */
  scopedOverview: (
    scope: DashboardOverviewQueryScope,
    filters?: Readonly<Record<string, string | number | boolean | null | undefined>> | string,
  ) =>
    [
      ...BASE,
      scope.tenantId ?? 'platform',
      scope.branchId ?? 'all',
      scope.userId ?? 'anon',
      filters ?? 'all',
    ] as const,
} as const;

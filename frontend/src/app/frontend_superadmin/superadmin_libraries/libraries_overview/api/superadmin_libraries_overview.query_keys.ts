// RESPONSIBILITY: Canonical session-scoped TanStack Query key factory for libraries overview.
export interface LibrariesOverviewQueryScope {
  userId?: string;
  tenantId?: string;
  branchId?: string | null;
}

const BASE = ['superadmin', 'superadmin_libraries', 'libraries_overview'] as const;

export const SUPERADMIN_LIBRARIES_OVERVIEW_QUERY_KEYS = {
  all: BASE,
  lists: () => [...BASE, 'list'] as const,
  list: (filters: Readonly<Record<string, string | number | boolean | null | undefined>>) => [...BASE, 'list', filters] as const,
  details: () => [...BASE, 'detail'] as const,
  detail: (id: string) => [...BASE, 'detail', id] as const,
  scopedAll: (scope: LibrariesOverviewQueryScope) =>
    [...BASE, scope.tenantId ?? 'platform', scope.branchId ?? 'all', scope.userId ?? 'anon'] as const,
  scopedList: (scope: LibrariesOverviewQueryScope, filters: Readonly<Record<string, string | number | boolean | null | undefined>>) =>
    [...BASE, scope.tenantId ?? 'platform', scope.branchId ?? 'all', scope.userId ?? 'anon', 'list', filters] as const,
  scopedPlanOptions: (scope: LibrariesOverviewQueryScope) =>
    [...BASE, scope.tenantId ?? 'platform', scope.branchId ?? 'all', scope.userId ?? 'anon', 'plan-options'] as const,
} as const;

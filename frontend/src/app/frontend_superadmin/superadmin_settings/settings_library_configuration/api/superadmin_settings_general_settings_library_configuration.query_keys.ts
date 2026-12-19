// RESPONSIBILITY: Canonical session-scoped query-key registry for settings_library_configuration.
export interface LibraryConfigQueryScope {
  userId?: string;
  tenantId?: string;
  branchId?: string | null;
}

const BASE = ['superadmin_settings_library_configuration'] as const;

export const SUPERADMIN_SYSTEM_SETTINGS_QUERY_KEYS = {
  all: BASE,
  lists: () => [...BASE, 'list'] as const,
  list: (filters: Record<string, unknown>) => [...BASE, 'list', filters] as const,
  details: () => [...BASE, 'detail'] as const,
  detail: (id: string) => [...BASE, 'detail', id] as const,
  scopedAll: (scope: LibraryConfigQueryScope) =>
    [...BASE, scope.tenantId ?? 'platform', scope.branchId ?? 'all', scope.userId ?? 'anon'] as const,
  scopedDetail: (scope: LibraryConfigQueryScope, id = 'defaults') =>
    [...BASE, scope.tenantId ?? 'platform', scope.branchId ?? 'all', scope.userId ?? 'anon', 'detail', id] as const,
};

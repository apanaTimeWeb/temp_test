// RESPONSIBILITY: Canonical session-scoped query-key namespace for libraries_profile_configuration.
// FLOW: Feature caller -> superadmin_libraries_profile_configuration.query_keys.ts -> scoped TanStack Query cache keys.
export interface ProfileConfigurationQueryScope {
  userId?: string;
  tenantId?: string;
  branchId?: string | null;
}

const BASE = ['superadmin', 'superadmin_libraries', 'libraries_profile_configuration'] as const;

export const SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_QUERY_KEYS = {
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
  /** Session-scoped prefix for tenant/branch/actor isolation. */
  scopedAll: (scope: ProfileConfigurationQueryScope) =>
    [...BASE, scope.tenantId ?? 'platform', scope.branchId ?? 'all', scope.userId ?? 'anon'] as const,
  /** Session-scoped detail key for the active superadmin profile. */
  scopedDetail: (scope: ProfileConfigurationQueryScope, id = 'self') =>
    [...BASE, scope.tenantId ?? 'platform', scope.branchId ?? 'all', scope.userId ?? 'anon', 'detail', id] as const,
} as const;

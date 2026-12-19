// RESPONSIBILITY: Canonical session-scoped query-key namespace for users_directory.
// FLOW: Feature caller -> superadmin_users_directory.query_keys.ts -> scoped TanStack Query cache keys.
export interface UsersDirectoryQueryScope {
  userId?: string;
  tenantId?: string;
  branchId?: string | null;
}

const BASE = ['superadmin', 'superadmin_users', 'users_directory'] as const;

export const SUPERADMIN_USERS_DIRECTORY_QUERY_KEYS = {
  all: BASE,
  lists: () => [...BASE, 'list'] as const,
  list: (filters: Readonly<Record<string, string | number | boolean | null | undefined>>) => [...BASE, 'list', filters] as const,
  details: () => [...BASE, 'detail'] as const,
  detail: (id: string) => [...BASE, 'detail', id] as const,
  scopedAll: (scope: UsersDirectoryQueryScope) =>
    [...BASE, scope.tenantId ?? 'platform', scope.branchId ?? 'all', scope.userId ?? 'anon'] as const,
  scopedList: (
    scope: UsersDirectoryQueryScope,
    filters: Readonly<Record<string, string | number | boolean | null | undefined>>,
  ) => [...BASE, scope.tenantId ?? 'platform', scope.branchId ?? 'all', scope.userId ?? 'anon', 'list', filters] as const,
} as const;

// RESPONSIBILITY: Dedicated tenant/user-scoped TanStack Query key registry for admin_lockers_matrix.

export interface AdminLockersMatrixQueryScope {
  readonly libraryId?: string | null;
  readonly branchId?: string | null;
  readonly userId?: string | null;
  readonly role?: string | null;
}

function normalizeScope(scope?: AdminLockersMatrixQueryScope) {
  const base: {
    libraryId: string | null;
    branchId: string | null;
    userId: string | null;
    role?: string | null;
  } = {
    libraryId: scope?.libraryId ?? null,
    branchId: scope?.branchId ?? null,
    userId: scope?.userId ?? null,
  };
  if (scope?.role !== undefined) base.role = scope.role;
  return base;
}

export function buildLockersMatrixScopeKey(scope?: AdminLockersMatrixQueryScope): string {
  const normalized = normalizeScope(scope);
  return `${normalized.libraryId ?? 'none'}|${normalized.branchId ?? 'all'}|${normalized.userId ?? 'anon'}|${normalized.role ?? 'none'}`;
}

export const ADMIN_LOCKERS_MATRIX_QUERY_KEYS = {
  all: ['admin_lockers_matrix'] as const,
  lists: (scope?: AdminLockersMatrixQueryScope) =>
    [...ADMIN_LOCKERS_MATRIX_QUERY_KEYS.all, 'list', normalizeScope(scope)] as const,
  list: (
    scope?: AdminLockersMatrixQueryScope,
    filters?: Readonly<Record<string, string | number | boolean | undefined>>,
  ) => [...ADMIN_LOCKERS_MATRIX_QUERY_KEYS.lists(scope), filters ?? {}] as const,
  details: (scope?: AdminLockersMatrixQueryScope) =>
    [...ADMIN_LOCKERS_MATRIX_QUERY_KEYS.all, 'detail', normalizeScope(scope)] as const,
  detail: (resourceId: string, scope?: AdminLockersMatrixQueryScope) =>
    [...ADMIN_LOCKERS_MATRIX_QUERY_KEYS.details(scope), resourceId] as const,
} as const;

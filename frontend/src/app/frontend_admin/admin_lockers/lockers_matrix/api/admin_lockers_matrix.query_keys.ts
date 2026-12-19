/**
 * Dedicated TanStack Query key registry for this autonomous submodule.
 */

export interface AdminLockersMatrixQueryScope {
  readonly libraryId?: string | null;
  readonly branchId?: string | null;
  readonly userId?: string | null;
}

function normalizeScope(scope?: AdminLockersMatrixQueryScope) {
  return {
    libraryId: scope?.libraryId ?? null,
    branchId: scope?.branchId ?? null,
    userId: scope?.userId ?? null,
  } as const;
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

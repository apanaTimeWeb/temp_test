/** Dedicated query-key registry for this autonomous submodule. */

export interface AdminSeatsMatrixQueryScope {
  libraryId?: string | null;
  branchId?: string | null;
}

function normalizeScope(scope?: AdminSeatsMatrixQueryScope) {
  return {
    libraryId: scope?.libraryId ?? null,
    branchId: scope?.branchId ?? 'all',
  };
}

export const ADMIN_SEAT_MATRIX_QUERY_KEYS = {
  all: ['admin_seat_matrix'] as const,
  lists: () => [...ADMIN_SEAT_MATRIX_QUERY_KEYS.all, 'list'] as const,
  list: (
    scope?: AdminSeatsMatrixQueryScope,
    filters?: Readonly<Record<string, string | number | boolean | undefined>>,
  ) => [...ADMIN_SEAT_MATRIX_QUERY_KEYS.lists(), normalizeScope(scope), filters ?? {}] as const,
  details: () => [...ADMIN_SEAT_MATRIX_QUERY_KEYS.all, 'detail'] as const,
  detail: (resourceId: string, scope?: AdminSeatsMatrixQueryScope) =>
    [...ADMIN_SEAT_MATRIX_QUERY_KEYS.details(), normalizeScope(scope), resourceId] as const,
} as const;

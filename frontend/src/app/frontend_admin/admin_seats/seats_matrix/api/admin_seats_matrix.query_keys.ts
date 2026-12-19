// RESPONSIBILITY: Dedicated tenant/user-scoped TanStack Query key registry for admin_seats_matrix.

export interface AdminSeatsMatrixQueryScope {
  libraryId?: string | null;
  branchId?: string | null;
  userId?: string | null;
  role?: string | null;
}

function normalizeScope(scope?: AdminSeatsMatrixQueryScope) {
  const base: {
    libraryId: string | null;
    branchId: string;
    userId?: string | null;
    role?: string | null;
  } = {
    libraryId: scope?.libraryId ?? null,
    branchId: scope?.branchId ?? 'all',
  };
  if (scope?.userId !== undefined) base.userId = scope.userId;
  if (scope?.role !== undefined) base.role = scope.role;
  return base;
}

export function buildSeatMatrixScopeKey(scope?: AdminSeatsMatrixQueryScope): string {
  const normalized = normalizeScope(scope);
  return `${normalized.libraryId ?? 'none'}|${normalized.branchId}|${normalized.userId ?? 'anon'}|${normalized.role ?? 'none'}`;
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

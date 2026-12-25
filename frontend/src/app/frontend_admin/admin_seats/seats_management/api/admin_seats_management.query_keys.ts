// RESPONSIBILITY: Dedicated tenant/user-scoped TanStack Query key registry for admin_seats_management.

export interface AdminSeatsManagementQueryScope {
  libraryId?: string | null;
  branchId?: string | null;
  userId?: string | null;
  role?: string | null;
}

function normalizeScope(scope?: AdminSeatsManagementQueryScope) {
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

export function buildSeatsManagementScopeKey(scope?: AdminSeatsManagementQueryScope): string {
  const normalized = normalizeScope(scope);
  return `${normalized.libraryId ?? 'none'}|${normalized.branchId}|${normalized.userId ?? 'anon'}|${normalized.role ?? 'none'}`;
}

export const ADMIN_SEATS_MANAGEMENT_QUERY_KEYS = {
  all: ['admin', 'seats', 'management'] as const,
  lists: () => [...ADMIN_SEATS_MANAGEMENT_QUERY_KEYS.all, 'list'] as const,
  list: (scope?: AdminSeatsManagementQueryScope) =>
    [...ADMIN_SEATS_MANAGEMENT_QUERY_KEYS.lists(), normalizeScope(scope)] as const,
  shifts: (scope?: AdminSeatsManagementQueryScope) =>
    [...ADMIN_SEATS_MANAGEMENT_QUERY_KEYS.all, 'shifts', normalizeScope(scope)] as const,
} as const;

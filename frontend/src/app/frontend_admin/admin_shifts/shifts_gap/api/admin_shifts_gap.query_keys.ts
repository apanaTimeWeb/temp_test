// RESPONSIBILITY: Dedicated tenant/user-scoped TanStack Query key registry for admin_shifts_gap.

export interface AdminShiftsGapQueryScope {
  libraryId?: string | null;
  branchId?: string | null;
  userId?: string | null;
  role?: string | null;
}

function normalizeScope(scope?: AdminShiftsGapQueryScope) {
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

export function buildShiftsGapScopeKey(scope?: AdminShiftsGapQueryScope): string {
  const normalized = normalizeScope(scope);
  return `${normalized.libraryId ?? 'none'}|${normalized.branchId}|${normalized.userId ?? 'anon'}|${normalized.role ?? 'none'}`;
}

export const ADMIN_SHIFTS_GAP_QUERY_KEYS = {
  all: ['admin', 'shifts', 'gap'] as const,
  lists: () => [...ADMIN_SHIFTS_GAP_QUERY_KEYS.all, 'list'] as const,
  list: (scope?: AdminShiftsGapQueryScope) =>
    [...ADMIN_SHIFTS_GAP_QUERY_KEYS.lists(), normalizeScope(scope)] as const,
} as const;

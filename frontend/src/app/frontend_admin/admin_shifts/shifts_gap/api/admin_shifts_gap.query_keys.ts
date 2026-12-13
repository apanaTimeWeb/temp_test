export interface AdminShiftsGapQueryScope {
  libraryId?: string | null;
  branchId?: string | null;
}

function normalizeScope(scope?: AdminShiftsGapQueryScope) {
  return {
    libraryId: scope?.libraryId ?? null,
    branchId: scope?.branchId ?? 'all',
  };
}

export const ADMIN_SHIFTS_GAP_QUERY_KEYS = {
  all: ['admin', 'shifts', 'gap'] as const,
  lists: () => [...ADMIN_SHIFTS_GAP_QUERY_KEYS.all, 'list'] as const,
  list: (scope?: AdminShiftsGapQueryScope) =>
    [...ADMIN_SHIFTS_GAP_QUERY_KEYS.lists(), normalizeScope(scope)] as const,
} as const;

export interface AdminShiftsManagementQueryScope {
  libraryId?: string | null;
  branchId?: string | null;
}

function normalizeScope(scope?: AdminShiftsManagementQueryScope) {
  return {
    libraryId: scope?.libraryId ?? null,
    branchId: scope?.branchId ?? 'all',
  };
}

export const ADMIN_SHIFTS_MANAGEMENT_QUERY_KEYS = {
  all: ['admin', 'shifts', 'management'] as const,
  lists: () => [...ADMIN_SHIFTS_MANAGEMENT_QUERY_KEYS.all, 'list'] as const,
  list: (scope?: AdminShiftsManagementQueryScope) =>
    [...ADMIN_SHIFTS_MANAGEMENT_QUERY_KEYS.lists(), normalizeScope(scope)] as const,
} as const;

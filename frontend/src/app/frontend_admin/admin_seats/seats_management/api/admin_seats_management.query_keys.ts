export interface AdminSeatsManagementQueryScope {
  libraryId?: string | null;
  branchId?: string | null;
}

function normalizeScope(scope?: AdminSeatsManagementQueryScope) {
  return {
    libraryId: scope?.libraryId ?? null,
    branchId: scope?.branchId ?? 'all',
  };
}

export const ADMIN_SEATS_MANAGEMENT_QUERY_KEYS = {
  all: ['admin', 'seats', 'management'] as const,
  lists: () => [...ADMIN_SEATS_MANAGEMENT_QUERY_KEYS.all, 'list'] as const,
  list: (scope?: AdminSeatsManagementQueryScope) =>
    [...ADMIN_SEATS_MANAGEMENT_QUERY_KEYS.lists(), normalizeScope(scope)] as const,
} as const;

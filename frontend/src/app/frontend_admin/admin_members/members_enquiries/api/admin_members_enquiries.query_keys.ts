export interface AdminMembersEnquiriesQueryScope {
  libraryId?: string | null;
  branchId?: string | null;
}

function normalizeScope(scope?: AdminMembersEnquiriesQueryScope) {
  return {
    libraryId: scope?.libraryId ?? null,
    branchId: scope?.branchId ?? 'all',
  };
}

export const ADMIN_MEMBERS_ENQUIRIES_QUERY_KEYS = {
  all: ['admin', 'members', 'enquiries'] as const,
  lists: () => [...ADMIN_MEMBERS_ENQUIRIES_QUERY_KEYS.all, 'list'] as const,
  list: (scope?: AdminMembersEnquiriesQueryScope) =>
    [...ADMIN_MEMBERS_ENQUIRIES_QUERY_KEYS.lists(), normalizeScope(scope)] as const,
  details: () => [...ADMIN_MEMBERS_ENQUIRIES_QUERY_KEYS.all, 'detail'] as const,
  detail: (scope: AdminMembersEnquiriesQueryScope | undefined, id: string) =>
    [...ADMIN_MEMBERS_ENQUIRIES_QUERY_KEYS.details(), normalizeScope(scope), id] as const,
  staff: (scope?: AdminMembersEnquiriesQueryScope) =>
    [...ADMIN_MEMBERS_ENQUIRIES_QUERY_KEYS.all, 'staff', normalizeScope(scope)] as const,
  shifts: (scope?: AdminMembersEnquiriesQueryScope) =>
    [...ADMIN_MEMBERS_ENQUIRIES_QUERY_KEYS.all, 'shifts', normalizeScope(scope)] as const,
} as const;

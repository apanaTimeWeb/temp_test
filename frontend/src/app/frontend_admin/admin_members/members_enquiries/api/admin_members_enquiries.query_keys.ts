/** Dedicated tenant-, branch-, role-, and user-scoped query-key registry for admin_members/members_enquiries. */
export interface AdminMembersEnquiriesQueryScope {
  readonly libraryId?: string | null;
  readonly branchId?: string | null;
  readonly userId?: string;
  readonly role?: string;
}

function normalizeScope(scope?: AdminMembersEnquiriesQueryScope) {
  const base = {
    libraryId: scope?.libraryId ?? null,
    branchId: scope?.branchId ?? 'all',
  };
  if (scope?.userId !== undefined || scope?.role !== undefined) {
    return {
      ...base,
      userId: scope?.userId ?? 'anon',
      role: scope?.role ?? 'admin',
    } as const;
  }
  return base;
}

export function buildEnquiriesScopeKey(scope?: AdminMembersEnquiriesQueryScope): string {
  return `${scope?.role ?? 'admin'}|${scope?.userId ?? 'anon'}|${scope?.libraryId ?? 'all'}|${scope?.branchId ?? 'all'}`;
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

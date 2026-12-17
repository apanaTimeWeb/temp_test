/** Dedicated query-key registry for admin_members/members_directory. */

export interface AdminMembersDirectoryQueryScope {
  readonly libraryId?: string | null;
  readonly branchId?: string | null;
}

function normalizeScope(scope?: AdminMembersDirectoryQueryScope) {
  return {
    libraryId: scope?.libraryId ?? null,
    branchId: scope?.branchId ?? null,
  } as const;
}

export const ADMIN_MEMBERS_DIRECTORY_QUERY_KEYS = {
  all: ['admin_members_directory'] as const,
  lists: (scope?: AdminMembersDirectoryQueryScope) =>
    [...ADMIN_MEMBERS_DIRECTORY_QUERY_KEYS.all, 'list', normalizeScope(scope)] as const,
  list: (
    scope?: AdminMembersDirectoryQueryScope,
    filters?: Readonly<Record<string, string | number | boolean | undefined>>,
  ) => [...ADMIN_MEMBERS_DIRECTORY_QUERY_KEYS.lists(scope), filters ?? {}] as const,
  details: (scope?: AdminMembersDirectoryQueryScope) =>
    [...ADMIN_MEMBERS_DIRECTORY_QUERY_KEYS.all, 'detail', normalizeScope(scope)] as const,
  detail: (resourceId: string, scope?: AdminMembersDirectoryQueryScope) =>
    [...ADMIN_MEMBERS_DIRECTORY_QUERY_KEYS.details(scope), resourceId] as const,
  ledger: (memberId: string, scope?: AdminMembersDirectoryQueryScope) =>
    [...ADMIN_MEMBERS_DIRECTORY_QUERY_KEYS.all, 'ledger', normalizeScope(scope), memberId] as const,
  options: (scope?: AdminMembersDirectoryQueryScope) =>
    [...ADMIN_MEMBERS_DIRECTORY_QUERY_KEYS.all, 'options', normalizeScope(scope)] as const,
} as const;

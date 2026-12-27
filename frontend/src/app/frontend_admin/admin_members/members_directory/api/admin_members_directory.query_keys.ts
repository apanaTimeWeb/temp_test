/** Dedicated tenant-, branch-, role-, and user-scoped query-key registry for admin_members/members_directory. */

export interface AdminMembersDirectoryQueryScope {
  readonly libraryId?: string | null;
  readonly branchId?: string | null;
  readonly userId?: string;
  readonly role?: string;
}

function normalizeScope(scope?: AdminMembersDirectoryQueryScope) {
  const base = {
    libraryId: scope?.libraryId ?? null,
    branchId: scope?.branchId ?? null,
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

export function buildMembersScopeKey(scope?: AdminMembersDirectoryQueryScope): string {
  return `${scope?.role ?? 'admin'}|${scope?.userId ?? 'anon'}|${scope?.libraryId ?? 'all'}|${scope?.branchId ?? 'all'}`;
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
  options: (scope?: AdminMembersDirectoryQueryScope, includeMemberId?: string) =>
    includeMemberId
      ? ([...ADMIN_MEMBERS_DIRECTORY_QUERY_KEYS.all, 'options', normalizeScope(scope), { includeMemberId }] as const)
      : ([...ADMIN_MEMBERS_DIRECTORY_QUERY_KEYS.all, 'options', normalizeScope(scope)] as const),
  metadataOptions: (scope?: AdminMembersDirectoryQueryScope) =>
    [...ADMIN_MEMBERS_DIRECTORY_QUERY_KEYS.all, 'metadata_options', normalizeScope(scope)] as const,
  renewalReminders: (scope?: AdminMembersDirectoryQueryScope) =>
    [...ADMIN_MEMBERS_DIRECTORY_QUERY_KEYS.all, 'renewal_reminders', normalizeScope(scope)] as const,
} as const;

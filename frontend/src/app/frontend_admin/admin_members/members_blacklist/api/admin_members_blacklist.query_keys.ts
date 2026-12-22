/** Dedicated tenant-, branch-, role-, and user-scoped query-key registry for admin_members/members_blacklist. */

export interface AdminBlacklistQueryScope {
  readonly libraryId?: string | null;
  readonly branchId?: string | null;
  readonly userId?: string;
  readonly role?: string;
}

function normalizeScope(scope?: AdminBlacklistQueryScope) {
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

export function buildBlacklistScopeKey(scope?: AdminBlacklistQueryScope): string {
  return `${scope?.role ?? 'admin'}|${scope?.userId ?? 'anon'}|${scope?.libraryId ?? 'all'}|${scope?.branchId ?? 'all'}`;
}

export const ADMIN_BLACKLIST_QUERY_KEYS = {
  all: ['admin_blacklist'] as const,
  lists: (scope?: AdminBlacklistQueryScope) =>
    [...ADMIN_BLACKLIST_QUERY_KEYS.all, 'list', normalizeScope(scope)] as const,
  list: (
    scope?: AdminBlacklistQueryScope,
    filters?: Readonly<Record<string, string | number | boolean | undefined>>,
  ) => [...ADMIN_BLACKLIST_QUERY_KEYS.lists(scope), filters ?? {}] as const,
  details: (scope?: AdminBlacklistQueryScope) =>
    [...ADMIN_BLACKLIST_QUERY_KEYS.all, 'detail', normalizeScope(scope)] as const,
  detail: (resourceId: string, scope?: AdminBlacklistQueryScope) =>
    [...ADMIN_BLACKLIST_QUERY_KEYS.details(scope), resourceId] as const,
} as const;

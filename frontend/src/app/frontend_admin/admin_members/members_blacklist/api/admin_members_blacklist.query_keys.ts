/** Dedicated query-key registry for this autonomous submodule. */

export interface AdminBlacklistQueryScope {
  readonly libraryId?: string | null;
  readonly branchId?: string | null;
}

function normalizeScope(scope?: AdminBlacklistQueryScope) {
  return {
    libraryId: scope?.libraryId ?? null,
    branchId: scope?.branchId ?? null,
  } as const;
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

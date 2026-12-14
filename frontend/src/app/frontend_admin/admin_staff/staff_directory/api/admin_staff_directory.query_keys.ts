/** Dedicated query-key registry for this autonomous submodule. */

export interface AdminStaffDirectoryQueryScope {
  libraryId?: string | null;
  branchId?: string | null;
}

function normalizeScope(scope?: AdminStaffDirectoryQueryScope) {
  return {
    libraryId: scope?.libraryId ?? null,
    branchId: scope?.branchId ?? 'all',
  };
}

export const ADMIN_STAFF_DIRECTORY_QUERY_KEYS = {
  all: ['admin_staff_directory'] as const,
  lists: () => [...ADMIN_STAFF_DIRECTORY_QUERY_KEYS.all, 'list'] as const,
  list: (
    scope?: AdminStaffDirectoryQueryScope,
    filters?: Readonly<Record<string, string | number | boolean | undefined>>,
  ) => [...ADMIN_STAFF_DIRECTORY_QUERY_KEYS.lists(), normalizeScope(scope), filters ?? {}] as const,
  details: () => [...ADMIN_STAFF_DIRECTORY_QUERY_KEYS.all, 'detail'] as const,
  detail: (resourceId: string, scope?: AdminStaffDirectoryQueryScope) =>
    [...ADMIN_STAFF_DIRECTORY_QUERY_KEYS.details(), normalizeScope(scope), resourceId] as const,
} as const;

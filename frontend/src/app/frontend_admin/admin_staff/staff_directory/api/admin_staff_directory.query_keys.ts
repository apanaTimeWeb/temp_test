/** Dedicated query-key registry for this autonomous submodule. */

export interface AdminStaffDirectoryQueryScope {
  role?: string | null;
  libraryId?: string | null;
  branchId?: string | null;
  userId?: string | null;
}

export function buildStaffDirectoryScopeKey(scope?: AdminStaffDirectoryQueryScope): string {
  return [
    scope?.role ?? 'admin',
    scope?.libraryId ?? '',
    scope?.branchId ?? 'all',
    scope?.userId ?? '',
  ].join('|');
}

function normalizeScope(scope?: AdminStaffDirectoryQueryScope) {
  return {
    role: scope?.role ?? 'admin',
    libraryId: scope?.libraryId ?? null,
    branchId: scope?.branchId ?? 'all',
    userId: scope?.userId ?? null,
  };
}

export const ADMIN_STAFF_DIRECTORY_QUERY_KEYS = {
  all: ['admin_staff_directory'] as const,
  scopedAll: (scope?: AdminStaffDirectoryQueryScope) =>
    [...ADMIN_STAFF_DIRECTORY_QUERY_KEYS.all, normalizeScope(scope)] as const,
  lists: () => [...ADMIN_STAFF_DIRECTORY_QUERY_KEYS.all, 'list'] as const,
  list: (
    scope?: AdminStaffDirectoryQueryScope,
    filters?: Readonly<Record<string, string | number | boolean | undefined>>,
  ) => [...ADMIN_STAFF_DIRECTORY_QUERY_KEYS.lists(), normalizeScope(scope), filters ?? {}] as const,
  details: () => [...ADMIN_STAFF_DIRECTORY_QUERY_KEYS.all, 'detail'] as const,
  detail: (resourceId: string, scope?: AdminStaffDirectoryQueryScope) =>
    [...ADMIN_STAFF_DIRECTORY_QUERY_KEYS.details(), normalizeScope(scope), resourceId] as const,
  sessions: (scope?: AdminStaffDirectoryQueryScope, staffId?: string) =>
    [...ADMIN_STAFF_DIRECTORY_QUERY_KEYS.all, 'sessions', normalizeScope(scope), staffId ?? null] as const,
  history: (scope?: AdminStaffDirectoryQueryScope, staffId?: string) =>
    [...ADMIN_STAFF_DIRECTORY_QUERY_KEYS.all, 'history', normalizeScope(scope), staffId ?? null] as const,
  activity: (scope?: AdminStaffDirectoryQueryScope, staffId?: string) =>
    [...ADMIN_STAFF_DIRECTORY_QUERY_KEYS.all, 'activity', normalizeScope(scope), staffId ?? null] as const,
} as const;

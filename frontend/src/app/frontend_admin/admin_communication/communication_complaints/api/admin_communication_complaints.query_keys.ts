/** Dedicated query-key registry for this autonomous submodule. */

export interface QueryTenantScope {
  role?: string | null;
  libraryId?: string | null;
  branchId?: string | null;
  userId?: string | null;
}

export function buildCommunicationComplaintsScopeKey(scope?: QueryTenantScope): string {
  return [scope?.role ?? 'admin', scope?.libraryId ?? '', scope?.branchId ?? '', scope?.userId ?? ''].join('|');
}

/** Feature-scoped TanStack Query keys for admin_communication_complaints. */
export const ADMIN_COMMUNICATION_QUERY_KEYS = {
  all: ['admin_communication_complaints'] as const,
  scoped: (scope: QueryTenantScope) =>
    [
      ...ADMIN_COMMUNICATION_QUERY_KEYS.all,
      {
        role: scope.role ?? 'admin',
        libraryId: scope.libraryId ?? null,
        branchId: scope.branchId ?? null,
        userId: scope.userId ?? null,
      },
    ] as const,
  lists: () => [...ADMIN_COMMUNICATION_QUERY_KEYS.all, 'list'] as const,
  list: (filters?: Readonly<Record<string, string | number | boolean | undefined>>, scope?: QueryTenantScope) =>
    [
      ...ADMIN_COMMUNICATION_QUERY_KEYS.lists(),
      {
        role: scope?.role ?? 'admin',
        libraryId: scope?.libraryId ?? null,
        branchId: scope?.branchId ?? null,
        userId: scope?.userId ?? null,
      },
      filters ?? {},
    ] as const,
  details: () => [...ADMIN_COMMUNICATION_QUERY_KEYS.all, 'detail'] as const,
  detail: (resourceId: string) => [...ADMIN_COMMUNICATION_QUERY_KEYS.details(), resourceId] as const,
} as const;

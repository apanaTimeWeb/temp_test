/** Dedicated query-key registry for this autonomous submodule. */

export interface QueryTenantScope {
  libraryId?: string | null;
  branchId?: string | null;
  userId?: string | null;
}

/** Feature-scoped TanStack Query keys for admin_communication_complaints. */
export const ADMIN_COMMUNICATION_QUERY_KEYS = {
  all: ['admin_communication_complaints'] as const,
  scoped: (scope: QueryTenantScope) =>
    [...ADMIN_COMMUNICATION_QUERY_KEYS.all, { libraryId: scope.libraryId ?? null, branchId: scope.branchId ?? null }] as const,
  lists: () => [...ADMIN_COMMUNICATION_QUERY_KEYS.all, 'list'] as const,
  list: (filters?: Readonly<Record<string, string | number | boolean | undefined>>, scope?: QueryTenantScope) =>
    [
      ...ADMIN_COMMUNICATION_QUERY_KEYS.lists(),
      { libraryId: scope?.libraryId ?? null, branchId: scope?.branchId ?? null },
      filters ?? {},
    ] as const,
  details: () => [...ADMIN_COMMUNICATION_QUERY_KEYS.all, 'detail'] as const,
  detail: (resourceId: string) => [...ADMIN_COMMUNICATION_QUERY_KEYS.details(), resourceId] as const,
} as const;

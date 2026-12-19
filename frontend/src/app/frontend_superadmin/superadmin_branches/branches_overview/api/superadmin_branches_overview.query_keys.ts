// RESPONSIBILITY: Canonical session-scoped TanStack Query key registry for branches_overview.
export interface BranchesOverviewQueryScope {
  userId?: string;
  tenantId?: string;
  branchId?: string | null;
}

const BASE = ['superadmin', 'superadmin_branches', 'branches_overview'] as const;

export const SUPERADMIN_BRANCHES_OVERVIEW_QUERY_KEYS = {
  all: BASE,
  lists: () => [...BASE, 'list'] as const,
  list: (filters: Readonly<Record<string, string | number | boolean | null | undefined>>) => [...BASE, 'list', filters] as const,
  details: () => [...BASE, 'detail'] as const,
  detail: (id: string) => [...BASE, 'detail', id] as const,
  libraries: () => [...BASE, 'libraries'] as const,
  auditLogs: (id: string) => [...BASE, 'audit-logs', id] as const,
  scopedAll: (scope: BranchesOverviewQueryScope) =>
    [...BASE, scope.tenantId ?? 'platform', scope.branchId ?? 'all', scope.userId ?? 'anon'] as const,
  scopedList: (
    scope: BranchesOverviewQueryScope,
    filters: Readonly<Record<string, string | number | boolean | null | undefined>>,
  ) => [...BASE, scope.tenantId ?? 'platform', scope.branchId ?? 'all', scope.userId ?? 'anon', 'list', filters] as const,
  scopedLibraries: (scope: BranchesOverviewQueryScope) =>
    [...BASE, scope.tenantId ?? 'platform', scope.branchId ?? 'all', scope.userId ?? 'anon', 'libraries'] as const,
  scopedAuditLogs: (scope: BranchesOverviewQueryScope, id: string) =>
    [...BASE, scope.tenantId ?? 'platform', scope.branchId ?? 'all', scope.userId ?? 'anon', 'audit-logs', id] as const,
} as const;

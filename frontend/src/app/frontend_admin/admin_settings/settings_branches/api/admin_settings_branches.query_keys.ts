export interface AdminSettingsBranchesQueryScope {
  role?: string | null;
  libraryId?: string | null;
  branchId?: string | null;
  userId?: string | null;
}

export function buildSettingsBranchesScopeKey(scope?: AdminSettingsBranchesQueryScope): string {
  return [
    scope?.role ?? 'admin',
    scope?.libraryId ?? '',
    scope?.branchId ?? 'all',
    scope?.userId ?? '',
  ].join('|');
}

function normalizeScope(scope?: AdminSettingsBranchesQueryScope) {
  return {
    role: scope?.role ?? 'admin',
    libraryId: scope?.libraryId ?? null,
    branchId: scope?.branchId ?? 'all',
    userId: scope?.userId ?? null,
  };
}

export const ADMIN_SETTINGS_BRANCHES_QUERY_KEYS = {
  all: ['admin', 'settings', 'branches'] as const,
  lists: () => [...ADMIN_SETTINGS_BRANCHES_QUERY_KEYS.all, 'list'] as const,
  list: (scope?: AdminSettingsBranchesQueryScope) =>
    [...ADMIN_SETTINGS_BRANCHES_QUERY_KEYS.lists(), normalizeScope(scope)] as const,
  quotas: () => [...ADMIN_SETTINGS_BRANCHES_QUERY_KEYS.all, 'quota'] as const,
  quota: (scope?: AdminSettingsBranchesQueryScope) =>
    [...ADMIN_SETTINGS_BRANCHES_QUERY_KEYS.quotas(), normalizeScope(scope)] as const,
  managerOptionsRoot: () => [...ADMIN_SETTINGS_BRANCHES_QUERY_KEYS.all, 'manager-options'] as const,
  managerOptions: (scope?: AdminSettingsBranchesQueryScope, branchId?: string | null) =>
    [...ADMIN_SETTINGS_BRANCHES_QUERY_KEYS.managerOptionsRoot(), normalizeScope({ ...scope, branchId: branchId ?? 'all' })] as const,
} as const;

export interface AdminSettingsBranchesQueryScope {
  libraryId?: string | null;
  branchId?: string | null;
}

function normalizeScope(scope?: AdminSettingsBranchesQueryScope) {
  return {
    libraryId: scope?.libraryId ?? null,
    branchId: scope?.branchId ?? 'all',
  };
}

export const ADMIN_SETTINGS_BRANCHES_QUERY_KEYS = {
  all: ['admin', 'settings', 'branches'] as const,
  lists: () => [...ADMIN_SETTINGS_BRANCHES_QUERY_KEYS.all, 'list'] as const,
  list: (scope?: AdminSettingsBranchesQueryScope) =>
    [...ADMIN_SETTINGS_BRANCHES_QUERY_KEYS.lists(), normalizeScope(scope)] as const,
} as const;

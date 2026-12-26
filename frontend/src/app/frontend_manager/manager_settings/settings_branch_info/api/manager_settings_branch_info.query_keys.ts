export interface BranchInfoQueryScope {
  readonly libraryId?: string;
  readonly branchId?: string | null;
  readonly userId?: string;
}

export const MANAGER_SETTINGS_BRANCH_INFO_QUERY_KEYS = {
  all: ['manager', 'settings', 'settings_branch_info'] as const,
  detail: (libraryId?: string, branchId?: string | null, userId?: string) =>
    [
      'manager',
      'settings',
      'settings_branch_info',
      'detail',
      libraryId ?? 'active',
      ...(branchId !== undefined || userId !== undefined ? [branchId ?? 'all', userId ?? 'anon'] : []),
    ] as const,
  wifiCredentials: (libraryId?: string, branchId?: string | null, userId?: string) =>
    [
      'manager',
      'settings',
      'settings_branch_info',
      'wifi_credentials',
      libraryId ?? 'active',
      ...(branchId !== undefined || userId !== undefined ? [branchId ?? 'all', userId ?? 'anon'] : []),
    ] as const,
} as const;

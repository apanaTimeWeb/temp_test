export const MANAGER_SETTINGS_BRANCH_INFO_QUERY_KEYS = {
  all: ['manager', 'settings', 'settings_branch_info'] as const,
  detail: (libraryId?: string) =>
    ['manager', 'settings', 'settings_branch_info', 'detail', libraryId ?? 'active'] as const,
  wifiCredentials: (libraryId?: string) =>
    ['manager', 'settings', 'settings_branch_info', 'wifi_credentials', libraryId ?? 'active'] as const,
} as const;

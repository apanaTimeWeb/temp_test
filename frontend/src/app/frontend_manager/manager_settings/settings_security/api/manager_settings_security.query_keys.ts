export const MANAGER_SETTINGS_SECURITY_QUERY_KEYS = {
  all: ['manager', 'settings', 'settings_security'] as const,
  detail: (libraryId?: string) =>
    ['manager', 'settings', 'settings_security', 'detail', libraryId ?? 'active'] as const,
} as const;

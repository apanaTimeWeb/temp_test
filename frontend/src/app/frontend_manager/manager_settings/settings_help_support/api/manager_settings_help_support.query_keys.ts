export const MANAGER_SETTINGS_HELP_SUPPORT_QUERY_KEYS = {
  all: ['manager', 'settings', 'settings_help_support'] as const,
  tickets: (libraryId?: string) =>
    ['manager', 'settings', 'settings_help_support', 'tickets', libraryId ?? 'active'] as const,
  announcements: (libraryId?: string) =>
    ['manager', 'settings', 'settings_help_support', 'announcements', libraryId ?? 'active'] as const,
  systemStatus: (libraryId?: string) =>
    ['manager', 'settings', 'settings_help_support', 'system_status', libraryId ?? 'active'] as const,
} as const;

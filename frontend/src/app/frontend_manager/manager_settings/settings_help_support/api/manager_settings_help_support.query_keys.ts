export const MANAGER_SETTINGS_HELP_SUPPORT_QUERY_KEYS = {
  all: ['manager', 'settings', 'settings_help_support'] as const,
  tickets: (libraryId?: string, branchId?: string | null, userId?: string, page?: number, limit?: number) =>
    branchId !== undefined || userId !== undefined || page !== undefined || limit !== undefined
      ? (['manager', 'settings', 'settings_help_support', 'tickets', libraryId ?? 'active', branchId ?? 'all', userId ?? 'anon', page ?? 1, limit ?? 50] as const)
      : (['manager', 'settings', 'settings_help_support', 'tickets', libraryId ?? 'active'] as const),
  announcements: (libraryId?: string, branchId?: string | null, userId?: string, page?: number, limit?: number) =>
    branchId !== undefined || userId !== undefined || page !== undefined || limit !== undefined
      ? (['manager', 'settings', 'settings_help_support', 'announcements', libraryId ?? 'active', branchId ?? 'all', userId ?? 'anon', page ?? 1, limit ?? 20] as const)
      : (['manager', 'settings', 'settings_help_support', 'announcements', libraryId ?? 'active'] as const),
  systemStatus: (libraryId?: string, branchId?: string | null, userId?: string) =>
    branchId !== undefined || userId !== undefined
      ? (['manager', 'settings', 'settings_help_support', 'system_status', libraryId ?? 'active', branchId ?? 'all', userId ?? 'anon'] as const)
      : (['manager', 'settings', 'settings_help_support', 'system_status', libraryId ?? 'active'] as const),
} as const;

export const MANAGER_SETTINGS_SECURITY_QUERY_KEYS = {
  all: ['manager', 'settings', 'settings_security'] as const,
  detail: (
    libraryId?: string,
    branchId?: string | null,
    userId?: string,
    role?: string,
    page?: number,
    limit?: number,
    sessionPage?: number,
    sessionLimit?: number,
  ) =>
    branchId !== undefined || userId !== undefined || role !== undefined || page !== undefined || limit !== undefined || sessionPage !== undefined || sessionLimit !== undefined
      ? (['manager', 'settings', 'settings_security', 'detail', libraryId ?? 'active', branchId ?? 'all', userId ?? 'anon', role ?? 'manager', page ?? 1, limit ?? 50, sessionPage ?? 1, sessionLimit ?? 50] as const)
      : (['manager', 'settings', 'settings_security', 'detail', libraryId ?? 'active'] as const),
} as const;

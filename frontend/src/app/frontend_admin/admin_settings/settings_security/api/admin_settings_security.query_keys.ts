export interface AdminSettingsSecurityQueryScope {
  libraryId?: string | null;
  branchId?: string | null;
}

function normalizeScope(scope?: AdminSettingsSecurityQueryScope) {
  return {
    libraryId: scope?.libraryId ?? null,
    branchId: scope?.branchId ?? 'all',
  };
}

export const ADMIN_SETTINGS_SECURITY_QUERY_KEYS = {
  all: ['admin', 'settings', 'security'] as const,
  policy: (scope?: AdminSettingsSecurityQueryScope) =>
    [...ADMIN_SETTINGS_SECURITY_QUERY_KEYS.all, 'policy', normalizeScope(scope)] as const,
  fraudAlerts: (scope?: AdminSettingsSecurityQueryScope) =>
    [...ADMIN_SETTINGS_SECURITY_QUERY_KEYS.all, 'fraud-alerts', normalizeScope(scope)] as const,
} as const;

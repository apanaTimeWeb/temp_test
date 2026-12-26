export interface AdminSettingsProfileQueryScope {
  role?: string | null;
  libraryId?: string | null;
  branchId?: string | null;
  userId?: string | null;
}

export function buildSettingsProfileScopeKey(scope?: AdminSettingsProfileQueryScope): string {
  return [
    scope?.role ?? 'admin',
    scope?.libraryId || 'none',
    scope?.branchId ?? 'all',
    scope?.userId || 'none',
  ].join('|');
}

function normalizeScope(scope?: AdminSettingsProfileQueryScope) {
  return {
    role: scope?.role ?? 'admin',
    libraryId: scope?.libraryId ?? null,
    branchId: scope?.branchId ?? 'all',
    userId: scope?.userId ?? null,
  };
}

export const ADMIN_SETTINGS_PROFILE_QUERY_KEYS = {
  all: ['admin', 'settings', 'profile'] as const,
  details: () => [...ADMIN_SETTINGS_PROFILE_QUERY_KEYS.all, 'detail'] as const,
  detail: (scope?: AdminSettingsProfileQueryScope) =>
    [...ADMIN_SETTINGS_PROFILE_QUERY_KEYS.details(), normalizeScope(scope)] as const,
  sessionsRoot: () => [...ADMIN_SETTINGS_PROFILE_QUERY_KEYS.all, 'sessions'] as const,
  sessions: (scope?: AdminSettingsProfileQueryScope) =>
    scope
      ? ([...ADMIN_SETTINGS_PROFILE_QUERY_KEYS.sessionsRoot(), normalizeScope(scope)] as const)
      : ADMIN_SETTINGS_PROFILE_QUERY_KEYS.sessionsRoot(),
  historyRoot: () => [...ADMIN_SETTINGS_PROFILE_QUERY_KEYS.all, 'history'] as const,
  history: (scope?: AdminSettingsProfileQueryScope) =>
    scope
      ? ([...ADMIN_SETTINGS_PROFILE_QUERY_KEYS.historyRoot(), normalizeScope(scope)] as const)
      : ADMIN_SETTINGS_PROFILE_QUERY_KEYS.historyRoot(),
  subscriptionRoot: () => [...ADMIN_SETTINGS_PROFILE_QUERY_KEYS.all, 'subscription'] as const,
  subscription: (scope?: AdminSettingsProfileQueryScope) =>
    scope
      ? ([...ADMIN_SETTINGS_PROFILE_QUERY_KEYS.subscriptionRoot(), normalizeScope(scope)] as const)
      : ADMIN_SETTINGS_PROFILE_QUERY_KEYS.subscriptionRoot(),
} as const;

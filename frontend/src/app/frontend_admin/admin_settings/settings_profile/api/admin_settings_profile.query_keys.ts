export interface AdminSettingsProfileQueryScope {
  libraryId?: string | null;
  branchId?: string | null;
}

function normalizeScope(scope?: AdminSettingsProfileQueryScope) {
  return {
    libraryId: scope?.libraryId ?? null,
    branchId: scope?.branchId ?? 'all',
  };
}

export const ADMIN_SETTINGS_PROFILE_QUERY_KEYS = {
  all: ['admin', 'settings', 'profile'] as const,
  details: () => [...ADMIN_SETTINGS_PROFILE_QUERY_KEYS.all, 'detail'] as const,
  detail: (scope?: AdminSettingsProfileQueryScope) =>
    [...ADMIN_SETTINGS_PROFILE_QUERY_KEYS.details(), normalizeScope(scope)] as const,
} as const;

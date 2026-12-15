export interface AdminSettingsSupportQueryScope {
  libraryId?: string | null;
  branchId?: string | null;
}

function normalizeScope(scope?: AdminSettingsSupportQueryScope) {
  return {
    libraryId: scope?.libraryId ?? null,
    branchId: scope?.branchId ?? 'all',
  };
}

export const ADMIN_SETTINGS_SUPPORT_QUERY_KEYS = {
  all: ['admin', 'settings', 'support'] as const,
  lists: () => [...ADMIN_SETTINGS_SUPPORT_QUERY_KEYS.all, 'list'] as const,
  list: (scope?: AdminSettingsSupportQueryScope) =>
    [...ADMIN_SETTINGS_SUPPORT_QUERY_KEYS.lists(), normalizeScope(scope)] as const,
  detail: (id: string) => [...ADMIN_SETTINGS_SUPPORT_QUERY_KEYS.all, 'detail', id] as const,
  announcements: () => [...ADMIN_SETTINGS_SUPPORT_QUERY_KEYS.all, 'announcements'] as const,
} as const;

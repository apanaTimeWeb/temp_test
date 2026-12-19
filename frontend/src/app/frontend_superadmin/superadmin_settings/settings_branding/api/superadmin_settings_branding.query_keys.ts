// RESPONSIBILITY: Canonical session-scoped query-key namespace for settings_branding.
// FLOW: Feature caller -> superadmin_settings_branding.query_keys.ts -> TanStack Query keys.
export interface SettingsBrandingQueryScope {
  userId?: string;
  tenantId?: string;
  branchId?: string | null;
}

const BASE = ['superadmin', 'superadmin_settings', 'settings_branding'] as const;

export const SUPERADMIN_SETTINGS_BRANDING_QUERY_KEYS = {
  all: BASE,
  lists: () => [...BASE, 'list'] as const,
  list: (filters: Readonly<Record<string, string | number | boolean | null | undefined>>) => [...BASE, 'list', filters] as const,
  details: () => [...BASE, 'detail'] as const,
  detail: (id: string) => [...BASE, 'detail', id] as const,
  scopedAll: (scope: SettingsBrandingQueryScope) =>
    [...BASE, scope.tenantId ?? 'platform', scope.branchId ?? 'all', scope.userId ?? 'anon'] as const,
  scopedDetail: (scope: SettingsBrandingQueryScope, id = 'global') =>
    [...BASE, scope.tenantId ?? 'platform', scope.branchId ?? 'all', scope.userId ?? 'anon', 'detail', id] as const,
} as const;

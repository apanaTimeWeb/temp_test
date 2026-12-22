// RESPONSIBILITY: Canonical session-scoped query-key namespace for settings_general.
// FLOW: Feature caller -> superadmin_settings_general.query_keys.ts -> TanStack Query keys.
export interface SettingsGeneralQueryScope {
  userId?: string;
  tenantId?: string;
  branchId?: string | null;
}

const BASE = ['superadmin', 'superadmin_settings', 'settings_general'] as const;

export const SUPERADMIN_SETTINGS_GENERAL_QUERY_KEYS = {
  all: BASE,
  lists: () => [...BASE, 'list'] as const,
  list: (filters: Readonly<Record<string, string | number | boolean | null | undefined>>) => [...BASE, 'list', filters] as const,
  details: () => [...BASE, 'detail'] as const,
  detail: (id: string) => [...BASE, 'detail', id] as const,
  scopedAll: (scope: SettingsGeneralQueryScope) =>
    [...BASE, scope.tenantId ?? 'platform', scope.branchId ?? 'all', scope.userId ?? 'anon'] as const,
  scopedDetail: (scope: SettingsGeneralQueryScope, id = 'global') =>
    [...BASE, scope.tenantId ?? 'platform', scope.branchId ?? 'all', scope.userId ?? 'anon', 'detail', id] as const,
} as const;

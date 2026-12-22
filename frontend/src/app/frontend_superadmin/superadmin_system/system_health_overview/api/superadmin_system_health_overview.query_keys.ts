// RESPONSIBILITY: Session-scoped query-key namespace for system_health_overview.
export interface SystemHealthQueryScope {
  userId?: string;
  tenantId?: string;
  branchId?: string | null;
}

const BASE = ['superadmin', 'superadmin_system', 'system_health_overview'] as const;
const scopeParts = (s: SystemHealthQueryScope) => [s.tenantId ?? 'platform', s.branchId ?? 'all', s.userId ?? 'anon'] as const;

export const SUPERADMIN_SYSTEM_HEALTH_OVERVIEW_QUERY_KEYS = {
  all: BASE,
  lists: () => [...BASE, 'list'] as const,
  list: (filters: Readonly<Record<string, string | number | boolean | null | undefined>>) => [...BASE, 'list', filters] as const,
  details: () => [...BASE, 'detail'] as const,
  detail: (id: string) => [...BASE, 'detail', id] as const,
  scopedAll: (s: SystemHealthQueryScope) => [...BASE, ...scopeParts(s)] as const,
  scopedLists: (s: SystemHealthQueryScope) => [...BASE, ...scopeParts(s), 'list'] as const,
  scopedList: (s: SystemHealthQueryScope, filters: Readonly<Record<string, string | number | boolean | null | undefined>>) =>
    [...BASE, ...scopeParts(s), 'list', filters] as const,
  scopedDetail: (s: SystemHealthQueryScope, id: string) => [...BASE, ...scopeParts(s), 'detail', id] as const,
} as const;

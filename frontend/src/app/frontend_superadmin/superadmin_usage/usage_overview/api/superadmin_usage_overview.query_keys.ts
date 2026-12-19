// api/superadmin_usage_overview.query_keys.ts
export interface UsageOverviewQueryScope {
  userId?: string;
  tenantId?: string;
  branchId?: string | null;
}

const BASE = ['superadmin', 'usage', 'overview'] as const;
const scopeParts = (s: UsageOverviewQueryScope) => [s.tenantId ?? 'platform', s.branchId ?? 'all', s.userId ?? 'anon'] as const;

export const SUPERADMIN_USAGE_OVERVIEW_QUERY_KEYS = {
  all: BASE,
  lists: () => [...BASE, 'list'] as const,
  list: (filters: Record<string, unknown>) => [...BASE, 'list', filters] as const,
  summary: () => [...BASE, 'summary'] as const,
  details: () => [...BASE, 'detail'] as const,
  detail: (id: string) => [...BASE, 'detail', id] as const,
  scopedAll: (s: UsageOverviewQueryScope) => [...BASE, ...scopeParts(s)] as const,
  scopedList: (s: UsageOverviewQueryScope, filters: Record<string, unknown>) => [...BASE, ...scopeParts(s), 'list', filters] as const,
  scopedSummary: (s: UsageOverviewQueryScope) => [...BASE, ...scopeParts(s), 'summary'] as const,
  scopedDetail: (s: UsageOverviewQueryScope, id: string) => [...BASE, ...scopeParts(s), 'detail', id] as const,
} as const;

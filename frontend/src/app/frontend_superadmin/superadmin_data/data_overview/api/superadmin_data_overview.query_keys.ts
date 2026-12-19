// api/superadmin_data_overview.query_keys.ts
// Factory for Superadmin Data Overview query keys (session-scoped under Rule 18)

export const SUPERADMIN_DATA_OVERVIEW_QUERY_KEYS = {
  all: ['superadmin_data_overview'] as const,
  scopedAll: (scope: string) => [...SUPERADMIN_DATA_OVERVIEW_QUERY_KEYS.all, scope] as const,
  metrics: () => [...SUPERADMIN_DATA_OVERVIEW_QUERY_KEYS.all, 'metrics'] as const,
  scopedMetrics: (scope: string) => [...SUPERADMIN_DATA_OVERVIEW_QUERY_KEYS.scopedAll(scope), 'metrics'] as const,
  rpoRto: () => [...SUPERADMIN_DATA_OVERVIEW_QUERY_KEYS.all, 'rpo_rto'] as const,
  scopedRpoRto: (scope: string) => [...SUPERADMIN_DATA_OVERVIEW_QUERY_KEYS.scopedAll(scope), 'rpo_rto'] as const,
  activity: () => [...SUPERADMIN_DATA_OVERVIEW_QUERY_KEYS.all, 'activity'] as const,
  scopedActivity: (scope: string) => [...SUPERADMIN_DATA_OVERVIEW_QUERY_KEYS.scopedAll(scope), 'activity'] as const,
  storage: () => [...SUPERADMIN_DATA_OVERVIEW_QUERY_KEYS.all, 'storage'] as const,
  scopedStorage: (scope: string) => [...SUPERADMIN_DATA_OVERVIEW_QUERY_KEYS.scopedAll(scope), 'storage'] as const,
};

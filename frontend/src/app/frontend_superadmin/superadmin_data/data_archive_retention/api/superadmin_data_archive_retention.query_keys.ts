// frontend/src/app/frontend_superadmin/superadmin_data/data_archive_retention/api/superadmin_data_archive_retention.query_keys.ts
/**
 * @file superadmin_data_archive_retention.query_keys.ts
 * @description Hierarchical query key factory for Data Archive & Retention Management (session-scoped under Rule 18).
 */

export const superadminDataArchiveRetentionKeys = {
  all: ['superadmin_data_archive_retention'] as const,
  scopedAll: (scope: string) => [...superadminDataArchiveRetentionKeys.all, scope] as const,
  overview: () => [...superadminDataArchiveRetentionKeys.all, 'overview'] as const,
  scopedOverview: (scope: string) => [...superadminDataArchiveRetentionKeys.scopedAll(scope), 'overview'] as const,
  rules: () => [...superadminDataArchiveRetentionKeys.all, 'rules'] as const,
  scopedRules: (scope: string) => [...superadminDataArchiveRetentionKeys.scopedAll(scope), 'rules'] as const,
  records: (filters?: Record<string, unknown>) =>
    [...superadminDataArchiveRetentionKeys.all, 'records', filters ?? {}] as const,
  scopedRecords: (scope: string, filters?: Record<string, unknown>) =>
    [...superadminDataArchiveRetentionKeys.scopedAll(scope), 'records', filters ?? {}] as const,
};

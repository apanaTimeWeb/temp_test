// frontend/src/app/frontend_superadmin/superadmin_data/data_export_management/api/superadmin_data_export_management.query_keys.ts
/**
 * @file superadmin_data_export_management.query_keys.ts
 * @description Hierarchical query key factory for Data Export Management (session-scoped under Rule 18).
 */

export const superadminDataExportManagementKeys = {
  all: ['superadmin_data_export_management'] as const,
  scopedAll: (scope: string) => [...superadminDataExportManagementKeys.all, scope] as const,
  overview: () => [...superadminDataExportManagementKeys.all, 'overview'] as const,
  scopedOverview: (scope: string) => [...superadminDataExportManagementKeys.scopedAll(scope), 'overview'] as const,
  jobs: (filters?: Record<string, unknown>) =>
    [...superadminDataExportManagementKeys.all, 'jobs', filters ?? {}] as const,
  scopedJobs: (scope: string, filters?: Record<string, unknown>) =>
    [...superadminDataExportManagementKeys.scopedAll(scope), 'jobs', filters ?? {}] as const,
  tenants: () => [...superadminDataExportManagementKeys.all, 'tenants'] as const,
  scopedTenants: (scope: string) => [...superadminDataExportManagementKeys.scopedAll(scope), 'tenants'] as const,
  branches: (tenantId?: string) =>
    [...superadminDataExportManagementKeys.all, 'branches', tenantId ?? 'all'] as const,
  scopedBranches: (scope: string, tenantId?: string) =>
    [...superadminDataExportManagementKeys.scopedAll(scope), 'branches', tenantId ?? 'all'] as const,
};

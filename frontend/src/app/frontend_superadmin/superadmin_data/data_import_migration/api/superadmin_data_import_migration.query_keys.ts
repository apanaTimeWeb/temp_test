// frontend/src/app/frontend_superadmin/superadmin_data/data_import_migration/api/superadmin_data_import_migration.query_keys.ts
/**
 * @file superadmin_data_import_migration.query_keys.ts
 * @description Hierarchical query key factory for Data Import & Migration Management (session-scoped under Rule 18).
 */

export const superadminDataImportMigrationKeys = {
  all: ['superadmin_data_import_migration'] as const,
  scopedAll: (scope: string) => [...superadminDataImportMigrationKeys.all, scope] as const,
  overview: () => [...superadminDataImportMigrationKeys.all, 'overview'] as const,
  scopedOverview: (scope: string) => [...superadminDataImportMigrationKeys.scopedAll(scope), 'overview'] as const,
  batches: (filters?: Record<string, unknown>) =>
    [...superadminDataImportMigrationKeys.all, 'batches', filters ?? {}] as const,
  scopedBatches: (scope: string, filters?: Record<string, unknown>) =>
    [...superadminDataImportMigrationKeys.scopedAll(scope), 'batches', filters ?? {}] as const,
  batchDetail: (batchId: string) =>
    [...superadminDataImportMigrationKeys.all, 'batches', batchId] as const,
  scopedBatchDetail: (scope: string, batchId: string) =>
    [...superadminDataImportMigrationKeys.scopedAll(scope), 'batches', batchId] as const,
  libraries: () => [...superadminDataImportMigrationKeys.all, 'libraries'] as const,
  scopedLibraries: (scope: string) => [...superadminDataImportMigrationKeys.scopedAll(scope), 'libraries'] as const,
};

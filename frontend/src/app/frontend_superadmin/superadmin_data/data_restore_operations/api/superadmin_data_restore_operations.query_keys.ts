// frontend/src/app/frontend_superadmin/superadmin_data/data_restore_operations/api/superadmin_data_restore_operations.query_keys.ts
/**
 * @file superadmin_data_restore_operations.query_keys.ts
 * @description Hierarchical query key factory for Restore Operations (session-scoped under Rule 18).
 */

export const superadminDataRestoreOperationsKeys = {
  all: ['superadmin_data_restore_operations'] as const,
  scopedAll: (scope: string) => [...superadminDataRestoreOperationsKeys.all, scope] as const,
  overview: () => [...superadminDataRestoreOperationsKeys.all, 'overview'] as const,
  scopedOverview: (scope: string) => [...superadminDataRestoreOperationsKeys.scopedAll(scope), 'overview'] as const,
  snapshots: (filters?: Record<string, unknown>) =>
    [...superadminDataRestoreOperationsKeys.all, 'snapshots', filters ?? {}] as const,
  scopedSnapshots: (scope: string, filters?: Record<string, unknown>) =>
    [...superadminDataRestoreOperationsKeys.scopedAll(scope), 'snapshots', filters ?? {}] as const,
  snapshotDetail: (snapshotId: string) =>
    [...superadminDataRestoreOperationsKeys.all, 'snapshots', snapshotId] as const,
  scopedSnapshotDetail: (scope: string, snapshotId: string) =>
    [...superadminDataRestoreOperationsKeys.scopedAll(scope), 'snapshots', snapshotId] as const,
  drills: () => [...superadminDataRestoreOperationsKeys.all, 'drills'] as const,
  scopedDrills: (scope: string) => [...superadminDataRestoreOperationsKeys.scopedAll(scope), 'drills'] as const,
};

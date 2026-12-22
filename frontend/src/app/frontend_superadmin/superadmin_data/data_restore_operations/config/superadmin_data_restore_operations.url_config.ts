// frontend/src/app/frontend_superadmin/superadmin_data/data_restore_operations/config/superadmin_data_restore_operations.url_config.ts
/**
 * @file superadmin_data_restore_operations.url_config.ts
 * @description Centralized URL routes and API endpoints for Restore Operations & Sandbox Drills (Rule 11: strictly 2 exports).
 */

export const SUPERADMIN_DATA_RESTORE_OPERATIONS_ROUTES = {
  root: '/superadmin/superadmin_data/data_restore_operations',
} as const;

export const SUPERADMIN_DATA_RESTORE_OPERATIONS_API = {
  overview: '/api/v1/superadmin/data/restore-operations/overview',
  getSnapshotHistory: '/api/v1/superadmin/data/restore-operations/snapshots',
  getRestoreDrills: '/api/v1/superadmin/data/restore-operations/drills',
  executeRestore: '/api/v1/superadmin/data/restore-operations/restore',
  runSandboxDrill: '/api/v1/superadmin/data/restore-operations/sandbox-drill',
  verifySnapshotChecksum: (id: string) =>
    `/api/v1/superadmin/data/restore-operations/snapshots/${encodeURIComponent(id)}/verify-checksum`,
} as const;

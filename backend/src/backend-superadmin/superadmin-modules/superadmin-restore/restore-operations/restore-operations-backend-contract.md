# restore-operations-backend-contract.md

Status: NOT_VERIFIED / Rule 67 freeze pending.

- Frontend route: `app/frontend_superadmin/superadmin_data/data_restore_operations/page.tsx`
  - API source: app/frontend_superadmin/superadmin_data/data_restore_operations/api/superadmin_data_restore_operations.api.ts
  - Client functions: fetchRestoreOverview, fetchBackupSnapshots, fetchDrillHistory, executeRestore, triggerSandboxDrill, verifySnapshotChecksum
  - Contract status: SOURCE_ROUTE_VERIFIED; BACKEND_DESIGN_PROPOSED

No authoritative server API, permission, persistence or event contract is asserted. Shared host infrastructure remains host-owned.

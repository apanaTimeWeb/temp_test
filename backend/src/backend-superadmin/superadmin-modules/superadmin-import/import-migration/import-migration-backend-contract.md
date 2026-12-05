# import-migration-backend-contract.md

Status: NOT_VERIFIED / Rule 67 freeze pending.

- Frontend route: `app/frontend_superadmin/superadmin_data/data_import_migration/page.tsx`
  - API source: app/frontend_superadmin/superadmin_data/data_import_migration/api/superadmin_data_import_migration.api.ts
  - Client functions: fetchImportOverview, fetchImportBatches, runPreflightValidation, commitImportBatch, rollbackImportBatch, downloadImportErrorCsv
  - Contract status: SOURCE_ROUTE_VERIFIED; BACKEND_DESIGN_PROPOSED

No authoritative server API, permission, persistence or event contract is asserted. Shared host infrastructure remains host-owned.

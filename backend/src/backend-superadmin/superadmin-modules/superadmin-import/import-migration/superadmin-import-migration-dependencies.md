# superadmin-import-migration-dependencies.md

Status: NOT_VERIFIED. No sibling imports or external dependencies approved by this scaffold.

- Frontend route: `app/frontend_superadmin/superadmin_data/data_import_migration/page.tsx`
  - API source: app/frontend_superadmin/superadmin_data/data_import_migration/api/superadmin_data_import_migration.api.ts
  - Client functions: fetchImportOverview, fetchImportBatches, runPreflightValidation, commitImportBatch, rollbackImportBatch, downloadImportErrorCsv
  - Contract status: SOURCE_ROUTE_VERIFIED; BACKEND_DESIGN_PROPOSED

Owner contracts, event registry, tenant scope and data ownership require verification before implementation.

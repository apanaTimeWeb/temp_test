# Superadmin data-import-migration Frozen API & Event Contract

Base paths: `/api/v1/superadmin/data/imports`, `/superadmin/data/imports`, `/api/v1/superadmin/import/migration`, `/superadmin/import/migration`
Guards: `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`
Interceptors: `SuperadminResponseInterceptor` (both controllers), `SuperadminIdempotencyInterceptor` (command controller)
Roles: `UserRole.SUPERADMIN`, `UserRole.PLATFORM_ADMIN`

## Public HTTP Endpoints
### 1. `POST /api/v1/superadmin/data/imports` (also `/superadmin/data/imports`, `/api/v1/superadmin/import/migration`, `/superadmin/import/migration`)
- **Handler**: `SuperadminImportMigrationCommandController.submit` -> `SuperadminImportMigrationService.submit()`
- **Permission**: `superadmin.import.create`
- **Headers**: `Authorization: Bearer <jwt>` (Required), `Idempotency-Key: <uuid>` (or `X-Idempotency-Key`)
- **Request Body**: `ImportBatchSchema` (`libraryId` or `tenantId` UUID, `entityType`, optional `duplicateStrategy`, `fileName`, `fileSizeBytes`, `rowCount`, `rows`).
- **Response**: Canonical envelope (`SuperadminResponseInterceptor`) wrapping `PreflightValidationResultRecord`.

### 2. `POST .../validate`
- **Handler**: `SuperadminImportMigrationCommandController.validateImport` -> `SuperadminImportMigrationService.validateImport()`
- **Permission**: `superadmin.import.create`
- **Notes**: Alias of root `POST` pre-flight validation endpoint. Validates rows, verifies active target library in `public.libraries`, stores batch (`status='VALIDATED'`, `imported_records=0`) + errors + audit + outbox atomically.

### 3. `POST .../commit`
- **Handler**: `SuperadminImportMigrationCommandController.commitImport` -> `SuperadminImportMigrationService.commitImport()`
- **Permission**: `superadmin.import.commit`
- **Request Body**: `ImportBatchCommitSchema` (`batchId` or `preflightId` UUID, optional `libraryId`/`tenantId`, `entityType`, `duplicateStrategy`, `takeRollbackSnapshot`).
- **Safety Checks**: Rejects cross-tenant mismatch (`409 IMPORT.MIGRATION.TENANT_MISMATCH`), validation errors (`409 IMPORT.MIGRATION.HAS_VALIDATION_ERRORS`), `ERROR` duplicate strategy with duplicates (`409 IMPORT.MIGRATION.DUPLICATE_CONFLICT`), or non-`VALIDATED` status (`409 IMPORT.MIGRATION.CANNOT_COMMIT`).

### 4. `POST .../batches/:batchId/rollback`
- **Handler**: `SuperadminImportMigrationCommandController.rollbackBatch` -> `SuperadminImportMigrationService.rollbackBatch()`
- **Permission**: `superadmin.import.rollback`
- **Response**: Canonical envelope wrapping `{ ...ImportBatchRecord, success: true, batchId }`. Records real prior status in `audit_logs.old_value`.

### 5. `GET .../`
- **Handler**: `SuperadminImportMigrationQueryController.list` -> `SuperadminImportMigrationService.list()`
- **Permission**: `superadmin.import.view`
- **Query params**: `format` (`json` | `rag`, strictly validated), `libraryId` (UUID), `entityType`, `status`, `page`, `limit`.

### 6. `GET .../overview`
- **Handler**: `SuperadminImportMigrationQueryController.getOverview` -> `SuperadminImportMigrationService.getOverview()`
- **Permission**: `superadmin.import.view`
- **Response**: `ImportOverviewMetrics` (`totalBatches`, `validatedBatches`, `committedBatches`, `rolledBackBatches`, `failedBatches`, `totalBatchesRun`, `totalRecordsIngested`, `lastMigrationAt`, `activeRollbackSnapshotsCount`).

### 7. `GET .../batches`
- **Handler**: `SuperadminImportMigrationQueryController.getBatches` -> `SuperadminImportMigrationService.listBatches()`
- **Permission**: `superadmin.import.view`
- **Query params**: `format` (`json` | `rag`), `libraryId` / `tenantId`, `entityType`, `status`, `page`, `limit`.

### 8. `GET .../libraries`
- **Handler**: `SuperadminImportMigrationQueryController.getLibraries` -> `SuperadminImportMigrationService.listLibraries()`
- **Permission**: `superadmin.import.view`
- **Response**: Non-deleted libraries from `public.libraries` ordered by `name ASC, id ASC` (`LIMIT 200`).

### 9. `GET .../batches/errors.csv`
- **Handler**: `SuperadminImportMigrationQueryController.getAllErrorsCsv` -> `SuperadminImportMigrationService.getAllErrorsCsv()`
- **Permission**: `superadmin.import.view`
- **Response**: `{ csv }` (formula-injection escaped, ordered `created_at DESC, row_number ASC, id ASC`, `LIMIT 5000`).

### 10. `GET .../batches/:batchId/errors.csv`
- **Handler**: `SuperadminImportMigrationQueryController.getBatchErrorsCsv` -> `SuperadminImportMigrationService.getBatchErrorsCsv()`
- **Permission**: `superadmin.import.view`
- **Response**: `{ batchId, csv }` (formula-injection escaped; `404` if batch not found).

## Emitted Domain Events (Canonical Rule 50, transactional `public.outbox_events`)
- `IMPORT.BATCH.VALIDATED` (pending host `src/core/event-registry.constants.ts` registration)
- `IMPORT.BATCH.COMMITTED` (pending host `src/core/event-registry.constants.ts` registration)
- `IMPORT.BATCH.ROLLED_BACK` (pending host `src/core/event-registry.constants.ts` registration)

## Consumed Events
None declared.

# Superadmin data-overview (data-resilience-posture) Frozen API & Event Contract

Base paths: `/api/v1/superadmin/data/overview`, `/superadmin/data/overview`, `/api/v1/superadmin/data-resilience`, `/superadmin/data-resilience`
Guards: `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`
Interceptors: `SuperadminResponseInterceptor` (both controllers), `SuperadminIdempotencyInterceptor` (command controller)
Roles: `UserRole.SUPERADMIN`, `UserRole.PLATFORM_ADMIN`

## Public HTTP Endpoints
### 1. `GET .../`
- **Handler**: `SuperadminDataResilienceController.getPosture` -> `SuperadminDataResilienceService.getPosture()`
- **Permission**: `superadmin.data_resilience.view`
- **Query params**: `format` (`json` | `rag`, strictly validated; invalid values return `400 Bad Request`).
- **Response**: `DataResiliencePostureRecord` or RAG document wrapped in `ApiResponse<T>`.

### 2. `GET .../metrics`
- **Handler**: `SuperadminDataResilienceController.getMetrics` -> `SuperadminDataResilienceService.getOverviewMetrics()`
- **Permission**: `superadmin.data_resilience.view`
- **Response**: `DataOverviewMetricsRecord` (`platformDrScore`, `activeSchedulesCount`, `totalSnapshotsCount`, `totalStorageUsedGb`, `storageQuotaGb`, `lastBackupTimestamp`, `lastRestoreDrillTimestamp`, `replicationHealth`, `tenantIsolationIntegrity`).

### 3. `GET .../rpo-rto-status`
- **Handler**: `SuperadminDataResilienceController.getRpoRto` -> `SuperadminDataResilienceService.getRpoRtoStatus()`
- **Permission**: `superadmin.data_resilience.view`
- **Response**: `DataOverviewRpoRtoRecord`. When no backup exists, `rpoStatus = 'BREACHED'`. When no restore drill exists, `lastDrillPassRate = 0`.

### 4. `GET .../recent-activity`
- **Handler**: `SuperadminDataResilienceController.getRecentActivity` -> `SuperadminDataResilienceService.getRecentActivity()`
- **Permission**: `superadmin.data_resilience.view`
- **Response**: Up to 50 merged read-only rows from backup, restore, export, import, and archive tables (`ORDER BY timestamp DESC, id DESC` per table).

### 5. `GET .../storage-breakdown`
- **Handler**: `SuperadminDataResilienceController.getStorageBreakdown` -> `SuperadminDataResilienceService.getStorageBreakdown()`
- **Permission**: `superadmin.data_resilience.view`
- **Response**: 4 category buckets aggregated from `pg_stat_user_tables` (`pg_total_relation_size`).

### 6. `POST .../quick-backup`
- **Handler**: `SuperadminDataResilienceCommandController.triggerQuickBackup` -> `SuperadminDataResilienceService.triggerQuickBackup()`
- **Permission**: `superadmin.data_resilience.manage`
- **Headers**: `Authorization: Bearer <jwt>`, `Idempotency-Key: <uuid>` (or `X-Idempotency-Key`).
- **Body**: `QuickBackupRequestSchema` (optional `snapshotName`, `backupType`, `encryptionMode`, `dualRegionSync`, `reason`).
- **Response**: `QuickBackupCommandRecord` (`status: 'QUEUED'`). Does NOT resurrect soft-deleted rows (`409 Conflict`).

### 7. `POST .../restore-drill`
- **Handler**: `SuperadminDataResilienceCommandController.runRestoreDrill` -> `SuperadminDataResilienceService.runRestoreDrill()`
- **Permission**: `superadmin.data_resilience.manage`
- **Headers**: `Authorization: Bearer <jwt>`, `Idempotency-Key: <uuid>` (or `X-Idempotency-Key`).
- **Response**: `RestoreDrillCommandRecord` (`status: 'COMPLETED'`, metadata verification across `pg_stat_user_tables` and `public.libraries`).

## Emitted Domain Events (Canonical Rule 50, transactional `public.outbox_events`)
- `DATA_OVERVIEW.QUICK_BACKUP.QUEUED` (pending host `src/core/event-registry.constants.ts` registration)
- `DATA_OVERVIEW.RESTORE_DRILL.EXECUTED` (pending host `src/core/event-registry.constants.ts` registration)

## Consumed Events
None declared.

## Known Sibling-Write Debt
- `POST /quick-backup` writes directly to `public.superadmin_backup_operations_records`.
- `POST /restore-drill` writes directly to `public.superadmin_restore_operations_records`.
- Recorded honestly as `P0-OWN` follow-up debt pending owner command-contract refactor.

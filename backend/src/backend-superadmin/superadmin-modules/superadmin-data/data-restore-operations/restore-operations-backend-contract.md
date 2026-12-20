# Superadmin data-restore-operations Frozen API & Event Contract

Base paths: `/api/v1/superadmin/data/restore-operations`, `/superadmin/data/restore-operations`, `/api/v1/superadmin/restore/operations`, `/superadmin/restore/operations`
Guards: `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`
Interceptors: `SuperadminResponseInterceptor` (both controllers), `SuperadminIdempotencyInterceptor` (command controller)
Roles: `UserRole.SUPERADMIN`, `UserRole.PLATFORM_ADMIN`

## Public HTTP Endpoints
### 1. `POST .../` and `POST .../restore`
- **Handler**: `SuperadminRestoreOperationsCommandController.execute` / `triggerRestore` -> `SuperadminRestoreOperationsService.executeRestore()`
- **Permission**: `superadmin.restore.execute`
- **Headers**: `Authorization: Bearer <jwt>`, `Idempotency-Key: <uuid>` (or `X-Idempotency-Key`).
- **Body**: `RestoreRequestSchema` (`snapshotId` UUID, optional `targetLibraryId`/`targetTenantId` UUIDs that must match if both supplied, `targetType`, `confirmationText: 'CONFIRM-RESTORE'` when `targetType` is set, `pointInTimeIso`, `reason`).
- **Checks**: Verifies active `public.libraries` row when `targetLibraryId` is supplied (`404 RESTORE.OPERATIONS.LIBRARY_NOT_FOUND`).

### 2. `POST .../sandbox-drill`
- **Handler**: `SuperadminRestoreOperationsCommandController.sandboxDrill` -> `SuperadminRestoreOperationsService.executeSandboxDrill()`
- **Permission**: `superadmin.restore.execute`
- **Body**: `SandboxDrillRequestSchema` (`snapshotId` UUID, optional `notes`, `reason`, `targetLibraryId` UUID).

### 3. `POST .../snapshots/:id/verify-checksum`
- **Handler**: `SuperadminRestoreOperationsCommandController.verifyChecksum` -> `SuperadminRestoreOperationsService.verifySnapshotChecksum()`
- **Permission**: `superadmin.restore.execute`
- **Params**: `:id` validated via `ParseUUIDPipe` + `SnapshotIdSchema`. Returns `404` if snapshot missing in both restore and backup tables.

### 4. `GET .../`
- **Handler**: `SuperadminRestoreOperationsQueryController.list` -> `SuperadminRestoreOperationsService.list()`
- **Permission**: `superadmin.restore.view`
- **Query params**: `format` (`json` | `rag`, strictly validated; RAG projected via `SuperadminRestoreOperationsRagMapper`).

### 5. `GET .../overview`
- **Handler**: `SuperadminRestoreOperationsQueryController.getOverview` -> `SuperadminRestoreOperationsService.getOverview()`
- **Permission**: `superadmin.restore.view`
- **Response**: `RestoreOperationsOverviewDto`.

### 6. `GET .../snapshots`
- **Handler**: `SuperadminRestoreOperationsQueryController.getSnapshots` -> `SuperadminRestoreOperationsService.listSnapshots()`
- **Permission**: `superadmin.restore.view`
- **Query params**: `scope`, `tenantId` (UUID or `ALL`), `search`. Joins `public.libraries` with `deleted_at IS NULL`.

### 7. `GET .../drills`
- **Handler**: `SuperadminRestoreOperationsQueryController.getDrills` -> `SuperadminRestoreOperationsService.listDrills()`
- **Permission**: `superadmin.restore.view`
- **Response**: `{ total, items: RestoreDrillViewRecord[] }`.

## Emitted Domain Events (Canonical Rule 50, transactional `public.outbox_events`)
- `RESTORE.OPERATION.REQUESTED` (pending host `src/core/event-registry.constants.ts` registration)
- `RESTORE.SANDBOX_DRILL.TRIGGERED` (pending host `src/core/event-registry.constants.ts` registration)
- `RESTORE.SNAPSHOT.CHECKSUM_VERIFIED` (pending host `src/core/event-registry.constants.ts` registration)

## Consumed Events
None declared.

## Known Sibling-Write Debt
- `markChecksumVerifiedAsync` directly updates `public.superadmin_backup_operations_records.verification_status` (`P0-OWN` follow-up debt).

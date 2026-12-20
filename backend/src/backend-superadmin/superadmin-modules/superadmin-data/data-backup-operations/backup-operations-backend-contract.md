# Superadmin data-backup-operations Frozen API & Event Contract

Base paths: `/api/v1/superadmin/backup/operations`, `/superadmin/backup/operations`, `/api/v1/superadmin/data/backup-operations`, `/superadmin/data/backup-operations`
Guards: `SuperadminJwtAuthGuard, SuperadminRolesGuard` • Roles: `UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN`
Interceptors: `SuperadminResponseInterceptor` (both controllers), `SuperadminIdempotencyInterceptor` (class-level on all 5 command routes)

## Public HTTP Endpoints (7 routes)
### 1. `POST /api/v1/superadmin/data/backup-operations`
- **Handler**: `SuperadminBackupOperationsCommandController.trigger` -> `SuperadminBackupOperationsService.trigger()`
- **Permission**: `superadmin.backup.trigger`
- **Behavior**: Persists fail-closed `QUEUED` execution record + `audit_logs` + `outbox_events` (`BACKUP.OPERATION.QUEUED`).

### 2. `POST /api/v1/superadmin/data/backup-operations/schedules`
- **Handler**: `SuperadminBackupOperationsCommandController.createSchedule` -> `service.createSchedule()`
- **Permission**: `superadmin.backup.trigger`
- **Validation**: 5-field cron expression, allowlisted `scope`, `frequency`, `storageTarget`, `encryptionStandard`, `retentionDays` (`1..3650`), `TENANT_SNAPSHOT` requires `libraryId`.

### 3. `PATCH /api/v1/superadmin/data/backup-operations/schedules/:id`
- **Handler**: `SuperadminBackupOperationsCommandController.updateSchedule` -> `service.updateSchedule()`
- **Permission**: `superadmin.backup.trigger`
- **Behavior**: Rejects empty `{}` body (`400`), rejects non-schedule execution IDs (`404`), refuses soft-deleted resurrection (`404`).

### 4. `PATCH /api/v1/superadmin/data/backup-operations/schedules/:id/toggle`
- **Handler**: `SuperadminBackupOperationsCommandController.toggleSchedule` -> `service.toggleSchedule()`
- **Permission**: `superadmin.backup.trigger`
- **Body (optional)**: `{ isActive?: boolean; enabled?: boolean }` (idempotent when supplied; flips state when omitted). Rejects non-schedule IDs (`404`).

### 5. `POST /api/v1/superadmin/data/backup-operations/full-platform-backup`
- **Handler**: `SuperadminBackupOperationsCommandController.triggerFullBackup` -> `service.trigger()`
- **Permission**: `superadmin.backup.trigger`
- **Response**: `{ ...created, snapshotId: created.id, estimatedCompletionTime: '2 minutes' }` (wrapped in envelope).

### 6. `GET /api/v1/superadmin/data/backup-operations`
- **Handler**: `SuperadminBackupOperationsQueryController.list` -> `service.list()`
- **Permission**: `superadmin.backup.view`
- **Query**: `scope`, `status`, `libraryId`, `format=json|rag` (`rag` returns unwrapped markdown `Content-Type: text/markdown`).

### 7. `GET /api/v1/superadmin/data/backup-operations/schedules`
- **Handler**: `SuperadminBackupOperationsQueryController.listSchedules` -> `service.listSchedules()`
- **Permission**: `superadmin.backup.view`
- **Response**: `{ total, items }` (`ORDER BY updated_at DESC, id DESC LIMIT 200`).

## Emitted Outbox Events (Transactional, `public.outbox_events`)
- `BACKUP.OPERATION.QUEUED`
- `BACKUP.SCHEDULE.CREATED`
- `BACKUP.SCHEDULE.UPDATED`
- `BACKUP.SCHEDULE.TOGGLED`

> Note: Registration of these 4 events in host `src/core/event-registry.constants.ts` is pending outside this unit's writable scope.

## Consumed Events
None declared.

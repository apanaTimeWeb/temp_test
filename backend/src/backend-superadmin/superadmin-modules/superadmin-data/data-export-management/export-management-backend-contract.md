# Superadmin data-export-management Frozen API & Event Contract

Base paths: `/api/v1/superadmin/export/management`, `/superadmin/export/management`, `/api/v1/superadmin/data/exports`, `/superadmin/data/exports`
Guards: `SuperadminJwtAuthGuard, SuperadminRolesGuard` • Roles: `UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN`
Interceptors: `SuperadminResponseInterceptor` (both controllers), `SuperadminIdempotencyInterceptor` (class-level on all 3 command routes)

## Public HTTP Endpoints (9 routes)
### 1. `POST /api/v1/superadmin/data/exports` (root)
- **Handler**: `SuperadminExportManagementCommandController.requestExport` -> `service.requestExport()`
- **Permission**: `superadmin.export.create`
- **Behavior**: Verifies `branchId` belongs to `libraryId` when `scope === 'BRANCH'`; accepts strictly `CSV` or `JSON` (`.strict()` rejects unknown fields such as legacy `encryptionPassword` with `400`); generates local artifact with SHA-256 checksum, persists `READY` job + `audit_logs` + `outbox_events`.

### 2. `POST /api/v1/superadmin/data/exports/trigger`
- **Handler**: `SuperadminExportManagementCommandController.triggerExport` -> `requestExport()`
- **Permission**: `superadmin.export.create`

### 3. `POST /api/v1/superadmin/data/exports/jobs/:id/cancel`
- **Handler**: `SuperadminExportManagementCommandController.cancelExport` -> `service.cancelExport()`
- **Permission**: `superadmin.export.cancel`
- **Behavior**: Cancels `QUEUED` / `PROCESSING` job (`409` otherwise), writes `audit_logs` + `outbox_events` (`EXPORT.JOB.CANCELLED`).

### 4. `GET /api/v1/superadmin/data/exports` (root)
- **Handler**: `SuperadminExportManagementQueryController.list` -> `service.list()`
- **Permission**: `superadmin.export.view`
- **Query**: `format=json|rag` (validated), `dataset`, `status`, `libraryId`, `page`, `limit`.

### 5. `GET /api/v1/superadmin/data/exports/overview`
- **Handler**: `SuperadminExportManagementQueryController.getOverview` -> `service.getOverview()`
- **Permission**: `superadmin.export.view`
- **Behavior**: Real UTC-today `completedTodayCount`, `activeJobsCount`, `totalStorageUsedBytes`, `totalExportsGenerated`.

### 6. `GET /api/v1/superadmin/data/exports/jobs`
- **Handler**: `SuperadminExportManagementQueryController.getJobs` -> `service.listJobs()`
- **Permission**: `superadmin.export.view`
- **Response**: `{ total, items }` (`ORDER BY j.created_at DESC, j.id DESC`).

### 7. `GET /api/v1/superadmin/data/exports/tenants`
- **Handler**: `SuperadminExportManagementQueryController.getTenants` -> `service.listTenants()`
- **Permission**: `superadmin.export.view` (`ORDER BY l.name ASC, l.id ASC LIMIT 200`).

### 8. `GET /api/v1/superadmin/data/exports/branches`
- **Handler**: `SuperadminExportManagementQueryController.getBranches` -> `service.listBranches()`
- **Permission**: `superadmin.export.view` (`ORDER BY b.name ASC, b.id ASC LIMIT 200`).

### 9. `GET /api/v1/superadmin/data/exports/jobs/:id/download`
- **Handler**: `SuperadminExportManagementQueryController.downloadJob` -> `service.downloadJob()`
- **Permission**: `superadmin.export.view`
- **Behavior**: Returns artifact metadata only when `status === 'READY'` and `artifactRef` present (`409` otherwise).

## Emitted Outbox Events (Transactional, `public.outbox_events`)
- `EXPORT.JOB.QUEUED`
- `EXPORT.JOB.CANCELLED`

> Note: Registration of these 2 events in host `src/core/event-registry.constants.ts` is pending outside this unit's writable scope.

## Consumed Events
None declared.

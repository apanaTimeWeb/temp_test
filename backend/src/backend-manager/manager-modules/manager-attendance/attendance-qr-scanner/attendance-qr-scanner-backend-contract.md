# Manager attendance-qr-scanner Frozen API Contract

Base path: `/api/v1/manager/attendance/qr-scanner` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN`

## Public HTTP Endpoints

### 1. `GET /api/v1/manager/attendance/qr-scanner/recent`
- **Handler:** `ManagerAttendanceQrScannerQueryController.listRecentScans` -> `ManagerAttendanceQrScannerService.listRecentScans()`
- **Headers:** `Authorization: Bearer <jwt>` (Required)
- **Query DTO:** `ManagerQrScannerRecentQueryDto` (`branchId?`, `page?`, `limit?`, `format=json|rag`)
- **Behavior:** Uses tenant `libraries.timezone` business date (replacing `CURRENT_DATE`), enforces branch-scoped joins (`m`, `sh`, `s`), derives `action: 'CHECK_IN' | 'CHECK_OUT'` from `out_time` instead of nonexistent DB enum value.
- **Response:** `ApiSuccess<ManagerQrScanResultDomain[]>` with canonical `PaginationMeta` (`total`, `page`, `limit`, `totalPages`, `hasNextPage`, `hasPrevPage`).
- **RAG mode (`?format=rag`):** Envelope preserved with `format: "rag"`, PII keys stripped (`libraryId`, `email`, `phone`).

### 2. `POST /api/v1/manager/attendance/qr-scanner/scan`
- **Handler:** `ManagerAttendanceQrScannerCommandController.processScan` -> `ManagerAttendanceQrScannerService.processScan()`
- **Headers:** `Authorization: Bearer <jwt>` (Required), `Idempotency-Key: <uuid-v4>` (Required)
- **Body DTO:** `ScanManagerQrAttendanceDto` (`branchId?`, `memberId?`, `smartId? <= 64`, `action?`, `overrideEarly?`)
- **Behavior:** Verified JWT `branchId` takes precedence (`403` on conflict); locks member `FOR UPDATE OF m` and attendance row `FOR UPDATE`; validates shift early grace (`30m`) using tenant business clock (preserves `[EARLY_SHIFT]|...` 409 format); writes explicit PG enum casts; clears `consecutive_absent_days`; records redacted `audit_logs`.

### 3. `POST /api/v1/manager/attendance/qr-scanner/verify`
- **Handler:** `ManagerAttendanceQrScannerCommandController.verifyScan` -> `ManagerAttendanceQrScannerService.processScan()`
- Same contract and guards as `/scan`.

## Emitted Domain Events
None emitted currently (`manager.attendance.qr.*` not yet registered in `src/core/event-registry.constants.ts`).

## Consumed Events
None.

# Manager attendance-daily Frozen API & Event Contract

Base path: `/api/v1/manager/attendance/daily` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN`

## Public HTTP Endpoints

### 1. `GET /api/v1/manager/attendance/daily`
- **Handler:** `ManagerAttendanceDailyQueryController.listDailyAttendance` -> `ManagerAttendanceDailyService.listDailyAttendance()`
- **Headers:** `Authorization: Bearer <jwt>` (Required)
- **Query DTO:** `ManagerAttendanceDailyQueryDto` (`branchId?`, `date?`, `shiftId?`, `status?`, `page?`, `limit?`, `format=json|rag`)
- **Status filters mapped safely:** `PRESENT`, `ABSENT`, `LATE`, `EXCUSED|ON_LEAVE -> EXCUSED`, `NOT_MARKED -> a.id IS NULL`, `OVERSTAY -> is_overstay = true`, `CHECKED_IN -> PRESENT/LATE & out_time IS NULL`, `CHECKED_OUT -> PRESENT/LATE & out_time IS NOT NULL`
- **Response:** `ApiSuccess<ManagerAttendanceDailyRecordDomain[]>` with canonical `PaginationMeta` (`total`, `page`, `limit`, `totalPages`, `hasNextPage`, `hasPrevPage`)
- **RAG mode (`?format=rag`):** Envelope preserved with `format: "rag"`, PII keys stripped (`phone`, `email`, `libraryId`).

### 2. `GET /api/v1/manager/attendance/daily/export-csv`
- **Handler:** `ManagerAttendanceDailyQueryController.exportCsv` -> `ManagerAttendanceDailyService.exportCsv()`
- **Headers:** `Authorization: Bearer <jwt>` (Required)
- **Query DTO:** `ManagerAttendanceDailyQueryDto`
- **Response:** `ApiSuccess<{ filename: string; csv: string; count: number }>` (bounded multi-page up to `1000` rows, RFC 4180 formula-safe)
- **RAG mode (`?format=rag`):** Supported with PII stripping.

### 3. `POST /api/v1/manager/attendance/daily/mark`
- **Handler:** `ManagerAttendanceDailyCommandController.markAttendance` -> `ManagerAttendanceDailyService.markAttendance()`
- **Headers:** `Authorization: Bearer <jwt>` (Required), `Idempotency-Key: <uuid-v4>` (Required)
- **Body DTO:** `MarkManagerDailyAttendanceDto` (`memberId`, `date?`, `status`, `inTime? <= 16`, `outTime? <= 16`, `checkInMethod?`, `excused?`, `isOverstay?`, `leaveReason? <= 255`)
- **Behavior:** Locks member & existing daily row `FOR UPDATE` inside tenant/branch scope; maps legacy status & method aliases to live PG enums; avoids double-counting `consecutive_absent_days` on same-day re-mark; writes redacted `audit_logs`.

### 4. `POST /api/v1/manager/attendance/daily/bulk-mark`
- **Handler:** `ManagerAttendanceDailyCommandController.bulkMarkAttendance` -> `ManagerAttendanceDailyService.bulkMarkAttendance()`
- **Headers:** `Authorization: Bearer <jwt>` (Required), `Idempotency-Key: <uuid-v4>` (Required)
- **Body DTO:** `BulkMarkManagerDailyAttendanceDto` (`records: 1..200 MarkManagerDailyAttendanceDto`)
- **Behavior:** Atomically marks all records in one transaction with redacted `audit_logs` summary.

## Emitted Domain Events
None emitted currently (`manager.attendance.daily.*` not yet registered in `src/core/event-registry.constants.ts`).

## Consumed Events
None.

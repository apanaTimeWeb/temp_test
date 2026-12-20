# Manager attendance-absentee-report Frozen API & Event Contract

Base path: `/api/v1/manager/attendance/absentee-report` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN`

## Public HTTP Endpoints

### 1. `GET /api/v1/manager/attendance/absentee-report`
- **Handler:** `ManagerAttendanceAbsenteeReportQueryController.listAbsentees` -> `ManagerAttendanceAbsenteeReportService.listAbsentees()`
- **Headers:** `Authorization: Bearer <jwt>` (Required)
- **Query DTO:** `ManagerAbsenteeReportQueryDto` (`branchId?`, `minDays?` `1..365`, `page?`, `limit?`, `format=json|rag`)
- **Response:** `ApiSuccess<ManagerAbsenteeReportRowDomain[]>` with canonical `PaginationMeta` (`total`, `page`, `limit`, `totalPages`, `hasNextPage`, `hasPrevPage`)
- **RAG mode (`?format=rag`):** Envelope preserved with `format: "rag"`, stripping PII keys including `parentPhone`, `parentEmail`, `email`, `phone`, `libraryId`.

### 2. `GET /api/v1/manager/attendance/absentee-report/export-csv`
- **Handler:** `ManagerAttendanceAbsenteeReportQueryController.exportCsv` -> `ManagerAttendanceAbsenteeReportService.exportCsv()`
- **Headers:** `Authorization: Bearer <jwt>` (Required)
- **Query DTO:** `ManagerAbsenteeReportQueryDto`
- **Response:** `ApiSuccess<{ filename: string; csv: string; count: number }>` (bounded multi-page up to `1000` rows, RFC 4180 formula-safe)
- **RAG mode (`?format=rag`):** Supported with PII stripping.

### 3. `POST /api/v1/manager/attendance/absentee-report/send-alerts`
- **Handler:** `ManagerAttendanceAbsenteeReportCommandController.sendAlerts` -> `ManagerAttendanceAbsenteeReportService.sendAlerts()`
- **Headers:** `Authorization: Bearer <jwt>` (Required), `Idempotency-Key: <uuid-v4>` (Required)
- **Query DTO:** `ManagerAbsenteeReportQueryDto`
- **Behavior:** Batch-notifies up to `100` unnotified absentees inside verified tenant/branch scope inside one transaction, writing `audit_logs` + `outbox_events` (`COMMUNICATION.NOTIFICATION.DISPATCHED`).
- **Response:** `ApiSuccess<{ notifiedCount: number }>`

### 4. `POST /api/v1/manager/attendance/absentee-report/:memberId/notify-parent`
- **Handler:** `ManagerAttendanceAbsenteeReportCommandController.notifyParent` -> `ManagerAttendanceAbsenteeReportService.notifyParent()`
- **Headers:** `Authorization: Bearer <jwt>` (Required), `Idempotency-Key: <uuid-v4>` (Required)
- **Params:** `memberId` (`ParseUUIDPipe`)
- **Body DTO:** `NotifyAbsenteeParentDto` (`message? <= 500`, sanitized, trimmed note recorded in `audit_logs` detail)
- **Behavior:** Locks member `FOR UPDATE` in tenant/branch scope, updates latest `ABSENT`/`EXCUSED` row (or upserts today's tenant business date row with explicit PG enum cast), writes `audit_logs` + `outbox_events` (`COMMUNICATION.NOTIFICATION.DISPATCHED`).

### 5. `PATCH /api/v1/manager/attendance/absentee-report/:memberId/excused-leave`
- **Handler:** `ManagerAttendanceAbsenteeReportCommandController.setExcusedLeave` -> `ManagerAttendanceAbsenteeReportService.setExcusedLeave()`
- **Headers:** `Authorization: Bearer <jwt>` (Required), `Idempotency-Key: <uuid-v4>` (Required)
- **Params:** `memberId` (`ParseUUIDPipe`)
- **Body DTO:** `SetAbsenteeExcusedLeaveDto` (`excused: boolean`, `leaveReason? <= 255`, `leaveDuration? <= 64`)
- **Behavior:** Locks member `FOR UPDATE` in tenant/branch scope, sets `EXCUSED`/`ABSENT` with explicit `::public.manager_member_attendances_status_enum` cast using tenant business date, writes redacted `audit_logs`.

## Emitted Domain Events (Registered in `src/core/event-registry.constants.ts`)
- `COMMUNICATION.NOTIFICATION.DISPATCHED`

## Consumed Events
None.

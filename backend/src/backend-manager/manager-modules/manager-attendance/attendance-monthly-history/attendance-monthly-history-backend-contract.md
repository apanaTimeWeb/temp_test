# Manager attendance-monthly-history Frozen API Contract

Base path: `/api/v1/manager/attendance/monthly-history` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN`

## Public HTTP Endpoints (Read-Only)

### 1. `GET /api/v1/manager/attendance/monthly-history`
- **Handler:** `ManagerAttendanceMonthlyHistoryQueryController.getMonthlySummaries` -> `ManagerAttendanceMonthlyHistoryService.getMonthlySummaries()`
- **Headers:** `Authorization: Bearer <jwt>` (Required)
- **Query DTO:** `ManagerAttendanceMonthlyHistoryQueryDto` (`branchId?`, `memberId?`, `smartId? <= 64`, `month? YYYY-MM`, `page?`, `limit?`, `format=json|rag`)
- **Behavior:** Defaults `month` to tenant `libraries.timezone` business month; computes UTC-deterministic weekday/Sunday holidays; maps `EXCUSED`/`ON_LEAVE -> holiday`, `LATE -> late`, `ABSENT -> absent`, `PRESENT -> present`; computes strict `HH:mm` study hours.
- **Response:** `ApiSuccess<ManagerStudentMonthlyAttendanceDomain[]>` with canonical `PaginationMeta` (`total`, `page`, `limit`, `totalPages`, `hasNextPage`, `hasPrevPage`).
- **RAG mode (`?format=rag`):** Envelope preserved with `format: "rag"`, PII keys stripped (`libraryId`, `email`, `phone`).

### 2. `GET /api/v1/manager/attendance/monthly-history/export-csv`
- **Handler:** `ManagerAttendanceMonthlyHistoryQueryController.exportCsv` -> `ManagerAttendanceMonthlyHistoryService.exportCsv()`
- **Headers:** `Authorization: Bearer <jwt>` (Required)
- **Query DTO:** `ManagerAttendanceMonthlyHistoryQueryDto`
- **Response:** `ApiSuccess<{ filename: string; csv: string; count: number }>` (bounded multi-page up to `1000` rows, RFC 4180 formula-safe).
- **RAG mode (`?format=rag`):** Supported with PII stripping.

## Emitted / Consumed Events
None (read-only reporting module).

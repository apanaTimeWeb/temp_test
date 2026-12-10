# Manager attendance-monthly-history Frozen API & Event Contract

Base path: `/api/v1/manager/attendance/monthly-history` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN`

## Public HTTP Endpoints
### 1. `GET /api/v1/manager/attendance/monthly-history`
- **Handler**: `ManagerAttendanceMonthlyHistoryQueryController.getMonthlySummaries` → `ManagerAttendanceMonthlyHistoryService.getMonthlySummaries()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerAttendanceMonthlyHistoryQueryDto` (manager-attendance-monthly-history.dto.ts): `branchId`, `memberId`, `smartId`, `month`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 2. `GET /api/v1/manager/attendance/monthly-history/export-csv`
- **Handler**: `ManagerAttendanceMonthlyHistoryQueryController.exportCsv` → `ManagerAttendanceMonthlyHistoryService.exportCsv()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerAttendanceMonthlyHistoryQueryDto` (manager-attendance-monthly-history.dto.ts): `branchId`, `memberId`, `smartId`, `month`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

## Emitted Domain Events
None.

## Consumed Events
None declared.

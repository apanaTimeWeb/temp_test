# Manager attendance-daily Frozen API & Event Contract

Base path: `/api/v1/manager/attendance/daily` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN`

## Public HTTP Endpoints
### 1. `POST /api/v1/manager/attendance/daily/mark`
- **Handler**: `ManagerAttendanceDailyCommandController.markAttendance` → `ManagerAttendanceDailyService.markAttendance()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
  - `Idempotency-Key: <uuid>` (also accepted as `X-Idempotency-Key`) — read by this route
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerAttendanceDailyQueryDto` (manager-attendance-daily.dto.ts): `branchId`, `date`, `shiftId`, `status`
  - `MarkManagerDailyAttendanceDto` (manager-attendance-daily.dto.ts): `date`, `inTime`, `outTime`, `checkInMethod`, `excused`, `leaveReason`
  - `BulkMarkManagerDailyAttendanceDto` (manager-attendance-daily.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 2. `POST /api/v1/manager/attendance/daily/bulk-mark`
- **Handler**: `ManagerAttendanceDailyCommandController.bulkMarkAttendance` → `ManagerAttendanceDailyService.bulkMarkAttendance()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerAttendanceDailyQueryDto` (manager-attendance-daily.dto.ts): `branchId`, `date`, `shiftId`, `status`
  - `MarkManagerDailyAttendanceDto` (manager-attendance-daily.dto.ts): `date`, `inTime`, `outTime`, `checkInMethod`, `excused`, `leaveReason`
  - `BulkMarkManagerDailyAttendanceDto` (manager-attendance-daily.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 3. `GET /api/v1/manager/attendance/daily`
- **Handler**: `ManagerAttendanceDailyQueryController.listDailyAttendance` → `ManagerAttendanceDailyService.listDailyAttendance()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerAttendanceDailyQueryDto` (manager-attendance-daily.dto.ts): `branchId`, `date`, `shiftId`, `status`
  - `MarkManagerDailyAttendanceDto` (manager-attendance-daily.dto.ts): `date`, `inTime`, `outTime`, `checkInMethod`, `excused`, `leaveReason`
  - `BulkMarkManagerDailyAttendanceDto` (manager-attendance-daily.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 4. `GET /api/v1/manager/attendance/daily/export-csv`
- **Handler**: `ManagerAttendanceDailyQueryController.exportCsv` → `ManagerAttendanceDailyService.exportCsv()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerAttendanceDailyQueryDto` (manager-attendance-daily.dto.ts): `branchId`, `date`, `shiftId`, `status`
  - `MarkManagerDailyAttendanceDto` (manager-attendance-daily.dto.ts): `date`, `inTime`, `outTime`, `checkInMethod`, `excused`, `leaveReason`
  - `BulkMarkManagerDailyAttendanceDto` (manager-attendance-daily.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

## Emitted Domain Events
### `manager.attendance.daily.marked`
- Constant: `MARKED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

### `manager.attendance.daily.bulk_marked`
- Constant: `BULK_MARKED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

## Consumed Events
None declared.

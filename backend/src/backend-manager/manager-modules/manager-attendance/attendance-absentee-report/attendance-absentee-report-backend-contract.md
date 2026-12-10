# Manager attendance-absentee-report Frozen API & Event Contract

Base path: `/api/v1/manager/attendance/absentee-report` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN`

## Public HTTP Endpoints
### 1. `POST /api/v1/manager/attendance/absentee-report/send-alerts`
- **Handler**: `ManagerAttendanceAbsenteeReportCommandController.sendAlerts` → `ManagerAttendanceAbsenteeReportService.sendAlerts()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
  - `Idempotency-Key: <uuid>` (also accepted as `X-Idempotency-Key`) — read by this route
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerAbsenteeReportQueryDto` (manager-attendance-absentee-report.dto.ts): `branchId`, `minDays`
  - `NotifyAbsenteeParentDto` (manager-attendance-absentee-report.dto.ts): `message`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 2. `POST /api/v1/manager/attendance/absentee-report/:memberId/notify-parent`
- **Handler**: `ManagerAttendanceAbsenteeReportCommandController.notifyParent` → `ManagerAttendanceAbsenteeReportService.notifyParent()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerAbsenteeReportQueryDto` (manager-attendance-absentee-report.dto.ts): `branchId`, `minDays`
  - `NotifyAbsenteeParentDto` (manager-attendance-absentee-report.dto.ts): `message`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 3. `GET /api/v1/manager/attendance/absentee-report`
- **Handler**: `ManagerAttendanceAbsenteeReportQueryController.listAbsentees` → `ManagerAttendanceAbsenteeReportService.listAbsentees()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerAbsenteeReportQueryDto` (manager-attendance-absentee-report.dto.ts): `branchId`, `minDays`
  - `NotifyAbsenteeParentDto` (manager-attendance-absentee-report.dto.ts): `message`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 4. `GET /api/v1/manager/attendance/absentee-report/export-csv`
- **Handler**: `ManagerAttendanceAbsenteeReportQueryController.exportCsv` → `ManagerAttendanceAbsenteeReportService.exportCsv()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerAbsenteeReportQueryDto` (manager-attendance-absentee-report.dto.ts): `branchId`, `minDays`
  - `NotifyAbsenteeParentDto` (manager-attendance-absentee-report.dto.ts): `message`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

## Emitted Domain Events
### `manager.attendance.absentee.parent_notified`
- Constant: `PARENT_NOTIFIED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

## Consumed Events
None declared.

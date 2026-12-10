# Admin staff-attendance Frozen API & Event Contract

Base path: `/api/v1/admin/staff_attendance` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`

## Public HTTP Endpoints
### 1. `POST /api/v1/admin/staff_attendance`
- **Handler**: `AdminStaffAttendanceCommandController.markAttendance` → `AdminStaffAttendanceService.markAttendance()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
  - `Idempotency-Key: <uuid>` (also accepted as `X-Idempotency-Key`) — read by this route
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminStaffAttendanceMarkDto` (admin-staff-attendance.dto.ts): `shiftName`, `shiftType`, `shiftTiming`, `totalHours`, `checkInAt`, `checkOutAt`
  - `AdminStaffAttendanceRegularizeDto` (admin-staff-attendance.dto.ts): `totalHours`
  - `AdminStaffRosterUpsertDto` (admin-staff-attendance.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 2. `POST /api/v1/admin/staff_attendance/regularize`
- **Handler**: `AdminStaffAttendanceCommandController.regularizeAttendance` → `AdminStaffAttendanceService.regularizeAttendance()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
  - `Idempotency-Key: <uuid>` (also accepted as `X-Idempotency-Key`) — read by this route
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminStaffAttendanceMarkDto` (admin-staff-attendance.dto.ts): `shiftName`, `shiftType`, `shiftTiming`, `totalHours`, `checkInAt`, `checkOutAt`
  - `AdminStaffAttendanceRegularizeDto` (admin-staff-attendance.dto.ts): `totalHours`
  - `AdminStaffRosterUpsertDto` (admin-staff-attendance.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 3. `POST /api/v1/admin/staff_attendance/roster`
- **Handler**: `AdminStaffAttendanceCommandController.createRosterSlot` → `AdminStaffAttendanceService.createRosterSlot()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
  - `Idempotency-Key: <uuid>` (also accepted as `X-Idempotency-Key`) — read by this route
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminStaffAttendanceMarkDto` (admin-staff-attendance.dto.ts): `shiftName`, `shiftType`, `shiftTiming`, `totalHours`, `checkInAt`, `checkOutAt`
  - `AdminStaffAttendanceRegularizeDto` (admin-staff-attendance.dto.ts): `totalHours`
  - `AdminStaffRosterUpsertDto` (admin-staff-attendance.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 4. `POST /api/v1/admin/staff_attendance/leaves`
- **Handler**: `AdminStaffAttendanceCommandController.createLeaveRequest` → `AdminStaffAttendanceService.createLeaveRequest()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminStaffAttendanceMarkDto` (admin-staff-attendance.dto.ts): `shiftName`, `shiftType`, `shiftTiming`, `totalHours`, `checkInAt`, `checkOutAt`
  - `AdminStaffAttendanceRegularizeDto` (admin-staff-attendance.dto.ts): `totalHours`
  - `AdminStaffRosterUpsertDto` (admin-staff-attendance.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 5. `PATCH /api/v1/admin/staff_attendance/leaves/:id/decision`
- **Handler**: `AdminStaffAttendanceCommandController.decideLeaveRequest` → `AdminStaffAttendanceService.decideLeaveRequest()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminStaffAttendanceMarkDto` (admin-staff-attendance.dto.ts): `shiftName`, `shiftType`, `shiftTiming`, `totalHours`, `checkInAt`, `checkOutAt`
  - `AdminStaffAttendanceRegularizeDto` (admin-staff-attendance.dto.ts): `totalHours`
  - `AdminStaffRosterUpsertDto` (admin-staff-attendance.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

### 6. `GET /api/v1/admin/staff_attendance`
- **Handler**: `AdminStaffAttendanceQueryController.listAttendance` → `AdminStaffAttendanceService.listAttendance()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminStaffAttendanceMarkDto` (admin-staff-attendance.dto.ts): `shiftName`, `shiftType`, `shiftTiming`, `totalHours`, `checkInAt`, `checkOutAt`
  - `AdminStaffAttendanceRegularizeDto` (admin-staff-attendance.dto.ts): `totalHours`
  - `AdminStaffRosterUpsertDto` (admin-staff-attendance.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

### 7. `GET /api/v1/admin/staff_attendance/roster`
- **Handler**: `AdminStaffAttendanceQueryController.listRoster` → `AdminStaffAttendanceService.listRoster()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminStaffAttendanceMarkDto` (admin-staff-attendance.dto.ts): `shiftName`, `shiftType`, `shiftTiming`, `totalHours`, `checkInAt`, `checkOutAt`
  - `AdminStaffAttendanceRegularizeDto` (admin-staff-attendance.dto.ts): `totalHours`
  - `AdminStaffRosterUpsertDto` (admin-staff-attendance.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 8. `GET /api/v1/admin/staff_attendance/leaves`
- **Handler**: `AdminStaffAttendanceQueryController.listLeaves` → `AdminStaffAttendanceService.listLeaves()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminStaffAttendanceMarkDto` (admin-staff-attendance.dto.ts): `shiftName`, `shiftType`, `shiftTiming`, `totalHours`, `checkInAt`, `checkOutAt`
  - `AdminStaffAttendanceRegularizeDto` (admin-staff-attendance.dto.ts): `totalHours`
  - `AdminStaffRosterUpsertDto` (admin-staff-attendance.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

## Emitted Domain Events
### `admin.staff.attendance.marked`
- Constant: `MARKED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

### `admin.staff.attendance.regularized`
- Constant: `REGULARIZED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

### `admin.staff.roster.saved`
- Constant: `ROSTER_SAVED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

### `admin.staff.leave.requested`
- Constant: `LEAVE_REQUESTED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

### `admin.staff.leave.decided`
- Constant: `LEAVE_DECIDED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

## Consumed Events
None declared.

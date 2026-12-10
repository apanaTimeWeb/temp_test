# Admin staff-payroll Frozen API & Event Contract

Base path: `/api/v1/admin/staff_payroll` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`

## Public HTTP Endpoints
### 1. `POST /api/v1/admin/staff_payroll`
- **Handler**: `AdminStaffPayrollCommandController.createPayroll` → `AdminStaffPayrollService.createPayroll()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
  - `Idempotency-Key: <uuid>` (also accepted as `X-Idempotency-Key`) — read by this route
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminStaffPayrollAttendanceStatsDto` (admin-staff-payroll.dto.ts): `totalWorkingDays`, `presentDays`, `absentDays`, `leavesTaken`
  - `AdminStaffPayrollCreateDto` (admin-staff-payroll.dto.ts): `allowancesMinor`, `deductionsMinor`, `advanceSalaryDeductionMinor`, `currency`, `attendanceStats`
  - `AdminStaffPayrollDisburseDto` (admin-staff-payroll.dto.ts): `transactionRef`
  - `AdminStaffPayrollListQueryDto` (admin-staff-payroll.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 2. `POST /api/v1/admin/staff_payroll/disburse`
- **Handler**: `AdminStaffPayrollCommandController.disbursePayroll` → `AdminStaffPayrollService.disbursePayroll()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminStaffPayrollAttendanceStatsDto` (admin-staff-payroll.dto.ts): `totalWorkingDays`, `presentDays`, `absentDays`, `leavesTaken`
  - `AdminStaffPayrollCreateDto` (admin-staff-payroll.dto.ts): `allowancesMinor`, `deductionsMinor`, `advanceSalaryDeductionMinor`, `currency`, `attendanceStats`
  - `AdminStaffPayrollDisburseDto` (admin-staff-payroll.dto.ts): `transactionRef`
  - `AdminStaffPayrollListQueryDto` (admin-staff-payroll.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 3. `GET /api/v1/admin/staff_payroll`
- **Handler**: `AdminStaffPayrollQueryController.listPayrolls` → `AdminStaffPayrollService.listPayrolls()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminStaffPayrollAttendanceStatsDto` (admin-staff-payroll.dto.ts): `totalWorkingDays`, `presentDays`, `absentDays`, `leavesTaken`
  - `AdminStaffPayrollCreateDto` (admin-staff-payroll.dto.ts): `allowancesMinor`, `deductionsMinor`, `advanceSalaryDeductionMinor`, `currency`, `attendanceStats`
  - `AdminStaffPayrollDisburseDto` (admin-staff-payroll.dto.ts): `transactionRef`
  - `AdminStaffPayrollListQueryDto` (admin-staff-payroll.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

### 4. `GET /api/v1/admin/staff_payroll/:id/slip`
- **Handler**: `AdminStaffPayrollQueryController.getSlip` → `AdminStaffPayrollService.getSlip()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminStaffPayrollAttendanceStatsDto` (admin-staff-payroll.dto.ts): `totalWorkingDays`, `presentDays`, `absentDays`, `leavesTaken`
  - `AdminStaffPayrollCreateDto` (admin-staff-payroll.dto.ts): `allowancesMinor`, `deductionsMinor`, `advanceSalaryDeductionMinor`, `currency`, `attendanceStats`
  - `AdminStaffPayrollDisburseDto` (admin-staff-payroll.dto.ts): `transactionRef`
  - `AdminStaffPayrollListQueryDto` (admin-staff-payroll.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

## Emitted Domain Events
### `admin.staff.payroll.created`
- Constant: `CREATED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

### `admin.staff.payroll.disbursed`
- Constant: `DISBURSED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

## Consumed Events
None declared.

# Manager attendance-qr-scanner Frozen API & Event Contract

Base path: `/api/v1/manager/attendance/qr-scanner` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN`

## Public HTTP Endpoints
### 1. `POST /api/v1/manager/attendance/qr-scanner/scan`
- **Handler**: `ManagerAttendanceQrScannerCommandController.processScan` → `ManagerAttendanceQrScannerService.processScan()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
  - `Idempotency-Key: <uuid>` (also accepted as `X-Idempotency-Key`) — read by this route
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerQrScannerRecentQueryDto` (manager-attendance-qr-scanner.dto.ts): `branchId`
  - `ScanManagerQrAttendanceDto` (manager-attendance-qr-scanner.dto.ts): `branchId`, `memberId`, `smartId`, `action`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 2. `POST /api/v1/manager/attendance/qr-scanner/verify`
- **Handler**: `ManagerAttendanceQrScannerCommandController.verifyScan` → `ManagerAttendanceQrScannerService.processScan()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerQrScannerRecentQueryDto` (manager-attendance-qr-scanner.dto.ts): `branchId`
  - `ScanManagerQrAttendanceDto` (manager-attendance-qr-scanner.dto.ts): `branchId`, `memberId`, `smartId`, `action`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 3. `GET /api/v1/manager/attendance/qr-scanner/recent`
- **Handler**: `ManagerAttendanceQrScannerQueryController.listRecentScans` → `ManagerAttendanceQrScannerService.listRecentScans()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerQrScannerRecentQueryDto` (manager-attendance-qr-scanner.dto.ts): `branchId`
  - `ScanManagerQrAttendanceDto` (manager-attendance-qr-scanner.dto.ts): `branchId`, `memberId`, `smartId`, `action`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

## Emitted Domain Events
### `manager.attendance.qr.checked_in`
- Constant: `CHECKED_IN`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

### `manager.attendance.qr.checked_out`
- Constant: `CHECKED_OUT`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

## Consumed Events
None declared.

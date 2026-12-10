# Manager lockers-management Frozen API & Event Contract

Base path: `/api/v1/manager/lockers` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN`

## Public HTTP Endpoints
### 1. `POST /api/v1/manager/lockers/:lockerId/allot`
- **Handler**: `ManagerLockersManagementCommandController.allotLocker` → `ManagerLockersManagementService.allotLocker()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerLockersListQueryDto` (manager-lockers-management.dto.ts): `branchId`, `status`
  - `AllotManagerLockerDto` (manager-lockers-management.dto.ts): `allottedByStaffId`, `allottedByManager`, `expiryDate`
  - `ReportLostLockerKeyDto` (manager-lockers-management.dto.ts): `notes`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 2. `PATCH /api/v1/manager/lockers/:lockerId/release`
- **Handler**: `ManagerLockersManagementCommandController.releaseLocker` → `ManagerLockersManagementService.releaseLocker()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerLockersListQueryDto` (manager-lockers-management.dto.ts): `branchId`, `status`
  - `AllotManagerLockerDto` (manager-lockers-management.dto.ts): `allottedByStaffId`, `allottedByManager`, `expiryDate`
  - `ReportLostLockerKeyDto` (manager-lockers-management.dto.ts): `notes`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 3. `PATCH /api/v1/manager/lockers/:lockerId/report-lost-key`
- **Handler**: `ManagerLockersManagementCommandController.reportLostKey` → `ManagerLockersManagementService.reportLostKey()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerLockersListQueryDto` (manager-lockers-management.dto.ts): `branchId`, `status`
  - `AllotManagerLockerDto` (manager-lockers-management.dto.ts): `allottedByStaffId`, `allottedByManager`, `expiryDate`
  - `ReportLostLockerKeyDto` (manager-lockers-management.dto.ts): `notes`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 4. `GET /api/v1/manager/lockers`
- **Handler**: `ManagerLockersManagementQueryController.listLockers` → `ManagerLockersManagementService.listLockers()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerLockersListQueryDto` (manager-lockers-management.dto.ts): `branchId`, `status`
  - `AllotManagerLockerDto` (manager-lockers-management.dto.ts): `allottedByStaffId`, `allottedByManager`, `expiryDate`
  - `ReportLostLockerKeyDto` (manager-lockers-management.dto.ts): `notes`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

## Emitted Domain Events
### `manager.lockers.allotted`
- Constant: `ALLOTTED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

### `manager.lockers.released`
- Constant: `RELEASED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

### `manager.lockers.lost_key_reported`
- Constant: `LOST_KEY_REPORTED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

## Consumed Events
None declared.

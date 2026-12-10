# Manager seats-matrix Frozen API & Event Contract

Base path: `/api/v1/manager/seats/matrix` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN`

## Public HTTP Endpoints
### 1. `POST /api/v1/manager/seats/matrix/allocate`
- **Handler**: `ManagerSeatsMatrixCommandController.allocateSeat` → `ManagerSeatsMatrixService.allocateSeat()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerSeatsMatrixQueryDto` (manager-seats-matrix.dto.ts): `branchId`, `shiftId`
  - `AllocateManagerSeatDto` (manager-seats-matrix.dto.ts): `reason`, `durationDays`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 2. `PATCH /api/v1/manager/seats/matrix/:seatId/release`
- **Handler**: `ManagerSeatsMatrixCommandController.releaseSeat` → `ManagerSeatsMatrixService.releaseSeat()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerSeatsMatrixQueryDto` (manager-seats-matrix.dto.ts): `branchId`, `shiftId`
  - `AllocateManagerSeatDto` (manager-seats-matrix.dto.ts): `reason`, `durationDays`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 3. `GET /api/v1/manager/seats/matrix`
- **Handler**: `ManagerSeatsMatrixQueryController.getSeatMatrix` → `ManagerSeatsMatrixService.getSeatMatrix()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerSeatsMatrixQueryDto` (manager-seats-matrix.dto.ts): `branchId`, `shiftId`
  - `AllocateManagerSeatDto` (manager-seats-matrix.dto.ts): `reason`, `durationDays`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 4. `GET /api/v1/manager/seats/matrix/allocations`
- **Handler**: `ManagerSeatsMatrixQueryController.listAllocations` → `ManagerSeatsMatrixService.listAllocations()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerSeatsMatrixQueryDto` (manager-seats-matrix.dto.ts): `branchId`, `shiftId`
  - `AllocateManagerSeatDto` (manager-seats-matrix.dto.ts): `reason`, `durationDays`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

## Emitted Domain Events
### `manager.seats.matrix.allocated`
- Constant: `ALLOCATED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

### `manager.seats.matrix.released`
- Constant: `RELEASED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

## Consumed Events
None declared.

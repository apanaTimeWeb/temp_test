# Admin seats-management Frozen API & Event Contract

Base path: `/api/v1/admin/seats` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`

## Public HTTP Endpoints
### 1. `POST /api/v1/admin/seats`
- **Handler**: `AdminSeatsManagementCommandController.createSeat` → `AdminSeatsManagementService.createSeat()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminSeatsCreateRequestDto` (admin-seats-management.dto.ts): fields not statically extractable
  - `AdminSeatsUpdateRequestDto` (admin-seats-management.dto.ts): fields not statically extractable
  - `AdminSeatsManagementListQueryDto` (admin-seats-management.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 2. `PATCH /api/v1/admin/seats/:id`
- **Handler**: `AdminSeatsManagementCommandController.updateSeat` → `AdminSeatsManagementService.updateSeat()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminSeatsCreateRequestDto` (admin-seats-management.dto.ts): fields not statically extractable
  - `AdminSeatsUpdateRequestDto` (admin-seats-management.dto.ts): fields not statically extractable
  - `AdminSeatsManagementListQueryDto` (admin-seats-management.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

### 3. `DELETE /api/v1/admin/seats/:id`
- **Handler**: `AdminSeatsManagementCommandController.deleteSeat` → `AdminSeatsManagementService.deleteSeat()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminSeatsCreateRequestDto` (admin-seats-management.dto.ts): fields not statically extractable
  - `AdminSeatsUpdateRequestDto` (admin-seats-management.dto.ts): fields not statically extractable
  - `AdminSeatsManagementListQueryDto` (admin-seats-management.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

### 4. `GET /api/v1/admin/seats`
- **Handler**: `AdminSeatsManagementQueryController.listSeats` → `AdminSeatsManagementService.listSeats()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminSeatsCreateRequestDto` (admin-seats-management.dto.ts): fields not statically extractable
  - `AdminSeatsUpdateRequestDto` (admin-seats-management.dto.ts): fields not statically extractable
  - `AdminSeatsManagementListQueryDto` (admin-seats-management.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

## Emitted Domain Events
### `ADMIN.SEATS_MANAGEMENT.CREATED`
- Constant: `CREATED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

### `ADMIN.SEATS_MANAGEMENT.UPDATED`
- Constant: `UPDATED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

### `ADMIN.SEATS_MANAGEMENT.DELETED`
- Constant: `DELETED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

## Consumed Events
None declared.

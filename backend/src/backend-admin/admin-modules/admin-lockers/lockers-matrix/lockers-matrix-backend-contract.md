# Admin lockers-matrix Frozen API & Event Contract

Base path: `/api/v1/admin/seats_shifts_lockers/lockers` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`

## Public HTTP Endpoints
### 1. `POST /api/v1/admin/seats_shifts_lockers/lockers`
- **Handler**: `AdminLockersMatrixCommandController.createLocker` → `AdminLockersMatrixService.createLocker()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminLockersCreateDto` (admin-lockers-matrix.dto.ts): fields not statically extractable
  - `AdminLockersUpdateDto` (admin-lockers-matrix.dto.ts): fields not statically extractable
  - `AdminLockersMatrixListQueryDto` (admin-lockers-matrix.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 2. `PATCH /api/v1/admin/seats_shifts_lockers/lockers/:id`
- **Handler**: `AdminLockersMatrixCommandController.updateLocker` → `AdminLockersMatrixService.updateLocker()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminLockersCreateDto` (admin-lockers-matrix.dto.ts): fields not statically extractable
  - `AdminLockersUpdateDto` (admin-lockers-matrix.dto.ts): fields not statically extractable
  - `AdminLockersMatrixListQueryDto` (admin-lockers-matrix.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

### 3. `GET /api/v1/admin/seats_shifts_lockers/lockers`
- **Handler**: `AdminLockersMatrixQueryController.listLockers` → `AdminLockersMatrixService.listLockers()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminLockersCreateDto` (admin-lockers-matrix.dto.ts): fields not statically extractable
  - `AdminLockersUpdateDto` (admin-lockers-matrix.dto.ts): fields not statically extractable
  - `AdminLockersMatrixListQueryDto` (admin-lockers-matrix.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

## Emitted Domain Events
None.

## Consumed Events
None declared.

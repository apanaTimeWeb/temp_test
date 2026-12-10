# Admin seats-matrix Frozen API & Event Contract

Base path: `/api/v1/admin/seats_shifts_lockers/seat-matrix` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`

## Public HTTP Endpoints
### 1. `PATCH /api/v1/admin/seats_shifts_lockers/seat-matrix/:id/status`
- **Handler**: `AdminSeatsMatrixCommandController.updateStatus` → `AdminSeatsMatrixService.updateStatus()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminSeatsMatrixStatusUpdateDto` (admin-seats-matrix.dto.ts): fields not statically extractable
  - `AdminSeatsMatrixListQueryDto` (admin-seats-matrix.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

### 2. `GET /api/v1/admin/seats_shifts_lockers/seat-matrix`
- **Handler**: `AdminSeatsMatrixQueryController.getMatrix` → `AdminSeatsMatrixService.getMatrix()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminSeatsMatrixStatusUpdateDto` (admin-seats-matrix.dto.ts): fields not statically extractable
  - `AdminSeatsMatrixListQueryDto` (admin-seats-matrix.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

## Emitted Domain Events
None.

## Consumed Events
None declared.

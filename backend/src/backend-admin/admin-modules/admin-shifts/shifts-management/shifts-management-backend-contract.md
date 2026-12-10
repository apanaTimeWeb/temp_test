# Admin shifts-management Frozen API & Event Contract

Base path: `/api/v1/admin/shifts` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`

## Public HTTP Endpoints
### 1. `POST /api/v1/admin/shifts`
- **Handler**: `AdminShiftsManagementCommandController.createShift` → `AdminShiftsManagementService.createShift()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminShiftsCreateRequestDto` (admin-shifts-management.dto.ts): fields not statically extractable
  - `AdminShiftsUpdateRequestDto` (admin-shifts-management.dto.ts): fields not statically extractable
  - `AdminShiftsManagementListQueryDto` (admin-shifts-management.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 2. `PATCH /api/v1/admin/shifts/:id`
- **Handler**: `AdminShiftsManagementCommandController.updateShift` → `AdminShiftsManagementService.updateShift()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminShiftsCreateRequestDto` (admin-shifts-management.dto.ts): fields not statically extractable
  - `AdminShiftsUpdateRequestDto` (admin-shifts-management.dto.ts): fields not statically extractable
  - `AdminShiftsManagementListQueryDto` (admin-shifts-management.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

### 3. `DELETE /api/v1/admin/shifts/:id`
- **Handler**: `AdminShiftsManagementCommandController.deleteShift` → `AdminShiftsManagementService.deleteShift()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminShiftsCreateRequestDto` (admin-shifts-management.dto.ts): fields not statically extractable
  - `AdminShiftsUpdateRequestDto` (admin-shifts-management.dto.ts): fields not statically extractable
  - `AdminShiftsManagementListQueryDto` (admin-shifts-management.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

### 4. `GET /api/v1/admin/shifts`
- **Handler**: `AdminShiftsManagementQueryController.listShifts` → `AdminShiftsManagementService.listShifts()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminShiftsCreateRequestDto` (admin-shifts-management.dto.ts): fields not statically extractable
  - `AdminShiftsUpdateRequestDto` (admin-shifts-management.dto.ts): fields not statically extractable
  - `AdminShiftsManagementListQueryDto` (admin-shifts-management.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

## Emitted Domain Events
### `ADMIN.SHIFTS_MANAGEMENT.CREATED`
- Constant: `CREATED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

### `ADMIN.SHIFTS_MANAGEMENT.UPDATED`
- Constant: `UPDATED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

### `ADMIN.SHIFTS_MANAGEMENT.DELETED`
- Constant: `DELETED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

## Consumed Events
None declared.

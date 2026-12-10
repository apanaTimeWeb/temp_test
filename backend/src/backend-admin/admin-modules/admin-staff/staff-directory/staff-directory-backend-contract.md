# Admin staff-directory Frozen API & Event Contract

Base path: `/api/v1/admin/staff_users` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`

## Public HTTP Endpoints
### 1. `POST /api/v1/admin/staff_users`
- **Handler**: `AdminStaffDirectoryCommandController.createStaff` → `AdminStaffDirectoryService.createStaff()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminStaffDirectoryCreateDto` (admin-staff-directory.dto.ts): `masterUserId`, `branchManagerAssignmentId`, `staffCode`, `roleLabel`, `status`, `baseSalaryMinor`, `currency`, `bankDetails`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 2. `PATCH /api/v1/admin/staff_users/:id`
- **Handler**: `AdminStaffDirectoryCommandController.updateStaff` → `AdminStaffDirectoryService.updateStaff()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminStaffDirectoryCreateDto` (admin-staff-directory.dto.ts): `masterUserId`, `branchManagerAssignmentId`, `staffCode`, `roleLabel`, `status`, `baseSalaryMinor`, `currency`, `bankDetails`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

### 3. `DELETE /api/v1/admin/staff_users/:id`
- **Handler**: `AdminStaffDirectoryCommandController.deleteStaff` → `AdminStaffDirectoryService.deleteStaff()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminStaffDirectoryCreateDto` (admin-staff-directory.dto.ts): `masterUserId`, `branchManagerAssignmentId`, `staffCode`, `roleLabel`, `status`, `baseSalaryMinor`, `currency`, `bankDetails`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

### 4. `GET /api/v1/admin/staff_users`
- **Handler**: `AdminStaffDirectoryQueryController.listStaff` → `AdminStaffDirectoryService.listStaff()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminStaffDirectoryCreateDto` (admin-staff-directory.dto.ts): `masterUserId`, `branchManagerAssignmentId`, `staffCode`, `roleLabel`, `status`, `baseSalaryMinor`, `currency`, `bankDetails`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

### 5. `GET /api/v1/admin/staff_users/:id`
- **Handler**: `AdminStaffDirectoryQueryController.getStaffById` → `AdminStaffDirectoryService.getStaffById()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminStaffDirectoryCreateDto` (admin-staff-directory.dto.ts): `masterUserId`, `branchManagerAssignmentId`, `staffCode`, `roleLabel`, `status`, `baseSalaryMinor`, `currency`, `bankDetails`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

## Emitted Domain Events
### `admin.staff.created`
- Constant: `CREATED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

### `admin.staff.updated`
- Constant: `UPDATED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

### `admin.staff.status_changed`
- Constant: `STATUS_CHANGED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

### `admin.staff.deleted`
- Constant: `DELETED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

## Consumed Events
None declared.

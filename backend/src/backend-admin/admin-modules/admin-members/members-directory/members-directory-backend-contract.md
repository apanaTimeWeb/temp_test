# Admin members-directory Frozen API & Event Contract

Base path: `/api/v1/admin/members` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`

## Public HTTP Endpoints
### 1. `POST /api/v1/admin/members`
- **Handler**: `AdminMembersDirectoryCommandController.createMember` → `AdminMembersDirectoryService.createMember()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminMembersDirectoryCreateDto` (admin-members-directory.dto.ts): fields not statically extractable
  - `AdminMembersDirectoryUpdateDto` (admin-members-directory.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 2. `PATCH /api/v1/admin/members/:id`
- **Handler**: `AdminMembersDirectoryCommandController.updateMember` → `AdminMembersDirectoryService.updateMember()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminMembersDirectoryCreateDto` (admin-members-directory.dto.ts): fields not statically extractable
  - `AdminMembersDirectoryUpdateDto` (admin-members-directory.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

### 3. `DELETE /api/v1/admin/members/:id`
- **Handler**: `AdminMembersDirectoryCommandController.deleteMember` → `AdminMembersDirectoryService.deleteMember()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminMembersDirectoryCreateDto` (admin-members-directory.dto.ts): fields not statically extractable
  - `AdminMembersDirectoryUpdateDto` (admin-members-directory.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

### 4. `GET /api/v1/admin/members`
- **Handler**: `AdminMembersDirectoryQueryController.listMembers` → `AdminMembersDirectoryService.listMembers()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminMembersDirectoryCreateDto` (admin-members-directory.dto.ts): fields not statically extractable
  - `AdminMembersDirectoryUpdateDto` (admin-members-directory.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

### 5. `GET /api/v1/admin/members/:id`
- **Handler**: `AdminMembersDirectoryQueryController.getMember` → `AdminMembersDirectoryService.getMember()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminMembersDirectoryCreateDto` (admin-members-directory.dto.ts): fields not statically extractable
  - `AdminMembersDirectoryUpdateDto` (admin-members-directory.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

## Emitted Domain Events
None.

## Consumed Events
None declared.

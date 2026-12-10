# Admin members-blacklist Frozen API & Event Contract

Base path: `/api/v1/admin/members/blacklist` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`

## Public HTTP Endpoints
### 1. `POST /api/v1/admin/members/blacklist`
- **Handler**: `AdminMembersBlacklistCommandController.createEntry` → `AdminMembersBlacklistService.createEntry()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminMembersBlacklistCreateDto` (admin-members-blacklist.dto.ts): fields not statically extractable
  - `AdminMembersBlacklistListQueryDto` (admin-members-blacklist.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 2. `PATCH /api/v1/admin/members/blacklist/:id/revoke`
- **Handler**: `AdminMembersBlacklistCommandController.revokeEntry` → `AdminMembersBlacklistService.revokeEntry()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminMembersBlacklistCreateDto` (admin-members-blacklist.dto.ts): fields not statically extractable
  - `AdminMembersBlacklistListQueryDto` (admin-members-blacklist.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

### 3. `GET /api/v1/admin/members/blacklist`
- **Handler**: `AdminMembersBlacklistQueryController.listEntries` → `AdminMembersBlacklistService.listEntries()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminMembersBlacklistCreateDto` (admin-members-blacklist.dto.ts): fields not statically extractable
  - `AdminMembersBlacklistListQueryDto` (admin-members-blacklist.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

## Emitted Domain Events
None.

## Consumed Events
None declared.

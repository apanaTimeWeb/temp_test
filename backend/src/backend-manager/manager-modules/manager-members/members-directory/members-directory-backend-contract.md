# Manager members-directory Frozen API & Event Contract

Base path: `/api/v1/manager/members/directory` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN`

## Public HTTP Endpoints
### 1. `PATCH /api/v1/manager/members/directory/:id/status`
- **Handler**: `ManagerMembersDirectoryCommandController.updateStatus` → `ManagerMembersDirectoryService.updateMemberStatus()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
  - `Idempotency-Key: <uuid>` (also accepted as `X-Idempotency-Key`) — read by this route
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerMembersDirectoryListQueryDto` (manager-members-directory.dto.ts): `branchId`, `status`, `search`
  - `UpdateManagerMemberStatusDto` (manager-members-directory.dto.ts): fields not statically extractable
  - `UpdateManagerMemberProfileDto` (manager-members-directory.dto.ts): `name`, `phone`, `email`, `address`, `department`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 2. `PATCH /api/v1/manager/members/directory/:id`
- **Handler**: `ManagerMembersDirectoryCommandController.updateProfile` → `ManagerMembersDirectoryService.updateMemberProfile()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerMembersDirectoryListQueryDto` (manager-members-directory.dto.ts): `branchId`, `status`, `search`
  - `UpdateManagerMemberStatusDto` (manager-members-directory.dto.ts): fields not statically extractable
  - `UpdateManagerMemberProfileDto` (manager-members-directory.dto.ts): `name`, `phone`, `email`, `address`, `department`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 3. `GET /api/v1/manager/members/directory`
- **Handler**: `ManagerMembersDirectoryQueryController.listMembers` → `ManagerMembersDirectoryService.listMembers()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerMembersDirectoryListQueryDto` (manager-members-directory.dto.ts): `branchId`, `status`, `search`
  - `UpdateManagerMemberStatusDto` (manager-members-directory.dto.ts): fields not statically extractable
  - `UpdateManagerMemberProfileDto` (manager-members-directory.dto.ts): `name`, `phone`, `email`, `address`, `department`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 4. `GET /api/v1/manager/members/directory/export-csv`
- **Handler**: `ManagerMembersDirectoryQueryController.exportCsv` → `ManagerMembersDirectoryService.exportCsv()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerMembersDirectoryListQueryDto` (manager-members-directory.dto.ts): `branchId`, `status`, `search`
  - `UpdateManagerMemberStatusDto` (manager-members-directory.dto.ts): fields not statically extractable
  - `UpdateManagerMemberProfileDto` (manager-members-directory.dto.ts): `name`, `phone`, `email`, `address`, `department`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 5. `GET /api/v1/manager/members/directory/:id`
- **Handler**: `ManagerMembersDirectoryQueryController.getMemberById` → `ManagerMembersDirectoryService.getMemberById()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerMembersDirectoryListQueryDto` (manager-members-directory.dto.ts): `branchId`, `status`, `search`
  - `UpdateManagerMemberStatusDto` (manager-members-directory.dto.ts): fields not statically extractable
  - `UpdateManagerMemberProfileDto` (manager-members-directory.dto.ts): `name`, `phone`, `email`, `address`, `department`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

## Emitted Domain Events
### `manager.members.directory.status_updated`
- Constant: `STATUS_UPDATED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

### `manager.members.directory.profile_updated`
- Constant: `PROFILE_UPDATED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

## Consumed Events
None declared.

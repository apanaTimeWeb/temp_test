# Superadmin users-directory Frozen API & Event Contract

Base path: `/api/v1/superadmin/users/directory` • Guards: `SuperadminJwtAuthGuard, SuperadminRolesGuard` • Roles: `UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN`

## Public HTTP Endpoints
### 1. `POST /api/v1/superadmin/users/directory`
- **Handler**: `SuperadminUsersDirectoryCommandController.create` → `SuperadminUsersDirectoryUserCreateService.create()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
  - `Idempotency-Key: <uuid>` (also accepted as `X-Idempotency-Key`) — read by this route
- **Permission**: `superadmin.users.directory.view`, `superadmin.users.directory.create`
- **Validated input schemas**:
  - `SuperadminUsersDirectoryFilterSchema` (superadmin-users-directory-filter.dto.ts): `search`, `role`, `status`, `page`, `limit`, `format`
  - `SuperadminUsersDirectoryFilterDto` (superadmin-users-directory-filter.dto.ts): `search`, `role`, `status`, `format`
  - `SuperadminUsersDirectoryUserCreateSchema` (superadmin-users-directory-user-create-request.dto.ts): `name`, `username`, `email`, `phone`, `role`, `branch`, `twoFactor`
  - `SuperadminUsersDirectoryUserCreateRequestDto` (superadmin-users-directory-user-create-request.dto.ts): `phone`
  - `SuperadminUsersDirectoryCommandResponseDto` (superadmin-users-directory-command-response.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 2. `POST /api/v1/superadmin/users/directory/whatsapp-dispatch`
- **Handler**: `SuperadminUsersDirectoryCommandController.dispatchWhatsapp` → `SuperadminUsersDirectoryBulkWhatsappDispatchService.execute()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: `superadmin.users.directory.whatsapp_dispatch`
- **Validated input schemas**:
  - `SuperadminUsersDirectoryBulkWhatsappDispatchSchema` (superadmin-users-directory-bulk-whatsapp-dispatch-request.dto.ts): `userIds`, `message`
  - `SuperadminUsersDirectoryBulkWhatsappDispatchRequestDto` (superadmin-users-directory-bulk-whatsapp-dispatch-request.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 3. `GET /api/v1/superadmin/users/directory`
- **Handler**: `SuperadminUsersDirectoryQueryController.list` → `SuperadminUsersDirectoryUserCreateService.list()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: `superadmin.users.directory.view`, `superadmin.users.directory.create`
- **Validated input schemas**:
  - `SuperadminUsersDirectoryFilterSchema` (superadmin-users-directory-filter.dto.ts): `search`, `role`, `status`, `page`, `limit`, `format`
  - `SuperadminUsersDirectoryFilterDto` (superadmin-users-directory-filter.dto.ts): `search`, `role`, `status`, `format`
  - `SuperadminUsersDirectoryUserCreateSchema` (superadmin-users-directory-user-create-request.dto.ts): `name`, `username`, `email`, `phone`, `role`, `branch`, `twoFactor`
  - `SuperadminUsersDirectoryUserCreateRequestDto` (superadmin-users-directory-user-create-request.dto.ts): `phone`
  - `SuperadminUsersDirectoryCommandResponseDto` (superadmin-users-directory-command-response.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

## Emitted Domain Events
### `USERS.DIRECTORY.USER_CREATED`
- Constant: `USER_CREATED`
- Emitting service(s): `SuperadminUsersDirectoryUserCreateService`
- Transport: via the outbox port declared in the module contracts.

### `USERS.DIRECTORY.USER_UPDATED`
- Constant: `USER_UPDATED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

### `USERS.DIRECTORY.WHATSAPP_DISPATCHED`
- Constant: `WHATSAPP_DISPATCHED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

## Consumed Events
None declared.

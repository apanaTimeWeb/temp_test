# Superadmin libraries-overview Frozen API & Event Contract

Base path: `/api/v1/superadmin/libraries/directory` • Guards: `CorePlatformJwtGuard` • Roles: `UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN`

## Public HTTP Endpoints
### 1. `POST /api/v1/superadmin/libraries/directory`
- **Handler**: `LibraryDirectoryCommandController.create`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
- **Validated input**: performed inside the service (controller types the body as `unknown`).
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 2. `PUT /api/v1/superadmin/libraries/directory/:id`
- **Handler**: `LibraryDirectoryCommandController.replace`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
- **Validated input**: performed inside the service (controller types the body as `unknown`).
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 3. `PUT /api/v1/superadmin/libraries/directory/:id/status`
- **Handler**: `LibraryDirectoryCommandController.setStatus`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
- **Validated input**: performed inside the service (controller types the body as `unknown`).
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 4. `PUT /api/v1/superadmin/libraries/directory/:id/settings`
- **Handler**: `LibraryDirectoryCommandController.setSettings`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
- **Validated input**: performed inside the service (controller types the body as `unknown`).
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 5. `GET /api/v1/superadmin/libraries/directory/plans`
- **Handler**: `LibraryDirectoryQueryController.plans` → `LibraryDirectoryQueryService.plans()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
- **Validated input schemas**:
  - `LibraryDirectoryRowDto` (superadmin-libraries-overview-library-directory-response.dto.ts): `id`, `revision`, `code`, `name`, `city`, `status`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

### 6. `GET /api/v1/superadmin/libraries/directory/:libraryId/organization`
- **Handler**: `LibraryDirectoryQueryController.organization` → `LibraryDirectoryQueryService.organization()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
- **Validated input schemas**:
  - `LibraryDirectoryRowDto` (superadmin-libraries-overview-library-directory-response.dto.ts): `id`, `revision`, `code`, `name`, `city`, `status`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 7. `GET /api/v1/superadmin/libraries/directory`
- **Handler**: `LibraryDirectoryQueryController.list` → `LibraryDirectoryQueryService.list()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
- **Validated input schemas**:
  - `LibraryDirectoryRowDto` (superadmin-libraries-overview-library-directory-response.dto.ts): `id`, `revision`, `code`, `name`, `city`, `status`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

## Emitted Domain Events
### `LIBRARIES.LIBRARY.CREATED`
- Constant: `LIBRARY_CREATED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

### `LIBRARIES.LIBRARY.UPDATED`
- Constant: `LIBRARY_UPDATED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

### `LIBRARIES.LIBRARY.STATUS_CHANGED`
- Constant: `LIBRARY_STATUS_CHANGED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

### `LIBRARIES.ACCOUNT.CREATED`
- Constant: `LIBRARY_ACCOUNT_CREATED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

### `LIBRARIES.MODULES.UPDATED`
- Constant: `LIBRARY_MODULES_UPDATED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

## Consumed Events
None declared.

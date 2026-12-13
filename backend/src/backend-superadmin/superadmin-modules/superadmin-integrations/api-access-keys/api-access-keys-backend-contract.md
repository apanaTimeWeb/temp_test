# Superadmin api-access-keys Frozen API & Event Contract

Base path: `/api/v1/superadmin/api-access/keys` • Guards: `SuperadminJwtAuthGuard, SuperadminRolesGuard` • Roles: `UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN`

## Public HTTP Endpoints
### 1. `POST /api/v1/superadmin/api-access/keys`
- **Handler**: `SuperadminApiAccessKeysCommandController.issue` → `SuperadminApiAccessKeysService.issue()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
- **Validated input**: validated via `SuperadminValidationPipe` using `SuperadminApiAccessKeysApiKeyCreateRequestDto` (POST), `ParseUUIDPipe` (`:keyId`), and `SuperadminApiAccessKeysFilterDto` (GET).
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 2. `DELETE /api/v1/superadmin/api-access/keys/:keyId`
- **Handler**: `SuperadminApiAccessKeysCommandController.revoke` → `SuperadminApiAccessKeysService.revoke()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
  - `Idempotency-Key: <uuid>` (also accepted as `X-Idempotency-Key`) — read by this route
- **Permission**: enforced by role guard (UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
- **Validated input**: validated via `SuperadminValidationPipe` using `SuperadminApiAccessKeysApiKeyCreateRequestDto` (POST), `ParseUUIDPipe` (`:keyId`), and `SuperadminApiAccessKeysFilterDto` (GET).
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 3. `POST /api/v1/superadmin/api-access/keys/:keyId/rotate`
- **Handler**: `SuperadminApiAccessKeysCommandController.rotate` → `SuperadminApiAccessKeysService.rotate()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
- **Validated input**: validated via `SuperadminValidationPipe` using `SuperadminApiAccessKeysApiKeyCreateRequestDto` (POST), `ParseUUIDPipe` (`:keyId`), and `SuperadminApiAccessKeysFilterDto` (GET).
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 4. `GET /api/v1/superadmin/api-access/keys`
- **Handler**: `SuperadminApiAccessKeysQueryController.list` → `SuperadminApiAccessKeysService.list()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
- **Validated input**: validated via `SuperadminValidationPipe` using `SuperadminApiAccessKeysApiKeyCreateRequestDto` (POST), `ParseUUIDPipe` (`:keyId`), and `SuperadminApiAccessKeysFilterDto` (GET).
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported (`Content-Type: text/markdown; charset=utf-8`)

## Emitted Domain Events
None.

## Consumed Events
None declared.

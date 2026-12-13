# Superadmin notifications-templates Frozen API & Event Contract

Base path: `/api/v1/superadmin/notifications/templates` • Guards: `SuperadminJwtAuthGuard, SuperadminRolesGuard` • Roles: `UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN`

## Public HTTP Endpoints
### 1. `PUT /api/v1/superadmin/notifications/templates`
- **Handler**: `SuperadminNotificationsTemplatesCommandController.upsert` → `SuperadminNotificationsTemplatesService.upsert()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
- **Validated input**: performed inside the service (controller types the body as `unknown`).
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 2. `PUT /api/v1/superadmin/notifications/templates/:id`
- **Handler**: `SuperadminNotificationsTemplatesCommandController.upsertById`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
- **Validated input**: performed inside the service (controller types the body as `unknown`).
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 3. `PATCH /api/v1/superadmin/notifications/templates/:id`
- **Handler**: `SuperadminNotificationsTemplatesCommandController.patchById`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
- **Validated input**: performed inside the service (controller types the body as `unknown`).
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 4. `GET /api/v1/superadmin/notifications/templates`
- **Handler**: `SuperadminNotificationsTemplatesQueryController.list` → `SuperadminNotificationsTemplatesService.list()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
- **Validated input**: performed inside the service (controller types the body as `unknown`).
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

## Emitted Domain Events
None.

## Consumed Events
None declared.

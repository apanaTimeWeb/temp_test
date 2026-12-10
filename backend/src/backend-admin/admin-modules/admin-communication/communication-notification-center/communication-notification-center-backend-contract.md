# Admin communication-notification-center Frozen API & Event Contract

Base path: `/api/v1/admin/communication/notifications` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`

## Public HTTP Endpoints
### 1. `POST /api/v1/admin/communication/notifications`
- **Handler**: `AdminCommunicationNotificationCenterCommandController.createNotification` → `AdminCommunicationNotificationCenterService.createNotification()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminCommunicationNotificationCreateDto` (admin-communication-notification-center.dto.ts): `category`, `priority`, `icon`, `actionLink`
  - `AdminCommunicationNotificationCenterListQueryDto` (admin-communication-notification-center.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 2. `PATCH /api/v1/admin/communication/notifications/mark-all-read`
- **Handler**: `AdminCommunicationNotificationCenterCommandController.markAllRead` → `AdminCommunicationNotificationCenterService.markAllRead()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminCommunicationNotificationCreateDto` (admin-communication-notification-center.dto.ts): `category`, `priority`, `icon`, `actionLink`
  - `AdminCommunicationNotificationCenterListQueryDto` (admin-communication-notification-center.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 3. `PATCH /api/v1/admin/communication/notifications/:id/read`
- **Handler**: `AdminCommunicationNotificationCenterCommandController.markRead` → `AdminCommunicationNotificationCenterService.markRead()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminCommunicationNotificationCreateDto` (admin-communication-notification-center.dto.ts): `category`, `priority`, `icon`, `actionLink`
  - `AdminCommunicationNotificationCenterListQueryDto` (admin-communication-notification-center.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

### 4. `GET /api/v1/admin/communication/notifications`
- **Handler**: `AdminCommunicationNotificationCenterQueryController.listNotifications` → `AdminCommunicationNotificationCenterService.listNotifications()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminCommunicationNotificationCreateDto` (admin-communication-notification-center.dto.ts): `category`, `priority`, `icon`, `actionLink`
  - `AdminCommunicationNotificationCenterListQueryDto` (admin-communication-notification-center.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

## Emitted Domain Events
### `admin.communication.notification.created`
- Constant: `CREATED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

### `admin.communication.notification.read`
- Constant: `READ`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

### `admin.communication.notification.all_read`
- Constant: `ALL_READ`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

## Consumed Events
None declared.

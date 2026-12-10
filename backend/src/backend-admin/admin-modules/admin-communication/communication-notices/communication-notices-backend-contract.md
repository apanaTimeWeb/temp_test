# Admin communication-notices Frozen API & Event Contract

Base path: `/api/v1/admin/communication/notices` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`

## Public HTTP Endpoints
### 1. `POST /api/v1/admin/communication/notices`
- **Handler**: `AdminCommunicationNoticesCommandController.createNotice` → `AdminCommunicationNoticesService.createNotice()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminCommunicationNoticeCreateDto` (admin-communication-notices.dto.ts): `superadminNoticeId`, `priority`, `channels`
  - `AdminCommunicationNoticesListQueryDto` (admin-communication-notices.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 2. `DELETE /api/v1/admin/communication/notices/:id`
- **Handler**: `AdminCommunicationNoticesCommandController.deleteNotice` → `AdminCommunicationNoticesService.deleteNotice()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminCommunicationNoticeCreateDto` (admin-communication-notices.dto.ts): `superadminNoticeId`, `priority`, `channels`
  - `AdminCommunicationNoticesListQueryDto` (admin-communication-notices.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

### 3. `GET /api/v1/admin/communication/notices`
- **Handler**: `AdminCommunicationNoticesQueryController.listNotices` → `AdminCommunicationNoticesService.listNotices()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminCommunicationNoticeCreateDto` (admin-communication-notices.dto.ts): `superadminNoticeId`, `priority`, `channels`
  - `AdminCommunicationNoticesListQueryDto` (admin-communication-notices.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

## Emitted Domain Events
### `admin.communication.notice.created`
- Constant: `CREATED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

### `admin.communication.notice.deleted`
- Constant: `DELETED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

## Consumed Events
None declared.

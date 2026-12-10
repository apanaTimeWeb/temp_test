# Admin settings-support Frozen API & Event Contract

Base path: `/api/v1/admin/support` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`

## Public HTTP Endpoints
### 1. `POST /api/v1/admin/support`
- **Handler**: `AdminSettingsSupportCommandController.createTicket` → `AdminSettingsSupportService.createTicket()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminSettingsSupportCreateTicketDto` (admin-settings-support.dto.ts): fields not statically extractable
  - `AdminSettingsSupportListQueryDto` (admin-settings-support.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 2. `GET /api/v1/admin/support`
- **Handler**: `AdminSettingsSupportQueryController.listTickets` → `AdminSettingsSupportService.listTickets()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminSettingsSupportCreateTicketDto` (admin-settings-support.dto.ts): fields not statically extractable
  - `AdminSettingsSupportListQueryDto` (admin-settings-support.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

### 3. `GET /api/v1/admin/support/:id`
- **Handler**: `AdminSettingsSupportQueryController.getTicket` → `AdminSettingsSupportService.getTicket()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminSettingsSupportCreateTicketDto` (admin-settings-support.dto.ts): fields not statically extractable
  - `AdminSettingsSupportListQueryDto` (admin-settings-support.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

## Emitted Domain Events
### `ADMIN.SETTINGS_SUPPORT.TICKET_CREATED`
- Constant: `TICKET_CREATED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

## Consumed Events
None declared.

# Admin communication-whatsapp-logs Frozen API & Event Contract

Base path: `/api/v1/admin/communication/whatsapp/logs` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`

## Public HTTP Endpoints
### 1. `POST /api/v1/admin/communication/whatsapp/logs`
- **Handler**: `AdminCommunicationWhatsappLogsCommandController.createLog` → `AdminCommunicationWhatsappLogsService.createLog()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminCommunicationWhatsappLogCreateDto` (admin-communication-whatsapp-logs.dto.ts): `memberId`, `templateId`, `status`, `messageType`, `dispatchMode`, `messageContent`, `providerMessageId`
  - `AdminCommunicationWhatsappLogStatusDto` (admin-communication-whatsapp-logs.dto.ts): `errorMessage`, `providerMessageId`
  - `AdminCommunicationWhatsappLogsListQueryDto` (admin-communication-whatsapp-logs.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 2. `PATCH /api/v1/admin/communication/whatsapp/logs/:id/status`
- **Handler**: `AdminCommunicationWhatsappLogsCommandController.updateStatus` → `AdminCommunicationWhatsappLogsService.updateStatus()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminCommunicationWhatsappLogCreateDto` (admin-communication-whatsapp-logs.dto.ts): `memberId`, `templateId`, `status`, `messageType`, `dispatchMode`, `messageContent`, `providerMessageId`
  - `AdminCommunicationWhatsappLogStatusDto` (admin-communication-whatsapp-logs.dto.ts): `errorMessage`, `providerMessageId`
  - `AdminCommunicationWhatsappLogsListQueryDto` (admin-communication-whatsapp-logs.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

### 3. `GET /api/v1/admin/communication/whatsapp/logs`
- **Handler**: `AdminCommunicationWhatsappLogsQueryController.listLogs` → `AdminCommunicationWhatsappLogsService.listLogs()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminCommunicationWhatsappLogCreateDto` (admin-communication-whatsapp-logs.dto.ts): `memberId`, `templateId`, `status`, `messageType`, `dispatchMode`, `messageContent`, `providerMessageId`
  - `AdminCommunicationWhatsappLogStatusDto` (admin-communication-whatsapp-logs.dto.ts): `errorMessage`, `providerMessageId`
  - `AdminCommunicationWhatsappLogsListQueryDto` (admin-communication-whatsapp-logs.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

## Emitted Domain Events
### `admin.communication.whatsapp_log.dispatched`
- Constant: `DISPATCHED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

### `admin.communication.whatsapp_log.status_updated`
- Constant: `STATUS_UPDATED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

## Consumed Events
None declared.

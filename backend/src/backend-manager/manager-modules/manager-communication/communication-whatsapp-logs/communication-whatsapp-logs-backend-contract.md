# Manager communication-whatsapp-logs Frozen API & Event Contract

Base path: `/api/v1/manager/communication/whatsapp-logs` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN`

## Public HTTP Endpoints
### 1. `POST /api/v1/manager/communication/whatsapp-logs/:id/resend`
- **Handler**: `ManagerCommunicationWhatsappLogsCommandController.resendMessage` → `ManagerCommunicationWhatsappLogsService.resendMessage()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerWhatsappLogsQueryDto` (manager-communication-whatsapp-logs.dto.ts): `branchId`, `status`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 2. `GET /api/v1/manager/communication/whatsapp-logs`
- **Handler**: `ManagerCommunicationWhatsappLogsQueryController.listLogs` → `ManagerCommunicationWhatsappLogsService.listLogs()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerWhatsappLogsQueryDto` (manager-communication-whatsapp-logs.dto.ts): `branchId`, `status`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 3. `GET /api/v1/manager/communication/whatsapp-logs/export-csv`
- **Handler**: `ManagerCommunicationWhatsappLogsQueryController.exportCsv` → `ManagerCommunicationWhatsappLogsService.exportCsv()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerWhatsappLogsQueryDto` (manager-communication-whatsapp-logs.dto.ts): `branchId`, `status`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

## Emitted Domain Events
None.

## Consumed Events
None declared.

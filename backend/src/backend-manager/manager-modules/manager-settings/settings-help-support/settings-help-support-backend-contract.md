# Manager settings-help-support Frozen API & Event Contract

Base path: `/api/v1/manager/settings/help-support` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN`

## Public HTTP Endpoints
### 1. `POST /api/v1/manager/settings/help-support/tickets`
- **Handler**: `ManagerSettingsHelpSupportCommandController.createTicket` → `ManagerSettingsHelpSupportService.createTicket()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerHelpSupportQueryDto` (manager-settings-help-support.dto.ts): `branchId`, `status`
  - `CreateManagerSupportTicketDto` (manager-settings-help-support.dto.ts): `priority`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 2. `GET /api/v1/manager/settings/help-support/tickets`
- **Handler**: `ManagerSettingsHelpSupportQueryController.listTickets` → `ManagerSettingsHelpSupportService.listTickets()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerHelpSupportQueryDto` (manager-settings-help-support.dto.ts): `branchId`, `status`
  - `CreateManagerSupportTicketDto` (manager-settings-help-support.dto.ts): `priority`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 3. `GET /api/v1/manager/settings/help-support/tickets/:id`
- **Handler**: `ManagerSettingsHelpSupportQueryController.getTicketById` → `ManagerSettingsHelpSupportService.getTicketById()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerHelpSupportQueryDto` (manager-settings-help-support.dto.ts): `branchId`, `status`
  - `CreateManagerSupportTicketDto` (manager-settings-help-support.dto.ts): `priority`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 4. `GET /api/v1/manager/settings/help-support/announcements`
- **Handler**: `ManagerSettingsHelpSupportQueryController.listAnnouncements` → `ManagerSettingsHelpSupportService.listAnnouncements()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerHelpSupportQueryDto` (manager-settings-help-support.dto.ts): `branchId`, `status`
  - `CreateManagerSupportTicketDto` (manager-settings-help-support.dto.ts): `priority`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 5. `GET /api/v1/manager/settings/help-support/system-status`
- **Handler**: `ManagerSettingsHelpSupportQueryController.getSystemStatus` → `ManagerSettingsHelpSupportService.getSystemStatus()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerHelpSupportQueryDto` (manager-settings-help-support.dto.ts): `branchId`, `status`
  - `CreateManagerSupportTicketDto` (manager-settings-help-support.dto.ts): `priority`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

## Emitted Domain Events
None.

## Consumed Events
None declared.

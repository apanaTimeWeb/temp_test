# Manager communication-whatsapp-templates Frozen API & Event Contract

Base path: `/api/v1/manager/communication/whatsapp-templates` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN`

## Public HTTP Endpoints
### 1. `GET /api/v1/manager/communication/whatsapp-templates`
- **Handler**: `ManagerCommunicationWhatsappTemplatesQueryController.listTemplates` → `ManagerCommunicationWhatsappTemplatesService.listTemplates()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerWhatsappTemplatesQueryDto` (manager-communication-whatsapp-templates.dto.ts): `category`
  - `ManagerWhatsappTemplatePreviewQueryDto` (manager-communication-whatsapp-templates.dto.ts): `studentName`, `amount`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 2. `GET /api/v1/manager/communication/whatsapp-templates/:id/preview`
- **Handler**: `ManagerCommunicationWhatsappTemplatesQueryController.previewTemplate` → `ManagerCommunicationWhatsappTemplatesService.previewTemplate()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerWhatsappTemplatesQueryDto` (manager-communication-whatsapp-templates.dto.ts): `category`
  - `ManagerWhatsappTemplatePreviewQueryDto` (manager-communication-whatsapp-templates.dto.ts): `studentName`, `amount`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

## Emitted Domain Events
None.

## Consumed Events
None declared.

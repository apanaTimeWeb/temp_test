# Admin communication-whatsapp-templates Frozen API & Event Contract

Base path: `/api/v1/admin/communication/whatsapp/templates` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`

## Public HTTP Endpoints
### 1. `POST /api/v1/admin/communication/whatsapp/templates`
- **Handler**: `AdminCommunicationWhatsappTemplatesCommandController.createTemplate` → `AdminCommunicationWhatsappTemplatesService.createTemplate()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminCommunicationWhatsappTemplateCreateDto` (admin-communication-whatsapp-templates.dto.ts): `category`, `icon`, `triggerEvent`, `dispatchMode`
  - `AdminCommunicationWhatsappTemplateUpdateDto` (admin-communication-whatsapp-templates.dto.ts): `title`, `category`, `icon`, `body`, `triggerEvent`, `dispatchMode`
  - `AdminCommunicationWhatsappTemplatesListQueryDto` (admin-communication-whatsapp-templates.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 2. `PATCH /api/v1/admin/communication/whatsapp/templates/:id`
- **Handler**: `AdminCommunicationWhatsappTemplatesCommandController.updateTemplate` → `AdminCommunicationWhatsappTemplatesService.updateTemplate()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminCommunicationWhatsappTemplateCreateDto` (admin-communication-whatsapp-templates.dto.ts): `category`, `icon`, `triggerEvent`, `dispatchMode`
  - `AdminCommunicationWhatsappTemplateUpdateDto` (admin-communication-whatsapp-templates.dto.ts): `title`, `category`, `icon`, `body`, `triggerEvent`, `dispatchMode`
  - `AdminCommunicationWhatsappTemplatesListQueryDto` (admin-communication-whatsapp-templates.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

### 3. `DELETE /api/v1/admin/communication/whatsapp/templates/:id`
- **Handler**: `AdminCommunicationWhatsappTemplatesCommandController.deleteTemplate` → `AdminCommunicationWhatsappTemplatesService.deleteTemplate()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminCommunicationWhatsappTemplateCreateDto` (admin-communication-whatsapp-templates.dto.ts): `category`, `icon`, `triggerEvent`, `dispatchMode`
  - `AdminCommunicationWhatsappTemplateUpdateDto` (admin-communication-whatsapp-templates.dto.ts): `title`, `category`, `icon`, `body`, `triggerEvent`, `dispatchMode`
  - `AdminCommunicationWhatsappTemplatesListQueryDto` (admin-communication-whatsapp-templates.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

### 4. `GET /api/v1/admin/communication/whatsapp/templates`
- **Handler**: `AdminCommunicationWhatsappTemplatesQueryController.listTemplates` → `AdminCommunicationWhatsappTemplatesService.listTemplates()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminCommunicationWhatsappTemplateCreateDto` (admin-communication-whatsapp-templates.dto.ts): `category`, `icon`, `triggerEvent`, `dispatchMode`
  - `AdminCommunicationWhatsappTemplateUpdateDto` (admin-communication-whatsapp-templates.dto.ts): `title`, `category`, `icon`, `body`, `triggerEvent`, `dispatchMode`
  - `AdminCommunicationWhatsappTemplatesListQueryDto` (admin-communication-whatsapp-templates.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

## Emitted Domain Events
### `admin.communication.whatsapp_template.created`
- Constant: `CREATED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

### `admin.communication.whatsapp_template.updated`
- Constant: `UPDATED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

### `admin.communication.whatsapp_template.deleted`
- Constant: `DELETED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

## Consumed Events
None declared.

# Manager communication-whatsapp-templates Frozen API & Event Contract

Base path: `/api/v1/manager/communication/whatsapp-templates` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN`

## Public HTTP Endpoints (4 Routes)
### 1. `GET /api/v1/manager/communication/whatsapp-templates`
- **Handler**: `ManagerCommunicationWhatsappTemplatesQueryController.listTemplates` → `service.listTemplates()` → `readRepository.listTemplates()`
- **Query**: `category?` (`<=64`), `search?` (`<=100`), `page?`, `limit?` (`1..100`), `format?` (`json|rag`)
- **Response**: `ApiSuccess<ManagerWhatsappTemplateDomain[]>` with `meta: PaginationMeta` (or envelope-wrapped RAG projection).

### 2. `GET /api/v1/manager/communication/whatsapp-templates/:id/preview`
- **Handler**: `ManagerCommunicationWhatsappTemplatesQueryController.previewTemplate` → `service.previewTemplate()` → `readRepository.previewTemplate()`
- **Query**: `studentName?` (`<=120`), `amount?` (`<=32`), `format?` (`json|rag`)
- **Response**: `ApiSuccess<ManagerWhatsappTemplatePreviewDomain>` (or envelope-wrapped RAG stripping `studentName` & `renderedPreview`).

### 3. `PATCH /api/v1/manager/communication/whatsapp-templates/:id`
- **Handler**: `ManagerCommunicationWhatsappTemplatesCommandController.updateTemplate` → `service.updateTemplate()` → `repository.updateTemplate()`
- **Headers**: `Authorization: Bearer <jwt>`, `Idempotency-Key: <uuid>`
- **Rate Tier**: `MANAGER_COMMUNICATION_WRITE`
- **Body**: `{ body (<=1024), title? (<=120), dispatchMode? ('AUTO_API_SINGLE'|'MANUAL_FREE_WEB') }`
- **Response**: `200 OK` `ApiSuccess<ManagerWhatsappTemplateDomain>` (`FOR UPDATE`, explicit enum cast, `revision = revision + 1`, `audit_logs`, `COMMUNICATION.WHATSAPP_TEMPLATE.UPDATED`).

### 4. `POST /api/v1/manager/communication/whatsapp-templates/:id/test`
- **Handler**: `ManagerCommunicationWhatsappTemplatesCommandController.sendTestMessage` → `service.sendTestMessage()` → `repository.sendTestMessage()`
- **Headers**: `Authorization: Bearer <jwt>`, `Idempotency-Key: <uuid>`
- **Rate Tier**: `MANAGER_COMMUNICATION_WRITE`
- **Body**: `{ phone (/^[6-9]\d{9}$/), renderedMessage? (<=1024), branchId? (UUID) }`
- **Response**: `201 Created` `ApiSuccess<{ logId, templateId, phone, message, status: 'QUEUED' }>` (branch ownership check, explicit `admin_whatsapp_logs_status_enum` cast, masked `audit_logs`, `COMMUNICATION.WHATSAPP_LOG.DISPATCHED`).

## Emitted Domain Events (Registered in `src/core/event-registry.constants.ts`)
- `COMMUNICATION.WHATSAPP_TEMPLATE.UPDATED`
- `COMMUNICATION.WHATSAPP_LOG.DISPATCHED`

## Consumed Events
None declared.

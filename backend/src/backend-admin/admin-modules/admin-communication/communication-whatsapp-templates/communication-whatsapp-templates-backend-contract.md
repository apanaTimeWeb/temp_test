# Admin communication-whatsapp-templates Frozen API & Event Contract

Base path: `/api/v1/admin/communication/whatsapp/templates` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`

## Public HTTP Endpoints

### 1. `GET /api/v1/admin/communication/whatsapp/templates`
- **Handler**: `AdminCommunicationWhatsappTemplatesQueryController.listTemplates` → `AdminCommunicationWhatsappTemplatesService.listTemplates()`
- **Request Headers**: `Authorization: Bearer <jwt>` (Required), `x-library-id` (Optional hint; verified JWT `libraryId` is authoritative)
- **Query DTO (`AdminCommunicationWhatsappTemplatesListQueryDto`)**: `category?` (max 64), `dispatchMode?` (`AUTO_API_SINGLE | MANUAL_FREE_WEB`), `format?` (`json | rag`), `search?` (max 120, `ESCAPE '\\'`), `page?`, `limit?` (1–100)
- **Response**: `200 OK` `ApiSuccess<AdminCommunicationWhatsappTemplateDomain[]>` with `meta` (`PaginationMeta`), ordered `created_at ASC, id ASC`. `?format=rag` returns PII-redacted RAG documents.
- **Errors**: `400`, `401`, `403`, `500`, `503`.

### 2. `POST /api/v1/admin/communication/whatsapp/templates`
- **Handler**: `AdminCommunicationWhatsappTemplatesCommandController.createTemplate` → `AdminCommunicationWhatsappTemplatesService.createTemplate()`
- **Request Headers**: `Authorization: Bearer <jwt>` (Required), `Idempotency-Key` (Required), `x-library-id` (Optional hint)
- **Body DTO (`AdminCommunicationWhatsappTemplateCreateDto`)**: `templateKey` (required, non-blank, max 64), `title` (required, non-blank, max 120), `category?` (max 64), `icon?` (max 16), `body` (required, non-blank, max 4000), `triggerEvent?` (max 120), `dispatchMode?` (`AUTO_API_SINGLE | MANUAL_FREE_WEB`, default `AUTO_API_SINGLE`)
- **Side effects (atomic tx)**: inserts `public.admin_whatsapp_templates` (`::public.admin_whatsapp_templates_dispatch_mode_enum`), `public.audit_logs`, and `public.outbox_events` (`COMMUNICATION.WHATSAPP_TEMPLATE.CREATED` v1).
- **Response**: `201 Created` `ApiSuccess<AdminCommunicationWhatsappTemplateDomain>`
- **Errors**: `400`, `401`, `403`, `409` (duplicate active or soft-deleted reserved `template_key`, PG `23505`), `500`, `503`.

### 3. `PATCH /api/v1/admin/communication/whatsapp/templates/:id`
- **Handler**: `AdminCommunicationWhatsappTemplatesCommandController.updateTemplate` → `AdminCommunicationWhatsappTemplatesService.updateTemplate()`
- **Request Headers**: `Authorization: Bearer <jwt>` (Required), `Idempotency-Key` (Required), `x-library-id` (Optional hint)
- **Param**: `id` (UUID)
- **Body DTO (`AdminCommunicationWhatsappTemplateUpdateDto`)**: optional `title` (non-blank if supplied, max 120), `category` (max 64; blank clears to `null`), `icon` (max 16; blank clears to `null`), `body` (non-blank if supplied, max 4000), `triggerEvent` (max 120; blank clears to `null`), `dispatchMode` (`AUTO_API_SINGLE | MANUAL_FREE_WEB`). Empty `{}` patch returns `400`.
- **Side effects (atomic tx)**: `FOR UPDATE` row lock, increments `revision`, writes `public.audit_logs` (`old_value`/`new_value`) and `public.outbox_events` (`COMMUNICATION.WHATSAPP_TEMPLATE.UPDATED` v1).
- **Response**: `200 OK` `ApiSuccess<AdminCommunicationWhatsappTemplateDomain>`
- **Errors**: `400`, `401`, `403`, `404`, `500`, `503`.

### 4. `DELETE /api/v1/admin/communication/whatsapp/templates/:id`
- **Handler**: `AdminCommunicationWhatsappTemplatesCommandController.deleteTemplate` → `AdminCommunicationWhatsappTemplatesService.deleteTemplate()`
- **Request Headers**: `Authorization: Bearer <jwt>` (Required), `x-library-id` (Optional hint). Naturally idempotent soft-delete (no `IdempotencyInterceptor`).
- **Param**: `id` (UUID)
- **Side effects (atomic tx)**: `FOR UPDATE` row lock, sets `deleted_at = NOW()`, increments `revision`, writes `public.audit_logs` and `public.outbox_events` (`COMMUNICATION.WHATSAPP_TEMPLATE.DELETED` v1).
- **Response**: `200 OK` `ApiSuccess<{ id: string }>`
- **Errors**: `400`, `401`, `403`, `404`, `500`, `503`.

## Emitted Domain Events (Rule 50, schemaVersion=1)
- `COMMUNICATION.WHATSAPP_TEMPLATE.CREATED` (`ADMIN_WA_TEMPLATES_EVENTS.CREATED`)
- `COMMUNICATION.WHATSAPP_TEMPLATE.UPDATED` (`ADMIN_WA_TEMPLATES_EVENTS.UPDATED`)
- `COMMUNICATION.WHATSAPP_TEMPLATE.DELETED` (`ADMIN_WA_TEMPLATES_EVENTS.DELETED`)
- Transport: transactional `public.outbox_events` row written inside the same DB transaction. Host `src/core/event-registry.constants.ts` registration is tracked as a host follow-up (`⚠️`).

## Consumed Events
None declared.

## Known Live Schema & Frontend Parity Notes (⚠️)
- Live PostgreSQL `dispatch_mode` column is enum `public.admin_whatsapp_templates_dispatch_mode_enum` (`AUTO_API_SINGLE | MANUAL_FREE_WEB`), whereas applied migration `1796500000008` declares `varchar(32)` (applied migration preserved per Rule 24).
- Live constraint `UQ_adm_wa_tpl_gym_key` is non-partial `UNIQUE (library_id, template_key)` covering soft-deleted rows; re-creating a soft-deleted key returns `409 CONFLICT` cleanly instead of `500`.
- Frontend `EditModal.tsx` caps `category` at `maxLength=100` while DB column is `varchar(64)` (backend enforces `@MaxLength(64)`). Frontend `body` cap is `1024` vs backend DTO `4000` (DB is `text`).

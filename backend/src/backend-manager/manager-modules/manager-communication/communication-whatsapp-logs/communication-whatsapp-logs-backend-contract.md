# Manager communication-whatsapp-logs Frozen API & Event Contract

Base path: `/api/v1/manager/communication/whatsapp-logs` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN`

## Public HTTP Endpoints (3 Routes)
### 1. `GET /api/v1/manager/communication/whatsapp-logs`
- **Handler**: `ManagerCommunicationWhatsappLogsQueryController.listLogs` → `service.listLogs()` → `readRepository.listLogs()`
- **Query**: `branchId?` (UUID), `status?` (`QUEUED|SENT|DELIVERED|FAILED|PENDING|ERROR`), `search?` (`<=100`), `page?`, `limit?` (`1..100`), `format?` (`json|rag`)
- **Response**: `ApiSuccess<ManagerWhatsappLogDomain[]>` with `meta: PaginationMeta` (or envelope-wrapped RAG projection stripping PII keys when `format=rag`).

### 2. `GET /api/v1/manager/communication/whatsapp-logs/export-csv`
- **Handler**: `ManagerCommunicationWhatsappLogsQueryController.exportCsv` → `service.exportCsv()` → `readRepository.listLogs()` (bounded multi-page up to 1000 rows) + `resolveTenantBusinessDate()`
- **Response**: `ApiSuccess<{ filename: string; csv: string; count: number }>` (RFC 4180 formula-safe CSV).

### 3. `POST /api/v1/manager/communication/whatsapp-logs/:id/resend`
- **Handler**: `ManagerCommunicationWhatsappLogsCommandController.resendMessage` → `service.resendMessage()` → `repository.resendMessage()`
- **Headers**: `Authorization: Bearer <jwt>`, `Idempotency-Key: <uuid>`
- **Response**: `201 Created` `ApiSuccess<ManagerWhatsappLogDomain>` (new row queued with `FOR UPDATE` source lock, cross-branch `403`, explicit `::public.admin_whatsapp_logs_status_enum` cast, masked `audit_logs` + registered `outbox_events`).

## Emitted Domain Events (Registered in `src/core/event-registry.constants.ts`)
- `COMMUNICATION.WHATSAPP_LOG.DISPATCHED`

## Consumed Events
None declared.

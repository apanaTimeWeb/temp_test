# Manager communication-notification-center Frozen API & Event Contract

Base path: `/api/v1/manager/communication/notifications` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN`

## Public HTTP Endpoints (7 Routes)
### 1. `GET /api/v1/manager/communication/notifications`
- **Handler**: `ManagerCommunicationNotificationCenterQueryController.listNotifications` → `service.listNotifications()` → `readRepository.listNotifications()`
- **Query**: `branchId?` (UUID), `page?`, `limit?` (1..100), `format?` (`json | rag`)
- **Response**: `ApiSuccess<ManagerNotificationDomain[]>` with `meta: PaginationMeta` (or envelope-wrapped RAG projection when `format=rag` stripping PII keys).

### 2. `GET /api/v1/manager/communication/notifications/member-options`
- **Handler**: `ManagerCommunicationNotificationCenterQueryController.listMemberOptions` → `service.listMemberOptions()` → `readRepository.listMemberOptions()`
- **Query**: `branchId?` (UUID), `format?` (`json | rag`)
- **Response**: `ApiSuccess<ManagerNotificationMemberOption[]>` (limit 200, ordered by `m.name ASC, m.id ASC`; RAG strips `phone`/`name`/`memberCode`/`libraryId`).

### 3. `GET /api/v1/manager/communication/notifications/quick-templates`
- **Handler**: `ManagerCommunicationNotificationCenterQueryController.listQuickTemplates` → `service.listQuickTemplates()` → `readRepository.listQuickTemplates()`
- **Query**: `format?` (`json | rag`)
- **Response**: `ApiSuccess<ManagerNotificationQuickTemplate[]>` (limit 20, ordered by `t.updated_at DESC, t.id DESC`; authorized same-DB read of `public.admin_whatsapp_templates`).

### 4. `POST /api/v1/manager/communication/notifications`
- **Handler**: `ManagerCommunicationNotificationCenterCommandController.sendNotification` → `service.sendNotification()` → `repository.sendNotification()`
- **Headers**: `Authorization: Bearer <jwt>`, `Idempotency-Key: <uuid>`
- **Body**: `{ branchId?, recipient (<=160), type (<=64), channel ('SMS'|'Email'|'WhatsApp'), message (<=2000), priority? ('LOW'|'MEDIUM'|'HIGH'|'URGENT') }`
- **Response**: `201 Created` `ApiSuccess<ManagerNotificationDomain>`. Emits `COMMUNICATION.NOTIFICATION.CREATED`.

### 5. `PATCH /api/v1/manager/communication/notifications/:id/read`
- **Handler**: `ManagerCommunicationNotificationCenterCommandController.markRead` → `service.markRead()` → `repository.markRead()`
- **Headers**: `Authorization: Bearer <jwt>`, `Idempotency-Key: <uuid>`
- **Response**: `200 OK` `ApiSuccess<ManagerNotificationDomain>` (with `FOR UPDATE`, `revision = revision + 1`, cross-branch `403`). Emits `COMMUNICATION.NOTIFICATION.READ`.

### 6. `POST /api/v1/manager/communication/notifications/clear-all`
- **Handler**: `ManagerCommunicationNotificationCenterCommandController.clearAll` → `service.clearAll()` → `repository.clearAll()`
- **Headers**: `Authorization: Bearer <jwt>`, `Idempotency-Key: <uuid>`
- **Query**: `branchId?` (UUID)
- **Response**: `200 OK` `ApiSuccess<{ cleared: boolean; affectedCount: number }>`. Emits `COMMUNICATION.NOTIFICATION.ALL_READ`.

### 7. `DELETE /api/v1/manager/communication/notifications/:id`
- **Handler**: `ManagerCommunicationNotificationCenterCommandController.dismissNotification` → `service.dismissNotification()` → `repository.dismissNotification()`
- **Headers**: `Authorization: Bearer <jwt>`, `Idempotency-Key: <uuid>`
- **Response**: `200 OK` `ApiSuccess<{ deleted: boolean; id: string }>` (soft-delete with `FOR UPDATE`, `revision = revision + 1`). Emits `COMMUNICATION.NOTIFICATION.DISMISSED`.

## Emitted Domain Events (Registered in `src/core/event-registry.constants.ts`)
- `COMMUNICATION.NOTIFICATION.CREATED`
- `COMMUNICATION.NOTIFICATION.READ`
- `COMMUNICATION.NOTIFICATION.ALL_READ`
- `COMMUNICATION.NOTIFICATION.DISMISSED`

## Consumed Events
None declared.

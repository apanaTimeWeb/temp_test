# Superadmin communication-notices Frozen API & Event Contract

Base path: `/api/v1/superadmin/communication/notices` (also mounted at `/superadmin/communication/notices`) • Guards: `SuperadminJwtAuthGuard, SuperadminRolesGuard` • Interceptors: `SuperadminResponseInterceptor` (+ `SuperadminIdempotencyInterceptor` on commands) • Pipe: `SuperadminValidationPipe` • Roles: `UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN`

## Public HTTP Endpoints (5 Routes)
### 1. `GET /api/v1/superadmin/communication/notices`
- **Handler**: `SuperadminCommunicationNoticesQueryController.list` → `SuperadminCommunicationNoticesService.list()`
- **Permission**: `superadmin.communication.notices.view`
- **Response**: `{ total, items: CommunicationNoticeRecord[] }` wrapped in canonical `ApiResponse<T>` envelope (or `{ format: 'rag', module: 'superadmin-communication-notices', document }` for `?format=rag`).
- **Row Cap**: `ORDER BY updated_at DESC, id DESC LIMIT 200`, `deleted_at IS NULL`.

### 2. `POST /api/v1/superadmin/communication/notices`
- **Handler**: `SuperadminCommunicationNoticesCommandController.publish` → `SuperadminCommunicationNoticesService.publish()`
- **Permission**: `superadmin.communication.notices.create`
- **Headers**: `Authorization`, `Idempotency-Key` (UUIDv4)
- **Validated input**: `SuperadminCommunicationNoticeCreateSchema` (`title`, `message`, `validTill` strict `YYYY-MM-DD`, `targetLibrariesCount`).
- **Outbox event**: `COMMUNICATION.NOTICE.CREATED`

### 3. `PATCH /api/v1/superadmin/communication/notices/:id`
- **Handler**: `SuperadminCommunicationNoticesCommandController.update` → `SuperadminCommunicationNoticesService.update()`
- **Permission**: `superadmin.communication.notices.update`
- **Validated input**: `SuperadminCommunicationNoticeUpdateSchema` (rejects empty `{}` payload; `ON CONFLICT` refuses to resurrect soft-deleted notices).
- **Outbox event**: `COMMUNICATION.NOTICE.UPDATED`

### 4. `DELETE /api/v1/superadmin/communication/notices/:id`
- **Handler**: `SuperadminCommunicationNoticesCommandController.remove` → `SuperadminCommunicationNoticesService.remove()`
- **Permission**: `superadmin.communication.notices.delete`
- **Outbox event**: `COMMUNICATION.NOTICE.DELETED`

### 5. `POST /api/v1/superadmin/communication/notices/:id/broadcast`
- **Handler**: `SuperadminCommunicationNoticesCommandController.broadcast` → `SuperadminCommunicationNoticesService.broadcast()`
- **Permission**: `superadmin.communication.notices.update`
- **Behavior**: Records `lastBroadcastAt` timestamp + transactional audit/outbox row (no external SMS/email provider dispatch inside DB transaction).
- **Outbox event**: `COMMUNICATION.NOTICE.BROADCAST`

## Emitted Domain Events
- `COMMUNICATION.NOTICE.CREATED`
- `COMMUNICATION.NOTICE.UPDATED`
- `COMMUNICATION.NOTICE.BROADCAST`
- `COMMUNICATION.NOTICE.DELETED`

## Consumed Events
None declared.

## Known Contract Notes
- Controllers currently accept `@Body() body: unknown` and delegate strict validation to Zod schemas inside `SuperadminCommunicationNoticesService`.
- Note on `notices-migrations/1796600000012-SuperadminCommunicationSupportFeatures-ConvertToRelational.ts` (513L): pre-existing applied migration (not modified per Rule 39A/Gate 5 #19).

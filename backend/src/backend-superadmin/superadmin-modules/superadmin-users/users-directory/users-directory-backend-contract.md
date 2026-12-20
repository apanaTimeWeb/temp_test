# Superadmin users-directory Frozen API & Event Contract

Base path: `/api/v1/superadmin/users/directory` (also mounted at `/superadmin/users/directory`) • Guards: `SuperadminJwtAuthGuard, SuperadminRolesGuard` • Roles: `UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN` • Envelope: `SuperadminResponseInterceptor` (skipped for `?format=rag`; `GET /libraries` already returns `{ success: true, data, message }`)

## Public HTTP Endpoints (7 Routes)
### 1. `GET /api/v1/superadmin/users/directory`
- **Handler**: `SuperadminUsersDirectoryQueryController.list` → `SuperadminUsersDirectoryUserCreateService.list()`
- **Permission**: `superadmin.users.directory.view`
- **Query params**: `search`, `role`, `status`, `twoFactor` (`all|enabled|disabled`), `branch`, `page` (`1..10000`, default `1`), `limit` (`1..100`, default `20`), `format` (`json|rag`)
- **Status codes**: `200`, `400`, `403`
- **Query formats**: `?format=rag` returns PII-safe markdown projection (`sanitizeRagCell`).

### 2. `GET /api/v1/superadmin/users/directory/libraries`
- **Handler**: `SuperadminUsersDirectoryQueryController.listLibraries` → `SuperadminUsersDirectoryUserCreateService.listLibraries()`
- **Permission**: `superadmin.users.directory.view`
- **Query params**: `search` (LIKE-escaped with `ESCAPE '\\'`, capped at 100 rows, deterministic `ORDER BY name ASC, id ASC`)
- **Status codes**: `200`, `403`

### 3. `POST /api/v1/superadmin/users/directory`
- **Handler**: `SuperadminUsersDirectoryCommandController.create` → `SuperadminUsersDirectoryUserCreateService.create()`
- **Headers**: `Authorization: Bearer <jwt>`, `Idempotency-Key: <uuid>` (via `SuperadminIdempotencyInterceptor`)
- **Permission**: `superadmin.users.directory.create`
- **Validated input**: `SuperadminUsersDirectoryUserCreateSchema` (strict Zod) & `SuperadminUsersDirectoryUserCreateRequestDto` (`class-validator`)
- **Status codes**: `201`, `400`, `403`, `409` (duplicate username/email/deleted-email conflict)

### 4. `POST /api/v1/superadmin/users/directory/whatsapp-dispatch`
- **Handler**: `SuperadminUsersDirectoryCommandController.dispatchWhatsapp` → `SuperadminUsersDirectoryBulkWhatsappDispatchService.execute()`
- **Headers**: `Authorization: Bearer <jwt>`, `Idempotency-Key: <uuid>` (via `SuperadminIdempotencyInterceptor`)
- **Permission**: `superadmin.users.directory.whatsapp_dispatch`
- **Validated input**: `SuperadminUsersDirectoryBulkWhatsappDispatchSchema` (strict Zod) & `SuperadminUsersDirectoryBulkWhatsappDispatchRequestDto` (`class-validator`); `userIds` deduplicated before lookup and `skippedCount` calculation.
- **Status codes**: `201`, `400`, `403`

### 5. `PATCH /api/v1/superadmin/users/directory/:id`
- **Handler**: `SuperadminUsersDirectoryCommandController.update` → `SuperadminUsersDirectoryUserCreateService.update()`
- **Headers**: `Authorization: Bearer <jwt>`, `Idempotency-Key: <uuid>` (via `SuperadminIdempotencyInterceptor`)
- **Permission**: `superadmin.users.directory.create` (legacy behavior preserved; see open note regarding `PERMISSIONS.UPDATE`)
- **Status codes**: `200`, `400`, `403`, `404`

### 6. `PATCH /api/v1/superadmin/users/directory/:id/status`
- **Handler**: `SuperadminUsersDirectoryCommandController.updateStatus` → `SuperadminUsersDirectoryUserCreateService.updateStatus()`
- **Headers**: `Authorization: Bearer <jwt>`, `Idempotency-Key: <uuid>` (via `SuperadminIdempotencyInterceptor`)
- **Permission**: `superadmin.users.directory.create` (legacy behavior preserved; revokes active `public.user_sessions` on suspend)
- **Status codes**: `200`, `400`, `403`, `404`

### 7. `DELETE /api/v1/superadmin/users/directory/:id`
- **Handler**: `SuperadminUsersDirectoryCommandController.remove` → `SuperadminUsersDirectoryUserCreateService.softDelete()`
- **Headers**: `Authorization: Bearer <jwt>`, `Idempotency-Key: <uuid>` (via `SuperadminIdempotencyInterceptor`)
- **Permission**: `superadmin.users.directory.create` (self-delete blocked)
- **Status codes**: `200`, `400`, `403`, `404`

## Emitted Domain Events (Rule 50)
- `USERS.DIRECTORY.USER_CREATED` (`CREATE_DIRECTORY_USER` → `outbox_events` `$3::text` + audit port)
- `USERS.DIRECTORY.USER_UPDATED` (`UPDATE_DIRECTORY_USER` / `UPDATE_DIRECTORY_USER_STATUS` → `outbox_events` `$3::text` + audit port)
- `IDENTITY.USER.DELETED` (`DELETE_DIRECTORY_USER` → `outbox_events` `$3::text` + audit port)
- `USERS.DIRECTORY.WHATSAPP_DISPATCHED` (`BULK_WHATSAPP_DISPATCH` → `outbox_events` `$3::text`)

## Known Ownership Debt (P0-OWN)
- Runtime writes currently touch shared tables `public.users`, `public.roles`, `public.role_user_assignments`, `public.user_sessions`, and `public.admin_staff` inside the same DB transaction to preserve live identity/staff sync. Long-term owner separation via contracts/events is documented as follow-up.

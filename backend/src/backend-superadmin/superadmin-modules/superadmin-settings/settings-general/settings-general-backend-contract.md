# Superadmin settings-general Frozen API & Event Contract

Base path: `/superadmin/settings/general` and `/api/v1/superadmin/settings/general`
Guards: `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`
Roles: `UserRole.SUPERADMIN`, `UserRole.PLATFORM_ADMIN`
Interceptors: `SuperadminResponseInterceptor` (both controllers), `SuperadminIdempotencyInterceptor` (command controller)
Filter: `CoreApiExceptionFilter`

## Public HTTP Endpoints (4/4)

### 1. `GET /api/v1/superadmin/settings/general`
- **Handler**: `SuperadminSettingsGeneralQueryController.getGeneral` -> `SuperadminSettingsGeneralService.getGeneral()`
- **Query**: `?format=json|rag` (strict allowlist; invalid format returns `400 Bad Request`).
- **Behavior**: Strict read-only. Returns `404 Not Found` (`SETTINGS.GENERAL.NOT_FOUND`) when no row exists; never auto-writes on GET.
- **RAG output**: Sanitized markdown projection via `mapGeneralSettingsToRagMarkdown` (excludes `emergencyBypassKey` and `supportPhone`).

### 2. `PUT /api/v1/superadmin/settings/general`
- **Handler**: `SuperadminSettingsGeneralCommandController.updateGeneral` -> `SuperadminSettingsGeneralService.updateGeneral()`
- **Headers**: `Authorization: Bearer <jwt>`, optional `Idempotency-Key`
- **Status**: `200 OK`

### 3. `PATCH /api/v1/superadmin/settings/general`
- **Handler**: `SuperadminSettingsGeneralCommandController.patchGeneral` -> `SuperadminSettingsGeneralService.updateGeneral()`
- **Headers**: `Authorization: Bearer <jwt>`, optional `Idempotency-Key`
- **Status**: `200 OK`

### 4. `POST /api/v1/superadmin/settings/general/reset`
- **Handler**: `SuperadminSettingsGeneralCommandController.resetGeneral` -> `SuperadminSettingsGeneralService.resetGeneral()`
- **Headers**: `Authorization: Bearer <jwt>`, optional `Idempotency-Key`
- **Status**: `201 Created`

## Emitted Domain Events (Rule 50)
- `SETTINGS.GENERAL.UPDATED`
- `SETTINGS.GENERAL.RESET`

## Consumed Events
None declared.

## Active PostgreSQL Table
- `public.superadmin_settings_general_records` (active runtime table; currently `1` row).
- `public.superadmin_settings_general` (conditional write-blocked entity table from `1796477900001`, not yet created in live DB).

## Security Note (P1 Follow-Up)
- `maintenance.emergencyBypassKey` is currently stored inside `maintenance` JSONB and returned on `GET` to preserve frontend contract; excluded from `audit_logs`, `outbox_events`, and RAG output. Recommend encrypting/masking at rest in a coordinated FE/BE update.

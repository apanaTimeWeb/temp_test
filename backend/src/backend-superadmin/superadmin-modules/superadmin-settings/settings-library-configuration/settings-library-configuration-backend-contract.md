# Superadmin settings-library-configuration Frozen API & Event Contract

Base path: `/superadmin/settings/library-configuration` and `/api/v1/superadmin/settings/library-configuration`
Guards: `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`
Roles: `UserRole.SUPERADMIN`, `UserRole.PLATFORM_ADMIN`
Interceptors: `SuperadminResponseInterceptor` (both controllers), `SuperadminIdempotencyInterceptor` (command controller)
Filter: `CoreApiExceptionFilter`

## Public HTTP Endpoints (3/3 1:1 with Frontend API)

### 1. `GET /api/v1/superadmin/settings/library-configuration`
- **Handler**: `SuperadminSettingsLibraryConfigurationQueryController.getDefaults` -> `SuperadminSettingsLibraryConfigurationService.getDefaults()`
- **Query**: `?format=json|rag` (strict allowlist; invalid format returns `400 Bad Request`).
- **Behavior**: Strict read-only. Returns `404 Not Found` (`SETTINGS.LIBRARY_CONFIG.NOT_FOUND`) when unconfigured; never auto-writes on GET.
- **RAG output**: Sanitized markdown projection via `mapLibraryConfigToRagMarkdown` (omits base64 `logoUrl`/`upiQrUrl` blobs and masks `upiId`).

### 2. `PUT /api/v1/superadmin/settings/library-configuration`
- **Handler**: `SuperadminSettingsLibraryConfigurationCommandController.updateDefaults` -> `SuperadminSettingsLibraryConfigurationService.updateDefaults()`
- **Headers**: `Authorization: Bearer <jwt>`, optional `Idempotency-Key`
- **Status**: `200 OK`

### 3. `POST /api/v1/superadmin/settings/library-configuration/test-connection`
- **Handler**: `SuperadminSettingsLibraryConfigurationCommandController.testConnection` -> `SuperadminSettingsLibraryConfigurationService.testNotificationConnection()`
- **Headers**: `Authorization: Bearer <jwt>`, optional `Idempotency-Key`
- **Behavior**: Checks PostgreSQL readiness honestly (`activeProvidersCount: connected && hasSender ? 1 : 0`).
- **Status**: `200 OK`

## Emitted Domain Events (Rule 50)
- `SETTINGS.LIBRARY_CONFIG.UPDATED`

## Consumed Events
None declared.

## Active PostgreSQL Table & Notes
- Active: `public.superadmin_settings_library_config_records` (`1` row; stores `penalty_per_day: numeric`).
- Candidate write-blocked: `public.superadmin_settings_library_configuration_defaults` (`0` rows; uses `penalty_minor_per_day: bigint`).
- **P1 Follow-ups**: SVG data URL XSS/CSP review; `penalty_per_day` numeric vs minor-unit `BIGINT` migration (Rule 25).

# Superadmin settings-branding Frozen API & Event Contract

Base path: `/superadmin/settings/branding` and `/api/v1/superadmin/settings/branding`
Guards: `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`
Roles: `UserRole.SUPERADMIN`, `UserRole.PLATFORM_ADMIN`
Interceptors: `SuperadminResponseInterceptor` (both controllers), `SuperadminIdempotencyInterceptor` (command controller)
Filter: `CoreApiExceptionFilter`

## Public HTTP Endpoints (2/2 1:1 with Frontend API)

### 1. `GET /api/v1/superadmin/settings/branding`
- **Handler**: `SuperadminSettingsBrandingQueryController.getBranding` -> `SuperadminSettingsBrandingService.getBranding()`
- **Query**: `?format=json|rag` (strict allowlist; invalid format returns `400 Bad Request`).
- **Behavior**: Strict read-only. Returns `404 Not Found` (`SETTINGS.BRANDING.NOT_FOUND`) when no row exists; never auto-writes on GET.
- **RAG output**: Sanitized markdown projection via `mapBrandingToRagMarkdown` (omits base64 `logoUrl` blob, emits `hasLogo`).

### 2. `PUT /api/v1/superadmin/settings/branding`
- **Handler**: `SuperadminSettingsBrandingCommandController.updateBranding` -> `SuperadminSettingsBrandingService.updateBranding()`
- **Headers**: `Authorization: Bearer <jwt>`, optional `Idempotency-Key`
- **Validation**: `SuperadminSettingsBrandingSchema` (strict Zod DTO; `libraryName` `2..80`, `tagline` max 120, 6-digit hex colors, safe HTTPS or base64 image data URL up to 400KB).
- **Security Note (P1 Follow-up)**: `data:image/svg+xml;base64,...` is currently allowed to preserve frontend contract; consider SVG sanitization or disallowing inline SVG data URLs in a coordinated FE/BE change.
- **Status**: `200 OK`

## Emitted Domain Events (Rule 50)
- `SETTINGS.BRANDING.UPDATED`

## Consumed Events
None declared.

## Active PostgreSQL Table
- `public.superadmin_settings_branding_records` (active runtime table; currently `1` row).
- `public.superadmin_settings_branding` (conditional write-blocked entity table from `1796477900002`, not yet created in live DB).

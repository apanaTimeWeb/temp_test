# Superadmin security-active-sessions Frozen API & Event Contract

Base path: `/api/v1/superadmin/security/active-sessions` (alias: `/superadmin/security/active-sessions`) • Guards: `SuperadminJwtAuthGuard, SuperadminRolesGuard` • Roles: `UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN`

## Public HTTP Endpoints
### 1. `GET /api/v1/superadmin/security/active-sessions`
- **Handler**: `SuperadminSecurityActiveSessionsQueryController.list` -> `SuperadminSecurityActiveSessionsService.list()`
- **Request Headers**: `Authorization: Bearer <jwt>` (Required)
- **Permission**: `superadmin.security.sessions.view`
- **Validated input**: `page` (`1..10000`), `limit` (`1..100`), `scope` (`all | superadmin | library_admin`), `search` (`<=128`), `format` (`json | rag`).
- **Response Body**:
  - Default / `?format=json`: `SuperadminResponseInterceptor` canonical envelope `{ "success": true, "data": { "total", "items", "meta", "scopeCounts" }, "timestamp" }`.
  - `?format=rag`: PII-masked Markdown string rendered by `mapActiveSessionsToRagMarkdown` (IP octets masked).
- **Query formats**: `json`, `rag`

### 2. `POST /api/v1/superadmin/security/active-sessions/revoke-all`
- **Handler**: `SuperadminSecurityActiveSessionsCommandController.revokeAll` -> `SuperadminSecurityActiveSessionsService.revokeAll()`
- **Request Headers**: `Authorization: Bearer <jwt>` (Required), `Idempotency-Key` (Optional UUID v4 via `SuperadminIdempotencyInterceptor`).
- **Permission**: `superadmin.security.sessions.revoke`
- **Response Body (`200 OK`)**: `SuperadminResponseInterceptor` canonical envelope `{ "success": true, "data": { "revokedCount" }, "timestamp" }`.

### 3. `DELETE /api/v1/superadmin/security/active-sessions/:sessionId`
- **Handler**: `SuperadminSecurityActiveSessionsCommandController.revoke` -> `SuperadminSecurityActiveSessionsService.revoke()`
- **Request Headers**: `Authorization: Bearer <jwt>` (Required), `Idempotency-Key` (Optional UUID v4 via `SuperadminIdempotencyInterceptor`).
- **Permission**: `superadmin.security.sessions.revoke`
- **Response Body (`200 OK`)**: `SuperadminResponseInterceptor` canonical envelope `{ "success": true, "data": ActiveSessionRecord, "timestamp" }`.
- **Errors**: `400` invalid `sessionId`, `401` unauthorized, `403` forbidden, `404` not found, `409` conflict.

## Emitted Domain Events (Pending Host Registration in `src/core/event-registry.constants.ts`)
- `SECURITY.ACTIVE_SESSIONS.REVOKED` (`SUPERADMIN_SECURITY_ACTIVE_SESSIONS_EVENTS.SESSION_REVOKED`) -> `public.outbox_events` + `public.audit_logs`
- `SECURITY.ACTIVE_SESSIONS.REVOKE_ALL` (`SUPERADMIN_SECURITY_ACTIVE_SESSIONS_EVENTS.SESSIONS_REVOKED_ALL`) -> `public.outbox_events` + `public.audit_logs`

## Consumed Events
None declared.

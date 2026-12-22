# Superadmin security-audit-logs Frozen API & Event Contract

Base path: `/api/v1/superadmin/security/audit-logs` (alias: `/superadmin/security/audit-logs`) • Guards: `SuperadminJwtAuthGuard, SuperadminRolesGuard` • Roles: `UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN`

## Public HTTP Endpoints
### 1. `GET /api/v1/superadmin/security/audit-logs`
- **Handler**: `SuperadminSecurityAuditLogsController.list` -> `SuperadminSecurityAuditLogsService.list()`
- **Request Headers**: `Authorization: Bearer <jwt>` (Required)
- **Permission**: `superadmin.security.audit_logs.view`
- **Validated input (`class-validator` + `class-transformer` DTO)**:
  - `SuperadminSecurityAuditLogsQueryDto` (extends `PaginationQueryDto`): `page`, `limit`, `operation` (`<=120`), `actorId` (`<=120`), `format` (`json | rag`).
  - Repository enforces `page <= 10000` DoS bound and deterministic `ORDER BY occurred_at DESC, id DESC`.
- **Response Body (`200 OK`)**:
  - Default / `?format=json`: `SuperadminResponseInterceptor` canonical envelope `{ "success": true, "data": { "total", "items", "meta" }, "timestamp" }`.
  - `?format=rag`: `{ "format": "rag", "module": "superadmin-security-audit-logs", "document": "<sanitized markdown>" }` (newline/markdown control chars escaped).
- **Query formats**: `json`, `rag`

## Data Source Note
- Queries dedicated table `public.superadmin_security_audit_logs_records` (currently `0` rows in `library_os_master`, while core `public.audit_logs` holds `137` rows). Re-pointing or syncing from `public.audit_logs` is an explicit owner/product decision.

## Emitted Domain Events
None (read-only submodule).

## Consumed Events
None declared.

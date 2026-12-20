# Superadmin security-threats Frozen API & Event Contract

Base path: `/superadmin/security/threats` and `/api/v1/superadmin/security/threats`
Guards: `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`
Roles: `UserRole.SUPERADMIN`, `UserRole.PLATFORM_ADMIN`
Interceptors: `SuperadminResponseInterceptor` (both controllers), `SuperadminIdempotencyInterceptor` (command controller)
Filter: `CoreApiExceptionFilter`

## Public HTTP Endpoints (3/3 1:1 with Frontend API)

### 1. `GET /api/v1/superadmin/security/threats`
- **Handler**: `SuperadminSecurityThreatsQueryController.list` -> `SuperadminSecurityThreatsService.list()`
- **Query**: `page` (`1..1000`), `limit` (`1..100`), `severity` (`ALL|LOW|MEDIUM|HIGH|CRITICAL`), `status` (`ALL|OPEN|MITIGATED`), `search` (max 120 chars, LIKE-escaped), `format` (`json|rag` strict allowlist).
- **RAG output**: Sanitized IP-masked markdown projection via `mapSecurityThreatsToRagMarkdown`.
- **Status**: `200 OK`

### 2. `POST /api/v1/superadmin/security/threats`
- **Handler**: `SuperadminSecurityThreatsCommandController.report` -> `SuperadminSecurityThreatsService.report()`
- **Headers**: `Authorization: Bearer <jwt>`, optional `Idempotency-Key`
- **Validation**: `ReportThreatInputSchema` (IPv4/IPv6 check, severity enum, description `3..500`, optional targetEmail/reason).
- **Conflict safety**: `ON CONFLICT (id) DO NOTHING RETURNING id` -> `409 Conflict` (no soft-delete resurrection).
- **Status**: `201 Created`

### 3. `PATCH /api/v1/superadmin/security/threats/:id/mitigate`
- **Handler**: `SuperadminSecurityThreatsCommandController.mitigate` -> `SuperadminSecurityThreatsService.mitigate()`
- **Headers**: `Authorization: Bearer <jwt>`, optional `Idempotency-Key`
- **Param**: `id` (trimmed non-empty string, max 128 chars).
- **Status**: `200 OK` or `404 Not Found` (`SECURITY.THREATS.NOT_FOUND`).

## Emitted Domain Events (Rule 50)
- `SECURITY.THREATS.REPORTED`
- `SECURITY.THREATS.MITIGATED`
- `SECURITY.THREATS.REOPENED`

## Consumed Events
None declared.

## Active PostgreSQL Table
- `public.superadmin_security_threats_records` (active runtime table; currently `0` rows).
- `public.superadmin_security_threat_records` (singular; conditional write-blocked entity table from `1796477400005`, not yet created in live DB).

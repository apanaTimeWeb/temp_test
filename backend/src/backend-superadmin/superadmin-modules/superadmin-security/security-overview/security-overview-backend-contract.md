# Superadmin security-overview Frozen API & Event Contract

Base path: `/superadmin/security/overview` and `/api/v1/superadmin/security/overview`
Guards: `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`
Roles: `UserRole.SUPERADMIN`, `UserRole.PLATFORM_ADMIN`
Interceptors: `SuperadminResponseInterceptor` (class-level), `SuperadminIdempotencyInterceptor` (`POST /isolation-probe`, `POST /impersonation`)
Filter: `CoreApiExceptionFilter`

## Public HTTP Endpoints (5/5 1:1 with Frontend API)

### 1. `GET /api/v1/superadmin/security/overview`
- **Handler**: `SuperadminSecurityOverviewQueryController.getPosture` -> `SuperadminSecurityOverviewService.getPosture()`
- **Query**: `?format=json|rag` (strict allowlist; invalid format returns `400 Bad Request`).
- **RAG output**: Sanitized markdown projection via `SuperadminSecurityOverviewRagMapper.toRagDocument`.

### 2. `GET /api/v1/superadmin/security/overview/libraries`
- **Handler**: `SuperadminSecurityOverviewQueryController.listLibraries` -> `SuperadminSecurityOverviewService.listLibraries()`
- **Status**: `200 OK`

### 3. `POST /api/v1/superadmin/security/overview/isolation-probe`
- **Handler**: `SuperadminSecurityOverviewQueryController.runIsolationProbe` -> `SuperadminSecurityOverviewService.runIsolationProbe()`
- **Headers**: `Authorization: Bearer <jwt>`, optional `Idempotency-Key`
- **Body**: `SuperadminSecurityOverviewIsolationProbeRequestDto` (`class-validator`: UUIDs + endpoint max 200)
- **Status**: `200 OK` (returns `blocked: true` / `HTTP_403_TENANT_BOUNDARY_FORBIDDEN` verdict for cross-tenant probe)

### 4. `GET /api/v1/superadmin/security/overview/admins`
- **Handler**: `SuperadminSecurityOverviewQueryController.listAdminAccounts` -> `SuperadminSecurityOverviewService.listAdminAccounts()`
- **Status**: `200 OK`

### 5. `POST /api/v1/superadmin/security/overview/impersonation`
- **Handler**: `SuperadminSecurityOverviewQueryController.startImpersonationSession` -> `SuperadminSecurityOverviewService.startImpersonationSession()`
- **Headers**: `Authorization: Bearer <jwt>`, optional `Idempotency-Key`
- **Body**: `SuperadminSecurityOverviewImpersonationRequestDto` (`class-validator`: email, duration 5..60, readOnly, reason min 10 max 250)
- **Status**: `201 Created`

## Emitted Domain Events (Rule 50)
- `SECURITY.OVERVIEW.ISOLATION_PROBE_EXECUTED`
- `SECURITY.OVERVIEW.IMPERSONATION_STARTED`

## Consumed Events
None declared.

## Known P0-OWN / Architecture Debt (Preserved for Contract Compatibility)
- `POST /impersonation` writes directly into sibling table `public.superadmin_security_audit_logs_records` (owned by `security-audit-logs`) alongside core `public.audit_logs` + `public.outbox_events`.
- `POST /isolation-probe` and `POST /impersonation` currently live on `SuperadminSecurityOverviewQueryController` (preserving existing module wiring) and check `superadmin.security.overview.view` (no new permission invented).

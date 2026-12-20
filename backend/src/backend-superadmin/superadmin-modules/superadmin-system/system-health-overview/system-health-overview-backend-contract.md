# Superadmin system-health-overview Frozen API & Event Contract

Base path: `/api/v1/superadmin/system/health-overview` (also mounted without `api/v1` prefix) • Guards: `SuperadminJwtAuthGuard, SuperadminRolesGuard` • Roles: `UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN` • Interceptors: `SuperadminResponseInterceptor` (+ `SuperadminIdempotencyInterceptor` on `POST` routes)

## Public HTTP Endpoints (3 Routes)

### 1. `GET /api/v1/superadmin/system/health-overview`
- **Handler**: `SuperadminSystemHealthOverviewController.getHealth` -> `SuperadminSystemHealthOverviewService.getHealth()`
- **Status**: `200 OK` (`HttpStatus.OK`)
- **Permission**: `superadmin.system.health.view`
- **Query**: `format` (`json|rag`)
- **Response**: Wrapped by `SuperadminResponseInterceptor` (direct when `?format=rag`). Returns `HEALTHY` or `DEGRADED` honestly when PostgreSQL probe is down.

### 2. `POST /api/v1/superadmin/system/health-overview/diagnostics`
- **Handler**: `SuperadminSystemHealthOverviewController.runDiagnostics` -> `SuperadminSystemHealthOverviewService.runDiagnostics()`
- **Status**: `201 Created` (`HttpStatus.CREATED`)
- **Headers**: `Authorization: Bearer <jwt>`, optional `Idempotency-Key`
- **Permission**: `superadmin.system.health.view` (baseline contract; dedicated mutate permission decision pending)
- **Persistence**: Atomic TX recording `audit_logs` (`$5::text`) and `outbox_events` (`SYSTEM.HEALTH.DIAGNOSTICS_EXECUTED`, `$3::text`).

### 3. `POST /api/v1/superadmin/system/health-overview/actions`
- **Handler**: `SuperadminSystemHealthOverviewController.executeAction` -> `SuperadminSystemHealthOverviewService.executeAction()`
- **Status**: `201 Created` (`HttpStatus.CREATED`)
- **Headers**: `Authorization: Bearer <jwt>`, optional `Idempotency-Key`
- **Permission**: `superadmin.system.health.view` (baseline contract; dedicated mutate permission decision pending)
- **Validation**: `SuperadminSystemHealthOverviewActionRequestDto`; `toggle_flag` strictly validates `targetId` against `ALLOWED_RUNTIME_CONTROL_KEYS` (`400 Bad Request` on unknown/prototype keys).
- **Persistence**: Atomic TX updating `public.superadmin_system_health_overview_records` (guarded `WHERE deleted_at IS NULL`), `audit_logs`, and `outbox_events` (`SYSTEM.HEALTH.ACTION_EXECUTED`).

## Emitted Domain Events (Rule 50 — Pending Host Registration)
- `SYSTEM.HEALTH.DIAGNOSTICS_EXECUTED` (schema v1)
- `SYSTEM.HEALTH.ACTION_EXECUTED` (schema v1)

## Consumed Events
None declared.

## Ownership Notes
- Owns `public.superadmin_system_health_overview_records` (`0` rows at audit time; defaults used until first toggle/rollback).
- Reads `public.outbox_events` lag counts and PostgreSQL system stats (`pg_stat_activity`, `pg_database_size`) for telemetry probes.

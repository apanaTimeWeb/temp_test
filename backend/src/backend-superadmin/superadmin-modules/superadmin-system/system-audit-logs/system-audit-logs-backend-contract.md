# Superadmin system-audit-logs Frozen API & Event Contract

Base path: `/api/v1/superadmin/system/audit-logs` (also mounted without `api/v1` prefix) • Guards: `SuperadminJwtAuthGuard, SuperadminRolesGuard` • Roles: `UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN` • Interceptor: `SuperadminResponseInterceptor`

## Public HTTP Endpoints (1 Route)

### 1. `GET /api/v1/superadmin/system/audit-logs`
- **Handler**: `SuperadminSystemAuditLogsController.list` -> `SuperadminSystemAuditLogsService.list()`
- **Status**: `200 OK` (`HttpStatus.OK`)
- **Request Headers**: `Authorization: Bearer <jwt>` (Required)
- **Permission**: `superadmin.system.audit_logs.view`
- **Query Params (`SuperadminSystemAuditLogsFilterDto`)**: `action` (`<=120`), `actorId` (`<=64`), `libraryId` (`<=64`), `search` (`<=200`, LIKE-escaped), `page` (`1..10000`, default `1`), `limit` (`1..200`, default `25`), `format` (`json|rag`)
- **Response Body**:
  - JSON: wrapped by `SuperadminResponseInterceptor` (`{ success: true, data: { total, page, limit, summary, items }, timestamp }`).
  - RAG (`?format=rag`): returned directly without double-wrap (`{ format: 'rag', total, page, limit, chunks }`). `ip`, `detail`, and `reason` are omitted from RAG chunks.

## Emitted Domain Events
None (read-only module).

## Consumed Events
None declared.

## Table Ownership Note (`P0-OWN`)
- Reads core host append-only table `public.audit_logs` (`137` rows as of audit; zero writes, zero sibling TS imports).

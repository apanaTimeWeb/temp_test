# Superadmin security-audit-logs Frozen API & Event Contract

Base path: `/api/v1/superadmin/security/audit-logs` • Guards: `SuperadminJwtAuthGuard, SuperadminRolesGuard` • Roles: `UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN`

## Public HTTP Endpoints
### 1. `GET /api/v1/superadmin/security/audit-logs`
- **Handler**: `SuperadminSecurityAuditLogsController.list` → `SuperadminSecurityAuditLogsService.list()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
- **Validated input schemas**:
  - `SuperadminSecurityAuditLogItemDto` (superadmin-security-audit-logs-query.dto.ts): `id`, `actorId`, `operation`, `resourceType`, `resourceId`, `occurredAt`
  - `SuperadminSecurityAuditLogsJsonResponseDto` (superadmin-security-audit-logs-query.dto.ts): `total`, `items`
  - `SuperadminSecurityAuditLogsRagResponseDto` (superadmin-security-audit-logs-query.dto.ts): `format`, `module`, `document`
  - `SuperadminSecurityAuditLogsQueryDto` (superadmin-security-audit-logs-query.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

## Emitted Domain Events
None.

## Consumed Events
None declared.

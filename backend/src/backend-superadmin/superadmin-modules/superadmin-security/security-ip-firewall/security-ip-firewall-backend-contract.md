# Superadmin security-ip-firewall Frozen API & Event Contract

Base path: `/api/v1/superadmin/security/ip-firewall` (alias: `/superadmin/security/ip-firewall`) • Guards: `SuperadminJwtAuthGuard, SuperadminRolesGuard` • Roles: `UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN`

## Public HTTP Endpoints
### 1. `GET /api/v1/superadmin/security/ip-firewall`
- **Handler**: `SuperadminSecurityIpFirewallQueryController.list` -> `SuperadminSecurityIpFirewallService.listRules()`
- **Request Headers**: `Authorization: Bearer <jwt>` (Required)
- **Permission**: `superadmin.security.ip_firewall.view`
- **Validated input**: `page` (`1..10000`), `limit` (`1..100`), `action` (`ALL | ALLOW | BLOCK`), `search` (`<=128`), `format` (`json | rag`).
- **Response Body (`200 OK`)**:
  - Default / `?format=json`: `SuperadminResponseInterceptor` canonical envelope `{ "success": true, "data": { "total", "items", "meta", "counts" }, "timestamp" }`.
  - `?format=rag`: sanitized Markdown string rendered by `mapIpFirewallRulesToRagMarkdown`.
- **Query formats**: `json`, `rag`

### 2. `POST /api/v1/superadmin/security/ip-firewall`
- **Handler**: `SuperadminSecurityIpFirewallCommandController.add` -> `SuperadminSecurityIpFirewallService.addRule()`
- **Request Headers**: `Authorization: Bearer <jwt>` (Required), `Idempotency-Key` (Optional UUID v4 via `SuperadminIdempotencyInterceptor`).
- **Permission**: `superadmin.security.ip_firewall.manage`
- **Validated input**: `SuperadminSecurityIpRuleSchema` (`cidr`, `action: 'ALLOW' | 'BLOCK'`, `reason`).
- **Persistence**: `INSERT ... ON CONFLICT (id) DO NOTHING RETURNING id` (`409 Conflict` on collision; never resurrects soft-deleted rows).
- **Response Body (`201 Created`)**: `SuperadminResponseInterceptor` canonical envelope `{ "success": true, "data": IpFirewallRuleRecord, "timestamp" }`.

### 3. `DELETE /api/v1/superadmin/security/ip-firewall/:id`
- **Handler**: `SuperadminSecurityIpFirewallCommandController.remove` -> `SuperadminSecurityIpFirewallService.removeRule()`
- **Request Headers**: `Authorization: Bearer <jwt>` (Required), `Idempotency-Key` (Optional UUID v4 via `SuperadminIdempotencyInterceptor`).
- **Permission**: `superadmin.security.ip_firewall.manage`
- **Response Body (`200 OK`)**: `SuperadminResponseInterceptor` canonical envelope `{ "success": true, "data": { "deleted": true, "id" }, "timestamp" }`.
- **Errors**: `400` invalid id, `401` unauthorized, `403` forbidden, `404` not found, `409` conflict.

## Emitted Domain Events (Pending Host Registration in `src/core/event-registry.constants.ts`)
- `SECURITY.IP_FIREWALL.CREATED` (`SUPERADMIN_SECURITY_IP_FIREWALL_EVENTS.RULE_CREATED`) -> `public.outbox_events` + `public.audit_logs`
- `SECURITY.IP_FIREWALL.DELETED` (`SUPERADMIN_SECURITY_IP_FIREWALL_EVENTS.RULE_DELETED`) -> `public.outbox_events` + `public.audit_logs`

## Consumed Events
None declared.

# Admin shifts-management Frozen API & Event Contract

Base path: `/api/v1/admin/shifts` • Guards: `JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard` • Feature: `@RequireFeature('admin:shifts-management')` • Roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`

## Public HTTP Endpoints (4 routes)
1. `GET /api/v1/admin/shifts` — `listShifts` (optional `x-library-id`, `branchId`, pagination, `?format=json|rag` envelope-preserving RAG, `m.status = 'ACTIVE'::public.admin_members_status_enum`, ordered `s.start_time ASC, s.name ASC, s.id ASC`).
2. `POST /api/v1/admin/shifts` — `createShift` (`Idempotency-Key` required, verified actor `401`, branch ownership check `404`, `startTime !== endTime`, overnight shifts allowed, `audit_logs` + `outbox_events`).
3. `PATCH /api/v1/admin/shifts/:id` — `updateShift` (`Idempotency-Key` required, verified actor `401`, `FOR UPDATE`, `startTime !== endTime`, `audit_logs` + `outbox_events`).
4. `DELETE /api/v1/admin/shifts/:id` — `deleteShift` (`Idempotency-Key` required, verified actor `401`, `FOR UPDATE`, blocks active members `409`, soft-delete, `audit_logs` + `outbox_events`).

## Emitted Domain Events (`public.outbox_events`)
- `ADMIN.SHIFTS_MANAGEMENT.CREATED`
- `ADMIN.SHIFTS_MANAGEMENT.UPDATED`
- `ADMIN.SHIFTS_MANAGEMENT.DELETED`

# Admin settings-support Frozen API & Event Contract

Base path: `/api/v1/admin/support` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`

## Public HTTP Endpoints (4 routes)
1. `GET /api/v1/admin/support` — `listTickets` (optional `x-library-id`, `branchId`, pagination, `?format=json|rag` envelope-preserving RAG, ordered `created_at DESC, id DESC`).
2. `GET /api/v1/admin/support/announcements` — `listAnnouncements` (SQL-filtered active platform notices from `superadmin_communication_notices_records`, ordered `updated_at DESC, id DESC`).
3. `GET /api/v1/admin/support/:id` — `getTicket` (optional `x-library-id`, `404` when absent, `?format=json|rag` envelope-preserving RAG).
4. `POST /api/v1/admin/support` — `createTicket` (`Idempotency-Key` required, verified actor `401`, branch ownership check `404`, case-insensitive priority mapped to `admin_support_tickets_priority_enum`, `SUP-<6hex>` code, atomic `public.audit_logs` + `public.outbox_events`).

## Emitted Domain Events (`public.outbox_events`)
- `ADMIN.SETTINGS_SUPPORT.TICKET_CREATED`

## Known Follow-Ups
- `src/core/event-registry.constants.ts` registration for `ADMIN.SETTINGS_SUPPORT.TICKET_CREATED` (`⚠️`).
- Host `admin-idempotency.interceptor.ts` upgrade from RAM `Map` to durable PG `idempotency_keys` (`⚠️`).

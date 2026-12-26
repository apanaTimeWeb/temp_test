# Admin settings-support Frozen API & Event Contract

Base path: `/api/v1/admin/support` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`

## Public HTTP Endpoints (8 routes)
1. `GET /api/v1/admin/support` — `listTickets` (optional `x-library-id`, `branchId`, pagination, `?format=json|rag` envelope-preserving RAG, ordered `created_at DESC, id DESC`).
2. `GET /api/v1/admin/support/announcements` — `listAnnouncements` (SQL-filtered active platform notices from `superadmin_communication_notices_records`, ordered `updated_at DESC, id DESC`).
3. `GET /api/v1/admin/support/:id` — `getTicket` (optional `x-library-id`, `404` when absent, `?format=json|rag` envelope-preserving RAG).
4. `POST /api/v1/admin/support` — `createTicket` (`Idempotency-Key` required, verified actor `401`, branch ownership check `404`, case-insensitive priority mapped to `admin_support_tickets_priority_enum`, `SUP-<10hex>` code, atomic `public.audit_logs` + `public.outbox_events`).
5. `POST /api/v1/admin/support/:id/reply` — `replyToTicket` (`Idempotency-Key` required, verified actor `401`, appends message + mirrors Superadmin inbox, `audit_logs` + `outbox_events`).
6. `PATCH /api/v1/admin/support/:id/status` — `updateTicketStatus` (`Idempotency-Key` required, `OPEN`/`CLOSED`, `audit_logs` + `outbox_events`).
7. `POST /api/v1/admin/support/:id/attachment` — `uploadTicketAttachment` (PNG/JPG/WEBP/PDF `<= 5 MB`, private storage key).
8. `GET /api/v1/admin/support/:id/attachment` — `downloadTicketAttachment` (tenant/branch scoped stream).

## Emitted Domain Events (`public.outbox_events`)
- `ADMIN.SETTINGS_SUPPORT.TICKET_CREATED`
- `ADMIN.SETTINGS_SUPPORT.TICKET_REPLIED`
- `ADMIN.SETTINGS_SUPPORT.TICKET_STATUS_UPDATED`

## Known Follow-Ups
- All 3 emitted events verified registered v1 in `src/core/event-registry.constants.ts` (`TICKET_REPLIED` & `TICKET_STATUS_UPDATED` added in Unit 31).
- Host `admin-idempotency.interceptor.ts` upgrade from RAM `Map` to durable PG `idempotency_keys` (`⚠️`).

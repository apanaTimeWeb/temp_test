# Superadmin support-tickets Frozen API & Event Contract

Base path: `/api/v1/superadmin/support/tickets` (also mounted without `api/v1` prefix) • Guards: `SuperadminJwtAuthGuard, SuperadminRolesGuard` • Roles: `UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN` • Interceptors: `SuperadminResponseInterceptor` (plus `SuperadminIdempotencyInterceptor` on command routes)

## Public HTTP Endpoints (3 Routes)

### 1. `POST /api/v1/superadmin/support/tickets`
- **Handler**: `SuperadminSupportTicketsCommandController.create` -> `SuperadminSupportTicketsService.create()`
- **Status**: `201 Created` (`HttpStatus.CREATED`)
- **Headers**: `Authorization: Bearer <jwt>`, optional `Idempotency-Key`
- **Authorization**: `UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN` (no separate granular permission code declared in baseline contract)
- **Validation**: `SuperadminSupportTicketCreateSchema` / `SuperadminSupportTicketCreateDto`
- **Persistence**: Atomic TX inserting `public.superadmin_support_tickets_records` (`ON CONFLICT (id) DO NOTHING RETURNING id` -> `409 Conflict`), `public.audit_logs` (`$5::text`), and `public.outbox_events` (`SUPPORT.TICKET.CREATED`, `$3::text`).

### 2. `PATCH /api/v1/superadmin/support/tickets/:ticketId/transition`
- **Handler**: `SuperadminSupportTicketsCommandController.transition` -> `SuperadminSupportTicketsService.transition()`
- **Status**: `200 OK` (`HttpStatus.OK`)
- **Headers**: `Authorization: Bearer <jwt>`, optional `Idempotency-Key`
- **Authorization**: `UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN`
- **Validation**: `SuperadminSupportTicketTransitionSchema` / `SuperadminSupportTicketTransitionDto`
- **Persistence**: Atomic TX updating `public.superadmin_support_tickets_records` (`WHERE id=$1 AND deleted_at IS NULL RETURNING id` -> `404 NotFound`), `public.audit_logs`, and `public.outbox_events` (`SUPPORT.TICKET.TRANSITIONED`).

### 3. `GET /api/v1/superadmin/support/tickets`
- **Handler**: `SuperadminSupportTicketsQueryController.list` -> `SuperadminSupportTicketsService.list()`
- **Status**: `200 OK` (`HttpStatus.OK`)
- **Query**: `status`, `priority`, `category`, `search` (LIKE-escaped), `page` (`1..10000`), `limit` (`1..100`), `format` (`json|rag`)
- **Response**: Canonical `SuperadminResponseInterceptor` envelope (or direct when `format=rag`). `ragContext` excludes raw `phone`, `email`, and `contact`.

## Emitted Domain Events (Rule 50 — Pending Host Registration)
- `SUPPORT.TICKET.CREATED` (schema v1)
- `SUPPORT.TICKET.TRANSITIONED` (schema v1)

## Consumed Events
None declared.

## Table Notes
- Active runtime table: `public.superadmin_support_tickets_records` (`4` rows as of audit).
- Normalized conditional tables: `superadmin_support_tickets`, `superadmin_support_ticket_messages`, `superadmin_support_ticket_attachments`, `superadmin_support_ticket_escalations`, `support_access_grants` (`0` rows each).
- Admin-scoped table (separate role): `public.admin_support_tickets` (`6` rows).

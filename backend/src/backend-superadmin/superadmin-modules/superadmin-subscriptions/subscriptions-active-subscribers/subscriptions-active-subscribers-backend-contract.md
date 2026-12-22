# Superadmin subscriptions-active-subscribers Frozen API & Event Contract

Base path: `/api/v1/superadmin/subscriptions/active-subscribers` (also mounted without `api/v1` prefix) • Guards: `SuperadminJwtAuthGuard, SuperadminRolesGuard` • Roles: `UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN` • Interceptors: `SuperadminResponseInterceptor` (plus `SuperadminIdempotencyInterceptor` on mutations)

## Public HTTP Endpoints

### 1. `POST /api/v1/superadmin/subscriptions/active-subscribers/whatsapp-dispatch`
- **Handler**: `SuperadminSubscriptionsActiveSubscribersQueryCommandController.dispatchWhatsapp` -> `SuperadminSubscriptionsActiveSubscribersBulkWhatsappDispatchService.execute()`
- **Status**: `201 Created` (`HttpStatus.CREATED`)
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
  - `Idempotency-Key: <key>` (Optional; recommended for retry safety)
- **Permission**: `superadmin.subscriptions.active_subscribers.whatsapp_dispatch`
- **Validated input schemas**:
  - `SuperadminActiveSubscribersBulkWhatsappDispatchSchema`: `subscriberIds` (`1..200`, deduplicated), `templateKey` (`1..80`), `message` (`1..1000`), `includeOverdueOnly` (default `false`), `.strict()`
  - `SuperadminSubscriptionsActiveSubscribersBulkWhatsappDispatchRequestDto` (`class-validator` + OpenAPI metadata)
- **Behavior**: Deduplicates `subscriberIds`, filters to subscribers with a non-empty `phone` (and `status === 'Overdue'` when `includeOverdueOnly=true`), and atomically records dispatch batch metadata in `public.audit_logs` (`resource_id` cast as `$4::text`) and `public.outbox_events` (`SUBSCRIPTIONS.ACTIVE_SUBSCRIBER.WHATSAPP_DISPATCHED`). No external WhatsApp provider delivery is performed in this submodule.
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "data": { "batchId": "<uuid|noop-...>", "dispatchedCount": 0, "skippedCount": 0, "eligibleIds": [] }, "timestamp": "<iso>" }
  ```

### 2. `GET /api/v1/superadmin/subscriptions/active-subscribers`
- **Handler**: `SuperadminSubscriptionsActiveSubscribersQueryQueryController.list` -> `SuperadminSubscriptionsActiveSubscribersActiveSubscribersQueryService.execute()`
- **Status**: `200 OK` (`HttpStatus.OK`)
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: `superadmin.subscriptions.active_subscribers.view`
- **Query Params (`SuperadminActiveSubscribersFilterSchema`)**: `search` (`<=120`), `status` (`Paid|Due Soon|Overdue|ALL`), `plan` (`<=80`), `cycle` (`Monthly|Yearly|ALL`), `page` (`1..10000`, default `1`), `limit` (`1..100`, default `20`), `format` (`json|rag`)
- **Response Body**:
  - JSON (`format` omitted or `json`): canonical `SuperadminResponseInterceptor` envelope wrapping `{ items, total, page, limit, summary, generatedAt }`.
  - RAG (`format=rag`): direct `{ format: "rag", module: "superadmin-subscriptions-active-subscribers", document, metadata }` (no double-wrap; `billingContact` masked, raw `phone`/`email` omitted).

## Emitted Domain Events (Rule 50 — Pending Host Registration)
- `SUBSCRIPTIONS.ACTIVE_SUBSCRIBER.WHATSAPP_DISPATCHED` (schema v1) — pending registration in `src/core/event-registry.constants.ts`.

## Consumed Events
None declared.

## Ownership & Debt Notes (`P0-OWN`)
- Reads sibling table `public.superadmin_subscriptions_overview_records` directly (zero sibling TS imports; preserved for live FE/DB parity pending dedicated read view/owner contract decision).
- `superadmin_saas_subscriptions` exists in PostgreSQL with `0` rows while `superadmin_subscriptions_overview_records` holds active rows (`3` rows as of audit).

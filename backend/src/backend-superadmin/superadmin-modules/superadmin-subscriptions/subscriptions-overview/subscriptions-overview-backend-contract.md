# Superadmin subscriptions-overview Frozen API & Event Contract

Base path: `/api/v1/superadmin/subscriptions/overview` (also mounted without `api/v1` prefix) • Guards: `SuperadminJwtAuthGuard, SuperadminRolesGuard` • Roles: `UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN` • Interceptors: `SuperadminResponseInterceptor` (plus `SuperadminIdempotencyInterceptor` on command routes)

## Public HTTP Endpoints (9 Routes)

### 1. `POST /api/v1/superadmin/subscriptions/overview`
- **Handler**: `SuperadminSubscriptionsOverviewCommandController.create` -> `CreateService.execute()`
- **Status**: `201 Created` (`HttpStatus.CREATED`)
- **Headers**: `Authorization: Bearer <jwt>`, optional `Idempotency-Key` / `X-Idempotency-Key`
- **Permission**: `superadmin.subscriptions.overview.create`
- **Schema**: `SuperadminSubscriptionsOverviewCreateRequestSchema` (`.strict()`) + `class-validator` DTO
- **Behavior**: Fail-closed promotion validation when `couponCode` is supplied (no fake 10% fallback); creates record with `ON CONFLICT (id) DO NOTHING RETURNING id` (`409` on collision), history, `audit_logs` (`$5::text`), and `outbox_events` (`$3::text`) atomically.

### 2. `PATCH /api/v1/superadmin/subscriptions/overview/:subscriptionId`
- **Handler**: `SuperadminSubscriptionsOverviewCommandController.update` -> `UpdateService.execute()`
- **Status**: `200 OK` (`HttpStatus.OK`)
- **Headers**: `Authorization: Bearer <jwt>`, optional `Idempotency-Key` / `X-Idempotency-Key`
- **Permission**: `superadmin.subscriptions.overview.update`
- **Behavior**: CAS optimistic revision guard (`WHERE id=$1 AND deleted_at IS NULL AND revision=$21 RETURNING id`, `409 Conflict` on stale/deleted row).

### 3. `POST /api/v1/superadmin/subscriptions/overview/actions`
- **Handler**: `SuperadminSubscriptionsOverviewCommandController.applyAction` -> `ActionService.execute()`
- **Status**: `201 Created` (`HttpStatus.CREATED`)
- **Headers**: `Authorization: Bearer <jwt>`, optional `Idempotency-Key` / `X-Idempotency-Key`
- **Permission**: `superadmin.subscriptions.overview.action`
- **Schema**: `SuperadminSubscriptionsOverviewActionRequestSchema` (includes optional `expectedRevision`)
- **Behavior**: CAS optimistic revision guard (`409 Conflict` on mismatch/stale/deleted). Emits `SUSPENDED`, `CANCELLED`, or `ACTION_APPLIED`.

### 4. `GET /api/v1/superadmin/subscriptions/overview`
- **Handler**: `SuperadminSubscriptionsOverviewQueryController.list` -> `ListQueryService.execute()`
- **Status**: `200 OK` (`HttpStatus.OK`)
- **Permission**: `superadmin.subscriptions.overview.view`
- **Query**: `search`, `status`, `cycle`, `plan`, `page` (`1..10000`), `limit` (`1..100`), `format` (`json|rag`)
- **Response**: JSON wrapped in `SuperadminResponseInterceptor` envelope; `?format=rag` returned directly without double-wrap.

### 5. `GET /api/v1/superadmin/subscriptions/overview/summary`
- **Handler**: `SuperadminSubscriptionsOverviewQueryController.summary` -> `SummaryQueryService.execute()`
- **Status**: `200 OK` (`HttpStatus.OK`)
- **Permission**: `superadmin.subscriptions.overview.view`

### 6. `GET /api/v1/superadmin/subscriptions/overview/plans`
- **Handler**: `SuperadminSubscriptionsOverviewQueryController.plans` -> `ListQueryService.listPlans()`
- **Status**: `200 OK` (`HttpStatus.OK`)
- **Permission**: `superadmin.subscriptions.overview.view`
- **Response**: `{ success: true, data: [...], message: "Plans retrieved successfully" }` (passed through by `SuperadminResponseInterceptor`).

### 7. `GET /api/v1/superadmin/subscriptions/overview/promotions/validate`
- **Handler**: `SuperadminSubscriptionsOverviewQueryController.validatePromotion` -> `ListQueryService.validatePromotion()`
- **Status**: `200 OK` (`HttpStatus.OK`)
- **Permission**: `superadmin.subscriptions.overview.view`
- **Query**: `code` (required), `amount` (optional finite number >= 0)
- **Response**: `{ success: true, data: { promotionId, code, ... }, message: "Promotion validated successfully" }`.

### 8. `GET /api/v1/superadmin/subscriptions/overview/:subscriptionId`
- **Handler**: `SuperadminSubscriptionsOverviewQueryController.detail` -> `ListQueryService.findDetail()`
- **Status**: `200 OK` (`HttpStatus.OK`)
- **Permission**: `superadmin.subscriptions.overview.detail`

### 9. `GET /api/v1/superadmin/subscriptions/overview/:subscriptionId/history`
- **Handler**: `SuperadminSubscriptionsOverviewQueryController.history` -> `HistoryService.execute()`
- **Status**: `200 OK` (`HttpStatus.OK`)
- **Permission**: `superadmin.subscriptions.overview.history`
- **Query**: `limit` (`1..100`, default `25`)

## Emitted Domain Events (Rule 50)
- Registered in `src/core/event-registry.constants.ts`: `SUBSCRIPTIONS.SUBSCRIPTION.CREATED`, `SUBSCRIPTIONS.SUBSCRIPTION.UPDATED`
- Pending host registration: `SUBSCRIPTIONS.SUBSCRIPTION.ACTION_APPLIED`, `SUBSCRIPTIONS.SUBSCRIPTION.RENEWED`, `SUBSCRIPTIONS.SUBSCRIPTION.SUSPENDED`, `SUBSCRIPTIONS.SUBSCRIPTION.CANCELLED`

## Consumed Events
None declared.

## Ownership & Debt Notes (`P0-OWN`)
- Zero sibling TS imports.
- Authorized same-DB read-only lookups against `public.superadmin_saas_plans`, `public.superadmin_saas_promotions`, and `public.superadmin_plans_promotion_redemptions`.

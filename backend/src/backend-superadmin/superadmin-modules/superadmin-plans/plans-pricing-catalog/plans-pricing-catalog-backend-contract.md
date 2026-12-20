# Superadmin plans-pricing-catalog Frozen API & Event Contract

Base path: `/api/v1/superadmin/plans/catalog` • Guards: `CorePlatformJwtGuard` • Roles: `UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN`

## Public HTTP Endpoints
### 1. `POST /api/v1/superadmin/plans/catalog`
- **Handler**: `SuperadminPlansPricingCatalogCommandController.create` -> `SuperadminPlansPricingCatalogHttpBoundary.create`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
  - `Idempotency-Key: <uuid-v4>` (Required)
- **Permission**: enforced by `CorePlatformJwtGuard`, `@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)`, and DB-backed `CorePlatformCommandPolicyService` inside `SuperadminPlansPricingCatalogActivationService`.
- **Validated input**: strict 22-field wire draft validated by `parsePlanWireDraft(body)`.
- **Response Body (canonical envelope, `201 Created`)**:
  ```json
  { "success": true, "statusCode": 201, "message": "Created", "requestId": "<uuid>", "data": { } }
  ```
- **Response Headers**: `Cache-Control: no-store`, `X-Request-Id`, `ETag: "0"`, optional `X-Cache: IDEMPOTENCY_HIT`.
- **Query formats**: —

### 2. `PUT /api/v1/superadmin/plans/catalog/:id`
- **Handler**: `SuperadminPlansPricingCatalogCommandController.replace` -> `SuperadminPlansPricingCatalogHttpBoundary.replace`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
  - `Idempotency-Key: <uuid-v4>` (Required)
  - `If-Match: "<revision>"` (Required, quoted canonical non-negative integer)
- **Permission**: enforced by `CorePlatformJwtGuard`, `@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)`, and DB-backed `CorePlatformCommandPolicyService` inside `SuperadminPlansPricingCatalogActivationService`.
- **Validated input**: strict 22-field wire draft validated by `parsePlanWireDraft(body)`.
- **Response Body (canonical envelope, `200 OK`)**:
  ```json
  { "success": true, "statusCode": 200, "message": "Updated", "requestId": "<uuid>", "data": { } }
  ```
- **Response Headers**: `Cache-Control: no-store`, `X-Request-Id`, `ETag: "<nextRevision>"`, optional `X-Cache: IDEMPOTENCY_HIT`.
- **Query formats**: —

### 3. `GET /api/v1/superadmin/plans/catalog`
- **Handler**: `SuperadminPlansPricingCatalogQueryController.list` -> `SuperadminPlansPricingCatalogHttpBoundary.list`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by `CorePlatformJwtGuard`, `@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)`, and dual-check `CorePlatformCommandPolicyService` inside `SuperadminPlansPricingCatalogQueryActivationService`.
- **Validated input**: `page`, `limit`, `format` (`json` | `rag`) validated by `parsePlanReadProjection(query, true)` + `parseNumberedPage`.
  - Note (Rule 82A follow-up): `SuperadminPlansPricingCatalogSearchRepository` supports `search`, `tierType`, `isPopular`, `active`, `sortBy`, `sortOrder`, but `SuperadminPlansPricingCatalogHttpBoundary.list` currently allowlists only `page`, `limit`, `format`.
- **Response Body (`200 OK`)**:
  - `?format=json` (default): canonical envelope `{ "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": [ ], "meta": { } }`.
  - `?format=rag`: `Content-Type: text/markdown; charset=utf-8` raw Markdown rendered by `mapPricingPlansToRagMarkdown`.
- **Query formats**: `json`, `rag`

### 4. `GET /api/v1/superadmin/plans/catalog/:id`
- **Handler**: `SuperadminPlansPricingCatalogQueryController.detail` -> `SuperadminPlansPricingCatalogHttpBoundary.detail`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by `CorePlatformJwtGuard`, `@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)`, and dual-check `CorePlatformCommandPolicyService` inside `SuperadminPlansPricingCatalogQueryActivationService`.
- **Validated input**: UUID `:id` + optional `format` (`json` | `rag`).
- **Response Body (`200 OK`)**:
  - `?format=json` (default): canonical envelope `{ "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }` with `ETag: "<revision>"`.
  - `?format=rag`: `Content-Type: text/markdown; charset=utf-8` raw Markdown with `ETag: "<revision>"`.
- **Query formats**: `json`, `rag`

## Emitted Domain Events (Registered in `src/core/event-registry.constants.ts`)
### `PLANS.PRICING_PLAN.CREATED`
- Constant: `SUPERADMIN_PLANS_PRICING_CATALOG_EVENTS.PLAN_CREATED`
- Emitting service(s): `SuperadminPlansPricingCatalogActivationService`
- Transport: transactional outbox via `CoreResourceChangeOutboxRepository` (`public.events_log`).

### `PLANS.PRICING_PLAN.UPDATED`
- Constant: `SUPERADMIN_PLANS_PRICING_CATALOG_EVENTS.PLAN_UPDATED`
- Emitting service(s): `SuperadminPlansPricingCatalogActivationService`
- Transport: transactional outbox via `CoreResourceChangeOutboxRepository` (`public.events_log`).

Reserved constants (not emitted or registered yet): `PLANS.PRICING_PLAN.ARCHIVED`, `PLANS.PRICING_PLAN.ACTIVATED`.

## Consumed Events
None declared.

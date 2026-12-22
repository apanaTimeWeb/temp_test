# Superadmin plans-promotions Frozen API & Event Contract

Base path: `/api/v1/superadmin/plans/promotions` • Guards: `CorePlatformJwtGuard` • Roles: `UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN`

## Public HTTP Endpoints
### 1. `POST /api/v1/superadmin/plans/promotions`
- **Handler**: `SuperadminPlansPromotionsCommandController.create` -> `SuperadminPlansPromotionsHttpBoundary.create`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
  - `Idempotency-Key: <uuid-v4>` (Required)
- **Permission**: enforced by `CorePlatformJwtGuard`, `@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)`, and DB-backed `CorePlatformCommandPolicyService` inside `SuperadminPlansPromotionsActivationService`.
- **Validated input**: strict wire draft validated by `parsePromotionWireDraft(body)`.
- **Response Body (canonical envelope, `201 Created`)**:
  ```json
  { "success": true, "statusCode": 201, "message": "Created", "requestId": "<uuid>", "data": { } }
  ```
- **Response Headers**: `Cache-Control: no-store`, `X-Request-Id`, `ETag: "0"`, optional `X-Cache: IDEMPOTENCY_HIT`.
- **Query formats**: —

### 2. `PUT /api/v1/superadmin/plans/promotions/:id`
- **Handler**: `SuperadminPlansPromotionsCommandController.replace` -> `SuperadminPlansPromotionsHttpBoundary.replace`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
  - `Idempotency-Key: <uuid-v4>` (Required)
  - `If-Match: "<revision>"` (Required, quoted canonical non-negative integer)
- **Permission**: enforced by `CorePlatformJwtGuard`, `@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)`, and DB-backed `CorePlatformCommandPolicyService` inside `SuperadminPlansPromotionsActivationService`.
- **Validated input**: strict wire draft validated by `parsePromotionWireDraft(body)`.
- **Response Body (canonical envelope, `200 OK`)**:
  ```json
  { "success": true, "statusCode": 200, "message": "Updated", "requestId": "<uuid>", "data": { } }
  ```
- **Response Headers**: `Cache-Control: no-store`, `X-Request-Id`, `ETag: "<nextRevision>"`, optional `X-Cache: IDEMPOTENCY_HIT`.
- **Query formats**: —

### 3. `GET /api/v1/superadmin/plans/promotions`
- **Handler**: `SuperadminPlansPromotionsQueryController.list` -> `SuperadminPlansPromotionsHttpBoundary.list`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by `CorePlatformJwtGuard`, `@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)`, and dual-check `CorePlatformCommandPolicyService` inside `SuperadminPlansPromotionsQueryActivationService`.
- **Validated input**: `page`, `limit`, `format` (`json` | `rag`) strictly allowlisted in `SuperadminPlansPromotionsHttpBoundary.list` + `parseNumberedPage`.
  - Note (Rule 82A follow-up): `SuperadminPlansPromotionsSearchRepository` supports `search`, `active`, `discountKind`, `sortBy`, `sortOrder`, but `SuperadminPlansPromotionsHttpBoundary.list` currently allowlists only `page`, `limit`, `format`.
- **Response Body (`200 OK`)**:
  - `?format=json` (default): canonical envelope `{ "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": [ ], "meta": { } }`.
  - `?format=rag`: canonical JSON envelope with `X-Content-Format: rag-markdown` and `data: "<markdown>"` rendered by `mapPromotionsToRagMarkdown`.
- **Query formats**: `json`, `rag`

### 4. `GET /api/v1/superadmin/plans/promotions/:id`
- **Handler**: `SuperadminPlansPromotionsQueryController.detail` -> `SuperadminPlansPromotionsHttpBoundary.detail`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by `CorePlatformJwtGuard`, `@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)`, and dual-check `CorePlatformCommandPolicyService` inside `SuperadminPlansPromotionsQueryActivationService`.
- **Validated input**: UUID `:id`.
- **Response Body (canonical envelope, `200 OK`)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Response Headers**: `Cache-Control: no-store`, `X-Request-Id`, `ETag: "<revision>"`.
- **Query formats**: —

## Emitted Domain Events (Registered in `src/core/event-registry.constants.ts`)
### `PLANS.PROMOTION.CREATED`
- Constant: `SUPERADMIN_PLANS_PROMOTIONS_EVENTS.PROMOTION_CREATED`
- Emitting service(s): `SuperadminPlansPromotionsActivationService`
- Transport: transactional outbox via `CoreResourceChangeOutboxRepository` (`public.events_log`).

### `PLANS.PROMOTION.UPDATED`
- Constant: `SUPERADMIN_PLANS_PROMOTIONS_EVENTS.PROMOTION_UPDATED`
- Emitting service(s): `SuperadminPlansPromotionsActivationService`
- Transport: transactional outbox via `CoreResourceChangeOutboxRepository` (`public.events_log`).

Reserved constants (not emitted or registered yet): `PLANS.PROMOTION.REDEEMED`, `PLANS.PROMOTION.EXPIRED`.

## Consumed Events
None declared.

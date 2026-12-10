# Superadmin plans-promotions Frozen API & Event Contract

Base path: `/api/v1/superadmin/plans/promotions` • Guards: `CorePlatformJwtGuard` • Roles: `UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN`

## Public HTTP Endpoints
### 1. `POST /api/v1/superadmin/plans/promotions`
- **Handler**: `SuperadminPlansPromotionsCommandController.?`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
- **Validated input**: performed inside the service (controller types the body as `unknown`).
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 2. `PUT /api/v1/superadmin/plans/promotions/:id`
- **Handler**: `SuperadminPlansPromotionsCommandController.?`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
- **Validated input**: performed inside the service (controller types the body as `unknown`).
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 3. `GET /api/v1/superadmin/plans/promotions`
- **Handler**: `SuperadminPlansPromotionsQueryController.?`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
- **Validated input**: performed inside the service (controller types the body as `unknown`).
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 4. `GET /api/v1/superadmin/plans/promotions/:id`
- **Handler**: `SuperadminPlansPromotionsQueryController.?`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
- **Validated input**: performed inside the service (controller types the body as `unknown`).
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

## Emitted Domain Events
### `PLANS.PROMOTION.CREATED`
- Constant: `PROMOTION_CREATED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

### `PLANS.PROMOTION.UPDATED`
- Constant: `PROMOTION_UPDATED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

### `PLANS.PROMOTION.REDEEMED`
- Constant: `PROMOTION_REDEEMED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

### `PLANS.PROMOTION.EXPIRED`
- Constant: `PROMOTION_EXPIRED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

## Consumed Events
None declared.

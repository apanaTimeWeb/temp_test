# Superadmin plans-pricing-catalog Frozen API & Event Contract

Base path: `/api/v1/superadmin/plans/catalog` • Guards: `CorePlatformJwtGuard` • Roles: `UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN`

## Public HTTP Endpoints
### 1. `POST /api/v1/superadmin/plans/catalog`
- **Handler**: `SuperadminPlansPricingCatalogCommandController.?`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
- **Validated input**: performed inside the service (controller types the body as `unknown`).
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 2. `PUT /api/v1/superadmin/plans/catalog/:id`
- **Handler**: `SuperadminPlansPricingCatalogCommandController.?`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
- **Validated input**: performed inside the service (controller types the body as `unknown`).
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 3. `GET /api/v1/superadmin/plans/catalog`
- **Handler**: `SuperadminPlansPricingCatalogQueryController.?`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
- **Validated input**: performed inside the service (controller types the body as `unknown`).
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 4. `GET /api/v1/superadmin/plans/catalog/:id`
- **Handler**: `SuperadminPlansPricingCatalogQueryController.?`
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
### `PLANS.PLAN.CREATED`
- Constant: `PLAN_CREATED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

### `PLANS.PLAN.UPDATED`
- Constant: `PLAN_UPDATED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

### `PLANS.PLAN.ARCHIVED`
- Constant: `PLAN_ARCHIVED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

### `PLANS.PLAN.ACTIVATED`
- Constant: `PLAN_ACTIVATED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

## Consumed Events
None declared.

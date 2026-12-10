# Superadmin subscriptions-overview Frozen API & Event Contract

Base path: `/api/v1/superadmin/subscriptions/overview` • Guards: `SuperadminJwtAuthGuard, SuperadminRolesGuard` • Roles: `UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN`

## Public HTTP Endpoints
### 1. `POST /api/v1/superadmin/subscriptions/overview`
- **Handler**: `SuperadminSubscriptionsOverviewCommandController.create` → `SuperadminSubscriptionsOverviewSubscriptionCreateService.execute()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
  - `Idempotency-Key: <uuid>` (also accepted as `X-Idempotency-Key`) — read by this route
- **Permission**: `superadmin.subscriptions.overview.create`
- **Validated input schemas**:
  - `SuperadminSubscriptionsOverviewCreateRequestSchema` (superadmin-subscriptions-overview-subscription-create-request.dto.ts): `tenant`, `email`, `plan`, `cycle`, `customPrice`, `branchesCount`, `isTrial`, `couponCode`, `libraryId`, `planId`, `startsAt`, `expiresAt`
  - `SuperadminSubscriptionsOverviewSubscriptionCreateRequestDto` (superadmin-subscriptions-overview-subscription-create-request.dto.ts): `couponCode`, `libraryId`, `planId`, `startsAt`, `expiresAt`
  - `SuperadminSubscriptionsOverviewCommandResponseDto` (superadmin-subscriptions-overview-command-response.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 2. `PATCH /api/v1/superadmin/subscriptions/overview/:subscriptionId`
- **Handler**: `SuperadminSubscriptionsOverviewCommandController.update` → `SuperadminSubscriptionsOverviewSubscriptionUpdateService.execute()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
  - `Idempotency-Key: <uuid>` (also accepted as `X-Idempotency-Key`) — read by this route
- **Permission**: `superadmin.subscriptions.overview.update`
- **Validated input schemas**:
  - `SuperadminSubscriptionsOverviewUpdateRequestSchema` (superadmin-subscriptions-overview-subscription-update-request.dto.ts): `plan`, `cycle`, `mrr`, `gracePeriodDays`, `autoRenewal`, `discountPercent`, `branchesCount`, `expectedRevision`
  - `SuperadminSubscriptionsOverviewSubscriptionUpdateRequestDto` (superadmin-subscriptions-overview-subscription-update-request.dto.ts): `plan`, `cycle`, `mrr`, `gracePeriodDays`, `autoRenewal`, `discountPercent`, `branchesCount`, `expectedRevision`
  - `SuperadminSubscriptionsOverviewCommandResponseDto` (superadmin-subscriptions-overview-command-response.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 3. `POST /api/v1/superadmin/subscriptions/overview/actions`
- **Handler**: `SuperadminSubscriptionsOverviewCommandController.applyAction` → `SuperadminSubscriptionsOverviewSubscriptionActionService.execute()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
  - `Idempotency-Key: <uuid>` (also accepted as `X-Idempotency-Key`) — read by this route
- **Permission**: `superadmin.subscriptions.overview.action`
- **Validated input schemas**:
  - `SuperadminSubscriptionsOverviewActionRequestSchema` (superadmin-subscriptions-overview-subscription-action-request.dto.ts): `subscriptionId`, `plan`, `cycle`, `mrr`, `status`, `gracePeriodDays`, `autoRenewal`, `discountPercent`, `reason`
  - `SuperadminSubscriptionsOverviewSubscriptionActionRequestDto` (superadmin-subscriptions-overview-subscription-action-request.dto.ts): `discountPercent`, `reason`
  - `SuperadminSubscriptionsOverviewCommandResponseDto` (superadmin-subscriptions-overview-command-response.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 4. `GET /api/v1/superadmin/subscriptions/overview`
- **Handler**: `SuperadminSubscriptionsOverviewQueryController.list` → `SuperadminSubscriptionsOverviewSubscriptionListQueryService.execute()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: `superadmin.subscriptions.overview.view`, `superadmin.subscriptions.overview.detail`
- **Validated input schemas**:
  - `SuperadminSubscriptionsOverviewFilterSchema` (superadmin-subscriptions-overview-filter.dto.ts): `search`, `status`, `cycle`, `plan`, `page`, `limit`, `format`
  - `SuperadminSubscriptionsOverviewFilterDto` (superadmin-subscriptions-overview-filter.dto.ts): `search`, `status`, `cycle`, `plan`, `format`
  - `SuperadminSubscriptionsOverviewSubscriptionListResponseDto` (superadmin-subscriptions-overview-subscription-list-response.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

### 5. `GET /api/v1/superadmin/subscriptions/overview/summary`
- **Handler**: `SuperadminSubscriptionsOverviewQueryController.summary` → `SuperadminSubscriptionsOverviewSubscriptionSummaryQueryService.execute()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: `superadmin.subscriptions.overview.view`
- **Validated input schemas**:
  - `SuperadminSubscriptionsOverviewSubscriptionSummaryResponseDto` (superadmin-subscriptions-overview-subscription-summary-response.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 6. `GET /api/v1/superadmin/subscriptions/overview/:subscriptionId`
- **Handler**: `SuperadminSubscriptionsOverviewQueryController.detail` → `SuperadminSubscriptionsOverviewSubscriptionListQueryService.findDetail()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: `superadmin.subscriptions.overview.view`, `superadmin.subscriptions.overview.detail`
- **Validated input schemas**:
  - `SuperadminSubscriptionsOverviewFilterSchema` (superadmin-subscriptions-overview-filter.dto.ts): `search`, `status`, `cycle`, `plan`, `page`, `limit`, `format`
  - `SuperadminSubscriptionsOverviewFilterDto` (superadmin-subscriptions-overview-filter.dto.ts): `search`, `status`, `cycle`, `plan`, `format`
  - `SuperadminSubscriptionsOverviewSubscriptionListResponseDto` (superadmin-subscriptions-overview-subscription-list-response.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 7. `GET /api/v1/superadmin/subscriptions/overview/:subscriptionId/history`
- **Handler**: `SuperadminSubscriptionsOverviewQueryController.history` → `SuperadminSubscriptionsOverviewSubscriptionHistoryService.execute()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: `superadmin.subscriptions.overview.history`
- **Validated input schemas**:
  - `SuperadminSubscriptionsOverviewHistoryRequestSchema` (superadmin-subscriptions-overview-subscription-history-request.dto.ts): `subscriptionId`, `limit`
  - `SuperadminSubscriptionsOverviewSubscriptionHistoryRequestDto` (superadmin-subscriptions-overview-subscription-history-request.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

## Emitted Domain Events
### `SUBSCRIPTIONS.SUBSCRIPTION.CREATED`
- Constant: `SUBSCRIPTION_CREATED`
- Emitting service(s): `SuperadminSubscriptionsOverviewSubscriptionCreateService`
- Transport: via the outbox port declared in the module contracts.

### `SUBSCRIPTIONS.SUBSCRIPTION.UPDATED`
- Constant: `SUBSCRIPTION_UPDATED`
- Emitting service(s): `SuperadminSubscriptionsOverviewSubscriptionUpdateService`
- Transport: via the outbox port declared in the module contracts.

### `SUBSCRIPTIONS.SUBSCRIPTION.ACTION_APPLIED`
- Constant: `SUBSCRIPTION_ACTION_APPLIED`
- Emitting service(s): `SuperadminSubscriptionsOverviewSubscriptionActionService`
- Transport: via the outbox port declared in the module contracts.

### `SUBSCRIPTIONS.SUBSCRIPTION.RENEWED`
- Constant: `SUBSCRIPTION_RENEWED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

### `SUBSCRIPTIONS.SUBSCRIPTION.SUSPENDED`
- Constant: `SUBSCRIPTION_SUSPENDED`
- Emitting service(s): `SuperadminSubscriptionsOverviewSubscriptionActionService`
- Transport: via the outbox port declared in the module contracts.

### `SUBSCRIPTIONS.SUBSCRIPTION.CANCELLED`
- Constant: `SUBSCRIPTION_CANCELLED`
- Emitting service(s): `SuperadminSubscriptionsOverviewSubscriptionActionService`
- Transport: via the outbox port declared in the module contracts.

## Consumed Events
None declared.

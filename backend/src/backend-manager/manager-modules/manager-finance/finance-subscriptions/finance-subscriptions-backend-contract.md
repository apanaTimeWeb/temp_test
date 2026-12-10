# Manager finance-subscriptions Frozen API & Event Contract

Base path: `/api/v1/manager/finance/subscriptions` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN`

## Public HTTP Endpoints
### 1. `PATCH /api/v1/manager/finance/subscriptions/:id/cancel`
- **Handler**: `ManagerFinanceSubscriptionsCommandController.cancelSubscription` → `ManagerFinanceSubscriptionsService.cancelSubscription()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerFinanceSubscriptionsQueryDto` (manager-finance-subscriptions.dto.ts): `branchId`, `memberId`, `status`
  - `CancelManagerSubscriptionDto` (manager-finance-subscriptions.dto.ts): `reason`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 2. `GET /api/v1/manager/finance/subscriptions`
- **Handler**: `ManagerFinanceSubscriptionsQueryController.listSubscriptions` → `ManagerFinanceSubscriptionsService.listSubscriptions()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerFinanceSubscriptionsQueryDto` (manager-finance-subscriptions.dto.ts): `branchId`, `memberId`, `status`
  - `CancelManagerSubscriptionDto` (manager-finance-subscriptions.dto.ts): `reason`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 3. `GET /api/v1/manager/finance/subscriptions/export-csv`
- **Handler**: `ManagerFinanceSubscriptionsQueryController.exportCsv` → `ManagerFinanceSubscriptionsService.exportCsv()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerFinanceSubscriptionsQueryDto` (manager-finance-subscriptions.dto.ts): `branchId`, `memberId`, `status`
  - `CancelManagerSubscriptionDto` (manager-finance-subscriptions.dto.ts): `reason`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 4. `GET /api/v1/manager/finance/subscriptions/:id`
- **Handler**: `ManagerFinanceSubscriptionsQueryController.getSubscriptionById` → `ManagerFinanceSubscriptionsService.getSubscriptionById()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerFinanceSubscriptionsQueryDto` (manager-finance-subscriptions.dto.ts): `branchId`, `memberId`, `status`
  - `CancelManagerSubscriptionDto` (manager-finance-subscriptions.dto.ts): `reason`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

## Emitted Domain Events
### `manager.finance.subscriptions.cancelled`
- Constant: `CANCELLED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

## Consumed Events
None declared.

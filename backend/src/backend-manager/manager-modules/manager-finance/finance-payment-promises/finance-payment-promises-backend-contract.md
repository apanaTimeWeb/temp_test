# Manager finance-payment-promises Frozen API & Event Contract

Base path: `/api/v1/manager/finance/payment-promises` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN`

## Public HTTP Endpoints
### 1. `POST /api/v1/manager/finance/payment-promises`
- **Handler**: `ManagerFinancePaymentPromisesCommandController.createPromise` → `ManagerFinancePaymentPromisesService.createPromise()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerPaymentPromisesQueryDto` (manager-finance-payment-promises.dto.ts): `branchId`, `status`
  - `CreateManagerPaymentPromiseDto` (manager-finance-payment-promises.dto.ts): `notes`
  - `UpdateManagerPaymentPromiseDto` (manager-finance-payment-promises.dto.ts): `expectedDate`, `promisedAmountMinor`, `notes`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 2. `PATCH /api/v1/manager/finance/payment-promises/:id`
- **Handler**: `ManagerFinancePaymentPromisesCommandController.updatePromise` → `ManagerFinancePaymentPromisesService.updatePromise()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
  - `Idempotency-Key: <uuid>` (also accepted as `X-Idempotency-Key`) — read by this route
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerPaymentPromisesQueryDto` (manager-finance-payment-promises.dto.ts): `branchId`, `status`
  - `CreateManagerPaymentPromiseDto` (manager-finance-payment-promises.dto.ts): `notes`
  - `UpdateManagerPaymentPromiseDto` (manager-finance-payment-promises.dto.ts): `expectedDate`, `promisedAmountMinor`, `notes`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 3. `POST /api/v1/manager/finance/payment-promises/:id/mark-paid`
- **Handler**: `ManagerFinancePaymentPromisesCommandController.markPaid` → `ManagerFinancePaymentPromisesService.markPaid()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerPaymentPromisesQueryDto` (manager-finance-payment-promises.dto.ts): `branchId`, `status`
  - `CreateManagerPaymentPromiseDto` (manager-finance-payment-promises.dto.ts): `notes`
  - `UpdateManagerPaymentPromiseDto` (manager-finance-payment-promises.dto.ts): `expectedDate`, `promisedAmountMinor`, `notes`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 4. `GET /api/v1/manager/finance/payment-promises`
- **Handler**: `ManagerFinancePaymentPromisesQueryController.listPromises` → `ManagerFinancePaymentPromisesService.listPromises()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerPaymentPromisesQueryDto` (manager-finance-payment-promises.dto.ts): `branchId`, `status`
  - `CreateManagerPaymentPromiseDto` (manager-finance-payment-promises.dto.ts): `notes`
  - `UpdateManagerPaymentPromiseDto` (manager-finance-payment-promises.dto.ts): `expectedDate`, `promisedAmountMinor`, `notes`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 5. `GET /api/v1/manager/finance/payment-promises/export-csv`
- **Handler**: `ManagerFinancePaymentPromisesQueryController.exportCsv` → `ManagerFinancePaymentPromisesService.exportCsv()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerPaymentPromisesQueryDto` (manager-finance-payment-promises.dto.ts): `branchId`, `status`
  - `CreateManagerPaymentPromiseDto` (manager-finance-payment-promises.dto.ts): `notes`
  - `UpdateManagerPaymentPromiseDto` (manager-finance-payment-promises.dto.ts): `expectedDate`, `promisedAmountMinor`, `notes`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

## Emitted Domain Events
### `manager.finance.payment_promises.created`
- Constant: `CREATED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

### `manager.finance.payment_promises.updated`
- Constant: `UPDATED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

### `manager.finance.payment_promises.marked_paid`
- Constant: `MARKED_PAID`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

## Consumed Events
None declared.

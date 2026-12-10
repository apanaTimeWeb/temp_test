# Manager finance-fines-payments Frozen API & Event Contract

Base path: `/api/v1/manager/finance/fines-payments` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN`

## Public HTTP Endpoints
### 1. `PATCH /api/v1/manager/finance/fines-payments/:id/waive`
- **Handler**: `ManagerFinanceFinesPaymentsCommandController.waiveFine` → `ManagerFinanceFinesPaymentsService.waiveFine()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
  - `Idempotency-Key: <uuid>` (also accepted as `X-Idempotency-Key`) — read by this route
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerFinesPaymentsQueryDto` (manager-finance-fines-payments.dto.ts): `branchId`, `status`
  - `WaiveManagerFineDto` (manager-finance-fines-payments.dto.ts): `waiveAmountMinor`
  - `CollectManagerFineDto` (manager-finance-fines-payments.dto.ts): `remark`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 2. `POST /api/v1/manager/finance/fines-payments/:id/collect`
- **Handler**: `ManagerFinanceFinesPaymentsCommandController.collectFine` → `ManagerFinanceFinesPaymentsService.collectFine()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerFinesPaymentsQueryDto` (manager-finance-fines-payments.dto.ts): `branchId`, `status`
  - `WaiveManagerFineDto` (manager-finance-fines-payments.dto.ts): `waiveAmountMinor`
  - `CollectManagerFineDto` (manager-finance-fines-payments.dto.ts): `remark`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 3. `GET /api/v1/manager/finance/fines-payments`
- **Handler**: `ManagerFinanceFinesPaymentsQueryController.listFines` → `ManagerFinanceFinesPaymentsService.listFines()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerFinesPaymentsQueryDto` (manager-finance-fines-payments.dto.ts): `branchId`, `status`
  - `WaiveManagerFineDto` (manager-finance-fines-payments.dto.ts): `waiveAmountMinor`
  - `CollectManagerFineDto` (manager-finance-fines-payments.dto.ts): `remark`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 4. `GET /api/v1/manager/finance/fines-payments/export-csv`
- **Handler**: `ManagerFinanceFinesPaymentsQueryController.exportCsv` → `ManagerFinanceFinesPaymentsService.exportCsv()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerFinesPaymentsQueryDto` (manager-finance-fines-payments.dto.ts): `branchId`, `status`
  - `WaiveManagerFineDto` (manager-finance-fines-payments.dto.ts): `waiveAmountMinor`
  - `CollectManagerFineDto` (manager-finance-fines-payments.dto.ts): `remark`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

## Emitted Domain Events
### `manager.finance.fines.waived`
- Constant: `WAIVED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

### `manager.finance.fines.collected`
- Constant: `COLLECTED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

## Consumed Events
None declared.

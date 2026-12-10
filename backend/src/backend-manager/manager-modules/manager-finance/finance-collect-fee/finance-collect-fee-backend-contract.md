# Manager finance-collect-fee Frozen API & Event Contract

Base path: `/api/v1/manager/finance/collect-fee` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN`

## Public HTTP Endpoints
### 1. `POST /api/v1/manager/finance/collect-fee`
- **Handler**: `ManagerFinanceCollectFeeCommandController.collectFee` → `ManagerFinanceCollectFeeService.collectFee()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerCollectFeeLookupQueryDto` (manager-finance-collect-fee.dto.ts): `q`, `branchId`
  - `CreateManagerCollectFeeDto` (manager-finance-collect-fee.dto.ts): `lateFeeMinor`, `couponId`, `txnId`, `receivedBy`, `remark`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 2. `GET /api/v1/manager/finance/collect-fee/lookup`
- **Handler**: `ManagerFinanceCollectFeeQueryController.lookupStudents` → `ManagerFinanceCollectFeeService.lookupStudents()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerCollectFeeLookupQueryDto` (manager-finance-collect-fee.dto.ts): `q`, `branchId`
  - `CreateManagerCollectFeeDto` (manager-finance-collect-fee.dto.ts): `lateFeeMinor`, `couponId`, `txnId`, `receivedBy`, `remark`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 3. `GET /api/v1/manager/finance/collect-fee/student/:studentId/plan`
- **Handler**: `ManagerFinanceCollectFeeQueryController.getStudentPlan` → `ManagerFinanceCollectFeeService.getStudentPlan()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerCollectFeeLookupQueryDto` (manager-finance-collect-fee.dto.ts): `q`, `branchId`
  - `CreateManagerCollectFeeDto` (manager-finance-collect-fee.dto.ts): `lateFeeMinor`, `couponId`, `txnId`, `receivedBy`, `remark`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 4. `GET /api/v1/manager/finance/collect-fee/payment-modes`
- **Handler**: `ManagerFinanceCollectFeeQueryController.getPaymentModes` → `ManagerFinanceCollectFeeService.getPaymentModes()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerCollectFeeLookupQueryDto` (manager-finance-collect-fee.dto.ts): `q`, `branchId`
  - `CreateManagerCollectFeeDto` (manager-finance-collect-fee.dto.ts): `lateFeeMinor`, `couponId`, `txnId`, `receivedBy`, `remark`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

## Emitted Domain Events
None.

## Consumed Events
None declared.

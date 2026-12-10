# Manager finance-security-deposits Frozen API & Event Contract

Base path: `/api/v1/manager/finance/security-deposits` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN`

## Public HTTP Endpoints
### 1. `POST /api/v1/manager/finance/security-deposits/:id/deduct`
- **Handler**: `ManagerFinanceSecurityDepositsCommandController.deductDeposit` → `ManagerFinanceSecurityDepositsService.deductDeposit()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
  - `Idempotency-Key: <uuid>` (also accepted as `X-Idempotency-Key`) — read by this route
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerSecurityDepositsQueryDto` (manager-finance-security-deposits.dto.ts): `branchId`, `status`
  - `RefundManagerSecurityDepositDto` (manager-finance-security-deposits.dto.ts): `mode`, `reason`
  - `DeductManagerSecurityDepositDto` (manager-finance-security-deposits.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 2. `POST /api/v1/manager/finance/security-deposits/:id/refund`
- **Handler**: `ManagerFinanceSecurityDepositsCommandController.refundDeposit` → `ManagerFinanceSecurityDepositsService.refundDeposit()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerSecurityDepositsQueryDto` (manager-finance-security-deposits.dto.ts): `branchId`, `status`
  - `RefundManagerSecurityDepositDto` (manager-finance-security-deposits.dto.ts): `mode`, `reason`
  - `DeductManagerSecurityDepositDto` (manager-finance-security-deposits.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 3. `GET /api/v1/manager/finance/security-deposits`
- **Handler**: `ManagerFinanceSecurityDepositsQueryController.listDeposits` → `ManagerFinanceSecurityDepositsService.listDeposits()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerSecurityDepositsQueryDto` (manager-finance-security-deposits.dto.ts): `branchId`, `status`
  - `RefundManagerSecurityDepositDto` (manager-finance-security-deposits.dto.ts): `mode`, `reason`
  - `DeductManagerSecurityDepositDto` (manager-finance-security-deposits.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 4. `GET /api/v1/manager/finance/security-deposits/export-csv`
- **Handler**: `ManagerFinanceSecurityDepositsQueryController.exportCsv` → `ManagerFinanceSecurityDepositsService.exportCsv()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerSecurityDepositsQueryDto` (manager-finance-security-deposits.dto.ts): `branchId`, `status`
  - `RefundManagerSecurityDepositDto` (manager-finance-security-deposits.dto.ts): `mode`, `reason`
  - `DeductManagerSecurityDepositDto` (manager-finance-security-deposits.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

## Emitted Domain Events
### `manager.finance.security_deposits.refunded`
- Constant: `REFUNDED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

### `manager.finance.security_deposits.deducted`
- Constant: `DEDUCTED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

## Consumed Events
None declared.

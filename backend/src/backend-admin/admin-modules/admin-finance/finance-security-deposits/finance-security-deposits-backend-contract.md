# Admin finance-security-deposits Frozen API & Event Contract

Base path: `/api/v1/admin/finance/security-deposits` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`

## Public HTTP Endpoints
### 1. `POST /api/v1/admin/finance/security-deposits`
- **Handler**: `AdminFinanceSecurityDepositsCommandController.createDeposit` → `AdminFinanceSecurityDepositsService.createDeposit()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminFinanceSecurityDepositCreateDto` (admin-finance-security-deposits.dto.ts): fields not statically extractable
  - `AdminFinanceSecurityDepositSettleDto` (admin-finance-security-deposits.dto.ts): fields not statically extractable
  - `AdminFinanceSecurityDepositsListQueryDto` (admin-finance-security-deposits.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 2. `PATCH /api/v1/admin/finance/security-deposits/:id/settle`
- **Handler**: `AdminFinanceSecurityDepositsCommandController.settleDeposit` → `AdminFinanceSecurityDepositsService.settleDeposit()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminFinanceSecurityDepositCreateDto` (admin-finance-security-deposits.dto.ts): fields not statically extractable
  - `AdminFinanceSecurityDepositSettleDto` (admin-finance-security-deposits.dto.ts): fields not statically extractable
  - `AdminFinanceSecurityDepositsListQueryDto` (admin-finance-security-deposits.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

### 3. `GET /api/v1/admin/finance/security-deposits`
- **Handler**: `AdminFinanceSecurityDepositsQueryController.listDeposits` → `AdminFinanceSecurityDepositsService.listDeposits()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminFinanceSecurityDepositCreateDto` (admin-finance-security-deposits.dto.ts): fields not statically extractable
  - `AdminFinanceSecurityDepositSettleDto` (admin-finance-security-deposits.dto.ts): fields not statically extractable
  - `AdminFinanceSecurityDepositsListQueryDto` (admin-finance-security-deposits.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

## Emitted Domain Events
None.

## Consumed Events
None declared.

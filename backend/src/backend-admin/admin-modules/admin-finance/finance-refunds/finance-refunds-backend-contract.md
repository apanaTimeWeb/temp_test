# Admin finance-refunds Frozen API & Event Contract

Base path: `/api/v1/admin/finance/refunds` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`

## Public HTTP Endpoints
### 1. `POST /api/v1/admin/finance/refunds`
- **Handler**: `AdminFinanceRefundsCommandController.createRefund` → `AdminFinanceRefundsService.createRefund()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminFinanceRefundCreateDto` (admin-finance-refunds.dto.ts): fields not statically extractable
  - `AdminFinanceRefundStatusDto` (admin-finance-refunds.dto.ts): fields not statically extractable
  - `AdminFinanceRefundsListQueryDto` (admin-finance-refunds.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 2. `PATCH /api/v1/admin/finance/refunds/:id/status`
- **Handler**: `AdminFinanceRefundsCommandController.updateStatus` → `AdminFinanceRefundsService.updateStatus()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminFinanceRefundCreateDto` (admin-finance-refunds.dto.ts): fields not statically extractable
  - `AdminFinanceRefundStatusDto` (admin-finance-refunds.dto.ts): fields not statically extractable
  - `AdminFinanceRefundsListQueryDto` (admin-finance-refunds.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

### 3. `GET /api/v1/admin/finance/refunds`
- **Handler**: `AdminFinanceRefundsQueryController.listRefunds` → `AdminFinanceRefundsService.listRefunds()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminFinanceRefundCreateDto` (admin-finance-refunds.dto.ts): fields not statically extractable
  - `AdminFinanceRefundStatusDto` (admin-finance-refunds.dto.ts): fields not statically extractable
  - `AdminFinanceRefundsListQueryDto` (admin-finance-refunds.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

## Emitted Domain Events
None.

## Consumed Events
None declared.

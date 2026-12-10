# Admin finance-payments Frozen API & Event Contract

Base path: `/api/v1/admin/finance/payments` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`

## Public HTTP Endpoints
### 1. `POST /api/v1/admin/finance/payments`
- **Handler**: `AdminFinancePaymentsCommandController.createPayment` → `AdminFinancePaymentsService.createPayment()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminFinancePaymentCreateDto` (admin-finance-payments.dto.ts): fields not statically extractable
  - `AdminFinancePaymentsListQueryDto` (admin-finance-payments.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 2. `PATCH /api/v1/admin/finance/payments/:id/reverse`
- **Handler**: `AdminFinancePaymentsCommandController.reversePayment` → `AdminFinancePaymentsService.reversePayment()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminFinancePaymentCreateDto` (admin-finance-payments.dto.ts): fields not statically extractable
  - `AdminFinancePaymentsListQueryDto` (admin-finance-payments.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

### 3. `GET /api/v1/admin/finance/payments`
- **Handler**: `AdminFinancePaymentsQueryController.listPayments` → `AdminFinancePaymentsService.listPayments()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminFinancePaymentCreateDto` (admin-finance-payments.dto.ts): fields not statically extractable
  - `AdminFinancePaymentsListQueryDto` (admin-finance-payments.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

## Emitted Domain Events
None.

## Consumed Events
None declared.

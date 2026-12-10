# Admin accounting-expenses Frozen API & Event Contract

Base path: `/api/v1/admin/accounting/expenses` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`

## Public HTTP Endpoints
### 1. `POST /api/v1/admin/accounting/expenses`
- **Handler**: `AdminAccountingExpensesCommandController.createExpense` → `AdminAccountingExpensesService.createExpense()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminAccountingExpenseCreateDto` (admin-accounting-expenses.dto.ts): fields not statically extractable
  - `AdminAccountingExpenseApprovalDto` (admin-accounting-expenses.dto.ts): fields not statically extractable
  - `AdminAccountingExpensesListQueryDto` (admin-accounting-expenses.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 2. `PATCH /api/v1/admin/accounting/expenses/:id/approval`
- **Handler**: `AdminAccountingExpensesCommandController.approveOrReject` → `AdminAccountingExpensesService.approveOrReject()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminAccountingExpenseCreateDto` (admin-accounting-expenses.dto.ts): fields not statically extractable
  - `AdminAccountingExpenseApprovalDto` (admin-accounting-expenses.dto.ts): fields not statically extractable
  - `AdminAccountingExpensesListQueryDto` (admin-accounting-expenses.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

### 3. `GET /api/v1/admin/accounting/expenses`
- **Handler**: `AdminAccountingExpensesQueryController.listExpenses` → `AdminAccountingExpensesService.listExpenses()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminAccountingExpenseCreateDto` (admin-accounting-expenses.dto.ts): fields not statically extractable
  - `AdminAccountingExpenseApprovalDto` (admin-accounting-expenses.dto.ts): fields not statically extractable
  - `AdminAccountingExpensesListQueryDto` (admin-accounting-expenses.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

### 4. `GET /api/v1/admin/accounting/expenses/categories`
- **Handler**: `AdminAccountingExpensesQueryController.listCategories` → `AdminAccountingExpensesService.listCategories()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminAccountingExpenseCreateDto` (admin-accounting-expenses.dto.ts): fields not statically extractable
  - `AdminAccountingExpenseApprovalDto` (admin-accounting-expenses.dto.ts): fields not statically extractable
  - `AdminAccountingExpensesListQueryDto` (admin-accounting-expenses.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

## Emitted Domain Events
None.

## Consumed Events
None declared.

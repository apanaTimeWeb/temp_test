# Manager accounting-expenses Frozen API & Event Contract

Base path: `/api/v1/manager/accounts/expenses` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN`

## Public HTTP Endpoints
### 1. `POST /api/v1/manager/accounts/expenses`
- **Handler**: `ManagerAccountingExpensesCommandController.createExpense` → `ManagerAccountingExpensesService.createExpense()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerExpensesQueryDto` (manager-accounting-expenses.dto.ts): `branchId`, `status`
  - `CreateManagerExpenseDto` (manager-accounting-expenses.dto.ts): `expenseDate`, `categoryId`, `paidBy`, `vendorName`, `voucherNo`, `receiptUrl`, `isPettyCashRequest`, `notes`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 2. `DELETE /api/v1/manager/accounts/expenses/:id`
- **Handler**: `ManagerAccountingExpensesCommandController.deleteExpense` → `ManagerAccountingExpensesService.deleteExpense()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerExpensesQueryDto` (manager-accounting-expenses.dto.ts): `branchId`, `status`
  - `CreateManagerExpenseDto` (manager-accounting-expenses.dto.ts): `expenseDate`, `categoryId`, `paidBy`, `vendorName`, `voucherNo`, `receiptUrl`, `isPettyCashRequest`, `notes`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 3. `GET /api/v1/manager/accounts/expenses`
- **Handler**: `ManagerAccountingExpensesQueryController.listExpenses` → `ManagerAccountingExpensesService.listExpenses()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerExpensesQueryDto` (manager-accounting-expenses.dto.ts): `branchId`, `status`
  - `CreateManagerExpenseDto` (manager-accounting-expenses.dto.ts): `expenseDate`, `categoryId`, `paidBy`, `vendorName`, `voucherNo`, `receiptUrl`, `isPettyCashRequest`, `notes`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 4. `GET /api/v1/manager/accounts/expenses/export-csv`
- **Handler**: `ManagerAccountingExpensesQueryController.exportCsv` → `ManagerAccountingExpensesService.exportCsv()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
- **Validated input schemas**:
  - `ManagerExpensesQueryDto` (manager-accounting-expenses.dto.ts): `branchId`, `status`
  - `CreateManagerExpenseDto` (manager-accounting-expenses.dto.ts): `expenseDate`, `categoryId`, `paidBy`, `vendorName`, `voucherNo`, `receiptUrl`, `isPettyCashRequest`, `notes`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

## Emitted Domain Events
### `manager.accounting.expenses.created`
- Constant: `CREATED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

### `manager.accounting.expenses.deleted`
- Constant: `DELETED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

## Consumed Events
None declared.

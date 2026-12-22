# Admin accounting-expenses Frozen API & Event Contract

Base path: `/api/v1/admin/accounting/expenses`  
Guards: `JwtAuthGuard`, `RolesGuard` • Roles: `AdminRole.ADMIN`, `AdminRole.LIBRARY_OWNER`  
Frontend counterpart (read-only): `frontend/src/app/frontend_admin/admin_accounting/accounts_expenses`

## Public HTTP Endpoints

### 1. `POST /api/v1/admin/accounting/expenses`
- **Headers**: `Authorization: Bearer <jwt>` (required), `Idempotency-Key: <uuid-v4>` (required), `x-library-id` (optional cross-check)
- **Body DTO**: `AdminAccountingExpenseCreateDto` (`branchId`, `expenseDate` `YYYY-MM-DD`, `categoryId?`, `categoryName`, `description`, `amountMinor` `1..MAX_SAFE_INTEGER`, `currency?`, `paidBy?`, `mode`, `vendorName?`, `receiptUrl?` http/https, `isPettyCashRequest?`, `requestedBy?`, `notes?`)
- **Governance**: `isPettyCashRequest === true` OR `amountMinor > 200000` forces `PENDING_APPROVAL`; otherwise `APPROVED`. `BANK_TRANSFER` normalizes to `BANK`.
- **Side Effects (single TX)**: `branchBelongsToLibrary`, optional category ownership check, `INSERT admin_expenses`, `INSERT audit_logs`, `INSERT outbox_events` (`ACCOUNTING.EXPENSE.CREATED`)

### 2. `PATCH /api/v1/admin/accounting/expenses/:id/approval`
- **Headers**: `Authorization: Bearer <jwt>` (required), `Idempotency-Key: <uuid-v4>` (required)
- **Body DTO**: `AdminAccountingExpenseApprovalDto` (`status`: `APPROVED | REJECTED`, `rejectionReason?`; `approvedBy` deprecated/ignored in favor of JWT `actorId`)
- **Side Effects (single TX with `FOR UPDATE OF e`)**: rejects non-`PENDING_APPROVAL` with `409`, updates status + `audit_logs` + `outbox_events` (`ACCOUNTING.EXPENSE.APPROVED` / `ACCOUNTING.EXPENSE.REJECTED`)

### 3. `DELETE /api/v1/admin/accounting/expenses/:id`
- Naturally idempotent soft-delete (`deleted_at = CURRENT_TIMESTAMP`); returns `200 { id }` or `404`; writes `audit_logs` + `outbox_events` (`ACCOUNTING.EXPENSE.DELETED`) in single TX.

### 4. `GET /api/v1/admin/accounting/expenses`
- **Query DTO**: `AdminAccountingExpensesListQueryDto` (`branchId?`, `status?`, `categoryId?`, `categoryName?`, `search?`, `startDate?`, `endDate?`, `page?`, `limit?`, `format?: 'json' | 'rag'`)
- **Response**: `ApiSuccess<AdminAccountingExpenseDomain[]>` with canonical `PaginationMeta` (or sanitized RAG array).

### 5. `GET /api/v1/admin/accounting/expenses/categories`
- **Query DTO**: `AdminAccountingExpensesFormatQueryDto` (`format?: 'json' | 'rag'`)
- **Response**: `ApiSuccess<AdminAccountingExpenseCategoryDomain[]>` ordered `name ASC, id ASC`.

### 6. `GET /api/v1/admin/accounting/expenses/:id`
- **Query DTO**: `AdminAccountingExpensesFormatQueryDto` (`format?: 'json' | 'rag'`)
- **Response**: `ApiSuccess<AdminAccountingExpenseDomain>` or `404`.

## Emitted Domain Events (`public.outbox_events`, v1)
- `ACCOUNTING.EXPENSE.CREATED`
- `ACCOUNTING.EXPENSE.APPROVED`
- `ACCOUNTING.EXPENSE.REJECTED`
- `ACCOUNTING.EXPENSE.DELETED`

## Consumed Events
None.

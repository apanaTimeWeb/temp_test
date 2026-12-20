# Manager accounting-expenses Frozen API & Event Contract

Base path: `/api/v1/manager/accounts/expenses` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN`

## Public HTTP Endpoints

### 1. `GET /api/v1/manager/accounts/expenses`
- **Handler**: `ManagerAccountingExpensesQueryController.listExpenses`
- **Query (`ManagerExpensesQueryDto`)**: `page?` (1..100000), `limit?` (1..100), `branchId?` (forbidden if conflicting with JWT `branchId`), `status?` (`PENDING_APPROVAL`, `APPROVED`, `REJECTED`, plus backward-compat aliases `PAID`, `SETTLED`), `format?` (`json` | `rag`)
- **Response**: `ApiSuccess<ManagerAccountingExpenseDomain[]>` with canonical `PaginationMeta` (`totalPages: 0` when `total === 0`). `?format=rag` returns PII-stripped RAG projection.

### 2. `GET /api/v1/manager/accounts/expenses/branch-context`
- **Handler**: `ManagerAccountingExpensesQueryController.getBranchContext`
- **Response**: `ApiSuccess<{ branchId: string | null }>` (JWT `branchId` takes priority; else `admin_branch_settings`; else earliest active `branches` row). Supports `?format=rag`.

### 3. `GET /api/v1/manager/accounts/expenses/export-csv`
- **Handler**: `ManagerAccountingExpensesQueryController.exportCsv`
- **Query (`ManagerExpensesQueryDto`)**: `branchId?`, `status?`, `format?` (`json` | `rag`)
- **Response**: `ApiSuccess<{ filename, csv, count }>` (RFC 4180 formula-safe CSV, bounded up to 1000 rows).

### 4. `POST /api/v1/manager/accounts/expenses`
- **Handler**: `ManagerAccountingExpensesCommandController.createExpense`
- **Headers**: `Authorization: Bearer <jwt>`, `Idempotency-Key: <uuid-v4>` (required)
- **Body (`CreateManagerExpenseDto`)**: `categoryName` (<=80, PG width), `description` (<=255, PG width), `amountMinor` (integer `1..1000000000`), `mode` (`CASH|UPI|CARD|BANK`, case-insensitive normalized), `branchId?`, `expenseDate?`, `categoryId?` (verified against `library_id`), `paidBy?` (<=120), `vendorName?` (<=120), `voucherNo?` (<=64; else collision-resistant `EXP-YYYYMMDD-XXXXXX`), `receiptUrl?` (`http(s)://` or `/...`, <=500), `isPettyCashRequest?`, `notes?` (<=500)
- **Response (`201 Created`)**: `ApiSuccess<ManagerAccountingExpenseDomain>` (status `PENDING_APPROVAL`, `requestedBy` derived from verified JWT `actorId`).

### 5. `DELETE /api/v1/manager/accounts/expenses/:id`
- **Handler**: `ManagerAccountingExpensesCommandController.deleteExpense`
- **Path Param**: `id` (UUID)
- **Response (`200 OK`)**: `ApiSuccess<{ id: string, deleted: true }>` (soft-delete scoped by `library_id` + JWT `branch_id`).

## Emitted Domain Events (Registered in `src/core/event-registry.constants.ts`)
- `ACCOUNTING.EXPENSE.CREATED` (v1) — Transactional `public.outbox_events`
- `ACCOUNTING.EXPENSE.DELETED` (v1) — Transactional `public.outbox_events`

## Consumed Events
None.

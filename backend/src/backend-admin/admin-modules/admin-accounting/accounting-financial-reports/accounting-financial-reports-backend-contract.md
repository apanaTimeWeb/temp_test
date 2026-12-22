# Admin accounting-financial-reports Frozen API & Event Contract

Base path: `/api/v1/admin/accounting/reports/financial`  
Guards: `JwtAuthGuard`, `RolesGuard` • Roles: `AdminRole.ADMIN`, `AdminRole.LIBRARY_OWNER`  
Frontend counterpart (read-only): `frontend/src/app/frontend_admin/admin_accounting/accounts_financial_reports`

## Public HTTP Endpoints
### 1. `GET /api/v1/admin/accounting/reports/financial`
- **Headers**: `Authorization: Bearer <jwt>` (required), `x-library-id` (optional cross-check; must match JWT `libraryId`)
- **Query DTO**: `AdminAccountingFinancialReportQueryDto` (`branchId?` UUID, `startDate?` `YYYY-MM-DD`, `endDate?` `YYYY-MM-DD`, `format?: 'json' | 'rag'`)
- **Status Codes**: `200 OK`, `400 Bad Request` (invalid UUID/calendar date/inverted range), `403 Forbidden`, `503 Service Unavailable`
- **Response (`AdminAccountingFinancialReportDomain`)**:
  - `libraryId`, `branchId`, `startDate`, `endDate`
  - `totalIncomeMinor`, `totalExpenseMinor`, `totalRefundsMinor`, `netProfitMinor` (BigInt integer strings; `netProfit = income - expense - refunds`)
  - `currency` (ISO-4217; resolved from `admin_payments` -> `admin_expenses` -> `'INR'`)
  - `monthly`: `Array<{ month, incomeMinor, expenseMinor, netMinor }>`
  - `expenseByCategory`: `Array<{ category, amountMinor, pct }>` (ordered `amount DESC, category ASC`)

## Emitted Domain Events
None (read-only aggregation sub-module; `ACCOUNTING.FINANCIAL_REPORT.GENERATED` constant retained per Rule 50 without emitting fake events).

## Consumed Events
None.

# Admin Accounts Financial Reports — Features & Contracts

- **Submodule Path:** `frontend/src/app/frontend_admin/admin_accounting/accounts_financial_reports`
- **Canonical Route:** `/admin/admin_accounting/accounts_financial_reports` (`ADMIN_ACCOUNTS_FINANCIAL_REPORTS_ROUTES.ROOT`)
- **Backend Owner (Read-Only):** `backend/src/backend-admin/admin-modules/admin-accounting/accounting-financial-reports/financial-reports-controllers/admin-accounting-financial-reports.controller.ts`
- **API Endpoint:** `GET /api/v1/admin/accounting/reports/financial` (`ADMIN_ACCOUNTS_FINANCIAL_REPORTS_API.FINANCIAL`) — query params: `branchId`, `startDate`, `endDate`, `format`.

## Implemented Features
1. **Executive P&L KPI Summary Cards** (`AdminAccountsFinancialReportsKpiCards.tsx`)
   - Displays Total Income, Total Expenses, and Net Profit (accounting for refunds) with period badge and sparkline decoration.
2. **Period Switching & URL Query Synchronization** (`AdminAccountsFinancialReportsPage.tsx`)
   - Supports `monthly`, `quarterly`, `yearly`, and `custom` date ranges (`?period=`, `?from=`, `?to=`).
   - Validates start ≤ end date before firing query; shows localized error alert + Retry button.
3. **Income vs Expense Bar Chart** (`AdminAccountsFinancialReportsMonthlyChart.tsx`)
   - Client-only dynamic ApexCharts bar chart comparing minor-unit income/expense series formatted in INR according to active locale.
4. **Expense Category Breakdown** (`AdminAccountsFinancialReportsCategoryBreakdown.tsx`)
   - Accessible progress bars (`role="progressbar"`, `aria-valuenow`) using CSP-safe `admin-dynamic-width-*` classes.
5. **Exports & Printable Statement** (`utils/AdminAccountsFinancialReports{Exporter,Spreadsheet,PrintHtml,PdfBuilder}.ts`)
   - CSV download with formula-injection neutralization (preserving finite numbers & plain signed decimals).
   - Formatted Excel (`.xls`) download with 5-entity HTML escaping + formula neutralization on metadata, headers, and cells.
   - Standard `%PDF-1.4` financial statement Blob generator.
   - Printable A4 window (`noopener,noreferrer`, `printWindow.opener = null`) with escaped HTML values.
6. **Resilience & Scope Isolation**
   - `page.tsx` wraps content in `AdminAccountsFinancialReportsMain` (`AdminPrimitiveErrorBoundary`).
   - `loading.tsx` provides structural KPI/row skeleton (`role="status"`, `aria-busy="true"`, `sr-only`).
   - `error.tsx` reports via `reportAdminError` with localized retry CTA.
   - `not-found.tsx` links back to `ADMIN_ACCOUNTS_FINANCIAL_REPORTS_ROUTES.ROOT`.
   - `useAdminAccountsFinancialReportsData` scopes TanStack Query keys by `role | libraryId | branchId | userId` and gates `placeholderData` via `prevScopeRef` to prevent cross-tenant/branch data flash.
   - Raw backend/stack error messages are sanitized via `resolveAdminAccountsFinancialReportsErrorMessage`.

## Unit 3 Audit Fixes (2026-12-26)
- Replaced raw HTTP status numbers in `constants/admin_accounts_financial_reports.constants.ts` with `StatusCodes` (`http-status-codes`, Rule 12).
- Fixed stale `contracts/host-stubs.d.ts` branch provider stub path to `@/app/frontend_admin/lib/adminBranchContext` matching host 1:1.
- Added missing `SERIES_REFUNDS` EN/HI locale key and synced into `frontend/src/lib/locales/admin_merged_{en,hi}.json`.
- Note: Binary PDF stream (`AdminAccountsFinancialReportsPdfStream.ts`) uses Type1 Helvetica (Latin-1 only), so PDF text remains English ASCII.

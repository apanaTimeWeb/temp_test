# Admin Accounts Seat Gap Report — Features & Contracts

- **Submodule Path:** `frontend/src/app/frontend_admin/admin_accounting/accounts_seat_gap_report`
- **Canonical Route:** `/admin/admin_accounting/accounts_seat_gap_report` (`ADMIN_ACCOUNTS_SEAT_GAP_REPORT_ROUTES.ROOT`)
- **Backend Owner (Read-Only):** `backend/src/backend-admin/admin-modules/admin-accounting/accounting-seat-gap-report/seat-gap-report-controllers/admin-accounting-seat-gap-report.controller.ts`
- **API Endpoint:** `GET /api/v1/admin/accounting/reports/seat-gap` (`ADMIN_ACCOUNTS_SEAT_GAP_REPORT_API.SEAT_GAP`) — query params: `branchId`, `shift`, `status`, `search`, `startDate`, `endDate`, `format`.
- **Last Verified:** `2026-12-20` (Unit 4 audit & fixes: `StatusCodes`, `Unassigned` shift preservation, `'Morning Shift'` prefix matching, `branch` search parity, `24-Hour` option, dynamic ISO `currency` propagation, `border-danger` + `aria-invalid` custom date range, `min-w-48`, `seatId` mobile key stability, toast ID cleanup, stale E2E route fix).

## Implemented Features
1. **KPI Summary Cards** (`AdminAccountsSeatGapReportSeatGapSummarySection.tsx`)
   - Total Gap Seats, Estimated Revenue Loss (minor units formatted as INR), Average Gap Days, and Under Maintenance count with period badge.
2. **Time Horizon Bar** (`AdminAccountsSeatGapReportTimeHorizonBar.tsx`)
   - Presets (`all`, `today`, `this_week`, `this_month`, `custom`) with start/end date inputs and live row count badge.
3. **Filters, Debounced Search & URL Sync** (`AdminAccountsSeatGapReportSeatGapFilterSection.tsx`, `AdminAccountsSeatGapReportPage.tsx`)
   - Search (`300ms` debounce, synced to `?q=`), Shift filter (`?shift=`), Status filter (`?status=`), CSV export trigger.
4. **Responsive Data Table & Mobile Card List** (`AdminAccountsSeatGapReportSeatGapTableSection.tsx`)
   - Mobile card stack (`md:hidden`) with branch-qualified stable React keys and desktop `DataGrid` (`hidden md:block`) with URL-backed pagination.
5. **Safe CSV Export** (`utils/AdminAccountsSeatGapReportExportUtils.ts`)
   - Exports visible rows with UTF-8 BOM and `escapeAdminAccountingCsvCell` formula-injection neutralization (preserving finite numbers and plain signed decimals).
6. **Resilience & Scope Isolation**
   - `page.tsx` wraps content in `AdminAccountsSeatGapReportMain` (`AdminPrimitiveErrorBoundary`).
   - `loading.tsx` provides structural KPI/row skeleton (`role="status"`, `aria-busy="true"`, `sr-only`).
   - `error.tsx` reports via `reportAdminError` with localized retry CTA.
   - `not-found.tsx` links back to `ADMIN_ACCOUNTS_SEAT_GAP_REPORT_ROUTES.ROOT`.
   - `useAdminAccountsSeatGapReportData` scopes TanStack Query keys by `role | libraryId | branchId | userId`, gates `placeholderData` via `prevScopeRef`, and sanitizes errors via `resolveAdminAccountsSeatGapReportErrorMessage`.

## Unit 4 Audit Fixes (2026-12-26)
- Localized `SUMMARY_ARIA` and `VACANT_SEATS` fallback in `AdminAccountsSeatGapReportSeatGapSummarySection.tsx` (removed hardcoded English `aria-label="Seat gap summary"`).
- Fixed stale `contracts/host-stubs.d.ts` branch provider stub path to `@/app/frontend_admin/lib/adminBranchContext` and added `locale?: 'en' | 'hi'` to `DataGridProps` stub matching host 1:1.

---
module_id: manager_attendance_monthly_history
role: manager
domain: manager_attendance
submodule: attendance_monthly_history
route: /frontend_manager/manager_attendance/attendance_monthly_history
api_prefix: /api/v1/manager/attendance/monthly-history
backend_controller: ManagerAttendanceMonthlyHistoryQueryController
status: audited_live_runtime_waived
---

# manager_attendance_monthly_history — Features & Architecture Spec

## 1. Identity & Ownership
- Owning Leaf: `src/app/frontend_manager/manager_attendance/attendance_monthly_history/`
- Domain: `manager_attendance`
- Canonical Route: `/frontend_manager/manager_attendance/attendance_monthly_history`

## 2. Purpose & User Flows
Month-wise member attendance register with KPI summaries, dynamic month selector, shift filters, debounced search, client/server CSV export, print view, and accessible individual member calendar/ledger drilldown modal.

## 3. Navigation & Deep Links
- Entry: `/frontend_manager/manager_attendance/attendance_monthly_history`
- Query params: `?view=`, `?id=`, `?smartId=`, `?month=YYYY-MM`
- Back link: `MANAGER_ATTENDANCE_MONTHLY_HISTORY_ROUTES.dailyAttendance`

## 4. Strict API Contract (1:1 Backend Ownership)
- `GET /api/v1/manager/attendance/monthly-history` (`MANAGER_ATTENDANCE_MONTHLY_HISTORY_API.LIST`) — query: `branchId?`, `memberId?`, `smartId?`, `month?`, `page?`, `limit?<=100`.
- `GET /api/v1/manager/attendance/monthly-history/export-csv` (`MANAGER_ATTENDANCE_MONTHLY_HISTORY_API.EXPORT_CSV`) — returns `{ filename, csv, count }`.
- Unbacked `MEMBER_DETAIL` endpoint removed.

## 5. Five Structural Gates
- a. Independent URL: `/frontend_manager/manager_attendance/attendance_monthly_history`
- b. Independent state/lifecycle: TanStack Query v5 (`byMonth` scoped by `tenantId`, `branchId`, `userId`, `month`).
- c. Counted business source files: 25 (`api/` 2, `components/` 12 including `Main.tsx`, `constants/` 1, `hooks/` 4, `schemas/` 1, `types/` 2, `utils/` 3; excluding CSS/docs/config/contracts/locales/mocks/tests/route stubs; cohesive single workflow, no split needed).
- d. Independently testable: Isolated Vitest harness + 7-contract `host-stubs.d.ts` + standalone `tsc`.
- e. 1:1 backend entity lifecycle: Read-only monthly summary & CSV export owned by `ManagerAttendanceMonthlyHistoryQueryController`.

## 6. No Synthetic Data Guarantee
- Removed `pseudoAttendanceHash` and all fabricated daily logs/punches/study hours.
- When `monthlySummary` is missing for the selected month, `getStudentMonthlyAttendance` returns honest zero counters with `dailyLogs: []` and the modal displays an explicit empty state.

## 7. Server Data & Caching
- TanStack Query v5 (`staleTime: 30_000`), zero `keepPreviousData` leakage across tenant/branch/month changes.
- Scope resolved via `getCurrentUser('manager')`.

## 8. Error Handling & Resilience
- `apiFetch` wrapped in `try/catch` normalizing thrown `ApiResponseError`.
- `MonthlyHistoryRequestError` + `resolveMonthlyHistoryErrorKey` map HTTP status codes to localized EN/HI strings (never exposing raw backend text).
- Route `error.tsx` logs via `logger.error` and `reportAdminError`; `SectionErrorBoundary` isolates register failures.

## 9. Exports & Printing
- Server CSV: `exportManagerAttendanceMonthlyHistoryCsv` via TanStack `useMutation` (`isPending` disables button).
- Client CSV: Formula-injection neutralized (`escapeMonthlyCsvCell`) and filename sanitized (`sanitizeCsvFilename`).
- Print register & member attendance slip via `window.print()`.

## 10. Forms, Filters & Debouncing
- Dynamic rolling 3-month selector + preserves deep-linked `?month=YYYY-MM`.
- Shift chips (`All`, `Morning`, `Afternoon`, `Evening`, `Night`, `Full Day`) with `aria-pressed`.
- Search input capped at `SEARCH_MAX = 100` with 300ms debounce.

## 11. Responsive Design (Mobile Parity)
- Register renders `md:hidden` mobile card stack and `hidden md:block` sticky-header desktop table.
- MemberModal punch ledger renders `md:hidden` mobile cards and `hidden md:block` sticky-header table.
- Interactive controls use `min-h-11` touch targets.

## 12. Accessibility (A11y)
- Modal uses `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, `useModalScrollLock`, Escape dismissal, Tab focus trapping, and focus restoration.
- Emoji icons replaced with Lucide icons (`Calendar`, `Table2`).
- Semantic `aria-pressed` on filter/toggle buttons and `role="alert"` on error banners.

## 13. Internationalization (EN/HI)
- Full EN/HI parity in `locales/manager_attendance_monthly_history_domain_{en,hi}.json` synced to `src/lib/locales/manager_merged_{en,hi}.json` under `manager.manager_attendance_monthly_history`.

## 14. Security & Privacy
- CSV formula neutralization & filename sanitization.
- No raw error messages or stack traces shown to users.
- No `dangerouslySetInnerHTML`, `eval`, or hardcoded tokens.

## 15. Line Limits & Naming
- All components <= 300L, hooks <= 150L, utils <= 120L, schemas/API <= 200L.
- Strict `ManagerAttendanceMonthlyHistory*` and `useManagerAttendanceMonthlyHistory*` naming.

## 16. Host Boundary & Infra Contracts
- `contracts/host-stubs.d.ts` declares exactly 7 approved zero-business host modules (`apiSchema`, `api`, `auth`, `logger`, `display_value`, `useModalScrollLock`, `errorMonitoring`).

## 17. Read-Only Host Notes
- `src/lib/api.ts` (read-only) does not set `credentials: 'include'`, `X-CSRF-Token`, or auto `Accept-Language`. Logged as read-only host gap.

## 18. Styling & Theme Tokens
- Standalone CSS removed completely (`components/manager_attendance_monthly_history_styles/` deleted); `layout.tsx`, `Kpis.tsx`, `MemberKpis.tsx`, and `RegisterTable.tsx` migrated to native Tailwind v3 semantic token classes and `role="progressbar"` fractional widths (`w-0`..`w-full`), with zero inline styles and zero hardcoded color literals.

## 19. Verification Status
- **2026-12-21 re-audit:**
  - Deleted standalone `ManagerAttendanceMonthlyHistoryStyles.css` + dir; migrated layout, KPIs, and progress bars to native Tailwind v3 semantic utilities (`role="progressbar"` with fractional widths, zero inline styles).
  - Mapped `ATTENDANCE.MONTHLY_HISTORY.*`, `BAD_REQUEST (400)`, and `INVALID_RESPONSE_SCHEMA` in `ManagerAttendanceMonthlyHistoryErrorHelpers.ts`, wired `errorCode` from `useData` and `useExport`.
  - Relaxed shift filter matching in `ManagerAttendanceMonthlyHistoryRegister.tsx` to case-insensitive `.includes()` for real DB shift names (`Morning Shift`).
  - Expanded `ManagerAttendanceMonthlyHistoryHelpers.test.ts` with leading-space CSV formula and domain `errorCode` assertions.
- Source audit, forbidden-pattern scan, line-limit check, EN/HI parity, Vitest unit/contract/component tests, and standalone `tsc` verified.
- Live backend/browser runtime verification: waived by user (`DEFERRED_TO_HOST_RUNTIME`).

## 20. Test Harness
- `tests/harness/bootstrap.ts` and `tests/harness/ManagerAttendanceMonthlyHistoryHarness.tsx` support `locale="en"|"hi"` with isolated `QueryClient`.

## 21. Portability
- Zero sibling business imports, zero cross-role imports, zero parent shared business buckets. Uses `@/` absolute imports everywhere.

## 22. Deliverables
- Repaired source files, EN/HI locales, 5 canonical test scenarios, 4 Vitest suites, 7-contract `host-stubs.d.ts`, and updated doc trio.

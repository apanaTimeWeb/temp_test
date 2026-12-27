---
feature: "manager_dashboard_reports"
owner_role: "manager"
module_version: 2
api_contract_source: "backend/src/backend-manager/manager-modules/manager-dashboard/dashboard-reports/reports-controllers/manager-dashboard-reports.controller.ts"
last_verified_date: "2026-12-21"
last_verified_commit: "local-audit-unit-15"
documentation_status: "current"
portability_score: "SOURCE_VERIFIED (live runtime waived / DEFERRED_TO_HOST_RUNTIME)"
---
# manager_dashboard_reports — Feature Contract

## 1. Scope and Non-Scope

Terminal owner for Manager Dashboard Reports at `/frontend_manager/manager_dashboard/dashboard_reports`. Owns executive KPI cards, 5 ApexCharts analytics charts (with accessible expandable table fallbacks), 6 sortable/paginated report tables (including shift profitability), URL-synced date range filters (preset & custom), formula-safe CSV export, and print/PDF stylesheet.

Physical inventory: 55 total files (including extracted `ManagerDashboardReportsHeader.tsx`), 29 counted business files (single cohesive analytics/reporting workflow). Zero barrels, zero BOM, zero line-ceiling violations.

Non-scope: backend modifications (`backend/` is read-only), sibling modules, live runtime browser E2E (explicitly waived).

## 2. Screen Inventory

- Route entry: `page.tsx`, `layout.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx`.
- URL config: `config/manager_dashboard_reports.url_config.ts` exporting only `MANAGER_DASHBOARD_REPORTS_ROUTES` and `MANAGER_DASHBOARD_REPORTS_API` (`as const`).
- Components:
  - `components/ManagerDashboardReportsMain.tsx`, `components/ManagerDashboardReportsEmptyState.tsx`
  - `components/manager_dashboard_reports_views/ManagerDashboardReportsPage.tsx`
  - `components/manager_dashboard_reports_sections/ManagerDashboardReportsHeader.tsx` (extracted from Page.tsx)
  - `components/manager_dashboard_reports_sections/ManagerDashboardReportsKpiGrid.tsx`
  - `components/manager_dashboard_reports_states/ManagerDashboardReportsLoadingState.tsx`
  - `components/manager_dashboard_reports_charts/` (Grid + 5 charts: Attendance, ShiftOccupancy, Growth, Absentees, Complaints)
  - `components/manager_dashboard_reports_table_parts/` (TablesGrid, TableCard, NativeTable, ChartDataTable)

## 3. Navigation Contract

- Owning leaf: `frontend_manager/manager_dashboard/dashboard_reports/`.
- Canonical route: `/frontend_manager/manager_dashboard/dashboard_reports`.
- Query params synced to URL: `range`, `mode`, `startDate`, `endDate`, `branch`.

## 4. API Contract

Verified 1:1 against read-only backend controller `backend/src/backend-manager/manager-modules/manager-dashboard/dashboard-reports/reports-controllers/manager-dashboard-reports.controller.ts` (`@Controller(['api/v1/manager/reports', 'api/v1/manager/dashboard/reports'])`, `@Roles(MANAGER, BRANCH_MANAGER, ADMIN)`):

| Key | Method | Path | DTO Query Params |
|---|---|---|---|
| `REPORTS` | `GET` | `/api/v1/manager/dashboard/reports` | `range`, `startDate`, `endDate`, `branchId`, `format` (`ManagerDashboardReportsQueryDto`) |

Client API module: `api/manager_dashboard_reports.api.ts`:
- Uses `apiFetch<unknown>` (no double `ApiResponse<T>` wrapping).
- Validates payload through `managerReportsSchema.safeParse(...)`.
- Throws `ManagerDashboardReportsRequestError(statusCode, errorCode)` on API errors (uses typed `HTTP_STATUS.BAD_GATEWAY = 502`; no raw `response.message` leak) and `ManagerDashboardReportsContractBlockedError` on schema mismatches.

## 5. Query Key Registry

- `api/manager_dashboard_reports.query_keys.ts`: `MANAGER_DASHBOARD_REPORTS_QUERY_KEYS` (tenant, branch, user, params).

## 6. Mutation Inventory

- Read-only reporting module: 0 HTTP write mutations (`POST`/`PUT`/`PATCH`/`DELETE`).
- Client-side CSV export uses formula-injection guard (`/^[\u0000-\u0020]*[=+\-@\t\r]/`), UTF-8 BOM, RFC-4180 quoting, and `manager_report_` filename prefix.

## 7. Permissions and Role Rules

- Backend enforces `@Roles(MANAGER, BRANCH_MANAGER, ADMIN)` (read-only audit).
- Client fails closed on `401`/`403` via `ManagerDashboardReportsRequestError`.

## 8. State Ownership

- Server state: `hooks/useManagerDashboardReports.ts` (`useQuery`, `keepPreviousData` removed to prevent stale cross-scope leaks).
- Chart theme: `hooks/useManagerDashboardReportsChartTheme.ts` (reads live CSS vars from `globals.css` — zero hardcoded hex).
- Local table state: `sortField`, `sortDirection`, `page`, `pageSize` + unique `useId()` select label in `ManagerDashboardReportsNativeTable.tsx`.

## 9. Offline and Reconnect Behavior

- Fail-closed alert state with Retry CTA. Zero mock fallbacks in production.

## 10. Security and PII Rules

- CSV export neutralizes formula injection (`=`, `+`, `-`, `@`, `\t`, `\r`).
- Raw backend `response.message` is never surfaced in thrown errors.
- `error.tsx` logs via `logger.error`. Zero `console.*`, `dangerouslySetInnerHTML`, `localStorage`, or `sessionStorage`.

## 11. Accessibility Requirements

- Unique `useId()` on page-size `<select>` labels across all 6 simultaneous tables (fixes prior duplicate DOM `id`).
- Date range button group has `role="group"`, localized `aria-label`, `aria-pressed`, and `min-h-11` targets (including custom date inputs).
- Sortable column headers expose `aria-sort` and localized `sort_by_column` `aria-label`.
- Every chart includes an expandable `<details>` accessible data table fallback.

## 12. Background Tasks

- None (0 timers/workers/polling).

## 13. Feature Flags

- None inside this leaf.

## 14. Cache Invalidation

- Manual Refresh CTA triggers TanStack Query refetch; `keepPreviousData` omitted so scope/range changes never flash stale tenant data.

## 15. Migration and Rollback

- Canonical leaf: `frontend_manager/manager_dashboard/dashboard_reports/`.
- Host limitations documented honestly (`http-status-codes` absent; `src/lib/api.ts` omits `credentials: 'include'`, `X-CSRF-Token`, auto `Accept-Language`).

## 16. Test Coverage Map

- `tests/ManagerDashboardReportsPage.test.tsx` (loading, KPIs, error/retry, URL sync)
- `tests/ManagerDashboardReportsApiContract.test.ts` (fail-closed typed error, query params)
- `tests/ManagerDashboardReportsHandlers.test.ts` (MSW populated, empty, 500, 401, 504, schema mismatch)
- `tests/ManagerDashboardReportsQueryKeys.test.ts`
- `tests/ManagerDashboardReportsSchema.test.ts`
- `tests/ManagerDashboardReportsDateFormatting.test.ts`
- `tests/ManagerDashboardReportsDisplayValue.test.ts`
- `tests/ManagerDashboardReportsTrendTone.test.ts`

## 17. Architecture Exceptions

- None (`// architecture-exception:` markers: 0).

## 18. Known Contract Gaps

- `http-status-codes` is installed and used in `api/manager_dashboard_reports.api.ts` and `mocks/scenarios/manager_dashboard_reports.scenarios.ts`.
- Live BE/FE browser runtime verification (`00.07`/`00.11`) remains open (`DEFERRED_TO_HOST_RUNTIME`).

## 19. Rule Compliance Checklist

- Verified via `scan_u15.mjs` (18/18 checks = 0, `barrels: []`, `bom: []`, `lineViolations: []`), EN/HI locale parity (`manager_merged_{en,hi}.json`), standalone `tsc` (`tsconfig.u15.json` exit 0), and Vitest (`8/8` files).
- Sizing note: `FE_EXEC=30` (single cohesive read-only analytics leaf; no forced sibling split under Rule 0I).

## 20. Standalone Run, Mock & Test Harness

- Mocks: `mocks/manager_dashboard_reports_handlers/ManagerDashboardReportsHandlers.ts` (MSW wired to `MANAGER_DASHBOARD_REPORTS_SCENARIOS`), `mocks/scenarios/manager_dashboard_reports.scenarios.ts`, `mocks/manager_dashboard_reports_fixtures/ManagerDashboardReportsFixtures.ts`.
- Command: `npx vitest run "src/app/frontend_manager/manager_dashboard/dashboard_reports/tests"`.

## 21. Module Portability & Host Integration Guide

- Import prefix: `@/app/frontend_manager/manager_dashboard/dashboard_reports/`.
- Locale namespace: `manager.manager_reports` synced to `src/lib/locales/manager_merged_{en,hi}.json`.
- Host stubs: `contracts/host-stubs.d.ts` aligned to exact `src/lib/*` contracts.

## 22. Deliverables & Version History

- **v2.2 (2026-12-27, U03 Combined Fresh Audit):** Added `max={todayIso}` date-picker bounds and disabled `Export CSV` during loading/error/invalid date range; fixed `NativeTable` pagination buttons to check `effectivePage`, renamed placeholder `select_1_1` → `rowsPerPage`, upgraded select border to `border-border-input` / `var(--color-border-input)`, switched to RTL `text-start`; sanitized `ErrorBoundary` log (removed raw `error.message`); switched MSW scenario HTTP codes to `StatusCodes.*`; added future-date regression test.
- **v2.1 (2026-12-21 re-audit):** Replaced UTC `toISOString().slice(0, 10)` in CSV export filename with `formatManagerReportsLocalIsoDate()` + added unit assertion; wrapped `shiftLabel`/`priorityLabel` in `useCallback` and updated `useMemo` deps in `TablesGrid.tsx` (0 ESLint warnings); verified `ManagerDashboardReportsManager_reports.css` uses valid `--color-*` tokens from `globals.css` (preserved print/reduced-motion/responsive rules).
- **v2 (2026-12-19, Unit 15 Audit):** Verified backend controller 1:1; converted entire stylesheet from Tailwind v4 `theme(--...)`/hex/`rgba()` to Tailwind v3.4.14 `var(--color-*)`; converted chart theme hook to dynamic CSS var reads (zero hex); fixed `apiFetch<unknown>` double wrap & raw error leak; removed `keepPreviousData`; extracted `ManagerDashboardReportsHeader.tsx` (Page.tsx 301 → <160 lines); fixed duplicate DOM `id` in `NativeTable.tsx` with `useId()`; fixed stale `useMemo` deps in `TablesGrid.tsx`; localized hardcoded strings across Header/Charts/NativeTable/TablesGrid; removed duplicate `loading_reports` locale key; strengthened CSV formula guard + renamed prefix to `manager_report_`; added `logger.error` in `error.tsx`; wired real MSW handler + tests.

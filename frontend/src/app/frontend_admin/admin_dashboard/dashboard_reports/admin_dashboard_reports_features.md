---
feature: "admin_dashboard_reports"
owner_role: "admin"
module_version: 1
api_contract_source: "verified-backend-controller"
last_verified_date: "2026-12-26"
last_verified_commit: "working-tree-unit-2"
documentation_status: "current"
portability_score: "8/8"
---

# Dashboard Reports — Autonomous Submodule Specification

Current working-tree inventory (2026-12-26): **17 executable business source files** (within Goldilocks 5–20 target; route entries, docs, config, contracts, locales, mocks, and tests excluded). Rule 11 status: **COMPLIANT** (zero split required).

## 1. Scope and Non-Scope

This submodule owns the single canonical route `/admin/admin_dashboard/dashboard_reports`, its live/demo-gated analytics dashboard view (`Analytics`), and its metadata-only report catalog (`Report library`). It does not own retired `admin_reports` or `admin_reports_main` routes and performs zero server mutations.

## 2. Screen Inventory

Canonical route entries:
- `page.tsx` — thin Server Component route entry rendering `AdminDashboardReportsAnalyticsPanel` (retains `AdminDashboardReportsLibraryView` type export).
- `loading.tsx` — structural skeleton matching KPI, chart, and branch table layout.
- `error.tsx` — localized route error boundary with Retry.
- `not-found.tsx` — localized branded not-found view linking to `ADMIN_ROUTES.DASHBOARD_REPORTS`.

Executable business source files (15):
- `components/` (6):
  - `AdminDashboardReportsAnalyticsPageHeaderSection.tsx`
  - `AdminDashboardReportsAnalyticsPanel.tsx`
  - `AdminDashboardReportsAnalyticsPrimaryChartsGrid.tsx`
  - `AdminDashboardReportsAnalyticsSecondaryInsightsSection.tsx`
  - `AdminDashboardReportsBranchSummaryTable.tsx`
  - `AdminDashboardReportsSectionErrorBoundary.tsx`
- `hooks/` (1):
  - `useAdminDashboardReportsAnalyticsViewState.ts`
- `api/` (2):
  - `admin_dashboard_reports.api.ts`
  - `admin_dashboard_reports.query_keys.ts`
- `constants/` (1):
  - `admin_dashboard_reports.constants.ts`
- `schemas/` (1):
  - `AdminDashboardReportsAnalyticsApiSchema.ts`
- `types/` (1):
  - `AdminDashboardReportsComponentTypes.ts`
- `utils/` (3):
  - `AdminDashboardReportsFormatters.ts`
  - `AdminDashboardReportsMapper.ts`
  - `resolveAdminDashboardReportsErrorMessage.ts`

## 3. Navigation Contract

- Canonical UI route: `/admin/admin_dashboard/dashboard_reports`.
- Config owner: `config/admin_dashboard_reports.url_config.ts` exporting only `ADMIN_DASHBOARD_REPORTS_ROUTES` and `ADMIN_DASHBOARD_REPORTS_API` (`as const`).
- No legacy route aliases or compatibility redirects.
- Zero sibling business imports. Branch context is read from `@/app/frontend_admin/lib/adminBranchContext` (`useAdminBranch`).

## 4. API Contract

- Verified backend owner: `backend/src/backend-admin/admin-modules/admin-dashboard/dashboard-reports/reports-controllers/admin-dashboard-reports-query.controller.ts` (read-only).
- Endpoint: `GET /api/v1/admin/reports?branchId&range`
- Guards: `AdminCoreJwtAuthGuard`, `AdminCorePermissionsGuard`, `CoreFeatureEntitlementGuard` (`RequireFeature`).
- Allowed `range` enum: `'thisMonth' | 'last3Months' | 'thisYear'`.
- Client adapter: `api/admin_dashboard_reports.api.ts` calling `apiFetch` with `ADMIN_DASHBOARD_REPORTS_API.LIST` and preserving `errorCode`, `statusCode`, and `requestId` on failure envelopes.
- Mapper: `utils/AdminDashboardReportsMapper.ts` validates integer minor units via `toSafeInt()`, normalizes currency codes, preserves `branchId`, and safely guards optional `netProfitMinor`.
- Schema: `schemas/AdminDashboardReportsAnalyticsApiSchema.ts`.

## 5. Query Key Registry

- Canonical file: `api/admin_dashboard_reports.query_keys.ts`
- Export: `ADMIN_DASHBOARD_REPORTS_ANALYTICS_QUERY_KEYS` and `buildReportsScopeKey()`
- Root namespace: `admin_dashboard_reports`
- Scope includes `libraryId`, `branchId`, and optional `userId` / `role` (backward-compatible shape when omitted; session-scoped when called from `useAdminDashboardReportsAnalyticsViewState`).

## 6. Mutation Inventory

- None. `dashboard_reports` is read-only analytics + client-side CSV snapshot / library metadata CSV export.

## 7. Permissions and Role Rules

- Backend enforces `JwtAuthGuard`, `RolesGuard`, and `@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)`.
- Frontend uses `getCurrentUser('admin')` for query-key session isolation. Live 401/403 enforcement verification is `DEFERRED_TO_HOST_RUNTIME` per user no-runtime directive.

## 8. State Ownership

- **Server state:** TanStack Query v5 in `hooks/useAdminDashboardReportsAnalyticsViewState.ts` with scope-gated `placeholderData` (`prevScopeKeyRef`) to prevent cross-tenant/user/branch stale data leaks.
- **Transient UI state:** Local React state for view toggle (`analytics` / `library`), selected range, branch filter, table sort field/direction, pagination page, and library search. No business Zustand store needed.

## 9. Offline and Reconnect Behavior

- `resolveAdminDashboardReportsErrorMessage.ts` detects `navigator.onLine === false`, `AbortError`/timeout/408/504, and 5xx errors and maps them to localized keys (`ERRORS_NETWORK`, `ERRORS_TIMEOUT`, `LOAD_FAILED`).
- Independent `AdminDashboardReportsSectionErrorBoundary` isolates primary vs. secondary section render crashes with a per-section Retry button.

## 10. Security and PII Rules

- Zero raw `error.message`, stack traces, or backend exception codes surfaced for network/timeout/5xx errors.
- CSV export applies formula-injection neutralization (`escapeAdminDashboardReportsAnalyticsCsvCell`).
- Zero credentials, tokens, or `localStorage`/`sessionStorage` business persistence.

## 11. Accessibility Requirements

- Accessible view selector (`aria-pressed`), labeled search/filter controls, localized sort header `aria-label` + `aria-sort`, native `<progress value max aria-label>` occupancy bars, `role="alert"` section error boundary, `role="status"` empty/loading states, `min-h-11` (`44px`) interactive touch targets, logical `text-start`/`end-0`/`-end-6` positioning, and `focus-visible:ring-focus-ring`.

## 12. Background Tasks

- None (no polling, sockets, or timers). CSV download object URLs are revoked immediately after trigger.

## 13. Feature Flags

- `isFrontendDemoModeEnabled()` gates demo fixture mode. Non-demo mode queries the live `GET /api/v1/admin/reports` endpoint and never silently substitutes demo fixtures on failure.

## 14. Cache Invalidation

- Zero mutations in this submodule. Branch switching in `AdminBranchProvider` executes `queryClient.clear()`.

## 15. Migration and Rollback

- Canonical route: `/admin/admin_dashboard/dashboard_reports`. Table & mobile cards extracted cleanly into `AdminDashboardReportsBranchSummaryTable.tsx`; error boundary into `AdminDashboardReportsSectionErrorBoundary.tsx`; error sanitizer into `resolveAdminDashboardReportsErrorMessage.ts`.

## 16. Test Coverage Map

- `tests/AdminDashboardReportsRegressionSuite.test.tsx` — 39 original regression tests preserved untouched.
- `tests/AdminDashboardReportsEnhancements.test.tsx` — targeted regression tests for Unit 2 repairs (empty trend pill suppression, Hindi sort/pagination/error keys, `resolveAdminDashboardReportsErrorMessage` masking, `userId`/`role` query-key isolation, `AdminDashboardReportsSectionErrorBoundary` isolation, native `<progress>` bar).
- `tests/harness/AdminDashboardReportsAnalyticsHarness.tsx` and `tests/harness/bootstrap.ts` — standalone eight-scenario UI harness.

## 17. Architecture Exceptions

- `utils/AdminDashboardReportsFormatters.ts` retains ApexCharts canvas fallback `rgb()`/`rgba()` strings inside `resolveAdminReportsChartPalette()` because canvas renderers require resolved colors if CSS custom properties are unavailable in SSR/JSDOM.

## 18. Known Contract Gaps

- PDF server export and Email report delivery have no backend endpoints yet; UI controls remain preserved and clearly indicate unavailability (`PDF_UNAVAILABLE_TITLE`, `EMAIL_UNAVAILABLE_TITLE`).
- `ADMIN_DASHBOARD_REPORTS_HTTP_STATUS` now derives from `StatusCodes` (`http-status-codes`) and MSW mocks/scenarios use those constants instead of hardcoded HTTP numbers.
- Live PostgreSQL `library_os_master` read-only check verified all 10 read tables (`libraries`, `branches`, `admin_shifts`, `admin_members`, `admin_seats`, `admin_payments`, `admin_expenses`, `admin_refunds`, `admin_security_deposits`, `admin_staff_payrolls`) with exact P&L parity vs Units 03 & 11 (`rev=450000`, `exp=45000`, `ref=0`, `net=405000`); `00.04` fresh disposable DB migrations passed `255/255` (`158` tables, recorded in Unit 10).
- Live server/browser/Playwright E2E — `DEFERRED_TO_HOST_RUNTIME`.

## 19. Rule Compliance Checklist

- [x] Canonical route and `url_config.ts` exports (`_ROUTES`, `_API` only) verified 1:1 against backend controller.
- [x] 15 executable business source files (within 5–20 Rule 11 target).
- [x] Hard line limits satisfied (`comp ≤ 300`, `hook ≤ 150`, `util ≤ 120`, `schema/type/api ≤ 200`).
- [x] TanStack Query v5 with `libraryId`, `branchId`, `userId`, `role` scope key and scope-gated `placeholderData`.
- [x] Safe localized error masking and section-level Error Boundaries with Retry.
- [x] EN/HI locale parity synced with `frontend/src/lib/locales/admin_merged_{en,hi}.json`.
- [x] Tailwind v3 valid semantic tokens and native `<progress>` occupancy bar.
- [x] Disposable standalone strict `tsc --noEmit` and Vitest verification executed.
- [ ] Live server/browser/Playwright E2E — waived (`DEFERRED_TO_HOST_RUNTIME`) per explicit user instruction.

## 20. Standalone Run, Mock & Test Harness

- Fixtures: `mocks/fixtures/AdminDashboardReportsFixtures.ts`
- Eight-state scenario catalog: `mocks/scenarios/admin_dashboard_reports.scenarios.ts` (`ACTIVE_RECORDS`, `EMPTY_DATA`, `SERVER_500_ERROR`, `NETWORK_TIMEOUT`, `UNAUTHORIZED_401`, `FORBIDDEN_403`, `NETWORK_ERROR`, `INVALID_RESPONSE`)
- Harness: `tests/harness/AdminDashboardReportsAnalyticsHarness.tsx`, `tests/harness/bootstrap.ts`
- Host contracts: `contracts/host-stubs.d.ts` (strict 1:1 ambient stubs for standalone `tsc --noEmit`)

## 21. Module Portability & Host Integration Guide

- Folder: `frontend/src/app/frontend_admin/admin_dashboard/dashboard_reports/`
- Requires Next.js 14 App Router, React 18, Tailwind v3.4, TanStack Query v5, `next-intl` v3, `lucide-react`, `sonner`, and host `@/lib/{api,apiSchema,auth,display_value,errorMonitoring}` + `AdminPrimitiveEmptyState` + `ADMIN_ROUTES` + `AdminBranchProvider`.
- Locale namespaces: `ADMIN_SHELL`, `ADMIN_REPORTS`.
- Standalone check: run Vitest on this directory and strict `tsc --noEmit` against `contracts/host-stubs.d.ts` in a disposable copy.

## 22. Deliverables & Version History

- **2026-12-19 (Unit 2 Audit & Repair):**
  - Removed duplicate YAML frontmatter and reconciled stale `CONTRACT_MISSING` / Tailwind v4 docs with actual verified live backend contract (`GET /api/v1/admin/reports`) and Tailwind v3.4 repo lockfile.
  - Added `AdminDashboardReportsBranchSummaryTable.tsx`, `AdminDashboardReportsSectionErrorBoundary.tsx`, `resolveAdminDashboardReportsErrorMessage.ts`, and `tests/AdminDashboardReportsEnhancements.test.tsx`.
  - Replaced missing CSS classes (`admin-dynamic-width-*`, `text-badge`, `text-primary`, `text-purple`, `text-body`, `text-section-title`, `focus-visible:ring-primary`) with valid Tailwind v3 semantic classes and native `<progress>`.
  - Suppressed empty trend pill on live KPI cards when `card.trend.value` is blank.
  - Added `userId`/`role` to query-key scope and replaced unconditional `keepPreviousData` with scope-gated `placeholderData`.
  - Replaced `loading.tsx` generic spinner with structural layout skeleton; localized `not-found.tsx`, sort/pagination ARIA labels, occupancy bar ARIA labels, and error boundary strings across EN/HI and `admin_merged_{en,hi}.json`.

---
feature: "manager_dashboard_overview"
owner_role: "manager"
module_version: 2
api_contract_source: "backend/src/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-controllers/manager-dashboard-overview.controller.ts"
last_verified_date: "2026-12-21"
last_verified_commit: "local-audit-unit-14"
documentation_status: "current"
portability_score: "SOURCE_VERIFIED (live runtime waived / DEFERRED_TO_HOST_RUNTIME)"
---
# manager_dashboard_overview — Feature Contract

## 1. Scope and Non-Scope

Terminal owner for the Manager Dashboard Overview screen at `/frontend_manager/manager_dashboard/dashboard_overview`. Owns KPI summary indicators, mini seat matrix snapshot, live shift telemetry bar, cash drawer summary, floor/ops attention alerts, today's birthday celebrations widget (with PII masking and safe WhatsApp link validation), recent new admissions, recent enquiries, time-range filter bar, and quick action links.

Physical inventory: 53 total files (including the newly added `tests/ManagerDashboardOverviewHandlers.test.ts`), 29 counted business files (single cohesive leaf route). Zero barrel files, zero BOM, zero line-ceiling violations.

Non-scope: backend controller/service edits (`backend/` is read-only), sibling modules, live runtime browser E2E (explicitly waived).

## 2. Screen Inventory

- Route entry: `page.tsx`, `layout.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx`.
- URL config: `config/manager_dashboard_overview.url_config.ts` exporting only `MANAGER_DASHBOARD_OVERVIEW_ROUTES` and `MANAGER_DASHBOARD_OVERVIEW_API` (`as const`).
- Components:
  - `components/ManagerDashboardOverviewMain.tsx`
  - `components/ManagerDashboardOverviewEmptyState.tsx`
  - `components/manager_dashboard_overview_error_boundary/ManagerDashboardOverviewErrorFallback.tsx`
  - `components/manager_dashboard_overview_sections/ManagerDashboardOverviewHeaderBar.tsx`
  - `components/manager_dashboard_overview_sections/ManagerDashboardOverviewKpiGrid.tsx`
  - `components/manager_dashboard_overview_sections/ManagerDashboardOverviewRecentActivity.tsx`
  - `components/manager_dashboard_overview_states/ManagerDashboardOverviewErrorBoundary.tsx`
  - `components/manager_dashboard_overview_states/ManagerDashboardOverviewErrorState.tsx`
  - `components/manager_dashboard_overview_states/ManagerDashboardOverviewLoadingState.tsx`
  - `components/manager_dashboard_overview_views/ManagerDashboardOverviewClient.tsx`
  - `components/manager_dashboard_overview_widgets/ManagerDashboardOverviewActionItems.tsx`
  - `components/manager_dashboard_overview_widgets/ManagerDashboardOverviewBirthdayWidget.tsx`
  - `components/manager_dashboard_overview_widgets/ManagerDashboardOverviewCashDrawerCard.tsx`
  - `components/manager_dashboard_overview_widgets/ManagerDashboardOverviewLiveShiftBar.tsx`
  - `components/manager_dashboard_overview_widgets/ManagerDashboardOverviewOperationalAlerts.tsx`
  - `components/manager_dashboard_overview_widgets/ManagerDashboardOverviewSeatMatrix.tsx`

## 3. Navigation Contract

- Owning leaf: `frontend_manager/manager_dashboard/dashboard_overview/`.
- Canonical route: `/frontend_manager/manager_dashboard/dashboard_overview`.
- Cross-feature links come strictly from `MANAGER_DASHBOARD_OVERVIEW_ROUTES` (`REPORTS`, `STUDENTS`, `NEW_ADMISSION`, `CRM_ENQUIRIES`, `FINANCE_COLLECT_FEE`, `FINANCE_RENEWALS`, `COMMUNICATION_COMPLAINTS`, `ENGAGEMENT_ATTENDANCE`, `ENGAGEMENT_QR_SCANNER`, `SEATS_MATRIX`).
- Time range state syncs cleanly to URL search params (`?timeRange=...`).

## 4. API Contract

Verified 1:1 against read-only backend controller `backend/src/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-controllers/manager-dashboard-overview.controller.ts` (`@Controller(['api/v1/manager/dashboard/overview', 'api/v1/manager/overview', 'api/v1/manager/dashboard'])`, `@Roles(MANAGER, BRANCH_MANAGER, ADMIN)`):

| Key | Method | Path | Controller Handler |
|---|---|---|---|
| `OVERVIEW` | `GET` | `/api/v1/manager/dashboard/overview` | Overview summary (`ManagerDashboardOverviewQueryDto`) |
| `KPIS` | `GET` | `/api/v1/manager/dashboard/kpis` | KPI cards |
| `RECENT_ACTIVITY` | `GET` | `/api/v1/manager/dashboard/recent-activity` | Recent admissions & enquiries |
| `OCCUPANCY` | `GET` | `/api/v1/manager/dashboard/occupancy-summary` | Occupancy summary |
| `QUICK_STATS` | `GET` | `/api/v1/manager/dashboard/quick-stats` | Quick stats |

Client API module: `api/manager_dashboard_overview.api.ts`:
- Calls `apiFetch<unknown>(...)` (no double `ApiResponse<T>` wrapping).
- Validates payload through `ManagerDashboardOverviewDataSchema.safeParse(...)`.
- Throws `ManagerDashboardOverviewRequestError(statusCode, errorCode)` on API failures (uses typed `HTTP_STATUS.BAD_GATEWAY = 502` instead of magic numbers) and `ManagerDashboardOverviewContractBlockedError` on schema mismatches.

## 5. Query Key Registry

- `api/manager_dashboard_overview.query_keys.ts`: `MANAGER_DASHBOARD_QUERY_KEYS` (scoped by filters).

## 6. Mutation Inventory

- Read-only dashboard overview module: 0 HTTP write mutations (`POST`/`PUT`/`PATCH`/`DELETE`).
- Birthday wish button validates 10-digit phone before opening `https://wa.me/...` with `noopener,noreferrer` and resets `popup.opener = null`. No fabricated server mutation is claimed.

## 7. Permissions and Role Rules

- Backend guards `@Roles(MANAGER, BRANCH_MANAGER, ADMIN)` enforced on controller (read-only audit; `BACKEND_ENFORCEMENT_REQUIRED_NOT_VERIFIABLE_FROM_FRONTEND` at runtime).
- Client fails closed on `401`/`403` via `ManagerDashboardOverviewRequestError`.

## 8. State Ownership

- Server state: `hooks/useManagerDashboardOverviewData.ts` (TanStack Query, `keepPreviousData` removed to prevent cross-scope stale tenant data leaks).
- Session profile: `hooks/useManagerDashboardOverviewSessionProfile.ts`.
- Types: `types/ManagerDashboardOverviewComponentTypes.ts`, `types/ManagerDashboardOverviewTypes.ts`.
- Zod boundary: `schemas/ManagerDashboardOverviewSchema.ts`.
- No local Zustand store needed.

## 9. Offline and Reconnect Behavior

- Fail-closed error state with Retry CTA (`ManagerDashboardOverviewErrorState`). No mock fallback in production.
- No offline persistence or background sync claimed.

## 10. Security and PII Rules

- Phones masked via `maskManagerDashboardPhone` in Recent Enquiries and Birthday Widget.
- Birthday WhatsApp launcher validates `digits.length >= 10` before calling `window.open`, uses `noopener,noreferrer`, clears `popup.opener = null`, and sends the dedicated localized greeting (`birthdays_greeting_message`) rather than a confirmation message.
- `error.tsx` and `ManagerDashboardOverviewErrorBoundary.tsx` log via `logger.error` (no `console.*`).
- Zero `dangerouslySetInnerHTML`, zero `localStorage`/`sessionStorage`, zero hardcoded secrets.

## 11. Accessibility Requirements

- Period filter group has `role="group"` + localized `aria-label`, buttons expose `aria-pressed={timeRange === rangeKey}`, and custom date inputs expose localized `aria-label` with `min-h-11` touch targets.
- Empty states use `role="status"`, `aria-live="polite"`, and module-owned `data-testid`.
- Focus-visible rings use semantic tokens (`focus-visible:ring-focus-ring` / `--border-focus`).
- Semantic contrast fixes applied (`text-warning-text` on `bg-warning-bg`, `text-info-text` on `bg-info-bg`, `bg-card` surfaces in CSS).

## 12. Background Tasks

- None (0 timers, workers, or polling loops).

## 13. Feature Flags

- None inside this leaf.

## 14. Cache Invalidation

- Manual Refresh CTA triggers TanStack Query refetch; `keepPreviousData` removed so branch/timeRange changes never flash stale tenant data.

## 15. Migration and Rollback

- Single canonical leaf: `frontend_manager/manager_dashboard/dashboard_overview/`.
- Host limitations noted honestly: `http-status-codes` not installed (using typed `HTTP_STATUS` const map); `src/lib/api.ts` omits `credentials: 'include'`, `X-CSRF-Token`, and auto `Accept-Language`.

## 16. Test Coverage Map

- `tests/ManagerDashboardOverviewClient.test.tsx` (loading, populated, empty, error/retry, URL sync)
- `tests/ManagerDashboardOverviewContract.test.ts` (fail-closed + MSW handler registration)
- `tests/ManagerDashboardOverviewHandlers.test.ts` (MSW populated, empty, 500, 401, 504, schema mismatch)
- `tests/ManagerDashboardOverviewQueryKeys.test.ts`
- `tests/ManagerDashboardOverviewRecentEnquiryKeys.test.ts`
- `tests/ManagerDashboardOverviewSchema.test.ts`
- `tests/ManagerDashboardOverviewTrend.test.ts`

## 17. Architecture Exceptions

- None (`// architecture-exception:` markers: 0).

## 18. Known Contract Gaps

- `http-status-codes` is installed and used in `api/manager_dashboard_overview.api.ts` and `mocks/manager_dashboard_overview_handlers/ManagerDashboardOverviewHandlers.ts`.
- Live BE/FE browser runtime verification (`00.07`/`00.11`) remains open (`DEFERRED_TO_HOST_RUNTIME`).

## 19. Rule Compliance Checklist

- Verified via static scan (`scan_u14.mjs`: 18/18 checks = 0, `barrels: []`, `bom: []`, `lineViolations: []`), EN/HI locale parity (`ui=133, errors=13`, synced to `manager_merged_{en,hi}.json`), Vitest suite (`7/7` test files), and standalone `tsc` (`tsconfig.u14.json` exit 0).
- Sizing note: `countedBusinessFiles: 29` (single cohesive leaf route; documented as `⚠️` advisory rather than forced split).

## 20. Standalone Run, Mock & Test Harness

- Mocks: `mocks/manager_dashboard_overview_handlers/ManagerDashboardOverviewHandlers.ts` (MSW populated/empty/500/401/504) + `mocks/scenarios/manager_dashboard_overview.scenarios.ts`.
- Harness: `tests/harness/bootstrap.ts`, `tests/harness/ManagerDashboardOverviewHarness.tsx`.
- Command: `npx vitest run "src/app/frontend_manager/manager_dashboard/dashboard_overview/tests"`.

## 21. Module Portability & Host Integration Guide

- Import prefix: `@/app/frontend_manager/manager_dashboard/dashboard_overview/`.
- Locale namespace: `manager.manager_dashboard` in `locales/manager_dashboard_overview_domain_{en,hi}.json` synced to `src/lib/locales/manager_merged_{en,hi}.json`.
- Host stubs: `contracts/host-stubs.d.ts` aligned to exact `src/lib/*` contracts.

## 22. Deliverables & Version History

- **v2.2 (2026-12-27, U02 Combined Fresh Audit):** Standardized toast transport (`@/lib/toast` in `BirthdayWidget`); added locale-aware `date-fns` (`enUS`/`hi`) date formatting & `max={todayIso}` date-picker bounds + deduplicated `sessionProfile` hook pass into `HeaderBar`; standardized `RecentActivity` Lucide icons (`strokeWidth={2}`, `aria-hidden`), `displayValue(row.smartId)`, logical RTL `text-start`/`text-end`, `min-w-80`; removed duplicate header comment in `ErrorState`; expanded MSW handlers to `5/5` registered routes with `StatusCodes.*` & Rule 59 `error` field; added regression tests for `5/5` MSW routes and future `endDate` guard. `FE_EXEC=29` documented as single cohesive read-only overview workflow (no forced sibling split).
- **v2.1 (2026-12-21 re-audit):** Removed standalone `ManagerDashboardOverviewManager_dashboard.css` (undefined `--bg-card`/`--border` vars) + dir; migrated `layout.tsx`, `Client`, `ErrorFallback` (also fixed `text-danger`/`text-secondary` contrast), `ErrorState`, `KpiGrid`, `KpiThemes`, `CashDrawerCard`, `SeatMatrix`, and `SEAT_CLASS` constants directly to native Tailwind v3 semantic classes.
- **v2 (2026-12-19, Unit 14 Audit):** Verified backend controller 1:1; fixed Tailwind v3 CSS (removed v4 `theme()`/`color-mix()`/`rgba()` and contrast bug); removed `ApiResponse` double wrap and magic `502`; removed `keepPreviousData`; added `logger.error` in error boundaries; guarded birthday WhatsApp phone `<10` digits and fixed greeting copy; localized hardcoded strings in `RecentActivity` and `HeaderBar`; added `aria-pressed` & `min-h-11` targets; implemented MSW handler + `ManagerDashboardOverviewHandlers.test.ts`; synced EN/HI locales with parity.

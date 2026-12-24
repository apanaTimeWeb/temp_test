---
module: superadmin_analytics
submodule: analytics_billing_reports
role: superadmin
layer: presentation
last_verified_date: "2026-12-24"
dependencies:
  - '@/lib/api'
  - '@/lib/logger'
  - '@/lib/display_value'
  - '@/components/ui/combobox/SearchableCombobox'
---

# Superadmin Analytics — Billing Reports (22 Canonical Sections)

## 1. Scope and Non-Scope
- **Scope:** Platform billing and financial reporting for Superadmin covering gross revenue, MRR, ARR/YRR, pending invoices, failed payments, refunds, revenue trend chart, plan-wise income breakdown, filterable/sortable paginated invoice ledger, detail modal, and 5-mode export/print modal.
- **Non-Scope:** Invoice creation, credit note issuance, and payment gateway webhook execution (owned by `superadmin_billing`).

## 2. Screen Inventory & Component Responsibility Map
- `page.tsx`: Server component entry mounting `SuperadminAnalyticsBillingReportsMain`.
- `error.tsx`, `loading.tsx`, `not-found.tsx`: Route boundaries using leaf-local `SuperadminAnalyticsBillingReportsSkeleton`.
- `components/SuperadminAnalyticsBillingReportsMain.tsx`: Orchestrator, header actions, status-specific error banner, section boundaries.
- `components/SuperadminAnalyticsBillingReportsKpiGrid.tsx`: 6 financial KPI cards formatted in integer minor units.
- `components/SuperadminAnalyticsBillingReportsCharts.tsx`: Dynamic-scale monthly trend bars and plan-wise revenue bars (uses `.sa-h-*` / `.sa-w-*` utilities from `superadmin_navigation` CSS).
- `components/SuperadminAnalyticsBillingReportsFilterBar.tsx`: Debounced search (≥300ms, max 100 chars) + 7 structured filters with `SearchableCombobox`.
- `components/SuperadminAnalyticsBillingReportsTable.tsx`: Responsive mobile card-stack (`<768px`) + desktop table (`≥768px`) with `aria-sort`, localized badges, pagination (`44×44px` targets).
- `components/SuperadminAnalyticsBillingReportsDetailModal.tsx`: Accessible modal (`z-30`, focus-trap + restore, `Escape`), localized status/cycle, tax breakdown, print invoice.
- `components/SuperadminAnalyticsBillingReportsExportModal.tsx`: Accessible 5-mode export modal (`z-30`, focus-trap + restore), shows `totalCount` and honest 100-row cap warning.
- `components/SuperadminAnalyticsBillingReportsEmptyState.tsx`: Empty results fallback with reset CTA.
- `components/SuperadminAnalyticsBillingReportsSectionBoundary.tsx`: Leaf-local React error boundary.
- `utils/SuperadminAnalyticsBillingReportsFormatters.ts`: Safe minor-unit `Intl.NumberFormat`, CSV/Excel export with formula-injection protection and localized headers.
- `utils/SuperadminAnalyticsBillingReportsPrintUtils.ts`: Safe HTML-escaped print view with localized EN/HI labels.
- `utils/SuperadminAnalyticsBillingReportsFocus.ts`: Leaf-local WCAG 2.2 AA modal focus trap & focus restore helper.
- `utils/SuperadminAnalyticsBillingReportsScope.ts`: Session-safe query cache scope reader (`user_superadmin` role/tenant/branch/userId/sessionId without PII).

## 3. Navigation Contract & User Flows
- Route: `/superadmin/superadmin_analytics/analytics_billing_reports` (rewritten to `/frontend_superadmin/superadmin_analytics/analytics_billing_reports`).
- Secondary domain tab: `superadmin_analytics/layout.tsx` (localized EN/HI tabs, `min-h-[44px]`).

## 4. API Contract & UI Data Requirements
- `GET /api/v1/superadmin/analytics/billing-reports` (query params: `dateRange`, `libraryId`, `branchId`, `plan`, `status`, `adminId`, `paymentStatus`, `searchQuery`, `page`, `limit`, `sortBy`, `sortOrder`).
- `POST /api/v1/superadmin/analytics/billing-reports/export` (headers: `Idempotency-Key: UUIDv4`; body: `{ format, filters }`).
- Response matches `billingReportsOverviewSchema` (incl. optional `page`, `limit`, `totalPages`, `hasNextPage`, `hasPrevPage`) and `billingReportExportResponseSchema`.

## 5. Query Key Registry & Server State
- `SUPERADMIN_BILLING_REPORTS_QUERY_KEYS.scopedOverview(cacheScope, queryFilters)` via TanStack Query v5 (`isPending`).
- `cacheScope` encodes `role:analytics_billing_reports:tenant:branch:userId:sessionId` with safe anonymous fallback.

## 6. Mutation Inventory & Lifecycle Operations
- `exportMutation`: `POST /api/v1/superadmin/analytics/billing-reports/export` with intent-scoped UUIDv4 `Idempotency-Key` stored in `exportIntentRef` and cleared on filter/sort/reset change or success.

## 7. Permissions and Role Rules
- Access enforced by backend `SuperadminJwtAuthGuard`, `SuperadminRolesGuard` (`SUPERADMIN`, `PLATFORM_ADMIN`), and `superadmin.analytics.view`.
- 401/403 errors render localized `LOAD_ERROR_401` / `LOAD_ERROR_403` banners without exposing internals.

## 8. State Ownership & Architecture Flow
- Server state: TanStack Query v5 (`useSuperadminAnalyticsBillingReports`).
- Transient UI state: Local React state (`searchInput`, `filters`, `selectedRecord`, `isExportModalOpen`). Zero business entities stored in `localStorage`/`sessionStorage`.

## 9. Offline, Loading, Empty, and Error States
- Loading: `SuperadminAnalyticsBillingReportsSkeleton` (`role="status"`, `aria-busy="true"`).
- Empty: `SuperadminAnalyticsBillingReportsEmptyState` with reset filters action.
- Error: Status-differentiated localized alert banner (`401`, `403`, `404`, timeout, fallback) + per-section error boundaries + `error.tsx`.

## 10. Security and PII Rules
- Uses `apiFetch` from `@/lib/api` only (no raw `fetch`/`axios`, `credentials: 'include'`, `X-CSRF-Token`).
- No client secrets, no `localStorage` business records, CSV/Excel formula injection prefixing, print HTML escaping, `window.open(..., opener = null)`, sanitized CSS color interpolation.

## 11. Accessibility Requirements (A11y)
- WCAG 2.2 AA semantic `<table role="table">`, `<th scope="col" aria-sort>`, keyboard-trapped modals (`Tab`/`Shift+Tab`/`Escape` + focus restore), `≥44×44px` icon/close/pagination/mobile actions, `role="alert"` / `role="status"`, `aria-hidden` icons, `motion-safe:` animations.

## 12. Background Tasks & Realtime Events
- Synchronous export (up to 100 matching records) with explicit cap warning in modal + toast; backend writes `ANALYTICS.BILLING_REPORT.EXPORTED` to transactional outbox.

## 13. Feature Flags & Tenant Settings
- No local feature flag gating required; respects backend `currency` (ISO-4217) with safe fallback to `'INR'`.

## 14. Cache Invalidation & Consistency
- Read queries re-fetch on filter/sort/page change and manual Refresh button. Session switch changes `cacheScope` key automatically.

## 15. Migration, Rollback & Edge Cases
- Handles invalid ISO currency codes without throwing `RangeError`; handles `pendingMinor > collectedMinor` chart scaling dynamically without hardcoded ₹1,00,000 floor; handles `totalCount > 100` truncation honestly.

## 16. Test Coverage Map & Quality Gates
- `tests/superadmin_analytics_billing_reports.test.tsx`: KPI rendering, filter bar, modal open/close, search `maxLength=100`, mobile card-stack + `aria-sort` + localized labels, export cap notice, `formatBillingCurrency` guard.
- `tests/SuperadminAnalyticsBillingReportsAuditRegressions.test.ts`: Rule 11 `url_config`, focus trap, error hygiene, z-index (`z-30` modals), EN/HI key sync + no-BOM.

## 17. Architecture Exceptions (ADRs)
- Uses `.sa-h-0..100` / `.sa-w-0..100` CSS bar height/width classes defined in `superadmin_navigation/navigation_shell` stylesheet to avoid inline `style={{...}}`. Keep documented for standalone ZIP extraction.

## 18. Known Contract Gaps & Bug Log
- **Open (host/shared):** `SuperadminResponseInterceptor` returns `{ success, data, timestamp }` without top-level `message`/`requestId` (Rule 59). `async` BullMQ/S3 export (`>100` rows) pending host infra (`Rule 110`). `superadmin_billing_invoices_records` has no dedicated `branch_id` column, so `branch` filter maps to `legal_name`/`tenant`.

## 19. Rule Compliance Checklist
- Rule 11 `url_config.ts` strict 2 exports (`_ROUTES`, `_API`): PASS.
- Rule 15F (idempotency UUIDv4, `displayValue`, `≥300ms` debounce, skeleton, toast dedup `id`, zero secrets/localStorage entities): PASS.
- Rule 27/44/50/73/74 (`any`, `console.log`, `...props`, `import type`, `sourceMaps: false`): PASS.
- File-size ceilings (`.tsx` ≤ 300, hook ≤ 150, util ≤ 120, api/schema/types ≤ 200): PASS.
- EN+HI locale parity & UTF-8 no-BOM (`superadmin_analytics_billing_reports_{en,hi}.json` + `superadmin_merged_{en,hi}.json`): PASS.

## 20. Standalone Run, Mock & Test Harness
- Mock fixtures: `mocks/fixtures/superadmin_analytics_billing_reports.fixtures.ts`
- Mock scenarios (5 canonical states): `mocks/scenarios/superadmin_analytics_billing_reports.scenarios.ts`
- Test harness bootstrap: `tests/harness/bootstrap.ts`
- Command: `npx vitest run src/app/frontend_superadmin/superadmin_analytics/analytics_billing_reports/tests/`

## 21. Module Portability & Host Integration Guide
- Required host contracts declared in `contracts/host-stubs.d.ts`: `@/lib/api`, `@/lib/logger`, `@/lib/display_value`.
- Host peer UI component: `@/components/ui/combobox/SearchableCombobox`.
- Host stylesheet dependency: `.sa-h-*` / `.sa-w-*` utility rules from `superadmin_navigation` CSS.
- Merge `locales/superadmin_analytics_billing_reports_{en,hi}.json` into `src/lib/locales/superadmin_merged_{en,hi}.json`.

## 22. Deliverables & Version History
- v1.1.0 (2026-12-24): Combined FE+BE deep audit fixes — status-aware error handling, `ApiResponseError` preservation, session-scoped cache key, dynamic chart scale, mobile card-stack table + `aria-sort` + `44px` touch targets, modal focus trap, localized EN+HI labels/print/CSV headers, honest 100-row export cap warning, safe currency guard, 22-section doc update.

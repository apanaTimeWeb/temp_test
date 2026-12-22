---
feature: "manager_accounts_seat_gap_report"
owner_role: "manager"
module_version: 2.1
api_contract_source: "backend/src/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report"
last_verified_date: "2026-12-21"
last_verified_commit: "source-verified-live-runtime-waived"
documentation_status: "current"
portability_score: "SOURCE_VERIFIED (Vitest + standalone tsc passed; live runtime waived by user)"
---
# manager_accounts_seat_gap_report — Feature Contract

## 1. Scope and Non-Scope
Terminal submodule owning **Seat Gap Report** at `/frontend_manager/manager_accounts_assets/accounts_seat_gap_report`. Backend is read-only and verified directly against `ManagerAccountingSeatGapReportQueryController` and `ManagerAccountingSeatGapReportCommandController`.

## 2. Screen Inventory
- Canonical route: `/frontend_manager/manager_accounts_assets/accounts_seat_gap_report` (`page.tsx` → `ManagerAccountsSeatGapReportMain.tsx` → `ManagerAccountsSeatGapReportPage.tsx`).
- Views & dialogs: Header (Print, Refresh, Local CSV, Server CSV), Time Horizon Bar (All/Today/This Week/This Month/Custom), KPI Cards, Shift/Status/Floor/Search Toolbar, Responsive Table (desktop table + mobile card-stack), Seat Details Modal, Lead Retargeting Modal (masked phone selectors + honest WhatsApp draft copy/open), Section Error Boundaries, Empty State, Loading Skeleton, Route Error Boundary, Not Found.

## 3. Navigation Contract
- `config/manager_accounts_seat_gap_report.url_config.ts` exports strictly `MANAGER_ACCOUNTS_SEAT_GAP_REPORT_ROUTES` and `MANAGER_ACCOUNTS_SEAT_GAP_REPORT_API` (`as const`).
- Filter state syncs to URL query params (`horizon`, `start`, `end`, `shift`, `status`, `floor`, `q`).

## 4. API Contract (1:1 Backend Owner Verified)
Controller prefix: `api/v1/manager/accounts/seat-gap-report` (`@Roles(MANAGER, BRANCH_MANAGER, ADMIN)`).
- `GET /api/v1/manager/accounts/seat-gap-report` (`limit<=100`, `page?`, `branchId?`) — `fetchManagerSeatGapReport`
- `GET /api/v1/manager/accounts/seat-gap-report/matching-leads` (`limit<=100`, `branchId?`) — `fetchManagerSeatGapEnquiries`
- `GET /api/v1/manager/accounts/seat-gap-report/export-csv` (`branchId?`) — `exportManagerSeatGapReport`
- `PATCH /api/v1/manager/accounts/seat-gap-report/:id/status` (`ParseUUIDPipe('4')`, `Idempotency-Key`, `{ status: 'vacant' | 'maintenance' }`) — `updateManagerSeatGapStatus`

## 5. Query Key Registry
- `api/manager_accounts_seat_gap_report.query_keys.ts` provides `scopedAll`, `scopedList`, `scopedEnquiries` keyed by `{ tenantId, branchId, userId }`, retaining legacy `list`/`enquiries`.

## 6. Mutation Inventory
- `updateManagerSeatGapStatus` (PATCH + UUIDv4 `Idempotency-Key`, retry-safe ref, no optimistic state flip, invalidates `scopedAll`).
- `exportManagerSeatGapReport` (server CSV download with sanitized filename).

## 7. Permissions and Role Rules
- Backend enforces `JwtAuthGuard`, `RolesGuard`, `@Roles(MANAGER, BRANCH_MANAGER, ADMIN)`. Live enforcement is `BACKEND_ENFORCEMENT_REQUIRED_NOT_VERIFIABLE_FROM_FRONTEND`.

## 8. State Ownership
- Server state: TanStack Query v5 (`isPending`, session-scoped keys, no cross-tenant `placeholderData`).
- Transient UI state: URL-synced filter hook (`useManagerAccountsSeatGapReportFilters`) + 300ms debounce hook (`useManagerAccountsSeatGapReportDebounce`).

## 9. Offline and Reconnect Behavior
- Errors render localized alert banners with Retry; no fake/demo rows substituted on failure.

## 10. Security and PII Rules
- Student lead phone numbers masked in selector cards (`maskSeatGapPhone`).
- Hardcoded `*Central Study Hub*` demo brand removed from WhatsApp offer template.
- CSV formula injection escape fixed (`"'=..."` inside quotes).
- Fake bulk-broadcast toast fixed to honestly indicate offer draft copy (no automated bulk send backend endpoint).
- Raw `err.message`/stack traces never shown (`resolveSeatGapErrorMessage`).

## 11. Accessibility Requirements
- `useManagerAccountsSeatGapReportDialogA11y` (Tab trap, Escape, focus restore) + `useModalScrollLock` on both modals.
- `min-h-11` (44px) touch targets, `size={18} strokeWidth={2}` icons, `aria-pressed` pills, `aria-sort` headers, `role="status"` empty state, `role="alert"` error banners.

## 12. Background Tasks
- None (only 300ms debounce timer and copy indicator timeout with cleanup).

## 13. Feature Flags
- None required.

## 14. Cache Invalidation
- Status PATCH invalidates `MANAGER_ACCOUNTS_SEAT_GAP_REPORT_QUERY_KEYS.scopedAll(sessionScope)` after server success.

## 15. Migration and Rollback
- Single cohesive submodule under `manager_accounts_assets/accounts_seat_gap_report/`. No backend changes.

## 16. Test Coverage Map
- `ManagerAccountsSeatGapReportApiContract.test.ts` (Zod validation, `limit<=100`, real `ApiResponseError` catch, null normalization, PATCH idempotency).
- `ManagerAccountsSeatGapReportHelpers.test.ts` (CSV formula-escape fix, phone mask, no demo brand, date window, safe error resolver).
- `ManagerAccountsSeatGapReportPage.test.tsx` (populated, status toggle PATCH, server CSV export, empty state, 500 error + retry, Hindi render).
- Existing retained: `RetargetModal.test.tsx`, `DemoRepository.test.ts`, `Formatting.test.ts`, `QueryKeys.test.ts`, `RouteQueryPropagation.test.ts`.

## 17. Architecture Exceptions
- Role-level `manager_accounts_assets/` merges `accounts_*` and `assets_*` (outside single-submodule scope).
- `http-status-codes` package absent in host; named `MANAGER_SEAT_GAP_HTTP_STATUS` constants used without package install.

## 18. Known Contract Gaps
- Automated bulk WhatsApp broadcast endpoint does not exist in backend; UI copies draft honestly instead of faking delivery.
- Live runtime E2E/visual checks waived by user (`DEFERRED_TO_HOST_RUNTIME`).
- Host `src/lib/api.ts` transport gaps (cookie credentials, CSRF, `Accept-Language`) logged read-only.

## 19. 5-Gate Architecture Sizing Review
- (a) Independent route `/frontend_manager/manager_accounts_assets/accounts_seat_gap_report`: PASS.
- (b) Independent state/lifecycle: PASS.
- (c) Cohesive single seat-gap reporting workflow: PASS.
- (d) Standalone testable with `ManagerAccountsSeatGapReportHarness` + `contracts/host-stubs.d.ts`: PASS.
- (e) 1:1 backend controller ownership (`accounting-seat-gap-report`): PASS.

## 20. Standalone Run, Mock & Test Harness
- `mocks/scenarios/manager_accounts_seat_gap_report.scenarios.ts` provides `ACTIVE_RECORDS`, `EMPTY_DATA`, `SERVER_500_ERROR`, `NETWORK_TIMEOUT`, `UNAUTHORIZED_401`.
- `tests/harness/ManagerAccountsSeatGapReportHarness.tsx` supports `locale="en" | "hi"`.
- Run: `npx vitest run "src/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/tests"`.

## 21. Module Portability & Host Integration Guide
- Import prefix: `@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/`.
- Approved host contracts (`contracts/host-stubs.d.ts`): `@/lib/api`, `@/lib/auth`, `@/lib/logger`, `@/lib/socket`, `@/lib/display_value`, `@/lib/useModalScrollLock`, `@/lib/errorMonitoring` (7/7 limit).
- Locale namespace: `manager.manager_seat_gap_report` (synced into `src/lib/locales/manager_merged_{en,hi}.json`).

## 22. Deliverables & Version History
- v2.1 (2026-12-21): Deleted standalone `ManagerAccountsSeatGapReportStyles.css` and migrated all `sgr-*` classes to Tailwind semantic tokens; fixed `getCurrentUser('manager')` and stopped falling back `branchId` to `libraryId`; added `matchesShiftBucket()` for real DB shift names (`Morning Shift`, `Night Shift E2E`); mapped `ACCOUNTING.SEAT_GAP.*` & `IDEMPOTENCY.*` error codes with EN/HI parity (`282=282`); surfaced loading/error/retry state for retarget leads and non-blocking main error banner; switched FE date horizon & CSV filename to local calendar dates.
- v2 (2026-12-19): Replaced copy-pasted expense constants, fixed CSV formula-escape bug, fixed `ApiResponseError` catch & `host-stubs.d.ts` 1:1 parity, masked lead phone PII, removed demo brand `Central Study Hub`, fixed fake broadcast toast, added session-scoped query keys, URL filter sync + 300ms debounce, server CSV export, mobile card-stack table, section Error Boundaries, dialog a11y + scroll lock, full EN/HI i18n parity, and regression tests.

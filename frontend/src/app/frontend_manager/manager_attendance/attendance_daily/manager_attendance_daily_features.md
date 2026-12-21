---
feature: "manager_attendance_daily"
owner_role: "manager"
module_version: 2.1
api_contract_source: "backend/src/backend-manager/manager-modules/manager-attendance/attendance-daily"
last_verified_date: "2026-12-21"
last_verified_commit: "local-audit-unit-7"
documentation_status: "current"
portability_score: "STANDALONE_TSC_AND_VITEST_VERIFIED"
---
# manager_attendance_daily — Feature Contract

## 1. Scope and Non-Scope

Canonical route: `/frontend_manager/manager_attendance/attendance_daily`.
Manages daily member attendance roster marking, check-in/out times, overstay alerts, floor turnover verification queue, print, client CSV, and official server CSV export.
Non-scope: backend edits (read-only) and sibling business imports.

## 2. Screen Inventory

- Header Banner (Sync Turnstiles, Client CSV, Server CSV, Print / PDF)
- Tabs (`roster`, `monthly_history` link, `turnover` queue with badge count)
- Toolbar (Today/Yesterday/date picker, 300ms debounced search, shift filter, status counters, CSV export)
- KPI Strip (5 cards: Total, Present, Absent, Late, Overstay Alerts)
- Roster List (`StudentRow` with status toggle, time inputs, overstay clear button, consecutive-absent notice trigger, Monthly History link) + Pagination
- Floor Turnover Queue (Checkout inspection & overstay action cards)
- Save Bar (marked count + `Save Attendance` bulk-mark button)

## 3. Navigation Contract

`config/manager_attendance_daily.url_config.ts` exports `MANAGER_ATTENDANCE_DAILY_ROUTES` and `MANAGER_ATTENDANCE_DAILY_API` as `const`.

## 4. API Contract

Controller prefix: `api/v1/manager/attendance/daily` (`@Roles(MANAGER, BRANCH_MANAGER, ADMIN)`):
- `GET /` (`branchId?`, `date?`, `shiftId?`, `status?`, `format?`, `page?`, `limit<=100`)
- `GET /export-csv` → `{ filename, csv, count }`
- `POST /mark` (`Idempotency-Key` UUIDv4 required)
- `POST /bulk-mark` (`Idempotency-Key` UUIDv4 required, `ArrayMaxSize(200)`)

## 5. Query Key Registry

`api/manager_attendance_daily.query_keys.ts` isolates queries by `{ tenantId, branchId, userId, date }` from `getCurrentUser('manager')`.

## 6. Mutation Inventory

- `evictOverstay` / `updateTurnoverRecord` (`POST /mark`, pure UUIDv4 via `{ keyTag, key }` ref)
- `saveAttendance` (`POST /bulk-mark`, pure UUIDv4 via ref, clamped to backend `ArrayMaxSize(200)`)
- `exportServerCsv` (`GET /export-csv`, safe filename sanitization + BOM CSV download)

## 7. Permissions and Role Rules

Server enforces `@Roles(MANAGER, BRANCH_MANAGER, ADMIN)` and `@ManagerTenantId()`. UI surfaces safe localized messages on 401/403.

## 8. State Ownership

Server data owned by TanStack Query v5 (`useData`, `useMutations`, `useExport`). Draft status/time toggles update query cache cleanly until bulk save. Zero `keepPreviousData`.

## 9. Offline and Reconnect Behavior

Safe localized error banner with Retry action; zero fake/mock fallback records in production.

## 10. Security and PII Rules

- No raw `error.message` or SQL leaks in UI/toasts.
- CSV formula injection neutralized (`'=...`) inside quotes; server filenames sanitized.
- Honest notice on `handleSendAlert` directing to Absentee Report (no fake parent dispatch toast).
- Pure UUIDv4 `Idempotency-Key` on all writes.
- Host note (read-only): `src/lib/api.ts` omits `credentials: 'include'`, `X-CSRF-Token`, auto `Accept-Language`.

## 11. Accessibility Requirements

`role="tablist"`, `role="tab"`, `aria-selected`, `aria-pressed`, `min-h-11` (44px) touch targets, `focus-visible:ring-border-focus`, Lucide icons instead of emojis.

## 12. Background Tasks

None. Synchronous user-triggered requests and mutations only.

## 13. Localization Contract

Namespace: `manager.manager_attendance` (`ui` + `errors`) synced to `src/lib/locales/manager_merged_{en,hi}.json` with 100% EN/HI key parity.

## 14. Error Boundaries and Recovery

Route `error.tsx` logs via `@/lib/logger` and reports via `@/lib/errorMonitoring`. Section-level `ManagerAttendanceDailySectionErrorBoundary` isolates Toolbar, KPIs, Table, and Turnover Queue.

## 15. Performance and Responsive Design

300ms search debounce, lightweight Lucide `Loader2` (removed `ManagerLoader`), responsive flex/grid layout, valid Tailwind v3 CSS.

## 16. Theme and Token Contract

Standalone module CSS removed completely (`components/manager_attendance_daily_styles/` deleted); `layout.tsx`, `ManagerAttendanceDailyKpis.tsx`, and `ManagerAttendanceDailyStudentRow.tsx` migrated to native Tailwind v3 semantic token classes with zero hex/rgba/`theme(--color-...)` calls.

## 17. Test Coverage

7 suites: `ApiContract`, `DemoRepository`, `Helpers`, `OverstayAlert` (incl. `0m` regression), `Page` (EN/HI, safe 500 error, pure UUIDv4 `Idempotency-Key`), `QueryKeys`.

## 18. Known Verified Gaps / Read-Only Notes

- Live backend/browser runtime verification waived by user (`DEFERRED_TO_HOST_RUNTIME`).
- `http-status-codes` not installed in host `package.json`; named constants used locally.

## 19. Change Log (Unit 7 Audit)

- **v2.1 (2026-12-21 re-audit):**
  - Removed standalone CSS directory (`ManagerAttendanceDailyManager_attendance.css`) & migrated all custom classes to native Tailwind v3 semantic tokens.
  - Aligned `LEAVE_REASON_MAX: 500 → 255` (matching BE DTO & live PG `varchar(255)`).
  - Removed `?? sessionUser?.libraryId` fallback from `branchId` in `useManagerAttendanceDailyData.ts`.
  - Added `BAD_REQUEST: 400` and mapped `ATTENDANCE.DAILY.*` + `IDEMPOTENCY.*` error codes in `ManagerAttendanceDailyErrorHelpers.ts`.
  - Fingerprinted `saveKeyRef` (`JSON.stringify(chunk)`) and `markKeyRef` (`JSON.stringify({ ...vars, date })`) in `useManagerAttendanceDailyMutations.ts`.
  - Added `formatDailyLocalIsoDate()` for local calendar ISO dates in CSV filename and `ManagerAttendanceDailyPage.tsx`; relaxed shift filter matching to case-insensitive `.includes()`; made error banner non-blocking.
  - Expanded `ManagerAttendanceDailyHelpers.test.ts` with `LEAVE_REASON_MAX`, leading-space CSV formula, local date, domain/idempotency error codes, and HTTP `400`.
- **v2 (2026-12-19):**
  - Removed `ManagerLoader` import → Lucide `Loader2`.
  - Replaced broken 923L Tailwind v4 CSS with clean Tailwind v3 semantic CSS.
  - Added `exportManagerDailyAttendanceCsv` + **Server CSV** button, `ApiResponseError` catch, `ArrayMaxSize(200)` guard, session/tenant scoping, removed `keepPreviousData`, removed raw `err.message` leaks, removed fake `90m` / `14:00 (2:00 PM)` / `'Unassigned'` / `'Student'` / `'Morning'` defaults, replaced fake absentee alert toast with honest Absentee Report guidance, added `SectionErrorBoundary` & 300ms debounce, synced EN/HI parity, and updated `host-stubs.d.ts`.

## 20. Standalone Harness

`tests/harness/ManagerAttendanceDailyHarness.tsx` supports `locale="en" | "hi"` with isolated `QueryClientProvider`.

## 21. Portability

`contracts/host-stubs.d.ts` declares exactly 7 approved host contracts with 1:1 host signature parity.

## 22. Deliverables

Source-verified components, hooks, API client, schemas, types, constants, utils, EN/HI locales, 5 canonical MSW scenarios, test suites, standalone `tsconfig.u7.json`, and updated doc trio.

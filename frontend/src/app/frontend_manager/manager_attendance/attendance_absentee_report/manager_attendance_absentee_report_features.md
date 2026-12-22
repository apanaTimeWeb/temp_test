---
feature: "manager_attendance_absentee_report"
owner_role: "manager"
module_version: 2.1
api_contract_source: "backend/src/backend-manager/manager-modules/manager-attendance/attendance-absentee-report"
last_verified_date: "2026-12-21"
last_verified_commit: "local-audit-unit-6"
documentation_status: "current"
portability_score: "STANDALONE_TSC_AND_VITEST_VERIFIED"
---
# manager_attendance_absentee_report — Feature Contract

## 1. Scope and Non-Scope

Canonical route: `/frontend_manager/manager_attendance/attendance_absentee_report`.
Tracks consecutive absent members, risk tiers, excused leave approvals, WhatsApp click-to-chat alerts, print, client CSV, and official server CSV export.
Non-scope: backend source modifications (read-only) and sibling submodule imports.

## 2. Screen Inventory

- Header (Print, Client CSV, Server CSV, Bulk WhatsApp queue)
- Time Horizon Bar (`all`, `today`, `this_week`, `this_month`, `custom`)
- KPI Strip (5 cards: Total, Critical 7+d, Moderate 3–6d, On Leave, Parents Notified)
- Toolbar (shift, alert status, leave status, threshold, 300ms debounced search, reset)
- Responsive Native Table (desktop sticky `thead z-10` + mobile `md:hidden` card stack, sort, pagination)
- Dialogs: `DetailsModal` (masked phone PII, leave approval form, print, WhatsApp notice), `BulkWhatsAppModal` (templates, progress, click-to-chat queue, masked phone PII)

## 3. Navigation Contract

`config/manager_attendance_absentee_report.url_config.ts` exports `MANAGER_ATTENDANCE_ABSENTEE_REPORT_ROUTES` and `MANAGER_ATTENDANCE_ABSENTEE_REPORT_API` as `const`.

## 4. API Contract

Controller prefix: `api/v1/manager/attendance/absentee-report` (`@Roles(MANAGER, BRANCH_MANAGER, ADMIN)`):
- `GET /` (`branchId?`, `minDays? 1..365`, `format?`, `page?`, `limit<=100`)
- `GET /export-csv` → `{ filename, csv, count }`
- `POST /send-alerts` (`Idempotency-Key` UUIDv4 required)
- `POST /:memberId/notify-parent` (`ParseUUIDPipe('4')`, `Idempotency-Key` UUIDv4 required, `message?<=500`)
- `PATCH /:memberId/excused-leave` (`ParseUUIDPipe('4')`, `Idempotency-Key` UUIDv4 required, `excused`, `leaveReason?<=255`, `leaveDuration?<=64`)

## 5. Query Key Registry

`api/manager_attendance_absentee_report.query_keys.ts` isolates queries by `{ tenantId, branchId, userId }` from `getCurrentUser('manager')`.

## 6. Mutation Inventory

- `notifyParent` (`POST /:memberId/notify-parent`, pure UUIDv4 via `{ tag, key }` ref)
- `dispatchBulkAlerts` (`POST /send-alerts`, pure UUIDv4 via ref)
- `markExcused` / `revokeExcused` (`PATCH /:memberId/excused-leave`, pure UUIDv4 via `{ tag, key }` ref)
- `exportServerCsv` (`GET /export-csv`, safe filename sanitization + BOM CSV download)

## 7. Permissions and Role Rules

Server enforces `@Roles(MANAGER, BRANCH_MANAGER, ADMIN)` and `@ManagerTenantId()`. UI surfaces safe localized messages for 401/403.

## 8. State Ownership

- Server data: TanStack Query v5 (`useData`, `useMutations`, `useExport`). No `keepPreviousData`.
- UI/URL filters: `useFilters` synced to URL search params + `useDebounce` (300ms).

## 9. Offline and Reconnect Behavior

Safe localized error banner with Retry action; zero fake/mock fallback records in production.

## 10. Security and PII Rules

- Parent phone digits masked in table, cards, modals, and toasts via `maskAbsenteePhone()`.
- WhatsApp click-to-chat URLs validated via `buildSafeWhatsAppUrl()` (`noopener,noreferrer`).
- CSV formula injection neutralized (`'=...`) inside quotes; server filenames sanitized.
- Pure UUIDv4 `Idempotency-Key` on all writes.
- Host note (read-only): `src/lib/api.ts` omits `credentials: 'include'`, `X-CSRF-Token`, auto `Accept-Language`.

## 11. Accessibility Requirements

Dialogs use `role="dialog"`, `aria-modal="true"`, `useModalScrollLock`, Tab focus trap, Escape close, focus restoration, and `min-h-11` (44px) touch targets.

## 12. Background Tasks

None. Synchronous user-triggered queries and mutations only.

## 13. Localization Contract

Namespace: `manager.manager_absentee_report` (`ui` + `errors`) synced to `src/lib/locales/manager_merged_{en,hi}.json` with 100% EN/HI key parity.

## 14. Error Boundaries and Recovery

Route `error.tsx` logs via `@/lib/logger` and reports via `@/lib/errorMonitoring`. Section-level `ManagerAttendanceAbsenteeSectionErrorBoundary` isolates KPIs, Toolbar, and Table.

## 15. Performance and Responsive Design

300ms search debounce, mobile card-stack table (`md:hidden`), sticky desktop header (`z-10`), zero Tailwind v4 `theme()` incompatibilities.

## 16. Theme and Token Contract

Standalone module CSS removed completely (`components/manager_attendance_absentee_report_styles/` deleted); components migrated to native Tailwind v3 semantic token classes with zero `mgr-absentee-*` references, zero hex/rgba, and zero `theme(--color-...)` calls.

## 17. Test Coverage

9 suites: `ApiContract`, `DateFormatting`, `DemoRepository`, `DisplayValue`, `ExcusedLeave`, `Helpers` (CSV formula, phone mask, error keys), `Page` (EN/HI, masked PII, safe 500 error, pure UUIDv4 `Idempotency-Key`), `QueryKeys`.

## 18. Known Verified Gaps / Read-Only Notes

- Live backend/browser runtime verification waived by user (`DEFERRED_TO_HOST_RUNTIME`).
- `http-status-codes` not installed in host `package.json`; named constants used locally.

## 19. Change Log (Unit 6 Audit)

- **v2.1 (2026-12-21 re-audit):**
  - Removed standalone CSS directory & migrated all `mgr-absentee-*` classes to native Tailwind semantic tokens.
  - Mapped `ATTENDANCE.ABSENTEE.*`, `IDEMPOTENCY.*`, and HTTP `400` in `ManagerAttendanceAbsenteeReportErrorHelpers.ts`.
  - Removed `?? sessionUser?.libraryId` fallback from `branchId` in `useManagerAttendanceAbsenteeReportData.ts`.
  - Fingerprinted `bulkKeyRef` (`{ tag, key }`) and `excusedKeyRef` (`JSON.stringify({ memberId, excused, reason, duration })`) in `useManagerAttendanceAbsenteeMutations.ts`.
  - Added `formatAbsenteeLocalIsoDate()` for local calendar dates in CSV filename and `timeFilteredRows`; relaxed shift filter matching to case-insensitive `.includes()` for real DB shift names (`Morning Shift`); switched error banner to non-blocking.
  - Expanded `ManagerAttendanceAbsenteeReportHelpers.test.ts` with leading-whitespace CSV formula, local date, domain/idempotency error code, and HTTP `400` assertions.
- **v2 (2026-12-19):**
  - Fixed P0 composite `Idempotency-Key` bug (`${targetId}:${uuid}` / `${opTag}:${uuid}` → pure UUIDv4).
  - Fixed CSV formula-escape bug, `ApiResponseError` catch, unused `GET /export-csv` (wired **Server CSV**), session scoping + removed `keepPreviousData`, raw error leaks, phone PII masking, hardcoded `'Central Library'` brand, dialog a11y + scroll lock, mobile card-stack, EN/HI parity, and `not-found.tsx`/`error.tsx` recovery.

## 20. Standalone Harness

`tests/harness/ManagerAttendanceAbsenteeReportHarness.tsx` supports `locale="en" | "hi"` with isolated `QueryClientProvider`.

## 21. Portability

`contracts/host-stubs.d.ts` declares exactly 7 approved host contracts with 1:1 host signature parity.

## 22. Deliverables

Source-verified components, hooks, API client, schemas, types, constants, utils, EN/HI locales, 5 canonical MSW scenarios, 9 test suites, standalone `tsconfig.u6.json`, and updated doc trio.

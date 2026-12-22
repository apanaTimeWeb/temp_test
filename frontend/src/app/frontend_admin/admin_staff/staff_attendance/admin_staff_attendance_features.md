---
feature: "admin_staff_attendance"
owner_role: "admin"
module_version: 2
api_contract_source: "nestjs-backend-controllers"
last_verified_date: "2026-12-20"
documentation_status: "current"
verification_scope: "static-audit, vitest, repo-contracts-parity, isolated-standalone-tsc (runtime DEFERRED_TO_HOST_RUNTIME)"
---

# Staff Attendance — Autonomous Submodule Specification

## 1. Scope and Inventory
- Owner: `frontend_admin/admin_staff/staff_attendance`
- Canonical route: `/admin/admin_staff/staff_attendance`
- Total files: **34** (business-category files: **17**, target 5–20 compliant)
  - `components/` (7): `AdminStaffAttendanceLeavesSection.tsx`, `AdminStaffAttendanceLogTable.tsx`, `AdminStaffAttendanceMain.tsx`, `AdminStaffAttendanceMarkModal.tsx`, `AdminStaffAttendanceOverviewSection.tsx`, `AdminStaffAttendancePage.tsx`, `AdminStaffAttendanceRosterSection.tsx`
  - `hooks/` (2): `useAdminStaffAttendance.ts`, `useAdminStaffAttendanceData.ts`
  - `api/` (2): `admin_staff_attendance.api.ts`, `admin_staff_attendance.query_keys.ts`
  - `schemas/` (1): `AdminStaffAttendanceSchema.ts`
  - `types/` (1): `AdminStaffAttendanceTypes.ts`
  - `constants/` (1): `admin_staff_attendance.constants.ts`
  - `utils/` (3): `adminStaffAttendanceExports.ts`, `adminStaffAttendanceNormalizers.ts`, `resolveAdminStaffAttendanceErrorMessage.ts`
  - Route/boundary & config: `page.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx`, `config/admin_staff_attendance.url_config.ts`, `contracts/host-stubs.d.ts`
  - Locales, mocks, tests & docs: flat `locales/admin_staff_attendance_{en,hi}.json`, `mocks/fixtures/admin_staff_attendance.fixtures.ts`, `tests/AdminStaffAttendance{Enhancements,Integration,MusterRoll,RegressionSuite}.test.*`, `tests/harness/*`, 3 doc `.md` files.

## 2. Navigation Contract
- Canonical UI route: `/admin/admin_staff/staff_attendance`
- Route config: `config/admin_staff_attendance.url_config.ts` (`ADMIN_STAFF_ATTENDANCE_ROUTES.INDEX`, literal path with zero cross-module `ADMIN_ROUTES` import).
- URL-synced query state: `tab` (`logs|roster|leaves`), `shift`, `status`, `q`.

## 3. Verified Backend API Contract
Read-only NestJS backend owners:
- `backend/src/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-controllers/admin-staff-attendance-query.controller.ts`
- `backend/src/backend-admin/admin-modules/admin-staff/staff-attendance/attendance-controllers/admin-staff-attendance-command.controller.ts`
- Auth & Roles: `JwtAuthGuard`, `RolesGuard`, `@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)`, tenant header `x-library-id`.

Frontend API endpoints (`ADMIN_STAFF_ATTENDANCE_API`, via `@/lib/api` `apiFetch` + `createIdempotencyKey`):
- `GET /api/v1/admin/staff_attendance` (daily attendance logs)
- `GET /api/v1/admin/staff_attendance/roster` (weekly shift roster slots)
- `GET /api/v1/admin/staff_attendance/leaves` (staff leave requests)
- `POST /api/v1/admin/staff_attendance` (mark attendance, idempotency key sent)
- `POST /api/v1/admin/staff_attendance/regularize` (regularize entry, idempotency key sent)
- `PATCH /api/v1/admin/staff_attendance/leaves/:id/decision` (approve/reject leave, idempotency key sent)
- Note: backend also exposes `POST /roster` and `POST /leaves` for shift/leave creation.

## 4. Query Keys & State Ownership
- Registry: `api/admin_staff_attendance.query_keys.ts` (`ADMIN_STAFF_ATTENDANCE_QUERY_KEYS`, `buildStaffAttendanceScopeKey`).
- Scope includes `role`, `libraryId`, `branchId`, `userId` (`getCurrentUser('admin')`).
- Replaced unconditional `keepPreviousData` across all 3 queries (`logs`, `roster`, `leaves`) with `prevScopeRef`-gated `placeholderData`.
- `regularizeRecord` and `decideLeave` carry `isPending` double-submit guards, retain per-intent idempotency keys, and route all errors through `resolveAdminStaffAttendanceErrorMessage`.

## 5. Error Boundary, Loading, Error & Not-Found
- `AdminStaffAttendanceMain.tsx` wraps `AdminStaffAttendancePage` inside `AdminErrorBoundary`.
- `loading.tsx` renders a structural KPI + row skeleton preserving `ADMIN_NAVIGATION.LOADING_PAGE`.
- `error.tsx` now invokes `reportAdminError` and uses valid Tailwind v3 tokens (`border-danger`, `focus-visible:ring-border-focus`).
- `not-found.tsx` links to module-owned `ADMIN_STAFF_ATTENDANCE_ROUTES.INDEX`.

## 6. Security, Exports, i18n & Known Caveats
- All 3 raw error leaks (`AdminStaffAttendancePage.tsx:138`, `useAdminStaffAttendanceData.ts:157,169`) and hardcoded English leave/regularize toasts are fixed.
- CSV & Excel exports (`adminStaffAttendanceExports.ts`) neutralize formula injection and escape 5 HTML entities (`escapeAttendanceCsvCell` / `escapeAttendanceExcelCell`).
- Documented caveats: 4 standalone print/Excel CSS hex lines + 1 escaped `printWindow.document.write(...)` call (`noopener,noreferrer`, `opener = null`); 2 sanitized `error.message` reads strictly inside `resolveAdminStaffAttendanceErrorMessage.ts`.
- Locale parity: `ADMIN_STAFF_ATTENDANCE` has 97 EN / 97 HI keys synced to `frontend/src/lib/locales/admin_merged_{en,hi}.json` (+6 new keys).

## 7. Verification Scope
- Static audit, Vitest, repo-wide `repo-contracts-parity.test.ts`, and isolated strict `tsc` (`noUncheckedIndexedAccess: true`).
- Runtime server/browser/7-viewport visual/zoom/Web Vitals checks: `DEFERRED_TO_HOST_RUNTIME`.

## 8. Unit 32 Audit Fixes (2026-12-20)
- **Strict Rule 11 fix**: moved `ADMIN_STAFF_SHIFTS` and `ATTENDANCE_STATUS_VARIANTS` out of `config/admin_staff_attendance.url_config.ts` into `constants/admin_staff_attendance.constants.ts` (so `url_config.ts` exports strictly `_ROUTES` and `_API`). Corrected status variant border tokens to canonical Tailwind v3 tokens (`border-success`, `border-warning`, `border-danger`, `border-info`).
- Replaced hardcoded HTTP status literals `200..500` in `constants/admin_staff_attendance.constants.ts` with `StatusCodes` (`http-status-codes`).
- Added `toAttendanceApiError()` and `toLocalCalendarIsoDate()` in `utils/resolveAdminStaffAttendanceErrorMessage.ts`; replaced all 5 raw `new Error(res.message)` throws in `useAdminStaffAttendanceData.ts` and both UTC `.toISOString().slice(0, 10)` calls (`useAdminStaffAttendance.ts`, `useAdminStaffAttendanceData.ts`).
- Upgraded `regularizeKeyRef` and `leaveKeyRef` in `useAdminStaffAttendanceData.ts` to fingerprinted `{ sig, key }` slots.
- Fixed Tailwind tokens in `AdminStaffAttendanceRosterSection.tsx` (`py-0.2` → `py-0.5`, `max-w-[120px]` → `max-w-32`) and `error.tsx` (`min-h-[300px]` → `min-h-72`).
- Open `⚠️` notes: `not-found.tsx` keeps `min-h-[60vh]` viewport height utility; `<Toaster />` inside `AdminStaffAttendancePage.tsx` and raw `sonner` imports await shared `frontend/src/lib/toast.ts`; `AdminStaffAttendanceRosterSection.tsx` keeps minor inline English text and sibling re-export; Devanagari retained in `locales/admin_staff_attendance_hi.json`; host runtime/CI gates (ports 3000/4000, Redis/BullMQ, E2E tokens, SAST/SCA/`gitleaks`/`eslint`) remain pending.

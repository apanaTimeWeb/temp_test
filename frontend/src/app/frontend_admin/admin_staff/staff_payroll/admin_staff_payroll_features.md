---
feature: "admin_staff_payroll"
owner_role: "admin"
module_version: 2
api_contract_source: "nestjs-backend-controllers"
last_verified_date: "2026-12-26"
documentation_status: "current"
verification_scope: "static-audit, vitest, repo-contracts-parity, isolated-standalone-tsc (runtime DEFERRED_TO_HOST_RUNTIME)"
---

# Staff Payroll — Autonomous Submodule Specification

## 1. Scope and Inventory
- Owner: `frontend_admin/admin_staff/staff_payroll`
- Canonical route: `/admin/admin_staff/staff_payroll`
- Total files: **33** (business-category files: **17**, target 5–20 compliant)
  - `components/` (6): `AdminStaffPayrollDisburseConfirmModal.tsx`, `AdminStaffPayrollKpiOverview.tsx`, `AdminStaffPayrollMain.tsx`, `AdminStaffPayrollPage.tsx`, `AdminStaffPayrollSalarySlipModal.tsx`, `AdminStaffPayrollTable.tsx`
  - `hooks/` (2): `useAdminStaffPayroll.ts`, `useAdminStaffPayrollData.ts`
  - `api/` (2): `admin_staff_payroll.api.ts`, `admin_staff_payroll.query_keys.ts`
  - `schemas/` (1): `AdminStaffPayrollSchema.ts`
  - `types/` (1): `AdminStaffPayrollTypes.ts`
  - `constants/` (1): `admin_staff_payroll.constants.ts`
  - `utils/` (4): `adminStaffPayrollExports.ts`, `adminStaffPayrollNormalizer.ts`, `formatAdminStaffPayrollCurrency.ts`, `resolveAdminStaffPayrollErrorMessage.ts`
  - Route/boundary & config: `page.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx`, `config/admin_staff_payroll.url_config.ts`, `contracts/host-stubs.d.ts`
  - Locales, mocks, tests & docs: flat `locales/admin_staff_payroll_{en,hi}.json`, `mocks/fixtures/admin_staff_payroll.fixtures.ts`, `tests/AdminStaffPayroll{DisburseControls,Enhancements,RegressionSuite}.test.*`, `tests/harness/*`, 3 doc `.md` files.

## 2. Navigation Contract
- Canonical UI route: `/admin/admin_staff/staff_payroll`
- Route config: `config/admin_staff_payroll.url_config.ts` (`ADMIN_STAFF_PAYROLL_ROUTES.INDEX`, literal path with zero cross-module `ADMIN_ROUTES` import).
- URL-synced filter state: `month`, `status`, `q`.

## 3. Verified Backend API Contract
Read-only NestJS backend owners:
- `backend/src/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-controllers/admin-staff-payroll-query.controller.ts`
- `backend/src/backend-admin/admin-modules/admin-staff/staff-payroll/payroll-controllers/admin-staff-payroll-command.controller.ts`
- Auth & Roles: `JwtAuthGuard`, `RolesGuard`, `@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)`, tenant header `x-library-id`.

Frontend API endpoints (`ADMIN_STAFF_PAYROLL_API`, via `@/lib/api` `apiFetch` + `createIdempotencyKey`):
- `GET /api/v1/admin/staff_payroll` (monthly payroll entries, normalized from integer minor units to rupees)
- `GET /api/v1/admin/staff_payroll/:id/slip` (salary slip details)
- `POST /api/v1/admin/staff_payroll/disburse` (authoritative disbursement, per-intent `Idempotency-Key`, no optimistic success)
- Note: backend also exposes `POST /api/v1/admin/staff_payroll` for creating monthly payroll entries.

## 4. Query Keys & State Ownership
- Registry: `api/admin_staff_payroll.query_keys.ts` (`ADMIN_STAFF_PAYROLL_QUERY_KEYS`, `buildStaffPayrollScopeKey`).
- Scope includes `role`, `libraryId`, `branchId`, `userId` (`getCurrentUser('admin')`).
- Replaced unconditional `keepPreviousData` with `prevScopeRef`-gated `placeholderData` to prevent cross-tenant/branch/user financial flash.
- Both `disburseSingle` and `disburseBulk` enforce `isDisbursing` (`isPending`) double-submit guards, retain per-intent idempotency keys across retries, and sanitize all errors via `resolveAdminStaffPayrollErrorMessage`.

## 5. Error Boundary, Loading, Error & Not-Found
- `AdminStaffPayrollMain.tsx` wraps `AdminStaffPayrollPage` inside `AdminErrorBoundary`.
- `loading.tsx` renders a structural KPI + row skeleton preserving `ADMIN_NAVIGATION.LOADING_PAGE`.
- `error.tsx` invokes `reportAdminError` and uses valid Tailwind v3 tokens (`border-danger`, `focus-visible:ring-focus-ring`).
- `not-found.tsx` links to module-owned `ADMIN_STAFF_PAYROLL_ROUTES.INDEX`.

## 6. Security, Exports, i18n & Known Caveats
- All 3 raw `err.message` leaks and raw `payrollQuery.error?.message` return in `useAdminStaffPayrollData.ts` are fixed.
- CSV & Excel exports (`adminStaffPayrollExports.ts`) neutralize formula injection and escape 5 HTML entities (`escapePayrollCsvCell` / `escapePayrollExcelCell`).
- Bank account numbers remain masked (`accountNoMasked`) in UI, exports, and WhatsApp share (`noopener,noreferrer`, `opener = null`).
- Documented caveats: 18 standalone Excel inline CSS hex lines in `utils/adminStaffPayrollExports.ts` (no runtime UI impact); 2 sanitized `error.message` reads strictly inside `resolveAdminStaffPayrollErrorMessage.ts`.
- Locale parity: `ADMIN_STAFF_PAYROLL` has 114 EN / 114 HI keys synced to both namespaced + top-level keys in `frontend/src/lib/locales/admin_merged_{en,hi}.json` (+2 keys: `PAYROLL_ERROR_NETWORK`, `PAYROLL_ERROR_TIMEOUT`).

## 7. Verification Scope
- Static audit, Vitest, repo-wide `repo-contracts-parity.test.ts`, and isolated strict `tsc` (`noUncheckedIndexedAccess: true`).
- Runtime server/browser/7-viewport visual/zoom/Web Vitals checks: `DEFERRED_TO_HOST_RUNTIME`.

## 8. Unit 34 Audit Fixes (2026-12-20)
- **Strict Rule 11 fix**: moved `getDynamicPayrollMonths` and `PAYROLL_MONTHS` out of `config/admin_staff_payroll.url_config.ts` into `constants/admin_staff_payroll.constants.ts` (so `url_config.ts` exports strictly `_ROUTES` and `_API`), and added `encodeURIComponent(id)` to `ADMIN_STAFF_PAYROLL_API.SLIP`.
- Replaced nonexistent `admin-dynamic-width-*` class in `AdminStaffPayrollKpiOverview.tsx` with an accessible inline `<svg>` `progressbar`.
- Replaced hardcoded HTTP status literals `200..500` in `constants/admin_staff_payroll.constants.ts` with `StatusCodes` (`http-status-codes`) and extracted `ADMIN_STAFF_PAYROLL_DEFAULT_CURRENCY` (reused in `formatAdminStaffPayrollCurrency.ts`).
- Added `toPayrollApiError()` and `toLocalCalendarIsoMonth()` in `utils/resolveAdminStaffPayrollErrorMessage.ts`; replaced both raw `new Error(res.message)` throws in `useAdminStaffPayrollData.ts`, upgraded `singleKeyRef` to fingerprinted `{ sig, key }` slot, and replaced UTC month slice in `useAdminStaffPayroll.ts`.
- Replaced arbitrary Tailwind sizes in `AdminStaffPayrollTable.tsx` (`min-w-[190px]` → `min-w-48`, `max-w-[120px]` → `max-w-32`, `max-w-[130px]` → `max-w-36`) and `error.tsx` (`min-h-[300px]` → `min-h-72`).
## 9. Unit 36 Audit Fixes (2026-12-26)
- Hardened `resolveAdminStaffPayrollErrorMessage.ts` with `GATEWAY_TIMEOUT` (`504`), `>= 500` guard, `navigator.onLine === false` offline guard, `RAW_BACKEND_CODE_PATTERN`, and extended PG/ORM keywords; routed raw error reads in `AdminStaffPayrollCreateModal.tsx` and `AdminStaffPayrollSalarySlipModal.tsx` through the sanitizer.
- Converted all physical RTL classes to logical (`text-start`, `text-end`, `me-1`, `start-3`, `ps-8`, `pe-3`, `border-s`, `ps-4`, `ms-auto`) across `AdminStaffPayrollDisburseConfirmModal.tsx`, `AdminStaffPayrollKpiOverview.tsx`, `AdminStaffPayrollSalarySlipModal.tsx`, and `AdminStaffPayrollTable.tsx` (`0` RTL hits).
- Standardized focus ring utility to `focus-visible:ring-focus-ring` / `focus:ring-focus-ring` across 7 files (matching `frontend/tailwind.config.js`).
- Added `@/lib/auth`, `@/lib/toast`, and `@/app/frontend_admin/lib/adminBranchContext` to `contracts/host-stubs.d.ts` (`sonner=0` verified; Excel export now outputs genuine UTF-8 BOM CSV without inline hex CSS).
- Open notes: `AdminStaffPayrollCreateModal.tsx` uses controlled `useState` instead of RHF+Zod (`26`); `FE` file count is `37` (`26` executable source files).

---
feature: "admin_staff_directory"
owner_role: "admin"
module_version: 2
api_contract_source: "nestjs-backend-controllers"
last_verified_date: "2026-12-19"
documentation_status: "current"
verification_scope: "static-audit, vitest, repo-contracts-parity, isolated-standalone-tsc (runtime DEFERRED_TO_HOST_RUNTIME)"
---

# Staff Directory — Autonomous Submodule Specification

## 1. Scope and Inventory
- Owner: `frontend_admin/admin_staff/staff_directory`
- Canonical route: `/admin/admin_staff/staff_directory`
- Total files: **38** (business-category files: **21** — cohesive staff directory, session/audit logs & password reset aggregate; no artificial split)
  - `components/` (10): `AdminStaffDirectoryAuditHistoryView.tsx`, `AdminStaffDirectoryAuditSection.tsx`, `AdminStaffDirectoryAuditSessionsView.tsx`, `AdminStaffDirectoryCreateManagerForm.tsx`, `AdminStaffDirectoryDetailLogsSection.tsx`, `AdminStaffDirectoryKpiGrid.tsx`, `AdminStaffDirectoryMain.tsx`, `AdminStaffDirectoryManagerTable.tsx`, `AdminStaffDirectoryResetPasswordDialog.tsx`, `AdminStaffDirectoryViewSIDEBARNAVIGATIONSection.tsx`
  - `hooks/` (3): `useAdminStaffDirectory.ts`, `useAdminStaffDirectoryAudit.ts`, `useAdminStaffDirectoryUnsavedChangesGuard.ts`
  - `api/` (2): `admin_staff_directory.api.ts`, `admin_staff_directory.query_keys.ts`
  - `schemas/` (1): `AdminStaffDirectorySchema.ts`
  - `types/` (1): `AdminStaffDirectoryComponentTypes.ts`
  - `constants/` (1): `admin_staff_directory.constants.ts`
  - `utils/` (3): `AdminStaffDirectoryDisplayUtils.ts`, `adminStaffDirectoryExports.ts`, `resolveAdminStaffDirectoryErrorMessage.ts`
  - Route/boundary & config: `page.tsx` (preserves `STAFF_DIRECTORY_NOTICE`), `loading.tsx`, `error.tsx`, `not-found.tsx`, `config/admin_staff_directory.url_config.ts`, `contracts/host-stubs.d.ts`
  - Locales, mocks, tests & docs: `locales/admin_staff_directory_{en,hi}.json`, `mocks/scenarios/admin_staff_directory.scenarios.ts`, `tests/AdminStaffDirectory{Enhancements,NonMockRegressionSuite,RosterControls}.test.*`, `tests/harness/*`, 3 doc `.md` files.

## 2. Navigation Contract
- Canonical UI route: `/admin/admin_staff/staff_directory`
- Route config: `config/admin_staff_directory.url_config.ts` (`ADMIN_STAFF_DIRECTORY_ROUTES`, plus `ADMIN_STAFF_DIRECTORY_CANONICAL_ROUTE` consumed by parent `app/frontend_admin/admin_staff/page.tsx`).
- URL-synced tabs: `?view=all|staff|add|active|suspended|deactivated|sessions|history|activity`.

## 3. Verified Backend API Contract
Read-only NestJS backend owners:
- `backend/src/backend-admin/admin-modules/admin-staff/staff-directory/directory-controllers/admin-staff-directory-query.controller.ts`
- `backend/src/backend-admin/admin-modules/admin-staff/staff-directory/directory-controllers/admin-staff-directory-command.controller.ts`
- Auth & Roles: `JwtAuthGuard`, `RolesGuard`, `@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)`, tenant header `x-library-id`.

Frontend API endpoints (`ADMIN_STAFF_DIRECTORY_API`, via `@/lib/api` `apiFetch` + `createIdempotencyKey`):
- `GET /api/v1/admin/staff_users` (list staff/managers)
- `GET /api/v1/admin/staff_users/sessions` (active sessions)
- `GET /api/v1/admin/staff_users/history` (login history)
- `GET /api/v1/admin/staff_users/activity` (audit activity)
- `POST /api/v1/admin/staff_users` (create staff/manager, idempotency key sent)
- `PATCH /api/v1/admin/staff_users/:id` (update status/profile, idempotency key sent)
- `POST /api/v1/admin/staff_users/:id/reset-password` (one-time temp/manual password reset, idempotency key sent)
- `DELETE /api/v1/admin/staff_users/sessions/:sessionId` (revoke session, idempotency key sent)
- `DELETE /api/v1/admin/staff_users/:id` (deactivate & soft-delete staff, idempotency key sent)

## 4. Query Keys & State Ownership
- Registry: `api/admin_staff_directory.query_keys.ts` (`ADMIN_STAFF_DIRECTORY_QUERY_KEYS`, `buildStaffDirectoryScopeKey`).
- Scope now includes `role`, `libraryId`, `branchId`, `userId` (`getCurrentUser('admin')`).
- Replaced unconditional `keepPreviousData` across `useAdminStaffDirectory.ts` and `useAdminStaffDirectoryAudit.ts` with `prevScopeRef`-gated `placeholderData`.
- All 5 mutations (`create`, `update`, `resetPassword`, `delete`, `revokeSession`) carry `isPending` double-submit guards, retain per-intent idempotency keys, and route errors through `resolveAdminStaffDirectoryErrorMessage`.

## 5. Error Boundary, Loading, Error & Not-Found
- `AdminStaffDirectoryMain.tsx` wraps the workspace inside `AdminErrorBoundary` and renders safe `loadErrorMessage`.
- `loading.tsx` renders a structural KPI + nav + row skeleton preserving `ADMIN_NAVIGATION.LOADING_PAGE`.
- `error.tsx` and `not-found.tsx` use valid Tailwind v3 semantic tokens and `ADMIN_STAFF_DIRECTORY_ROUTES.ROOT`.

## 6. Security, Exports, i18n & Known Caveats
- PII masking (`maskAdminStaffDirectoryEmail`, `maskAdminStaffDirectoryPhone`) preserved in collection views.
- CSV & Excel exports (`adminStaffDirectoryExports.ts`) neutralize formula injection and escape 5 HTML entities (`escapeStaffCsvCell` / `escapeStaffExcelCell`).
- Documented caveats: 15 standalone print/appointment-letter/Excel CSS hex lines + 2 escaped `printWindow.document.write(...)` calls (`noopener,noreferrer`, `opener = null`); 2 sanitized `error.message` reads + conflict detector strictly inside `resolveAdminStaffDirectoryErrorMessage.ts`; legacy auto-generated fallback temp password template retained in `handleAddManager` pending product decision if backend auto-gen is desired.
- Locale parity: `ADMIN_STAFF_DIRECTORY` has 242 EN / 242 HI keys synced to `frontend/src/lib/locales/admin_merged_{en,hi}.json` (added `ERROR_NETWORK`, `ERROR_TIMEOUT`, `SESSION_REVOKED_SUCCESS`, `SESSION_REVOKE_ERROR`).

## 7. Verification Scope
- Static audit, Vitest, repo-wide `repo-contracts-parity.test.ts`, and isolated strict `tsc` (`noUncheckedIndexedAccess: true`).
- Runtime server/browser/7-viewport visual/zoom/Web Vitals checks: `DEFERRED_TO_HOST_RUNTIME`.

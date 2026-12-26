---
feature: "admin_lockers_matrix"
owner_role: "admin"
module_version: 1
api_contract_source: "nestjs-source-verified"
last_verified_date: "2026-12-26"
last_verified_commit: "STATIC_AND_UNIT_VERIFIED_RUNTIME_DEFERRED"
documentation_status: "current"
portability_score: "STANDALONE_TSC_PASS"
---

# Lockers Matrix — Autonomous Submodule Specification

## 1. Scope and Non-Scope
- Owner: `frontend/src/app/frontend_admin/admin_lockers/lockers_matrix`
- Backend owner (read-only): `backend/src/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-controllers/admin-lockers-matrix-{query,command}.controller.ts`
- Non-scope: seats, shifts, finance, and other sibling submodules.

## 2. Screen Inventory
- Route entry: `page.tsx` → `components/AdminLockersMatrixMain.tsx` (`AdminErrorBoundary`) → `components/AdminLockersMatrixLockerMatrixPage.tsx`.
- Boundary routes: `loading.tsx` (client structural skeleton), `error.tsx` (localized retry boundary), `not-found.tsx` (localized fallback).
- Business source files (**22 executable files** — cohesive single `admin_lockers` aggregate; no split required):
  - `components/` (10): `AdminLockersMatrixMain.tsx`, `AdminLockersMatrixLockerMatrixPage.tsx`, `AdminLockersMatrixHeader.tsx`, `AdminLockersMatrixLockerMatrixStats.tsx`, `AdminLockersMatrixDisplayViews.tsx`, `AdminLockersMatrixDetailModal.tsx`, `AdminLockersMatrixMemberPreview.tsx`, `AdminLockersMatrixOccupiedPanel.tsx`, `AdminLockersMatrixBulkGenerateModal.tsx`, `AdminLockersMatrixSettingsModal.tsx`.
  - `hooks/` (3): `useAdminLockersMatrixLockerMatrix.ts`, `useAdminLockersMatrixMutations.ts`, `useAdminLockersMatrixInventoryMutations.ts`.
  - `api/` (2): `admin_lockers_matrix.query_keys.ts`, `admin_lockers_matrix_api.ts`.
  - `constants/` (1): `admin_lockers_matrix.constants.ts`.
  - `schemas/` (1): `AdminLockersMatrixApiSchema.ts`.
  - `types/` (1): `AdminLockersMatrixTypes.ts`.
  - `utils/` (4): `adminLockersMatrixPrintHtml.ts`, `adminLockersMatrixSpreadsheet.ts`, `formatAdminLockersMatrixCurrency.ts`, `resolveAdminLockersMatrixErrorMessage.ts`.

## 3. Navigation Contract
- Canonical UI route: `ADMIN_LOCKERS_MATRIX_ROUTES.ROOT` = `/admin/admin_lockers/lockers_matrix`.
- Config file: `config/admin_lockers_matrix.url_config.ts` (strictly exports only `ADMIN_LOCKERS_MATRIX_ROUTES` and `ADMIN_LOCKERS_MATRIX_API`).
- URL query params: `q`, `status`, `view` (`grid` | `table`).

## 4. API Contract (1:1 Backend Owner Verified)
Base prefix: `/api/v1/admin/seats_shifts_lockers/lockers` (`JwtAuthGuard`, `RolesGuard`, `CoreFeatureEntitlementGuard`, `@RequireFeature('admin:lockers-matrix')`, `@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)`).
- `GET` `ADMIN_LOCKERS_MATRIX_API.LIST` — `listLockers`
- `GET` `ADMIN_LOCKERS_MATRIX_API.MEMBER_PREVIEW` — `previewMembers`
- `GET` `ADMIN_LOCKERS_MATRIX_API.POLICY` — `getPolicy`
- `POST` `ADMIN_LOCKERS_MATRIX_API.LIST` — `createLocker` (`Idempotency-Key`)
- `POST` `ADMIN_LOCKERS_MATRIX_API.BULK` — `bulkCreateLockers` (`Idempotency-Key`)
- `PATCH` `ADMIN_LOCKERS_MATRIX_API.BY_ID(lockerId)` — `updateLocker` (`Idempotency-Key`)
- `DELETE` `ADMIN_LOCKERS_MATRIX_API.BY_ID(lockerId)` — `deleteLocker` (`Idempotency-Key`)
- `PUT` `ADMIN_LOCKERS_MATRIX_API.POLICY` — `upsertPolicy` (`Idempotency-Key`)

## 5. Query Key Registry
- Registry: `api/admin_lockers_matrix.query_keys.ts` (`ADMIN_LOCKERS_MATRIX_QUERY_KEYS`, `buildLockersMatrixScopeKey`).
- Scoped by `libraryId`, `branchId`, `userId`, and optional `role` from `getCurrentUser('admin')`.
- Both list & policy queries gate `placeholderData` using `prevScopeKeyRef`.

## 6. State Management
- Server state: TanStack Query v5 (`useAdminLockersLockerMatrix`, `useAdminLockerPolicy`).
- Transient UI state: React state + URL query params.

## 7. Forms and Validation
- `AdminLockersMatrixDetailModal` (allocate/vacate/maintenance), `AdminLockersMatrixBulkGenerateModal` (range batch generation), `AdminLockersMatrixSettingsModal` (rent/deposit/lost-key policy).

## 8. Mutations & Idempotency
- Signature-keyed `intentKeyRef` UUIDv4 idempotency in both mutation hooks; invalidates `ADMIN_LOCKERS_MATRIX_QUERY_KEYS.all`.

## 9. Security & Privacy
- `throwLockerApiError()` preserves `errorCode`, `statusCode`, `requestId`.
- `resolveAdminLockersMatrixErrorMessage()` prevents raw internal/SQL/Prisma/stack leaks in UI & all 6 mutation toasts.
- `escapeLockerExcelCell()` escapes all 5 HTML entities (`&`, `<`, `>`, `"`, `'`) and neutralizes formula injection (`=`, `+`, `-`, `@`) on both headers and cells.
- `printLockersMatrixRoster()` escapes all interpolated values and sets `noopener,noreferrer` + `opener = null`.

## 10. Error & Loading Boundaries
- `loading.tsx`: `'use client'` structural skeleton (`role="status"`, `aria-busy="true"`, `sr-only`).
- `error.tsx`: localized retry boundary with `reportAdminError`.
- `not-found.tsx`: localized fallback linking to `ADMIN_LOCKERS_MATRIX_ROUTES.ROOT`.
- `AdminLockersMatrixMain.tsx`: wraps page in `AdminErrorBoundary`.

## 11. Localization Contract
- Namespace: `ADMIN_LOCKERS` (`locales/admin_lockers_matrix_{en,hi}.json` synced with `frontend/src/lib/locales/admin_merged_{en,hi}.json`).
- 326 EN / 326 HI keys with full parity (incl. `lockerNotFound*` and `lockerError*`).

## 12. Accessibility
- `role="status"`, `aria-busy`, `sr-only`, `role="alert"`, `aria-pressed` filter toggles, `min-h-11` controls, `motion-safe:*` transitions.

## 13. Responsive Layout
- Responsive header, KPI grid, search/filter bar, locker grid, and `DataGrid` table view.

## 14. Theme & Design Tokens
- Consumes canonical Tailwind v3 tokens from `frontend/tailwind.config.js`.
- Invalid classes (`text-primary`, `text-micro`, `text-section-title`, `text-body`, `focus:ring-primary`, `focus-visible:ring-primary`) removed across all components and boundaries.

## 15. File Size & Code Hygiene
- All files within hard line limits; zero BOM, zero mojibake, zero `console.*`, zero `any`/`@ts-ignore`.

## 16. Isolation & Dependency Boundary
- Zero external imports of `admin_lockers_matrix.url_config.ts`.
- Zero sibling business imports; `@/` absolute imports everywhere.

## 17. Export & Print Caveats (Documented)
- `utils/adminLockersMatrixPrintHtml.ts` and `utils/adminLockersMatrixSpreadsheet.ts` retain 12 standalone print/Excel CSS hex color lines and 1 escaped `printWindow.document.write(html)` call.
- `utils/resolveAdminLockersMatrixErrorMessage.ts` reads `error.message` strictly inside its sanitizer guard.

## 18. Testing & Verification Status
- Vitest: `6/6` test files (5 original + `AdminLockersMatrixEnhancements.test.tsx`).
- Standalone strict `tsc --noEmit`: verified with 1:1 `contracts/host-stubs.d.ts`.
- Live browser/Playwright runtime checks: `DEFERRED_TO_HOST_RUNTIME` per user instruction.

## 19. Mock & MSW Isolation
- `mocks/handlers/AdminLockersMatrixMSWHandlers.ts` is test-only and imports `ADMIN_LOCKERS_MATRIX_API.LIST` from `url_config.ts`.

## 20. Test Harness
- `tests/harness/{AdminLockersMatrixHarness.tsx,AdminLockersMatrixHarness.test.tsx,bootstrap.ts}` provide isolated scenario checks.

## 21. Portability
- `contracts/host-stubs.d.ts` declares exact 1:1 ambient signatures (zero wildcards).

## 22. Deliverables
- Repaired module code, `constants/admin_lockers_matrix.constants.ts` (uses `StatusCodes` from `http-status-codes`), `components/AdminLockersMatrixMain.tsx`, `utils/resolveAdminLockersMatrixErrorMessage.ts`, updated doc trio, synced EN/HI locales, and `tests/AdminLockersMatrixEnhancements.test.tsx`.
- Unit 18 fixes (`2026-12-20`): Switched HTTP status constants to `http-status-codes` `StatusCodes`, fixed fail-closed empty `branchName` check in `visibleLockers` (`AdminLockersMatrixLockerMatrixPage.tsx`), and replaced string-concatenated idempotency fingerprints with `JSON.stringify` covering full wire payloads (`bulkCreateLockers` incl. `padWidth`, `savePolicy` incl. `lostKeyFeeMinor`/`lateFeePerDayMinor`/`currency`, `allocateLocker` incl. `expiryDate`).
- Unit 18 deep audit fixes (`2026-12-26`): hardened `resolveAdminLockersMatrixErrorMessage.ts` (`>=500`, `504`, `navigator.onLine === false`, `RAW_BACKEND_CODE_PATTERN`, extended PG/ORM keywords) + `GATEWAY_TIMEOUT` constant; synced `contracts/host-stubs.d.ts` to `@/app/frontend_admin/lib/adminBranchContext`; switched physical directional classes to RTL logical utilities across `DisplayViews`, `LockerMatrixPage`, `LockerMatrixStats`, and `OccupiedPanel`; updated `AdminLockersMatrixEnhancements.test.tsx`. Note: `BulkGenerateModal`, `DetailModal`, and `SettingsModal` still use controlled `useState` rather than RHF+Zod (`26 = ⚠️`).

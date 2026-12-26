---
feature: "admin_seats_matrix"
owner_role: "admin"
module_version: 1
api_contract_source: "nestjs-source-verified"
last_verified_date: "2026-12-26"
last_verified_commit: "STATIC_AND_UNIT_VERIFIED_RUNTIME_DEFERRED"
documentation_status: "current"
portability_score: "STANDALONE_TSC_PASS"
---

# Seats Matrix — Autonomous Submodule Specification

## 1. Scope and Non-Scope
- Owner: `frontend/src/app/frontend_admin/admin_seats/seats_matrix`
- Backend owner (read-only): `backend/src/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-controllers/admin-seats-matrix-{query,command}.controller.ts`
- Non-scope: seat inventory CRUD (`seats_management`), shifts, lockers, and other sibling submodules.

## 2. Screen Inventory
- Route entry: `page.tsx` → `components/AdminSeatsMatrixMain.tsx` (`AdminErrorBoundary`) → `components/AdminSeatsMatrixPage.tsx`.
- Boundary routes: `loading.tsx` (client structural skeleton), `error.tsx` (localized retry boundary), `not-found.tsx` (localized branded fallback).
- Business source files (**20 executable files** — Rule 11 target `5–20` compliant):
  - `components/` (8): `AdminSeatsMatrixMain.tsx`, `AdminSeatsMatrixPage.tsx`, `AdminSeatsMatrixHeader.tsx`, `AdminSeatsMatrixKpiGrid.tsx`, `AdminSeatsMatrixFloorPlanView.tsx`, `AdminSeatsMatrixOccupiedPanel.tsx`, `AdminSeatsMatrixSeatDetailModal.tsx`, `AdminSeatsMatrixBulkGenerateModal.tsx`.
  - `hooks/` (3): `useAdminSeatsMatrixSeatMatrix.ts`, `useAdminSeatsMatrixMutations.ts`, `useAdminSeatsMatrixStatusMutations.ts`.
  - `api/` (2): `admin_seats_matrix.query_keys.ts`, `admin_seats_matrix_api.ts`.
  - `constants/` (1): `admin_seats_matrix.constants.ts`.
  - `schemas/` (1): `AdminSeatsMatrixApiSchema.ts`.
  - `types/` (1): `AdminSeatsMatrixTypes.ts`.
  - `utils/` (4): `AdminSeatsMatrixExportUtils.ts`, `adminSeatsMatrixPrintHtml.ts`, `adminSeatsMatrixSpreadsheet.ts`, `resolveAdminSeatsMatrixErrorMessage.ts`.

## 3. Navigation Contract
- Canonical UI route: `ADMIN_SEATS_MATRIX_ROUTES.ROOT` = `/admin/admin_seats/seats_matrix`.
- Config file: `config/admin_seats_matrix.url_config.ts` (strictly exports only `ADMIN_SEATS_MATRIX_ROUTES` and `ADMIN_SEATS_MATRIX_API`).
- URL query params: `shift`, `status`, `q`, `view` (`grid` | `table`).

## 4. API Contract (1:1 Backend Owner Verified)
Base prefix: `/api/v1/admin/seats_shifts_lockers/seat-matrix` (`JwtAuthGuard`, `RolesGuard`, `CoreFeatureEntitlementGuard`, `@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)`).
- `GET` `ADMIN_SEATS_MATRIX_API.LIST` — `getMatrix`
- `GET` `ADMIN_SEATS_MATRIX_API.OPTIONS` — `getOptions`
- `POST` `ADMIN_SEATS_MATRIX_API.SEATS` — `createSeat` (`Idempotency-Key`)
- `PATCH` `ADMIN_SEATS_MATRIX_API.SEAT_STATUS(seatId)` — `updateStatus` (`Idempotency-Key`)
- `POST` `ADMIN_SEATS_MATRIX_API.SEAT_ALLOCATE(seatId)` — `allocateSeat` (`Idempotency-Key`)
- `POST` `ADMIN_SEATS_MATRIX_API.SEAT_VACATE(seatId)` — `vacateSeat` (`Idempotency-Key`)
- `PATCH` `ADMIN_SEATS_MATRIX_API.SEAT_SHIFT(seatId)` — `updateSeatShift` (`Idempotency-Key`)

## 5. Query Key Registry
- Registry: `api/admin_seats_matrix.query_keys.ts` (`ADMIN_SEAT_MATRIX_QUERY_KEYS`, `buildSeatMatrixScopeKey`).
- Scoped by `libraryId`, `branchId`, and optional `userId`/`role` from `getCurrentUser('admin')`.
- `placeholderData` is gated by `prevScopeKeyRef` to prevent cross-scope data leaks.

## 6. State Management
- Server state: TanStack Query v5 (`useAdminSeatMatrixSeatMatrix`, `useAdminSeatMatrixOptions`).
- Local transient UI state: React state + URL query params (`useAdminApplicationInfrastructureUrlQueryState`).
- No server entities stored in Zustand or web storage.

## 7. Forms and Validation
- `AdminSeatsMatrixSeatDetailModal`: allocate seat form (student name, phone, smartId, shift, plan, locker, expiry).
- `AdminSeatsMatrixBulkGenerateModal`: bulk seat generator (range validation, max 200 per batch, duplicate check).
- No premature success toast in `AdminSeatsMatrixBulkGenerateModal`; server result count is toasted in `bulkGenerateSeats`.

## 8. Mutations & Idempotency
- Allocate, vacate, status update, and shift update use per-intent UUIDv4 `Idempotency-Key` refs cleared on success/error.
- Bulk seat generation sends per-seat `createIdempotencyKey()` calls and reports real fulfilled count.
- All mutations invalidate `ADMIN_SEAT_MATRIX_QUERY_KEYS.all`.

## 9. Security & Privacy
- `toApiError()` preserves `errorCode`, `statusCode`, `requestId`.
- `resolveAdminSeatsMatrixErrorMessage()` blocks raw internal/SQL/TypeORM/Prisma/stack/uppercase-code error leaks (incl. `validationErrors[0].message`).
- `escapeSeatMatrixExcelCell()` escapes all 5 HTML entities (`&`, `<`, `>`, `"`, `'`) and neutralizes formula injection (`=`, `+`, `-`, `@`).
- `printSeatMatrixRosterHtml()` escapes all interpolated values via `escapeSeatMatrixHtml()` and sets `noopener,noreferrer` + `opener = null`.

## 10. Error & Loading Boundaries
- `loading.tsx`: `'use client'` structural skeleton (`role="status"`, `aria-busy="true"`, `sr-only`).
- `error.tsx`: localized error recovery with `reportAdminError` and `Retry`.
- `not-found.tsx`: localized fallback linking to `ADMIN_SEATS_MATRIX_ROUTES.ROOT`.
- `AdminSeatsMatrixMain.tsx`: wraps page in `AdminErrorBoundary`.

## 11. Localization Contract
- Namespace: `ADMIN_SEAT_MATRIX` (`locales/admin_seats_matrix_{en,hi}.json` synced with `frontend/src/lib/locales/admin_merged_{en,hi}.json`).
- 135 EN / 135 HI keys with full parity (incl. `notFoundTitle`, `notFoundDescription`, `notFoundBackToMatrix`, `errorNetwork`, `errorTimeout`, `errorGeneric`).

## 12. Accessibility
- Semantic `tablist`/`tab`/`aria-selected`, `role="status"`, `role="alert"`, `aria-label`, `min-h-11` touch targets, `motion-safe:*` transitions.
- Status indicators combine text labels, borders, and icons rather than color alone.

## 13. Responsive Layout
- Floor plan grid scales from 2 → 4 → 6 → 8 → 10 columns.
- KPI grid scales 1 → 2 → 4 columns.
- Table view uses `DataGrid` pagination and scoped overflow.

## 14. Theme & Design Tokens
- Consumes canonical Tailwind v3 tokens from `frontend/tailwind.config.js` (`bg-primary`, `text-on-primary`, `text-primary-text`, `focus:ring-focus-ring`, `focus-visible:ring-focus-ring`, `bg-card`, `border-border`, semantic status pairs).
- Invalid classes (`text-primary`, `text-micro`, `text-section-title`, `text-body`, `focus-visible:ring-primary`, `focus:ring-primary`) and legacy `ring-border-focus` standardized to `ring-focus-ring` across all components and boundaries.

## 15. File Size & Code Hygiene
- All component files ≤ 300 lines, hooks ≤ 150 lines (`useAdminSeatsMatrixMutations.ts` split from 215 into two focused hooks), utils ≤ 120 lines, schemas/types/API ≤ 200 lines.
- Zero BOM, zero mojibake, zero `console.*`, zero `any`/`@ts-ignore`.

## 16. Isolation & Dependency Boundary
- Zero external imports of `admin_seats_matrix.url_config.ts`.
- Zero sibling business imports; all imports use `@/` absolute paths.

## 17. Export & Print Caveats (Documented)
- `utils/adminSeatsMatrixPrintHtml.ts` and `utils/adminSeatsMatrixSpreadsheet.ts` contain 14 standalone print/Excel CSS hex color rules and 1 escaped `printWindow.document.write(html)` call required for isolated print/spreadsheet rendering.

## 18. Testing & Verification Status
- Vitest: `5/5` test files (4 original + `AdminSeatsMatrixEnhancements.test.tsx`).
- Standalone strict `tsc --noEmit`: verified with `contracts/host-stubs.d.ts` (`strict: true`, `noUncheckedIndexedAccess: true`).
- Live browser/Playwright runtime checks: `DEFERRED_TO_HOST_RUNTIME` per user instruction.

## 19. Mock & MSW Isolation
- `mocks/handlers/AdminSeatsMatrixMSWHandlers.ts` is test-only and imports `ADMIN_SEATS_MATRIX_API.LIST` from `url_config.ts`.

## 20. Test Harness
- `tests/harness/{AdminSeatsMatrixHarness.tsx,AdminSeatsMatrixHarness.test.tsx,bootstrap.ts}` provide isolated module verification scenarios (`ACTIVE`, `EMPTY`, `SERVER_500`, `TIMEOUT`, `UNAUTHORIZED`).

## 21. Portability
- `contracts/host-stubs.d.ts` declares exact 1:1 ambient signatures for all host modules imported by `seats_matrix` (zero wildcards).

## 22. Deliverables
- Repaired module code, `constants/admin_seats_matrix.constants.ts`, `utils/resolveAdminSeatsMatrixErrorMessage.ts`, `hooks/useAdminSeatsMatrixStatusMutations.ts`, `components/AdminSeatsMatrixMain.tsx`, updated doc trio, synced EN/HI locales, and `tests/AdminSeatsMatrixEnhancements.test.tsx`.
- **2026-12-20 (Unit 25 Audit & Repair):**
  - Switched HTTP status constants in `constants/admin_seats_matrix.constants.ts` to `http-status-codes` `StatusCodes`.
  - Replaced arbitrary Tailwind classes `min-h-[105px]` → `min-h-28` (`AdminSeatsMatrixFloorPlanView.tsx`) and `sm:min-w-[200px]` → `sm:min-w-52` (`AdminSeatsMatrixPage.tsx`).
  - Hardened branch filter in `AdminSeatsMatrixPage.tsx` to strict fail-closed `seat.branchId === selectedBranch.id` (exact case-insensitive name fallback only when `seat.branchId` is absent).
  - Upgraded all 4 single-seat mutation idempotency refs (`allocate`, `vacate`, `status`, `shift`) in `useAdminSeatsMatrixMutations.ts` and `useAdminSeatsMatrixStatusMutations.ts` to `JSON.stringify` fingerprinted `{ sig, key }` refs kept across failed retries and cleared on `onSuccess`.
  - Open `⚠️` notes: Devanagari in `locales/admin_seats_matrix_hi.json`, hardcoded English toast/UI strings (`Header`, `KpiGrid`, `FloorPlanView`, `Page`, `BulkGenerateModal`, mutations), FE E2E path grouped under `admin_seats_shifts_lockers/`, and live runtime/CI blockers.
- **2026-12-26 (Unit 27 Re-Audit & Repair):**
  - **BE (`BE_SRC=16`):** Added `branchname`/`branch_name` to RAG mapper `PII_KEYS_LOWER`; added PII-free NestJS `Logger` `SEATS_MATRIX_DB_ERROR` in `mapPgError`; replaced UTC `toISOString().slice(0, 10)` check in `allocateSeat` with `Intl.DateTimeFormat('en-CA', { timeZone: ADMIN_SEATS_MATRIX_DEFAULT_TIMEZONE })`; removed unused import in `write.repository.ts`; added nested RAG PII & EN/HI catalog parity tests; synced BE docs (`CoreFeatureEntitlementGuard`, `CoreQuotaPolicyService`, Devanagari HI).
  - **FE (`FE_EXEC=20`):** Hardened `resolveAdminSeatsMatrixErrorMessage.ts` (`RAW_BACKEND_CODE_PATTERN`, `typeorm`/`column "`/`relation "`/SQL DML, `validationErrors[0]` safe fallback); locked print badge CSS class strictly to known statuses in `adminSeatsMatrixPrintHtml.ts`; converted RTL utilities (`KpiGrid`, `FloorPlanView`, `Page`); standardized `ring-focus-ring` across all 7 UI/boundary files; updated `contracts/host-stubs.d.ts` (`@/app/frontend_admin/lib/adminBranchContext` + `@/lib/toast`); removed stale `sonner` note (all prod source uses `@/lib/toast`); synced `135/135` EN/HI key count.

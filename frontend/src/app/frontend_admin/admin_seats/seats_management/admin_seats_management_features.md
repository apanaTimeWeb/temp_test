---
feature: "admin_seats_management"
owner_role: "admin"
module_version: 1
api_contract_source: "nestjs-source-verified"
last_verified_date: "2026-12-26"
last_verified_commit: "STATIC_AND_UNIT_VERIFIED_RUNTIME_DEFERRED"
documentation_status: "current"
portability_score: "STANDALONE_TSC_PASS"
---

# Seats Management — Autonomous Submodule Specification

## 1. Scope and Non-Scope
- Owner: `frontend/src/app/frontend_admin/admin_seats/seats_management`
- Backend owner (read-only): `backend/src/backend-admin/admin-modules/admin-seats/seats-management/management-controllers/admin-seats-management-{query,command}.controller.ts`
- Non-scope: seat occupancy floor plan (`seats_matrix`), shifts, lockers, and sibling submodules.

## 2. Screen Inventory
- Route entry: `page.tsx` → `components/AdminSeatsManagementMain.tsx` (`AdminErrorBoundary`) → `components/AdminSeatsManagementPage.tsx`.
- Boundary routes: `loading.tsx` (client structural skeleton), `error.tsx` (localized retry boundary), `not-found.tsx` (localized fallback).
- Business source files (**15 executable files** — Rule 11 target `5–20` compliant):
  - `components/` (5): `AdminSeatsManagementMain.tsx`, `AdminSeatsManagementPage.tsx`, `AdminSeatsManagementKpiGrid.tsx`, `AdminSeatFormModal.tsx`, `AdminSeatsManagementDeleteModal.tsx`.
  - `hooks/` (2): `useAdminSeatsManagementData.ts`, `useAdminSeatsManagementMutations.ts`.
  - `api/` (2): `admin_seats_management.api.ts`, `admin_seats_management.query_keys.ts`.
  - `constants/` (1): `AdminSeatsManagementConstants.ts`.
  - `types/` (1): `AdminSeatsManagementComponentTypes.ts`.
  - `utils/` (4): `AdminSeatsManagementFilterUtils.ts`, `adminSeatsManagementPrintHtml.ts`, `adminSeatsManagementSpreadsheet.ts`, `resolveAdminSeatsManagementErrorMessage.ts`.

## 3. Navigation Contract
- Canonical UI route: `ADMIN_SEATS_MANAGEMENT_ROUTES.ROOT` = `/admin/admin_seats/seats_management`.
- Config file: `config/admin_seats_management.url_config.ts` (strictly exports only `ADMIN_SEATS_MANAGEMENT_ROUTES` and `ADMIN_SEATS_MANAGEMENT_API`).
- URL query params: `admin-seats-admin-seats-seat-management-page-1-page`, `search`, `statusFilter`.

## 4. API Contract (1:1 Backend Owner Verified — 5 Routes)
Base prefix: `/api/v1/admin/seats` (`JwtAuthGuard`, `RolesGuard`, `CoreFeatureEntitlementGuard`, `@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)`).
- `GET` `ADMIN_SEATS_MANAGEMENT_API.SHIFTS` — `listShifts`
- `GET` `ADMIN_SEATS_MANAGEMENT_API.LIST` — `listSeats`
- `POST` `ADMIN_SEATS_MANAGEMENT_API.LIST` — `createSeat` (`Idempotency-Key`)
- `PATCH` `ADMIN_SEATS_MANAGEMENT_API.BY_ID(seatId)` — `updateSeat` (`Idempotency-Key`)
- `DELETE` `ADMIN_SEATS_MANAGEMENT_API.BY_ID(seatId)` — `deleteSeat` (`Idempotency-Key`)

## 5. Query Key Registry
- Registry: `api/admin_seats_management.query_keys.ts` (`ADMIN_SEATS_MANAGEMENT_QUERY_KEYS`, `buildSeatsManagementScopeKey`).
- Scoped by `libraryId`, `branchId`, and optional `userId`/`role` from `getCurrentUser('admin')`.
- `placeholderData` is gated by `prevScopeKeyRef` to prevent cross-scope leaks.

## 6. State Management
- Server state: TanStack Query v5 (`useAdminSeatsManagementData` + `useAdminSeatsManagementMutations`).
- Transient UI state: React state + URL query state (`useAdminApplicationInfrastructureUrlQueryState`).

## 7. Forms and Validation
- `AdminSeatFormModal`: create/edit physical seat (`branchId`, `seatCode`, `zoneLabel`, `status`, `maintenanceNote`) with required checks, `maxLength`, and uppercase normalization.
- `AdminSeatsManagementDeleteModal`: explicit confirmation dialog before soft-delete; delete button is disabled for assigned seats.

## 8. Mutations & Idempotency
- Maintenance toggle, broken toggle, create, update, and delete each hold per-intent UUIDv4 `Idempotency-Key` refs cleared on settlement and invalidate `ADMIN_SEATS_MANAGEMENT_QUERY_KEYS.lists()`.

## 9. Security & Privacy
- `toApiError()` preserves `errorCode`, `statusCode`, `requestId`.
- `resolveAdminSeatsManagementErrorMessage()` prevents raw internal/SQL/TypeORM/Prisma/stack/uppercase-code error leaks (for both top-level and `validationErrors[0].message`).
- `escapeSeatExcelCell()` escapes all 5 HTML entities (`&`, `<`, `>`, `"`, `'`) and neutralizes formula injection (`=`, `+`, `-`, `@`) on both headers and cells.
- `printMasterSeatsRoster()` escapes all interpolated values and sets `noopener,noreferrer` + `opener = null`.

## 10. Error & Loading Boundaries
- `loading.tsx`: `'use client'` structural skeleton (`role="status"`, `aria-busy="true"`, `sr-only`).
- `error.tsx`: localized error recovery with `reportAdminError` and `Retry`.
- `not-found.tsx`: localized fallback linking to `ADMIN_SEATS_MANAGEMENT_ROUTES.ROOT`.
- `AdminSeatsManagementMain.tsx`: wraps page in `AdminErrorBoundary`.

## 11. Localization Contract
- Namespace: `ADMIN_SEATS` (`locales/admin_seats_management_{en,hi}.json` synced with `frontend/src/lib/locales/admin_merged_{en,hi}.json`).
- 351 EN / 351 HI keys with full parity (incl. `notFoundTitle`, `notFoundDescription`, `notFoundBackToSeats`, `errorNetwork`, `errorTimeout`, `errorGeneric`).

## 12. Accessibility
- Semantic dialogs (`role="dialog"`, `aria-modal="true"`, `aria-labelledby`), `role="status"`, `role="alert"`, `min-h-11 min-w-11` action controls, `motion-safe:*` transitions.

## 13. Responsive Layout
- KPI grid adapts 1 → 2 → 4 columns.
- Toolbar stacks cleanly on mobile and aligns inline on desktop; `DataGrid` supports pagination and scoped horizontal overflow.

## 14. Theme & Design Tokens
- Consumes canonical Tailwind v3 tokens from `frontend/tailwind.config.js` (`bg-primary`, `text-on-primary`, `text-primary-text`, `focus-visible:ring-focus-ring`, semantic status pairs).
- Invalid classes (`text-primary`, `focus-visible:ring-primary`, `text-section-title`, `text-body`) and legacy `focus-visible:ring-border-focus` standardized to `focus-visible:ring-focus-ring` across all components and boundaries.

## 15. File Size & Code Hygiene
- `AdminSeatsManagementPage.tsx` reduced from 391 → ≤ 280 lines; `useAdminSeatsManagementData.ts` split from 178 lines into two hooks both ≤ 150 lines.
- Zero BOM, zero mojibake, zero `console.*`, zero `any`/`@ts-ignore`.

## 16. Isolation & Dependency Boundary
- Zero external imports of `admin_seats_management.url_config.ts`.
- Zero sibling business imports; `@/` absolute imports everywhere.

## 17. Export & Print Caveats (Documented)
- `utils/adminSeatsManagementPrintHtml.ts` and `utils/adminSeatsManagementSpreadsheet.ts` retain 11 standalone print/Excel CSS hex color lines and 1 escaped `printWindow.document.write(html)` call required for isolated print/spreadsheet rendering.

## 18. Testing & Verification Status
- Vitest: `4/4` test files (3 original + `AdminSeatsManagementEnhancements.test.tsx`).
- Standalone strict `tsc --noEmit`: verified with 1:1 `contracts/host-stubs.d.ts`.
- Live browser/Playwright runtime checks: `DEFERRED_TO_HOST_RUNTIME` per user instruction.

## 19. Mock & MSW Isolation
- No mock fallbacks in production source paths.

## 20. Test Harness
- `tests/harness/{AdminSeatsManagementHarness.tsx,AdminSeatsManagementHarness.test.tsx,bootstrap.ts}` provide isolated scenario checks (`ACTIVE`, `EMPTY`, `SERVER_500`, `TIMEOUT`, `UNAUTHORIZED`).

## 21. Portability
- `contracts/host-stubs.d.ts` declares exact 1:1 ambient signatures (zero wildcards).

## 22. Deliverables
- Repaired module code, `components/AdminSeatsManagementMain.tsx`, `components/AdminSeatsManagementDeleteModal.tsx`, `hooks/useAdminSeatsManagementMutations.ts`, `utils/resolveAdminSeatsManagementErrorMessage.ts`, updated doc trio, synced EN/HI locales, and `tests/AdminSeatsManagementEnhancements.test.tsx`.
- **2026-12-20 (Unit 24 Audit & Repair):**
  - Switched HTTP status constants in `constants/AdminSeatsManagementConstants.ts` to `http-status-codes` `StatusCodes`.
  - Added `toLocalCalendarIsoDate()` to `utils/AdminSeatsManagementFilterUtils.ts` and replaced all 5 UTC `new Date().toISOString().slice(0, 10)` calls (`AdminSeatsManagementPage.tsx`, `useAdminSeatsManagementMutations.ts`, `adminSeatsManagementSpreadsheet.ts`).
  - Hardened branch filter in `AdminSeatsManagementPage.tsx` to strict fail-closed `seat.branchId === selectedBranch.id` (exact case-insensitive name fallback only when `seat.branchId` is absent).
  - Upgraded all 5 mutation idempotency refs in `useAdminSeatsManagementMutations.ts` to `JSON.stringify` fingerprinted `{ sig, key }` refs kept across failed retries and cleared on `onSuccess`.
  - Lowered `AdminSeatFormModal` and `AdminSeatsManagementDeleteModal` backdrop z-index from `z-50` → `z-30` (Rule 27 modal tier so `z-50` toasts appear above modals).
  - Open `⚠️` notes: Devanagari in `locales/admin_seats_management_hi.json`, English fallback literals inside `useAdminSeatsManagementMutations.ts` / `adminSeatsManagementSpreadsheet.ts` when optional localized callbacks are omitted, `AdminSeatFormModal.tsx` uses controlled `useState` instead of RHF+Zod (deferred to avoid risky rewrite), FE E2E path grouped under `admin_seats_shifts_lockers/`, and live runtime/CI blockers.
- **2026-12-26 (Unit 26 Re-Audit & Repair):**
  - **BE (`BE_SRC=15`):** Recursive case-insensitive PII scrub in `admin-seats-management-rag.mapper.ts`, PII-free NestJS `Logger` in `mapPgError` (`admin-seats-management.service.ts`), nested/snake_case RAG PII + EN/HI parity unit test, and BE contract/feature docs synced to `5` routes (`GET /shifts`), `CoreFeatureEntitlementGuard`, `3` migrations (incl. `1796600000151`), and `event-registry:179-181`.
  - **FE (`FE_EXEC=15`):** Wired `RAW_BACKEND_CODE_PATTERN` + strengthened `UNSAFE_MESSAGE_PATTERN` (`typeorm`, `column "`, `relation "`, SQL DML) in `resolveAdminSeatsManagementErrorMessage.ts`; converted all RTL directional utilities (`right-0→end-0`, `mr-1.5→me-1.5`, `left-3→start-3`, `pl-10→ps-10`, `pr-9→pe-9`, `right-3→end-3`); standardized `focus-visible:ring-focus-ring` across `AdminSeatsManagementPage.tsx`, `AdminSeatFormModal.tsx` (incl. Close/Cancel/Save buttons), `error.tsx`, `not-found.tsx`, and theme contract; updated `contracts/host-stubs.d.ts` (`@/app/frontend_admin/lib/adminBranchContext` + `@/lib/toast`); removed stale `sonner` gap note (all prod source uses `@/lib/toast`); expanded `AdminSeatsManagementEnhancements.test.tsx`.

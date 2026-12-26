---
feature: "admin_shifts_management"
owner_role: "admin"
module_version: 1
api_contract_source: "nestjs-source-verified"
last_verified_date: "2026-12-20"
last_verified_commit: "STATIC_AND_UNIT_VERIFIED_RUNTIME_DEFERRED"
documentation_status: "current"
portability_score: "STANDALONE_TSC_PASS"
---

# Shifts Management — Autonomous Submodule Specification

## 1. Scope and Non-Scope
- Owner: `frontend/src/app/frontend_admin/admin_shifts/shifts_management`
- Backend owner (read-only): `backend/src/backend-admin/admin-modules/admin-shifts/shifts-management/management-controllers/admin-shifts-management-{query,command}.controller.ts`
- Non-scope: shift gap analysis (`shifts_gap`) and sibling submodules.

## 2. Screen Inventory
- Route entry: `page.tsx` → `components/AdminShiftsManagementMain.tsx` (`AdminErrorBoundary`) → `components/AdminShiftsManagementPage.tsx`.
- Boundary routes: `loading.tsx` (client structural skeleton), `error.tsx` (localized retry boundary), `not-found.tsx` (localized fallback).
- Business source files (**21 executable files** — single cohesive NestJS shifts aggregate; no split required):
  - `components/` (10): `AdminShiftsManagementMain.tsx`, `AdminShiftsManagementPage.tsx`, `AdminShiftsManagementKpiGrid.tsx`, `AdminShiftsManagementCard.tsx`, `AdminShiftsManagementAddModal.tsx`, `AdminShiftsManagementAddPreview.tsx`, `AdminShiftsManagementEditModal.tsx`, `AdminShiftsManagementImportModal.tsx`, `AdminShiftsManagementImportPreview.tsx`, `AdminShiftsManagementDeleteDialog.tsx`.
  - `hooks/` (2): `useAdminShiftsManagementData.ts`, `useAdminShiftsManagementMutations.ts`.
  - `api/` (2): `admin_shifts_management.api.ts`, `admin_shifts_management.query_keys.ts`.
  - `constants/` (1): `admin_shifts_management.constants.ts`.
  - `types/` (1): `AdminShiftsManagementTypes.ts`.
  - `utils/` (5): `AdminShiftsManagementCsvUtils.ts`, `adminShiftsManagementMapper.ts`, `AdminShiftsManagementPricingEngine.ts`, `formatAdminShiftsManagementCurrency.ts`, `resolveAdminShiftsManagementErrorMessage.ts`.

## 3. Navigation Contract
- Canonical UI route: `ADMIN_SHIFTS_MANAGEMENT_ROUTES.ROOT` = `/admin/admin_shifts/shifts_management`.
- Config file: `config/admin_shifts_management.url_config.ts` (strictly exports only `ADMIN_SHIFTS_MANAGEMENT_ROUTES` and `ADMIN_SHIFTS_MANAGEMENT_API`).
- URL query params: `q`, `status` (`all` | `active` | `inactive`).

## 4. API Contract (1:1 Backend Owner Verified)
Base prefix: `/api/v1/admin/shifts` (`JwtAuthGuard`, `RolesGuard`, `CoreFeatureEntitlementGuard`, `@RequireFeature('admin:shifts-management')`, `@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)`).
- `GET` `ADMIN_SHIFTS_MANAGEMENT_API.LIST` — `listShifts`
- `POST` `ADMIN_SHIFTS_MANAGEMENT_API.LIST` — `createShift` (`Idempotency-Key`)
- `PATCH` `ADMIN_SHIFTS_MANAGEMENT_API.BY_ID(shiftId)` — `updateShift` (`Idempotency-Key`)
- `DELETE` `ADMIN_SHIFTS_MANAGEMENT_API.BY_ID(shiftId)` — `deleteShift` (`Idempotency-Key`)

## 5. Query Key Registry
- Registry: `api/admin_shifts_management.query_keys.ts` (`ADMIN_SHIFTS_MANAGEMENT_QUERY_KEYS`, `buildShiftsManagementScopeKey`).
- Scoped by `libraryId`, `branchId`, and optional `userId`/`role` from `getCurrentUser('admin')`.
- `placeholderData` is gated by `prevScopeKeyRef` to prevent cross-scope leaks.

## 6. State Management
- Server state: TanStack Query v5 (`useAdminShiftsManagementData` + `useAdminShiftsManagementMutations`).
- Transient UI state: React state + URL query params.

## 7. Forms and Validation
- `AdminShiftsManagementAddModal`: shift title (`minLength 2`), start/end times, overnight detection, desk capacity advisory, monthly price, branch presets & live timeline preview.
- `AdminShiftsManagementEditModal`, `AdminShiftsManagementImportModal`, `AdminShiftsManagementDeleteDialog`.

## 8. Mutations & Idempotency
- Toggle active, delete, update, create, and CSV import use UUIDv4 `Idempotency-Key` refs cleared on settlement and invalidate `ADMIN_SHIFTS_MANAGEMENT_QUERY_KEYS.lists()`.

## 9. Security & Privacy
- `toShiftsApiError()` preserves `errorCode`, `statusCode`, `requestId`.
- `resolveAdminShiftsManagementErrorMessage()` prevents raw internal/SQL/Prisma/stack error leaks.
- `serializeAdminShiftsCsv()` neutralizes formula injection (`=`, `+`, `-`, `@`) and quotes special CSV characters.

## 10. Error & Loading Boundaries
- `loading.tsx`: `'use client'` structural skeleton (`role="status"`, `aria-busy="true"`, `sr-only`).
- `error.tsx`: localized error recovery with `reportAdminError` and `Retry`.
- `not-found.tsx`: localized fallback linking to `ADMIN_SHIFTS_MANAGEMENT_ROUTES.ROOT`.
- `AdminShiftsManagementMain.tsx`: wraps page in `AdminErrorBoundary`.

## 11. Localization Contract
- Namespace: `ADMIN_SHIFTS` (`locales/admin_shifts_management_{en,hi}.json` synced with `frontend/src/lib/locales/admin_merged_{en,hi}.json`).
- 413 EN / 413 HI keys with full parity (`hiDev=9128`, incl. `notFoundTitle`, `notFoundDescription`, `notFoundBackToShifts`, `errorNetwork`, `errorTimeout`, `errorGeneric`).

## 12. Accessibility
- Semantic dialogs, `role="progressbar"` on occupancy bar (`aria-valuenow`, `aria-valuemin`, `aria-valuemax`), `role="status"`, `role="alert"`, `min-h-11` controls, `motion-safe:*` transitions.

## 13. Responsive Layout
- KPI grid adapts 1 → 2 → 4 columns; shift cards adapt 1 → 2 → 3 columns; toolbar stacks on mobile.

## 14. Theme & Design Tokens
- Consumes canonical Tailwind v3 tokens from `frontend/tailwind.config.js`.
- Removed fake `admin-dynamic-width-*` class in `AdminShiftsManagementCard.tsx` (replaced with accessible SVG `progressbar`) and replaced all invalid Tailwind v3 tokens (`text-primary`, `text-micro`, `text-section-title`, `text-body`, `focus-visible:ring-primary`, `focus:ring-primary`).

## 15. File Size & Code Hygiene
- `AdminShiftsManagementPage.tsx` reduced below 300 lines via `AdminShiftsManagementDeleteDialog.tsx` + `AdminShiftsManagementMain.tsx`.
- `AdminShiftsManagementAddModal.tsx` compacted below 300 lines and made `noUncheckedIndexedAccess`-safe (`parseMinutes`).
- Zero BOM, zero mojibake, zero `console.*`, zero `any`/`@ts-ignore`.

## 16. Isolation & Dependency Boundary
- Zero external imports of `admin_shifts_management.url_config.ts`.
- Zero sibling business imports; `@/` absolute imports everywhere.

## 17. Verified Static Scan Caveats
- `utils/resolveAdminShiftsManagementErrorMessage.ts` reads `error.message` strictly inside its sanitizer guard.
- `utils/AdminShiftsManagementPricingEngine.ts` accesses `LIBRARY_PRICING_STORAGE_KEY` via the shared SSR-safe `@/lib/browserStorage` boundary (legacy local pricing helper, separate from backend shift CRUD).

## 18. Testing & Verification Status
- Vitest: `6/6` test files (5 original + `AdminShiftsManagementEnhancements.test.tsx`).
- Standalone strict `tsc --noEmit`: verified with 1:1 `contracts/host-stubs.d.ts`.
- Live browser/Playwright runtime checks: `DEFERRED_TO_HOST_RUNTIME` per user instruction.

## 19. Mock & MSW Isolation
- `mocks/scenarios/admin_shifts_management.scenarios.ts` is isolated to tests/harness only.

## 20. Test Harness
- `tests/harness/{AdminShiftsManagementHarness.tsx,AdminShiftsManagementHarness.test.tsx,bootstrap.ts}` provide isolated scenario checks.

## 21. Portability
- `contracts/host-stubs.d.ts` declares exact 1:1 ambient signatures (zero wildcards).

## 22. Deliverables
- Repaired module code, `components/AdminShiftsManagementMain.tsx`, `components/AdminShiftsManagementDeleteDialog.tsx`, `utils/resolveAdminShiftsManagementErrorMessage.ts`, updated doc trio, synced EN/HI locales, and `tests/AdminShiftsManagementEnhancements.test.tsx`.

## 23. Unit 31 Audit Fixes (2026-12-20)
- Replaced hardcoded HTTP status numbers in `constants/admin_shifts_management.constants.ts` with `StatusCodes` from `http-status-codes`.
- Extracted `ADMIN_SHIFTS_MANAGEMENT_DEFAULT_CURRENCY` and reused across `adminShiftsManagementMapper.ts` and `formatAdminShiftsManagementCurrency.ts`.
- Upgraded all 4 idempotency refs in `useAdminShiftsManagementMutations.ts` to fingerprinted `{ sig, key }` slots (preserving same key on transient retry, rotating key on changed payload/target, clearing on success).
- Replaced `new Date().toISOString().slice(0, 10)` in `AdminShiftsManagementPage.tsx` CSV export with local calendar helper `toLocalCalendarIsoDate()`.
- Hardened branch filter in `AdminShiftsManagementPage.tsx` to fail closed on missing/mismatched `branchId` when a specific branch is selected.
- Aligned `AdminShiftsManagementEditModal.tsx` shift title `maxLength` (`100` → `80`) with backend `AdminShiftsUpdateRequestDto`.
- Open `⚠️` notes: modal components keep inline English copy pending EN/HI key extraction and `max-h-[90vh]`/`max-h-[92vh]` viewport utilities; raw `sonner` imports await shared `frontend/src/lib/toast.ts`; `AdminShiftsManagementPricingEngine.ts` uses local storage for legacy pricing helper; `handleImportShifts` submits parallel per-row creates without batch rollback; `mapShiftRow` assumes 2-decimal minor units; Devanagari retained in `locales/admin_shifts_management_hi.json`; host runtime/CI gates (ports 3000/4000, Redis/BullMQ, E2E tokens, SAST/SCA/`gitleaks`/`eslint`) remain pending.

---
feature: "admin_shifts_gap"
owner_role: "admin"
module_version: 1
api_contract_source: "nestjs-source-verified"
last_verified_date: "2026-12-20"
last_verified_commit: "STATIC_AND_UNIT_VERIFIED_RUNTIME_DEFERRED"
documentation_status: "current"
portability_score: "STANDALONE_TSC_PASS"
---

# Shifts Gap Analysis — Autonomous Submodule Specification

## 1. Scope and Non-Scope
- Owner: `frontend/src/app/frontend_admin/admin_shifts/shifts_gap`
- Backend owner (read-only): `backend/src/backend-admin/admin-modules/admin-shifts/shifts-gap/gap-controllers/admin-shifts-gap-query.controller.ts`
- Non-scope: shift CRUD (`shifts_management`) and sibling submodules.

## 2. Screen Inventory
- Route entry: `page.tsx` → `components/AdminShiftsGapMain.tsx` (`AdminErrorBoundary`) → `components/AdminShiftsGapShiftGapPage.tsx`.
- Boundary routes: `loading.tsx` (client structural skeleton), `error.tsx` (localized retry boundary), `not-found.tsx` (localized fallback).
- Business source files (**11 executable files** — Rule 11 target `5–20` compliant):
  - `components/` (4): `AdminShiftsGapMain.tsx`, `AdminShiftsGapShiftGapPage.tsx`, `AdminShiftsGapKpiGrid.tsx`, `AdminShiftsGapOverstayAuditTable.tsx`.
  - `hooks/` (1): `useAdminShiftsGapData.ts`.
  - `api/` (2): `admin_shifts_gap.api.ts`, `admin_shifts_gap.query_keys.ts`.
  - `constants/` (1): `admin_shifts_gap.constants.ts`.
  - `types/` (1): `AdminShiftsGapTypes.ts`.
  - `utils/` (2): `formatAdminShiftsGapCurrency.ts`, `resolveAdminShiftsGapErrorMessage.ts`.

## 3. Navigation Contract
- Canonical UI route: `ADMIN_SHIFTS_GAP_ROUTES.ROOT` = `/admin/admin_shifts/shifts_gap`.
- Config file: `config/admin_shifts_gap.url_config.ts` (strictly exports only `ADMIN_SHIFTS_GAP_ROUTES` and `ADMIN_SHIFTS_GAP_API`).
- URL query param: `shiftFilter`.

## 4. API Contract (1:1 Backend Owner Verified)
Base prefix: `/api/v1/admin/shifts/gap` (`JwtAuthGuard`, `RolesGuard`, `CoreFeatureEntitlementGuard`, `@RequireFeature('admin:shifts-gap')`, `@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)`).
- `GET` `ADMIN_SHIFTS_GAP_API.LIST` — `getShiftGaps` (read-only analytics endpoint; no mutations).

## 5. Query Key Registry
- Registry: `api/admin_shifts_gap.query_keys.ts` (`ADMIN_SHIFTS_GAP_QUERY_KEYS`, `buildShiftsGapScopeKey`).
- Scoped by `libraryId`, `branchId`, and optional `userId`/`role` from `getCurrentUser('admin')`.
- `placeholderData` is gated by `prevScopeKeyRef` to prevent cross-scope leaks.

## 6. State Management
- Server state: TanStack Query v5 (`useAdminShiftsGapData`).
- Transient UI state: React state + URL query param `shiftFilter`.

## 7. Forms and Validation
- Read-only analytics view with shift selector and audit table search filter (`maxLength={100}`).

## 8. Mutations & Idempotency
- Read-only submodule (zero write endpoints or mutations).

## 9. Security & Privacy
- `toShiftsGapApiError()` preserves `errorCode`, `statusCode`, `requestId`.
- `resolveAdminShiftsGapErrorMessage()` prevents raw internal/SQL/Prisma/stack error leaks.

## 10. Error & Loading Boundaries
- `loading.tsx`: `'use client'` structural skeleton (`role="status"`, `aria-busy="true"`, `sr-only`).
- `error.tsx`: localized error recovery with `reportAdminError` and `Retry`.
- `not-found.tsx`: localized fallback linking to `ADMIN_SHIFTS_GAP_ROUTES.ROOT`.
- `AdminShiftsGapMain.tsx`: wraps page in `AdminErrorBoundary`.

## 11. Localization Contract
- Namespace: `ADMIN_SHIFTS_GAP` (`locales/admin_shifts_gap_{en,hi}.json` synced with `frontend/src/lib/locales/admin_merged_{en,hi}.json`; `error.tsx` & `not-found.tsx` updated from `ADMIN_SHIFTS` → `ADMIN_SHIFTS_GAP`).
- 399 EN / 399 HI keys with full parity (`hiDev=8983`).

## 12. Accessibility
- Accessible inline SVG utilization bars (`role="img"` and `role="progressbar"` with `aria-valuenow`/`aria-valuemin`/`aria-valuemax`), `role="status"`, `role="alert"`, `min-h-11` controls, `motion-safe:*` transitions.

## 13. Responsive Layout
- KPI grid adapts 2 → 4 columns; shift cards adapt 1 → 2 columns; audit table scrolls horizontally inside its scoped container.

## 14. Theme & Design Tokens
- Consumes canonical Tailwind v3 tokens from `frontend/tailwind.config.js`.
- Removed all 3 nonexistent `admin-dynamic-width-*` classes and replaced invalid tokens (`text-primary`, `text-micro`, `text-section-title`, `text-body`, `focus-visible:ring-primary`).

## 15. File Size & Code Hygiene
- All files well below hard line limits; zero BOM, zero mojibake, zero `console.*`, zero `any`/`@ts-ignore`.

## 16. Isolation & Dependency Boundary
- Zero external imports of `admin_shifts_gap.url_config.ts`.
- Zero sibling business imports; `@/` absolute imports everywhere.

## 17. Verified Static Scan Caveats
- `utils/resolveAdminShiftsGapErrorMessage.ts` reads `error.message` strictly inside its sanitizer guard.

## 18. Testing & Verification Status
- Vitest: `4/4` test files (3 original + `AdminShiftsGapEnhancements.test.tsx`).
- Standalone strict `tsc --noEmit`: verified with 1:1 `contracts/host-stubs.d.ts`.
- Live browser/Playwright runtime checks: `DEFERRED_TO_HOST_RUNTIME` per user instruction.

## 19. Mock & MSW Isolation
- Zero mock fallbacks in production source paths.

## 20. Test Harness
- `tests/harness/{AdminShiftsGapHarness.tsx,AdminShiftsGapHarness.test.tsx,bootstrap.ts}` provide isolated scenario checks.

## 21. Portability
- `contracts/host-stubs.d.ts` declares exact 1:1 ambient signatures (zero wildcards).

## 22. Deliverables
- Repaired module code, `constants/admin_shifts_gap.constants.ts`, `components/AdminShiftsGapMain.tsx`, `utils/resolveAdminShiftsGapErrorMessage.ts`, updated doc trio, synced EN/HI locales, and `tests/AdminShiftsGapEnhancements.test.tsx`.

## 23. Unit 30 & Unit 32 Audit Fixes (2026-12-26)
- Unit 32: fixed `error.tsx`/`not-found.tsx` i18n namespace (`ADMIN_SHIFTS` → `ADMIN_SHIFTS_GAP`), converted all 12 physical RTL classes to logical (`end-0`, `start-3`, `ps-9`, `pe-3`, `text-start`, `text-end`, `ps-3`, `border-s`), standardized `focus-visible:ring-focus-ring`, wrapped `getLocalizedRecommendation` in `useCallback` (`0` ESLint warnings), hardened error sanitizer (`RAW_BACKEND_CODE_PATTERN`, `500`/`504`, `navigator.onLine === false`, `typeorm`/SQL DML), and updated `host-stubs.d.ts` (`@/app/frontend_admin/lib/adminBranchContext`).
- Replaced hardcoded HTTP status numbers in `constants/admin_shifts_gap.constants.ts` with `StatusCodes` from `http-status-codes`.
- Extracted `ADMIN_SHIFTS_GAP_DEFAULT_CURRENCY` in `constants/admin_shifts_gap.constants.ts` and reused across `useAdminShiftsGapData.ts`, `AdminShiftsGapShiftGapPage.tsx`, `AdminShiftsGapOverstayAuditTable.tsx`, `AdminShiftsGapKpiGrid.tsx`, and `formatAdminShiftsGapCurrency.ts`.
- Replaced arbitrary Tailwind widths (`min-w-[130px]`, `min-w-[220px]`) with canonical tokens (`min-w-36`, `min-w-56`) in `AdminShiftsGapOverstayAuditTable.tsx`.
- Hardened branch filter in `AdminShiftsGapOverstayAuditTable.tsx` to fail closed on missing/mismatched `branchId` when a specific branch is selected.
- Open `⚠️` notes: `useAdminShiftsGapData.ts` estimates display rupees via `Math.round(Number(r.monthlyPriceMinor ?? 0) / 100)` (display-only approximation assuming 2-decimal minor units; backend remains source of truth); Devanagari retained in `locales/admin_shifts_gap_hi.json`; host runtime/CI gates (ports 3000/4000, Redis/BullMQ, E2E tokens, SAST/SCA/`gitleaks`/`eslint`) remain pending.

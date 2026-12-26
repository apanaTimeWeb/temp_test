---
feature: "admin_members_coupons"
owner_role: "admin"
module_version: 1
api_contract_source: "verified-backend-controller"
last_verified_date: "2026-12-26"
last_verified_commit: "working-tree-unit-20"
documentation_status: "current"
portability_score: "8/8"
---

# Members Coupons — Autonomous Submodule Specification

Current working-tree inventory (2026-12-26): **38 total files** (**17 executable business source files**, target 5–20; **4 route entries**; **3 docs**; **1 url_config**; **1 host-stubs contract**; **2 locale catalogs**; **1 mock scenario file**; **9 test/harness files**). Rule 11 status: **COMPLIANT**.

## 1. Scope and Non-Scope

This submodule owns `/admin/admin_members/members_coupons`, providing discount coupon CRUD, branch-condition targeting, promotional flyer voucher modal & print sheets, CSV/Excel export, and live KPI metrics.

## 2. Screen Inventory

Route entries: `page.tsx`, `loading.tsx` (structural skeleton), `error.tsx` (localized retry boundary), `not-found.tsx` (localized link to `ADMIN_ROUTES.MEMBERS_COUPONS`).

Business source files (17):
- `api/` (2): `admin_members_coupons.query_keys.ts`, `admin_members_coupons_api.ts`
- `components/` (7): `AdminMembersCouponsDialog.tsx`, `AdminMembersCouponsEditDialog.tsx`, `AdminMembersCouponsFlyerModal.tsx`, `AdminMembersCouponsMain.tsx`, `AdminMembersCouponsOverviewSection.tsx`, `AdminMembersCouponsPage.tsx`, `AdminMembersCouponsPreviewCard.tsx`
- `constants/` (1): `admin_members_coupons.constants.ts`
- `hooks/` (1): `useAdminMembersCouponsPageHooks.ts`
- `schemas/` (1): `AdminMembersCouponsSchema.ts`
- `types/` (1): `AdminMembersCouponsComponentTypes.ts`
- `utils/` (4): `adminMembersCouponsCsvExcel.ts`, `adminMembersCouponsPrintHtml.ts`, `formatAdminMembersCouponsCurrency.ts`, `resolveAdminMembersCouponsErrorMessage.ts`

## 3. Navigation Contract

- Canonical UI route: `/admin/admin_members/members_coupons`.
- Config owner: `config/admin_members_coupons.url_config.ts` exports strictly `ADMIN_MEMBERS_COUPONS_ROUTES` and `ADMIN_MEMBERS_COUPONS_API` (`as const`).

## 4. API Contract

Verified 1:1 against read-only backend `backend/src/backend-admin/admin-modules/admin-members/members-coupons/`:
- `GET /api/v1/admin/members/coupons` — list coupons (`status`, `format`, `page`, `limit`, `search`, `branchApplicability`)
- `GET /api/v1/admin/members/coupons/kpis` — server coupon KPI summary (`branchId`, `branchApplicability`)
- `POST /api/v1/admin/members/coupons` — create coupon (`Idempotency-Key` required)
- `PATCH /api/v1/admin/members/coupons/:id` — update coupon (`Idempotency-Key`)
- `DELETE /api/v1/admin/members/coupons/:id` — soft-delete coupon (`Idempotency-Key`)

All failure envelopes preserve `errorCode`, `statusCode`, and `requestId` via `toApiError()`.

## 5. Query Key Registry

- Canonical file: `api/admin_members_coupons.query_keys.ts`
- Exports: `ADMIN_COUPONS_QUERY_KEYS`, `buildCouponsScopeKey()`
- Scope includes `libraryId`, `branchId`, and optional `userId`/`role` (backward-compatible base shape when unauthenticated/omitted; full session isolation when signed in).

## 6. Mutation Inventory

- `createAdminCoupon` (`POST`), `updateAdminCoupon` (`PATCH`), `deleteAdminCoupon` (`DELETE`) — all send signature-stable UUIDv4 `Idempotency-Key` and invalidate `ADMIN_COUPONS_QUERY_KEYS.all`.

## 7. Permissions and Role Rules

- Backend guards: `JwtAuthGuard`, `RolesGuard`, `@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)`.
- Frontend scopes query keys with `getCurrentUser('admin')`. Live 401/403 verification is `DEFERRED_TO_HOST_RUNTIME`.

## 8. State Ownership

- **Server state:** TanStack Query v5 (`useAdminCouponsListQuery`) with `prevScopeKeyRef` scope-gated `placeholderData`.
- **Transient UI state:** Local modal visibility and RHF+Zod form state.

## 9. Offline and Reconnect Behavior

- `resolveAdminMembersCouponsErrorMessage.ts` masks offline, timeout/408/504, and 5xx errors into localized keys (`ERRORS_NETWORK`, `ERRORS_TIMEOUT`, `LOAD_FAILED`).

## 10. Security and PII Rules

- `escapeCouponHtml()` escapes all 5 HTML entities (`&`, `<`, `>`, `"`, `'`); Excel export headers and cells apply HTML escaping + formula-injection neutralization (`=`, `+`, `-`, `@`).

## 11. Accessibility Requirements

- Structural skeleton `loading.tsx`, `role="alert"` error boundary, `role="status"` not-found view, `focus-visible:ring-focus-ring`, `min-h-11` interactive targets.

## 12. Background Tasks

- None. Download blob URLs are revoked via `URL.revokeObjectURL`.

## 13. Feature Flags

- None introduced.

## 14. Cache Invalidation

- All mutations invalidate `ADMIN_COUPONS_QUERY_KEYS.all`.

## 15. Migration and Rollback

- Canonical route unchanged; extra non-`_ROUTES`/`_API` aliases removed from `url_config.ts`.

## 16. Test Coverage Map

- `tests/AdminMembersCouponsApi.test.tsx` — 7 tests (updated to `ADMIN_MEMBERS_COUPONS_API.LIST`).
- `tests/AdminMembersCouponsFlyerModal.test.tsx` — 1 test.
- `tests/AdminMembersCouponsNonMockRegressionSuite.test.tsx` — 15 tests.
- `tests/AdminMembersCouponsPageDemoMutations.test.tsx` — 6 tests.
- `tests/AdminMembersCouponsRouteFeedbackLocalization.test.tsx` — 2 tests.
- `tests/useAdminMembersCouponsListQuery.test.tsx` — 1 test.
- `tests/AdminMembersCouponsEnhancements.test.tsx` — 5 new regression tests (`url_config` strict exports, 5-entity `escapeCouponHtml`, safe error masking, `userId`/`role` scope-key isolation, EN/HI locale parity).

## 17. Architecture Exceptions

- `utils/adminMembersCouponsCsvExcel.ts` and `utils/adminMembersCouponsPrintHtml.ts` use standalone print/Excel CSS hex colors (detached browser print / `.xls` documents do not load Tailwind CSS).

## 18. Known Contract Gaps

- Pre-existing Vitest stderr warning `MISSING_MESSAGE: ADMIN_SHELL` originates from child shell mocks; `ADMIN_COUPONS` has 0 missing keys.
- Live server/browser/Playwright runtime checks waived per explicit user directive (`no runtime ...checks needed... aage no runtime always`).

## 19. Rule Compliance Checklist

- [x] `url_config.ts` exports strictly `ADMIN_MEMBERS_COUPONS_ROUTES` and `ADMIN_MEMBERS_COUPONS_API`.
- [x] All 4 endpoints verified 1:1 against backend controllers.
- [x] 16 executable business source files (within Rule 11 5–20 target).
- [x] `AdminMembersCouponsDialog.tsx` compacted from 304 to ≤300 lines.
- [x] `ApiResponseError` preserves `errorCode`, `statusCode`, `requestId`.
- [x] `userId`/`role` query-key isolation and scope-gated `placeholderData`.
- [x] 5-entity `escapeCouponHtml()` + Excel formula-injection neutralization.
- [x] Hard line ceilings satisfied (`comp ≤ 300`, `hook ≤ 150`, `util ≤ 120`, `schema/type/api ≤ 200`).
- [x] All 44 missing Tailwind v3 CSS tokens fixed.
- [x] Structural skeleton `loading.tsx`, localized `not-found.tsx`, 1:1 `contracts/host-stubs.d.ts`.
- [x] EN/HI locales synced with `frontend/src/lib/locales/admin_merged_{en,hi}.json`.
- [ ] Live server/browser/Playwright E2E — waived (`DEFERRED_TO_HOST_RUNTIME`).

## 20. Standalone Run, Mock & Test Harness

- Scenarios: `mocks/scenarios/admin_members_coupons.scenarios.ts`.
- Harness: `tests/harness/AdminMembersCouponsHarness.tsx`, `tests/harness/bootstrap.ts`.
- Host contracts: `contracts/host-stubs.d.ts` (1:1 ambient stubs, zero wildcard `@/components/ui/*`).

## 21. Module Portability & Host Integration Guide

- Folder: `frontend/src/app/frontend_admin/admin_members/members_coupons/`
- Locale namespace: `ADMIN_COUPONS`.

## 22. Deliverables & Version History

- **2026-12-19 (Unit 7 Audit & Repair):**
  - Strictly scoped `url_config.ts` to `_ROUTES` & `_API`.
  - Compacted `AdminMembersCouponsDialog.tsx` below 300-line ceiling.
  - Added `toApiError()` preserving `errorCode`, `statusCode`, `requestId` + undefined guard on `mapAdminCouponsApiRecords()[0]`.
  - Added `resolveAdminMembersCouponsErrorMessage.ts`, `userId`/`role` query-key isolation, and scope-gated `placeholderData`.
  - Hardened `escapeCouponHtml()` (`&`, `<`, `>`, `"`, `'`) and added Excel formula-injection neutralization.
  - Fixed all 44 missing Tailwind v3 tokens; upgraded `loading.tsx`, `error.tsx`, `not-found.tsx`, `contracts/host-stubs.d.ts`, EN/HI locales + merged catalogs, doc trio, and added `tests/AdminMembersCouponsEnhancements.test.tsx`.
- **2026-12-20 (Unit 20 Audit & Repair):**
  - Switched HTTP status constants to `http-status-codes` `StatusCodes` (`constants/admin_members_coupons.constants.ts`).
  - Replaced `min-w-[280px]` / `min-w-[200px]` → `min-w-64` / `min-w-48` and `focus:ring-primary` → `focus-visible:ring-focus-ring` in `AdminMembersCouponsOverviewSection.tsx`.
  - Routed all 3 mutation error toasts in `AdminMembersCouponsPage.tsx` through `resolveAdminMembersCouponsErrorMessage()` (eliminating raw `ApiResponseError.message` leaks).
  - Upgraded `createMutation` and `updateMutation` idempotency fingerprints in `useAdminMembersCouponsPageHooks.ts` to full-payload `JSON.stringify`.
- **2026-12-26 (Unit 20 Combined Audit & Repair):**
  - Fixed invalid `fallbackKey` strings (`'Failed to create coupon.'` / `'Failed to delete coupon.'` / misleading `'MUTATIONS_UNAVAILABLE'`) in `AdminMembersCouponsPage.tsx`; added real `CREATE_FAILED`, `UPDATE_FAILED`, `DELETE_FAILED` EN/HI locale keys (also merged additively into `admin_merged_{en,hi}.json`).
  - Removed dangling `aria-describedby="admin-coupons-mutation-note"` on delete button in `AdminMembersCouponsPage.tsx`.
  - Hardened `resolveAdminMembersCouponsErrorMessage.ts` with `UNSAFE_MESSAGE_PATTERN` (PG/SQL/ORM keyword masking), `TIMEOUT`/`NETWORK_ERROR` `errorCode` checks, and `RAW_BACKEND_CODE_PATTERN` `{4,}`.
  - Updated `contracts/host-stubs.d.ts` from stale `AdminBranchProvider` to `@/app/frontend_admin/lib/adminBranchContext` (+3 optional props) and added `@/lib/toast` ambient stub.
  - Applied RTL logical CSS (`ms-`/`start-`/`end-`/`ps-`/`pe-`/`text-start`/`text-end`) across `Dialog`, `FlyerModal`, `OverviewSection`, and `PreviewCard`, and replaced `focus:ring-primary` with `focus-visible:ring-focus-ring`.
  - Synced exact `FE_EXEC=17` (incl. `AdminMembersCouponsEditDialog.tsx`) and all `5` BE routes (incl. `GET /kpis`).
  - Open `⚠️` notes: `AdminMembersCouponsEditDialog.tsx` uses controlled `useState` instead of RHF+Zod (`26`); `adminMembersCouponsPrintHtml.ts` retains escaped `document.write` + `opener=null`; live server boot (`00.07`/`00.11`/`10`), `00.05`, `28`/`29`, and FE SCA (`4` vulns) remain open.

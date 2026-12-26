---
feature: "admin_members_plans"
owner_role: "admin"
module_version: 1
api_contract_source: "verified-backend-controller"
last_verified_date: "2026-12-26"
last_verified_commit: "working-tree-unit-23"
documentation_status: "current"
portability_score: "8/8"
---

# Members Plans — Autonomous Submodule Specification

Current working-tree inventory (2026-12-19): **38 total files** (**21 executable business source files**; **4 route entries**; **3 docs**; **1 url_config**; **1 host-stubs contract**; **2 locale catalogs**; **1 mock scenario file**; **5 test/harness files**). Rule 11 status: **COMPLIANT** (single cohesive plans & pricing rules NestJS backend aggregate).

## 1. Scope and Non-Scope

This submodule owns `/admin/admin_members/members_plans`, covering membership plan CRUD, shift multiplier & tenure discount pricing rules, live plan preview, print roster, and CSV/Excel export.

## 2. Screen Inventory

Route entries: `page.tsx`, `loading.tsx` (structural skeleton), `error.tsx` (localized retry boundary), `not-found.tsx` (localized link to `ADMIN_ROUTES.MEMBERS_PLANS`).

Business source files (21):
- `api/` (2): `admin_members_plans.query_keys.ts`, `admin_members_plans_api.ts`
- `components/` (9): `AdminMembersPlansDeleteDialog.tsx`, `AdminMembersPlansErrorBoundary.tsx`, `AdminMembersPlansFormDialog.tsx`, `AdminMembersPlansKpiGrid.tsx`, `AdminMembersPlansPage.tsx`, `AdminMembersPlansPlanCard.tsx`, `AdminMembersPlansPreviewCard.tsx`, `AdminMembersPlansPricingRuleSettings.tsx`, `AdminMembersPlansShiftRateSection.tsx`
- `constants/` (1): `admin_members_plans.constants.ts`
- `hooks/` (2): `useAdminMembersPlansMain.ts`, `useAdminMembersPlansUnsavedChangesGuard.ts`
- `schemas/` (1): `AdminMembersPlansSchema.ts`
- `types/` (1): `AdminMembersPlansComponentTypes.ts`
- `utils/` (5): `AdminMembersPlansPricingEngine.ts`, `adminMembersPlansPrintHtml.ts`, `adminMembersPlansSpreadsheet.ts`, `formatAdminMembersPlansInr.ts`, `resolveAdminMembersPlansErrorMessage.ts`

## 3. Navigation Contract

- Canonical UI route: `/admin/admin_members/members_plans`.
- Config owner: `config/admin_members_plans.url_config.ts` exports strictly `ADMIN_MEMBERS_PLANS_ROUTES` and `ADMIN_MEMBERS_PLANS_API` (`as const`).

## 4. API Contract

Verified 1:1 against backend `backend/src/backend-admin/admin-modules/admin-members/members-plans/`:
- `GET /api/v1/admin/members/plans` — list plans (`status`, `format`, `page`, `limit`, `search`)
- `GET /api/v1/admin/members/plans/kpis` — tenant-scoped plan KPIs (optional `branchId`)
- `GET /api/v1/admin/members/plans/pricing-rules` — get pricing rules
- `PUT /api/v1/admin/members/plans/pricing-rules` — upsert pricing rules (`Idempotency-Key` required)
- `POST /api/v1/admin/members/plans` — create plan (`Idempotency-Key` required)
- `PATCH /api/v1/admin/members/plans/:id` — update plan (`Idempotency-Key`)
- `DELETE /api/v1/admin/members/plans/:id` — soft-delete plan (`Idempotency-Key`)

All failure envelopes preserve `errorCode`, `statusCode`, and `requestId` via `toApiError()`.

## 5. Query Key Registry

- Canonical file: `api/admin_members_plans.query_keys.ts`
- Exports: `ADMIN_PLANS_QUERY_KEYS`, `buildPlansScopeKey()`
- Scope includes `libraryId`, `branchId`, `userId`, and `role` (backward-compatible base shape when omitted).

## 6. Mutation Inventory

- `createAdminPlan` (`POST`), `updateAdminPlan` (`PATCH`), `deleteAdminPlan` (`DELETE`), `saveAdminPricingRules` (`PUT`) — all send UUIDv4 `Idempotency-Key` and invalidate `ADMIN_PLANS_QUERY_KEYS.all`.

## 7. Permissions and Role Rules

- Backend guards: `JwtAuthGuard`, `RolesGuard`, `@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)`.
- Frontend query keys scoped by `getCurrentUser('admin')`. Live 401/403 verification is `DEFERRED_TO_HOST_RUNTIME`.

## 8. State Ownership

- **Server state:** TanStack Query v5 (`useAdminPlans`, `useAdminPricingRules`) with `prevScopeKeyRef` scope-gated `placeholderData`.
- **Transient UI / calculator:** `AdminMembersPlansPricingEngine.ts` caches non-PII pricing rule defaults via `@/lib/browserStorage`; server `/pricing-rules` remains authoritative.

## 9. Offline and Reconnect Behavior

- `resolveAdminMembersPlansErrorMessage.ts` masks offline, timeout/408/504, and 5xx errors into localized keys (`ERRORS_NETWORK`, `ERRORS_TIMEOUT`, `LOAD_FAILED`).

## 10. Security and PII Rules

- `escapePlanHtml()` escapes all 5 HTML entities (`&`, `<`, `>`, `"`, `'`); Excel export headers and cells apply HTML escaping + formula-injection neutralization (`=`, `+`, `-`, `@`).

## 11. Accessibility Requirements

- Structural skeleton `loading.tsx`, `role="alert"` error boundary, `role="status"` not-found view, `focus-visible:ring-focus-ring`, `min-h-11` interactive targets.

## 12. Background Tasks

- None. Download blob URLs are revoked via `URL.revokeObjectURL`.

## 13. Feature Flags

- None introduced.

## 14. Cache Invalidation

- All mutations invalidate `ADMIN_PLANS_QUERY_KEYS.all`. Branch switch clears cache in `AdminBranchProvider`.

## 15. Migration and Rollback

- Status constants & messages moved cleanly from `url_config.ts` to `constants/admin_members_plans.constants.ts`.

## 16. Test Coverage Map

- `tests/AdminMembersPlansApi.test.ts` — 3 tests (updated to `ADMIN_MEMBERS_PLANS_API`).
- `tests/AdminMembersPlansNonMockRegressionSuite.test.tsx` — 22 tests (status import moved to `constants/`).
- `tests/AdminMembersPlansEnhancements.test.tsx` — 5 new regression tests (`url_config` strict exports, 5-entity `escapePlanHtml`, safe error masking, `userId`/`role` scope-key isolation, EN/HI locale parity).

## 17. Architecture Exceptions

- `utils/adminMembersPlansPrintHtml.ts` and `utils/adminMembersPlansSpreadsheet.ts` use standalone print/Excel CSS hex colors (detached browser print / `.xls` documents do not load Tailwind CSS).

## 18. Known Contract Gaps

- Live server/browser/Playwright runtime checks waived per explicit user directive (`no runtime ...checks needed... aage no runtime always`).

## 19. Rule Compliance Checklist

- [x] `url_config.ts` exports strictly `ADMIN_MEMBERS_PLANS_ROUTES` and `ADMIN_MEMBERS_PLANS_API`.
- [x] All 7 endpoints verified 1:1 against backend controllers (incl. `GET /kpis`).
- [x] `ApiResponseError` preserves `errorCode`, `statusCode`, `requestId`.
- [x] `userId`/`role` query-key isolation and scope-gated `placeholderData`.
- [x] 5-entity `escapePlanHtml()` + Excel formula-injection neutralization.
- [x] Hard line ceilings satisfied (`comp ≤ 300`, `hook ≤ 150`, `util ≤ 120`, `schema/type/api ≤ 200`).
- [x] All 53 missing Tailwind v3 CSS tokens fixed.
- [x] Structural skeleton `loading.tsx`, localized `not-found.tsx`, 1:1 `contracts/host-stubs.d.ts`.
- [x] EN/HI locales synced with `frontend/src/lib/locales/admin_merged_{en,hi}.json`.
- [ ] Live server/browser/Playwright E2E — waived (`DEFERRED_TO_HOST_RUNTIME`).

## 20. Standalone Run, Mock & Test Harness

- Scenarios: `mocks/scenarios/admin_members_plans.scenarios.ts`.
- Harness: `tests/harness/AdminMembersPlansHarness.tsx`, `tests/harness/bootstrap.ts`.
- Host contracts: `contracts/host-stubs.d.ts` (1:1 ambient stubs, zero wildcard `@/components/ui/*`).

## 21. Module Portability & Host Integration Guide

- Folder: `frontend/src/app/frontend_admin/admin_members/members_plans/`
- Locale namespace: `ADMIN_PLANS`.

## 22. Deliverables & Version History

- **2026-12-19 (Unit 6 Audit & Repair):**
  - Strictly scoped `url_config.ts` to `_ROUTES` & `_API`; moved status/messages constants to `constants/admin_members_plans.constants.ts`.
  - Converted API errors to `ApiResponseError` preserving `errorCode`, `statusCode`, `requestId`.
  - Added `resolveAdminMembersPlansErrorMessage.ts`, `userId`/`role` query-key isolation, and scope-gated `placeholderData`.
  - Hardened `escapePlanHtml()` (`&`, `<`, `>`, `"`, `'`) and added Excel formula-injection neutralization.
  - Fixed all 53 missing Tailwind v3 tokens; upgraded `loading.tsx`, `error.tsx`, `not-found.tsx`, `contracts/host-stubs.d.ts`, EN/HI locales + merged catalogs, doc trio, and added `tests/AdminMembersPlansEnhancements.test.tsx`.
- **2026-12-20 (Unit 23 Audit & Repair):**
  - Switched HTTP status constants to `http-status-codes` `StatusCodes` (`constants/admin_members_plans.constants.ts`).
  - Replaced `max-w-[400px]` → `max-w-md` (`AdminMembersPlansDeleteDialog.tsx`) and `sm:min-w-[240px]` → `sm:min-w-60` (`AdminMembersPlansPage.tsx`).
  - Routed all 3 mutation error toasts in `AdminMembersPlansPage.tsx` through `resolveAdminMembersPlansErrorMessage()` (eliminating raw `ApiResponseError.message` leaks).
  - Upgraded all 4 mutation hooks in `useAdminMembersPlansMain.ts` to full-payload `JSON.stringify` / `targetId` idempotency fingerprints.
  - **Unit 23 Re-Audit (2026-12-26):** Hardened `resolveAdminMembersPlansErrorMessage.ts` (`UNSAFE_MESSAGE_PATTERN`, `TIMEOUT`/`NETWORK_ERROR` code handling, `safeFallback`); converted all 9 RTL directional classes to logical properties (`start-3`, `ps-9 pe-3`, `ms-3`, `end-0`, `text-start`, `text-end`); upgraded `focus-visible:ring-focus-ring` rings; aligned `features` `maxLength={4000}`; updated `contracts/host-stubs.d.ts` (`@/app/frontend_admin/lib/adminBranchContext` + `@/lib/toast`); localized CSV/Excel export toasts (`EXPORT_CSV_SUCCESS`, `EXPORT_EXCEL_SUCCESS`); escaped `dateStr` & locked badge class in `adminMembersPlansPrintHtml.ts`; wrapped `plans` in `useMemo` and removed unused `tOr` in `AdminMembersPlansPage.tsx`; synced `7` BE endpoints (removed stale `sonner` note).
  - Open `⚠️` notes: `locales/admin_members_plans_hi.json` retains Devanagari, `Math.round(... * 100)` 2-decimal assumption replaced by `getCurrencyMinorDivisor()` (checked), and live runtime/CI blockers remain `DEFERRED_TO_HOST_RUNTIME`.

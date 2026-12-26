---
feature: "admin_members_directory"
owner_role: "admin"
module_version: 1
api_contract_source: "verified-backend-controller"
last_verified_date: "2026-12-26"
last_verified_commit: "working-tree-unit-21"
documentation_status: "current"
portability_score: "8/8"
---

# Members Directory — Autonomous Submodule Specification

Current working-tree inventory (2026-12-26): **59 total files** (**39 executable business source files**; **4 route entries**; **3 docs**; **1 url_config**; **1 host-stubs contract**; **2 locale catalogs**; **2 mock/scenario files**; **7 test/harness files**).

## 1. Scope and Non-Scope

This submodule owns `/admin/admin_members/members_directory`, including member list/filtering/KPIs, member enrollment & edit forms, member detail/ledger/waivers views, bulk CSV import, bulk WhatsApp queue, roster print, CSV/Excel export, and legacy `?view=plans` / `?view=renewal` compatibility deep links (linking to `ADMIN_ROUTES.MEMBERS_PLANS` where applicable).

## 2. Screen Inventory

Canonical route entries:
- `page.tsx` — Server Component route entry delegating to `AdminMembersDirectoryMain`.
- `loading.tsx` — layout-matching structural skeleton (`ADMIN_MEMBERS.LOADING_DIRECTORY`).
- `error.tsx` — localized client error boundary with Retry (`reportAdminError`).
- `not-found.tsx` — localized branded not-found view linking to `ADMIN_ROUTES.MEMBERS_DIRECTORY`.

Business category counts (35 executable files):
- `api/` (3): `admin_members_directory.query_keys.ts`, `admin_members_directory_api.ts`, `admin_members_directory_ledger.api.ts`
- `components/` (19): `AdminMembersDirectoryMain.tsx`, `AdminMembersDirectoryView.tsx`, `AdminMembersDirectoryKpiGrid.tsx`, `AdminMembersDirectoryMemberTable.tsx`, `AdminMembersDirectoryMemberTableToolbar.tsx`, `AdminMembersDirectoryMemberMobileCards.tsx`, `AdminMembersDirectoryTablePagination.tsx`, `AdminMembersDirectoryMemberForm.tsx`, `AdminMembersDirectoryMemberDetailCard.tsx`, `AdminMembersDirectoryDetailProfileTab.tsx`, `AdminMembersDirectoryDetailPaymentTab.tsx`, `AdminMembersDirectoryDetailOperationsTabs.tsx`, `AdminMembersDirectoryDetailModals.tsx`, `AdminMembersDirectorySecondaryViews.tsx`, `AdminMembersDirectoryRenewalsTabView.tsx`, `AdminMembersDirectoryDataToolsView.tsx`, `AdminMembersDirectoryBulkImportModal.tsx`, `AdminMembersDirectoryBulkImportPreview.tsx`, `AdminMembersDirectoryBulkWhatsAppModal.tsx`
- `constants/` (1): `admin_members_directory.constants.ts`
- `hooks/` (4): `useAdminMembersDirectoryMain.ts`, `useAdminMembersDirectoryMutations.ts`, `useAdminMembersDirectoryDerived.ts`, `useAdminMembersDirectoryUnsavedChangesGuard.ts`
- `schemas/` (1): `AdminMembersDirectorySchema.ts`
- `types/` (1): `AdminMembersDirectoryComponentTypes.ts`
- `utils/` (6): `adminMembersDirectoryDetailData.ts`, `adminMembersDirectoryDetailHtml.ts`, `adminMembersDirectoryRosterPrint.ts`, `adminMembersDirectorySpreadsheet.ts`, `formatAdminMembersDirectoryCurrency.ts`, `resolveAdminMembersDirectoryErrorMessage.ts`

## 3. Navigation Contract

- Canonical UI route: `/admin/admin_members/members_directory`.
- Config owner: `config/admin_members_directory.url_config.ts` exports strictly `ADMIN_MEMBERS_DIRECTORY_ROUTES` and `ADMIN_MEMBERS_DIRECTORY_API` (`as const`).
- Parent redirect shell `admin_members/page.tsx` redirects via `ADMIN_MEMBERS_DIRECTORY_ROUTES.ROOT`.
- Non-URL navigation, status enums, export options, and skeleton constants live in `constants/admin_members_directory.constants.ts`.

## 4. API Contract

Verified 1:1 against read-only backend `backend/src/backend-admin/admin-modules/admin-members/members-directory/`:
- `GET /api/v1/admin/members` — list members (`branchId`, `status`, `format`, `page`, `limit`, `search`)
- `GET /api/v1/admin/members/options` — plans, shifts, free seats, free lockers (`fetchAdminMembersDirectoryOptions` now throws `ApiResponseError` on failure instead of silently swallowing errors)
- `GET /api/v1/admin/members/:id` — member detail
- `GET /api/v1/admin/members/:id/ledger` — payment, waiver, incident, and activity ledger
- `POST /api/v1/admin/members` — enroll member (`Idempotency-Key` required)
- `PATCH /api/v1/admin/members/:id` — update member (`Idempotency-Key`)
- `POST /api/v1/admin/members/:id/waivers` — grant fee waiver (`Idempotency-Key` required)
- `DELETE /api/v1/admin/members/:id` — soft-delete member (`Idempotency-Key`)

All failure envelopes preserve `errorCode`, `statusCode`, and `requestId` in `ApiResponseError`.

## 5. Query Key Registry

- Canonical file: `api/admin_members_directory.query_keys.ts`
- Exports: `ADMIN_MEMBERS_DIRECTORY_QUERY_KEYS`, `buildMembersScopeKey()`
- Root namespace: `admin_members_directory`
- Scope includes `libraryId`, `branchId`, `userId`, and `role` (backward-compatible base shape when `userId`/`role` omitted).

## 6. Mutation Inventory

- `createAdminDirectoryMember` (`POST /api/v1/admin/members`) — UUIDv4 `Idempotency-Key`, invalidates `ADMIN_MEMBERS_DIRECTORY_QUERY_KEYS.all`, category capped to backend DTO `maxLength(64)`.
- `updateAdminDirectoryMember` (`PATCH /api/v1/admin/members/:id`) — UUIDv4 `Idempotency-Key`, reconciles `viewingMember` state & invalidates cache.
- `deleteAdminDirectoryMember` (`DELETE /api/v1/admin/members/:id`) — UUIDv4 `Idempotency-Key`, clears `viewingMember` & invalidates cache.
- `grantAdminMemberWaiver` (`POST /api/v1/admin/members/:id/waivers`) — UUIDv4 `Idempotency-Key`.

## 7. Permissions and Role Rules

- Backend guards: `JwtAuthGuard`, `RolesGuard`, `@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)`.
- Frontend query keys scoped by `getCurrentUser('admin')` (`userId`, `role`, `libraryId`). Live 401/403 runtime verification is `DEFERRED_TO_HOST_RUNTIME`.

## 8. State Ownership

- **Server state:** TanStack Query v5 in `useAdminMembersDirectoryMain.ts` with `prevScopeKeyRef` scope-gated `placeholderData` (no cross-branch/user/role stale data leak).
- **Transient UI state:** URL query parameter `?view=...` + local React state for active detail tab, modals, selections, and derived secondary views.

## 9. Offline and Reconnect Behavior

- `resolveAdminMembersDirectoryErrorMessage.ts` detects offline state, `AbortError`/timeout/408/504, and 5xx errors and renders localized fallbacks (`ERRORS_NETWORK`, `ERRORS_TIMEOUT`, `LOAD_FAILED`).

## 10. Security and PII Rules

- Zero raw `err.message`, stack traces, or backend exception codes surfaced for network/timeout/5xx errors in mutation toasts.
- Print HTML utilities escape all dynamic fields via `escapeHtml()` and set `noopener,noreferrer` + `opener = null`.
- CSV and Excel exports both apply formula-injection neutralization (`=`, `+`, `-`, `@`); Excel cells escape `&`, `<`, `>`, `"`, `'`.
- Zero `localStorage`/`sessionStorage` business persistence.

## 11. Accessibility Requirements

- Native `<progress value max aria-label>` replaces missing `admin-dynamic-width-*` bar in `AdminMembersDirectoryBulkWhatsAppModal.tsx`.
- Semantic Tailwind v3 focus rings (`focus-visible:ring-focus-ring`), `aria-pressed`/`aria-current` tabs, `role="alert"` error boundary, `role="status"` loading/not-found states.

## 12. Background Tasks

- None (no sockets, polling, or workers). Blob download object URLs are revoked via `URL.revokeObjectURL`.

## 13. Feature Flags

- None added. Demo/live boundaries strictly follow backend API responses and explicit test MSW handlers.

## 14. Cache Invalidation

- All create/update/delete/bulk-import mutations invalidate `ADMIN_MEMBERS_DIRECTORY_QUERY_KEYS.all`. Branch switch clears cache in `AdminBranchProvider`.

## 15. Migration and Rollback

- Non-URL constants moved cleanly from `config/admin_members_directory.url_config.ts` to `constants/admin_members_directory.constants.ts`. Parent shell `admin_members/page.tsx` uses `ADMIN_MEMBERS_DIRECTORY_ROUTES.ROOT`.

## 16. Test Coverage Map

- `tests/AdminMembersDirectoryCoreRegressionSuite.test.tsx` — 39 original regression tests preserved (import paths updated for `constants` + `url_config` Rule 11 split; zero assertions removed or weakened).
- `tests/AdminMembersNewControlsRegressionSuite.test.tsx` — 5 original regression tests preserved.
- `tests/AdminMembersDirectoryEnhancements.test.tsx` — targeted regression tests for Unit 3 repairs (`resolveAdminMembersDirectoryErrorMessage`, `userId`/`role` scope-key isolation, Excel HTML escaping & formula safety, native `<progress>` bar, EN/HI locale parity, `url_config` strict export boundary).
- `tests/harness/AdminMembersDirectoryHarness.tsx` and `tests/harness/bootstrap.ts`.

## 17. Architecture Exceptions & Rule 11 5-Gate Disposition (>25 Files)

- **Physical executable count:** **35** (>25 threshold).
- **5-Gate evaluation:**
  - (a) Single canonical route/tab: `/admin/admin_members/members_directory` (all secondary tabs are view states of the same member aggregate).
  - (b) Shared lifecycle/state: detail modals, bulk import, roster print, and waivers operate directly on the live `AdminMembersMember` list + selection state owned by `useAdminMembersDirectoryMain`.
  - (c) Counted business files: **35** (driven by fine-grained modal/tab component decomposition inside one feature).
  - (d) Standalone testability: self-contained harness, MSW handlers, and `contracts/host-stubs.d.ts`.
  - (e) Backend aggregate 1:1 ownership: single NestJS module (`admin-members/members-directory`) owns all 8 endpoints under `/api/v1/admin/members`.
- **Disposition:** `COHESIVE_SINGLE_BACKEND_AGGREGATE_NO_SPLIT` — not split unilaterally to preserve the canonical URL, backend 1:1 module mapping, and existing test invariants. If a future product decision separates Bulk Communications / Data Import into dedicated routes with separate backend modules, re-evaluate then.
- **Print HTML CSS exception:** `adminMembersDirectoryDetailHtml.ts`, `adminMembersDirectoryRosterPrint.ts`, and `adminMembersDirectorySpreadsheet.ts` contain standalone print/Excel document CSS hex colors (not React UI JSX).

## 18. Known Contract Gaps

- `ADMIN_SHELL` namespace warning appears in pre-existing Vitest stderr from child shell mocks; `ADMIN_MEMBERS` itself has 0 missing keys in EN/HI and merged catalogs.
- Live runtime/browser/Playwright verification is waived per explicit user directive (`no runtime ...checks needed... aage no runtime always`).

## 19. Rule Compliance Checklist

- [x] `url_config.ts` exports strictly `ADMIN_MEMBERS_DIRECTORY_ROUTES` and `ADMIN_MEMBERS_DIRECTORY_API`.
- [x] All 8 endpoints verified 1:1 against backend controllers.
- [x] `ApiResponseError` preserves `errorCode`, `statusCode`, `requestId`; `fetchAdminMembersDirectoryOptions` fails closed.
- [x] `userId`/`role` query-key isolation and scope-gated `placeholderData`.
- [x] Safe error masking + localized mutation/derived toasts.
- [x] Hard line ceilings satisfied (`comp ≤ 300`, `hook ≤ 150`, `util ≤ 120`, `schema/type/api ≤ 200`).
- [x] All 120 missing Tailwind v3 CSS tokens fixed + native `<progress>` bar.
- [x] Excel HTML escaping, formula-injection neutralization, and dynamic minor-unit divisor fixed.
- [x] Structural skeleton `loading.tsx`, localized `not-found.tsx`, 1:1 `contracts/host-stubs.d.ts`.
- [x] EN/HI locales synced with `frontend/src/lib/locales/admin_merged_{en,hi}.json`.
- [ ] Live server/browser/Playwright E2E — waived (`DEFERRED_TO_HOST_RUNTIME`).

## 20. Standalone Run, Mock & Test Harness

- Fixtures: `mocks/fixtures/AdminMembersDirectoryFixtures.ts` (imports strictly from `url_config` and `constants`).
- Eight-state scenario catalog: `mocks/scenarios/admin_members_directory.scenarios.ts`.
- Host contracts: `contracts/host-stubs.d.ts` (1:1 ambient stubs, zero wildcard `@/components/ui/*`).

## 21. Module Portability & Host Integration Guide

- Folder: `frontend/src/app/frontend_admin/admin_members/members_directory/`
- Requires Next.js 14 App Router, React 18, Tailwind v3.4, TanStack Query v5, `next-intl` v3, `lucide-react`, `sonner`, `date-fns`, `zod`, and host `@/lib/{api,apiSchema,auth,display_value,errorMonitoring}`.
- Locale namespace: `ADMIN_MEMBERS`.

## 22. Deliverables & Version History

- **2026-12-19 (Unit 3 Audit & Repair):**
  - Strictly scoped `config/admin_members_directory.url_config.ts` to `_ROUTES` & `_API`; moved non-URL constants to `constants/admin_members_directory.constants.ts`.
  - Preserved `errorCode`/`statusCode`/`requestId` across all API functions; removed silent empty-array swallow in `fetchAdminMembersDirectoryOptions`.
  - Added `utils/resolveAdminMembersDirectoryErrorMessage.ts`, `userId`/`role` query-key isolation, scope-gated `placeholderData`, and localized toast strings across mutation/derived hooks.
  - Fixed Excel HTML escaping + formula-injection guard and replaced hardcoded `/ 100` currency divisors in RosterPrint & Spreadsheet utils.
  - Fixed 120 missing Tailwind v3 CSS tokens across 19 files and replaced `admin-dynamic-width-*` with native `<progress>`.
  - Upgraded `loading.tsx`, `error.tsx`, `not-found.tsx`, `contracts/host-stubs.d.ts`, EN/HI locales + merged catalogs, doc trio, and added `tests/AdminMembersDirectoryEnhancements.test.tsx`.
- **2026-12-20 (Unit 21 Audit & Repair):**
  - Switched HTTP status constants to `http-status-codes` `StatusCodes` (`constants/admin_members_directory.constants.ts`).
  - Fixed UTC `.toISOString().slice(0, 10)` bug in `useAdminMembersDirectoryMutations.ts` via `toLocalCalendarIsoDate()`, and upgraded `handleSaveDemoMember`/`handleAddMember` idempotency fingerprints to full-payload `JSON.stringify`.
  - Replaced arbitrary Tailwind pixel widths (`min-w-[70px]`, `min-w-[200px]`, `min-w-[160px]`, `min-h-[180px]`) and `focus:ring-primary` with canonical Tailwind v3 tokens (`min-w-20`, `min-w-48`, `min-w-40`, `min-h-44`, `focus-visible:ring-focus-ring`).
  - **2026-12-26 (Unit 21 Combined Audit & Repair):**
    - Hardened `resolveAdminMembersDirectoryErrorMessage.ts` with `UNSAFE_MESSAGE_PATTERN` (PG/SQL/ORM masking), `TIMEOUT`/`NETWORK_ERROR` `errorCode` checks, and `RAW_BACKEND_CODE_PATTERN` `{4,}`.
    - Updated `contracts/host-stubs.d.ts` from stale `AdminBranchProvider` to `@/app/frontend_admin/lib/adminBranchContext` (+3 opt. props) and added `@/lib/toast`.
    - Converted all 28 physical RTL classes across 14 components (`start-`/`end-`/`ps-`/`pe-`/`ms-`/`me-`/`text-start`/`text-end`).
    - Synced `FE_EXEC=39` (`COHESIVE_SINGLE_BACKEND_AGGREGATE_NO_SPLIT`), `13` BE routes (incl. metadata-options & renewal-reminders).
    - Open `⚠️` notes: `AdminMembersDirectoryDetailModals.tsx` Devanagari option labels & `locales/*_hi.json`; `adminMembersDirectoryDetailHtml.ts` & `RosterPrint.ts` retain escaped `document.write` + `opener=null`; live server boot (`00.07`/`00.11`/`10`), `00.05`, `28`/`29`, and FE SCA (`4` vulns) remain open.

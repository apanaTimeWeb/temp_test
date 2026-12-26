---
feature: "admin_members_enquiries"
owner_role: "admin"
module_version: 1
api_contract_source: "verified-backend-controller"
last_verified_date: "2026-12-26"
last_verified_commit: "working-tree-unit-22"
documentation_status: "current"
portability_score: "8/8"
---

# Members Enquiries (CRM) — Autonomous Submodule Specification

Current working-tree inventory (2026-12-26): **42 total files** (**26 executable business source files**; **4 route entries**; **3 docs**; **1 url_config**; **1 host-stubs contract**; **2 locale catalogs**; **5 test/harness files**). Rule 11 status: **COMPLIANT** (single cohesive CRM backend aggregate under `/api/v1/admin/crm`).

## 1. Scope and Non-Scope

This submodule owns `/admin/admin_members/members_enquiries`, including the Kanban/Table enquiry pipeline, lead creation (`?view=enquiries%2Fadd`), enquiry detail & follow-up timeline (`?view=enquiries%2Fdetail&id=...`), bulk CSV import, bulk WhatsApp queue, roster print, and CSV/Excel export.

## 2. Screen Inventory

Canonical route entries:
- `page.tsx` — route shell dispatching list, add, and detail views.
- `loading.tsx` — structural skeleton (`ADMIN_ENQUIRIES.LOADING_ENQUIRIES`).
- `error.tsx` — localized error boundary with Retry (`reportAdminError`).
- `not-found.tsx` — localized branded not-found view linking to `ADMIN_ROUTES.MEMBERS_ENQUIRIES`.

Business source files (24):
- `api/` (3): `admin_members_enquiries.query_keys.ts`, `admin_members_enquiries_api.ts`, `admin_members_enquiries_options.api.ts`
- `components/` (11): `AdminEnquiriesEnquiryKanbanCard.tsx`, `AdminMembersEnquiriesAddPage.tsx`, `AdminMembersEnquiriesBulkWhatsAppModal.tsx`, `AdminMembersEnquiriesDetailModal.tsx`, `AdminMembersEnquiriesEnquiryDetailPageView.tsx`, `AdminMembersEnquiriesFollowUpTimeline.tsx`, `AdminMembersEnquiriesHeaderKpis.tsx`, `AdminMembersEnquiriesImportModal.tsx`, `AdminMembersEnquiriesImportPreview.tsx`, `AdminMembersEnquiriesPageView.tsx`, `AdminMembersEnquiriesTable.tsx`
- `constants/` (1): `admin_members_enquiries.constants.ts`
- `hooks/` (4): `useAdminMembersEnquiriesAddHook.ts`, `useAdminMembersEnquiriesEnquiryDetailPage.tsx`, `useAdminMembersEnquiriesPage.tsx`, `useAdminMembersEnquiriesUnsavedChangesGuard.ts`
- `schemas/` (1): `AdminMembersEnquiriesSchema.ts`
- `types/` (1): `AdminMembersEnquiriesComponentTypes.ts`
- `utils/` (3): `AdminMembersEnquiriesExportHelpers.ts`, `AdminMembersEnquiriesTextUtils.ts`, `resolveAdminMembersEnquiriesErrorMessage.ts`

## 3. Navigation Contract

- Canonical UI route: `/admin/admin_members/members_enquiries`.
- Config owner: `config/admin_members_enquiries.url_config.ts` exports strictly `ADMIN_MEMBERS_ENQUIRIES_ROUTES` and `ADMIN_MEMBERS_ENQUIRIES_API` (`as const`).
- Non-URL status/source/Kanban/skeleton constants live in `constants/admin_members_enquiries.constants.ts`.

## 4. API Contract

Verified 1:1 against read-only backend `backend/src/backend-admin/admin-modules/admin-members/members-enquiries/`:
- `GET /api/v1/admin/crm` — list enquiries (`branchId`, `status`, `format`, `page`, `limit`, `search`)
- `GET /api/v1/admin/crm/staff` — active staff dropdown options
- `GET /api/v1/admin/crm/shifts` — active shift dropdown options
- `GET /api/v1/admin/crm/:id` — enquiry detail & follow-ups
- `POST /api/v1/admin/crm` — create enquiry (`Idempotency-Key` required)
- `PATCH /api/v1/admin/crm/:id/status` — update stage (`Idempotency-Key`)
- `POST /api/v1/admin/crm/:id/follow-ups` — add follow-up (`Idempotency-Key` required)

All API helpers preserve `errorCode`, `statusCode`, and `requestId` on `ApiResponseError` via `toApiError()`.

## 5. Query Key Registry

- Canonical file: `api/admin_members_enquiries.query_keys.ts`
- Exports: `ADMIN_MEMBERS_ENQUIRIES_QUERY_KEYS`, `buildEnquiriesScopeKey()`
- Scope includes `libraryId`, `branchId`, `userId`, and `role` (backward-compatible base shape when omitted).

## 6. Mutation Inventory

- `createAdminEnquiry` (`POST /api/v1/admin/crm`) — UUIDv4 `Idempotency-Key`.
- `updateAdminEnquiryStatus` (`PATCH /api/v1/admin/crm/:id/status`) — UUIDv4 `Idempotency-Key`.
- `addAdminEnquiryFollowUp` (`POST /api/v1/admin/crm/:id/follow-ups`) — UUIDv4 `Idempotency-Key`.
- Bulk CSV import runs `createAdminEnquiry` per row with fresh UUIDv4 `Idempotency-Key`.

## 7. Permissions and Role Rules

- Backend guards: `JwtAuthGuard`, `RolesGuard`, `@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)`.
- Frontend query keys scoped by `getCurrentUser('admin')` (`userId`, `role`, `libraryId`). Live 401/403 runtime verification is `DEFERRED_TO_HOST_RUNTIME`.

## 8. State Ownership

- **Server state:** TanStack Query v5 with `prevScopeKeyRef` scope-gated `placeholderData` in `useAdminMembersEnquiriesPage.tsx`.
- **Transient UI state:** URL query params (`displayMode`, `search`, `statusFilter`) + local modal/selection state.

## 9. Offline and Reconnect Behavior

- `resolveAdminMembersEnquiriesErrorMessage.ts` masks offline, timeout/408/504, and 5xx errors into localized keys (`ERRORS_NETWORK`, `ERRORS_TIMEOUT`, `LOAD_FAILED`).

## 10. Security and PII Rules

- Zero raw `err.message`, stack traces, or backend exception codes surfaced in detail mutation toasts.
- CSV & Excel exports apply formula-injection neutralization (`=`, `+`, `-`, `@`); Excel escapes `&`, `<`, `>`, `"`, `'`.
- Print HTML escapes every interpolated field with `escapeEnquiriesHtml()` and sets `noopener,noreferrer` + `opener = null`.

## 11. Accessibility Requirements

- Native `<progress value max aria-label>` replaces missing `admin-dynamic-width-*` bar in `AdminMembersEnquiriesBulkWhatsAppModal.tsx`.
- Semantic Tailwind v3 focus rings (`focus-visible:ring-focus-ring`), `role="alert"` error boundary, `role="status"` loading/not-found states.

## 12. Background Tasks

- None (no sockets, polling, or timers). Download blob URLs are revoked via `URL.revokeObjectURL`.

## 13. Feature Flags

- None introduced.

## 14. Cache Invalidation

- Create/import invalidate `ADMIN_MEMBERS_ENQUIRIES_QUERY_KEYS.lists()`; status/follow-up invalidate `ADMIN_MEMBERS_ENQUIRIES_QUERY_KEYS.all`.

## 15. Migration and Rollback

- Non-URL constants relocated from `url_config.ts` to `constants/admin_members_enquiries.constants.ts`.

## 16. Test Coverage Map

- `tests/AdminMembersEnquiriesImportModal.test.tsx` — 1 original test preserved.
- `tests/AdminMembersEnquiriesNonMockRegressionSuite.test.tsx` — 15 original tests preserved (route imports updated to `ADMIN_MEMBERS_ENQUIRIES_ROUTES`).
- `tests/AdminMembersEnquiriesEnhancements.test.tsx` — 6 new regression tests (`url_config` strict exports, safe error masking, `userId`/`role` scope-key isolation, Excel XSS/formula safety, native `<progress>` bar, EN/HI locale parity).

## 17. Architecture Exceptions

- `utils/AdminMembersEnquiriesExportHelpers.ts` contains standalone print/Excel HTML CSS hex colors (detached browser print / `.xls` documents do not load Tailwind CSS).

## 18. Known Contract Gaps

- Live server/browser/Playwright runtime checks waived per explicit user directive (`no runtime ...checks needed... aage no runtime always`).

## 19. Rule Compliance Checklist

- [x] `url_config.ts` exports strictly `ADMIN_MEMBERS_ENQUIRIES_ROUTES` and `ADMIN_MEMBERS_ENQUIRIES_API`.
- [x] All 7 CRM endpoints verified 1:1 against backend controllers.
- [x] `ApiResponseError` preserves `errorCode`, `statusCode`, `requestId`.
- [x] `userId`/`role` query-key isolation and scope-gated `placeholderData`.
- [x] Safe error masking + localized status/follow-up toasts.
- [x] Hard line ceilings satisfied (`comp ≤ 300`, `hook ≤ 150`, `util ≤ 120`, `schema/type/api ≤ 200`).
- [x] All 103 missing Tailwind v3 CSS tokens fixed + native `<progress>` bar.
- [x] Excel HTML escaping + formula-injection neutralization.
- [x] Structural skeleton `loading.tsx`, localized `not-found.tsx`, 1:1 `contracts/host-stubs.d.ts`.
- [x] EN/HI locales synced with `frontend/src/lib/locales/admin_merged_{en,hi}.json`.
- [ ] Live server/browser/Playwright E2E — waived (`DEFERRED_TO_HOST_RUNTIME`).

## 20. Standalone Run, Mock & Test Harness

- Harness: `tests/harness/AdminMembersEnquiriesHarness.tsx`, `tests/harness/bootstrap.ts`.
- Host contracts: `contracts/host-stubs.d.ts` (1:1 ambient stubs, zero wildcard `@/components/ui/*`).

## 21. Module Portability & Host Integration Guide

- Folder: `frontend/src/app/frontend_admin/admin_members/members_enquiries/`
- Locale namespace: `ADMIN_ENQUIRIES`.

## 22. Deliverables & Version History

- **2026-12-19 (Unit 4 Audit & Repair):**
  - Strictly scoped `url_config.ts` to `_ROUTES` & `_API`; moved non-URL constants to `constants/admin_members_enquiries.constants.ts`.
  - Added `toApiError()` preserving `errorCode`/`statusCode`/`requestId` across API files.
  - Added `utils/resolveAdminMembersEnquiriesErrorMessage.ts`, `userId`/`role` query-key isolation, scope-gated `placeholderData`, and localized detail mutation toasts.
  - Fixed Excel HTML escaping + formula-injection guard.
  - Fixed all 103 missing Tailwind v3 tokens and replaced `admin-dynamic-width-*` with native `<progress>`.
  - Upgraded `loading.tsx`, `error.tsx`, `not-found.tsx`, `contracts/host-stubs.d.ts`, EN/HI locales + merged catalogs, doc trio, and added `tests/AdminMembersEnquiriesEnhancements.test.tsx`.
- **2026-12-20 (Unit 22 Audit & Repair):**
  - Switched HTTP status constants to `http-status-codes` `StatusCodes` (`constants/admin_members_enquiries.constants.ts`).
  - Fixed UTC `.toISOString().slice(0, 10)` bugs in `admin_members_enquiries_api.ts`, `useAdminMembersEnquiriesAddHook.ts`, and `AdminMembersEnquiriesEnquiryDetailPageView.tsx` (local calendar dates).
  - Replaced `min-h-[400px]` → `min-h-96` in `AdminMembersEnquiriesEnquiryDetailPageView.tsx`.
  - Fixed fail-open branch filter (`: true` leak when `branchId`/`preferredBranch` missing) in `useAdminMembersEnquiriesPage.tsx`.
  - Upgraded `submitEnquiry` and `addFollowUp` idempotency fingerprints to full-payload `JSON.stringify`.
  - **2026-12-26 (Unit 22 Combined Audit & Repair):**
    - Hardened `resolveAdminMembersEnquiriesErrorMessage.ts` with `UNSAFE_MESSAGE_PATTERN`, `TIMEOUT`/`NETWORK_ERROR` `errorCode` checks, and `RAW_BACKEND_CODE_PATTERN` `{4,}`.
    - Updated `contracts/host-stubs.d.ts` from stale `AdminBranchProvider` to `@/app/frontend_admin/lib/adminBranchContext` (+3 opt. props) and added `@/lib/toast`.
    - Converted all 22 physical RTL classes across 8 components + `constants/admin_members_enquiries.constants.ts` to logical CSS (`start-`/`end-`/`ps-`/`ms-`/`border-s-4`/`text-start`).
    - Synced `FE_EXEC=26` and all 9 BE routes (incl. `PATCH /:id` & `DELETE /:id`).
    - Open `⚠️` notes: `AdminMembersEnquiriesExportHelpers.ts` retains escaped `document.write` + `opener=null`; live server boot (`00.07`/`00.11`/`10`), `00.05`, `28`/`29`, and FE SCA (`4` vulns) remain open.

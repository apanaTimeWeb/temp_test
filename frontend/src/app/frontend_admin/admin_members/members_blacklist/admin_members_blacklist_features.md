---
feature: "admin_members_blacklist"
owner_role: "admin"
module_version: 1
api_contract_source: "verified-backend-controller"
last_verified_date: "2026-12-26"
last_verified_commit: "working-tree-unit-5"
documentation_status: "current"
portability_score: "8/8"
---

# Members Blacklist — Autonomous Submodule Specification

Current working-tree inventory (2026-12-19): **36 total files** (**17 executable business source files**, target 5–20; **4 route entries**; **3 docs**; **1 url_config**; **1 host-stubs contract**; **2 locale catalogs**; **1 mock scenario file**; **7 test/harness files**). Rule 11 status: **COMPLIANT**.

## 1. Scope and Non-Scope

This submodule owns `/admin/admin_members/members_blacklist`, providing disciplinary blacklist management, network-wide vs. branch bans, pardon/revocation workflow, detail dossier, disciplinary memo & roster print, and CSV/Excel export.

## 2. Screen Inventory

Canonical route entries: `page.tsx`, `loading.tsx` (structural skeleton), `error.tsx` (localized retry boundary), `not-found.tsx` (localized link to `ADMIN_ROUTES.MEMBERS_BLACKLIST`).

Business source files (17):
- `api/` (2): `admin_members_blacklist.query_keys.ts`, `admin_members_blacklist_api.ts`
- `components/` (7): `AdminMembersBlacklistActionModals.tsx`, `AdminMembersBlacklistDetailDossier.tsx`, `AdminMembersBlacklistFormDialog.tsx`, `AdminMembersBlacklistKpiGrid.tsx`, `AdminMembersBlacklistMain.tsx`, `AdminMembersBlacklistRecordsSection.tsx`, `AdminMembersBlacklistRecordsTable.tsx`
- `constants/` (1): `admin_members_blacklist.constants.ts`
- `hooks/` (2): `useAdminMembersBlacklistState.ts`, `useAdminMembersBlacklistUnsavedChangesGuard.ts`
- `schemas/` (1): `AdminMembersBlacklistSchema.ts`
- `types/` (1): `AdminMembersBlacklistTypes.ts`
- `utils/` (3): `adminMembersBlacklistCsvExcel.ts`, `adminMembersBlacklistPrintHtml.ts`, `resolveAdminMembersBlacklistErrorMessage.ts`

## 3. Navigation Contract

- Canonical UI route: `/admin/admin_members/members_blacklist`.
- Config owner: `config/admin_members_blacklist.url_config.ts` exports strictly `ADMIN_MEMBERS_BLACKLIST_ROUTES` and `ADMIN_MEMBERS_BLACKLIST_API` (`as const`).

## 4. API Contract

Verified 1:1 against read-only backend `backend/src/backend-admin/admin-modules/admin-members/members-blacklist/`:
- `GET /api/v1/admin/members/blacklist` — list entries (`branchId`, `status`, `format`, `page`, `limit`, `search`)
- `POST /api/v1/admin/members/blacklist` — create blacklist entry (`Idempotency-Key` required)
- `PATCH /api/v1/admin/members/blacklist/:id/revoke` — revoke/pardon ban (`Idempotency-Key`)

All failure envelopes preserve `errorCode`, `statusCode`, and `requestId` in `ApiResponseError`.

## 5. Query Key Registry

- Canonical file: `api/admin_members_blacklist.query_keys.ts`
- Exports: `ADMIN_BLACKLIST_QUERY_KEYS`, `buildBlacklistScopeKey()`
- Scope includes `libraryId`, `branchId`, `userId`, and `role` (backward-compatible base shape when omitted).

## 6. Mutation Inventory

- `createAdminBlacklistEntry` (`POST /api/v1/admin/members/blacklist`) — UUIDv4 `Idempotency-Key`, invalidates `ADMIN_BLACKLIST_QUERY_KEYS.all`.
- `revokeAdminBlacklistEntry` (`PATCH /api/v1/admin/members/blacklist/:id/revoke`) — UUIDv4 `Idempotency-Key`, reconciles `selectedRecord` & invalidates cache.

## 7. Permissions and Role Rules

- Backend guards: `JwtAuthGuard`, `RolesGuard`, `@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)`.
- Frontend scopes query keys with `getCurrentUser('admin')`. Live 401/403 verification is `DEFERRED_TO_HOST_RUNTIME`.

## 8. State Ownership

- **Server state:** TanStack Query v5 with `prevScopeKeyRef` scope-gated `placeholderData` inside `useAdminMembersBlacklistState.ts`.
- **Transient UI state:** Local React state for dialogs and selected dossier record.

## 9. Offline and Reconnect Behavior

- `resolveAdminMembersBlacklistErrorMessage.ts` masks offline, timeout/408/504, and 5xx errors into localized keys (`ERRORS_NETWORK`, `ERRORS_TIMEOUT`, `LOAD_FAILED`, `MUTATION_BLOCKED`).

## 10. Security and PII Rules

- `escapeBlacklistHtml()` now escapes all 5 HTML entities (`&`, `<`, `>`, `"`, `'`); Excel export headers and cells apply both HTML escaping and formula-injection neutralization (`=`, `+`, `-`, `@`).
- Zero raw `err.message`, stack traces, or backend exception codes surfaced in mutation toasts.
- Zero `localStorage`/`sessionStorage` business persistence.

## 11. Accessibility Requirements

- Structural skeleton `loading.tsx`, `role="alert"` error boundary, `role="status"` not-found view, `focus-visible:ring-focus-ring`, `min-h-11` interactive targets.

## 12. Background Tasks

- None (no sockets, polling, or timers). Download blob URLs are revoked via `URL.revokeObjectURL`.

## 13. Feature Flags

- None introduced.

## 14. Cache Invalidation

- Create and revoke/pardon invalidate `ADMIN_BLACKLIST_QUERY_KEYS.all`. Branch switch clears cache in `AdminBranchProvider`.

## 15. Migration and Rollback

- Canonical route unchanged; non-API compatibility aliases removed from `url_config.ts`.

## 16. Test Coverage Map

- `tests/AdminMembersBlacklistApi.test.ts` — 4 tests (updated import to `ADMIN_MEMBERS_BLACKLIST_API.LIST`).
- `tests/AdminMembersBlacklistRecordsTable.test.tsx` — 1 test.
- `tests/AdminMembersBlacklistNonMockRegressionSuite.test.tsx` — 14 tests.
- `tests/AdminMembersBlacklistDisciplinaryGovernance.test.tsx` — 4 tests.
- `tests/AdminMembersBlacklistEnhancements.test.tsx` — 5 new regression tests (`url_config` strict exports, safe error masking, `userId`/`role` scope-key isolation, full HTML escaping + formula neutralization in Excel export, EN/HI locale parity).

## 17. Architecture Exceptions

- `utils/adminMembersBlacklistCsvExcel.ts` and `utils/adminMembersBlacklistPrintHtml.ts` contain standalone print/Excel document CSS hex colors (detached browser print / `.xls` documents do not load Tailwind CSS).

## 18. Known Contract Gaps

- Live server/browser/Playwright runtime checks waived per explicit user directive (`no runtime ...checks needed... aage no runtime always`).

## 19. Rule Compliance Checklist

- [x] `url_config.ts` exports strictly `ADMIN_MEMBERS_BLACKLIST_ROUTES` and `ADMIN_MEMBERS_BLACKLIST_API`.
- [x] All 3 blacklist endpoints verified 1:1 against backend controllers.
- [x] 17 executable business source files (within Rule 11 5–20 target).
- [x] `ApiResponseError` preserves `errorCode`, `statusCode`, `requestId`.
- [x] `userId`/`role` query-key isolation and scope-gated `placeholderData`.
- [x] Safe error masking + localized mutation toasts.
- [x] Full 5-entity `escapeBlacklistHtml()` + Excel formula-injection neutralization.
- [x] Hard line ceilings satisfied (`comp ≤ 300`, `hook ≤ 150`, `util ≤ 120`, `schema/type/api ≤ 200`).
- [x] All 24 missing Tailwind v3 CSS tokens fixed.
- [x] Structural skeleton `loading.tsx`, localized `not-found.tsx`, 1:1 `contracts/host-stubs.d.ts`.
- [x] EN/HI locales synced with `frontend/src/lib/locales/admin_merged_{en,hi}.json`.
- [ ] Live server/browser/Playwright E2E — waived (`DEFERRED_TO_HOST_RUNTIME`).

## 20. Standalone Run, Mock & Test Harness

- Scenarios: `mocks/scenarios/admin_members_blacklist.scenarios.ts`.
- Harness: `tests/harness/AdminMembersBlacklistHarness.tsx`, `tests/harness/bootstrap.ts`.
- Host contracts: `contracts/host-stubs.d.ts` (1:1 ambient stubs, zero wildcard `@/components/ui/*`).

## 21. Module Portability & Host Integration Guide

- Folder: `frontend/src/app/frontend_admin/admin_members/members_blacklist/`
- Locale namespace: `ADMIN_BLACKLIST`.

## 22. Deliverables & Version History

- **2026-12-19 (Unit 5 Audit & Repair):**
  - Strictly scoped `url_config.ts` to `_ROUTES` & `_API`.
  - Converted API errors to `ApiResponseError` preserving `errorCode`, `statusCode`, `requestId`.
  - Added `resolveAdminMembersBlacklistErrorMessage.ts`, `userId`/`role` query-key isolation, scope-gated `placeholderData`, and localized blacklist/pardon toasts.
  - Hardened `escapeBlacklistHtml()` (`&`, `<`, `>`, `"`, `'`) and added Excel cell/header formula-injection neutralization.
  - Fixed all 24 missing Tailwind v3 tokens; upgraded `loading.tsx`, `error.tsx`, `not-found.tsx`, `contracts/host-stubs.d.ts`, EN/HI locales + merged catalogs, doc trio, and added `tests/AdminMembersBlacklistEnhancements.test.tsx`.
- **2026-12-20 (Unit 19 Audit & Repair):**
  - Replaced hardcoded HTTP status numbers in `constants/admin_members_blacklist.constants.ts` with `http-status-codes` `StatusCodes`.
  - Replaced `min-w-[240px]` → `min-w-60` and `focus:ring-primary` → `focus-visible:ring-focus-ring` in `AdminMembersBlacklistRecordsTable.tsx`.
  - Fixed fail-open branch filter (`!r.branch` leak & `branchId` fallthrough) in `AdminMembersBlacklistMain.tsx`.
  - Upgraded `submit` & `runRevoke` idempotency fingerprints in `useAdminMembersBlacklistState.ts` to full-payload `JSON.stringify`.
  - Open `⚠️` notes: mixed Devanagari labels in JSX/print/WhatsApp templates (`AdminMembersBlacklistFormDialog.tsx`, `adminMembersBlacklistPrintHtml.ts`, `adminMembersBlacklistCsvExcel.ts`), Devanagari in `locales/admin_members_blacklist_hi.json`, raw `sonner` imports (host `src/lib/toast.ts` missing), and live runtime/CI blockers.
- **2026-12-26 (Unit 19 Deep Audit & Repair):**
  - Hardened `resolveAdminMembersBlacklistErrorMessage.ts` (`UNSAFE_MESSAGE_PATTERN`, `errorCode === 'TIMEOUT'|'NETWORK_ERROR'`, `RAW_BACKEND_CODE_PATTERN` `>=4` chars); synced `contracts/host-stubs.d.ts` to `@/app/frontend_admin/lib/adminBranchContext`; switched physical directional classes to RTL logical utilities across `KpiGrid`, `RecordsSection`, and `RecordsTable`; expanded `AdminMembersBlacklistEnhancements.test.tsx`.

---
feature: "admin_finance_auto_suspend"
owner_role: "admin"
module_version: 1
api_contract_source: "nestjs-source-verified"
last_verified_date: "2026-12-20"
last_verified_commit: "WORKING_TREE_UNIT13_VERIFIED_RUNTIME_DEFERRED"
documentation_status: "current"
portability_score: "STANDALONE_TSC_PASS"
---

# Finance Auto-Suspend — Autonomous Submodule Specification

## 1. Scope and Non-Scope
- Owner: `frontend/src/app/frontend_admin/admin_finance/finance_auto_suspend`
- Backend owner (read-only): `backend/src/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-controllers/admin-finance-auto-suspend-{query,command}.controller.ts`
- Non-scope: payments ledger, refunds, referrals, security deposits, and sibling submodules.

## 2. Screen Inventory
- Route entry: `page.tsx` → `components/AdminFinanceAutoSuspendMain.tsx` (`AdminErrorBoundary`) → `components/AdminFinanceAutoSuspendPage.tsx`.
- Boundary routes: `layout.tsx`, `loading.tsx` (client structural skeleton), `error.tsx` (localized retry boundary), `not-found.tsx`.
- Business source files (**19 executable files** — Rule 11 target 5–20 compliant):
  - `components/` (8): `AdminFinanceAutoSuspendMain.tsx`, `AdminFinanceAutoSuspendPage.tsx`, `AdminFinanceAutoSuspendKpiGrid.tsx`, `AdminFinanceAutoSuspendToolbar.tsx`, `AdminFinanceAutoSuspendTable.tsx`, `AdminFinanceAutoSuspendEmptyState.tsx`, `AdminFinanceAutoSuspendKioskModal.tsx`, `AdminFinanceAutoSuspendWhatsAppModal.tsx`.
  - `hooks/` (2): `useAdminFinanceAutoSuspendData.ts`, `useAdminFinanceAutoSuspendMutations.ts`.
  - `api/` (2): `admin_finance_auto_suspend.query_keys.ts`, `admin_finance_auto_suspend.api.ts`.
  - `constants/` (1): `admin_finance_auto_suspend.constants.ts`.
  - `schemas/` (1): `admin_finance_auto_suspend.schemas.ts`.
  - `types/` (1): `AdminFinanceAutoSuspendTypes.ts`.
  - `utils/` (4): `adminFinanceAutoSuspendExport.ts`, `adminFinanceAutoSuspendMapper.ts`, `formatAdminFinanceAutoSuspendCurrency.ts`, `resolveAdminFinanceAutoSuspendErrorMessage.ts`.

## 3. Navigation Contract
- Canonical UI route: `ADMIN_FINANCE_AUTO_SUSPEND_ROUTES.ROOT` (`/admin/admin_finance/finance_auto_suspend`).
- Config file: `config/admin_finance_auto_suspend.url_config.ts` (strictly exports only `ADMIN_FINANCE_AUTO_SUSPEND_ROUTES` and `ADMIN_FINANCE_AUTO_SUSPEND_API`).
- URL query params: `q`, `shift`, `overdue`, `page`.

## 4. API Contract (1:1 Backend Owner Verified)
Base prefix: `/api/v1/admin/finance/auto-suspend` (`JwtAuthGuard`, `RolesGuard`, `@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)`).
- `GET` `ADMIN_FINANCE_AUTO_SUSPEND_API.RULES` — `listRules`.
- `PUT` `ADMIN_FINANCE_AUTO_SUSPEND_API.RULES` — `upsertRule` (`IdempotencyInterceptor`).
- `GET` `ADMIN_FINANCE_AUTO_SUSPEND_API.MEMBERS` — `listSuspendedMembers`.
- `POST` `ADMIN_FINANCE_AUTO_SUSPEND_API.EXECUTE(branchId)` — `executeRun` (required `Idempotency-Key`).
- `PATCH` `ADMIN_FINANCE_AUTO_SUSPEND_API.MEMBER_BY_ID(memberId)` — `restoreMember` (required `Idempotency-Key`).

## 5. Query Key Registry
- Registry: `api/admin_finance_auto_suspend.query_keys.ts` (`ADMIN_FINANCE_AUTO_SUSPEND_QUERY_KEYS`, `buildAutoSuspendScopeKey`).
- Scoped by `libraryId`, `branchId`, `userId`, and optional `role` from `getCurrentUser('admin')`.
- Both `rulesQuery` and `membersQuery` gate `placeholderData` via dedicated `prevRulesScopeRef` / `prevMembersScopeRef`.

## 6. State Management
- Server state: TanStack Query v5 (`useAdminFinanceAutoSuspendData`, `useAdminFinanceAutoSuspendMutations`).
- Transient UI state: React state + URL query params.

## 7. Forms and Validation
- WhatsApp reminder modal, Turnstile QR kiosk simulator modal, search/shift/overdue filter toolbar, sortable paginated defaulters table.

## 8. Mutations & Idempotency
- Restore member, toggle grace days, and execute auto-suspend all pass per-intent UUIDv4 `Idempotency-Key`, enforce `isMutating` double-submit guards, and invalidate both `rules` and `suspendedMembers` queries on success.
- Zero optimistic success before server confirmation.

## 9. Security & Privacy
- `assertApiSuccess()` preserves `errorCode`, `statusCode`, `requestId` on `ApiResponseError`.
- `resolveAdminFinanceAutoSuspendErrorMessage()` blocks `>= 500`, `408`/`504`, `navigator.onLine === false`, raw uppercase backend error codes, and SQL/ORM/stack error leaks across the page alert banner and all 3 mutation error toasts.
- `escapeAutoSuspendCsvCell()` neutralizes CSV formula injection (`=`, `+`, `-`, `@`) while preserving finite numbers.
- Phone numbers are masked in the table display.

## 10. Error & Loading Boundaries
- `loading.tsx`: `'use client'` structural skeleton (`role="status"`, `aria-busy="true"`, `sr-only`, `LOADING_LABEL`).
- `error.tsx`: localized retry boundary with `reportAdminError`.
- `not-found.tsx`: links to `ADMIN_FINANCE_AUTO_SUSPEND_ROUTES.ROOT`.
- `AdminFinanceAutoSuspendMain.tsx`: wraps page in `AdminErrorBoundary`.

## 11. Localization Contract
- `ADMIN_FINANCE_AUTO_SUSPEND` synced cleanly across submodule EN/HI (`129/129`, incl. `CANCEL` & `QUEUE_HEADING`) and `frontend/src/lib/locales/admin_merged_{en,hi}.json` (`158/158`, `I18N_PARITY_PASS`).
- Added `ERROR_NETWORK`, `ERROR_TIMEOUT`, `CANCEL` (submodule parity), and `QUEUE_HEADING`.

## 12. Accessibility
- `role="status"`, `aria-busy`, `sr-only`, `role="alert"`, `aria-sort`, `aria-label`, `min-h-11` touch targets, `focus-visible:ring-border-focus`, `motion-safe:*` transitions.

## 13. Responsive Layout
- Responsive KPI grid, action bar, toolbar, desktop sortable table + mobile card views, kiosk & WhatsApp modals.

## 14. Theme & Design Tokens
- Consumes canonical Tailwind v3 tokens from `frontend/tailwind.config.js`.
- Replaced all 28 invalid classes (`text-micro`, `text-primary`, `text-body`, `text-section-title`, `focus:ring-primary`, `focus-visible:ring-primary`). Zero hex colors and zero `document.write` calls.

## 15. File Size & Code Hygiene
- All files within hard line limits; zero BOM, zero mojibake, zero `console.*`, zero `any`/`@ts-ignore`.

## 16. Isolation & Dependency Boundary
- Zero external imports of `admin_finance_auto_suspend.url_config.ts`.
- Zero sibling business imports; `@/` absolute imports everywhere.

## 17. Export & Print Caveats
- CSV export uses UTF-8 BOM + `escapeAutoSuspendCsvCell()` + local calendar date filename (`formatLocalAutoSuspendExportDate`); print invokes `window.print()`. Zero hardcoded hex colors or `document.write`.
- `constants/admin_finance_auto_suspend.constants.ts` uses `StatusCodes` (`http-status-codes`); `Table.tsx` uses `min-w-max`; `Toolbar.tsx` uses `min-w-56`; `WhatsAppModal.tsx` handles rejected clipboard promises; `Mutations.ts` fingerprints `graceKeyRef` with `maxConsecutiveAbsentDays` and `releaseSeatOnSuspend`.

## 18. Testing & Verification Status
- Vitest: `4/4` test files (3 original + `AdminFinanceAutoSuspendEnhancements.test.tsx`).
- Isolated standalone strict `tsc --noEmit`: verified with 1:1 `contracts/host-stubs.d.ts`.
- Live browser/Playwright runtime checks: `DEFERRED_TO_HOST_RUNTIME` per user instruction.

## 19. Mock & MSW Isolation
- Zero production mock fallbacks.

## 20. Harness & 21. Portability & 22. Deliverables
- Standalone scenario harness preserved under `tests/harness/`.
- `contracts/host-stubs.d.ts` matches real host signatures 1:1 (incl. `@/app/frontend_admin/lib/adminBranchContext` with optional `branchesError`, `hasResolvedBranches`, `refreshBranches`) without wildcard `@/components/ui/*`.
- Doc trio (`_features.md`, `_forbidden.md`, `_theme_contract.md`) matches the current working tree; `00.04` fresh disposable DB `255/255` migrations verified in Unit 10.

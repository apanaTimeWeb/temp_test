---
feature: "admin_accounts_expenses"
owner_role: "admin"
module_version: 1
api_contract_source: "nestjs-source-verified"
last_verified_date: "2026-12-19"
last_verified_commit: "STATIC_AND_UNIT_VERIFIED_RUNTIME_DEFERRED"
documentation_status: "current"
portability_score: "STANDALONE_TSC_PASS"
---

# Accounts Expenses — Autonomous Submodule Specification

## 1. Scope and Non-Scope
- Owner: `frontend/src/app/frontend_admin/admin_accounting/accounts_expenses`
- Backend owner (read-only): `backend/src/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-controllers/admin-accounting-expenses-{query,command}.controller.ts`
- Non-scope: daily settlement, financial reports, seat gap reports, and sibling submodules.

## 2. Screen Inventory
- Route entry: `page.tsx` → `components/AdminAccountsExpensesMain.tsx` (`AdminErrorBoundary`) → `components/AdminAccountsExpensesPage.tsx` (`view`: `'list' | 'add'`).
- Boundary routes: `loading.tsx` (client structural skeleton), `error.tsx` (localized retry boundary), `not-found.tsx`.
- Business source files (**26 executable files** — cohesive single expenses & petty-cash approval aggregate; no artificial split):
  - `components/` (11): `AdminAccountsExpensesMain.tsx`, `AdminAccountsExpensesPage.tsx`, `AdminAccountsExpensesAddPage.tsx`, `AdminAccountsExpensesHeaderSection.tsx`, `AdminAccountsExpensesKpiSection.tsx`, `AdminAccountsExpensesFilterSection.tsx`, `AdminAccountsExpensesTableSection.tsx`, `AdminAccountsExpensesApprovalModal.tsx`, `AdminAccountsExpensesRejectionModal.tsx`, `AdminAccountsExpenseVoucherModal.tsx`, `AdminAccountingDeleteConfirmationDialog.tsx`.
  - `hooks/` (3): `useAdminAccountsExpensesData.ts`, `useAdminAccountsExpensesMutations.ts`, `useAdminAccountsExpensesUnsavedChangesGuard.ts`.
  - `api/` (2): `admin_accounts_expenses.query_keys.ts`, `admin_accounts_expenses.api.ts`.
  - `constants/` (1): `admin_accounts_expenses.constants.ts`.
  - `schemas/` (1): `AdminAccountsExpensesSchemas.ts`.
  - `types/` (1): `AdminAccountsExpensesComponentTypes.ts`.
  - `utils/` (7): `AdminAccountsExpensesFormatCurrency.ts`, `adminAccountsExpensesDateRange.ts`, `adminAccountsExpensesExports.ts`, `adminAccountsExpensesFilter.ts`, `adminAccountsExpensesSpreadsheet.ts`, `adminAccountsExpensesVoucherHtml.ts`, `resolveAdminAccountsExpensesErrorMessage.ts`.

## 3. Navigation Contract
- Canonical UI routes: `ADMIN_ACCOUNTS_EXPENSES_ROUTES.{route,create}`.
- Config file: `config/admin_accounts_expenses.url_config.ts` (strictly exports only `ADMIN_ACCOUNTS_EXPENSES_ROUTES` and `ADMIN_ACCOUNTS_EXPENSES_API`).
- External import: only parent domain redirect `app/frontend_admin/admin_accounting/page.tsx` (allowed `_ROUTES` consumer).

## 4. API Contract (1:1 Backend Owner Verified)
Base prefix: `/api/v1/admin/accounting/expenses` (`JwtAuthGuard`, `RolesGuard`, `@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)`).
- `GET` `ADMIN_ACCOUNTS_EXPENSES_API.LIST` — `listExpenses`.
- `GET` `ADMIN_ACCOUNTS_EXPENSES_API.CATEGORIES` — `listCategories`.
- `GET` `ADMIN_ACCOUNTS_EXPENSES_API.DETAIL(id)` — `getExpenseById`.
- `POST` `ADMIN_ACCOUNTS_EXPENSES_API.CREATE` — `createExpense` (required `Idempotency-Key`).
- `PATCH` `ADMIN_ACCOUNTS_EXPENSES_API.APPROVAL(id)` — `approveOrReject` (`IdempotencyInterceptor`).
- `DELETE` `ADMIN_ACCOUNTS_EXPENSES_API.DELETE(id)` — `deleteExpense` (`IdempotencyInterceptor`).

## 5. Query Key Registry
- Registry: `api/admin_accounts_expenses.query_keys.ts` (`adminAccountsExpensesQueryKeys`, `buildExpensesScopeKey`).
- Scoped by `libraryId`, `branchId`, `userId`, and optional `role` from `getCurrentUser('admin')`.
- Both `query` and `categoriesQuery` gate `placeholderData` via dedicated `prevListScopeRef` / `prevCatsScopeRef`.

## 6. State Management
- Server state: TanStack Query v5 (`useAdminAccountsExpensesData`, `useAdminAccountsExpensesMutations`).
- Transient UI state: React state + `useAdminAccountsExpensesUnsavedChangesGuard`.

## 7. Forms and Validation
- Add Expense view (`AdminAccountsExpensesAddPage.tsx`) validated with `createAdminAccountingExpenseFormSchema` & unsaved changes guard.
- Approval, rejection, and delete confirmation dialogs.

## 8. Mutations & Idempotency
- Create, approve, reject, and delete mutations pass per-intent UUIDv4 `Idempotency-Key`, enforce pending double-submit guards, and invalidate scoped queries on success.
- Zero optimistic financial success before server confirmation.

## 9. Security & Privacy
- `resolveAdminAccountsExpensesErrorMessage()` prevents raw internal/SQL/Prisma/stack error leaks across query banner and all mutation error toasts.
- `escapeExpenseExcelCell()` escapes all 5 HTML entities (`&`, `<`, `>`, `"`, `'`) and neutralizes Excel formula injection (`=`, `+`, `-`, `@`) while preserving finite numbers.
- Print voucher windows enforce `noopener,noreferrer` and `opener = null`.

## 10. Error & Loading Boundaries
- `loading.tsx`: `'use client'` structural skeleton (`role="status"`, `aria-busy="true"`, `sr-only`, `LOADING_ARIA`).
- `error.tsx`: localized retry boundary with `reportAdminError`.
- `not-found.tsx`: links to `ADMIN_ACCOUNTS_EXPENSES_ROUTES.route`.
- `AdminAccountsExpensesMain.tsx`: wraps page in `AdminErrorBoundary`.

## 11. Localization Contract
- `ADMIN_ACCOUNTING.EXPENSES` synced cleanly across submodule EN/HI and `frontend/src/lib/locales/admin_merged_{en,hi}.json` (`ADMIN_ACCOUNTING`: `362/362`, `miss*= []`).
- Added `ERROR_NETWORK` and `ERROR_TIMEOUT`.

## 12. Accessibility
- `role="status"`, `aria-busy`, `sr-only`, `role="alert"`, `min-h-11` targets, `focus-visible:ring-border-focus`, `motion-safe:*` transitions.

## 13. Responsive Layout
- Responsive header, KPIs, filter bar, desktop table + mobile card list, add form, approval/rejection/voucher/delete modals.

## 14. Theme & Design Tokens
- Consumes canonical Tailwind v3 tokens from `frontend/tailwind.config.js`.
- Replaced all 14 invalid classes (`focus-visible:ring-primary`, `text-micro`, `text-body`, `text-section-title`) across components and boundary files (`CSS_TOKENS: {}`).

## 15. File Size & Code Hygiene
- All files within hard line limits; zero BOM, zero mojibake, zero `console.*`, zero `any`/`@ts-ignore`.

## 16. Isolation & Dependency Boundary
- Zero unauthorized external imports of `admin_accounts_expenses.url_config.ts` (only parent `admin_accounting/page.tsx`).
- Zero sibling business imports; `@/` absolute imports everywhere.

## 17. Export & Print Caveats (Documented)
- Standalone HTML/CSS voucher print and Excel spreadsheet helpers contain 22 hex color lines and 1 escaped `printWindow.document.write(...)` call required for external print/Excel rendering.
- `utils/resolveAdminAccountsExpensesErrorMessage.ts` reads `error.message` strictly inside its sanitizer guard.

## 18. Testing & Verification Status
- Vitest: `3/3` test files (2 original + `AdminAccountsExpensesEnhancements.test.tsx`).
- Isolated standalone strict `tsc --noEmit`: verified with 1:1 `contracts/host-stubs.d.ts`.
- Repo-wide `repo-contracts-parity.test.ts`: `2/2` PASS.
- Live browser/Playwright runtime checks: `DEFERRED_TO_HOST_RUNTIME` per user instruction.

## 19. Mock & MSW Isolation
- Zero production mock fallbacks.

## 20. Harness & 21. Portability & 22. Deliverables
- Standalone scenario harness preserved under `tests/harness/`.
- `contracts/host-stubs.d.ts` matches real host signatures 1:1 without wildcard `@/components/ui/*`.
- Doc trio (`_features.md`, `_forbidden.md`, `_theme_contract.md`) matches the current working tree.

## 23. Unit 2 Re-Open Fixes (2026-12-20)
- **FE (`utils/adminAccountsExpensesSpreadsheet.ts`)**: Added `toLocalCalendarIsoDate(date: Date = new Date())` and replaced both UTC `new Date().toISOString().slice(0, 10)` export filenames (CSV & Excel `.xls`) so exported dates match the user's local calendar day. (`schemas/AdminAccountsExpensesSchemas.ts:42` calendar-date validator kept intact.)
- **BE (`accounting-expenses`)**: Added `ParseUUIDPipe` on `PATCH :id/approval`, `DELETE :id`, and `GET :id`; added `ADMIN_ACCOUNTING_EXPENSES_OUTBOX_SCHEMA_VERSION = 1 as const` and parameterized `outbox_events.schema_version` as `$6::int`; updated `accounting-expenses-backend-feature.md` (`1.3.0`) noting `ACCOUNTING.EXPENSE.*` registration in `src/core/event-registry.constants.ts`.
- **Open Host / Shared Gates (`⚠️`)**: Ports `3000`/`4000` down (live browser/Playwright/E2E pending), `REDIS_ENABLED=false` (BullMQ outbox relay pending), `frontend/src/lib/toast.ts` wrapper missing (Rule 10 direct `sonner` import retained in spreadsheet helper), Devanagari text retained in `locales/*_hi.json`, disposable fresh DB migration replay & CI scanners pending.

## 24. Unit 2 Deep Audit Fixes (2026-12-26)
- **Category Modal (`components/AdminAccountsExpensesCategoryModal.tsx`)**: Replaced direct `sonner` import with `@/lib/toast`, fixed raw `err.message` toast leak via `resolveAdminAccountsExpensesErrorMessage()`, switched cache invalidation to scoped `adminAccountsExpensesQueryKeys.all(scope)` (optional `scope` prop passed from `AddPage`), upgraded trigger button from `min-h-8` to `min-h-11` (WCAG 44×44px target), and localized all labels/errors via `next-intl`.
- **i18n Hardcoded UI Strings Cleared**: Localized `AdminAccountsExpensesFilterSection.tsx`, `AdminAccountsExpensesTableSection.tsx`, `AdminAccountsExpensesApprovalModal.tsx`, `AdminAccountsExpensesAddPage.tsx`, and `AdminAccountsExpenseVoucherModal.tsx` with matching EN/HI keys synced to `frontend/src/lib/locales/admin_merged_{en,hi}.json`.
- **Validation & UX Parity**: Aligned `AdminAccountsExpensesSchemas.ts` with BE DTO bounds (`category` min 2, `description` min 3 / max 255, `paidBy` min 2 / max 120, `vendorName` max 120, `notes` max 2000), synced `AddPage` `maxLength` attributes (`255`/`2000`) and async `defaultCurrency`, and added `isSubmitting` disabled guard to `AdminAccountingDeleteConfirmationDialog.tsx`.
- **Contracts**: Fixed `contracts/host-stubs.d.ts` branch context stub module path to `@/app/frontend_admin/lib/adminBranchContext` matching host signatures 1:1.
- **Note**: Actual BE owner exposes `8` routes (`4` command: `POST /categories`, `POST /`, `PATCH /:id/approval`, `DELETE /:id`; `4` query: `GET /`, `GET /kpis`, `GET /categories`, `GET /:id`). FE currently consumes `6` endpoints (client KPIs use `summaryExpenses` while `GET /kpis` and `GET /:id` remain available non-UI/unused BE routes).

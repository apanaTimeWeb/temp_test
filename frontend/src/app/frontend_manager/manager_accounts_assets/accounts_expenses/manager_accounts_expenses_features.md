---
feature: "manager_accounts_expenses"
owner_role: "manager"
module_version: 2
api_contract_source: "backend/src/backend-manager/manager-modules/manager-accounting/accounting-expenses"
last_verified_date: "2026-12-19"
last_verified_commit: "source-verified-live-runtime-waived"
documentation_status: "current"
portability_score: "SOURCE_VERIFIED (Vitest + standalone tsc passed; live runtime waived by user)"
---
# manager_accounts_expenses — Feature Contract

## 1. Scope and Non-Scope
This terminal submodule owns **Expense Ledger** at `/frontend_manager/manager_accounts_assets/accounts_expenses`. Backend is read-only and verified directly against `ManagerAccountingExpensesQueryController` and `ManagerAccountingExpensesCommandController`.

## 2. Screen Inventory
- Canonical route: `/frontend_manager/manager_accounts_assets/accounts_expenses` (`page.tsx` → `ManagerAccountsExpensesMain.tsx` → `ManagerAccountsExpensesPage.tsx`).
- Internal views & dialogs: Time Horizon Bar, KPI Summary Cards (Total, Petty Cash Float, Bank/Owner, Active Horizon), Category Filter Pills + Dropdown, Category Review Panel, Mode/Search/Export Toolbar, Responsive Ledger (desktop table + mobile card-stack), Add Expense Modal (RHF v7 + Zod), Details Voucher Modal, Delete Confirmation Modal, Empty State, Section Error Boundaries, Loading Skeleton, Route Error Boundary, Not Found.

## 3. Navigation Contract
- URL config: `config/manager_accounts_expenses.url_config.ts` exports strictly `MANAGER_ACCOUNTS_EXPENSES_ROUTES` and `MANAGER_ACCOUNTS_EXPENSES_API` (`as const`).
- Query params `view` and `id` propagate cleanly to `data-route-view` and `data-route-id`.
- Filter state syncs to URL query params (`horizon`, `start`, `end`, `category`, `mode`, `q`).

## 4. API Contract (1:1 Backend Owner Verified)
Controller prefix: `api/v1/manager/accounts/expenses` (`@Roles(MANAGER, BRANCH_MANAGER, ADMIN)`).
- `GET /api/v1/manager/accounts/expenses` (`limit<=100`, `page?`, `branchId?`, `status?`) — `fetchManagerExpenses`
- `GET /api/v1/manager/accounts/expenses/branch-context` — `fetchManagerExpensesBranchInfo`
- `GET /api/v1/manager/accounts/expenses/export-csv` — `exportManagerExpensesReport`
- `POST /api/v1/manager/accounts/expenses` (`Idempotency-Key` required, `CreateManagerExpenseDto`) — `createManagerExpense`
- `DELETE /api/v1/manager/accounts/expenses/:id` (`ParseUUIDPipe({ version: '4' })`) — `deleteManagerExpense`

## 5. Query Key Registry
- `api/manager_accounts_expenses.query_keys.ts` provides `scopedAll`, `scopedList`, and `scopedBranchInfo` scoped by `{ tenantId, branchId, userId }`, alongside legacy `list`/`branchInfo` helpers.

## 6. Mutation Inventory
- `createManagerExpense` (POST + UUIDv4 `Idempotency-Key`, retry-safe ref, no optimistic financial write).
- `deleteManagerExpense` (DELETE + UUIDv4 `Idempotency-Key`, double-checked via `ManagerAccountsExpensesDeleteConfirmModal`, no single-click delete).
- `exportManagerExpensesReport` (server CSV download via safe filename sanitization).

## 7. Permissions and Role Rules
- Backend enforces `JwtAuthGuard`, `RolesGuard`, `@Roles(MANAGER, BRANCH_MANAGER, ADMIN)` and tenant isolation. Live enforcement is `BACKEND_ENFORCEMENT_REQUIRED_NOT_VERIFIABLE_FROM_FRONTEND`.

## 8. State Ownership
- Server state: TanStack Query v5 (`isPending`, scoped keys, no cross-tenant `placeholderData` leak).
- Transient UI state: module-local React state + URL-synced filter hook (`useManagerAccountsExpensesFilters`) + 300ms debounce hook (`useManagerAccountsExpensesDebounce`).

## 9. Offline and Reconnect Behavior
- Failed fetches surface localized error banner with Retry action; no mock/demo rows are substituted for live failures.

## 10. Security and PII Rules
- No hardcoded demo PII (`Manager Counter`, `Branch Manager Satyam`, `Branch Counter` removed).
- CSV formula injection escape fixed (`"'=..."` with apostrophe inside quotes).
- Raw `err.message`/stack traces are never shown to users (`resolveExpensesErrorMessage`).
- Host gap logged (read-only): `src/lib/api.ts` omits `credentials: 'include'`, `X-CSRF-Token`, and `Accept-Language`.

## 11. Accessibility Requirements
- `useManagerAccountsExpensesDialogA11y` (Tab focus trap, Escape, trigger focus restoration) + `useModalScrollLock` on all 3 dialogs.
- `min-h-11` (44px) touch targets, `size={18} strokeWidth={2}` icons, `aria-pressed` on toggle pills, `aria-sort` on table headers, `role="status"` empty state, `role="alert"` error banners.

## 12. Background Tasks
- None. Only 300ms debounce timeout with cleanup.

## 13. Feature Flags
- None required.

## 14. Cache Invalidation
- Create and delete invalidate `MANAGER_ACCOUNTS_EXPENSES_QUERY_KEYS.scopedAll(sessionScope)` only after server success.

## 15. Migration and Rollback
- Single cohesive submodule under `manager_accounts_assets/accounts_expenses/`. No backend modifications.

## 16. Test Coverage Map
- `ManagerAccountsExpensesApiContract.test.ts` (Zod parsing, `ApiResponseError` catch, UUIDv4 delete, limit clamp, null `paidBy`).
- `ManagerAccountsExpensesHelpers.test.ts` (CSV formula-escape fix, horizon window, safe error resolver).
- `ManagerAccountsExpensesAddAndDeleteModals.test.tsx` (empty defaults, validation focus, separate `voucherNo`, failure preserves modal, dirty discard guard, delete confirm modal).
- `ManagerAccountsExpensesPage.test.tsx` (populated, delete confirm flow, empty state, 500 error + retry, Hindi locale).
- Existing tests retained: `DemoRepository`, `DisplayValue`, `ExpenseDraftSchema`, `Formatting`, `PettyCashVsBank`, `QueryKeys`, `RouteQueryPropagation`.

## 17. Architecture Exceptions
- Role-level `manager_accounts_assets/` merges `accounts_*` and `assets_*` bounded contexts (flagged outside single-submodule scope).
- `http-status-codes` package is absent in host `package.json`; named `MANAGER_EXPENSES_HTTP_STATUS` constants used without unauthorized package install.

## 18. Known Contract Gaps
- Live browser E2E and backend runtime checks were explicitly waived by user (`DEFERRED_TO_HOST_RUNTIME`).
- `src/lib/api.ts` host transport gaps (cookie credentials, CSRF, `Accept-Language`) logged read-only.

## 19. 5-Gate Architecture Sizing Review
- (a) Independent route `/frontend_manager/manager_accounts_assets/accounts_expenses`: PASS.
- (b) Independent state/lifecycle: PASS.
- (c) Cohesive single expense ledger workflow (business files count within cohesive single-workflow limit; no 3+ distinct operational workflows): PASS.
- (d) Standalone testable with `ManagerAccountsExpensesHarness` + `contracts/host-stubs.d.ts`: PASS.
- (e) 1:1 backend entity & controller ownership (`accounting-expenses`): PASS.

## 20. Standalone Run, Mock & Test Harness
- `mocks/scenarios/manager_accounts_expenses.scenarios.ts` provides `ACTIVE_RECORDS`, `EMPTY_DATA`, `SERVER_500_ERROR`, `NETWORK_TIMEOUT`, `UNAUTHORIZED_401`.
- `tests/harness/ManagerAccountsExpensesHarness.tsx` supports `locale="en" | "hi"`.
- Run: `npx vitest run "src/app/frontend_manager/manager_accounts_assets/accounts_expenses/tests"`.

## 21. Module Portability & Host Integration Guide
- Import prefix: `@/app/frontend_manager/manager_accounts_assets/accounts_expenses/`.
- Approved host contracts (`contracts/host-stubs.d.ts`): `@/lib/api`, `@/lib/auth`, `@/lib/logger`, `@/lib/socket`, `@/lib/display_value`, `@/lib/useModalScrollLock`, `@/lib/errorMonitoring` (7/7 limit respected).
- Locale namespace: `manager.manager_expenses` (synced into `src/lib/locales/manager_merged_{en,hi}.json`).

## 22. Deliverables & Version History
- v2.1 (2026-12-21): Combined FE+BE Unit 2 pass — removed standalone `ManagerAccountsExpensesStyles.css` (migrated to Tailwind semantic tokens), aligned `CATEGORY_NAME_MAX` (`80`) & `DESCRIPTION_MAX` (`255`) with live PG/DTO bounds + EN/HI messages, fixed `getCurrentUser('manager')` & removed `branchId <- libraryId` fallback, fingerprinted `Idempotency-Key` per create payload, mapped `ACCOUNTING.EXPENSE.*`/`IDEMPOTENCY.*` error codes + EN/HI keys, fixed local-timezone date parsing in `isExpenseInTimeHorizon`, and verified all 6 live PostgreSQL TX assertions (`ROLLED_BACK_CLEANLY`).
- v2 (2026-12-19): Complete Unit 2 audit fixes — CSV escape bug fix, `ApiResponseError` catch, UUIDv4 delete confirmation dialog, DTO-aligned schemas, session-scoped query keys, URL filter sync + 300ms debounce, server CSV export wiring, `ManagerLoader` decoupling, full EN/HI i18n parity, semantic theme/contrast/z-index/44px a11y cleanup, mobile card-stack table, section Error Boundaries, and regression tests.

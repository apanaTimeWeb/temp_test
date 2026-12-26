---
feature: "admin_accounts_daily_settlement"
owner_role: "admin"
module_version: 1
api_contract_source: "nestjs-source-verified"
last_verified_date: "2026-12-20"
last_verified_commit: "WORKING_TREE_UNIT1_REPAIRED"
documentation_status: "current"
portability_score: "STANDALONE_TSC_PASS"
---

# Accounts Daily Settlement — Autonomous Submodule Specification

## 1. Scope and Non-Scope
- Owner: `frontend/src/app/frontend_admin/admin_accounting/accounts_daily_settlement`
- Backend owner (read-only): `backend/src/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-controllers/admin-accounting-daily-settlement-{query,command}.controller.ts`
- Non-scope: expenses, financial reports, seat gap reports, and sibling submodules.

## 2. Screen Inventory
- Route entry: `page.tsx` → `components/AdminAccountsDailySettlementMain.tsx` (`AdminErrorBoundary`) → `components/AdminAccountsDailySettlementPage.tsx`.
- Boundary routes: `loading.tsx` (client structural skeleton), `error.tsx` (localized retry boundary), `not-found.tsx`.
- Business source files (**22 executable files** — cohesive single daily cash/UPI settlement aggregate):
  - `components/` (10): `AdminAccountsDailySettlementMain.tsx`, `AdminAccountsDailySettlementPage.tsx`, `AdminAccountsDailySettlementHeader.tsx`, `AdminAccountsDailySettlementKpis.tsx`, `AdminAccountsDailySettlementToolbar.tsx`, `AdminAccountsDailySettlementTable.tsx`, `AdminAccountsDailySettlementTableRow.tsx`, `AdminAccountsDailySettlementEmptyState.tsx`, `AdminAccountsDailySettlementApprovalModal.tsx`, `AdminAccountsDailySettlementDiscrepancyModal.tsx`.
  - `hooks/` (2): `useAdminAccountsDailySettlementState.ts`, `useAdminAccountsDailySettlementMutations.ts`.
  - `api/` (2): `admin_accounts_daily_settlement.query_keys.ts`, `admin_accounts_daily_settlement.api.ts`.
  - `constants/` (1): `admin_accounts_daily_settlement.constants.ts` (uses `StatusCodes` from `http-status-codes`).
  - `schemas/` (1): `AdminAccountsDailySettlementSchemas.ts`.
  - `types/` (1): `AdminAccountsDailySettlementTypes.ts`.
  - `utils/` (5): `AdminAccountsDailySettlementFormatters.ts` (adds `isSafeSettlementHttpUrl`, local `YYYY-MM-DD` parse), `adminAccountsDailySettlementCsvExcel.ts`, `adminAccountsDailySettlementPrintSummary.ts`, `adminAccountsDailySettlementPrintVoucher.ts`, `resolveAdminAccountsDailySettlementErrorMessage.ts`. (Removed 6-line barrel facade `adminAccountsDailySettlementExports.ts` per Rule 32.)

## 3. Navigation Contract
- Canonical UI routes: `ADMIN_ACCOUNTS_DAILY_SETTLEMENT_ROUTES.{root,detail}`.
- Config file: `config/admin_accounts_daily_settlement.url_config.ts` (strictly exports only `ADMIN_ACCOUNTS_DAILY_SETTLEMENT_ROUTES` and `ADMIN_ACCOUNTS_DAILY_SETTLEMENT_API`).
- URL query params: `status`, `branchId`, `q`.

## 4. API Contract (1:1 Backend Owner Verified)
Base prefix: `/api/v1/admin/accounts/daily-settlements` (alias `/api/v1/admin/accounting/daily-settlement`, `JwtAuthGuard`, `RolesGuard`, `@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)`).
- `GET` `ADMIN_ACCOUNTS_DAILY_SETTLEMENT_API.list` — `listSettlements`.
- `GET` `ADMIN_ACCOUNTS_DAILY_SETTLEMENT_API.kpis` — `getKpis`.
- `GET` `ADMIN_ACCOUNTS_DAILY_SETTLEMENT_API.detail(id)` — `getSettlementById`.
- `PATCH` `ADMIN_ACCOUNTS_DAILY_SETTLEMENT_API.approve(id)` — `approveSettlement` (`IdempotencyInterceptor`).
- `PATCH` `ADMIN_ACCOUNTS_DAILY_SETTLEMENT_API.flagDiscrepancy(id)` — `flagDiscrepancy` (`IdempotencyInterceptor`).
- Backend also exposes `POST /` and `PATCH /:id/verify`.

## 5. Query Key Registry
- Registry: `api/admin_accounts_daily_settlement.query_keys.ts` (`adminAccountsDailySettlementKeys`, `buildDailySettlementScopeKey`).
- Scoped by `tenantId`, `branchId`, `userId`, and optional `role` from `getCurrentUser('admin')`.
- Both list and KPI queries gate `placeholderData` via dedicated `prevListScopeRef` / `prevKpiScopeRef`.

## 6. State Management
- Server state: TanStack Query v5 (`useAdminAccountsDailySettlementState`, `useAdminAccountsDailySettlementMutations`).
- Transient UI state: React state + URL query params (`>=300ms` search debounce).

## 7. Forms and Validation
- Approval modal (`ApproveSettlementFormSchema`) and discrepancy resolution modal (`FlagDiscrepancyFormSchema`: `DEDUCT_SALARY`, `CARRY_FORWARD`, `IMMEDIATE_DEPOSIT`, `WRITE_OFF`).

## 8. Mutations & Idempotency
- Approve and flag discrepancy mutations pass payload-fingerprinted per-intent UUIDv4 `Idempotency-Key` (exact retry reuses key; changed payload generates fresh key to prevent `409 IDEMPOTENCY.KEY.PAYLOAD_MISMATCH`), enforce double-submit guards (`if (approveMutation.isPending || flagMutation.isPending) return false;`), and invalidate module queries on success.
- Zero optimistic financial success before server confirmation.
- KPI summary cards consume live `GET /kpis?branchId=` matching backend math (`pendingHandoverMinor` = expected closing cash; `discrepancyShortageMinor` = flagged negative variance only) and act as interactive tab filters (Rule 70).
- Tab badge counts (`All`, `Pending`, `Flagged`) derive from date+branch+search-filtered base records BEFORE applying `tabFilter`.
- `api/` normalizer uses `parseStrictInt` instead of silent `?? 0` masking of invalid backend values.
- Modal inputs enforce `isSafeSettlementHttpUrl` for deposit slip links, localized Zod messages (`en` + `hi`), `border-danger` invalid styling, `beforeunload` unsaved-changes guard, and button loading width stability (`min-w-36` / `min-w-44` + `Loader2`).

## 9. Security & Privacy
- `resolveAdminAccountsDailySettlementErrorMessage()` prevents raw internal/SQL/Prisma/stack error leaks in the query error banner and both mutation error toasts.
- `escapeSettlementExcelCell()` escapes all 5 HTML entities (`&`, `<`, `>`, `"`, `'`) and neutralizes Excel formula injection (`=`, `+`, `-`, `@`) while preserving finite numbers and plain signed decimals (e.g. `"-125.50"`).
- Print windows enforce `noopener,noreferrer` and `opener = null`.

## 10. Error & Loading Boundaries
- `loading.tsx`: `'use client'` structural skeleton (`role="status"`, `aria-busy="true"`, `sr-only`).
- `error.tsx`: localized retry boundary with `reportAdminError`.
- `not-found.tsx`: links to `ADMIN_ACCOUNTS_DAILY_SETTLEMENT_ROUTES.root`.
- `AdminAccountsDailySettlementMain.tsx`: wraps page in `AdminErrorBoundary`.

## 11. Localization Contract
- `ADMIN_ACCOUNTS_DAILY_SETTLEMENT` synced completely into `frontend/src/lib/locales/admin_merged_{en,hi}.json` (including modal validation keys `VALIDATION_AMOUNT_REQUIRED`, `VALIDATION_AMOUNT_INVALID`, `VALIDATION_AMOUNT_DECIMALS`, `VALIDATION_NOTES_MIN`, `VALIDATION_NOTES_MAX`).

## 12. Accessibility
- `role="tablist"`, `role="tab"`, `aria-selected`, `role="status"`, `aria-busy`, `sr-only`, `role="alert"`, `min-h-11` interactive targets, `focus-visible:ring-border-focus`, `motion-safe:*` transitions.

## 13. Responsive Layout
- Responsive KPI grid, scrollable tab bar, toolbar, table, approval & discrepancy modals.

## 14. Theme & Design Tokens
- Consumes canonical Tailwind v3 tokens from `frontend/tailwind.config.js`.
- All components clean; fixed remaining 7 invalid tokens in `error.tsx` & `not-found.tsx` (`CSS_TOKENS: {}`).

## 15. File Size & Code Hygiene
- All files within hard line limits; zero BOM, zero mojibake, zero `console.*`, zero `any`/`@ts-ignore`.

## 16. Isolation & Dependency Boundary
- Zero external imports of `admin_accounts_daily_settlement.url_config.ts`.
- Zero sibling business imports; `@/` absolute imports everywhere.

## 17. Export & Print Caveats (Documented)
- Standalone HTML/CSS print summary, handover voucher, and Excel helpers contain 34 hex color lines and 2 escaped `printWindow.document.write(...)` calls required for external print/Excel rendering.
- `utils/resolveAdminAccountsDailySettlementErrorMessage.ts` reads `error.message` strictly inside its sanitizer guard.

## 18. Testing & Verification Status
- Vitest: `3/3` test files (2 original + `AdminAccountsDailySettlementEnhancements.test.tsx`).
- Isolated standalone strict `tsc --noEmit`: verified with 1:1 `contracts/host-stubs.d.ts`.
- Repo-wide `repo-contracts-parity.test.ts`: both tests checked after syncing 60 missing keys into `admin_merged_{en,hi}.json`.
- Live browser/Playwright runtime checks: `DEFERRED_TO_HOST_RUNTIME` per user instruction.

## 19. Mock & MSW Isolation
- `mocks/fixtures/admin_accounts_daily_settlement.fixtures.ts` is test-only.

## 20. Harness & 21. Portability & 22. Deliverables
- Standalone scenario harness preserved under `tests/harness/`.
- `contracts/host-stubs.d.ts` matches real host signatures 1:1 without wildcards.
- Doc trio (`_features.md`, `_forbidden.md`, `_theme_contract.md`) matches the current working tree.

## 23. Unit 1 Re-Open Fixes (2026-12-20)
- Replaced both UTC `new Date().toISOString().slice(0, 10)` export filenames in `utils/adminAccountsDailySettlementCsvExcel.ts` with local `toLocalCalendarIsoDate()`.
- Backend re-open fixes: added `ParseUUIDPipe` on all `4` `:id` params (`PATCH :id/verify`, `PATCH :id/approve`, `PATCH :id/flag-discrepancy`, `GET :id`), parameterized outbox `schema_version` (`$6::int` via `ADMIN_ACCOUNTING_SETTLEMENT_OUTBOX_SCHEMA_VERSION`), and confirmed `ACCOUNTING.DAILY_SETTLEMENT.*` registered in `src/core/event-registry.constants.ts:148-150`.
- Open `⚠️` notes: raw `sonner` imports await shared `frontend/src/lib/toast.ts`; Vitest emits `ADMIN_SHELL` missing-message warnings; Devanagari in `hi.json`; host runtime/CI gates (ports 3000/4000, Redis/BullMQ, E2E tokens, disposable DB replay, SAST/SCA/`gitleaks`/`eslint`) remain pending.

## 24. Unit 1 Deep Audit Fixes (2026-12-26)
- Aligned `dateScope.mode` union to `'today' | 'range' | 'all'` across schema, types, and KPI card (`KPIS.DATE_SCOPE_ALL` in EN/HI + `admin_merged_{en,hi}.json`).
- Replaced hardcoded `Deposit Slip:` in `AdminAccountsDailySettlementApprovalModal.tsx` with `t('SLIP_LABEL')`.
- Propagated active `locale` to `printDailySettlementSummary`, `printDailySettlementVoucher` (including `formatSettlementDate(record.date, intlLocale)`), and `formattedCustomDate`.
- Switched `DetailDrawer` query key to canonical `adminAccountsDailySettlementKeys.detail(...)`.
- Replaced `shadow-sm` with semantic `shadow-card` in `AdminAccountsDailySettlementTable.tsx`.
- Exposed live KPI query error banner (`KPI_LOAD_ERROR` + Retry) in `useAdminAccountsDailySettlementState.ts` / `AdminAccountsDailySettlementPage.tsx`, and upgraded initial loading skeleton to KPI + table row blocks.
- Synced `contracts/host-stubs.d.ts` `AdminBranchItem` & `AdminBranchContextValue` optional fields 1:1 with `frontend/src/app/frontend_admin/lib/adminBranchContext.ts`.
- Verified live browser UI testing skipped per user instruction (`no browser live ui testing is needed`).

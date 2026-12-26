---
feature: "admin_finance_security_deposits"
owner_role: "admin"
module_version: 1
api_contract_source: "nestjs-source-verified"
last_verified_date: "2026-12-26"
last_verified_commit: "STATIC_AND_UNIT_VERIFIED_RUNTIME_DEFERRED"
documentation_status: "current"
portability_score: "STANDALONE_TSC_PASS"
---

# Finance Security Deposits — Autonomous Submodule Specification

## 1. Scope and Non-Scope
- Owner: `frontend/src/app/frontend_admin/admin_finance/finance_security_deposits`
- Backend owner (read-only): `backend/src/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-controllers/admin-finance-security-deposits-{query,command}.controller.ts`
- Non-scope: payments ledger, refunds, referrals, auto-suspend, and sibling submodules.

## 2. Screen Inventory
- Route entry: `page.tsx` → `components/AdminFinanceSecurityDepositsMain.tsx` (`AdminErrorBoundary`) → `components/AdminFinanceSecurityDepositsPage.tsx`.
- Boundary routes: `layout.tsx`, `loading.tsx` (client structural skeleton), `error.tsx` (localized retry boundary), `not-found.tsx`.
- Business source files (**22 executable files** — cohesive single `admin_security_deposits` aggregate):
  - `components/` (10): `AdminFinanceSecurityDepositsMain.tsx`, `AdminFinanceSecurityDepositsPage.tsx`, `AdminFinanceSecurityDepositsTimeHorizonBar.tsx`, `AdminFinanceSecurityDepositsKpis.tsx`, `AdminFinanceSecurityDepositsFilterBar.tsx`, `AdminFinanceSecurityDepositsTable.tsx`, `AdminFinanceSecurityDepositsEmptyState.tsx`, `AdminFinanceSecurityDepositsCollectModal.tsx`, `AdminFinanceSecurityDepositsRefundModal.tsx`, `AdminFinanceSecurityDepositsDeductionModal.tsx`.
  - `hooks/` (2): `useAdminFinanceSecurityDepositsData.ts`, `useAdminFinanceSecurityDepositsMutations.ts`.
  - `api/` (2): `admin_finance_security_deposits.query_keys.ts`, `admin_finance_security_deposits.api.ts`.
  - `constants/` (1): `admin_finance_security_deposits.constants.ts`.
  - `schemas/` (1): `admin_finance_security_deposits.schemas.ts`.
  - `types/` (1): `AdminFinanceSecurityDepositsTypes.ts`.
  - `utils/` (5): `adminFinanceSecurityDepositsDateUtils.ts`, `adminFinanceSecurityDepositsExports.ts`, `adminFinanceSecurityDepositsMapper.ts`, `formatAdminFinanceSecurityDepositsCurrency.ts`, `resolveAdminFinanceSecurityDepositsErrorMessage.ts`.

## 3. Navigation Contract
- Canonical UI route: `ADMIN_FINANCE_SECURITY_DEPOSITS_ROUTES.ROOT` (`/admin/admin_finance/finance_security_deposits`).
- Config file: `config/admin_finance_security_deposits.url_config.ts` (strictly exports only `ADMIN_FINANCE_SECURITY_DEPOSITS_ROUTES` and `ADMIN_FINANCE_SECURITY_DEPOSITS_API`).
- URL query params: `q`, `status`, `horizon`, `page`.

## 4. API Contract (1:1 Backend Owner Verified)
Base prefix: `/api/v1/admin/finance/security-deposits` (`JwtAuthGuard`, `RolesGuard`, `@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)`).
- `GET` `ADMIN_FINANCE_SECURITY_DEPOSITS_API.LIST` — `listDeposits` (`branchId`, `status`, `search`, `dateFrom`, `dateTo`, `page`, `limit`).
- `PATCH` `ADMIN_FINANCE_SECURITY_DEPOSITS_API.SETTLE(depositId)` — `settleDeposit` (`HELD`, `REFUNDED`, `FORFEITED`, `deductionAmountMinor`, optional `deductionReason`, `refundedDate`, `IdempotencyInterceptor`).
- Backend also exposes `POST /` (`createDeposit`) owned by the same module.

## 5. Query Key Registry
- Registry: `api/admin_finance_security_deposits.query_keys.ts` (`ADMIN_FINANCE_SECURITY_DEPOSITS_QUERY_KEYS`, `buildSecurityDepositsScopeKey`).
- Scoped by `libraryId`, `branchId`, `userId`, and optional `role` from `getCurrentUser('admin')`.
- `placeholderData` is gated by `prevScopeKeyRef` to prevent cross-scope financial data leaks.

## 6. State Management
- Server state: TanStack Query v5 (`useAdminFinanceSecurityDepositsData`, `useAdminFinanceSecurityDepositsMutations`).
- Transient UI state: React state + URL query params.

## 7. Forms and Validation
- Exit clearance refund modal (requires full checklist before submit enabled, transfer mode, ref input).
- Deduction modal (validates positive amount and caps at deposit total).

## 8. Mutations & Idempotency
- Refund & deduction settlements pass per-intent UUIDv4 `Idempotency-Key` (`settleKeyRef`), enforce `if (settleMutation.isPending) return;` double-submit guards, and invalidate queries on success.
- Zero optimistic financial success before server confirmation.

## 9. Security & Privacy
- `assertApiSuccess()` preserves `errorCode`, `statusCode`, `requestId` on `ApiResponseError`.
- `resolveAdminFinanceSecurityDepositsErrorMessage()` prevents raw internal/SQL/Prisma/stack error leaks across the page alert banner and settle mutation error toast.
- `escapeSecurityDepositCsvCell()` neutralizes CSV formula injection (`=`, `+`, `-`, `@`) while preserving finite numbers.
- Phone numbers are masked in the ledger table.

## 10. Error & Loading Boundaries
- `loading.tsx`: `'use client'` structural skeleton (`role="status"`, `aria-busy="true"`, `sr-only`, `LOADING_LABEL`).
- `error.tsx`: localized retry boundary with `reportAdminError`.
- `not-found.tsx`: links to `ADMIN_FINANCE_SECURITY_DEPOSITS_ROUTES.ROOT`.
- `AdminFinanceSecurityDepositsMain.tsx`: wraps page in `AdminErrorBoundary`.

## 11. Localization Contract
- `ADMIN_FINANCE_SECURITY_DEPOSITS` synced cleanly across submodule EN/HI (`51/51`) and `frontend/src/lib/locales/admin_merged_{en,hi}.json` (`miss*= []`).
- Added `ERROR_NETWORK` and `ERROR_TIMEOUT`.

## 12. Accessibility
- `role="status"`, `aria-busy`, `sr-only`, `role="alert"`, `aria-sort`, `aria-label`, `min-h-11` targets, `focus-visible:ring-border-focus`, `motion-safe:*` transitions.

## 13. Responsive Layout
- Responsive KPI cards, horizon bar, filter bar, desktop table + mobile card layout, refund & deduction modals.

## 14. Theme & Design Tokens
- Consumes canonical Tailwind v3 tokens from `frontend/tailwind.config.js`.
- Replaced all invalid classes (`focus:ring-primary`, `focus-visible:ring-primary`, `text-primary`, `text-micro`, `text-section-title`, `text-body`). Zero hex colors and zero `document.write` calls.

## 15. File Size & Code Hygiene
- All files within hard line limits; zero BOM, zero mojibake, zero `console.*`, zero `any`/`@ts-ignore`.

## 16. Isolation & Dependency Boundary
- Zero external imports of `admin_finance_security_deposits.url_config.ts`.
- Zero sibling business imports; `@/` absolute imports everywhere.

## 17. Export & Print Caveats
- CSV export uses UTF-8 BOM + `escapeSecurityDepositCsvCell()`; print invokes `window.print()`. Zero hardcoded hex colors or `document.write`.

## 18. Testing & Verification Status
- Vitest: `4/4` test files (3 original + `AdminFinanceSecurityDepositsEnhancements.test.tsx`).
- Isolated standalone strict `tsc --noEmit`: verified with 1:1 `contracts/host-stubs.d.ts` (zero wildcards).
- Live browser/Playwright runtime checks: `DEFERRED_TO_HOST_RUNTIME` per user instruction.

## 19. Mock & MSW Isolation
- Zero production mock fallbacks.

## 20. Harness & 21. Portability & 22. Deliverables
- Standalone scenario harness preserved under `tests/harness/`.
- `contracts/host-stubs.d.ts` matches real host signatures 1:1 without wildcard `@/components/ui/*`.
- Doc trio (`_features.md`, `_forbidden.md`, `_theme_contract.md`) matches the current working tree.
- Unit 17 re-audit fixes (`2026-12-20`): `constants/admin_finance_security_deposits.constants.ts` uses `StatusCodes` (`http-status-codes`), `utils/adminFinanceSecurityDepositsExports.ts` enforces fail-closed `matchBranch` + local `formatLocalSecurityDepositsExportDate()`, `hooks/useAdminFinanceSecurityDepositsMutations.ts` fingerprints `REFUND`/`DEDUCT` with `JSON.stringify`, `FilterBar` uses `min-w-56`, and `Table` uses `min-w-max`/`max-w-36`.
- Unit 17 deep audit fixes (`2026-12-26`): hardened `resolveAdminFinanceSecurityDepositsErrorMessage.ts` (`>=500`, `504`, `navigator.onLine === false`, `RAW_BACKEND_CODE_PATTERN`, extended PG/ORM keywords) + `GATEWAY_TIMEOUT` constant; synced `contracts/host-stubs.d.ts` to `@/app/frontend_admin/lib/adminBranchContext`; switched physical directional classes to RTL logical utilities across `DeductionModal`, `FilterBar`, `Kpis`, `Table` (also safe `studentName.trim().charAt(0) || '—'`), and `TimeHorizonBar`; updated `AdminFinanceSecurityDepositsEnhancements.test.tsx`. Note: `CollectModal`, `RefundModal`, and `DeductionModal` still use controlled `useState` rather than RHF+Zod (`26 = ⚠️`).

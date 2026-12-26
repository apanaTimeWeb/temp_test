---
feature: "admin_finance_refunds"
owner_role: "admin"
module_version: 1
api_contract_source: "nestjs-source-verified"
last_verified_date: "2026-12-26"
last_verified_commit: "STATIC_AND_UNIT_VERIFIED_RUNTIME_DEFERRED"
documentation_status: "current"
portability_score: "STANDALONE_TSC_PASS"
---

# Finance Refunds — Autonomous Submodule Specification

## 1. Scope and Non-Scope
- Owner: `frontend/src/app/frontend_admin/admin_finance/finance_refunds`
- Backend owner (read-only): `backend/src/backend-admin/admin-modules/admin-finance/finance-refunds/refunds-controllers/admin-finance-refunds-{query,command}.controller.ts`
- Non-scope: payments ledger, referrals, auto-suspend, security deposits, and other sibling submodules.

## 2. Screen Inventory
- Route entry: `page.tsx` → `components/AdminFinanceRefundsMain.tsx` (`AdminErrorBoundary`) → `components/AdminFinanceRefundsPage.tsx`.
- Boundary routes: `layout.tsx`, `loading.tsx` (client structural skeleton), `error.tsx` (localized retry boundary), `not-found.tsx`.
- Business source files (**27 executable files** — cohesive single `admin_refunds` aggregate + print/PDF/CSV/Excel/date/format helpers; NOT `3+` independent entity lifecycles so sibling split is not required under Rule 0I):
  - `components/` (9): `AdminFinanceRefundsMain.tsx`, `AdminFinanceRefundsPage.tsx`, `AdminFinanceRefundsTimeHorizonBar.tsx`, `AdminFinanceRefundsKpiGrid.tsx`, `AdminFinanceRefundsTable.tsx`, `AdminFinanceRefundDetailModal.tsx`, `AdminFinanceRefundDisburseModal.tsx`, `AdminFinanceRefundCreateButton.tsx`, `AdminFinanceRefundCreateModal.tsx`.
  - `hooks/` (2): `useAdminFinanceRefundsQuery.ts`, `useAdminFinanceRefundMutations.ts`.
  - `api/` (2): `admin_finance_refunds.query_keys.ts`, `admin_finance_refunds_api.ts`.
  - `constants/` (1): `admin_finance_refunds.constants.ts`.
  - `schemas/` (1): `AdminFinanceRefundsSchema.ts`.
  - `types/` (1): `AdminFinanceRefundsComponentTypes.ts`.
  - `utils/` (11): `AdminFinanceRefundsFormat.ts`, `AdminFinanceRefundsRefundStatus.ts`, `adminFinanceRefundsCsvExcel.ts`, `adminFinanceRefundsDateRange.ts`, `adminFinanceRefundsPdf.ts`, `adminFinanceRefundsPdfCore.ts`, `adminFinanceRefundsPdfLayout.ts`, `adminFinanceRefundsPrintHtml.ts`, `adminFinanceRefundsScope.ts`, `formatAdminFinanceRefundsInr.ts`, `resolveAdminFinanceRefundsErrorMessage.ts`.

## 3. Navigation Contract
- Canonical UI route: `ADMIN_FINANCE_REFUNDS_ROUTES.ROOT` (`/admin/admin_finance/finance_refunds`).
- Config file: `config/admin_finance_refunds.url_config.ts` (strictly exports only `ADMIN_FINANCE_REFUNDS_ROUTES` and `ADMIN_FINANCE_REFUNDS_API`).
- URL query params: `statusFilter`, `search`, `timeRange`.

## 4. API Contract (1:1 Backend Owner Verified)
Base prefix: `/api/v1/admin/finance/refunds` (`JwtAuthGuard`, `RolesGuard`, `@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)`).
- `GET` `ADMIN_FINANCE_REFUNDS_API.LIST` — `listRefunds` (`branchId`, `status`, `search`, `dateFrom`, `dateTo`, `page`, `limit`).
- `PATCH` `ADMIN_FINANCE_REFUNDS_API.UPDATE_STATUS(id)` — `updateStatus` (`APPROVED`, `PROCESSED`, `REJECTED`, optional `rejectionReason`, `paymentMethod`, `Idempotency-Key` header via `IdempotencyInterceptor`).
- Backend also exposes `POST /` (`createRefund`) owned by the same module.

## 5. Query Key Registry
- Registry: `api/admin_finance_refunds.query_keys.ts` (`ADMIN_FINANCE_REFUNDS_QUERY_KEYS`, `buildFinanceRefundsScopeKey`).
- Scoped by `libraryId`, `branchId`, `userId`, and optional `role` from `getCurrentUser('admin')`.
- `placeholderData` is gated by `prevScopeKeyRef` to prevent cross-scope financial data leaks.

## 6. State Management
- Server state: TanStack Query v5 (`useAdminFinanceRefundsQuery`, `useAdminFinanceRefundMutations`).
- Transient UI state: React state + URL query params.

## 7. Forms and Validation
- Disburse modal (`AdminFinanceRefundDisburseModal.tsx`): transfer channel (`UPI` / `BANK` / `CASH`), required UTR for non-cash channels, receipt number, beneficiary account, notes, inline validation + focus scroll.
- Filter controls: date-range bar (`all` / `today` / `this_week` / `this_month` / `custom`), status dropdown, search (`maxLength={100}`).

## 8. Mutations & Idempotency
- Approve, Reject, and Disburse mutations use `PATCH /api/v1/admin/finance/refunds/:id/status` with per-intent UUIDv4 `Idempotency-Key` (`intentKeyRef`), double-submit guard (`if (statusMutation.isPending) return;`), and query invalidation on success.
- Zero optimistic financial success before server confirmation.

## 9. Security & Privacy
- `normalizeRefundsEnvelope()` and `updateAdminFinanceRefundStatus()` preserve `errorCode`, `statusCode`, `requestId` on `ApiResponseError`.
- `resolveAdminFinanceRefundsErrorMessage()` prevents raw internal/SQL/Prisma/stack error leaks across query banner and all 3 mutation error toasts.
- `escapeRefundExcelCell()` escapes all 5 HTML entities (`&`, `<`, `>`, `"`, `'`) and neutralizes formula injection (`=`, `+`, `-`, `@`) on both headers and cells (preserving finite numbers).
- WhatsApp popups and print windows enforce `noopener,noreferrer` and `opener = null`.

## 10. Error & Loading Boundaries
- `loading.tsx`: `'use client'` structural skeleton (`role="status"`, `aria-busy="true"`, `sr-only`, `LOADING_REFUNDS`).
- `error.tsx`: localized retry boundary (`ADMIN_FINANCE_ERRORS`) with `reportAdminError`.
- `not-found.tsx`: links to `ADMIN_FINANCE_REFUNDS_ROUTES.ROOT`.
- `AdminFinanceRefundsMain.tsx`: wraps page in `AdminErrorBoundary`.

## 11. Localization Contract
- 15 `ADMIN_FINANCE_*` namespaces synced cleanly across submodule EN/HI and `frontend/src/lib/locales/admin_merged_{en,hi}.json` (`missHi=[]`, `missEn=[]`, `missMEn=[]`, `missMHi=[]`).
- Added 10 keys (`LOADING_REFUNDS`, `REFUND_ERROR_NETWORK`, `REFUND_ERROR_TIMEOUT`, `REFUND_ERROR_GENERIC`, `REFUND_APPROVE_SUCCESS`, `REFUND_APPROVE_ERROR`, `REFUND_REJECT_SUCCESS`, `REFUND_REJECT_ERROR`, `REFUND_DISBURSE_SUCCESS`, `REFUND_DISBURSE_ERROR`) in `ADMIN_FINANCE_LEDGER_PAGES` (submodule `103/103`, merged `129/129`).

## 12. Accessibility
- `role="status"`, `aria-busy`, `sr-only`, `role="alert"`, `aria-sort`, `aria-label`, `min-h-11 min-w-11` action controls, `focus-visible:ring-border-focus`, `motion-safe:*` transitions.

## 13. Responsive Layout
- Desktop table (`hidden md:block`) + dedicated mobile card stack (`md:hidden`) with full approve/reject/disburse/voucher/detail actions.

## 14. Theme & Design Tokens
- Consumes canonical Tailwind v3 tokens from `frontend/tailwind.config.js`.
- Replaced 45 invalid classes (`text-primary`, `bg-surface-elevated`, `text-micro`, `text-badge`, `text-body`, `text-section-title`, `focus:ring-primary`, `focus-visible:ring-primary`) across 6 components and boundary files.

## 15. File Size & Code Hygiene
- All files within hard line limits; zero BOM, zero mojibake, zero `console.*`, zero `any`/`@ts-ignore`.

## 16. Isolation & Dependency Boundary
- Zero external imports of `admin_finance_refunds.url_config.ts`.
- Zero sibling business imports; `@/` absolute imports everywhere.

## 17. Export, PDF & Print Caveats (Documented)
- Standalone HTML/CSS print voucher and Excel helpers contain 21 hex color lines and 1 escaped `printWindow.document.write(...)` call required for external print/Excel rendering.
- `utils/resolveAdminFinanceRefundsErrorMessage.ts` reads `error.message` strictly inside its sanitizer guard.

## 18. Testing & Verification Status
- Vitest: `4/4` test files (3 original + `AdminFinanceRefundsEnhancements.test.tsx`).
- Standalone strict `tsc --noEmit`: verified with 1:1 `contracts/host-stubs.d.ts` (zero wildcards).
- Live browser/Playwright runtime checks: `DEFERRED_TO_HOST_RUNTIME` per user instruction.

## 19. Mock & MSW Isolation
- `mocks/handlers/AdminFinanceRefundsMSWHandlers.ts` is test-only.

## 20. Harness & 21. Portability & 22. Deliverables
- Standalone scenario harness preserved under `tests/harness/` covering `ACTIVE`, `EMPTY`, `SERVER_500`, `TIMEOUT`, `UNAUTHORIZED`.
- `contracts/host-stubs.d.ts` matches real host signatures 1:1 without wildcard `@/components/ui/*`.
- Doc trio (`_features.md`, `_forbidden.md`, `_theme_contract.md`) matches the current working tree.
- Unit 16 re-audit fixes (`2026-12-20`): `constants/admin_finance_refunds.constants.ts` uses `StatusCodes` (`http-status-codes`), `utils/adminFinanceRefundsCsvExcel.ts` uses local `formatLocalRefundsExportDate()` instead of UTC `.toISOString().slice(0, 10)`, `utils/adminFinanceRefundsScope.ts` enforces strict fail-closed `filterRefundsByScope` branch matching, `hooks/useAdminFinanceRefundMutations.ts` fingerprints `DISBURSE` with `paymentMethod` + `transactionUtr`, `AdminFinanceRefundsPage.tsx` uses `min-w-60`, and `AdminFinanceRefundsTable.tsx` replaces undefined Tailwind v3 `min-w-230` with `min-w-max`.
- Unit 16 deep audit fixes (`2026-12-26`): hardened `resolveAdminFinanceRefundsErrorMessage.ts` (`>=500`, `504`, `navigator.onLine === false`, `RAW_BACKEND_CODE_PATTERN`, extended PG/ORM keywords) + `GATEWAY_TIMEOUT` constant; synced `contracts/host-stubs.d.ts` to `@/app/frontend_admin/lib/adminBranchContext`; switched physical directional classes to RTL logical utilities (`start-`/`end-`/`ps-`/`pe-`/`ms-`/`border-s`/`border-e`/`text-start`/`text-end`) across `Page`, `Table`, `DetailModal`, `DisburseModal`; changed `disbursedAt` in `DisburseModal` to local `YYYY-MM-DD`; updated `AdminFinanceRefundsEnhancements.test.tsx`. Note: `CreateModal` and `DisburseModal` still use controlled `useState` rather than RHF+Zod (`26 = ⚠️`).

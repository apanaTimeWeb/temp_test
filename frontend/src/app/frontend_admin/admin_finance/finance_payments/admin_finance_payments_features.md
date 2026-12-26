---
feature: "admin_finance_payments"
owner_role: "admin"
module_version: 1
api_contract_source: "nestjs-source-verified"
last_verified_date: "2026-12-20"
last_verified_commit: "STATIC_AND_UNIT_VERIFIED_RUNTIME_DEFERRED"
documentation_status: "current"
portability_score: "STANDALONE_TSC_PASS"
---

# Finance Payments — Autonomous Submodule Specification

## 1. Scope and Non-Scope
- Owner: `frontend/src/app/frontend_admin/admin_finance/finance_payments`
- Backend owner (read-only): `backend/src/backend-admin/admin-modules/admin-finance/finance-payments/payments-controllers/admin-finance-payments-{query,command}.controller.ts`
- Non-scope: refunds, referrals, auto-suspend, security deposits, and other sibling submodules.

## 2. Screen Inventory
- Route entry: `page.tsx` → `components/AdminFinancePaymentsMain.tsx` (`AdminErrorBoundary`) → `components/AdminFinancePaymentsPage.tsx`.
- Boundary routes: `layout.tsx`, `loading.tsx` (client structural skeleton), `error.tsx` (localized retry boundary), `not-found.tsx`.
- Business source files (**27 executable files** — cohesive `admin_payments` aggregate: 2 UI tabs [`payments` ledger + read-only `fines_waivers` audit] plus 10 print/PDF/CSV/Excel/invoice/receipt helpers for the same payment entity; NOT 3+ independent entity lifecycles so Rule 0I sibling split is not required).
  - `components/` (10): `AdminFinancePaymentsMain.tsx`, `AdminFinancePaymentsPage.tsx`, `AdminFinancePaymentsKpiGrid.tsx`, `AdminFinancePaymentsMobileCards.tsx`, `AdminFinancePaymentInvoiceModal.tsx`, `AdminFinancePaymentReceiptModal.tsx`, `AdminFinancePaymentRecordButton.tsx`, `AdminFinancePaymentRecordModal.tsx`, `AdminFinancePaymentReverseButton.tsx`, `AdminFinanceFinesWaiversPanel.tsx`.
  - `hooks/` (1): `useAdminFinancePaymentsQuery.ts`.
  - `api/` (2): `admin_finance_payments.query_keys.ts`, `admin_finance_payments_api.ts`.
  - `constants/` (1): `admin_finance_payments.constants.ts`.
  - `schemas/` (1): `AdminFinancePaymentsSchema.ts`.
  - `types/` (1): `AdminFinancePaymentsComponentTypes.ts`.
  - `utils/` (10): `AdminFinanceInvoiceCalculations.ts`, `AdminFinanceInvoicePrintHtml.ts`, `AdminFinancePaymentsCsvUtils.ts`, `AdminFinancePaymentsFormat.ts`, `adminFinancePaymentsPdf.ts`, `adminFinancePaymentsPdfCore.ts`, `adminFinancePaymentsPrintLedger.ts`, `adminFinancePaymentsSpreadsheetAndReceipt.ts`, `formatAdminFinancePaymentsInr.ts`, `resolveAdminFinancePaymentsErrorMessage.ts`.

## 3. Navigation Contract
- Canonical UI routes: `ADMIN_FINANCE_PAYMENTS_ROUTES.{ROOT,INVOICE,RECEIPT}`.
- Config file: `config/admin_finance_payments.url_config.ts` (strictly exports only `ADMIN_FINANCE_PAYMENTS_ROUTES` and `ADMIN_FINANCE_PAYMENTS_API`).
- URL query params: `admin-finance-admin-finance-payments-page-1-page`, `modeFilter`, `search`, `timeRange`.

## 4. API Contract (1:1 Backend Owner Verified)
Base prefix: `/api/v1/admin/finance/payments` (`JwtAuthGuard`, `RolesGuard`, `@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)`).
- `GET` `ADMIN_FINANCE_PAYMENTS_API.LIST` — `listPayments`.
- `GET` `ADMIN_FINANCE_PAYMENTS_API.FINES_WAIVERS` — `listFinesAndWaivers` (read-only Fines & Waivers Audit tab).
- `POST` `ADMIN_FINANCE_PAYMENTS_API.LIST` — `createPayment` (`Idempotency-Key` required).
- `PATCH` `ADMIN_FINANCE_PAYMENTS_API.REVERSE(paymentId)` — `reversePayment` (`Idempotency-Key` required).

## 5. Query Key Registry
- Registry: `api/admin_finance_payments.query_keys.ts` (`ADMIN_FINANCE_PAYMENTS_QUERY_KEYS`, `buildFinancePaymentsScopeKey`).
- Scoped by `libraryId`, `branchId`, `userId`, and optional `role` from `getCurrentUser('admin')`.
- `placeholderData` is gated by `prevScopeKeyRef` to prevent cross-scope financial data leaks.

## 6. State Management
- Server state: TanStack Query v5 (`useAdminFinancePaymentsQuery`).
- Transient UI state: React state + URL query params.

## 7. Forms and Validation
- Read-only ledger with date-range selector (`all`/`today`/`this_week`/`this_month`/`custom`), payment mode filter, deleted toggle, search (`maxLength={100}`), and invoice/receipt modals.

## 8. Mutations & Idempotency
- Ledger view performs read-only queries and local document exports/prints; zero optimistic financial writes.

## 9. Security & Privacy
- `normalizePaymentsEnvelope()` preserves `errorCode`, `statusCode`, `requestId` on `ApiResponseError`.
- `resolveAdminFinancePaymentsErrorMessage()` blocks `>= 500`, `408`/`504`, `navigator.onLine === false`, raw uppercase backend error codes, and SQL/ORM/stack error leaks across page, `RecordModal`, `ReverseButton`, and `FinesWaiversPanel`.
- `AdminFinanceFinesWaiversPanel` now scopes its TanStack Query key via `ADMIN_FINANCE_PAYMENTS_QUERY_KEYS.list(scope, { resource: 'fines_waivers' })` (`libraryId`, `branchId`, `userId`, `role`).
- `escapeFinanceExcelCell()` escapes all 5 HTML entities (`&`, `<`, `>`, `"`, `'`) and neutralizes formula injection (`=`, `+`, `-`, `@`) on both headers and cells.
- WhatsApp popups and print windows enforce `noopener,noreferrer` and `opener = null`.

## 10. Error & Loading Boundaries
- `loading.tsx`: `'use client'` structural skeleton (`role="status"`, `aria-busy="true"`, `sr-only`).
- `error.tsx`: localized retry boundary with `reportAdminError`.
- `not-found.tsx`: links to `ADMIN_FINANCE_PAYMENTS_ROUTES.ROOT`.
- `AdminFinancePaymentsMain.tsx`: wraps page in `AdminErrorBoundary`.

## 11. Localization Contract
- 15 `ADMIN_FINANCE_*` namespaces synced cleanly across submodule EN/HI and `frontend/src/lib/locales/admin_merged_{en,hi}.json` (`missHi=[]`, `missEn=[]`, `missMEn=[]`, `missMHi=[]`).
- Added `PAYMENT_ERROR_NETWORK`, `PAYMENT_ERROR_TIMEOUT`, `PAYMENT_ERROR_GENERIC` in `ADMIN_FINANCE_LEDGER_PAGES` (105 keys each).

## 12. Accessibility
- `role="status"`, `aria-busy`, `sr-only`, `role="alert"`, `aria-pressed`, `min-h-11 min-w-11` action buttons, `motion-safe:*` transitions.

## 13. Responsive Layout
- Desktop `DataGrid` (`hidden md:block`) + dedicated `AdminFinancePaymentsMobileCards` for small viewports.

## 14. Theme & Design Tokens
- Consumes canonical Tailwind v3 tokens from `frontend/tailwind.config.js`.
- Replaced invalid classes (`text-primary`, `text-micro`, `text-badge`, `text-body`, `text-section-title`, `focus:ring-primary`, `focus-visible:ring-primary`) across components, `layout.tsx`, `error.tsx`, and `not-found.tsx`.

## 15. File Size & Code Hygiene
- All files within hard line limits; zero BOM, zero mojibake, zero `console.*`, zero `any`/`@ts-ignore`.

## 16. Isolation & Dependency Boundary
- Zero external imports of `admin_finance_payments.url_config.ts`.
- Zero sibling business imports; `@/` absolute imports everywhere.

## 17. Export, PDF & Print Caveats (Documented)
- Standalone HTML/CSS print, receipt, invoice, and Excel helpers contain 27 hex color lines and 3 escaped `printWindow.document.write(...)` calls required for external print/thermal/Excel rendering.
- `utils/resolveAdminFinancePaymentsErrorMessage.ts` reads `error.message` strictly inside its sanitizer guard.

## 18. Testing & Verification Status
- Vitest: `4/4` test files (3 original + `AdminFinancePaymentsEnhancements.test.tsx`).
- Standalone strict `tsc --noEmit`: verified with 1:1 `contracts/host-stubs.d.ts`.
- Live browser/Playwright runtime checks: `DEFERRED_TO_HOST_RUNTIME` per user instruction.

## 19. Mock & MSW Isolation
- `mocks/handlers/AdminFinancePaymentsMSWHandlers.ts` is test-only.

## 20. Test Harness
- `tests/harness/{AdminFinancePaymentsHarness.tsx,AdminFinancePaymentsHarness.test.tsx,bootstrap.ts}` provide isolated scenario checks.

## 21. Portability
- `contracts/host-stubs.d.ts` declares exact 1:1 ambient signatures (incl. `@/app/frontend_admin/lib/adminBranchContext` with optional `branchesError`, `hasResolvedBranches`, `refreshBranches`; zero wildcards).

## 22. Deliverables
- Repaired module code, `constants/admin_finance_payments.constants.ts` (now uses `StatusCodes` from `http-status-codes`), `components/AdminFinancePaymentsMain.tsx`, `components/AdminFinancePaymentsPage.tsx` (strict `branchMatch` fail-closed + non-empty guards, DRY `useCallback` action handlers, `min-w-52`), `components/AdminFinancePaymentInvoiceModal.tsx` (`max-w-36`), `utils/resolveAdminFinancePaymentsErrorMessage.ts`, updated doc trio, synced EN/HI locales, and `tests/AdminFinancePaymentsEnhancements.test.tsx`.

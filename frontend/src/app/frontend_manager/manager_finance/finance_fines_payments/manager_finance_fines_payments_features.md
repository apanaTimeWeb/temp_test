---
feature: "manager_finance_fines_payments"
owner_role: "manager"
module_version: 2
api_contract_source: "backend/src/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-controllers/"
last_verified_date: "2026-12-21"
last_verified_commit: "local-audit-unit-18-r2"
documentation_status: "current"
portability_score: "SOURCE_VERIFIED (live runtime waived / DEFERRED_TO_HOST_RUNTIME)"
---
# manager_finance_fines_payments — Feature Contract

## 1. Scope and Non-Scope

Terminal owner for Manager Finance Fines & Payments at `/frontend_manager/manager_finance/finance_fines_payments`. Owns dashboard KPIs, pending & partially paid fines, paid payment history, receipts ledger, time-horizon filters, idempotent collect/waive mutations, auto-add-to-renewal flag, receipt detail modal, formula-safe CSV exports, and validated WhatsApp/email/SMS receipt share drafts.

Physical inventory: 50 total files, 23 counted business files (single cohesive fines & receipts ledger workflow). Zero barrels, zero BOM, zero line-ceiling violations.

Non-scope: backend modifications (`backend/` is read-only), sibling modules, live runtime (explicitly waived).

## 2. Screen Inventory

- Route entry: `page.tsx`, `layout.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx`.
- URL config: `config/manager_finance_fines_payments.url_config.ts` exporting only `MANAGER_FINANCE_FINES_PAYMENTS_ROUTES` and `MANAGER_FINANCE_FINES_PAYMENTS_API`.
- Views: `Main`, `LoadingState`, `FinesAndPaymentsPage`, `HeaderBanner`, `TimeHorizonBar`, `TabsBar`, `DashboardTab`, `TablesSection`, `TableFilterBar`, `TableColumns`, `NativeTable`, `ReceiptModal`.

## 3. Navigation Contract

- Owning leaf: `frontend_manager/manager_finance/finance_fines_payments/`.
- Canonical route: `/frontend_manager/manager_finance/finance_fines_payments`.

## 4. API Contract

Verified 1:1 against `manager-finance-fines-payments-query.controller.ts` & `manager-finance-fines-payments-command.controller.ts` (`@Controller('api/v1/manager/finance/fines-payments')`, `@Roles(MANAGER, BRANCH_MANAGER, ADMIN)`):

| Key | Method | Path | Notes |
|---|---|---|---|
| `LIST` | `GET` | `/api/v1/manager/finance/fines-payments` | `ManagerFinesPaymentsQueryDto` |
| `EXPORT_CSV` | `GET` | `/api/v1/manager/finance/fines-payments/export-csv` | CSV payload |
| `WAIVE` | `PATCH` | `/api/v1/manager/finance/fines-payments/:id/waive` | UUIDv4 `Idempotency-Key` + `ParseUUIDPipe()` |
| `COLLECT` | `POST` | `/api/v1/manager/finance/fines-payments/:id/collect` | UUIDv4 `Idempotency-Key` + `ParseUUIDPipe()` |

## 5. Query Key Registry

- `api/manager_finance_fines_payments.query_keys.ts`: `MANAGER_FINANCE_FINES_PAYMENTS_QUERY_KEYS`.

## 6. Mutation Inventory

- `waiveManagerFine` (`PATCH`) and `collectManagerFine` (`POST`): UUIDv4 `Idempotency-Key` held per target ID in `useRef`, cleared on success, invalidating `MANAGER_FINANCE_FINES_PAYMENTS_QUERY_KEYS.all`.

## 7. Permissions and Role Rules

- Backend guards `@Roles(MANAGER, BRANCH_MANAGER, ADMIN)`. Client fails closed via `FinesPaymentsRequestError(statusCode, errorCode)`.

## 8. State Ownership

- Server state: `hooks/useManagerFinanceFinesPaymentsPageData.ts` (TanStack Query v5, no stale previous-data retention).
- Local UI state: active tab, filters, selected receipt modal, auto-add-to-renewal set.

## 9. Offline and Reconnect Behavior

- Fail-closed alert banner with localized error text and Retry CTA; zero mock fallbacks in production.

## 10. Security and PII Rules

- Fixed **CSV formula injection** in `exportReceiptsLedgerCsv` (now uses `escapeFinesCsvCell` + `\uFEFF` BOM + `=+\-@\t\r` guard).
- `shareReceiptViaWhatsApp`, `shareReceiptViaEmail`, and `shareReceiptViaSms` validate phone (`>=10` digits) / email before opening native links; removed fake SMS dispatch success toast.
- Raw `res.message`/`err.message` never shown in toasts/banners. `error.tsx` logs via `logger.error`.

## 11. Accessibility Requirements

- `useId()` for `NativeTable` page-size label and `ReceiptModal` `aria-labelledby`.
- `ReceiptModal` uses `z-30`, `bg-page/80` scrim, Escape handler, and `min-h-11` buttons.
- Sortable headers expose `aria-sort` and localized `sort_by_column` `aria-label`.

## 12. Background Tasks

- None (CSV blob URL cleanup runs after download trigger).

## 13. Feature Flags

- None inside this leaf.

## 14. Cache Invalidation

- Waive/collect mutations invalidate `MANAGER_FINANCE_FINES_PAYMENTS_QUERY_KEYS.all`.

## 15. Migration and Rollback

- Canonical leaf: `frontend_manager/manager_finance/finance_fines_payments/`.
- Host limitations: `http-status-codes` absent; `src/lib/api.ts` omits `credentials: 'include'`, `X-CSRF-Token`, auto `Accept-Language`.

## 16. Test Coverage Map

- 9 test files (`ApiContract`, `AutoAddToRenewal`, `ContractClosure`, `DisplayValue`, `Formatting`, `Handlers` [new MSW + CSV/share safety], `LoadingAndTheme`, `QueryKeys`, `SampleFixtureOwnership`).

## 17. Architecture Exceptions

- None.

## 18. Known Contract Gaps

- Live runtime verification waived (`DEFERRED_TO_HOST_RUNTIME`).

## 19. Rule Compliance Checklist

- Verified via `scan_u18.mjs` (18/18 checks = 0, `barrels: []`, `bom: []`, `lineViolations: []`), EN/HI parity, `tsc` exit 0, and Vitest (`9/9` files).

## 20. Standalone Run, Mock & Test Harness

- Mocks: `mocks/manager_finance_fines_payments_handlers/ManagerFinanceFinesPaymentsHandlers.ts`, scenarios & fixtures.
- Command: `npx vitest run "src/app/frontend_manager/manager_finance/finance_fines_payments/tests"`.

## 21. Module Portability & Host Integration Guide

- Import prefix: `@/app/frontend_manager/manager_finance/finance_fines_payments/`.
- Locale namespace: `manager.manager_fines_payments` synced to `src/lib/locales/manager_merged_{en,hi}.json`.

## 22. Deliverables & Version History

- **v2 (2026-12-19, Unit 18 Audit):** Verified 4/4 backend endpoints 1:1; fixed unescaped CSV export (`exportReceiptsLedgerCsv`) + `\t\r` formula guard + BOM; removed fake SMS dispatch success toast & added phone/email validation; replaced 1,592-line Tailwind v4 legacy CSS dump with Tailwind v3.4.14 scoped stylesheet; removed `keepPreviousData` & raw error leaks; trimmed hook under 150 lines; upgraded `error.tsx` (`logger.error`); downgraded `ReceiptModal` `z-50 → z-30` with Escape/`useId()`/`min-h-11`; fixed `NativeTable` duplicate DOM `id` via `useId()`; localized UI/modal/table/toasts with EN/HI parity; added MSW handlers & tests.
- **v2.1 (2026-12-21, Unit 18 Combined Audit):** Added `formatFinesLocalIsoDate()` replacing 3 UTC `toISOString().slice(0, 10)` CSV filenames; added `resolveFinesErrorKey()` mapping BE `MANAGER.FINES.*` codes + HTTP status fallback; hardened `waiveKeyRef`/`collectKeyRef` idempotency fingerprints to full payload; switched hook to TanStack Query v5 `query.isPending`; fixed `DashboardTab` missing `.fin-fines-kpi-card` base class & `cyan`/`indigo`→`sky` variant mismatch and replaced hardcoded `62%/26%/12%` payment realization bars with live `<progress>` computed from `receiptRows`; fixed `handleSyncLedger` missing `tManagerUi` dep; upgraded clear-search/receipt-action/clear-date touch targets (`min-h-11 min-w-11` / `min-h-9 min-w-9`) & `aria-label`s; synced `ParseUUIDPipe()` doc text.

---
role: manager
domain: manager_finance
submodule: finance_payment_promises
route: /frontend_manager/manager_finance/finance_payment_promises
namespace: manager.manager_payment_promises
api_config: config/manager_finance_payment_promises.url_config.ts
status: source_verified_live_runtime_waived
---

# Manager Finance — Payment Promises (`finance_payment_promises`)

## 1. Purpose
Tracks student payment commitments (Promises to Pay), due-today/overdue alerts, revisions, mark-paid fulfillment, CSV export, printing, and direct handoff to Fee Collection.

## 2. Entry Points & Routes
- Primary route: `/frontend_manager/manager_finance/finance_payment_promises` (`page.tsx` → `ManagerFinancePaymentPromisesMain.tsx` → `ManagerFinancePaymentPromisesPage.tsx`).
- Handoff route: `/frontend_manager/manager_finance/finance_collect_fee` (`COLLECT_FEE_TARGET`) with pre-filled member, smart ID, amount, promise ID, and optional phone query params.

## 3. Verified Backend Endpoints (Read-Only 1:1 Contract)
Controller prefix: `api/v1/manager/finance/payment-promises` (`@Roles(MANAGER, BRANCH_MANAGER, ADMIN)`):
1. `GET /api/v1/manager/finance/payment-promises` — list promises (`ManagerPaymentPromisesQueryDto`).
2. `GET /api/v1/manager/finance/payment-promises/members` — list branch member candidates for new promises.
3. `GET /api/v1/manager/finance/payment-promises/export-csv` — export promises CSV payload.
4. `POST /api/v1/manager/finance/payment-promises` — create promise (`Idempotency-Key` required).
5. `PATCH /api/v1/manager/finance/payment-promises/:id` — update promise amount/date/notes (`Idempotency-Key` required, UUIDv4 `:id`).
6. `POST /api/v1/manager/finance/payment-promises/:id/mark-paid` — mark promise fulfilled (`Idempotency-Key` required, UUIDv4 `:id`).

## 4. API & Query Architecture
- Centralized URL config: `config/manager_finance_payment_promises.url_config.ts` exports only `MANAGER_FINANCE_PAYMENT_PROMISES_ROUTES` and `MANAGER_FINANCE_PAYMENT_PROMISES_API`.
- API client: `api/manager_finance_payment_promises.api.ts` uses `@/lib/api` `apiFetch<T>` with Zod boundary validation (`ManagerFinancePaymentPromisesApiSchema.ts`) and discriminated `ApiResponse<T>` error handling.
- TanStack Query v5 hook: `hooks/useManagerFinancePaymentPromisesData.ts` scopes cache keys by `libraryId`, avoids `keepPreviousData`, logs failures via `logger.warn`, uses localized error codes (`LOAD_FAILED`, `CREATE_FAILED`, `UPDATE_FAILED`, `MARK_PAID_FAILED`), and preserves UUIDv4 `Idempotency-Key` retry reuse across mutations.

## 5. Preserved UI Features
- Header with live status badge, `Export CSV`, `Print / PDF`, `Record Payment Promise`.
- Critical due-today/overdue alert banner with honest single-popup WhatsApp launcher and `Filter Due Today`.
- Time horizon filter bar (`All Time`, `Today`, `This Week`, `This Month`, `Custom Range`) with invalid-range validation.
- 4 KPI cards (`Total Commitments`, `Pending Promises`, `Broken / Overdue`, `Fulfilled Commitments`).
- Search input (name/Smart ID), status dropdown, Reset button, sortable/paginated table.
- Row actions: `Collect`, `Mark Paid` (accessible `alertdialog`), `Edit`, `View`.
- Modals: `AddModal` (searchable member combobox + Zod validation), `EditModal` (`edit` & `details` views + Zod validation).

## 6. Security, Privacy & Data Integrity
- No fake phone fallback (`9876543210` removed); WhatsApp launchers validate 10–15 digit numbers and handle blocked popups honestly.
- No fake multi-popup `setTimeout` bulk WhatsApp loop; opens only the first valid recipient and reports counts honestly.
- CSV export includes UTF-8 BOM (`\uFEFF`), `manager_payment_promises_` prefix, and formula-injection neutralization (`=+\-@\t\r` prefixed with `'` inside quotes).
- No raw backend `res.message` or `err.message` leaked to UI.
- Error boundary logs via `logger.error`.

## 7. Accessibility & Responsive Standards
- All modals use `z-30`, `bg-page/80`, focus trap + Escape close (`useManagerPaymentPromisesDialogFocus`), `useId()` control bindings, and `min-h-11` action controls.
- High-contrast semantic foreground tokens (`text-danger-text`, `text-success-text`, `text-warning-text`, `text-primary-text`) across light and dark modes.
- Mobile-first table horizontal scroll (`overflow-x-auto`) and responsive stacking across filters, banners, KPIs, and modal footers.

## 8. Localization (EN/HI Parity)
- Namespace: `manager.manager_payment_promises` in `locales/manager_finance_payment_promises_domain_{en,hi}.json` synced to `src/lib/locales/manager_merged_{en,hi}.json`.
- Fixed leaked Arabic string in `confirm_leave_with_unsaved_changes` (`hi`).

## 9. Testing & Verification Boundary
- Unit/contract/MSW suite: `tests/` (12 files including `ManagerFinancePaymentPromisesHandlers.test.ts`).
- Live backend/browser runtime verification: waived by user (`DEFERRED_TO_HOST_RUNTIME`).
- **Combined Audit r2 (2026-12-21):** Added `formatPaymentPromisesLocalIsoDate()` replacing 3 UTC `toISOString().slice(0,10)` calls (`AddModal` ×2, `Page` ×1); cleared hardcoded `'1500'` create-form default; added `resolvePaymentPromisesErrorKey()` mapping `MANAGER.PTP.*` + HTTP status codes with symmetric EN/HI error keys; switched hook to TanStack Query v5 `query.isPending` with stable `EMPTY_*` constants; upgraded clear-search button to `min-h-11 min-w-11`; added fallback to `var(--shadow-card, ...)`.

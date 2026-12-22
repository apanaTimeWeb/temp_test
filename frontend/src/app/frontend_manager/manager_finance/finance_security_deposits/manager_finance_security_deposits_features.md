---
role: manager
domain: manager_finance
submodule: finance_security_deposits
route: /frontend_manager/manager_finance/finance_security_deposits
namespace: manager.manager_security_deposits
api_config: config/manager_finance_security_deposits.url_config.ts
status: source_verified_live_runtime_waived
---

# Manager Finance — Security Deposits (`finance_security_deposits`)

## 1. Purpose
Tracks student security deposits held in escrow, deductions for property/locker damage, exit clearance checklist verification, refunds, CSV export, and printable summary reports.

## 2. Entry Points & Routes
- Primary route: `/frontend_manager/manager_finance/finance_security_deposits` (`page.tsx` → `ManagerFinanceSecurityDepositsMain.tsx` → `ManagerFinanceSecurityDepositsPage.tsx`).

## 3. Verified Backend Endpoints (Read-Only 1:1 Contract)
Controller prefix: `api/v1/manager/finance/security-deposits` (`@Roles(MANAGER, BRANCH_MANAGER, ADMIN)`):
1. `GET /api/v1/manager/finance/security-deposits` — list member security deposits and refund balances.
2. `GET /api/v1/manager/finance/security-deposits/export-csv` — export security deposits CSV payload.
3. `POST /api/v1/manager/finance/security-deposits/:id/deduct` — record deduction (`Idempotency-Key` required, UUIDv4 `:id`).
4. `POST /api/v1/manager/finance/security-deposits/:id/refund` — refund remaining deposit balance (`Idempotency-Key` required, UUIDv4 `:id`).

## 4. API & Query Architecture
- Centralized URL config: `config/manager_finance_security_deposits.url_config.ts` exports only `MANAGER_FINANCE_SECURITY_DEPOSITS_ROUTES` and `MANAGER_FINANCE_SECURITY_DEPOSITS_API`.
- API client: `api/manager_finance_security_deposits.api.ts` uses `@/lib/api` `apiFetch<T>` with Zod validation (`ManagerFinanceSecurityDepositsApiSchema.ts`) and discriminated `ApiResponse<T>`.
- Hook: `useManagerFinanceSecurityDepositsData.ts` removes `keepPreviousData`, logs failures via `logger.warn`, uses localized error codes (`LOAD_FAILED`, `REFUND_FAILED`, `DEDUCT_FAILED`), and preserves UUIDv4 `Idempotency-Key` retry reuse.

## 5. Preserved UI Features & Financial Safety Fix
- Header (`Export CSV`, `Print / PDF`), Time Horizon bar, 4 KPI cards (`Active Escrow Pool`, `Forfeited Deposits`, `Damages / Deductions`, `Disbursed Refunds`), search, URL-synced status filter, Reset, sortable/paginated table.
- Exit Clearance & Deposit Refund modal: mandatory 5-item checklist before enabling submit, plus **fixed silent data-loss bug** where optional inspection damage deduction now calls `deductDeposit` before `refundDeposit`.
- Deduction modal with preset reasons, available deposit preview, and accessible `bg-danger text-on-danger` submit button.

## 6. Security, Privacy, Theme & A11y
- CSV export includes UTF-8 BOM (`\uFEFF`), `manager_security_deposits_` prefix, and formula-injection guard (`=+\-@\t\r`).
- Modals use `z-30`, `bg-page/80` scrim, `bg-overlay` (Elevation Layer 3), Escape close + focus restoration, `useId()` IDs, and `min-h-11` touch targets.
- Error boundary logs via `logger.error`.
- Raw emoji `🔒` in table empty state replaced with Lucide `Lock` (`aria-hidden="true"`).
- Clean Tailwind v3.4.14 CSS (`--receipt-wa-green` & `--animate-duration-fast` preserved).

## 7. Localization & Testing
- Namespace `manager.manager_security_deposits` synced to `src/lib/locales/manager_merged_{en,hi}.json` with EN/HI parity; leaked Arabic string in `hi` fixed.
- Tests: `tests/` (9 files including `ManagerFinanceSecurityDepositsHandlers.test.ts`).
- Live backend/browser runtime verification: waived by user (`DEFERRED_TO_HOST_RUNTIME`).
- **Combined Audit r2 (2026-12-21):** Added `formatDepositsLocalIsoDate()` replacing 3 UTC `toISOString().slice(0,10)` comparisons in `Page.tsx`; added `resolveDepositsErrorKey()` mapping `MANAGER.DEPOSITS.*` + HTTP statuses with 6 symmetric EN/HI error keys; hardened `refundKeyRef`/`deductKeyRef` idempotency fingerprints to full payload; switched hook to TanStack Query v5 `query.isPending` with stable `EMPTY_DEPOSITS`; upgraded clear-search button to `min-h-11 min-w-11` (`!pr-11`); added `--shadow-card` fallback.

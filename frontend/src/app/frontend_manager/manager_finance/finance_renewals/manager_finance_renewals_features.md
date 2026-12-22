---
role: manager
domain: manager_finance
submodule: finance_renewals
route: /frontend_manager/manager_finance/finance_renewals
namespace: manager.manager_renewals
api_config: config/manager_finance_renewals.url_config.ts
status: source_verified_live_runtime_waived
---

# Manager Finance — Renewals (`finance_renewals`)

## 1. Purpose
Tracks upcoming and overdue membership renewals, grace-period seat release eligibility, renewal execution, reminders, CSV export, and printing.

## 2. Entry Points & Routes
- Primary route: `/frontend_manager/manager_finance/finance_renewals` (`page.tsx` → `ManagerFinanceRenewalsMain.tsx` → `ManagerFinanceRenewalsPage.tsx`).

## 3. Verified Backend Endpoints (Read-Only 1:1 Contract)
Controller prefix: `api/v1/manager/finance/renewals` (`@Roles(MANAGER, BRANCH_MANAGER, ADMIN)`):
1. `GET /api/v1/manager/finance/renewals` — list memberships due for renewal / expired.
2. `GET /api/v1/manager/finance/renewals/export-csv` — export renewals CSV payload.
3. `POST /api/v1/manager/finance/renewals/:id/renew` — renew member subscription (`Idempotency-Key` required, UUIDv4 `:id`).
4. `POST /api/v1/manager/finance/renewals/release-seats/auto` — auto-release seats past 3-day grace period (`Idempotency-Key` required).
5. `POST /api/v1/manager/finance/renewals/:id/release-seat` — release single overdue member seat (`Idempotency-Key` required, UUIDv4 `:id`).
6. `POST /api/v1/manager/finance/renewals/:id/reminder` — log renewal reminder (`Idempotency-Key` required, UUIDv4 `:id`).

## 4. API & Query Architecture
- Centralized URL config: `config/manager_finance_renewals.url_config.ts` exports only `MANAGER_FINANCE_RENEWALS_ROUTES` and `MANAGER_FINANCE_RENEWALS_API`.
- API client: `api/manager_finance_renewals.api.ts` uses `@/lib/api` `apiFetch<T>` with Zod validation (`ManagerFinanceRenewalsApiSchema.ts`) and discriminated `ApiResponse<T>`.
- Hooks: `useManagerFinanceRenewalsData.ts` removes `keepPreviousData`, logs failures via `logger.warn`, returns localized error copy; `useManagerFinanceRenewalsActions.ts` preserves UUIDv4 `Idempotency-Key` retry reuse and localized errors.

## 5. Preserved UI Features & Honest Endpoint Boundaries
- Header with Import CSV (honest unavailable notice until backend endpoint supplied), Export CSV (UTF-8 BOM + formula guard), Print, WhatsApp All, Email All (honest unavailable notice), and SMS All (honest confirmation suggesting WhatsApp).
- Time horizon filter bar (`All Time`, `Due Today`, `This Week`, `This Month`, `Custom Range` with validation).
- Alert banner (`Subscription Expiry Notification`, `1-Click Bulk WhatsApp`, `Seat Auto-Release Policy (3-Day Grace Period)`, `Auto-Release Expired Seats`).
- Filter tabs (`expired`, `expiring_7`, `expiring_15`), search, shift/plan/due dropdowns, Reset, sortable/paginated native table with `Renew`, `Remind`, and `Release Seat` actions.
- Bulk WhatsApp modal with template selector, preview editor, semantic `<progress>` bar, validated phone launcher, and accessible focus trap / Escape close.

## 6. Security, Privacy & A11y
- Fake phone fallback (`98765432xx`) removed; `openRenewalWhatsAppReminder` validates 10–15 digit numbers and masks phone numbers in toasts.
- Fake SMS, Email, and CSV import success toasts replaced with honest notices.
- Fake `120000` default renewal amount fallback removed (`Math.max(0, Math.round(Number(target?.due ?? 0)))`).
- CSV export includes UTF-8 BOM (`\uFEFF`), `manager_renewals_` prefix, and formula-injection guard (`=+\-@\t\r`).
- Modals use `z-30`, `bg-page/80`, `bg-overlay` (Elevation Layer 3), `useManagerRenewalsDialogFocus`, `useId()`, and `min-h-11` touch targets.
- Error boundary logs via `logger.error`.

## 7. Localization & Testing
- Namespace `manager.manager_renewals` synced to `src/lib/locales/manager_merged_{en,hi}.json` with EN/HI parity; leaked Arabic string in `hi` replaced.
- Tests: `tests/` (12 files including `ManagerFinanceRenewalsHandlers.test.ts`).
- Live backend/browser runtime verification: waived by user (`DEFERRED_TO_HOST_RUNTIME`).
- **Combined Audit r2 (2026-12-21):** Added `formatRenewalsLocalIsoDate()` replacing UTC `toISOString().slice(0,10)` in CSV export; added `resolveRenewalsErrorKey()` mapping `MANAGER.RENEWALS.*` + HTTP statuses with 6 symmetric EN/HI error keys; hardened `renewKeyRef` idempotency fingerprint to full payload (`id|planId|amountPaidMinor|CASH`); switched data hook to TanStack Query v5 `query.isPending` with stable `EMPTY_RENEWALS`; upgraded clear-search button to `min-h-11 min-w-11` (`!pr-11`); added CSS fallbacks for `--shadow-card` & `--color-on-success`.

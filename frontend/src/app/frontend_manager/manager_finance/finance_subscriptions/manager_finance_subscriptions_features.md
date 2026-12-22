---
role: manager
domain: manager_finance
submodule: finance_subscriptions
route: /frontend_manager/manager_finance/finance_subscriptions
namespace: manager.manager_subscriptions
api_config: config/manager_finance_subscriptions.url_config.ts
status: source_verified_live_runtime_waived
---

# Manager Finance — Subscriptions (`finance_subscriptions`)

## 1. Purpose
Tracks member subscriptions, expiry windows, dues, renewals, pro-rata plan/shift upgrades, cancellations, CSV export, and printable summary reports.

## 2. Entry Points & Routes
- Primary route: `/frontend_manager/manager_finance/finance_subscriptions` (`page.tsx` → `ManagerFinanceSubscriptionsMain.tsx` → `ManagerFinanceSubscriptionsPage.tsx`).

## 3. Verified Backend Endpoints (Read-Only 1:1 Contract)
Controller prefix: `api/v1/manager/finance/subscriptions` (`@Roles(MANAGER, BRANCH_MANAGER, ADMIN)`):
1. `GET /api/v1/manager/finance/subscriptions` — list member subscriptions.
2. `GET /api/v1/manager/finance/subscriptions/export-csv` — export subscriptions CSV payload.
3. `GET /api/v1/manager/finance/subscriptions/:id` — single subscription detail (`ParseUUIDPipe()`).
4. `PATCH /api/v1/manager/finance/subscriptions/:id/cancel` — cancel subscription (`Idempotency-Key`, UUIDv4 `:id`).
5. `POST /api/v1/manager/finance/subscriptions/:id/renew` — renew subscription (`Idempotency-Key`, UUIDv4 `:id`).
6. `POST /api/v1/manager/finance/subscriptions/:id/upgrade` — pro-rata upgrade (`Idempotency-Key`, UUIDv4 `:id`).

## 4. API & Query Architecture
- Centralized URL config exports only `MANAGER_FINANCE_SUBSCRIPTIONS_ROUTES` and `MANAGER_FINANCE_SUBSCRIPTIONS_API`.
- API client uses `@/lib/api` `apiFetch<T>` + Zod boundary validation (`ManagerFinanceSubscriptionsApiSchema.ts`).
- Hook `useManagerFinanceSubscriptionsData.ts` trimmed to `<= 150` lines, removes `keepPreviousData`, logs failures via `logger.warn`, uses localized error codes (`LOAD_FAILED`, `RENEW_FAILED`, `UPGRADE_FAILED`, `CANCEL_FAILED`), and preserves UUIDv4 `Idempotency-Key` retry reuse.

## 5. Preserved UI Features & Honest Endpoint Boundaries
- Header (`Renew Plan`, `Export CSV`, `Print`, `Import/Sync`, `WhatsApp`, `SMS`, `Email`), with honest unavailable notices for SMS and Email (no fake dispatched toasts).
- 5 KPI cards, search, URL-synced status/plan/shift filters, Reset, sortable/paginated table, Detail/Renew/Upgrade modals.
- Both `ManagerLoader` parent imports replaced with Lucide `Loader2`.

## 6. Security, Theme & A11y
- CSV export includes UTF-8 BOM (`\uFEFF`), `manager_subscriptions_` prefix, and formula-injection guard (`=+\-@\t\r`).
- All 3 modals use `z-30`, `bg-page/80`, `bg-overlay` (Elevation Layer 3), Escape close + focus restoration, `useId()`, and `min-h-11`.
- Error boundary logs via `logger.error`.
- Raw emoji `📋` replaced with Lucide `ClipboardList`.
- Clean Tailwind v3.4.14 CSS (`--receipt-wa-green` & `--animate-duration-fast` preserved).
- Fixed `text-primary` body copy and `bg-success text-on-primary` contrast issues across header, table, KPIs, and modals.

## 7. Localization & Testing
- Namespace `manager.manager_subscriptions` synced to `src/lib/locales/manager_merged_{en,hi}.json` with EN/HI parity; leaked Arabic string in `hi` fixed.
- Tests: `tests/` (9 files including `ManagerFinanceSubscriptionsHandlers.test.ts`).
- Live backend/browser runtime verification: waived by user (`DEFERRED_TO_HOST_RUNTIME`).
- **Combined Audit r2 (2026-12-21):** Added `resolveSubscriptionsErrorKey()` mapping `MANAGER.SUBSCRIPTIONS.*` + HTTP statuses with 6 symmetric EN/HI error keys; hardened `renewKeyRef`/`upgradeKeyRef` idempotency fingerprints to full payload; switched hook to TanStack Query v5 `query.isPending` with stable `EMPTY_ROWS`; upgraded clear-search button to `min-h-11 min-w-11` (`!pr-11`) + `aria-label`; added `--shadow-card` fallback; synced `ParseUUIDPipe()` doc text.

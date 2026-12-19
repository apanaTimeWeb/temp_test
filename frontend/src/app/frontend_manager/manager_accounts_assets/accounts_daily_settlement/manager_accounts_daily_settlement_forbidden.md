# manager_accounts_daily_settlement — Forbidden Patterns & AI Repair Guardrails

## Module Boundary
- Keep all settlement-owned components, hooks, API clients, types, schemas, constants, utilities, locales, fixtures, scenarios, and tests strictly inside `accounts_daily_settlement/`.
- Do **NOT** import from sibling sub-modules (`accounts_expenses`, `accounts_seat_gap_report`, `assets_maintenance`, `assets_register`), other roles, or role-level business folders (including `@/app/frontend_manager/components/ManagerLoader`).
- Do **NOT** create parent shared folders (`manager_accounts_assets/common/` or `shared/`). Duplicate small business helpers locally (Strict WET).
- Do **NOT** create barrel files (`index.ts` or re-export facades). Use direct `@/` absolute imports.

## Contract & Financial Integrity Traps
- Do **NOT** strip non-digits from backend UUID `id` values (`parseInt` collision bug).
- Do **NOT** add UPI collections into expected physical cash drawer closing balance (`opening + cash - expenses`).
- Do **NOT** collapse `DISCREPANCY_FLAGGED` / `VARIANCE` statuses into `settled` or `pending`.
- Do **NOT** close the handover modal or show a success toast before `onConfirmSettlement` resolves successfully.
- Do **NOT** prefill fake owner/manager names, branch labels, or phone numbers in forms or printable receipts.
- Do **NOT** pass raw `error.message` or stack traces into UI or toasts.
- Do **NOT** generate a new `Idempotency-Key` on retry of the same settlement intent.
- Do **NOT** hardcode API URLs outside `config/manager_accounts_daily_settlement.url_config.ts`.
- Do **NOT** modify `backend/` files from a frontend repair task.

## Styling & Localization Traps
- Do **NOT** use raw hex/RGB/`rgba()`, raw Tailwind colors (`emerald-*`, `slate-*`), undefined classes (`border-success-border`, `text-micro`, `shadow-xs`), or semantic opacity modifiers (`bg-success/10`).
- Do **NOT** hardcode user-facing English strings in JSX; add keys to both `manager_accounts_daily_settlement_domain_en.json` and `manager_accounts_daily_settlement_domain_hi.json` and sync `src/lib/locales/manager_merged_{en,hi}.json`.
- Do **NOT** claim live backend/browser E2E checks passed unless executed against a running server.

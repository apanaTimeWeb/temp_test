# manager_accounts_expenses — Theme Contract

## Governing Source
Uses host Tailwind v3 semantic tokens defined in `frontend/src/app/globals.css` and `frontend/tailwind.config.js` (`.mgr-theme` dark & light modes).

## Module Stylesheet
- Zero standalone business `*.css` files (removed `ManagerAccountsExpensesStyles.css`; all surfaces and active pills now use host Tailwind semantic token utilities directly).

## Z-Index & Surface Discipline
- Sticky table header: `z-10`
- Modal overlays (`AddExpenseModal`, `DetailsModal`, `DeleteConfirmModal`): `z-30 bg-overlay-backdrop` with `bg-overlay shadow-dialog`.
- Status & KPI text uses contrast-safe `-text` tokens (`text-danger-text`, `text-success-text`, `text-warning-text`, `text-info-text`, `text-primary-text`).
- Payment mode badges use `pay-cash`, `pay-upi`, `pay-card`, `pay-bank` semantic token pairs.
- Touch targets enforce `min-h-11` (`44px`), icons use `size={18} strokeWidth={2}`, and animations respect `motion-safe:`.

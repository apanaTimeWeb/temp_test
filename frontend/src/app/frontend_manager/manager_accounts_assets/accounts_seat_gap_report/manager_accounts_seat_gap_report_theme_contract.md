# manager_accounts_seat_gap_report — Theme Contract

## Governing Source
Uses host Tailwind v3 semantic tokens from `frontend/src/app/globals.css` and `frontend/tailwind.config.js` (`.mgr-theme` dark & light modes).

## Module Stylesheet
- Zero standalone CSS stylesheets. All KPI cards, filter pills, and WhatsApp preview surfaces consume native host Tailwind semantic classes (`bg-danger-bg`, `bg-warning-bg`, `bg-info-bg`, `bg-purple-bg`, `bg-card`, `border-border`, `bg-success-bg`, `bg-primary`, `bg-success`, `bg-info`, `bg-warning`, `text-on-*`). Zero hex colors and zero `rgba()` calls.

## Z-Index, Contrast & Accessibility
- Sticky table header: `z-10`.
- Modals (`DetailsModal`, `RetargetModal`): `z-30 bg-overlay-backdrop` with `bg-overlay shadow-dialog`.
- Status & KPI copy uses contrast-safe `-text` tokens (`text-danger-text`, `text-warning-text`, `text-info-text`, `text-success-text`, `text-purple-text`, `text-primary-text`).
- Touch targets enforce `min-h-11` (`44px`), icons use `size={18} strokeWidth={2}`, and animations respect `motion-safe:`.

# manager_accounts_seat_gap_report — Theme Contract

## Governing Source
Uses host Tailwind v3 semantic tokens from `frontend/src/app/globals.css` and `frontend/tailwind.config.js` (`.mgr-theme` dark & light modes).

## Module Stylesheet
- `components/manager_accounts_seat_gap_report_styles/ManagerAccountsSeatGapReportStyles.css` consumes only semantic CSS custom properties (`--color-danger-bg`, `--color-warning-bg`, `--color-info-bg`, `--color-purple-bg`, `--color-purple-text`, `--color-card`, `--color-border`, `--color-success-bg`, `--color-primary`, `--color-success`, `--color-info`, `--color-warning`, `--color-text-on-*`). Zero hex colors and zero `rgba()` calls.

## Z-Index, Contrast & Accessibility
- Sticky table header: `z-10`.
- Modals (`DetailsModal`, `RetargetModal`): `z-30 bg-overlay-backdrop` with `bg-overlay shadow-dialog`.
- Status & KPI copy uses contrast-safe `-text` tokens (`text-danger-text`, `text-warning-text`, `text-info-text`, `text-success-text`, `text-purple-text`, `text-primary-text`).
- Touch targets enforce `min-h-11` (`44px`), icons use `size={18} strokeWidth={2}`, and animations respect `motion-safe:`.

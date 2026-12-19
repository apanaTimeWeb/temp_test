# manager_assets_maintenance — Theme Contract

## Governing Source
Uses host Tailwind v3 semantic tokens from `frontend/src/app/globals.css` and `frontend/tailwind.config.js` (`.mgr-theme` dark & light modes).

## Module Stylesheet
- `components/ManagerAssetsMaintenanceStyles.css` consumes only verified semantic CSS variables (`--color-info-bg`, `--color-warning-bg`, `--color-success-bg`, `--color-danger`, `--color-primary`, `--color-success`, `--color-warning`, `--color-info`, `--color-purple-bg`, `--color-purple-text`, `--color-text-on-*`). Zero hex values and zero `rgba()` calls.

## Z-Index, Contrast & Accessibility
- Sticky table header: `z-10`.
- Modal overlays (`AddModal`, `ConfirmModal`, `DetailsModal`, `DeleteDialog`): `z-30 bg-overlay-backdrop` with `bg-overlay shadow-dialog`.
- Status & KPI copy uses contrast-safe `-text` tokens (`text-danger-text`, `text-warning-text`, `text-info-text`, `text-success-text`, `text-primary-text`).
- Touch targets enforce `min-h-11` (`44px`), icons use `size={18} strokeWidth={2}`, and animations respect `motion-safe:`.

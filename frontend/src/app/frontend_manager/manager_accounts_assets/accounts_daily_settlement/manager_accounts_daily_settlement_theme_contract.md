# manager_accounts_daily_settlement — Theme Portability Contract

## Governing Source
- `WEB_FRONTEND_UI_UX_DESIGN.md` & host `src/app/globals.css` / `tailwind.config.js` (Tailwind CSS v3.4.14).

## Module Stylesheet Inventory
- `components/manager_accounts_daily_settlement_styles/ManagerAccountsDailySettlementStyles.css` (uses CSS variables only — zero hardcoded hex or `rgba()` colors).

## Consumed Semantic Tokens
- **Brand & Focus:** `--color-primary`, `--color-primary-hover`, `--color-primary-subtle`, `--color-primary-text`, `--color-text-on-primary`, `--color-focus-ring`, `--color-border-focus`
- **Surfaces:** `--color-bg-page`, `--color-bg-card`, `--color-bg-input`, `--color-bg-overlay`, `--color-overlay-backdrop`, `--color-surface-hover`, `--color-surface-highlight`, `--color-surface-zebra`, `--color-skeleton-base`
- **Text & Border:** `--color-text-primary`, `--color-text-secondary`, `--color-border`
- **Status:** `--color-success`, `--color-success-bg`, `--color-success-text`, `--color-text-on-success`, `--color-warning`, `--color-warning-bg`, `--color-warning-text`, `--color-text-on-warning`, `--color-danger`, `--color-danger-bg`, `--color-danger-text`, `--color-text-on-danger`, `--color-info`, `--color-info-bg`, `--color-info-text`, `--color-text-on-info`, `--color-purple-bg`, `--color-purple-text`
- **Elevation & Shadow:** `--shadow-card`, `--shadow-dialog`

## Z-Index Layering
- `z-10`: Sticky table header row
- `z-30`: `ConfirmModal`, `DetailsModal`, `DenominationAndHandoverModal`

## Motion & Accessibility
- All animations and transitions guarded by `motion-safe:`
- Minimum interactive hit areas use `min-h-11` (`44px`) / `h-11 w-11`
- Visual browser verification across 7 viewports and Dark/Light themes: `DEFERRED_TO_HOST_RUNTIME` (backend/dev server offline during static audit).
